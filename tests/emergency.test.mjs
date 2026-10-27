// Hromadné neštěstí: kdokoli ze zaměstnanců vyhlásí poplach → zvoneček a lišta s alarmem na webu,
// zpráva do kanálu s rolí (žádné DM), tlačítko „Jdu do služby“ zapíše do služby.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call, discordFetch, notificationsOf } from './support/real-worker.mjs';

const keysPromise = crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
async function clicker(ctx) {
  const keys = await keysPromise;
  ctx.env.DISCORD_PUBLIC_KEY = Buffer.from(new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey))).toString('hex');
  return async (payload) => {
    const body = JSON.stringify(payload);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = Buffer.from(await crypto.subtle.sign('Ed25519', keys.privateKey, new TextEncoder().encode(timestamp + body))).toString('hex');
    const original = globalThis.fetch;
    globalThis.fetch = discordFetch(ctx.sent);
    try {
      return (await worker.fetch(new Request('https://ems.test/discord/interactions', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Signature-Ed25519': signature, 'X-Signature-Timestamp': timestamp }, body }), ctx.env)).json();
    } finally {
      globalThis.fetch = original;
    }
  };
}

test('poplach: vyhlásí ho kdokoli ze zaměstnanců, všichni dostanou zvoneček a kanál s rolí (bez DM); „Jdu do služby“ zapíše do služby', async () => {
  const ctx = makeEnv();
  ctx.db.prepare('DELETE FROM duty_shifts').run();
  ctx.db.prepare("INSERT INTO bot_settings (event_key, enabled, target, mention_role) VALUES ('emergency_alert', 1, '1500000000000000010', '1500000000000000070')").run();
  const diego = await login(ctx, '2', READER);
  const carla = await login(ctx, '3', READER);
  const admin = await login(ctx, '100', ADMIN);
  // Olga is on duty already → no DM for her
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT INTO duty_shifts (id, discord_id, member_name, started_at, last_confirmed_at, created_at) VALUES ('s4', '4', 'EMT-2', ?, ?, ?)").run(now, now, now);

  ctx.sent.length = 0;
  const raised = await call(ctx, diego, 'POST', '/api/emergency', {});
  assert.equal(raised.status, 200, JSON.stringify(raised.body));
  const channel = ctx.sent.filter((m) => m.channel === '1500000000000000010');
  assert.ok(channel.some((m) => /<@&1500000000000000070>/.test(m.content) && /HROMADNÉ NEŠTĚSTÍ/.test(m.content)), 'kanál s označením role');
  assert.equal(channel[0].components[0].components[0].custom_id, `sos:go:${raised.body.alert.id}`);
  assert.ok(!ctx.sent.some((m) => String(m.channel).startsWith('dm-')), 'žádné soukromé zprávy');
  assert.ok(notificationsOf(ctx, '4').some((n) => n.kind === 'emergency'), 'zvoneček všem');
  assert.ok(ctx.db.prepare("SELECT 1 FROM duty_shifts WHERE discord_id = '2' AND ended_at IS NULL").get(), 'kdo vyhlásil, je rovnou ve službě');

  // the bar comes with the notifications; a second alert is refused while one runs
  const bar = (await call(ctx, carla, 'GET', '/api/notifications')).body.emergency;
  assert.equal(bar.createdBy, 'EMT-1 Diego Ramirez', 'jen potvrzení, žádný formulář');
  assert.equal(bar.canEnd, false);
  const polled = (await call(ctx, carla, 'GET', '/api/emergency/active')).body.active;
  assert.equal(polled.id, raised.body.alert.id, 'rychlá kontrola pro otevřené stránky');
  assert.equal(Date.parse(polled.alarmUntil) - Date.parse(polled.createdAt), 5 * 60e3, 'alarm zvoní 5 minut od vyhlášení');
  assert.equal((await call(ctx, carla, 'POST', '/api/emergency', {})).status, 409);

  // Carla answers on Discord → clocked in, channel message lists her
  const click = await clicker(ctx);
  ctx.sent.length = 0;
  const answer = await click({ type: 3, member: { user: { id: '3' } }, data: { custom_id: `sos:go:${raised.body.alert.id}` } });
  assert.match(answer.data.content, /Jsi zapsaný\/á ve službě/);
  assert.ok(ctx.db.prepare("SELECT 1 FROM duty_shifts WHERE discord_id = '3' AND ended_at IS NULL").get());
  assert.ok(ctx.sent.some((m) => m.edit && /Nastupují \(2\)/.test(m.content)), 'zpráva v kanálu ukazuje, kdo jede');
  assert.equal((await call(ctx, carla, 'POST', '/api/emergency/respond', { id: raised.body.alert.id })).body.responders, 2, 'podruhé se nepřičte');

  // only the one who raised it (or leadership) ends it
  assert.equal((await call(ctx, carla, 'POST', '/api/emergency/end', { id: raised.body.alert.id })).status, 403);
  assert.equal((await call(ctx, diego, 'POST', '/api/emergency/end', { id: raised.body.alert.id })).status, 200);
  assert.equal((await call(ctx, carla, 'GET', '/api/notifications')).body.emergency, null);
  assert.match((await click({ type: 3, member: { user: { id: '4' } }, data: { custom_id: `sos:go:${raised.body.alert.id}` } })).data.content, /už skončil/);
  // the same person can't raise another one right away; leadership can, and can mark a false alarm
  assert.equal((await call(ctx, diego, 'POST', '/api/emergency', {})).status, 429);
  const second = await call(ctx, admin, 'POST', '/api/emergency', {});
  assert.equal(second.status, 200);
  assert.equal((await call(ctx, admin, 'POST', '/api/emergency/end', { id: second.body.alert.id, falseAlarm: true })).status, 200);
  assert.equal(ctx.db.prepare('SELECT false_alarm FROM emergency_alerts WHERE id = ?').get(second.body.alert.id).false_alarm, 1);
});

test('poplach: kdo není v seznamu zaměstnanců, ho nevyhlásí', async () => {
  const ctx = makeEnv();
  const outsider = await login(ctx, '777', READER);
  assert.equal((await call(ctx, outsider, 'POST', '/api/emergency', {})).status, 403);
});

test('poplach z Discordu: zpráva s tlačítkem Emergency ve vlastním kanálu (super admin) → potvrzení → vyhlášeno', async () => {
  const ctx = makeEnv();
  ctx.env.DISCORD_BOT_TOKEN = ctx.env.DISCORD_BOT_TOKEN || 'test-token';
  ctx.db.prepare("INSERT INTO bot_settings (event_key, enabled, target, mention_role) VALUES ('emergency_alert', 1, '1500000000000000010', '1500000000000000070')").run();
  const admin = await login(ctx, '100', ADMIN);
  const sup = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/emergency-panel', { channelId: '1500000000000000020' })).status, 403, 'jen super admin');
  ctx.sent.length = 0;
  const posted = await call(ctx, sup, 'POST', '/api/admin/emergency-panel', { channelId: '1500000000000000020' });
  assert.equal(posted.status, 200, JSON.stringify(posted.body));
  const panel = ctx.sent.find((m) => m.channel === '1500000000000000020');
  assert.equal(panel.components[0].components[0].custom_id, 'sos:raise', 'vlastní zpráva jen s tlačítkem Emergency');
  assert.equal(panel.components[0].components.length, 1);

  const click = await clicker(ctx);
  const ask = await click({ type: 3, member: { user: { id: '3' } }, data: { custom_id: 'sos:raise' } });
  assert.equal(ask.data.flags, 64, 'potvrzení vidí jen ten, kdo kliknul');
  assert.match(ask.data.content, /Vyhlásit hromadné neštěstí\?/);
  assert.equal((await click({ type: 3, member: { user: { id: '3' } }, data: { custom_id: 'sos:cancel' } })).data.content, 'Zrušeno — poplach nebyl vyhlášen.');
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM emergency_alerts').get().n, 0);
  ctx.sent.length = 0;
  const done = await click({ type: 3, member: { user: { id: '3' } }, data: { custom_id: 'sos:confirm' } });
  assert.match(done.data.content, /Poplach vyhlášen/);
  assert.ok(ctx.sent.some((m) => m.channel === '1500000000000000010' && /HROMADNÉ NEŠTĚSTÍ/.test(m.content)), 'zpráva o poplachu jde do kanálu poplachů');
  assert.ok(ctx.db.prepare("SELECT 1 FROM duty_shifts WHERE discord_id = '3' AND ended_at IS NULL").get(), 'kdo vyhlásil, je ve službě');
  assert.ok(ctx.db.prepare("SELECT 1 FROM activity_log WHERE action = 'emergency.raise' AND actor_id = '3'").get(), 'zapsáno do logu');
  assert.match((await click({ type: 3, member: { user: { id: '4' } }, data: { custom_id: 'sos:raise' } })).data.content, /Poplach už běží/);
});

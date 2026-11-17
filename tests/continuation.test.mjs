// Dotaz na pokračování: dopis vedení jednomu zaměstnanci, odpověď Ano / Ne (web i Discord),
// lhůta 3 dny (bez odpovědi = NE), NE / bez odpovědi → Ke schválení (Propustit / Ponechat).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call, cron, discordFetch, notificationsOf } from './support/real-worker.mjs';

async function clicker(ctx) {
  const keys = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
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

test('dotaz na pokračování: jen vedení posílá, DM s tlačítky, pruh, odpověď ANO z webu, jeden otevřený na člověka', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const emt = await login(ctx, '2', READER);
  const other = await login(ctx, '4', READER);
  ctx.db.prepare("INSERT INTO duty_shifts (id, discord_id, member_name, started_at, ended_at, last_confirmed_at, created_at) VALUES ('s1', '2', 'Diego', '2026-11-02T18:00:00.000Z', '2026-11-02T20:00:00.000Z', '2026-11-02T20:00:00.000Z', '2026-11-02T18:00:00.000Z')").run();

  assert.equal((await call(ctx, emt, 'POST', '/api/admin/letters', { discordId: '4', salutation: 'm' })).status, 403, 'posílá jen vedení');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/letters', { discordId: '2' })).status, 400, 'oslovení je povinné');
  const preview = await call(ctx, admin, 'POST', '/api/admin/letters/preview', { discordId: '2', salutation: 'm', note: 'Za poslední měsíc jsi neodjel žádný výjezd.' });
  assert.match(preview.body.html, /Vážený pane/);
  assert.match(preview.body.html, /naposledy jste byl ve službě dne 2\. 11\. 2026/);
  assert.match(preview.body.html, /Za poslední měsíc jsi neodjel/);

  ctx.sent.length = 0;
  const sent = await call(ctx, admin, 'POST', '/api/admin/letters', { discordId: '2', salutation: 'm', note: '<b>pozor</b>' });
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  assert.match(sent.body.number, /^SAMS-DV-\d{4}-001$/);
  assert.equal(sent.body.dm.ok, true);
  const dm = ctx.sent.find((m) => m.channel === 'dm-2');
  assert.match(dm.content, /Dotaz na pokračování/);
  assert.match(dm.content, /Bez odpovědi do té doby se to bere jako NE/);
  assert.deepEqual(dm.components[0].components.map((b) => b.label), ['Ano, pokračuji', 'Ne, končím']);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/letters', { discordId: '2', salutation: 'm' })).status, 409, 'druhý otevřený dotaz nejde');

  // the employee: the bar, the letter, others can't read it
  const pending = (await call(ctx, emt, 'GET', '/api/pending')).body;
  assert.equal(pending.letters.length, 1);
  assert.equal((await call(ctx, other, 'GET', `/api/letters/${sent.body.id}`)).status, 404, 'cizí dopis nikdo jiný nevidí');
  const letter = (await call(ctx, emt, 'GET', `/api/letters/${sent.body.id}`)).body;
  assert.equal(letter.canAnswer, true);
  assert.match(letter.html, /&lt;b&gt;pozor/, 'vlastní text vedení je escapovaný');
  assert.ok(notificationsOf(ctx, '2').some((n) => n.link === `letter/${sent.body.id}`));

  const yes = await call(ctx, emt, 'POST', '/api/letters/answer', { id: sent.body.id, answer: 'yes', note: 'Byl jsem na dovolené' });
  assert.equal(yes.status, 200);
  assert.match(yes.body.html, /POKRAČUJE/);
  assert.equal((await call(ctx, emt, 'POST', '/api/letters/answer', { id: sent.body.id, answer: 'no' })).status, 409, 'odpověď nejde změnit');
  assert.equal((await call(ctx, emt, 'GET', '/api/pending')).body.letters.length, 0);
  assert.ok(notificationsOf(ctx, '100').some((n) => /pokračuje/.test(n.message)), 'vedení se dozví odpověď');
  const approvals = (await call(ctx, admin, 'GET', '/api/admin/approvals')).body;
  assert.equal(approvals.items.filter((i) => i.kind === 'letter').length, 0, 'ANO nic nečeká');
  // after a YES a new letter can be sent again later
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/letters', { discordId: '2', salutation: 'm' })).status, 200);
});

test('dotaz na pokračování: NE z Discordu přes formulář, pak Propustit ve frontě; bez odpovědi po lhůtě = NE, Ponechat', async () => {
  const ctx = makeEnv();
  const boss = await login(ctx, '101', SUPER);
  const emt = await login(ctx, '2', READER);
  const click = await clicker(ctx);

  const first = (await call(ctx, boss, 'POST', '/api/admin/letters', { discordId: '2', salutation: 'm' })).body;
  // a stranger's click does nothing
  const stranger = await click({ type: 3, data: { custom_id: `letter:no:${first.id}` }, user: { id: '4' } });
  assert.match(stranger.data.content, /neplatí/);
  // NO opens a confirmation form, submitting it answers
  const modal = await click({ type: 3, data: { custom_id: `letter:no:${first.id}` }, user: { id: '2' } });
  assert.equal(modal.type, 9);
  const submitted = await click({ type: 5, data: { custom_id: `letter:noconfirm:${first.id}`, components: [{ type: 1, components: [{ type: 4, custom_id: 'reason', value: 'Nemám čas' }] }] }, user: { id: '2' }, message: { content: 'Dopis' } });
  assert.equal(submitted.type, 7);
  assert.match(submitted.data.content, /končím/);
  assert.deepEqual(submitted.data.components, []);
  const row = ctx.db.prepare('SELECT answer, answer_note, answered_via FROM continuation_letters WHERE id = ?').get(first.id);
  assert.deepEqual({ ...row }, { answer: 'no', answer_note: 'Nemám čas', answered_via: 'discord' });

  let approvals = (await call(ctx, boss, 'GET', '/api/admin/approvals')).body;
  const item = approvals.items.find((i) => i.kind === 'letter');
  assert.match(item.title, /chce skončit/);
  assert.deepEqual(item.actions, ['offboard', 'keep']);
  const resolved = await call(ctx, boss, 'POST', '/api/admin/letters/resolve', { id: first.id, resolution: 'offboard' });
  assert.equal(resolved.status, 200, JSON.stringify(resolved.body));
  assert.equal(ctx.db.prepare("SELECT active FROM roster_members WHERE discord_id = '2'").get().active, 0, 'propuštěn ze seznamu');
  assert.equal((await call(ctx, boss, 'GET', '/api/admin/approvals')).body.items.filter((i) => i.kind === 'letter').length, 0);

  // no answer: a reminder a day before, then it counts as NO
  const second = (await call(ctx, boss, 'POST', '/api/admin/letters', { discordId: '4', salutation: 'f' })).body;
  ctx.db.prepare("UPDATE continuation_letters SET deadline = ? WHERE id = ?").run(new Date(Date.now() + 5 * 3600e3).toISOString(), second.id);
  ctx.sent.length = 0;
  await cron(ctx, new Date());
  assert.ok(ctx.sent.some((m) => m.channel === 'dm-4' && /Připomínka/.test(m.content)), 'připomínka den předem');
  ctx.db.prepare("UPDATE continuation_letters SET deadline = ? WHERE id = ?").run(new Date(Date.now() - 60e3).toISOString(), second.id);
  approvals = (await call(ctx, boss, 'GET', '/api/admin/approvals')).body;
  assert.match(approvals.items.find((i) => i.kind === 'letter').title, /nevyjádřil\/a se do lhůty/, 've frontě hned po lhůtě, i před cronem');
  await cron(ctx, new Date());
  assert.equal(ctx.db.prepare('SELECT answer FROM continuation_letters WHERE id = ?').get(second.id).answer, 'expired');
  const olga = await login(ctx, '4', READER);
  assert.equal((await call(ctx, olga, 'POST', '/api/letters/answer', { id: second.id, answer: 'yes' })).status, 409, 'po lhůtě už odpovědět nejde');
  assert.match((await call(ctx, olga, 'GET', `/api/letters/${second.id}`)).body.html, /nevyjádřila/, 'oslovení paní → ženský tvar');
  assert.equal((await call(ctx, boss, 'POST', '/api/admin/letters/resolve', { id: second.id, resolution: 'keep' })).status, 200);
  assert.equal(ctx.db.prepare("SELECT active FROM roster_members WHERE discord_id = '4'").get().active, 1, 'ponechán/a');
  void emt;
});

test('dotaz na pokračování: stažení dopisu', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const emt = await login(ctx, '2', READER);
  const sent = (await call(ctx, admin, 'POST', '/api/admin/letters', { discordId: '2', salutation: 'm' })).body;
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/letters/cancel', { id: sent.id })).status, 200);
  assert.equal((await call(ctx, emt, 'GET', '/api/pending')).body.letters.length, 0);
  assert.equal((await call(ctx, emt, 'POST', '/api/letters/answer', { id: sent.id, answer: 'yes' })).status, 409);
  assert.match((await call(ctx, emt, 'GET', `/api/letters/${sent.id}`)).body.html, /DOPIS STAŽEN/);
  const info = (await call(ctx, admin, 'GET', '/api/admin/letters?discordId=2')).body;
  assert.equal(info.letters[0].answerLabel, 'Staženo');
});

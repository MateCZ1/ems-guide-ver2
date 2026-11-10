// Zápis do služby: nástup / ukončení z webu i z Discordu, kontrola „jsi pořád
// ve službě?“, automatické ukončení (čeká na schválení vedením), oprava konce
// a výpočet prémií za období. Against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call, cron, discordFetch } from './support/real-worker.mjs';

const ago = (minutes) => new Date(Date.now() - minutes * 60e3).toISOString();
const shiftOf = (ctx, id = '2') => ctx.db.prepare('SELECT * FROM duty_shifts WHERE discord_id = ? ORDER BY started_at DESC').get(id);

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

test('nástup a ukončení na webu; dvakrát nastoupit nejde; role „Ve službě“ přijde a odejde', async () => {
  const ctx = makeEnv();
  ctx.db.prepare(`INSERT INTO bot_config (key, value, updated_at) VALUES ('duty_settings', '{"role":"1400000000000000088"}', 'x')`).run();
  const diego = await login(ctx, '2', READER);
  assert.equal((await call(ctx, diego, 'POST', '/api/duty/start')).status, 200);
  assert.equal((await call(ctx, diego, 'POST', '/api/duty/start')).status, 400, 'už je ve službě');
  assert.ok(ctx.sent.some((m) => m.roleChange?.member === '2' && m.roleChange.role === '1400000000000000088' && m.roleChange.add));
  const me = (await call(ctx, diego, 'GET', '/api/duty')).body;
  assert.ok(me.open);
  assert.equal(me.live.length, 1);
  ctx.db.prepare('UPDATE duty_shifts SET started_at = ?, last_confirmed_at = ?').run(ago(130), ago(130));
  assert.equal((await call(ctx, diego, 'POST', '/api/duty/end')).status, 200);
  const row = shiftOf(ctx);
  assert.equal(row.end_reason, 'manual');
  assert.equal(row.review, null, 'normální ukončení se počítá hned');
  assert.ok(ctx.sent.some((m) => m.roleChange?.member === '2' && !m.roleChange.add));
  assert.equal((await call(ctx, diego, 'GET', '/api/duty')).body.period.minutes, 130);
  // a suspended member can't start (the gate blocks the whole API)
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/admin/suspensions', { discordId: '2', reason: 'Kontrola služby', days: 1 });
  assert.equal((await call(ctx, diego, 'POST', '/api/duty/start')).status, 403);
});

test('zapomenutá služba: po 3 h otázka (DM s tlačítky), bez odpovědi konec k poslednímu potvrzení a čeká na schválení; nepočítá se', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  await call(ctx, diego, 'POST', '/api/duty/start');
  ctx.db.prepare('UPDATE duty_shifts SET started_at = ?, last_confirmed_at = ?').run(ago(200), ago(185));
  await cron(ctx, new Date().toISOString(), '*/15 * * * *');
  const dm = ctx.sent.find((m) => m.channel === 'dm-2' && /pořád ve službě/.test(m.content));
  assert.ok(dm, 'DM s otázkou');
  assert.deepEqual(dm.components[0].components.map((b) => b.custom_id.split(':')[1]), ['yes', 'end', 'earlier']);
  assert.ok(shiftOf(ctx).check_sent_at);
  assert.ok((await call(ctx, diego, 'GET', '/api/duty')).body.open.checkPending, 'i web ví, že se čeká na potvrzení');
  // nobody answered for 45 minutes
  ctx.db.prepare('UPDATE duty_shifts SET check_sent_at = ?').run(ago(46));
  await cron(ctx, new Date().toISOString(), '*/15 * * * *');
  const row = shiftOf(ctx);
  assert.equal(row.end_reason, 'timeout');
  assert.equal(row.review, 'pending');
  assert.equal(row.ended_at, row.last_confirmed_at, 'konec k poslednímu potvrzení');
  assert.equal((await call(ctx, diego, 'GET', '/api/duty')).body.period.minutes, 0, 'dokud vedení neschválí, nepočítá se');
  assert.ok(ctx.sent.some((m) => m.channel === 'dm-2' && /ukončena automaticky/.test(m.content)));

  // leadership approves it with a shorter end
  const admin = await login(ctx, '100', ADMIN);
  const overview = (await call(ctx, admin, 'GET', '/api/admin/duty')).body;
  assert.equal(overview.pendingShifts.length, 1);
  const end = new Date(Date.parse(row.started_at) + 60 * 60e3).toISOString();
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/duty/review', { id: row.id, decision: 'approve', endedAt: end })).status, 200);
  assert.equal((await call(ctx, diego, 'GET', '/api/duty')).body.period.minutes, 60);
});

test('maximální délka 12 h: služba se ukončí sama a čeká na schválení', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  await call(ctx, diego, 'POST', '/api/duty/start');
  ctx.db.prepare('UPDATE duty_shifts SET started_at = ?, last_confirmed_at = ?').run(ago(12 * 60 + 5), ago(10));
  await cron(ctx, new Date().toISOString(), '*/15 * * * *');
  const row = shiftOf(ctx);
  assert.equal(row.end_reason, 'max');
  assert.equal(row.review, 'pending');
  assert.equal(Date.parse(row.ended_at) - Date.parse(row.started_at), 12 * 3600e3);
});

test('tlačítka na Discordu: nastoupit / ukončit z panelu, odpověď na kontrolu a „skončil jsem dřív“', async () => {
  const ctx = makeEnv();
  const click = await clicker(ctx);
  const member = (id) => ({ user: { id }, roles: [] });
  const start = await click({ type: 3, guild_id: '999', member: member('2'), data: { custom_id: 'duty:start' } });
  assert.match(start.data.content, /Jsi ve službě/);
  assert.equal(start.data.flags, 64);
  assert.match((await click({ type: 3, guild_id: '999', member: member('2'), data: { custom_id: 'duty:start' } })).data.content, /Už jsi ve službě/);
  assert.match((await click({ type: 3, guild_id: '999', member: member('555777'), data: { custom_id: 'duty:start' } })).data.content, /jen zaměstnanci/);
  const row = shiftOf(ctx);
  assert.equal(row.source, 'discord');

  const yes = await click({ type: 3, user: { id: '2' }, message: { content: 'otázka' }, data: { custom_id: `duty:yes:${row.id}` } });
  assert.match(yes.data.content, /pokračuješ/);
  assert.match((await click({ type: 3, user: { id: '3' }, message: { content: 'x' }, data: { custom_id: `duty:yes:${row.id}` } })).data.content, /neplatí/, 'cizí služba');
  ctx.db.prepare('UPDATE duty_shifts SET started_at = ?').run(ago(240));
  const modal = await click({ type: 3, user: { id: '2' }, message: { content: 'x' }, data: { custom_id: `duty:earlier:${row.id}` } });
  assert.equal(modal.type, 9);
  const earlier = new Date(Date.now() - 60 * 60e3).toLocaleTimeString('cs-CZ', { timeZone: 'Europe/Prague', hour: '2-digit', minute: '2-digit' });
  const ended = await click({ type: 5, user: { id: '2' }, message: { content: 'x' }, data: { custom_id: `duty:time:${row.id}`, components: [{ type: 1, components: [{ type: 4, custom_id: 'time', value: earlier }] }] } });
  assert.match(ended.data.content, /Služba ukončena/);
  const after = shiftOf(ctx);
  assert.equal(after.end_reason, 'earlier');
  assert.ok(Math.abs(Date.parse(after.ended_at) - (Date.now() - 60 * 60e3)) < 2 * 60e3);
  assert.match((await click({ type: 3, guild_id: '999', member: member('2'), data: { custom_id: 'duty:stop' } })).data.content, /nejsi/);
});

test('oprava vlastní služby: jen zkrátit a jen do 24 h; vedení může upravit cokoliv', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  await call(ctx, diego, 'POST', '/api/duty/start');
  ctx.db.prepare('UPDATE duty_shifts SET started_at = ?, last_confirmed_at = ?').run(ago(300), ago(10));
  await call(ctx, diego, 'POST', '/api/duty/end');
  const row = shiftOf(ctx);
  assert.equal((await call(ctx, diego, 'POST', '/api/duty/correct', { id: row.id, endedAt: new Date(Date.parse(row.ended_at) + 60e3).toISOString() })).status, 400, 'prodloužit ne');
  const shorter = new Date(Date.parse(row.started_at) + 120 * 60e3).toISOString();
  assert.equal((await call(ctx, diego, 'POST', '/api/duty/correct', { id: row.id, endedAt: shorter })).status, 200);
  assert.equal(shiftOf(ctx).original_ended_at, row.ended_at, 'původní konec zůstane v záznamu');
  ctx.db.prepare('UPDATE duty_shifts SET ended_at = ?').run(ago(25 * 60));
  assert.equal((await call(ctx, diego, 'POST', '/api/duty/correct', { id: row.id, endedAt: ago(26 * 60) })).status, 400, 'po 24 h už ne');
  const olga = await login(ctx, '4', READER);
  assert.equal((await call(ctx, olga, 'POST', '/api/duty/correct', { id: row.id, endedAt: shorter })).status, 404, 'cizí ne');
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/duty/edit', { id: row.id, startedAt: ago(30 * 60), endedAt: ago(28 * 60) })).status, 200);
  assert.equal((await call(ctx, diego, 'GET', '/api/admin/duty')).status, 403);
});

test('prémie za období: hodiny × sazba (× koeficient hodnosti); jen super admin, jen jednou, jen po skončení období', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/duty/settings', { rate: 100 })).status, 403);
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/duty/settings', { checkHours: 3, replyMinutes: 45, maxHours: 12, periodDays: 14, periodStart: '2026-09-07', rate: 100, mode: 'time_rank', rankCoef: { EMT: 1, PM: 1.5 } })).status, 200);
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/duty/settings', { checkHours: 13, maxHours: 12 })).status, 400, 'kontrola musí být před maximem');
  // a finished period 2026-09-21 … 2026-10-04
  const shift = (id, who, start, minutes, review = null) => ctx.db.prepare('INSERT INTO duty_shifts (id, discord_id, member_name, started_at, ended_at, last_confirmed_at, review, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id, who, who, start, new Date(Date.parse(start) + minutes * 60e3).toISOString(), start, review, start);
  shift('a', '2', '2026-09-22T16:00:00.000Z', 150);        // EMT: 2.5 h
  shift('b', '3', '2026-09-25T16:00:00.000Z', 120);        // PM: 2 h × 1.5
  shift('c', '3', '2026-09-26T16:00:00.000Z', 600, 'pending');
  shift('d', '2', '2026-10-06T16:00:00.000Z', 60);         // next period
  const summary = (await call(ctx, superAdmin, 'GET', '/api/admin/duty?period=2026-09-23')).body;
  assert.equal(summary.period.start, '2026-09-21');
  const diego = summary.rows.find((r) => r.discordId === '2');
  const carla = summary.rows.find((r) => r.discordId === '3');
  assert.equal(diego.minutes, 150);
  assert.equal(diego.amount, 250);
  assert.equal(carla.minutes, 120, 'neschválená služba se nepočítá');
  assert.equal(carla.amount, 300);
  assert.equal(summary.pending, 1);
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/duty/bonuses', { period: '2026-09-21' })).status, 409, 'čeká na schválení');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/duty/bonuses', { period: '2026-09-21', ignorePending: true })).status, 403);
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/duty/bonuses', { period: '2026-09-21', ignorePending: true })).status, 200);
  const bonuses = ctx.db.prepare('SELECT discord_id, amount, awarded_on, reason FROM bonuses ORDER BY amount').all();
  assert.deepEqual(bonuses.map((b) => [b.discord_id, b.amount, b.awarded_on]), [['2', 250, '2026-10-04'], ['3', 300, '2026-10-04']]);
  assert.match(bonuses[0].reason, /Období 21\.09\.–04\.10\.: služba 2 h 30 min × 1 \(\$250\)/);
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/duty/bonuses', { period: '2026-09-21', ignorePending: true })).status, 400, 'podruhé ne');
  const current = (await call(ctx, superAdmin, 'GET', '/api/admin/duty')).body.period.start;
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/duty/bonuses', { period: current })).status, 400, 'běžící období ne');
});

test('prémie za lékařské zprávy: plná částka vystavujícímu i každému zúčastněnému lékaři; zrušené a jiné druhy ne', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  await call(ctx, superAdmin, 'POST', '/api/admin/duty/settings', { checkHours: 3, replyMinutes: 45, maxHours: 12, periodDays: 14, periodStart: '2026-09-07', rate: 0, recordRate: 50, mode: 'time' });
  const record = (id, kind, issuer, team, created, cancelled = null) => ctx.db.prepare(`INSERT INTO medical_records (id, number, code, public_token, kind, patient_name, fields_json, issued_by_id, issued_by_name, created_at, updated_at, cancelled_at)
    VALUES (?, ?, ?, ?, ?, 'P', ?, ?, ?, ?, ?, ?)`).run(id, `N-${id}`, `C-${id}`, `T-${id}`, kind, JSON.stringify({ _team: team.map((m) => ({ id: m, name: m })) }), issuer, issuer, created, created, cancelled);
  record('r1', 'report', '3', ['2', '4'], '2026-09-22T12:00:00.000Z');
  record('r2', 'report', '3', ['3'], '2026-09-23T12:00:00.000Z');            // issuer also listed in the team → once
  record('r3', 'report', '2', [], '2026-09-24T12:00:00.000Z', '2026-09-25T12:00:00.000Z'); // cancelled
  record('r4', 'sickleave', '2', [], '2026-09-24T12:00:00.000Z');             // not a medical report
  record('r5', 'report', '2', [], '2026-10-06T12:00:00.000Z');                // next period
  const summary = (await call(ctx, superAdmin, 'GET', '/api/admin/duty?period=2026-09-23')).body;
  const of = (id) => summary.rows.find((r) => r.discordId === id);
  assert.equal(of('3').records, 2);
  assert.equal(of('3').amount, 100);
  assert.equal(of('2').records, 1);
  assert.equal(of('2').amount, 50, 'bez služby, ale se zprávou');
  assert.equal(of('4').records, 1);
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/duty/bonuses', { period: '2026-09-21' })).status, 200, 'stačí sazba za zprávu');
  const reasons = ctx.db.prepare("SELECT discord_id, amount, reason FROM bonuses WHERE discord_id = '3'").get();
  assert.equal(reasons.amount, 100);
  assert.match(reasons.reason, /Období 21\.09\.–04\.10\.: 2 lékařské zprávy \(\$100\)/);
});

test('záznam výjezdu (XABCDE) se počítá jako potvrzení služby', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  await call(ctx, diego, 'POST', '/api/duty/start');
  ctx.db.prepare('UPDATE duty_shifts SET last_confirmed_at = ?, check_sent_at = ?').run(ago(200), ago(5));
  const saved = await call(ctx, diego, 'POST', '/api/call-records', { patientName: 'John Doe', sex: 'Muž', location: 'Vinewood', report: 'Kontrola', records: [], startedAt: new Date().toISOString() });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const row = shiftOf(ctx);
  assert.equal(row.check_sent_at, null);
  assert.ok(Date.now() - Date.parse(row.last_confirmed_at) < 60e3);
});

test('Služba oddělení: Chief vidí hodiny a jednotlivé služby svých lidí, jen pro čtení; člen ani cizí oddělení ne', async () => {
  const ctx = makeEnv();
  const insert = ctx.db.prepare("INSERT INTO duty_shifts (id, discord_id, member_name, started_at, ended_at, last_confirmed_at, review, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '2026-01-01T00:00:00.000Z')");
  insert.run('s1', '2', 'Diego', ago(300), ago(180), ago(180), null, 'web');          // 2 h, counted
  insert.run('s2', '2', 'Diego', ago(170), ago(110), ago(110), 'pending', 'web');     // auto-ended, waits for leadership
  insert.run('s3', '4', 'Olga', ago(200), ago(100), ago(100), null, 'web');           // another department
  insert.run('s4', '3', 'Carla', ago(30), null, ago(30), null, 'web');               // Chief on duty now
  const chief = await login(ctx, '3', READER);
  const view = await call(ctx, chief, 'GET', '/api/duty/department?id=kardiotest');
  assert.equal(view.status, 200, JSON.stringify(view.body));
  const diego = view.body.members.find((m) => m.discordId === '2');
  assert.equal(diego.minutes, 120, 'čekající služba se nepočítá');
  assert.equal(diego.shifts, 2);
  assert.equal(diego.pending, 1);
  assert.ok(view.body.members.find((m) => m.discordId === '3').open);
  assert.ok(!view.body.members.some((m) => m.discordId === '4'), 'jen členové oddělení');
  assert.deepEqual(view.body.shifts.map((s) => s.id).sort(), ['s1', 's2', 's4']);
  assert.deepEqual(view.body.live.map((s) => s.id), ['s4']);
  const member = await login(ctx, '2', READER);
  assert.equal((await call(ctx, member, 'GET', '/api/duty/department?id=kardiotest')).status, 403, 'člen bez Chiefa ne');
  assert.equal((await call(ctx, chief, 'GET', '/api/duty/department?id=chirurgtest')).status, 403, 'cizí oddělení ne');
  assert.equal((await call(ctx, chief, 'POST', '/api/admin/duty/review', { id: 's2', decision: 'approve' })).status, 403, 'schvaluje jen vedení');
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'GET', '/api/duty/department?id=chirurgtest')).status, 200, 'vedení vidí všechna oddělení');
});

test('super admin opraví svou službu kdykoli (začátek i konec, i prodloužit); zaměstnanec jen do 24 h a jen zkrátit', async () => {
  const ctx = makeEnv();
  const insert = ctx.db.prepare('INSERT INTO duty_shifts (id, discord_id, member_name, started_at, ended_at, last_confirmed_at, review, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  const weekAgo = Date.now() - 7 * 86400e3;
  const at = (ms) => new Date(ms).toISOString();
  insert.run('old-super', '101', 'Ben Super', at(weekAgo), at(weekAgo + 2 * 3600e3), at(weekAgo), 'approved', at(weekAgo));
  insert.run('old-reader', '2', 'Diego Ramirez', at(weekAgo), at(weekAgo + 2 * 3600e3), at(weekAgo), null, at(weekAgo));
  const ben = await login(ctx, '101', SUPER);
  const diego = await login(ctx, '2', READER);
  const fixed = await call(ctx, ben, 'POST', '/api/duty/correct', { id: 'old-super', startedAt: at(weekAgo - 3600e3), endedAt: at(weekAgo + 4 * 3600e3) });
  assert.equal(fixed.status, 200, JSON.stringify(fixed.body));
  const row = ctx.db.prepare("SELECT started_at, ended_at FROM duty_shifts WHERE id = 'old-super'").get();
  assert.equal(row.started_at, at(weekAgo - 3600e3));
  assert.equal(row.ended_at, at(weekAgo + 4 * 3600e3), 'prodloužit může');
  assert.equal((await call(ctx, ben, 'POST', '/api/duty/correct', { id: 'old-super', endedAt: at(Date.now() + 3600e3) })).status, 400, 'ne do budoucna');
  assert.equal((await call(ctx, diego, 'POST', '/api/duty/correct', { id: 'old-reader', endedAt: at(weekAgo + 3600e3) })).status, 400, 'zaměstnanec po 24 h ne');
});

test('prémie vládě: přepínač při vytvoření → náklad „Prémie zaměstnancům“ do vyúčtování; jinak jde vykázat dodatečně, jen jednou', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, superAdmin, 'POST', '/api/admin/duty/settings', { periodDays: 14, periodStart: '2026-09-07', rate: 100, mode: 'time' });
  const shift = (id, who, start, minutes) => ctx.db.prepare('INSERT INTO duty_shifts (id, discord_id, member_name, started_at, ended_at, last_confirmed_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, who, who, start, new Date(Date.parse(start) + minutes * 60e3).toISOString(), start, start);
  shift('a', '2', '2026-09-22T16:00:00.000Z', 120); // $200
  shift('b', '3', '2026-09-25T16:00:00.000Z', 60);  // $100
  shift('c', '2', '2026-10-06T16:00:00.000Z', 180); // next period: $300
  // with the switch: bonuses + one hospital cost to claim
  const first = await call(ctx, superAdmin, 'POST', '/api/admin/duty/bonuses', { period: '2026-09-21', forGovernment: true });
  assert.equal(first.status, 200, JSON.stringify(first.body));
  assert.equal(first.body.government, true);
  const claim = ctx.db.prepare("SELECT * FROM staff_expenses WHERE kind = 'bonus'").get();
  assert.deepEqual({ amount: claim.amount, status: claim.status, who: claim.discord_id, day: claim.spent_on }, { amount: 300, status: 'approved', who: null, day: '2026-10-04' });
  assert.match(claim.note, /Prémie za službu 21\.09\.–04\.10\. \(2 zaměstnanci\)/);
  assert.equal((await call(ctx, superAdmin, 'GET', '/api/admin/duty?period=2026-09-23')).body.applied.government, 'approved');
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/duty/bonuses/government', { period: '2026-09-21' })).status, 400, 'podruhé ne');
  // without it, it can be claimed later (super admin only)
  await call(ctx, superAdmin, 'POST', '/api/admin/duty/bonuses', { period: '2026-10-05' });
  assert.equal(ctx.db.prepare("SELECT COUNT(*) AS n FROM staff_expenses WHERE kind = 'bonus'").get().n, 1);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/duty/bonuses/government', { period: '2026-10-05' })).status, 403);
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/duty/bonuses/government', { period: '2026-10-05' })).status, 200);
  assert.equal(ctx.db.prepare("SELECT SUM(amount) AS s FROM staff_expenses WHERE kind = 'bonus'").get().s, 600);
  // the government settlement shows them in their own section, in the total
  await call(ctx, admin, 'POST', '/api/admin/gov-settlements/settings', { responsible: [{ name: 'Hana Vládní', onlineId: '700000000000000001' }], intervalDays: 7, startsOn: '2026-01-05', reminderDays: 3 });
  const created = await call(ctx, admin, 'POST', '/api/admin/gov-settlements', { from: '2026-09-21', to: '2026-10-18' });
  assert.equal(created.status, 200, JSON.stringify(created.body));
  const detail = (await call(ctx, admin, 'GET', `/api/admin/gov-settlements/${created.body.id}`)).body;
  assert.equal(detail.totals.bonuses, 600);
  assert.equal(detail.totals.total, 600);
  assert.match(detail.html, /Prémie zaměstnancům/);
  assert.equal((await call(ctx, superAdmin, 'GET', '/api/admin/duty?period=2026-09-23')).body.applied.government, 'claimed');
  // and who gets how much under each period
  const periods = detail.snapshot.costs.filter((item) => item.group === 'bonuses').sort((a, b) => a.date.localeCompare(b.date));
  assert.deepEqual(periods[0].people.map((p) => p.amount).sort((a, b) => a - b), [100, 200]);
  assert.deepEqual(periods[1].people.map((p) => p.amount), [300]);
  assert.match(periods[0].people.find((p) => p.amount === 200).detail, /^služba 2 h/);
  assert.match(detail.html, /vy-person/);
});

test('prémie vládě: jde vykázat i bez prémií za zápisy — jen za službu (i u starších období bez uložené části za službu)', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  await call(ctx, superAdmin, 'POST', '/api/admin/duty/settings', { periodDays: 14, periodStart: '2026-09-07', rate: 100, callRate: 50, mode: 'time' });
  const shift = (id, who, start, minutes) => ctx.db.prepare('INSERT INTO duty_shifts (id, discord_id, member_name, started_at, ended_at, last_confirmed_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, who, who, start, new Date(Date.parse(start) + minutes * 60e3).toISOString(), start, start);
  const callReport = (id, who, at) => ctx.db.prepare("INSERT INTO call_reports (id, number, patient_name, location, occurred_at, reason, outcome, answers_json, team_json, author_id, author_name, created_at, updated_at) VALUES (?, ?, 'X', 'Y', ?, 'fall', 'scene', '{}', '[]', ?, ?, ?, ?)")
    .run(id, `VJ-${id}`, at.slice(0, 16), who, who, at, at);
  shift('a', '2', '2026-09-22T16:00:00.000Z', 120); // $200 for service
  callReport('c1', '2', '2026-09-23T10:00:00.000Z'); // + $50 for a call
  callReport('c2', '3', '2026-09-24T10:00:00.000Z'); // + $50, no service
  const created = await call(ctx, superAdmin, 'POST', '/api/admin/duty/bonuses', { period: '2026-09-21', forGovernment: true, includeRecords: false });
  assert.equal(created.status, 200, JSON.stringify(created.body));
  const claim = ctx.db.prepare("SELECT amount, note FROM staff_expenses WHERE kind = 'bonus'").get();
  assert.equal(claim.amount, 200, 'jen služba, bez $100 za zápisy');
  assert.match(claim.note, /bez prémií za zápisy/);
  const applied = (await call(ctx, superAdmin, 'GET', '/api/admin/duty?period=2026-09-23')).body.applied;
  assert.deepEqual({ total: applied.total, duty: applied.dutyTotal }, { total: 300, duty: 200 });

  // an older run without the stored service part: worked out from the period again
  shift('b', '2', '2026-10-06T16:00:00.000Z', 60); // $100
  callReport('c3', '2', '2026-10-07T10:00:00.000Z'); // + $50
  await call(ctx, superAdmin, 'POST', '/api/admin/duty/bonuses', { period: '2026-10-05' });
  ctx.db.prepare("UPDATE duty_bonus_runs SET duty_total = NULL WHERE period_start = '2026-10-05'").run();
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/duty/bonuses/government', { period: '2026-10-05', includeRecords: false })).status, 200);
  assert.equal(ctx.db.prepare("SELECT amount FROM staff_expenses WHERE kind = 'bonus' AND spent_on = '2026-10-18'").get().amount, 100);
  // in the settlement each person's part is only the one for service (no one only with calls)
  await call(ctx, superAdmin, 'POST', '/api/admin/gov-settlements/settings', { responsible: [{ name: 'Hana Vládní', onlineId: '700000000000000001' }], intervalDays: 7, startsOn: '2026-01-05', reminderDays: 3 });
  const settlement = await call(ctx, superAdmin, 'POST', '/api/admin/gov-settlements', { from: '2026-09-21', to: '2026-10-18' });
  const shown = (await call(ctx, superAdmin, 'GET', `/api/admin/gov-settlements/${settlement.body.id}`)).body;
  const first = shown.snapshot.costs.find((item) => item.date === '2026-10-04');
  assert.deepEqual(first.people.map((p) => p.amount), [200]);
  assert.doesNotMatch(first.people[0].detail, /výjezd/);
});

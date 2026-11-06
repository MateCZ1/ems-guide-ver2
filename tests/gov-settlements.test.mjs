// Vyúčtování pro vládu: koncept → vydání (odkaz + „e-mail“) → vláda potvrdí / vrátí.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { ADMIN, READER, makeEnv, login, call, cron, pragueToday, shift, notificationsOf, discordFetch } from './support/real-worker.mjs';

const GOV = '700000000000000001';
const OTHER = '700000000000000002';
const publicGet = async (ctx, path, init = {}) => {
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent);
  try { return await worker.fetch(new Request(`https://ems.test${path}`, init), ctx.env, { waitUntil() {} }); } finally { globalThis.fetch = original; }
};
const decide = (ctx, path, cookie, fields) => publicGet(ctx, path, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Sec-Fetch-Site': 'same-origin', ...(cookie ? { Cookie: cookie } : {}) }, body: new URLSearchParams(fields).toString() });

async function verifyGov(ctx, path, discordId) {
  const start = await publicGet(ctx, `${path}/overit`);
  assert.equal(start.status, 302);
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const original = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'token' });
    if (url.endsWith('/users/@me')) return Response.json({ id: discordId, username: `gov_${discordId}` });
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const callback = await worker.fetch(new Request(`https://ems.test/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } }), ctx.env, { waitUntil() {} });
    assert.equal(callback.headers.get('location'), `${path}#potvrzeni`);
    const cookies = callback.headers.getSetCookie();
    assert.ok(!cookies.some((v) => v.startsWith('ems_session=') && !v.includes('Max-Age=0')), 'ověření nedává přístup na web');
    return cookies.find((v) => v.startsWith('ems_settlement_signer=')).split(';')[0];
  } finally {
    globalThis.fetch = original;
  }
}

function seed(ctx, day) {
  const now = new Date().toISOString();
  const cost = ctx.db.prepare(`INSERT INTO staff_expenses (id, discord_id, member_name, kind, vehicle_id, vehicle_label, amount, spent_on, note, status, created_by_id, created_by_name, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  cost.run('c-fuel', '2', 'EMT-1 Diego Ramirez', 'fuel', 'v1', 'MED-4 (Ambulance)', 300, day, null, 'approved', '2', 'Diego Ramirez', now, now);
  cost.run('c-repair', '2', 'EMT-1 Diego Ramirez', 'repair', 'v1', 'MED-4 (Ambulance)', 1200, day, 'výměna pneumatik', 'approved', '2', 'Diego Ramirez', now, now);
  cost.run('c-license', null, null, 'license', null, null, 5000, day, null, 'approved', '100', 'Emily Admin', now, now);
  cost.run('c-pending', '2', 'EMT-1 Diego Ramirez', 'fuel', 'v1', 'MED-4 (Ambulance)', 99, day, null, 'pending', '2', 'Diego Ramirez', now, now);
  ctx.db.prepare(`INSERT INTO agency_treatments (id, agency_key, agency_label, patient_name, patient_badge, items, total, percent, material, treated_by_id, treated_by_name, treated_on, source, status, created_at, updated_at)
    VALUES ('t1', 'safr', 'SAFR', 'John Doe', '1234', ?, 1650, 50, 825, '2', 'EMT-1 Diego Ramirez', ?, 'web', 'recorded', ?, ?)`)
    .run(JSON.stringify([{ name: 'Sešití rány', price: 700, qty: 2 }, { name: 'Infuze', price: 250, qty: 1 }]), day, now, now);
}

test('vyúčtování: koncept natáhne nevykázané položky, vydání pošle e-mail, vláda potvrdí → Finance + k vyplacení', async () => {
  const ctx = makeEnv();
  const day = shift(pragueToday(), -3);
  seed(ctx, day);
  const admin = await login(ctx, '100', ADMIN);
  const diego = await login(ctx, '2', READER);
  assert.equal((await call(ctx, diego, 'GET', '/api/admin/gov-settlements')).status, 403);

  // settings
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/gov-settlements/settings', { responsible: [{ name: 'Gov', onlineId: 'abc' }], intervalDays: 7, startsOn: '2026-01-07', reminderDays: 3 })).status, 400, 'online ID musí být číslo');
  const settings = await call(ctx, admin, 'POST', '/api/admin/gov-settlements/settings', { responsible: [{ name: 'Hana Vládní', onlineId: GOV }], intervalDays: 7, startsOn: '2026-01-07', reminderDays: 3 });
  assert.equal(settings.status, 200, JSON.stringify(settings.body));

  const created = await call(ctx, admin, 'POST', '/api/admin/gov-settlements', { from: shift(day, -7), to: pragueToday() });
  assert.equal(created.status, 200, JSON.stringify(created.body));
  assert.match(created.body.number, /^SAMS-VY-\d{4}-001$/);
  assert.equal(created.body.claimed, 4, 'schválené náklady + ošetření, ne čekající');
  assert.equal(ctx.db.prepare("SELECT status FROM staff_expenses WHERE id = 'c-pending'").get().status, 'pending');

  const detail = (await call(ctx, admin, 'GET', `/api/admin/gov-settlements/${created.body.id}`)).body;
  assert.deepEqual({ v: detail.totals.vehicles, t: detail.totals.treatments, l: detail.totals.licences, all: detail.totals.total }, { v: 1500, t: 825, l: 5000, all: 7325 });
  assert.match(detail.html, /MED-4/);
  assert.match(detail.html, /Sešití rány × 2/);
  assert.equal(detail.publicUrl, null, 'koncept nemá odkaz');
  const token = ctx.db.prepare('SELECT public_token FROM gov_settlements').get().public_token;
  assert.equal((await publicGet(ctx, `/vyuctovani/${token}`)).status, 404, 'koncept není veřejný');

  // exclude the licence → back among unclaimed
  assert.equal((await call(ctx, admin, 'POST', `/api/admin/gov-settlements/${created.body.id}/exclude`, { id: 'c-license' })).body.done, 1);
  assert.equal(ctx.db.prepare("SELECT status, settlement_id FROM staff_expenses WHERE id = 'c-license'").get().status, 'approved');

  ctx.sent.length = 0;
  const issued = await call(ctx, admin, 'POST', `/api/admin/gov-settlements/${created.body.id}/issue`, {});
  assert.equal(issued.status, 200, JSON.stringify(issued.body));
  assert.equal(issued.body.mail.sent, 1);
  const mail = ctx.sent.find((item) => item.channel === `dm-${GOV}`);
  assert.match(mail.content, /Účetní systém SAMS/);
  assert.match(mail.content, /Komu:\*\* Hana Vládní/);
  assert.match(mail.content, /Materiál při ošetření složek: \*\*825 \$\*\*/, 'u ošetření jen materiál');
  assert.doesNotMatch(mail.content, /1 650/, 'plná cena ošetření v e-mailu ne');
  assert.match(mail.content, /neodpovídejte/);
  assert.equal(mail.components[0].components[0].url, `https://ems.test/vyuctovani/${token}`);

  // public: anyone reads; only the responsible person decides
  const page = await (await publicGet(ctx, `/vyuctovani/${token}`)).text();
  assert.match(page, /Vyúčtování nákladů k proplacení/);
  assert.match(page, /Ověřit online ID/);
  assert.doesNotMatch(page, /Discord/, 'veřejně jen „online ID“');
  const stranger = await verifyGov(ctx, `/vyuctovani/${token}`, OTHER);
  assert.equal((await decide(ctx, `/vyuctovani/${token}`, stranger, { action: 'confirm', name: 'Cizí Člověk', agree: '1' })).status, 403);
  const gov = await verifyGov(ctx, `/vyuctovani/${token}`, GOV);
  assert.equal((await decide(ctx, `/vyuctovani/${token}`, gov, { action: 'confirm', name: 'Hana Vládní' })).status, 400, 'bez souhlasu ne');
  const done = await decide(ctx, `/vyuctovani/${token}`, gov, { action: 'confirm', name: 'Hana Vládní', agree: '1' });
  assert.equal(done.status, 303);

  const income = ctx.db.prepare("SELECT * FROM expenses WHERE category = 'gov_settlement'").get();
  assert.equal(income.amount, 2325);
  assert.equal(income.direction, 'in');
  assert.deepEqual(ctx.db.prepare("SELECT id, status FROM staff_expenses WHERE id IN ('c-fuel', 'c-repair') ORDER BY id").all().map((row) => row.status), ['reimbursed', 'reimbursed']);
  assert.equal(ctx.db.prepare("SELECT status FROM agency_treatments WHERE id = 't1'").get().status, 'reimbursed');
  assert.ok(notificationsOf(ctx, '2').some((item) => /Vláda proplatila tvoje náklady 1 500/.test(item.message.replace(/ /g, ' '))), 'zaměstnanec ví, že bude vyplaceno');
  assert.ok(notificationsOf(ctx, '100').some((item) => /potvrdila proplacení/.test(item.message)));
  assert.ok(ctx.sent.some((item) => item.channel === `dm-${GOV}` && /Potvrzení proplacení/.test(item.content)));
  // the employee payout flow picks it up
  const payout = await call(ctx, admin, 'POST', '/api/admin/staff-expenses/payout', { discordId: '2' });
  assert.equal(payout.body.total, 1500);
  const paidPage = await (await publicGet(ctx, `/vyuctovani/${token}`)).text();
  assert.match(paidPage, /Proplaceno/);
  assert.doesNotMatch(paidPage, /name="action"/, 'po rozhodnutí už žádný formulář');
});

test('vyúčtování: vláda vrátí s připomínkami → opravená verze na stejném odkazu, historie verzí', async () => {
  const ctx = makeEnv();
  const day = shift(pragueToday(), -2);
  seed(ctx, day);
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/gov-settlements/settings', { responsible: [{ name: 'Hana Vládní', onlineId: GOV }], intervalDays: 14, startsOn: '2026-01-07', reminderDays: 0 })).status, 200);
  const { id } = (await call(ctx, admin, 'POST', '/api/admin/gov-settlements', { from: shift(day, -5), to: pragueToday() })).body;
  assert.equal((await call(ctx, admin, 'POST', `/api/admin/gov-settlements/${id}/issue`, {})).status, 200);
  const token = ctx.db.prepare('SELECT public_token FROM gov_settlements').get().public_token;
  const gov = await verifyGov(ctx, `/vyuctovani/${token}`, GOV);
  assert.equal((await decide(ctx, `/vyuctovani/${token}`, gov, { action: 'return', name: 'Hana Vládní', note: '' })).status, 400, 'připomínky povinné');
  assert.equal((await decide(ctx, `/vyuctovani/${token}`, gov, { action: 'return', name: 'Hana Vládní', note: 'Licence nepatří do tohoto období.' })).status, 303);
  assert.equal(ctx.db.prepare('SELECT status FROM gov_settlements').get().status, 'returned');
  assert.ok(notificationsOf(ctx, '100').some((item) => /vrátila vyúčtování/.test(item.message)));

  assert.equal((await call(ctx, admin, 'POST', `/api/admin/gov-settlements/${id}/exclude`, { id: 'c-license' })).status, 200);
  ctx.sent.length = 0;
  const again = await call(ctx, admin, 'POST', `/api/admin/gov-settlements/${id}/issue`, {});
  assert.equal(again.body.version, 2);
  assert.match(ctx.sent.find((item) => item.channel === `dm-${GOV}`).content, /Opravené vyúčtování .* \(verze 2\)/);
  const page = await (await publicGet(ctx, `/vyuctovani/${token}`)).text();
  assert.match(page, /Historie verzí/);
  assert.match(page, /Licence nepatří do tohoto období/);
  const old = await (await publicGet(ctx, `/vyuctovani/${token}?verze=1`)).text();
  assert.match(old, /NAHRAZENO VERZÍ 2/);
  assert.doesNotMatch(old, /name="action"/, 'o staré verzi se nerozhoduje');

  // cancelling releases the items
  assert.equal((await call(ctx, admin, 'POST', `/api/admin/gov-settlements/${id}/cancel`, {})).status, 400, 'důvod povinný');
  assert.equal((await call(ctx, admin, 'POST', `/api/admin/gov-settlements/${id}/cancel`, { reason: 'Omyl' })).status, 200);
  assert.equal(ctx.db.prepare("SELECT status FROM agency_treatments WHERE id = 't1'").get().status, 'recorded');
});

test('vyúčtování: období po–ne, chybějící vyúčtování v „Co na tebe čeká“ + upozornění v pondělí v 8:00, upomínka vládě po X dnech', async () => {
  const ctx = makeEnv();
  seed(ctx, '2026-03-02');
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/gov-settlements/settings', { responsible: [{ name: 'Hana Vládní', onlineId: GOV }], intervalDays: 7, startsOn: '2026-01-07', reminderDays: 2 })).status, 200);
  const status = (await call(ctx, admin, 'GET', '/api/admin/gov-settlements/status')).body;
  assert.equal(status.missing, true);
  assert.equal(new Date(`${status.to}T12:00:00Z`).getUTCDay(), 0, 'období končí v neděli (středa ze starého nastavení se posune na pondělí)');
  assert.equal(status.waiting, 4);
  ctx.db.prepare("INSERT INTO bot_settings (event_key, enabled, target, mention_role) VALUES ('gov_settlement', 1, '1200000000000000901', '')").run();
  await cron(ctx, '2026-10-19T10:00:00Z'); // Monday 12:00 Prague — not yet the hour
  assert.equal(ctx.sent.filter((item) => /Chybí vyúčtování pro vládu/.test(item.content || '')).length, 0);
  await cron(ctx, '2026-10-19T06:00:00Z'); // Monday 8:00 Prague
  assert.equal(ctx.sent.filter((item) => /Chybí vyúčtování pro vládu/.test(item.content || '')).length, 1);
  await cron(ctx, '2026-10-20T06:00:00Z');
  assert.equal(ctx.sent.filter((item) => /Chybí vyúčtování pro vládu/.test(item.content || '')).length, 1, 'jen jednou za období');

  const { id } = (await call(ctx, admin, 'POST', '/api/admin/gov-settlements', { from: status.from, to: status.to })).body;
  await call(ctx, admin, 'POST', `/api/admin/gov-settlements/${id}/issue`, {});
  ctx.db.prepare("UPDATE gov_settlement_versions SET issued_at = '2026-01-01T00:00:00.000Z'").run();
  ctx.db.prepare("UPDATE gov_settlement_mails SET sent_at = '2026-01-01T00:00:00.000Z'").run();
  ctx.sent.length = 0;
  await cron(ctx, '2026-10-21T08:00:00Z'); // 10:00 Prague
  assert.ok(ctx.sent.some((item) => item.channel === `dm-${GOV}` && /Upomínka/.test(item.content)));
  ctx.sent.length = 0;
  await cron(ctx, '2026-10-22T08:00:00Z');
  assert.ok(!ctx.sent.some((item) => item.channel === `dm-${GOV}`), 'upomínka jen jednou za verzi');
});

test('opravy jen k evidenci: autoservis místo poznámky, ve vyúčtování zvlášť a mimo částku; po proplacení „Evidováno“, nic k vyplacení', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const sup = await login(ctx, '101', (await import('./support/real-worker.mjs')).SUPER);
  const diego = await login(ctx, '2', READER);
  const day = shift(pragueToday(), -2);
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT OR IGNORE INTO vehicles (id, callsign, model, status, created_at, updated_at) VALUES ('v1', 'MED-4', 'Ambulance', 'active', ?, ?)").run(now, now);
  // a repair recorded before the switch, already approved → follows the switch
  ctx.db.prepare(`INSERT INTO staff_expenses (id, discord_id, member_name, kind, vehicle_id, vehicle_label, amount, spent_on, note, status, created_by_id, created_by_name, created_at, updated_at)
    VALUES ('c-old', '2', 'EMT-1 Diego Ramirez', 'repair', 'v1', 'MED-4 (Ambulance)', 800, ?, 'stará oprava', 'approved', '2', 'Diego', ?, ?)`).run(day, now, now);

  // leadership fills the workshops; only admins may
  assert.equal((await call(ctx, diego, 'POST', '/api/admin/staff-expenses/workshops', { workshops: [{ name: 'X' }] })).status, 403);
  const shops = (await call(ctx, admin, 'POST', '/api/admin/staff-expenses/workshops', { workshops: [{ name: 'LS Customs Burton' }, { name: 'Benny\'s' }, { name: '' }] })).body.workshops;
  assert.deepEqual(shops.map((item) => item.name), ['LS Customs Burton', 'Benny\'s']);
  // super admin: repairs pick a workshop and are only recorded
  const kinds = (await call(ctx, admin, 'GET', '/api/admin/staff-expenses')).body.kinds.map((kind) => (kind.key === 'repair' ? { ...kind, workshop: true, billable: false } : kind));
  assert.equal((await call(ctx, sup, 'POST', '/api/admin/staff-expenses/kinds', { kinds })).status, 200);
  assert.equal(ctx.db.prepare("SELECT billable FROM staff_expenses WHERE id = 'c-old'").get().billable, 0, 'neúčtovaná oprava platí i pro dosud nevykázané');

  const base = { kind: 'repair', vehicleId: 'v1', amount: 1200, spentOn: day };
  assert.match((await call(ctx, diego, 'POST', '/api/staff-expenses', base)).body.error, /autoservis/, 'autoservis povinný, poznámka ne');
  assert.equal((await call(ctx, diego, 'POST', '/api/staff-expenses', { kind: 'fuel', vehicleId: 'v1', amount: 0, spentOn: day })).status, 400, 'účtovaný náklad nemůže být 0 $');
  const free = await call(ctx, diego, 'POST', '/api/staff-expenses', { ...base, amount: 0, workshopId: shops[0].id });
  assert.equal(free.status, 200, 'evidovaná oprava může být 0 $');
  assert.equal((await call(ctx, diego, 'DELETE', '/api/staff-expenses', { id: free.body.id })).status, 200);
  assert.equal((await call(ctx, diego, 'POST', '/api/staff-expenses', { ...base, amount: '', workshopId: shops[0].id })).status, 400, 'prázdná částka ne');
  const repair = await call(ctx, diego, 'POST', '/api/staff-expenses', { ...base, workshopId: shops[0].id });
  assert.equal(repair.status, 200, JSON.stringify(repair.body));
  await call(ctx, diego, 'POST', '/api/staff-expenses', { kind: 'fuel', vehicleId: 'v1', amount: 300, spentOn: day });
  const mine = (await call(ctx, diego, 'GET', '/api/staff-expenses')).body;
  assert.equal(mine.items.find((item) => item.kind === 'repair' && item.workshop).workshop, 'LS Customs Burton');
  const ids = mine.items.filter((item) => item.status === 'pending').map((item) => item.id);
  await call(ctx, admin, 'POST', '/api/admin/staff-expenses/review', { ids, decision: 'approve' });
  assert.equal((await call(ctx, diego, 'GET', '/api/staff-expenses')).body.totals.onTheWay, 300, 'evidované opravy se nikomu nevrací');
  // leadership records one "from the till": no Finance row, nothing was paid
  await call(ctx, admin, 'POST', '/api/admin/staff-expenses', { kind: 'repair', vehicleId: 'v1', amount: 500, spentOn: day, workshopId: shops[1].id });
  assert.equal(ctx.db.prepare("SELECT COUNT(*) AS n FROM expenses WHERE note LIKE 'Oprava%'").get().n, 0);

  await call(ctx, admin, 'POST', '/api/admin/gov-settlements/settings', { responsible: [{ name: 'Hana Vládní', onlineId: GOV }], intervalDays: 7, startsOn: '2026-01-07', reminderDays: 3 });
  const { id } = (await call(ctx, admin, 'POST', '/api/admin/gov-settlements', { from: shift(day, -3), to: pragueToday() })).body;
  const detail = (await call(ctx, admin, 'GET', `/api/admin/gov-settlements/${id}`)).body;
  assert.deepEqual({ vehicles: detail.totals.vehicles, logged: detail.totals.logged, total: detail.totals.total }, { vehicles: 300, logged: 2500, total: 300 });
  assert.match(detail.html, /Evidované náklady \(neúčtují se\)/);
  assert.match(detail.html, /LS Customs Burton/);
  assert.match(detail.html, /Celkem k proplacení<\/span><b>300/);
  await call(ctx, admin, 'POST', `/api/admin/gov-settlements/${id}/issue`, {});
  const token = ctx.db.prepare('SELECT public_token FROM gov_settlements').get().public_token;
  const gov = await verifyGov(ctx, `/vyuctovani/${token}`, GOV);
  await decide(ctx, `/vyuctovani/${token}`, gov, { action: 'confirm', name: 'Hana Vládní', agree: '1' });
  assert.equal(ctx.db.prepare("SELECT amount FROM expenses WHERE category = 'gov_settlement'").get().amount, 300);
  assert.deepEqual(ctx.db.prepare("SELECT kind, status FROM staff_expenses ORDER BY kind, status").all().map((row) => `${row.kind}:${row.status}`), ['fuel:reimbursed', 'repair:logged', 'repair:logged', 'repair:logged']);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/staff-expenses/payout', { discordId: '2' })).body.total, 300, 'vyplatí se jen tankování');
});

test('číslo vyúčtování: po smazání staršího nekoliduje s existujícím', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const make = () => call(ctx, admin, 'POST', '/api/admin/gov-settlements', { from: shift(pragueToday(), -5), to: pragueToday() });
  const first = await make();
  await make();
  ctx.db.prepare('DELETE FROM gov_settlements WHERE id = ?').run(first.body.id);
  const next = await make();
  assert.equal(next.status, 200, JSON.stringify(next.body));
  assert.match(next.body.number, /-003$/);
});

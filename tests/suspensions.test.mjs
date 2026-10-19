// Suspendace: admin locks a member out of the web; the member sees only the
// reason and can appeal once. Against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call, cron, discordFetch } from './support/real-worker.mjs';

// a page or form request (not JSON) — what the suspended person's browser does
async function raw(ctx, cookie, method, path, form) {
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent);
  try {
    const response = await worker.fetch(new Request(`https://ems.test${path}`, {
      method,
      headers: { Cookie: cookie, 'Sec-Fetch-Site': 'same-origin', ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
      body: form ? new URLSearchParams(form).toString() : undefined,
    }), ctx.env);
    return { status: response.status, text: await response.text() };
  } finally {
    globalThis.fetch = original;
  }
}

test('suspendace: správce ji dá, člověk se nedostane na web, vidí důvod; zapíše se do disciplinárky a přijde DM', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const diego = await login(ctx, '2', READER);
  assert.equal((await call(ctx, diego, 'GET', '/api/roster')).status, 200);

  const created = await call(ctx, admin, 'POST', '/api/admin/suspensions', { discordId: '2', reason: 'Opakované porušení předpisů', days: 3 });
  assert.equal(created.status, 200);

  const blocked = await call(ctx, diego, 'GET', '/api/roster');
  assert.equal(blocked.status, 403);
  assert.equal(blocked.body.suspended, true);
  const page = await raw(ctx, diego, 'GET', '/intranet');
  assert.equal(page.status, 403);
  assert.match(page.text, /Máš suspendaci do/);
  assert.match(page.text, /Opakované porušení předpisů/);

  assert.ok(ctx.sent.some((m) => m.channel === 'dm-2' && /suspendaci/.test(m.content)), 'DM od bota');
  const records = (await call(ctx, admin, 'GET', '/api/admin/discipline?discordId=2')).body;
  assert.equal(records.records[0].kind, 'suspension');
  assert.equal(records.records[0].kindLabel, 'Suspendace');
  assert.equal(records.suspensions[0].active, true);
  const roster = (await call(ctx, admin, 'GET', '/api/roster')).body;
  assert.ok(roster.members.find((m) => m.discordId === '2').suspendedUntil);
  assert.equal(roster.members.find((m) => m.discordId === '2').discipline.suspension, 1);
});

test('suspendace: běžný člen ji dát nemůže, sebe ani super admina suspendovat nejde, dvě naráz taky ne', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const reader = await login(ctx, '4', READER);
  assert.equal((await call(ctx, reader, 'POST', '/api/admin/suspensions', { discordId: '2', reason: 'test', days: 1 })).status, 403);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/suspensions', { discordId: '100', reason: 'sám sebe', days: 1 })).status, 400);
  const superAdmin = await call(ctx, admin, 'POST', '/api/admin/suspensions', { discordId: '101', reason: 'super admin', days: 1 });
  assert.equal(superAdmin.status, 400);
  assert.match(superAdmin.body.error, /Super admina/);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/suspensions', { discordId: '2', reason: 'xx', days: 1 })).status, 400, 'krátký důvod');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/suspensions', { discordId: '2', reason: 'Důvod', days: 500 })).status, 400, 'moc dlouhá');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/suspensions', { discordId: '2', reason: 'Důvod', days: null })).status, 200, 'do odvolání');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/suspensions', { discordId: '2', reason: 'Znovu', days: 1 })).status, 400);
});

test('odvolání: jednou, přijde jako Zpráva vedení; zrušení vrátí přístup a odebere roli', async () => {
  const ctx = makeEnv();
  ctx.db.prepare("INSERT INTO bot_config (key, value, updated_at) VALUES ('suspended_role', '1400000000000000077', '2026-01-01T00:00:00Z')").run();
  const admin = await login(ctx, '100', ADMIN);
  const diego = await login(ctx, '2', READER);
  const { body: { id } } = await call(ctx, admin, 'POST', '/api/admin/suspensions', { discordId: '2', reason: 'Hrubé chování', days: 7 });
  assert.ok(ctx.sent.some((m) => m.roleChange && m.roleChange.member === '2' && m.roleChange.role === '1400000000000000077' && m.roleChange.add));

  const appeal = await raw(ctx, diego, 'POST', '/suspendace/odvolani', { text: 'Prosím o přehodnocení, šlo o nedorozumění.' });
  assert.equal(appeal.status, 200);
  assert.match(appeal.text, /předali vedení/);
  const thread = ctx.db.prepare('SELECT * FROM leadership_threads WHERE author_id = ?').get('2');
  assert.match(thread.subject, /Odvolání proti suspendaci/);
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '100' AND kind = 'leadership_message'").get());
  const again = await raw(ctx, diego, 'POST', '/suspendace/odvolani', { text: 'Ještě jednou to zkouším napsat.' });
  assert.equal(again.status, 403);
  assert.equal(ctx.db.prepare("SELECT COUNT(*) AS n FROM leadership_threads WHERE author_id = '2'").get().n, 1);

  assert.equal((await call(ctx, admin, 'POST', '/api/admin/suspensions/lift', { id, note: 'Odvolání uznáno' })).status, 200);
  assert.equal((await call(ctx, diego, 'GET', '/api/roster')).status, 200);
  assert.ok(ctx.sent.some((m) => m.roleChange && m.roleChange.member === '2' && !m.roleChange.add));
  assert.ok(ctx.sent.some((m) => m.channel === 'dm-2' && /zrušena/.test(m.content)));
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/suspensions/lift', { id })).status, 400, 'podruhé už ne');
});

test('suspendace sama skončí: hodinová úloha vrátí roli a pošle DM, přístup je zpátky', async () => {
  const ctx = makeEnv();
  ctx.db.prepare("INSERT INTO bot_config (key, value, updated_at) VALUES ('suspended_role', '1400000000000000077', '2026-01-01T00:00:00Z')").run();
  const admin = await login(ctx, '100', ADMIN);
  const diego = await login(ctx, '2', READER);
  await call(ctx, admin, 'POST', '/api/admin/suspensions', { discordId: '2', reason: 'Na jeden den', days: 1 });
  // the day has passed
  ctx.db.prepare("UPDATE suspensions SET ends_at = '2020-01-01T00:00:00.000Z', starts_at = '2019-12-31T00:00:00.000Z'").run();
  await cron(ctx, new Date().toISOString());
  assert.ok(ctx.db.prepare('SELECT ended_at FROM suspensions').get().ended_at);
  assert.ok(ctx.sent.some((m) => m.channel === 'dm-2' && /skončila/.test(m.content)));
  assert.ok(ctx.sent.some((m) => m.roleChange && m.roleChange.member === '2' && !m.roleChange.add));
  // a fresh login (other isolates have no cached row)
  assert.equal((await call(ctx, await login(ctx, '2', READER), 'GET', '/api/roster')).status, 200);
  void diego;
});

test('suspendovaný se nepočítá do kontroly aktivity a ze správců vypadne z otevřeného hlasování', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/admin/suspensions', { discordId: '2', reason: 'Kontrola', days: 5 });
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/activity-checks', { days: 3 })).status, 200);
  const checks = (await call(ctx, admin, 'GET', '/api/admin/activity-checks')).body.checks;
  assert.ok(!checks[0].missing.some((person) => person.id === '2'), 'suspendovaný nechybí');

  // a pending promotion vote where admin 100 still has to vote
  ctx.db.prepare("INSERT INTO promotion_requests (id, discord_id, applicant_name, current_position, desired_position, status, created_at, deadline_at, reminder_stage) VALUES ('pr1', '4', 'Olga', 'EMT', 'PM', 'pending', '2026-01-01T00:00:00Z', '2099-01-01T00:00:00Z', 0)").run();
  ctx.db.prepare("INSERT INTO promotion_votes (request_id, voter_id, voter_name, vote) VALUES ('pr1', '100', 'Emily', NULL), ('pr1', '101', 'Ben', 'for')").run();
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/suspensions', { discordId: '100', reason: 'Správce na chvíli mimo', days: 2 })).status, 200);
  assert.equal(ctx.db.prepare("SELECT COUNT(*) AS n FROM promotion_votes WHERE request_id = 'pr1'").get().n, 1);
  assert.equal(ctx.db.prepare("SELECT status FROM promotion_requests WHERE id = 'pr1'").get().status, 'approved', 'zbylý hlas rozhodl');
});

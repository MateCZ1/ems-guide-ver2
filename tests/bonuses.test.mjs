// Prémie — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call, pragueToday, shift } from './support/real-worker.mjs';

const WEEK = '/api/admin/bonuses?week=2026-09-17'; // týden 14. 9. (po) – 20. 9. (ne)

test('prémie zapisuje jen admin; vyplaceno se propíše do výdajů, zrušit ho smí jen super admin', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  assert.equal((await call(ctx, reader, 'GET', '/api/admin/bonuses')).status, 403);
  assert.equal((await call(ctx, reader, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 500, reason: 'x', awardedOn: '2026-09-17' })).status, 403);

  const admin = await login(ctx, '100', ADMIN);
  const boss = await login(ctx, '101', SUPER);
  const noReason = await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 20, reason: '', awardedOn: '2026-09-30' });
  assert.equal(noReason.status, 200, 'důvod je nepovinný');
  await call(ctx, admin, 'POST', '/api/admin/bonuses/paid', { id: noReason.body.id, paid: true, paidOn: '2026-09-30' });
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-30')).body.expenses[0].note, 'Prémie');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: 'nikdo', amount: 500, reason: 'x', awardedOn: '2026-09-17' })).status, 400, 'jen zaměstnanci');
  const created = await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 500, reason: 'Školení PD', awardedOn: '2026-09-17' });
  assert.equal(created.status, 200);
  const id = created.body.id;

  let list = (await call(ctx, admin, 'GET', WEEK)).body;
  assert.deepEqual(list.week, { start: '2026-09-14', end: '2026-09-20', current: false }, 'výchozí týden pondělí–neděle');
  assert.equal(list.weekStartDay, 1);
  assert.equal(list.unpaidTotal, 500);
  assert.equal(list.bonuses[0].memberName, 'EMT-1 Diego Ramirez');
  assert.equal(list.canUndo, false);
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/bonuses?week=2026-09-23')).body.bonuses.length, 0, 'jiný týden');
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-18')).body.total, 0, 'nevyplacená prémie není výdaj');

  assert.equal((await call(ctx, admin, 'POST', '/api/admin/bonuses/paid', { id, paid: true, paidOn: '2026-09-18' })).status, 200);
  const week = (await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-18')).body;
  assert.equal(week.total, 500);
  assert.equal(week.expenses[0].note, 'Prémie: Školení PD');
  assert.equal(week.expenses[0].fromBonus, true);
  await call(ctx, admin, 'POST', '/api/admin/bonuses/paid', { id, paid: true });
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-18')).body.expenses.length, 1, 'dvakrát se nevyplatí');

  await call(ctx, admin, 'POST', '/api/admin/bonuses', { id, discordId: '2', amount: 750, reason: 'Školení PD + FD', awardedOn: '2026-09-17' });
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-18')).body.total, 750, 'úprava vyplacené mění i výdaj');

  // un-paying, deleting the bonus or its expense: super admin only
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/bonuses/paid', { id, paid: false })).status, 403);
  assert.equal((await call(ctx, admin, 'DELETE', '/api/admin/bonuses', { id })).status, 403);
  assert.equal((await call(ctx, admin, 'DELETE', '/api/admin/expenses', { id: week.expenses[0].id })).status, 403);
  assert.equal((await call(ctx, boss, 'GET', WEEK)).body.canUndo, true);
  assert.equal((await call(ctx, boss, 'POST', '/api/admin/bonuses/paid', { id, paid: false })).status, 200);
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-18')).body.total, 0, 'zrušení výdaj smaže');
  assert.equal((await call(ctx, admin, 'GET', WEEK)).body.unpaidTotal, 750);
});

test('nevyplacené z minulých týdnů se hlásí; smazání výdaje/prémie super adminem', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const boss = await login(ctx, '101', SUPER);
  const lastWeek = shift(pragueToday(), -7);
  const a = (await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 100, reason: 'A', awardedOn: lastWeek })).body.id;
  const b = (await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 200, reason: 'B', awardedOn: lastWeek })).body.id;
  await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 50, reason: 'Tento týden', awardedOn: pragueToday() });

  let now = (await call(ctx, admin, 'GET', '/api/admin/bonuses')).body;
  assert.equal(now.week.current, true);
  assert.equal(now.overdue.count, 2, 'jen minulé týdny');
  assert.equal(now.overdue.total, 300);

  const expenseA = (await call(ctx, admin, 'POST', '/api/admin/bonuses/paid', { id: a, paid: true })).body.expenseId;
  await call(ctx, admin, 'POST', '/api/admin/bonuses/paid', { id: b, paid: true });
  now = (await call(ctx, admin, 'GET', '/api/admin/bonuses')).body;
  assert.equal(now.overdue.count, 0);

  await call(ctx, boss, 'DELETE', '/api/admin/expenses', { id: expenseA });
  now = (await call(ctx, admin, 'GET', '/api/admin/bonuses')).body;
  assert.equal(now.overdue.count, 1, 'smazaný výdaj vrátí prémii mezi nevyplacené');

  await call(ctx, boss, 'DELETE', '/api/admin/bonuses', { id: b });
  assert.equal((await call(ctx, admin, 'GET', `/api/admin/bonuses?week=${lastWeek}`)).body.bonuses.length, 1);
});

test('člen vidí jen svoje prémie', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const diego = await login(ctx, '2', READER);
  await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 300, reason: 'Moje', awardedOn: pragueToday() });
  const other = (await call(ctx, admin, 'GET', '/api/admin/bonuses')).body.members.find((m) => m.id !== '2');
  if (other) await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: other.id, amount: 999, reason: 'Cizí', awardedOn: pragueToday() });
  const mine = (await call(ctx, diego, 'GET', '/api/bonuses/mine')).body;
  assert.deepEqual(mine.bonuses.map((row) => row.reason), ['Moje']);
  assert.equal(mine.unpaidTotal, 300);
  const me = (await call(ctx, diego, 'GET', '/api/me')).body;
  assert.equal(me.bonuses.total, 1);
  assert.equal(me.bonuses.unpaid, 300);
});

test('začátek týdne prémií mění jen super admin a týden se podle něj přepočítá', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const boss = await login(ctx, '101', SUPER);
  await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 100, reason: 'x', awardedOn: '2026-09-15' }); // úterý
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/bonuses/settings', { weekStartDay: 3 })).status, 403);
  assert.equal((await call(ctx, boss, 'POST', '/api/admin/bonuses/settings', { weekStartDay: 9 })).status, 400);
  assert.equal((await call(ctx, boss, 'POST', '/api/admin/bonuses/settings', { weekStartDay: 3 })).status, 200);
  const list = (await call(ctx, admin, 'GET', '/api/admin/bonuses?week=2026-09-15')).body;
  assert.deepEqual(list.week, { start: '2026-09-09', end: '2026-09-15', current: false }, 'středa–úterý');
  assert.equal(list.bonuses.length, 1);
  assert.equal(list.weekStartDay, 3);
  assert.equal((await call(ctx, boss, 'POST', '/api/admin/bonuses/settings', { weekStartDay: 0 })).status, 200);
  assert.deepEqual((await call(ctx, admin, 'GET', '/api/admin/bonuses?week=2026-09-15')).body.week, { start: '2026-09-13', end: '2026-09-19', current: false }, 'neděle–sobota');
});

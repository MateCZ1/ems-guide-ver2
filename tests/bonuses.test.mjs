// Prémie — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

test('prémie zapisuje jen admin; vyplaceno se propíše do výdajů a zrušení výdaj zase smaže', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  assert.equal((await call(ctx, reader, 'GET', '/api/admin/bonuses')).status, 403);
  assert.equal((await call(ctx, reader, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 500, reason: 'x', awardedOn: '2026-09-17' })).status, 403);

  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 500, reason: '', awardedOn: '2026-09-17' })).status, 400, 'bez důvodu ne');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: 'nikdo', amount: 500, reason: 'x', awardedOn: '2026-09-17' })).status, 400, 'jen zaměstnanci');
  const created = await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 500, reason: 'Školení PD', awardedOn: '2026-09-17' });
  assert.equal(created.status, 200);
  const id = created.body.id;

  let list = (await call(ctx, admin, 'GET', '/api/admin/bonuses')).body;
  assert.equal(list.unpaidTotal, 500);
  assert.equal(list.bonuses[0].memberName, 'EMT-1 Diego Ramirez');
  assert.equal(list.bonuses[0].paidOn, null);
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-18')).body.total, 0, 'nevyplacená prémie není výdaj');

  const paid = await call(ctx, admin, 'POST', '/api/admin/bonuses/paid', { id, paid: true, paidOn: '2026-09-18' });
  assert.equal(paid.status, 200);
  const week = (await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-18')).body;
  assert.equal(week.total, 500);
  assert.equal(week.expenses[0].category, 'bonus');
  assert.equal(week.expenses[0].note, 'Prémie: Školení PD');
  assert.equal(week.expenses[0].fromBonus, true);
  // ticking twice doesn't pay twice
  await call(ctx, admin, 'POST', '/api/admin/bonuses/paid', { id, paid: true });
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-18')).body.expenses.length, 1);

  // editing a paid bonus keeps the expense in step
  await call(ctx, admin, 'POST', '/api/admin/bonuses', { id, discordId: '2', amount: 750, reason: 'Školení PD + FD', awardedOn: '2026-09-17' });
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-18')).body.total, 750);

  list = (await call(ctx, admin, 'GET', '/api/admin/bonuses')).body;
  assert.equal(list.unpaidTotal, 0);
  assert.equal(list.bonuses[0].paidOn, '2026-09-18');

  await call(ctx, admin, 'POST', '/api/admin/bonuses/paid', { id, paid: false });
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-18')).body.total, 0, 'odškrtnutí výdaj smaže');
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/bonuses')).body.unpaidTotal, 750);
});

test('smazání výdaje vrátí prémii mezi nevyplacené; smazání prémie smaže i výdaj', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const a = (await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 100, reason: 'A', awardedOn: '2026-09-17' })).body.id;
  const b = (await call(ctx, admin, 'POST', '/api/admin/bonuses', { discordId: '2', amount: 200, reason: 'B', awardedOn: '2026-09-17' })).body.id;
  const expenseA = (await call(ctx, admin, 'POST', '/api/admin/bonuses/paid', { id: a, paid: true, paidOn: '2026-09-18' })).body.expenseId;
  await call(ctx, admin, 'POST', '/api/admin/bonuses/paid', { id: b, paid: true, paidOn: '2026-09-18' });

  await call(ctx, admin, 'DELETE', '/api/admin/expenses', { id: expenseA });
  const list = (await call(ctx, admin, 'GET', '/api/admin/bonuses')).body;
  assert.equal(list.bonuses.find((row) => row.id === a).paidOn, null);
  assert.equal(list.unpaidTotal, 100);

  await call(ctx, admin, 'DELETE', '/api/admin/bonuses', { id: b });
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-18')).body.total, 0);
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/bonuses')).body.bonuses.length, 1);
});

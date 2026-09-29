// Výdaje nemocnice — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

test('výdaje zapisuje a vidí jen admin; týden běží od středy do úterý', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  assert.equal((await call(ctx, reader, 'GET', '/api/admin/expenses')).status, 403);
  assert.equal((await call(ctx, reader, 'POST', '/api/admin/expenses', { spentOn: '2026-09-16', amount: 100, category: 'bonus' })).status, 403);

  const admin = await login(ctx, '100', ADMIN);
  const add = (spentOn, amount, extra = {}) => call(ctx, admin, 'POST', '/api/admin/expenses', { spentOn, amount, category: 'bonus', recipient: { kind: 'member', id: '2' }, ...extra });
  for (const [day, amount] of [['2026-09-15', 1], ['2026-09-16', 10], ['2026-09-22', 100], ['2026-09-23', 1000]]) assert.equal((await add(day, amount)).status, 200);

  const week = (await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-18')).body;
  assert.deepEqual(week.week, { start: '2026-09-16', end: '2026-09-22', current: false }, 'středa až úterý');
  assert.equal(week.total, 110);
  assert.equal(week.previousTotal, 1, 'minulý týden (9.–15. 9.)');
  assert.deepEqual(week.byRecipient.map((r) => [r.label, r.total]), [['EMT-1 Diego Ramirez', 110]]);
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-22')).body.week.start, '2026-09-16', 'úterý patří ještě do týdne od středy');
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-23')).body.total, 1000, 'nová středa = nový týden');
});

test('údržbář mimo tabulky jako další příjemce; kontrola vstupů; úprava a smazání jdou do logu', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const payee = await call(ctx, admin, 'POST', '/api/admin/expenses/payees', { name: 'Joe Wrench', label: 'Údržbář' });
  assert.equal(payee.status, 200);
  const created = await call(ctx, admin, 'POST', '/api/admin/expenses', { spentOn: '2026-09-17', amount: 250, category: 'invoice', recipient: { kind: 'payee', id: payee.body.id }, note: 'Oprava MED-12' });
  assert.equal(created.status, 200);
  let week = (await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-17')).body;
  assert.equal(week.expenses[0].recipient.name, 'Joe Wrench (Údržbář)');
  assert.deepEqual(week.recipients.payees.map((p) => p.name), ['Joe Wrench']);
  assert.ok(week.recipients.members.some((m) => m.callsign === 'EMT-1'));

  const bad = (body) => call(ctx, admin, 'POST', '/api/admin/expenses', { spentOn: '2026-09-17', amount: 10, category: 'bonus', ...body });
  assert.equal((await bad({ amount: 12.5 })).status, 400, 'jen celé dolary');
  assert.equal((await bad({ amount: 0 })).status, 400);
  assert.equal((await bad({ category: 'plat' })).status, 400);
  assert.equal((await bad({ category: 'other' })).status, 400, 'u Jiné je potřeba poznámka');
  assert.equal((await bad({ spentOn: '2999-01-01' })).status, 400, 'ne do budoucna');
  assert.equal((await bad({ recipient: { kind: 'member', id: 'nikdo' } })).status, 400);

  // archiving the payee keeps the old expense's name
  await call(ctx, admin, 'POST', '/api/admin/expenses/payees', { id: payee.body.id, active: false });
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/expenses', { id: created.body.id, spentOn: '2026-09-17', amount: 300, category: 'invoice', recipient: { kind: 'payee', id: payee.body.id }, note: 'Oprava MED-12' })).status, 200);
  week = (await call(ctx, admin, 'GET', '/api/admin/expenses?week=2026-09-17')).body;
  assert.equal(week.total, 300);
  assert.equal(week.recipients.payees[0].active, false);
  assert.equal((await call(ctx, admin, 'DELETE', '/api/admin/expenses', { id: created.body.id })).status, 200);
  assert.deepEqual(ctx.db.prepare("SELECT action FROM activity_log WHERE action LIKE 'expense.%' ORDER BY created_at").all().map((r) => r.action),
    ['expense.payee_create', 'expense.create', 'expense.payee_archive', 'expense.update', 'expense.delete']);
});

test('proplacený letecký průkaz: přehled vrací, komu už byl proplacen', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/admin/expenses', { spentOn: '2026-09-10', amount: 1200, category: 'license', recipient: { kind: 'member', id: '2' } });
  await call(ctx, admin, 'POST', '/api/admin/expenses', { spentOn: '2026-09-11', amount: 500, category: 'bonus', recipient: { kind: 'member', id: '3' } });
  const paid = (await call(ctx, admin, 'GET', '/api/admin/expenses')).body.licensesPaid;
  assert.deepEqual(Object.keys(paid), ['member:2'], 'i z dřívějších týdnů, jen průkazy');
  assert.equal(paid['member:2'][0].amount, 1200);
});

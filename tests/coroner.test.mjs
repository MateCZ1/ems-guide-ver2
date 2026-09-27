// Záznamy o úmrtí — against real SQLite (see tests/support/real-worker.mjs).
// Roster: 100 admin, 101 super admin, 2 Diego (EMT, Cardiology), 3 Carla (Chief of Cardiology), 4 Olga (no department).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

// the coroners here: Surgery ("chirurgtest"), Olga is its only member
function coroners(ctx) {
  ctx.db.prepare("UPDATE roster_departments SET coroner_enabled = 1 WHERE id = 'chirurgtest'").run();
  ctx.db.prepare("INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES ('4', 'chirurgtest', 0, ?)").run(new Date().toISOString());
}

const closeable = { name: 'Miguel Vasquez', causeImmediate: 'Akutní oběhové selhání', manner: 'suicide', conclusion: 'Polytrauma po pádu z výšky.' };

test('případy vidí a zakládá jen oddělení koronerů (a admin); ostatní o nich neví', async () => {
  const ctx = makeEnv();
  coroners(ctx);
  const olga = await login(ctx, '4', READER);
  const diego = await login(ctx, '2', READER);
  const created = await call(ctx, olga, 'POST', '/api/coroner/case', { departmentId: 'chirurgtest', data: { name: 'Miguel Vasquez', sex: 'male' } });
  assert.equal(created.status, 200);
  assert.match(created.body.caseNumber, /^\d{8}001$/, 'DDMMYYYY + pořadí');
  const second = await call(ctx, olga, 'POST', '/api/coroner/case', { departmentId: 'chirurgtest', data: {} });
  assert.equal(second.body.caseNumber.slice(-3), '002');

  assert.equal((await call(ctx, diego, 'POST', '/api/coroner/case', { departmentId: 'chirurgtest', data: {} })).status, 404, 'člen jiného oddělení nezaloží');
  assert.equal((await call(ctx, diego, 'GET', '/api/coroner/cases?departmentId=chirurgtest')).status, 404);
  assert.equal((await call(ctx, diego, 'GET', `/api/coroner/case?id=${created.body.id}`)).status, 404, 'cizí případ jako by neexistoval');
  assert.equal((await call(ctx, diego, 'PUT', '/api/coroner/case', { id: created.body.id, data: { name: 'x' } })).status, 404);
  // a department without the section can't hold cases
  const carla = await login(ctx, '3', READER);
  assert.equal((await call(ctx, carla, 'POST', '/api/coroner/case', { departmentId: 'kardiotest', data: {} })).status, 404);

  const admin = await login(ctx, '100', ADMIN);
  const list = (await call(ctx, admin, 'GET', '/api/coroner/cases?departmentId=chirurgtest&q=vasquez')).body;
  assert.deepEqual(list.cases.map((c) => c.deceasedName), ['Miguel Vasquez']);
});

test('koroner upravuje, dokud případ neuzavře; pak jen admin; historie změn se vede', async () => {
  const ctx = makeEnv();
  coroners(ctx);
  const olga = await login(ctx, '4', READER);
  const { body: { id } } = await call(ctx, olga, 'POST', '/api/coroner/case', { departmentId: 'chirurgtest', data: { name: 'Miguel Vasquez' } });
  assert.equal((await call(ctx, olga, 'POST', '/api/coroner/case/close', { id })).status, 400, 'bez příčiny a způsobu smrti uzavřít nejde');
  assert.equal((await call(ctx, olga, 'PUT', '/api/coroner/case', { id, data: { ...closeable, caseNumber: 'podvrh' } })).status, 200);
  const closed = await call(ctx, olga, 'POST', '/api/coroner/case/close', { id });
  assert.equal(closed.body.closedBy, 'Olga Outsider');

  let view = (await call(ctx, olga, 'GET', `/api/coroner/case?id=${id}`)).body;
  assert.equal(view.case.status, 'closed');
  assert.equal(view.case.data.caseNumber, view.case.caseNumber, 'číslo případu nejde přepsat');
  assert.equal(view.canEdit, false);
  assert.equal((await call(ctx, olga, 'PUT', '/api/coroner/case', { id, data: { ...closeable, conclusion: 'jinak' } })).status, 403);
  assert.equal((await call(ctx, olga, 'POST', '/api/coroner/case/close', { id, reopen: true })).status, 403, 'znovu otevřít může jen admin');

  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'PUT', '/api/coroner/case', { id, data: { ...closeable, conclusion: 'Opraveno adminem.' } })).status, 200, 'admin upraví i uzavřený');
  view = (await call(ctx, admin, 'GET', `/api/coroner/case?id=${id}`)).body;
  assert.deepEqual(view.history.map((h) => h.action), ['update', 'close', 'update', 'create']);
  assert.deepEqual(view.history[0].fields, ['conclusion']);
  assert.ok(ctx.db.prepare("SELECT 1 FROM activity_log WHERE action = 'coroner.edit_closed'").get());

  assert.equal((await call(ctx, olga, 'DELETE', '/api/coroner/case', { id })).status, 403, 'smazat může jen admin');
  const superAdmin = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, superAdmin, 'DELETE', '/api/admin/roster/departments', { id: 'chirurgtest' })).status, 400, 'oddělení se záznamy nejde smazat');
  assert.equal((await call(ctx, admin, 'DELETE', '/api/coroner/case', { id })).status, 200);
  assert.equal((await call(ctx, admin, 'GET', `/api/coroner/case?id=${id}`)).status, 404);
});

test('sekci zapne jen admin — Chief oddělení ne', async () => {
  const ctx = makeEnv();
  const carla = await login(ctx, '3', READER); // Chief of Cardiology
  await call(ctx, carla, 'POST', '/api/department/settings', { departmentId: 'kardiotest', widgets: [], coronerEnabled: true });
  assert.equal(ctx.db.prepare("SELECT coroner_enabled FROM roster_departments WHERE id = 'kardiotest'").get().coroner_enabled, 0);
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/department/settings', { departmentId: 'kardiotest', widgets: [], coronerEnabled: true });
  assert.equal(ctx.db.prepare("SELECT coroner_enabled FROM roster_departments WHERE id = 'kardiotest'").get().coroner_enabled, 1);
  await call(ctx, carla, 'POST', '/api/department/settings', { departmentId: 'kardiotest', widgets: [] });
  assert.equal(ctx.db.prepare("SELECT coroner_enabled FROM roster_departments WHERE id = 'kardiotest'").get().coroner_enabled, 1, 'uložení Chiefem ji nevypne');
});

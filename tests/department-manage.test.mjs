// Správa oddělení: přehled toho, co čeká — jen pro chiefa, zástupce (podle práv) a vedení.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

test('správa oddělení: chief vidí, co čeká; člen dostane 403', async () => {
  const ctx = makeEnv();
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT OR IGNORE INTO roster_departments (id, name, sort_order, created_at) VALUES ('ems', 'EMS', 1, ?)").run(now);
  ctx.db.prepare("INSERT OR IGNORE INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES ('2', 'ems', 0, ?)").run(now);
  ctx.db.prepare("INSERT INTO leadership_threads (id, author_id, author_name, subject, status, department_id, created_at, updated_at) VALUES ('t1', '2', 'EMT', 'Dotaz', 'open', 'ems', ?, ?)").run(now, now);
  ctx.db.prepare("INSERT INTO department_accreditation_requests (id, department_id, discord_id, applicant_name, status, created_at) VALUES ('a1', 'ems', '3', 'X', 'pending', ?)").run(now);
  const admin = await login(ctx, '100', ADMIN);
  const member = await login(ctx, '2', READER);
  const res = await call(ctx, admin, 'GET', '/api/department/manage?departmentId=ems');
  assert.equal(res.status, 200);
  assert.equal(res.body.openMessages, 1);
  assert.equal(res.body.pendingAccreditations, 1);
  assert.equal(res.body.members, 1);
  assert.deepEqual(res.body.week.map((m) => [m.calls, m.records]), [[0, 0]], 'člen bez zápisů za 7 dní');
  assert.equal((await call(ctx, member, 'GET', '/api/department/manage?departmentId=ems')).status, 403);
  const written = await call(ctx, member, 'POST', '/api/call-reports', { patientName: 'Pat', location: 'Davis', occurredAt: now.slice(0, 16), answers: { reason: 'fall', outcome: 'scene' } });
  assert.equal(written.status, 200, JSON.stringify(written.body));
  assert.deepEqual((await call(ctx, admin, 'GET', '/api/department/manage?departmentId=ems')).body.week.map((m) => [m.calls, m.records]), [[1, 0]]);
});

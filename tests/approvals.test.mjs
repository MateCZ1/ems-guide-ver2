// Ke schválení: jedna fronta všeho, co čeká na vedení.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN, READER, makeEnv, login, call, pragueToday, shift } from './support/real-worker.mjs';

test('ke schválení: posbírá omluvenky, náklady, akreditace, MSU, povýšení a zprávy; vyřízené zmizí', async () => {
  const ctx = makeEnv();
  const now = new Date().toISOString();
  const today = pragueToday();
  ctx.db.prepare('INSERT INTO leave_notices (id, discord_id, member_name, starts_on, ends_on, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run('l1', '2', 'Diego Ramirez', today, shift(today, 3), 'Dovolená', '2026-01-02T00:00:00.000Z');
  ctx.db.prepare("INSERT INTO staff_expenses (id, discord_id, member_name, kind, amount, spent_on, status, created_at, updated_at) VALUES ('c1', '2', 'EMT-1 Diego Ramirez', 'fuel', 300, ?, 'pending', ?, ?)").run(today, '2026-01-01T00:00:00.000Z', now);
  ctx.db.prepare("INSERT INTO department_accreditation_requests (id, department_id, discord_id, applicant_name, status, created_at) VALUES ('a1', 'chirurgtest', '4', 'Olga Outsider', 'pending', ?)").run(now);
  ctx.db.prepare("INSERT INTO msu_requests (id, discord_id, member_name, note, status, created_at) VALUES ('m1', '4', 'Olga Outsider', 'víkend', 'pending', ?)").run(now);
  const admin = await login(ctx, '100', ADMIN);
  const diego = await login(ctx, '2', READER);
  assert.equal((await call(ctx, diego, 'GET', '/api/admin/approvals')).status, 403);

  const queue = (await call(ctx, admin, 'GET', '/api/admin/approvals')).body;
  const kinds = queue.items.map((item) => item.kind);
  assert.deepEqual(kinds.slice(0, 2), ['cost', 'leave'], 'nejstarší nahoře');
  for (const kind of ['accreditation', 'msu']) assert.ok(kinds.includes(kind), kind);
  assert.deepEqual(queue.items.find((item) => item.kind === 'cost').actions, ['approve', 'reject']);
  assert.equal(queue.items.find((item) => item.kind === 'msu').link, 'admin/msu');

  // decided through the endpoints the row buttons call
  assert.equal((await call(ctx, admin, 'POST', '/api/leave/acknowledge', { id: 'l1' })).status, 200);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/staff-expenses/review', { ids: ['c1'], decision: 'approve' })).status, 200);
  const after = (await call(ctx, admin, 'GET', '/api/admin/approvals')).body;
  assert.ok(!after.items.some((item) => item.kind === 'leave' || item.kind === 'cost'));
  assert.equal(after.total, after.items.length + after.alerts.length);
});

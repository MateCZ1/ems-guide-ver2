import test from 'node:test';
import assert from 'node:assert/strict';
import { makeEnv, login, call, ADMIN, READER } from './support/real-worker.mjs';

test('Přehled správy: dashboard sums hours, money and traffic per week', async () => {
  const ctx = makeEnv();
  const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
  const ymd = (n) => day(n).slice(0, 10);
  const shift = ctx.db.prepare('INSERT INTO duty_shifts (id, discord_id, member_name, started_at, ended_at, last_confirmed_at, end_reason, source, created_at) VALUES (?,?,?,?,?,?,?,?,?)');
  shift.run('s1', '2', 'Diego Ramirez', day(2), new Date(Date.parse(day(2)) + 2 * 36e5).toISOString(), day(2), 'manual', 'web', day(2));
  shift.run('s2', '3', 'Carla Chief', day(0.01), null, day(0.01), null, 'web', day(0.01));
  const money = ctx.db.prepare("INSERT INTO expenses (id, spent_on, amount, category, recipient_kind, recipient_name, created_by_id, created_by_name, created_at, updated_at, direction) VALUES (?,?,?,'x','extra','x','100','Emily',?,?,?)");
  money.run('e1', ymd(0), 5000, day(0), day(0), 'in');
  money.run('e2', ymd(0), 1200, day(0), day(0), 'out');
  money.run('e3', ymd(80), 999, day(80), day(80), 'out'); // outside the 8 weeks
  ctx.db.prepare("INSERT INTO call_records (id, patient_name, location, responder_id, responder_name, started_at, created_at, assessment, timeline, report) VALUES ('c1','P','LS','2','Diego',?,?,'{}','[]','')").run(day(0), day(0));

  const reader = await login(ctx, '2', READER);
  assert.equal((await call(ctx, reader, 'GET', '/api/admin/dashboard')).status, 403);

  const admin = await login(ctx, '100', ADMIN);
  const d = (await call(ctx, admin, 'GET', '/api/admin/dashboard')).body;
  assert.equal(d.ok, true);
  assert.equal(d.weeks.length, 8);
  assert.equal(d.finance.income.at(-1), 5000);
  assert.equal(d.finance.expenses.at(-1), 1200);
  assert.equal(d.finance.expenses.reduce((a, b) => a + b, 0), 1200);
  assert.equal(d.activity.calls, undefined, 'the old XABCDE table is no longer read for the dashboard');
  assert.equal(d.duty.onDuty, 1);
  assert.equal(d.duty.daily.length, 28);
  assert.equal(d.duty.daily.reduce((sum, p) => sum + p.minutes, 0), 120, 'only the ended shift counts');
  assert.ok(d.staff.active > 0);
  assert.equal(typeof d.approvals.total, 'number');
});

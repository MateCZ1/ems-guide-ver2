// Žádosti: moje žádosti na jednom místě, s tím, kde jsou.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, makeEnv, login, call, pragueToday, shift } from './support/real-worker.mjs';

test('žádosti: povýšení, omluvenka, MSU, akreditace a zprávy vedení se stavem; cizí ne', async () => {
  const ctx = makeEnv();
  const now = new Date().toISOString();
  const today = pragueToday();
  ctx.db.prepare('INSERT INTO leave_notices (id, discord_id, member_name, starts_on, ends_on, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run('l1', '2', 'Diego Ramirez', today, shift(today, 2), 'Dovolená', now);
  ctx.db.prepare('INSERT INTO leave_notices (id, discord_id, member_name, starts_on, ends_on, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run('l2', '4', 'Olga Outsider', today, shift(today, 2), 'cizí', now);
  ctx.db.prepare("INSERT INTO msu_requests (id, discord_id, member_name, status, created_at) VALUES ('m1', '2', 'Diego Ramirez', 'pending', ?)").run(now);
  ctx.db.prepare("INSERT INTO department_accreditation_requests (id, department_id, discord_id, applicant_name, status, created_at, decided_at) VALUES ('a1', 'chirurgtest', '2', 'Diego Ramirez', 'approved', ?, ?)").run(now, now);
  ctx.db.prepare("INSERT INTO leadership_threads (id, author_id, author_name, subject, status, author_unread, created_at, updated_at) VALUES ('t1', '2', 'Diego', 'Dotaz k výplatě', 'answered', 1, ?, ?)").run(now, now);
  const diego = await login(ctx, '2', READER);
  const result = (await call(ctx, diego, 'GET', '/api/requests')).body;
  const byKind = Object.fromEntries(result.items.map((item) => [item.kind, item]));
  assert.equal(byKind.message.status, 'Nová odpověď');
  assert.equal(result.items[0].kind, 'message', 'nová odpověď nahoře');
  assert.equal(byKind.leave.status, 'Čeká na přijetí vedením');
  assert.equal(byKind.msu.tone, 'pending');
  assert.equal(byKind.accreditation.status, 'Schváleno');
  assert.ok(!result.items.some((item) => item.sub === 'cizí'), 'jen moje');
  assert.equal(result.waiting, 3);
});

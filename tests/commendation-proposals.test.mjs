// Návrhy na pochvalu: chief navrhne člena svého oddělení, vedení schválí → pochvala v záznamech.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

test('návrh na pochvalu: jen člen oddělení, schválení zapíše pochvalu a upozorní; zamítnutí chiefovi s důvodem', async () => {
  const ctx = makeEnv();
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT OR IGNORE INTO roster_departments (id, name, sort_order, created_at) VALUES ('ems', 'EMS', 1, ?)").run(now);
  ctx.db.prepare("INSERT OR IGNORE INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES ('3', 'ems', 1, ?), ('2', 'ems', 0, ?)").run(now, now);
  const chief = await login(ctx, '3', READER);
  const member = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, member, 'GET', '/api/department/commendations?departmentId=ems')).status, 403, 'běžný člen ne');
  const list = (await call(ctx, chief, 'GET', '/api/department/commendations?departmentId=ems')).body;
  assert.deepEqual(list.members.map((m) => m.discordId), ['2'], 'jen členové oddělení, bez sebe');
  assert.equal((await call(ctx, chief, 'POST', '/api/department/commendations', { departmentId: 'ems', discordId: '100', reason: 'Skvělá práce při nehodě.' })).status, 400, 'cizí člověk ne');
  const sent = await call(ctx, chief, 'POST', '/api/department/commendations', { departmentId: 'ems', discordId: '2', reason: 'Skvělá koordinace při hromadné nehodě.' });
  assert.equal(sent.status, 200);
  assert.ok(ctx.sent.some((m) => /Návrh na pochvalu/.test(m.content || '')), 'vedení dostalo DM na Discordu');
  const approvals = (await call(ctx, admin, 'GET', '/api/admin/approvals')).body;
  const item = approvals.items.find((i) => i.kind === 'commendation');
  assert.ok(item, 've Ke schválení');
  assert.equal((await call(ctx, member, 'POST', '/api/admin/commendations/decide', { id: item.id, approve: true })).status, 403);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/commendations/decide', { id: item.id, approve: true })).status, 200);
  const record = ctx.db.prepare("SELECT * FROM discipline_records WHERE discord_id = '2' AND kind = 'commendation'").get();
  assert.match(record.reason, /hromadné nehodě/);
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '2' AND kind = 'commendation'").get(), 'zaměstnanec dostal upozornění');
  assert.ok(ctx.sent.some((m) => /Dostal\/a jsi pochvalu/.test(m.content || '')), 'zaměstnanec dostal DM');
  assert.ok(ctx.sent.some((m) => /schválilo tvůj návrh/.test(m.content || '')), 'chief dostal DM');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/commendations/decide', { id: item.id, approve: true })).status, 400, 'podruhé ne');
  // a rejected one goes back to the Chief with the note
  const second = (await call(ctx, chief, 'POST', '/api/department/commendations', { departmentId: 'ems', discordId: '2', reason: 'Druhý návrh za totéž, omylem.' })).body;
  await call(ctx, admin, 'POST', '/api/admin/commendations/decide', { id: second.id, approve: false, note: 'Už pochvalu dostal.' });
  assert.match(ctx.db.prepare("SELECT message FROM notifications WHERE discord_id = '3' AND kind = 'commendation_result' ORDER BY created_at DESC").get().message, /Už pochvalu dostal/);
  assert.ok(ctx.sent.some((m) => /neschválilo[\s\S]*Už pochvalu dostal/.test(m.content || '')), 'zamítnutí chiefovi na Discord');
  const statuses = (await call(ctx, chief, 'GET', '/api/department/commendations?departmentId=ems')).body.proposals.map((p) => p.status).sort();
  assert.deepEqual(statuses, ['approved', 'rejected']);
});

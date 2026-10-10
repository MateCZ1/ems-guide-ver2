// Optional deputies of a department's Chief, with rights the Chief picks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, makeEnv, login, call, notificationsOf } from './support/real-worker.mjs';

const CHIEF = '770000000000000001';
const DEPUTY = '770000000000000002';
const MEMBER = '770000000000000003';
const OUTSIDER = '770000000000000004';

function seed(ctx) {
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT INTO roster_departments (id, name, sort_order, created_at) VALUES ('surg', 'Chirurgie', 1, ?), ('psy', 'Psychiatrie', 2, ?)").run(now, now);
  const member = ctx.db.prepare('INSERT OR REPLACE INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)');
  member.run(CHIEF, 'MD', 1, 'Chief Surgeon', now, now);
  member.run(DEPUTY, 'MD', 2, 'Deputy Doctor', now, now);
  member.run(MEMBER, 'MD', 3, 'Young Doctor', now, now);
  member.run(OUTSIDER, 'MD', 4, 'Psy Person', now, now);
  const link = ctx.db.prepare('INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES (?, ?, ?, ?)');
  link.run(CHIEF, 'surg', 1, now);
  link.run(DEPUTY, 'surg', 0, now);
  link.run(MEMBER, 'surg', 0, now);
  link.run(OUTSIDER, 'psy', 0, now);
}

test('zástupce: chief ho jmenuje s vybranými právy, zástupce smí jen to', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  const deputy = await login(ctx, DEPUTY, READER);
  const member = await login(ctx, MEMBER, READER);

  // bez zástupce se nic nemění
  assert.equal((await call(ctx, deputy, 'POST', '/api/department/announcements', { departmentId: 'surg', message: 'Ahoj všichni' })).status, 403);
  assert.equal((await call(ctx, deputy, 'POST', '/api/department/deputies', { departmentId: 'surg', discordId: DEPUTY, rights: ['news'] })).status, 403, 'zástupce si práva nedá sám');
  assert.equal((await call(ctx, chief, 'POST', '/api/department/deputies', { departmentId: 'surg', discordId: OUTSIDER, rights: ['news'] })).status, 404, 'jen člen oddělení');
  assert.equal((await call(ctx, chief, 'POST', '/api/department/deputies', { departmentId: 'surg', discordId: DEPUTY, rights: [] })).status, 400);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/deputies', { departmentId: 'surg', discordId: DEPUTY, rights: ['news', 'messages', 'progress', 'nesmysl'] })).status, 200);
  assert.match(notificationsOf(ctx, DEPUTY).at(-1).message, /Jsi zástupce chiefa oddělení Chirurgie/);

  const page = (await call(ctx, deputy, 'GET', '/api/department?id=surg')).body;
  assert.equal(page.canEdit, false, 'nastavení oddělení zůstává chiefovi');
  assert.equal(page.isDeputy, true);
  assert.deepEqual(page.myRights.sort(), ['messages', 'news', 'progress']);
  assert.equal(page.members.find((m) => m.discordId === DEPUTY).isDeputy, true);

  // smí: oznámení, zprávy, postup
  assert.equal((await call(ctx, deputy, 'POST', '/api/department/announcements', { departmentId: 'surg', message: 'Porada v neděli.' })).status, 200);
  const thread = (await call(ctx, member, 'POST', '/api/leadership', { departmentId: 'surg', subject: 'Dotaz', body: 'Text' })).body;
  assert.ok(notificationsOf(ctx, DEPUTY).some((n) => /Nová zpráva pro chiefa/.test(n.message)), 'zástupce dostane zprávu');
  assert.equal((await call(ctx, deputy, 'POST', '/api/leadership/reply', { id: thread.id, body: 'Vyřídím.' })).status, 200);
  const tasks = (await call(ctx, chief, 'POST', '/api/department/checklist/tasks', { departmentId: 'surg', tasks: [{ title: 'Úkol' }] })).body.tasks;
  assert.equal((await call(ctx, deputy, 'POST', '/api/department/checklist/progress', { departmentId: 'surg', discordId: MEMBER, taskId: tasks[0].id })).status, 200);
  const checklist = (await call(ctx, deputy, 'GET', '/api/department/checklist?departmentId=surg')).body;
  assert.equal(checklist.canEdit, true);
  assert.equal(checklist.canManage, false);
  assert.equal((await call(ctx, deputy, 'POST', '/api/department/checklist/tasks', { departmentId: 'surg', tasks: [] })).status, 403, 'seznam úkolů jen chief');

  // nesmí: složky, oprávnění, nastavení
  assert.equal((await call(ctx, deputy, 'GET', '/api/department/folders?departmentId=surg')).status, 403);
  assert.equal((await call(ctx, deputy, 'POST', '/api/department/permissions', { departmentId: 'surg', name: 'X' })).status, 403);
  assert.equal((await call(ctx, deputy, 'POST', '/api/department/settings', { departmentId: 'surg', widgets: [] })).status, 403);

  // práva jdou změnit a zástupce odvolat
  await call(ctx, chief, 'POST', '/api/department/deputies', { departmentId: 'surg', discordId: DEPUTY, rights: ['people'] });
  assert.equal((await call(ctx, deputy, 'GET', '/api/department/folders?departmentId=surg')).status, 200);
  assert.equal((await call(ctx, deputy, 'POST', '/api/department/announcements', { departmentId: 'surg', message: 'Znovu.' })).status, 403);
  assert.equal((await call(ctx, chief, 'DELETE', '/api/department/deputies', { departmentId: 'surg', discordId: DEPUTY })).status, 200);
  assert.equal((await call(ctx, deputy, 'GET', '/api/department/folders?departmentId=surg')).status, 403);
});

test('zástupce, který z oddělení odejde, žádná práva nemá', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  const deputy = await login(ctx, DEPUTY, READER);
  await call(ctx, chief, 'POST', '/api/department/deputies', { departmentId: 'surg', discordId: DEPUTY, rights: ['people'] });
  ctx.db.prepare("DELETE FROM roster_member_departments WHERE discord_id = ? AND department_id = 'surg'").run(DEPUTY);
  assert.equal((await call(ctx, deputy, 'GET', '/api/department/folders?departmentId=surg')).status, 403);
});

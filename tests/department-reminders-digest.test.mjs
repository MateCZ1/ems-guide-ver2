// Expiring permissions, the Chief's weekly digest and the welcome on joining a department.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call, cron, notificationsOf } from './support/real-worker.mjs';

const CHIEF = '760000000000000001';
const MEMBER = '760000000000000002';
const NEWBIE = '760000000000000003';

function seed(ctx) {
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT INTO roster_departments (id, name, sort_order, created_at) VALUES ('surg', 'Chirurgie', 1, ?)").run(now);
  const member = ctx.db.prepare('INSERT OR REPLACE INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)');
  member.run(CHIEF, 'MD', 1, 'Chief Surgeon', now, now);
  member.run(MEMBER, 'MD', 2, 'Young Doctor', now, now);
  member.run(NEWBIE, 'MD', 3, 'New Doctor', now, now);
  const link = ctx.db.prepare('INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES (?, ?, ?, ?)');
  link.run(CHIEF, 'surg', 1, now);
  link.run(MEMBER, 'surg', 0, now);
}

test('7 dní před koncem oprávnění přijde upozornění členovi i chiefovi (jednou), prodloužení ho obnoví', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  const permission = (await call(ctx, chief, 'POST', '/api/department/permissions', { departmentId: 'surg', name: 'Asistence', validDays: 30 })).body;
  await call(ctx, chief, 'POST', '/api/department/permissions/grant', { departmentId: 'surg', permissionId: permission.id, discordId: MEMBER });
  // today at 9:05 Prague time, whatever the daylight-saving offset
  const nineAm = new Date();
  for (let hour = 0; hour < 24; hour += 1) {
    nineAm.setUTCHours(hour, 5, 0, 0);
    if (new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', hourCycle: 'h23' }).format(nineAm) === '09') break;
  }
  ctx.db.prepare('UPDATE department_permission_grants SET expires_at = ?').run(new Date(nineAm.getTime() + 5 * 86400e3).toISOString());
  await cron(ctx, nineAm);
  assert.ok(notificationsOf(ctx, MEMBER).some((n) => /Tvoje oprávnění „Asistence“ \(Chirurgie\) končí/.test(n.message)));
  assert.ok(notificationsOf(ctx, CHIEF).some((n) => /Young Doctor končí .* oprávnění „Asistence“ — prodloužit\?/.test(n.message)));
  const before = notificationsOf(ctx, MEMBER).length;
  await cron(ctx, nineAm);
  assert.equal(notificationsOf(ctx, MEMBER).length, before, 'jen jednou');
  await call(ctx, chief, 'POST', '/api/department/permissions/grant', { departmentId: 'surg', permissionId: permission.id, discordId: MEMBER });
  assert.equal(ctx.db.prepare('SELECT reminded_at FROM department_permission_grants').get().reminded_at, null, 'prodloužení připomínku vynuluje');
});

test('týdenní souhrn: v neděli ve 20:00 dostane chief přehled svého oddělení, jen jednou', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const member = await login(ctx, MEMBER, READER);
  await call(ctx, member, 'POST', '/api/leadership', { departmentId: 'surg', subject: 'Dotaz', body: 'Text' });
  const sunday = new Date('2026-10-11T18:05:00Z'); // neděle 20:05 Praha
  await cron(ctx, sunday);
  const digest = notificationsOf(ctx, CHIEF).filter((n) => n.kind === 'department_digest');
  assert.equal(digest.length, 1);
  assert.match(digest[0].message, /Týdenní souhrn oddělení Chirurgie: 1 zpráv/);
  assert.ok(ctx.sent.some((m) => m.channel === `dm-${CHIEF}` && m.content.includes('Týdenní souhrn — Chirurgie')));
  await cron(ctx, sunday);
  assert.equal(notificationsOf(ctx, CHIEF).filter((n) => n.kind === 'department_digest').length, 1, 'podruhé ne');
  await cron(ctx, new Date('2026-10-12T18:05:00Z'));
  assert.equal(notificationsOf(ctx, MEMBER).filter((n) => n.kind === 'department_digest').length, 0, 'jen chiefovi');
});

test('přidání do oddělení: uvítání s odkazy a poznámka o přijetí ve složce', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  await call(ctx, chief, 'POST', '/api/rules', { departmentId: 'surg', title: 'Sterilita', content: 'Text' });
  await call(ctx, chief, 'POST', '/api/rules/publish', { departmentId: 'surg', summary: 'První verze.' });
  assert.equal((await call(ctx, chief, 'POST', '/api/admin/roster/department', { discordId: NEWBIE, departmentId: 'surg' })).status, 200);
  assert.ok(notificationsOf(ctx, NEWBIE).some((n) => /Vítej v oddělení Chirurgie/.test(n.message)));
  const folder = (await call(ctx, chief, 'GET', `/api/department/folder?departmentId=surg&discordId=${NEWBIE}`)).body.items;
  assert.match(folder[0].title, /^Přijetí do oddělení/);
  assert.equal(folder[0].shared, false);
  const newbie = await login(ctx, NEWBIE, READER);
  assert.equal((await call(ctx, newbie, 'GET', '/api/pending')).body.departmentRules.length, 1, 'nováček hned vidí předpisy k potvrzení');
  // podruhé (už je členem) se uvítání neopakuje
  await call(ctx, chief, 'POST', '/api/admin/roster/department', { discordId: NEWBIE, departmentId: 'surg' });
  assert.equal((await call(ctx, chief, 'GET', `/api/department/folder?departmentId=surg&discordId=${NEWBIE}`)).body.items.length, 1);
});

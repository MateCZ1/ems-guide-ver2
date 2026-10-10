// Departments: messages to the Chief, department activity checks, permissions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call, notificationsOf } from './support/real-worker.mjs';

const CHIEF = '740000000000000001';
const MEMBER = '740000000000000002';
const OTHER = '740000000000000003';

function seed(ctx) {
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT INTO roster_departments (id, name, sort_order, created_at) VALUES ('surg', 'Chirurgie', 1, ?), ('psy', 'Psychiatrie', 2, ?)").run(now, now);
  const member = ctx.db.prepare('INSERT OR REPLACE INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)');
  member.run(CHIEF, 'MD', 1, 'Chief Surgeon', now, now);
  member.run(MEMBER, 'MD', 2, 'Young Doctor', now, now);
  member.run(OTHER, 'MD', 3, 'Psy Person', now, now);
  const link = ctx.db.prepare('INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES (?, ?, ?, ?)');
  link.run(CHIEF, 'surg', 1, now);
  link.run(MEMBER, 'surg', 0, now);
  link.run(OTHER, 'psy', 0, now);
}

test('zpráva chiefovi: dostane ji chief oddělení, ne celé vedení; anonymně nejde', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  const member = await login(ctx, MEMBER, READER);
  const other = await login(ctx, OTHER, READER);
  const admin = await login(ctx, '100', ADMIN);

  assert.equal((await call(ctx, other, 'POST', '/api/leadership', { departmentId: 'surg', subject: 'X', body: 'Y' })).status, 403, 'jen členové oddělení');
  const made = await call(ctx, member, 'POST', '/api/leadership', { departmentId: 'surg', subject: 'Směna v sobotu', body: 'Můžu si vyměnit směnu?', anonymous: true });
  assert.equal(made.status, 200);
  assert.match(notificationsOf(ctx, CHIEF).at(-1).message, /Nová zpráva pro chiefa Chirurgie od Young Doctor/);

  const chiefList = (await call(ctx, chief, 'GET', '/api/department/messages?departmentId=surg')).body;
  assert.equal(chiefList.leads, true);
  assert.equal(chiefList.all[0].author.name, 'Young Doctor', 'zpráva chiefovi není anonymní');
  assert.equal(chiefList.waiting, 1);
  assert.equal((await call(ctx, admin, 'GET', '/api/leadership')).body.all.length, 0, 'v celowebové Zprávě vedení není');
  assert.equal((await call(ctx, other, 'GET', `/api/leadership/thread?id=${made.body.id}`)).status, 404);

  assert.equal((await call(ctx, chief, 'POST', '/api/leadership/reply', { id: made.body.id, body: 'Ano, domluv se s kolegou.' })).status, 200);
  assert.match(notificationsOf(ctx, MEMBER).at(-1).message, /Chief oddělení Chirurgie ti odpověděl/);
  const mine = (await call(ctx, member, 'GET', '/api/department/messages?departmentId=surg')).body;
  assert.equal(mine.leads, false);
  assert.equal(mine.mine[0].status, 'answered');
  assert.equal((await call(ctx, chief, 'POST', '/api/leadership/status', { id: made.body.id })).body.status, 'closed');
});

test('kontrola aktivity oddělení: jen pro členy oddělení, vedle celowebové', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  const member = await login(ctx, MEMBER, READER);
  const other = await login(ctx, OTHER, READER);

  assert.equal((await call(ctx, member, 'POST', '/api/department/activity-checks', { departmentId: 'surg', days: 3 })).status, 403);
  const started = await call(ctx, chief, 'POST', '/api/department/activity-checks', { departmentId: 'surg', days: 3, message: 'Kdo jede o víkendu?' });
  assert.equal(started.status, 200);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/activity-checks', { departmentId: 'surg', days: 3 })).status, 400, 'jedna naráz');

  const pending = (await call(ctx, member, 'GET', '/api/pending')).body;
  assert.equal(pending.activityCheck, null, 'celowebová kontrola neběží');
  assert.deepEqual(pending.departmentChecks.map((c) => c.departmentName), ['Chirurgie']);
  assert.equal((await call(ctx, other, 'GET', '/api/pending')).body.departmentChecks.length, 0);
  assert.equal((await call(ctx, other, 'POST', '/api/activity-check/ack', { id: started.body.id })).status, 403);
  assert.equal((await call(ctx, member, 'POST', '/api/activity-check/ack', { id: started.body.id })).status, 200);
  assert.equal((await call(ctx, member, 'GET', '/api/pending')).body.departmentChecks.length, 0);

  const status = (await call(ctx, chief, 'GET', '/api/department/activity-checks?departmentId=surg')).body.checks[0];
  assert.equal(status.total, 2);
  assert.equal(status.confirmed, 1);
  assert.deepEqual(status.missing.map((m) => m.id), [CHIEF]);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/activity-checks/resolve', { departmentId: 'surg', checkId: started.body.id, discordId: CHIEF, resolution: 'resolved' })).status, 200);
});

test('oprávnění: chief je vytváří, uděluje s platností a odebírá; ukazují se v seznamu zaměstnanců', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  const member = await login(ctx, MEMBER, READER);

  assert.equal((await call(ctx, member, 'POST', '/api/department/permissions', { departmentId: 'surg', name: 'X' })).status, 403);
  const forever = (await call(ctx, chief, 'POST', '/api/department/permissions', { departmentId: 'surg', name: 'Samostatná anestezie', description: 'Smí vést anestezii bez dozoru.' })).body;
  const yearly = (await call(ctx, chief, 'POST', '/api/department/permissions', { departmentId: 'surg', name: 'Asistence u operací', validDays: 30 })).body;
  assert.equal((await call(ctx, chief, 'POST', '/api/department/permissions', { departmentId: 'surg', name: 'Z', validDays: 9999 })).status, 400);

  assert.equal((await call(ctx, chief, 'POST', '/api/department/permissions/grant', { departmentId: 'surg', permissionId: forever.id, discordId: OTHER })).status, 404, 'jen členům oddělení');
  await call(ctx, chief, 'POST', '/api/department/permissions/grant', { departmentId: 'surg', permissionId: forever.id, discordId: MEMBER });
  const timed = (await call(ctx, chief, 'POST', '/api/department/permissions/grant', { departmentId: 'surg', permissionId: yearly.id, discordId: MEMBER })).body;
  assert.ok(timed.expiresAt > new Date(Date.now() + 29 * 86400e3).toISOString());
  // both grants land in the same millisecond, so don't rely on their order
  assert.ok(notificationsOf(ctx, MEMBER).some((n) => /Získal\/a jsi oprávnění „Asistence u operací“/.test(n.message)));

  const mine = (await call(ctx, member, 'GET', '/api/department/permissions?departmentId=surg')).body;
  assert.equal(mine.canEdit, false);
  assert.equal(mine.permissions.length, 2);
  assert.equal(mine.grants.length, 2);
  let roster = (await call(ctx, member, 'GET', '/api/roster')).body.members.find((m) => m.discordId === MEMBER);
  assert.deepEqual(roster.permissions.map((p) => p.name).sort(), ['Asistence u operací', 'Samostatná anestezie']);

  // propadlé oprávnění se v seznamu zaměstnanců neukazuje
  ctx.db.prepare('UPDATE department_permission_grants SET expires_at = ? WHERE permission_id = ?').run(new Date(Date.now() - 1000).toISOString(), yearly.id);
  roster = (await call(ctx, member, 'GET', '/api/roster')).body.members.find((m) => m.discordId === MEMBER);
  assert.deepEqual(roster.permissions.map((p) => p.name), ['Samostatná anestezie']);
  assert.equal((await call(ctx, chief, 'GET', '/api/department/permissions?departmentId=surg')).body.grants.find((g) => g.permissionId === yearly.id).expired, true);

  assert.equal((await call(ctx, chief, 'DELETE', '/api/department/permissions/grant', { departmentId: 'surg', permissionId: forever.id, discordId: MEMBER })).status, 200);
  assert.equal((await call(ctx, chief, 'DELETE', '/api/department/permissions', { departmentId: 'surg', id: yearly.id })).status, 200);
  assert.equal((await call(ctx, member, 'GET', '/api/department/permissions?departmentId=surg')).body.grants.length, 0);
});

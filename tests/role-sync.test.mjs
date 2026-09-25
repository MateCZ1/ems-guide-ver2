// Role sync on the notification server — against real SQLite (see tests/support/real-worker.mjs).
// Roster: 100 admin (Head), 101 super admin (Director), 2 Diego (EMT, Cardiology),
// 3 Carla (PM, Chief of Cardiology), 4 Olga (EMT, no department).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { ADMIN, SUPER, makeEnv, login, discordFetch } from './support/real-worker.mjs';

const EMS = '1600000000000000888';
const CARDIO = '1500000000000000001';
const SURGERY = '1500000000000000002';
const CARDIO_CHIEF = '1500000000000000003';
const EMT = '1500000000000000004';
const UNMAPPED = '1500000000000000099';

// The main EMS server as the bot sees it; role changes land in ctx.ops.
function emsServer(ctx, members) {
  ctx.members = new Map(Object.entries(members));
  ctx.nicks = new Map();
  ctx.ops = [];
  ctx.deny = false;
  return async (url, init) => {
    const method = init?.method || 'GET';
    if (url.endsWith(`/guilds/${EMS}`)) return Response.json({ id: EMS, owner_id: '3' });
    if (url.includes(`/guilds/${EMS}/members?`)) return Response.json([...ctx.members].map(([id, roles]) => ({ user: { id }, roles, nick: ctx.nicks.get(id) || null })));
    const roleChange = url.match(new RegExp(`/guilds/${EMS}/members/(\\d+)/roles/(\\d+)$`));
    if (roleChange) {
      if (ctx.deny) return new Response('{}', { status: 403 });
      const [, id, role] = roleChange;
      const roles = new Set(ctx.members.get(id));
      if (method === 'PUT') roles.add(role); else roles.delete(role);
      ctx.members.set(id, [...roles]);
      ctx.ops.push(`${method === 'PUT' ? '+' : '-'}${id}:${role}`);
      return new Response(null, { status: 204 });
    }
    // the web-access server: only the access role is ever taken away
    const access = url.match(/\/guilds\/999\/members\/(\d+)\/roles\/(\d+)$/);
    if (access) {
      ctx.ops.push(`access -${access[1]}:${access[2]}`);
      return new Response(null, { status: 204 });
    }
    const member = url.match(new RegExp(`/guilds/${EMS}/members/(\\d+)$`));
    if (member && !ctx.members.has(member[1])) return new Response('{}', { status: 404 });
    if (member && method === 'PATCH') {
      ctx.nicks.set(member[1], JSON.parse(init.body).nick);
      ctx.ops.push(`nick ${member[1]}: ${JSON.parse(init.body).nick}`);
      return Response.json({});
    }
    if (member) return Response.json({ user: { id: member[1] }, roles: ctx.members.get(member[1]), nick: ctx.nicks.get(member[1]) || null });
    return null;
  };
}

async function send(ctx, cookie, method, path, body) {
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent, ctx.server);
  try {
    const response = await worker.fetch(new Request(`https://ems.test${path}`, {
      method, headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined,
    }), ctx.env);
    return { status: response.status, body: await response.json() };
  } finally {
    globalThis.fetch = original;
  }
}

async function setup({ roleSync = true, members = { 2: [], 3: [CARDIO, CARDIO_CHIEF], 4: [EMT, UNMAPPED] } } = {}) {
  const ctx = makeEnv();
  ctx.server = emsServer(ctx, members);
  ctx.superCookie = await login(ctx, '101', SUPER);
  ctx.adminCookie = await login(ctx, '100', ADMIN);
  assert.equal((await send(ctx, ctx.superCookie, 'POST', '/api/admin/bot-settings', { notifyGuildId: EMS })).status, 200);
  const saved = await send(ctx, ctx.superCookie, 'POST', '/api/admin/bot-settings', {
    roleSync,
    departmentRoles: { kardiotest: CARDIO, chirurgtest: SURGERY },
    departmentChiefRoles: { kardiotest: CARDIO_CHIEF },
    rankRoles: { EMT },
  });
  assert.equal(saved.status, 200);
  ctx.ops = [];
  return ctx;
}

test('assigning and removing a department adds and takes away its role', async () => {
  const ctx = await setup();
  assert.equal((await send(ctx, ctx.adminCookie, 'POST', '/api/admin/roster/department', { discordId: '4', departmentId: 'chirurgtest' })).status, 200);
  assert.deepEqual(ctx.ops, [`+4:${SURGERY}`]);
  ctx.ops = [];
  assert.equal((await send(ctx, ctx.adminCookie, 'DELETE', '/api/admin/roster/department', { discordId: '4', departmentId: 'chirurgtest' })).status, 200);
  assert.deepEqual(ctx.ops, [`-4:${SURGERY}`]);
  // roles that aren't mapped are never touched
  assert.ok(ctx.members.get('4').includes(UNMAPPED));
});

test('a new Chief gets the Chief role and the previous Chief loses it', async () => {
  const ctx = await setup();
  await send(ctx, ctx.adminCookie, 'POST', '/api/admin/roster/department', { discordId: '4', departmentId: 'kardiotest', isChief: true });
  assert.deepEqual(ctx.members.get('4').sort(), [CARDIO, CARDIO_CHIEF, EMT, UNMAPPED].sort());
  assert.deepEqual(ctx.members.get('3'), [CARDIO]);
});

test('with the switch off nothing on Discord changes', async () => {
  const ctx = await setup({ roleSync: false });
  assert.equal((await send(ctx, ctx.adminCookie, 'POST', '/api/admin/roster/department', { discordId: '4', departmentId: 'chirurgtest' })).status, 200);
  assert.deepEqual(ctx.ops, []);
});

test('check lists the differences and apply fixes them', async () => {
  const ctx = await setup({ members: { 3: [CARDIO, CARDIO_CHIEF, SURGERY], 4: [EMT] } });
  const plan = await send(ctx, ctx.superCookie, 'GET', '/api/admin/role-sync');
  assert.equal(plan.status, 200);
  assert.deepEqual(plan.body.changes.map((change) => [change.callsign, change.add.map((role) => role.id), change.remove.map((role) => role.id)]), [
    ['PM-1', [], [SURGERY]],
  ]);
  // Diego should have EMT + Cardiology but isn't on the EMS server
  assert.deepEqual(plan.body.notOnServer, ['EMT-1 Diego Ramirez']);
  assert.equal((await send(ctx, ctx.adminCookie, 'GET', '/api/admin/role-sync')).status, 403);

  const applied = await send(ctx, ctx.superCookie, 'POST', '/api/admin/role-sync', {});
  assert.deepEqual([applied.body.applied, applied.body.remaining], [1, 0]);
  assert.deepEqual((await send(ctx, ctx.superCookie, 'GET', '/api/admin/role-sync')).body.changes, []);
});

test('a refused role change keeps the web change and shows the error in settings', async () => {
  const ctx = await setup();
  ctx.deny = true;
  assert.equal((await send(ctx, ctx.adminCookie, 'POST', '/api/admin/roster/department', { discordId: '4', departmentId: 'chirurgtest' })).status, 200);
  assert.ok(ctx.db.prepare("SELECT 1 FROM roster_member_departments WHERE discord_id = '4' AND department_id = 'chirurgtest'").get());
  const settings = await send(ctx, ctx.superCookie, 'GET', '/api/admin/bot-settings');
  assert.match(settings.body.roleSyncError.message, /Olga Outsider: Bot nemá oprávnění/);
});

const DIVIDER = '1500000000000000050';

const CHIEF_DIVIDER = '1500000000000000051';

test('department members get the department divider, Chiefs the Chief divider, and lose them with the last role', async () => {
  const ctx = await setup({ members: { 2: [CARDIO], 3: [CARDIO, CARDIO_CHIEF], 4: [EMT] } });
  await send(ctx, ctx.superCookie, 'POST', '/api/admin/bot-settings', { departmentDividerRole: DIVIDER, chiefDividerRole: CHIEF_DIVIDER });
  const saved = (await send(ctx, ctx.superCookie, 'GET', '/api/admin/bot-settings')).body;
  assert.deepEqual([saved.departmentDividerRole, saved.chiefDividerRole], [DIVIDER, CHIEF_DIVIDER]);

  // Diego and Carla are in Cardiology, so the check wants the divider for both (Diego also misses his EMT role)
  const plan = await send(ctx, ctx.superCookie, 'GET', '/api/admin/role-sync');
  assert.deepEqual(plan.body.changes.map((change) => [change.callsign, change.add.map((role) => role.id)]), [['EMT-1', [EMT, DIVIDER]], ['PM-1', [DIVIDER, CHIEF_DIVIDER]]]);

  await send(ctx, ctx.adminCookie, 'POST', '/api/admin/roster/department', { discordId: '4', departmentId: 'chirurgtest' });
  assert.deepEqual(ctx.members.get('4').sort(), [DIVIDER, EMT, SURGERY].sort());
  await send(ctx, ctx.adminCookie, 'DELETE', '/api/admin/roster/department', { discordId: '4', departmentId: 'chirurgtest' });
  assert.deepEqual(ctx.members.get('4'), [EMT]);

  // Olga becomes Chief of Cardiology: both dividers; Carla keeps only the department one
  await send(ctx, ctx.adminCookie, 'POST', '/api/admin/roster/department', { discordId: '4', departmentId: 'kardiotest', isChief: true });
  assert.deepEqual(ctx.members.get('4').sort(), [CARDIO, CARDIO_CHIEF, CHIEF_DIVIDER, DIVIDER, EMT].sort());
  assert.deepEqual(ctx.members.get('3').sort(), [CARDIO, DIVIDER].sort());
});

test('nickname sync gives "[EMT-2] Name" on the EMS server, never touching the owner', async () => {
  const ctx = await setup({ roleSync: false });
  await send(ctx, ctx.superCookie, 'POST', '/api/admin/bot-settings', { nickSync: true });
  // a department change is enough to trigger it for Olga
  await send(ctx, ctx.adminCookie, 'POST', '/api/admin/roster/department', { discordId: '4', departmentId: 'chirurgtest' });
  assert.deepEqual(ctx.ops, ['nick 4: [EMT-2] Olga Outsider']);

  // the check lists Diego's missing nickname; Carla owns the server, so she's skipped
  const plan = await send(ctx, ctx.superCookie, 'GET', '/api/admin/role-sync');
  assert.deepEqual(plan.body.changes.filter((change) => change.nick).map((change) => [change.callsign, change.nick]), [['EMT-1', '[EMT-1] Diego Ramirez']]);
});

test('the 6:00 run catches up on roles and nicknames by itself', async () => {
  const ctx = await setup({ members: { 2: [], 3: [CARDIO, CARDIO_CHIEF], 4: [EMT] } });
  await send(ctx, ctx.superCookie, 'POST', '/api/admin/bot-settings', { nickSync: true });
  ctx.ops = [];
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent, ctx.server);
  const pending = [];
  try {
    // 04:00 UTC = 06:00 in Prague (summer time)
    await worker.scheduled({ cron: '0 * * * *', scheduledTime: Date.parse('2026-07-01T04:00:00Z') }, ctx.env, { waitUntil: (p) => pending.push(p) });
    await Promise.all(pending);
  } finally {
    globalThis.fetch = original;
  }
  assert.deepEqual(ctx.members.get('2').sort(), [CARDIO, EMT].sort());
  assert.equal(ctx.nicks.get('2'), '[EMT-1] Diego Ramirez');
  assert.equal(ctx.nicks.get('3'), undefined);
});

test('the general EMS role goes to everyone with a callsign', async () => {
  const ctx = await setup({ members: { 2: [], 3: [CARDIO, CARDIO_CHIEF], 4: [EMT, UNMAPPED] } });
  const ALL = '1500000000000000060';
  await send(ctx, ctx.superCookie, 'POST', '/api/admin/bot-settings', { employeeRole: ALL });
  assert.equal((await send(ctx, ctx.superCookie, 'GET', '/api/admin/bot-settings')).body.employeeRole, ALL);
  const plan = await send(ctx, ctx.superCookie, 'GET', '/api/admin/role-sync');
  assert.deepEqual(plan.body.changes.map((change) => [change.callsign, change.add.map((role) => role.id)]), [
    ['EMT-1', [ALL, EMT, CARDIO]], ['EMT-2', [ALL]], ['PM-1', [ALL]],
  ]);
  // leaving a department doesn't take it away
  await send(ctx, ctx.adminCookie, 'DELETE', '/api/admin/roster/department', { discordId: '3', departmentId: 'kardiotest' });
  assert.deepEqual(ctx.members.get('3'), [ALL]);
});

test('"Ukončit u EMS" takes the access role, the managed EMS roles and nickname, and clears them off the web', async () => {
  const ctx = await setup({ roleSync: false });
  await send(ctx, ctx.superCookie, 'POST', '/api/admin/bot-settings', { nickSync: true });
  await send(ctx, ctx.adminCookie, 'POST', '/api/admin/roster/department', { discordId: '4', departmentId: 'chirurgtest' });
  ctx.members.set('4', [EMT, SURGERY, UNMAPPED]);
  const now = '2026-01-01T00:00:00.000Z';
  ctx.db.prepare("INSERT INTO vehicle_assignments (vehicle_id, scope, ref, role, created_at) VALUES ('v1', 'person', '4', 'user', ?)").run(now);
  ctx.db.prepare("INSERT INTO calendar_events (id, title, starts_at, created_at) VALUES ('future', 'Výcvik', '2099-01-01T10:00:00Z', ?), ('past', 'Starý', '2020-01-01T10:00:00Z', ?)").run(now, now);
  ctx.db.prepare("INSERT INTO calendar_signups (event_id, discord_id, created_at) VALUES ('future', '4', ?), ('past', '4', ?)").run(now, now);
  ctx.db.prepare("INSERT INTO promotion_requests (id, discord_id, current_position, desired_position, status, created_at) VALUES ('p1', '4', 'EMT', 'AEMT', 'pending', ?)").run(now);
  ctx.ops = [];

  // not yourself, and an admin can't remove another admin
  assert.equal((await send(ctx, ctx.adminCookie, 'POST', '/api/admin/roster/offboard', { discordId: '100' })).status, 400);
  assert.equal((await send(ctx, ctx.adminCookie, 'POST', '/api/admin/roster/offboard', { discordId: '101' })).status, 403);

  const done = await send(ctx, ctx.adminCookie, 'POST', '/api/admin/roster/offboard', { discordId: '4', reason: 'Odchod z města' });
  assert.equal(done.status, 200);
  assert.deepEqual([done.body.discord.access.ok, done.body.discord.notify.ok, done.body.discord.notify.removed], [true, true, 2]);
  assert.deepEqual(ctx.ops.sort(), ['access -4:555', `-4:${EMT}`, `-4:${SURGERY}`, 'nick 4: null'].sort());
  assert.deepEqual(ctx.members.get('4'), [UNMAPPED]);

  const row = (sql) => ctx.db.prepare(sql).all();
  assert.equal(ctx.db.prepare("SELECT active FROM roster_members WHERE discord_id = '4'").get().active, 0);
  assert.deepEqual(row("SELECT * FROM roster_member_departments WHERE discord_id = '4'"), []);
  assert.deepEqual(row("SELECT * FROM vehicle_assignments WHERE ref = '4'"), []);
  assert.deepEqual(row("SELECT event_id FROM calendar_signups WHERE discord_id = '4'").map((r) => r.event_id), ['past']);
  assert.deepEqual(row("SELECT * FROM promotion_requests WHERE discord_id = '4'"), []);
  assert.equal((await send(ctx, ctx.adminCookie, 'POST', '/api/admin/roster/offboard', { discordId: '4' })).status, 404);
});

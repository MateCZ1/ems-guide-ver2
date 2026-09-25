import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const SUPER_ADMIN_ROLE = '1539518101597462669';
const ALL_ACCESS_ROLE = '1539150568981794827';
const ADMIN_ROLES = ['555', ALL_ACCESS_ROLE, SUPER_ADMIN_ROLE];
const PLAIN_ADMIN_ROLES = ['555', ALL_ACCESS_ROLE];
const READER_ROLES = ['555'];

const SEED_POSITIONS = [
  { id: 'emt', name: 'EMT', tag: 'EMT', sort_order: 110 },
  { id: 'advanced-emt', name: 'Advanced EMT', tag: 'AEMT', sort_order: 100 },
  { id: 'hospital-director', name: 'Hospital Director', tag: 'Director', sort_order: 10 },
  { id: 'deputy-director', name: 'Deputy Director', tag: 'Director', sort_order: 20 },
];

const SEED_DEPARTMENTS = [
  { id: 'cardiology', name: 'Cardiology', sort_order: 30 },
  { id: 'surgery', name: 'Surgery', sort_order: 20 },
];

function makeEnv() {
  const positions = new Map(SEED_POSITIONS.map((p) => [p.id, { ...p }]));
  const departments = new Map(SEED_DEPARTMENTS.map((d) => [d.id, { ...d }]));
  const members = new Map();
  const memberDepartments = new Map(); // key: `${discordId}|${departmentId}`
  const departmentSections = new Map();
  const activity = [];

  const memberDeptsFor = (discordId) => [...memberDepartments.values()].filter((row) => row.discord_id === discordId);

  const statement = (sql, args) => ({
    async all() {
      if (sql.includes('FROM roster_positions')) {
        return { results: [...positions.values()].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)) };
      }
      if (sql.includes('FROM roster_departments')) {
        return { results: [...departments.values()].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)) };
      }
      if (sql.includes('FROM roster_member_departments')) {
        return { results: [...memberDepartments.values()].map((row) => ({ ...row })) };
      }
      if (sql.includes('FROM roster_members WHERE tag')) {
        return { results: [...members.values()].filter((m) => m.tag === args[0] && m.active) };
      }
      if (sql.includes('FROM roster_members WHERE active')) {
        return { results: [...members.values()].filter((m) => m.active).sort((a, b) => a.tag.localeCompare(b.tag) || a.number - b.number) };
      }
      return { results: [] };
    },
    async first() {
      // These tests are about other features: every logged-in user already has a roster profile (see tests/profile-gate.test.mjs).
      if (sql.startsWith('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1')) return { x: 1 };
      if (/^SELECT tag(, number, active)? FROM roster_members WHERE discord_id/.test(sql)) {
        const m = members.get(args[0]);
        return m ? { tag: m.tag, number: m.number, active: m.active } : null;
      }
      if (sql.startsWith('SELECT discord_id FROM roster_members WHERE discord_id')) {
        const m = members.get(args[0]);
        return m && m.active ? { discord_id: m.discord_id } : null;
      }
      if (sql.startsWith('SELECT discord_id FROM roster_members WHERE tag = ?1 AND number')) {
        const clash = [...members.values()].find((m) => m.tag === args[0] && m.number === args[1] && m.active && m.discord_id !== args[2]);
        return clash ? { discord_id: clash.discord_id } : null;
      }
      if (sql.startsWith('SELECT name, tag FROM roster_positions')) {
        const p = positions.get(args[0]);
        return p ? { name: p.name, tag: p.tag } : null;
      }
      if (sql.startsWith('SELECT MAX(sort_order) AS m FROM roster_positions')) {
        const m = Math.max(0, ...[...positions.values()].map((p) => p.sort_order));
        return { m };
      }
      if (sql.startsWith('SELECT MAX(sort_order) AS m FROM roster_departments')) {
        const m = Math.max(0, ...[...departments.values()].map((d) => d.sort_order));
        return { m };
      }
      if (sql.startsWith('SELECT discord_id, full_name FROM roster_members')) {
        const m = members.get(args[0]);
        return m && m.active ? { discord_id: m.discord_id, full_name: m.full_name } : null;
      }
      if (sql.startsWith('SELECT full_name FROM roster_members')) {
        const m = members.get(args[0]);
        return m ? { full_name: m.full_name } : null;
      }
      if (sql.startsWith('SELECT id, name FROM roster_departments')) {
        const d = departments.get(args[0]);
        return d ? { id: d.id, name: d.name } : null;
      }
      if (sql.startsWith('SELECT name FROM roster_departments')) {
        const d = departments.get(args[0]);
        return d ? { name: d.name } : null;
      }
      if (sql.startsWith('SELECT 1 AS x FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2 AND is_chief')) {
        const row = memberDepartments.get(`${args[0]}|${args[1]}`);
        return row && row.is_chief ? { x: 1 } : null;
      }
      if (sql.startsWith('SELECT 1 AS x FROM roster_member_departments')) {
        return memberDepartments.has(`${args[0]}|${args[1]}`) ? { x: 1 } : null;
      }
      return null;
    },
    async run() {
      if (sql.startsWith('INSERT INTO roster_members') && sql.includes('discord_username')) {
        const existing = members.get(args[0]);
        members.set(args[0], { discord_id: args[0], tag: args[1], number: args[2], full_name: args[3], discord_username: args[4] || '', active: 1, updated_at: args[5], phone: existing?.phone || '' });
      } else if (sql.startsWith('INSERT INTO roster_members')) {
        const existing = members.get(args[0]);
        members.set(args[0], { discord_id: args[0], tag: args[1], number: args[2], full_name: args[3], active: 1, updated_at: args[4], discord_username: existing?.discord_username || '', phone: existing?.phone || '' });
      } else if (sql.startsWith('UPDATE roster_members SET full_name')) {
        const m = members.get(args[0]);
        if (m) { m.full_name = args[1]; m.discord_username = args[2] || ''; m.active = 1; m.updated_at = args[3]; }
      } else if (sql.startsWith('UPDATE roster_members SET phone')) {
        const m = members.get(args[0]);
        if (m) { m.phone = args[1]; m.updated_at = args[2]; }
      } else if (sql.startsWith('UPDATE roster_members SET active = 0')) {
        const m = members.get(args[0]);
        if (m) { m.active = 0; m.updated_at = args[1]; }
      } else if (sql.startsWith('INSERT INTO roster_positions')) {
        positions.set(args[0], { id: args[0], name: args[1], tag: args[2], sort_order: args[3], created_at: args[4] });
      } else if (sql.startsWith('UPDATE roster_positions SET')) {
        const p = positions.get(args[0]);
        if (p) { p.name = args[1]; p.tag = args[2]; p.sort_order = args[3]; }
      } else if (sql.startsWith('DELETE FROM roster_positions')) {
        positions.delete(args[0]);
      } else if (sql.startsWith('INSERT INTO roster_departments')) {
        departments.set(args[0], { id: args[0], name: args[1], sort_order: args[2], created_at: args[3] });
      } else if (sql.startsWith('UPDATE roster_departments SET')) {
        const d = departments.get(args[0]);
        if (d) { d.name = args[1]; d.sort_order = args[2]; }
      } else if (sql.startsWith('DELETE FROM roster_departments')) {
        departments.delete(args[0]);
      } else if (sql.startsWith('DELETE FROM department_sections WHERE department_id')) {
        [...departmentSections.keys()].forEach((key) => { if (departmentSections.get(key).department_id === args[0]) departmentSections.delete(key); });
      } else if (sql.startsWith('INSERT INTO department_sections')) {
        departmentSections.set(args[0], { id: args[0], department_id: args[1], parent_id: args[2], title: args[3], content: args[4], sort_order: args[5], created_by_id: args[6], created_by_name: args[7], updated_at: args[8] });
      } else if (sql.startsWith('UPDATE roster_member_departments SET is_chief = 0 WHERE department_id')) {
        memberDepartments.forEach((row) => { if (row.department_id === args[0] && row.discord_id !== args[1]) row.is_chief = 0; });
      } else if (sql.startsWith('INSERT INTO roster_member_departments')) {
        const key = `${args[0]}|${args[1]}`;
        const existing = memberDepartments.get(key);
        if (existing) existing.is_chief = args[2];
        else memberDepartments.set(key, { discord_id: args[0], department_id: args[1], is_chief: args[2], assigned_at: args[3] });
      } else if (sql.startsWith('DELETE FROM roster_member_departments WHERE discord_id')) {
        memberDepartments.delete(`${args[0]}|${args[1]}`);
      } else if (sql.startsWith('DELETE FROM roster_member_departments WHERE department_id')) {
        [...memberDepartments.keys()].forEach((key) => { if (memberDepartments.get(key).department_id === args[0]) memberDepartments.delete(key); });
      } else if (sql.startsWith('INSERT INTO activity_log')) {
        activity.push(args[3]);
      }
      return {};
    },
  });
  const db = {
    positions, departments, members, memberDepartments, departmentSections, activity,
    memberDeptsFor,
    prepare(sql) {
      return { ...statement(sql, []), bind: (...args) => statement(sql, args) };
    },
    async batch(statements) {
      const results = [];
      for (const s of statements) results.push(await s.run());
      return results;
    },
  };
  return {
    db,
    env: {
      DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'secret', DISCORD_GUILD_ID: '999',
      DISCORD_REQUIRED_ROLE_ID: '555', SESSION_SECRET: 'long-test-secret-at-least-thirty-two-characters',
      SESSION_TTL_HOURS: '8', SITE_URL: 'https://ems.test',
      DB: db,
      ASSETS: { fetch: async () => new Response('window.EMS_DATA = {"categories":[],"stats":{}};') },
    },
  };
}

async function loginCookie(env, roles, { id = '42', nick = null } = {}) {
  const start = await worker.fetch(new Request('https://ems.test/auth/login?next=%2F'), env);
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'token' });
    if (url.endsWith('/users/@me')) return Response.json({ id, username: `tester${id}`, global_name: 'Tester' });
    if (url.includes('/guilds/999/member')) return Response.json({ roles, nick });
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const callback = await worker.fetch(new Request(`https://ems.test/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } }), env);
    return callback.headers.getSetCookie().find((v) => v.startsWith('ems_session=')).split(';')[0];
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function call(env, cookie, method, path, body) {
  return worker.fetch(new Request(`https://ems.test${path}`, {
    method,
    headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }), env);
}

test('kdokoli přihlášený vidí seznam zaměstnanců, i bez admin role', async () => {
  const { env } = makeEnv();
  const reader = await loginCookie(env, READER_ROLES, { id: '1', nick: '[EMT] Reader Bez Role' });
  const response = await call(env, reader, 'GET', '/api/roster');
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
});

test('kdokoli přihlášený si upraví svůj vlastní telefon, i bez admin role', async () => {
  const { env, db } = makeEnv();
  const reader = await loginCookie(env, READER_ROLES, { id: '2', nick: '[EMT] Reader Bez Role' });
  const response = await call(env, reader, 'POST', '/api/roster/me', { phone: '555-9999' });
  assert.equal(response.status, 200);
  assert.equal(db.members.get('2').phone, '555-9999');
});

test('čtenář bez admin role nesmí opravovat volačku ani přiřazovat oddělení', async () => {
  const { env } = makeEnv();
  const reader = await loginCookie(env, READER_ROLES, { id: '3', nick: '[EMT] Reader Bez Role' });
  const fix = await call(env, reader, 'POST', '/api/admin/roster/override', { discordId: '3', fullName: 'Reader Bez Role', tag: 'EMT' });
  assert.equal(fix.status, 403);
  const dept = await call(env, reader, 'POST', '/api/admin/roster/department', { discordId: '3', departmentId: 'cardiology' });
  assert.equal(dept.status, 403);
});

test('přihlášení s přezdívkou [EMT] přiřadí první volné číslo v pořadí', async () => {
  const { env, db } = makeEnv();
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '10', nick: '[EMT] Benjamin Walker' });
  const cookie = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '11', nick: '[EMT] Sarah Kowalski' });
  assert.equal(db.members.get('10').number, 1);
  assert.equal(db.members.get('11').number, 2);

  const roster = await (await call(env, cookie, 'GET', '/api/roster')).json();
  assert.equal(roster.ok, true);
  assert.deepEqual(roster.tags, ['Director', 'AEMT', 'EMT']);
  const emt = roster.members.filter((m) => m.tag === 'EMT');
  assert.deepEqual(emt.map((m) => m.callsign), ['EMT-1', 'EMT-2']);
});

test('opětovné přihlášení se stejnou hodností si drží stejné číslo', async () => {
  const { env, db } = makeEnv();
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '20', nick: '[EMT] Diego Ramirez' });
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '20', nick: '[EMT] Diego R. Ramirez' });
  assert.equal(db.members.get('20').number, 1);
  assert.equal(db.members.get('20').full_name, 'Diego R. Ramirez');
});

test('změna hodnosti uvolní staré číslo pro dalšího nového člověka', async () => {
  const { env, db } = makeEnv();
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '30', nick: '[EMT] Osoba A' });
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '31', nick: '[EMT] Osoba B' });
  assert.equal(db.members.get('30').number, 1);
  assert.equal(db.members.get('31').number, 2);

  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '30', nick: '[AEMT] Osoba A Povýšena' });
  assert.equal(db.members.get('30').tag, 'AEMT');
  assert.equal(db.members.get('30').number, 1);

  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '32', nick: '[EMT] Osoba C Nová' });
  assert.equal(db.members.get('32').number, 1, 'uvolněné EMT-1 dostane nový člověk');
});

test('kdo se vrátí po deaktivaci, nedostane zpět číslo, které mezitím připadlo někomu jinému', async () => {
  const { env, db } = makeEnv();
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '50', nick: '[EMT] Odešel A Vrátil Se' });
  assert.equal(db.members.get('50').number, 1);
  db.members.get('50').active = 0;

  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '51', nick: '[EMT] Nováček' });
  assert.equal(db.members.get('51').number, 1, 'uvolněné EMT-1 dostane nováček');

  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '50', nick: '[EMT] Odešel A Vrátil Se' });
  assert.equal(db.members.get('50').active, 1);
  assert.equal(db.members.get('50').number, 2, 'vracející se člověk dostane nové volné číslo, ne duplicitní EMT-1');
  assert.equal(db.members.get('51').number, 1);
});

test('kdo se vrátí a jeho číslo je pořád volné, dostane zpět to svoje', async () => {
  const { env, db } = makeEnv();
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '52', nick: '[EMT] Osoba Jedna' });
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '53', nick: '[EMT] Osoba Dvě' });
  db.members.get('53').active = 0;

  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '53', nick: '[EMT] Osoba Dvě' });
  assert.equal(db.members.get('53').active, 1);
  assert.equal(db.members.get('53').number, 2);
});

test('přezdívka bez závorky nebo s neznámou hodností roster nezmění', async () => {
  const { env, db } = makeEnv();
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '40', nick: 'Bez Zavorky Jmeno' });
  assert.equal(db.members.has('40'), false);
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '41', nick: '[NEZNAMA] Cizí Hodnost' });
  assert.equal(db.members.has('41'), false);
});

test('sám upraví jen svůj vlastní řádek', async () => {
  const { env, db } = makeEnv();
  const cookieA = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '50', nick: '[EMT] Osoba A' });
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '51', nick: '[EMT] Osoba B' });

  const saved = await call(env, cookieA, 'POST', '/api/roster/me', { phone: '555-1111' });
  assert.equal(saved.status, 200);
  assert.equal(db.members.get('50').phone, '555-1111');
  assert.equal(db.members.get('51').phone, '', 'cizí řádek zůstal nedotčený');
});

test('uživatel bez řádku v rosteru nemůže sám nic upravit', async () => {
  const { env } = makeEnv();
  const cookie = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '60', nick: null });
  const response = await call(env, cookie, 'POST', '/api/roster/me', { phone: 'x' });
  assert.equal(response.status, 404);
});

test('přihlášení uloží i Discord uživatelské jméno, ne jen přezdívku', async () => {
  const { env, db } = makeEnv();
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '55', nick: '[EMT] Osoba S Diskordem' });
  assert.equal(db.members.get('55').discord_username, 'tester55');

  const roster = await (await call(env, await loginCookie(env, ADMIN_ROLES, { id: '56', nick: null }), 'GET', '/api/roster')).json();
  const member = roster.members.find((m) => m.discordId === '55');
  assert.equal(member.discordUsername, 'tester55');
  assert.equal(member.icNumber, undefined, 'IC číslo se už z API nevrací');
});

test('admin může ručně opravit volačku, i vytvořit nový záznam', async () => {
  const { env, db } = makeEnv();
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '70', nick: null });
  // Bez nastaveného bota se přezdívka na Discordu změnit nedá: nic se neuloží, dokud admin nezvolí „jen do tabulky“.
  const refused = await call(env, admin, 'POST', '/api/admin/roster/override', { discordId: '999999', fullName: 'Nový Člověk', tag: 'emt' });
  assert.equal(refused.status, 502);
  assert.equal((await refused.json()).discordFailed, true);
  assert.equal(db.members.has('999999'), false);
  const created = await call(env, admin, 'POST', '/api/admin/roster/override', { discordId: '999999', fullName: 'Nový Člověk', tag: 'emt', skipDiscord: true });
  assert.equal(created.status, 200);
  assert.equal(db.members.get('999999').tag, 'EMT');
  assert.equal(db.members.get('999999').number, 1);

  const clash = await call(env, admin, 'POST', '/api/admin/roster/override', { discordId: '888888', fullName: 'Konflikt', tag: 'EMT', number: 1 });
  assert.equal(clash.status, 409);
  assert.deepEqual(db.activity, ['roster.override']);
});

test('nová hodnost bez lidí se hned objeví ve filtru volaček', async () => {
  const { env } = makeEnv();
  const superAdmin = await loginCookie(env, ADMIN_ROLES, { id: '90', nick: null });
  const created = await call(env, superAdmin, 'POST', '/api/admin/roster/positions', { name: 'Flight Medic', tag: 'FM', order: 75 });
  assert.equal(created.status, 200);
  const roster = await (await call(env, superAdmin, 'GET', '/api/roster')).json();
  assert.ok(roster.tags.includes('FM'), 'FM se objevilo ve filtru, i když v něm ještě nikdo není');
});

test('mazání a přidávání hodností je jen pro super admina', async () => {
  const { env, db } = makeEnv();
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '80', nick: null });
  const superAdmin = await loginCookie(env, ADMIN_ROLES, { id: '81', nick: null });

  const deniedSave = await call(env, admin, 'POST', '/api/admin/roster/positions', { name: 'Flight Medic', tag: 'FM' });
  assert.equal(deniedSave.status, 403);

  const okSave = await call(env, superAdmin, 'POST', '/api/admin/roster/positions', { name: 'Flight Medic', tag: 'FM' });
  assert.equal(okSave.status, 200);
  const { id } = await okSave.json();
  assert.ok([...db.positions.values()].some((p) => p.id === id && p.tag === 'FM'));

  const deniedDelete = await call(env, admin, 'DELETE', '/api/admin/roster/positions', { id });
  assert.equal(deniedDelete.status, 403);
  const okDelete = await call(env, superAdmin, 'DELETE', '/api/admin/roster/positions', { id });
  assert.equal(okDelete.status, 200);
  assert.equal(db.positions.has(id), false);
});

test('admin přiřadí oddělení a nastaví chiefa, druhý chief v oddělení nahradí prvního', async () => {
  const { env, db } = makeEnv();
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '100', nick: '[EMT] Osoba A' });
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '101', nick: '[EMT] Osoba B' });
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '102', nick: null });

  const first = await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '100', departmentId: 'cardiology', isChief: true });
  assert.equal(first.status, 200);
  assert.deepEqual(db.memberDeptsFor('100').map((r) => [r.department_id, r.is_chief]), [['cardiology', 1]]);

  const second = await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '101', departmentId: 'cardiology', isChief: true });
  assert.equal(second.status, 200);
  assert.equal(db.memberDeptsFor('101')[0].is_chief, 1);
  assert.equal(db.memberDeptsFor('100')[0].is_chief, 0, 'první chief byl nahrazen druhým');

  const roster = await (await call(env, admin, 'GET', '/api/roster')).json();
  const b = roster.members.find((m) => m.discordId === '101');
  assert.deepEqual(b.departments, [{ id: 'cardiology', name: 'Cardiology', isChief: true }]);
});

test('jeden člověk může mít víc oddělení a být chief jen některého z nich', async () => {
  const { env, db } = makeEnv();
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '105', nick: '[EMT] Víceoborová Osoba' });
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '106', nick: null });

  const addCardio = await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '105', departmentId: 'cardiology', isChief: true });
  assert.equal(addCardio.status, 200);
  const addSurgery = await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '105', departmentId: 'surgery', isChief: false });
  assert.equal(addSurgery.status, 200);

  const roster = await (await call(env, admin, 'GET', '/api/roster')).json();
  const member = roster.members.find((m) => m.discordId === '105');
  assert.deepEqual(
    [...member.departments].sort((a, b) => a.id.localeCompare(b.id)),
    [{ id: 'cardiology', name: 'Cardiology', isChief: true }, { id: 'surgery', name: 'Surgery', isChief: false }],
    'je členem obou oddělení, ale chief jen kardiologie'
  );

  const removeSurgery = await call(env, admin, 'DELETE', '/api/admin/roster/department', { discordId: '105', departmentId: 'surgery' });
  assert.equal(removeSurgery.status, 200);
  const after = await (await call(env, admin, 'GET', '/api/roster')).json();
  const memberAfter = after.members.find((m) => m.discordId === '105');
  assert.deepEqual(memberAfter.departments, [{ id: 'cardiology', name: 'Cardiology', isChief: true }], 'odebrání jednoho oddělení nechá to druhé beze změny');
});

test('přiřazení oddělení vyžaduje existující volačku a platné oddělení', async () => {
  const { env } = makeEnv();
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '110', nick: null });
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '111', nick: '[EMT] Osoba C' });

  const noRoster = await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '999999', departmentId: 'cardiology' });
  assert.equal(noRoster.status, 404);

  const badDept = await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '111', departmentId: 'neznama' });
  assert.equal(badDept.status, 400);
});

test('smazání oddělení z registru uvolní přiřazení všem, kdo ho měli', async () => {
  const { env, db } = makeEnv();
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '120', nick: '[EMT] Osoba D' });
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '121', nick: null });
  await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '120', departmentId: 'surgery', isChief: true });
  assert.equal(db.memberDeptsFor('120').length, 1);
  db.departmentSections.set('sec-1', { id: 'sec-1', department_id: 'surgery', title: 'O oddělení', content: '' });
  db.departmentSections.set('sec-2', { id: 'sec-2', department_id: 'cardiology', title: 'O oddělení', content: '' });

  const superAdmin = await loginCookie(env, ADMIN_ROLES, { id: '122', nick: null });
  const deleted = await call(env, superAdmin, 'DELETE', '/api/admin/roster/departments', { id: 'surgery' });
  assert.equal(deleted.status, 200);
  assert.equal(db.memberDeptsFor('120').length, 0);
  assert.equal(db.departmentSections.has('sec-1'), false, 'sekce smazaného oddělení nezůstane viset v databázi');
  assert.equal(db.departmentSections.has('sec-2'), true, 'sekce jiného oddělení zůstane');
});

test('správa oddělení (přidat/mazat) je jen pro super admina, přiřazení jde i běžnému adminovi', async () => {
  const { env, db } = makeEnv();
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '130', nick: null });
  const superAdmin = await loginCookie(env, ADMIN_ROLES, { id: '131', nick: null });

  const deniedCreate = await call(env, admin, 'POST', '/api/admin/roster/departments', { name: 'Toxicology' });
  assert.equal(deniedCreate.status, 403);
  const okCreate = await call(env, superAdmin, 'POST', '/api/admin/roster/departments', { name: 'Toxicology' });
  assert.equal(okCreate.status, 200);
  const { id } = await okCreate.json();
  assert.ok(db.departments.has(id));

  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '132', nick: '[EMT] Osoba E' });
  const assign = await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '132', departmentId: id });
  assert.equal(assign.status, 200, 'obyčejný admin smí přiřadit oddělení, i když ho nesmí zakládat');
});

test('nově založené oddělení dostane stejnou šablonu jako ostatní (2 sekce, každá s 1 stránkou), úprava oddělení nic nezakládá', async () => {
  const { env, db } = makeEnv();
  const superAdmin = await loginCookie(env, ADMIN_ROLES, { id: '133', nick: null });

  const created = await call(env, superAdmin, 'POST', '/api/admin/roster/departments', { name: 'Toxicology' });
  const { id } = await created.json();
  const seeded = [...db.departmentSections.values()].filter((s) => s.department_id === id);
  const sections = seeded.filter((s) => !s.parent_id).sort((a, b) => a.sort_order - b.sort_order);
  const pagesOf = (section) => seeded.filter((s) => s.parent_id === section.id).map((s) => s.title);
  // Musí přesně odpovídat tomu, co migrace 0023 vyrobila ze stávajících oddělení.
  assert.deepEqual(sections.map((s) => s.title), ['O oddělení', 'Protokoly oddělení']);
  assert.deepEqual(sections.map(pagesOf), [['Základní informace'], ['Obecné postupy']]);
  assert.ok(seeded.filter((s) => s.parent_id).every((s) => s.content.trim().length > 0), 'výchozí stránky nejsou prázdné');

  // Renaming an existing department must not seed sections again.
  const renamed = await call(env, superAdmin, 'POST', '/api/admin/roster/departments', { id, name: 'Toxicology Unit' });
  assert.equal(renamed.status, 200);
  const afterRename = [...db.departmentSections.values()].filter((s) => s.department_id === id);
  assert.equal(afterRename.length, 4, 'úprava názvu nesmí přidat další sekce ani stránky');
});

test('Chief oddělení smí přiřadit a odebrat členy jen svého oddělení, ne cizího ani chief status', async () => {
  const { env, db } = makeEnv();
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '150', nick: null });
  const chiefCookie = await loginCookie(env, READER_ROLES, { id: '151', nick: '[EMT] Chief Osoba' });
  await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '151', departmentId: 'cardiology', isChief: true });
  await loginCookie(env, READER_ROLES, { id: '152', nick: '[EMT] Nový Člen' });

  // Chief smí přiřadit vlastní oddělení jako plain member.
  const assign = await call(env, chiefCookie, 'POST', '/api/admin/roster/department', { discordId: '152', departmentId: 'cardiology', isChief: false });
  assert.equal(assign.status, 200);
  assert.deepEqual(db.memberDeptsFor('152').map((r) => [r.department_id, r.is_chief]), [['cardiology', 0]]);

  // Chief nesmí nastavit nikomu chief status — jen správce.
  const grantChief = await call(env, chiefCookie, 'POST', '/api/admin/roster/department', { discordId: '152', departmentId: 'cardiology', isChief: true });
  assert.equal(grantChief.status, 403);
  assert.equal(db.memberDeptsFor('152')[0].is_chief, 0, 'chief flag se nezměnil');

  // Chief nesmí přiřadit oddělení, kde sám není chief.
  const wrongDept = await call(env, chiefCookie, 'POST', '/api/admin/roster/department', { discordId: '152', departmentId: 'surgery', isChief: false });
  assert.equal(wrongDept.status, 403);

  // Chief smí odebrat člena ze svého oddělení.
  const remove = await call(env, chiefCookie, 'DELETE', '/api/admin/roster/department', { discordId: '152', departmentId: 'cardiology' });
  assert.equal(remove.status, 200);
  assert.equal(db.memberDeptsFor('152').length, 0);

  // Chief nesmí odebrat člena z cizího oddělení.
  await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '152', departmentId: 'surgery', isChief: false });
  const removeWrong = await call(env, chiefCookie, 'DELETE', '/api/admin/roster/department', { discordId: '152', departmentId: 'surgery' });
  assert.equal(removeWrong.status, 403);
  assert.equal(db.memberDeptsFor('152').length, 1, 'zůstává přiřazený k surgery');
});

test('plain člen (ne chief) nesmí přiřazovat ani odebírat oddělení', async () => {
  const { env } = makeEnv();
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '160', nick: null });
  const plainCookie = await loginCookie(env, READER_ROLES, { id: '161', nick: '[EMT] Plain Osoba' });
  await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '161', departmentId: 'cardiology', isChief: false });
  await loginCookie(env, READER_ROLES, { id: '162', nick: '[EMT] Cíl' });

  const assign = await call(env, plainCookie, 'POST', '/api/admin/roster/department', { discordId: '162', departmentId: 'cardiology', isChief: false });
  assert.equal(assign.status, 403);
});

test('čtenář bez admin role nesmí odebrat oddělení', async () => {
  const { env } = makeEnv();
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '135', nick: '[EMT] Osoba F' });
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '136', nick: null });
  await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '135', departmentId: 'cardiology' });

  const reader = await loginCookie(env, READER_ROLES, { id: '137', nick: null });
  const response = await call(env, reader, 'DELETE', '/api/admin/roster/department', { discordId: '135', departmentId: 'cardiology' });
  assert.equal(response.status, 403);
});

test('bez nastaveného bot tokenu resync vrátí srozumitelnou chybu', async () => {
  const { env } = makeEnv();
  const superAdmin = await loginCookie(env, ADMIN_ROLES, { id: '140', nick: null });
  const response = await call(env, superAdmin, 'POST', '/api/admin/roster/resync');
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.match(body.error, /bot/i);
});

test('plný resync s botem aktualizuje podle Discordu a uvolní ty, co zmizeli', async () => {
  const { env, db } = makeEnv();
  env.DISCORD_BOT_TOKEN = 'bot-token-xyz';
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '150', nick: '[EMT] Bude pryč' });
  assert.equal(db.members.get('150').active, 1);
  const superAdmin = await loginCookie(env, ADMIN_ROLES, { id: '151', nick: null });

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes('/guilds/999/members')) {
      const after = new URL(url).searchParams.get('after');
      if (after === '0') {
        return Response.json([
          { user: { id: '160', username: 'nova', global_name: 'Nová Osoba' }, nick: '[EMT] Nová Osoba', roles: ['555'] },
          // still on the server with a [TAG] nickname, but without the web-access role
          { user: { id: '161', username: 'odesel', global_name: 'Odešlý' }, nick: '[EMT] Odešlý', roles: [] },
        ]);
      }
      return Response.json([]);
    }
    throw new Error(`Unexpected fetch in resync test: ${url}`);
  };
  let body;
  try {
    const response = await call(env, superAdmin, 'POST', '/api/admin/roster/resync');
    assert.equal(response.status, 200);
    body = await response.json();
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(body.ok, true);
  assert.equal(body.updated, 1);
  assert.equal(body.freed, 1);
  assert.equal(db.members.get('150').active, 0, 'osoba, co zmizela z Discordu, je teď neaktivní');
  assert.equal(db.members.get('160').tag, 'EMT');
  assert.equal(db.members.get('160').number, 1, 'uvolněné EMT-1 dostala nová osoba');
  assert.equal(db.members.get('161'), undefined, 'bez role pro přístup se do zaměstnanců nepočítá');
});

test('ruční spuštění resyncu je jen pro super admina', async () => {
  const { env } = makeEnv();
  env.DISCORD_BOT_TOKEN = 'bot-token-xyz';
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '170', nick: null });
  const response = await call(env, admin, 'POST', '/api/admin/roster/resync');
  assert.equal(response.status, 403);
});

test('oddělení, kde je člověk chief, se v jeho seznamu ukáže první', async () => {
  const { env } = makeEnv();
  await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '180', nick: '[EMT] Víceoborová Osoba' });
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '181', nick: null });

  await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '180', departmentId: 'cardiology', isChief: false });
  await call(env, admin, 'POST', '/api/admin/roster/department', { discordId: '180', departmentId: 'surgery', isChief: true });

  const roster = await (await call(env, admin, 'GET', '/api/roster')).json();
  const member = roster.members.find((m) => m.discordId === '180');
  assert.deepEqual(member.departments.map((d) => d.id), ['surgery', 'cardiology'], 'Surgery (kde je chief) je první, přestože abecedně je až druhé');
});

test('ruční oprava volačky rovnou přepíše přezdívku na Discordu přes bota', async () => {
  const { env, db } = makeEnv();
  env.DISCORD_BOT_TOKEN = 'bot-token';
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '71', nick: null });
  await loginCookie(env, READER_ROLES, { id: '72', nick: '[EMT] Jan Novák' });
  const patches = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    if (String(input).includes('/guilds/999/members/72') && init?.method === 'PATCH') { patches.push(JSON.parse(init.body)); return Response.json({}); }
    throw new Error(`Unexpected request: ${input}`);
  };
  try {
    const response = await call(env, admin, 'POST', '/api/admin/roster/override', { discordId: '72', fullName: 'Jan Novák', tag: 'AEMT' });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.discordUpdated, true);
    assert.equal(result.nick, '[AEMT] Jan Novák');
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.deepEqual(patches, [{ nick: '[AEMT] Jan Novák' }]);
  assert.deepEqual({ tag: db.members.get('72').tag, number: db.members.get('72').number }, { tag: 'AEMT', number: 1 });

  // Po nočním/přihlašovacím syncu s novou přezdívkou zůstane AEMT.
  await loginCookie(env, READER_ROLES, { id: '72', nick: '[AEMT] Jan Novák' });
  assert.equal(db.members.get('72').tag, 'AEMT');
});

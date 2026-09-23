import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const SUPER_ADMIN_ROLE = '1539518101597462669';
const ALL_ACCESS_ROLE = '1539150568981794827';
const ADMIN_ROLES = ['555', ALL_ACCESS_ROLE, SUPER_ADMIN_ROLE];
const PLAIN_ADMIN_ROLES = ['555', ALL_ACCESS_ROLE];
const READER_ROLES = ['555'];

const SEED_POSITIONS = [{ id: 'emt', name: 'EMT', tag: 'EMT', sort_order: 110 }];
const SEED_DEPARTMENTS = [
  { id: 'cardiology', name: 'Cardiology', sort_order: 30 },
  { id: 'surgery', name: 'Surgery', sort_order: 20 },
];

function makeEnv() {
  const positions = new Map(SEED_POSITIONS.map((p) => [p.id, { ...p }]));
  const departments = new Map(SEED_DEPARTMENTS.map((d) => [d.id, { ...d }]));
  const members = new Map();
  const memberDepartments = new Map();
  const sections = new Map();
  const sectionHistory = [];
  let historyIdSeq = 1;
  const activity = [];

  const statement = (sql, args) => ({
    async all() {
      if (sql.includes('FROM roster_positions')) {
        return { results: [...positions.values()].sort((a, b) => a.sort_order - b.sort_order) };
      }
      if (sql.includes('FROM roster_member_departments rmd\n       JOIN roster_members rm')) {
        const rows = [...memberDepartments.values()]
          .filter((r) => r.department_id === args[0])
          .map((r) => {
            const m = members.get(r.discord_id);
            return m ? { discord_id: m.discord_id, tag: m.tag, number: m.number, full_name: m.full_name, is_chief: r.is_chief } : null;
          })
          .filter(Boolean)
          .sort((a, b) => b.is_chief - a.is_chief || a.full_name.localeCompare(b.full_name));
        return { results: rows };
      }
      if (sql.includes('FROM roster_member_departments rmd\n       JOIN roster_departments rd')) {
        const rows = [...memberDepartments.values()]
          .filter((r) => r.discord_id === args[0])
          .map((r) => ({ department_id: r.department_id, is_chief: r.is_chief, name: departments.get(r.department_id)?.name }))
          .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        return { results: rows };
      }
      if (sql.startsWith('SELECT rd.id AS department_id')) {
        const rows = [...departments.values()]
          .map((d) => {
            const md = memberDepartments.get(`${args[0]}|${d.id}`);
            return { department_id: d.id, name: d.name, is_chief: md ? md.is_chief : 0 };
          })
          .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        return { results: rows };
      }
      if (sql.includes('FROM department_sections')) {
        const rows = [...sections.values()].filter((s) => s.department_id === args[0]).sort((a, b) => a.sort_order - b.sort_order);
        return { results: rows };
      }
      if (sql.includes('FROM department_section_history')) {
        const rows = sectionHistory
          .filter((h) => h.department_id === args[0])
          .sort((a, b) => b.id - a.id);
        return { results: rows };
      }
      return { results: [] };
    },
    async first() {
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
      if (sql.startsWith('SELECT department_id FROM department_sections')) {
        const s = sections.get(args[0]);
        return s ? { department_id: s.department_id } : null;
      }
      if (sql.startsWith('SELECT title FROM department_sections')) {
        const s = sections.get(args[0]);
        return s && s.department_id === args[1] ? { title: s.title } : null;
      }
      if (sql.startsWith('SELECT MAX(sort_order) AS m FROM department_sections')) {
        const rows = [...sections.values()].filter((s) => s.department_id === args[0]);
        return { m: Math.max(0, ...rows.map((s) => s.sort_order)) };
      }
      return null;
    },
    async run() {
      if (sql.startsWith('INSERT INTO roster_members')) {
        members.set(args[0], { discord_id: args[0], tag: args[1], number: args[2], full_name: args[3], active: 1 });
      } else if (sql.startsWith('INSERT INTO roster_member_departments') || sql.includes('ON CONFLICT(discord_id, department_id)')) {
        const key = `${args[0]}|${args[1]}`;
        memberDepartments.set(key, { discord_id: args[0], department_id: args[1], is_chief: args[2] });
      } else if (sql.startsWith('INSERT INTO department_sections')) {
        sections.set(args[0], { id: args[0], department_id: args[1], title: args[2], content: args[3], sort_order: args[4], created_by_name: args[6], updated_at: args[7] });
      } else if (sql.startsWith('UPDATE department_sections SET title')) {
        const s = sections.get(args[0]);
        if (s) { s.title = args[1]; s.content = args[2]; s.created_by_name = args[4]; s.updated_at = args[5]; }
      } else if (sql.startsWith('DELETE FROM department_sections')) {
        sections.delete(args[0]);
      } else if (sql.startsWith('INSERT INTO department_section_history')) {
        sectionHistory.push({
          id: historyIdSeq++, section_id: args[0], department_id: args[1],
          title: args[2], content: args[3], updated_by_name: args[5], updated_at: args[6],
        });
      } else if (sql.startsWith('DELETE FROM department_section_history')) {
        const sectionId = args[0];
        const keep = args[1];
        const keepIds = new Set(sectionHistory.filter((h) => h.section_id === sectionId).sort((a, b) => b.id - a.id).slice(0, keep).map((h) => h.id));
        for (let i = sectionHistory.length - 1; i >= 0; i--) {
          if (sectionHistory[i].section_id === sectionId && !keepIds.has(sectionHistory[i].id)) sectionHistory.splice(i, 1);
        }
      } else if (sql.startsWith('INSERT INTO activity_log')) {
        activity.push(args[3]);
      }
      return {};
    },
  });
  const db = {
    positions, departments, members, memberDepartments, sections, sectionHistory, activity,
    prepare(sql) {
      return { ...statement(sql, []), bind: (...args) => statement(sql, args) };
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

function directAssign(db, discordId, departmentId, isChief) {
  db.memberDepartments.set(`${discordId}|${departmentId}`, { discord_id: discordId, department_id: departmentId, is_chief: isChief ? 1 : 0 });
}

test('/api/session vrací vlastní oddělení uživatele pro navigaci', async () => {
  const { env, db } = makeEnv();
  db.members.set('1', { discord_id: '1', tag: 'EMT', number: 1, full_name: 'Osoba A', active: 1 });
  directAssign(db, '1', 'cardiology', true);
  const cookie = await loginCookie(env, READER_ROLES, { id: '1', nick: null });
  const response = await (await call(env, cookie, 'GET', '/api/session')).json();
  assert.deepEqual(response.myDepartments, [{ id: 'cardiology', name: 'Cardiology', isChief: true }]);
});

test('admin a superadmin vidí v navigaci úplně všechna oddělení, ne jen svá vlastní', async () => {
  const { env, db } = makeEnv();
  db.members.set('99', { discord_id: '99', tag: 'EMT', number: 1, full_name: 'Admin Osoba', active: 1 });
  // Deliberately no roster_member_departments row for '99' — an admin/superadmin
  // should still see every department, not only ones they're personally assigned to.
  const cookie = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '99', nick: null });
  const response = await (await call(env, cookie, 'GET', '/api/session')).json();
  assert.deepEqual(response.myDepartments, [
    { id: 'cardiology', name: 'Cardiology', isChief: false },
    { id: 'surgery', name: 'Surgery', isChief: false },
  ]);
});

test('admin, který je zároveň osobně chief jednoho oddělení, má u něj isChief true v seznamu všech oddělení', async () => {
  const { env, db } = makeEnv();
  db.members.set('98', { discord_id: '98', tag: 'EMT', number: 1, full_name: 'Admin Chief', active: 1 });
  directAssign(db, '98', 'surgery', true);
  const cookie = await loginCookie(env, ADMIN_ROLES, { id: '98', nick: null });
  const response = await (await call(env, cookie, 'GET', '/api/session')).json();
  assert.deepEqual(response.myDepartments, [
    { id: 'cardiology', name: 'Cardiology', isChief: false },
    { id: 'surgery', name: 'Surgery', isChief: true },
  ]);
});

test('člověk bez přiděleného oddělení na jeho stránku nesmí', async () => {
  const { env } = makeEnv();
  const cookie = await loginCookie(env, READER_ROLES, { id: '2', nick: null });
  const response = await call(env, cookie, 'GET', '/api/department?id=cardiology');
  assert.equal(response.status, 403);
});

test('člen oddělení stránku vidí, ale nemůže editovat', async () => {
  const { env, db } = makeEnv();
  db.members.set('3', { discord_id: '3', tag: 'EMT', number: 1, full_name: 'Osoba B', active: 1 });
  directAssign(db, '3', 'cardiology', false);
  const cookie = await loginCookie(env, READER_ROLES, { id: '3', nick: null });

  const response = await call(env, cookie, 'GET', '/api/department?id=cardiology');
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.canEdit, false);
  assert.equal(body.department.name, 'Cardiology');
  assert.deepEqual(body.members.map((m) => m.fullName), ['Osoba B']);

  const denied = await call(env, cookie, 'POST', '/api/department/sections', { departmentId: 'cardiology', title: 'Pokus' });
  assert.equal(denied.status, 403);
});

test('chief oddělení smí vytvořit, upravit a smazat sekci', async () => {
  const { env, db } = makeEnv();
  db.members.set('4', { discord_id: '4', tag: 'EMT', number: 1, full_name: 'Chief Osoba', active: 1 });
  directAssign(db, '4', 'cardiology', true);
  const cookie = await loginCookie(env, READER_ROLES, { id: '4', nick: null });

  const created = await call(env, cookie, 'POST', '/api/department/sections', { departmentId: 'cardiology', title: 'Protokoly', content: 'Text protokolu' });
  assert.equal(created.status, 200);
  const { id } = await created.json();
  assert.equal(db.sections.get(id).title, 'Protokoly');

  const page = await (await call(env, cookie, 'GET', '/api/department?id=cardiology')).json();
  assert.equal(page.canEdit, true);
  assert.deepEqual(page.sections.map((s) => s.title), ['Protokoly']);

  const updated = await call(env, cookie, 'POST', '/api/department/sections', { departmentId: 'cardiology', id, title: 'Protokoly v2', content: 'Nový text' });
  assert.equal(updated.status, 200);
  assert.equal(db.sections.get(id).title, 'Protokoly v2');

  const deleted = await call(env, cookie, 'DELETE', '/api/department/sections', { departmentId: 'cardiology', id });
  assert.equal(deleted.status, 200);
  assert.equal(db.sections.has(id), false);
  assert.deepEqual(db.activity, ['department.section_save', 'department.section_save', 'department.section_delete']);
});

test('úpravy sekcí se ukládají do souhrnných logů oddělení, vidí je jen chief a admin', async () => {
  const { env, db } = makeEnv();
  db.members.set('9', { discord_id: '9', tag: 'EMT', number: 1, full_name: 'Chief Historik', active: 1 });
  directAssign(db, '9', 'cardiology', true);
  const chiefCookie = await loginCookie(env, READER_ROLES, { id: '9', nick: null });

  const created = await call(env, chiefCookie, 'POST', '/api/department/sections', { departmentId: 'cardiology', title: 'V1', content: 'První verze' });
  const { id } = await created.json();
  await call(env, chiefCookie, 'POST', '/api/department/sections', { departmentId: 'cardiology', id, title: 'V2', content: 'Druhá verze' });
  const created2 = await call(env, chiefCookie, 'POST', '/api/department/sections', { departmentId: 'cardiology', title: 'Kontakty', content: 'Text kontaktů' });
  await created2.json();

  const logs = await (await call(env, chiefCookie, 'GET', '/api/department/logs?departmentId=cardiology')).json();
  assert.equal(logs.ok, true);
  assert.deepEqual(logs.entries.map((e) => e.title), ['Kontakty', 'V2', 'V1'], 'nejnovější změna napříč všemi sekcemi první');
  assert.equal(logs.entries[1].content, 'Druhá verze');
  assert.equal(logs.entries[2].content, 'První verze');

  // Plain member (jen člen, ne chief) logy nevidí — jen chief a admin.
  db.members.set('10', { discord_id: '10', tag: 'EMT', number: 2, full_name: 'Plain Reader', active: 1 });
  directAssign(db, '10', 'cardiology', false);
  const readerCookie = await loginCookie(env, READER_ROLES, { id: '10', nick: null });
  const deniedReader = await call(env, readerCookie, 'GET', '/api/department/logs?departmentId=cardiology');
  assert.equal(deniedReader.status, 403);

  // Admin bez osobního přiřazení logy vidí.
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '11', nick: null });
  const adminLogs = await call(env, admin, 'GET', '/api/department/logs?departmentId=cardiology');
  assert.equal(adminLogs.status, 200);

  // Chief jiného oddělení logy tohohle oddělení nevidí.
  db.members.set('12', { discord_id: '12', tag: 'EMT', number: 3, full_name: 'Chief Surgery', active: 1 });
  directAssign(db, '12', 'surgery', true);
  const surgeryChief = await loginCookie(env, READER_ROLES, { id: '12', nick: null });
  const deniedOtherChief = await call(env, surgeryChief, 'GET', '/api/department/logs?departmentId=cardiology');
  assert.equal(deniedOtherChief.status, 403);
});

test('chief jednoho oddělení nesmí editovat sekce jiného oddělení', async () => {
  const { env, db } = makeEnv();
  db.members.set('5', { discord_id: '5', tag: 'EMT', number: 1, full_name: 'Chief Surgery', active: 1 });
  directAssign(db, '5', 'surgery', true);
  const cookie = await loginCookie(env, READER_ROLES, { id: '5', nick: null });
  const response = await call(env, cookie, 'POST', '/api/department/sections', { departmentId: 'cardiology', title: 'Cizí sekce' });
  assert.equal(response.status, 403);
});

test('chief jednoho oddělení, který je zároveň jen plain členem druhého, nesmí editovat to druhé', async () => {
  const { env, db } = makeEnv();
  db.members.set('8', { discord_id: '8', tag: 'EMT', number: 1, full_name: 'Chief a Member', active: 1 });
  directAssign(db, '8', 'cardiology', true); // chief tady
  directAssign(db, '8', 'surgery', false); // plain member tady, ne chief
  const cookie = await loginCookie(env, READER_ROLES, { id: '8', nick: null });

  const ownEdit = await call(env, cookie, 'POST', '/api/department/sections', { departmentId: 'cardiology', title: 'Vlastní sekce' });
  assert.equal(ownEdit.status, 200, 'na vlastním chiefovaném oddělení editovat smí');

  const view = await (await call(env, cookie, 'GET', '/api/department?id=surgery')).json();
  assert.equal(view.canEdit, false, 'na oddělení, kde je jen plain member, editovat nesmí');

  const foreignEdit = await call(env, cookie, 'POST', '/api/department/sections', { departmentId: 'surgery', title: 'Cizí sekce' });
  assert.equal(foreignEdit.status, 403, 'členství (bez chief) v jiném oddělení nedává edit práva na to oddělení');
});

test('admin a superadmin vidí a editují jakékoli oddělení bez přiřazení', async () => {
  const { env } = makeEnv();
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '6', nick: null });
  const view = await call(env, admin, 'GET', '/api/department?id=cardiology');
  assert.equal(view.status, 200);
  const body = await view.json();
  assert.equal(body.canEdit, true);

  const created = await call(env, admin, 'POST', '/api/department/sections', { departmentId: 'cardiology', title: 'Admin sekce' });
  assert.equal(created.status, 200);

  const superAdmin = await loginCookie(env, ADMIN_ROLES, { id: '7', nick: null });
  const view2 = await call(env, superAdmin, 'GET', '/api/department?id=surgery');
  assert.equal(view2.status, 200);
});

test('neplatné požadavky na sekce jsou odmítnuty', async () => {
  const { env, db } = makeEnv();
  db.members.set('8', { discord_id: '8', tag: 'EMT', number: 1, full_name: 'Chief Osoba', active: 1 });
  directAssign(db, '8', 'cardiology', true);
  const cookie = await loginCookie(env, READER_ROLES, { id: '8', nick: null });

  const noTitle = await call(env, cookie, 'POST', '/api/department/sections', { departmentId: 'cardiology', title: '' });
  assert.equal(noTitle.status, 400);

  const unknownDept = await call(env, cookie, 'GET', '/api/department?id=neexistuje');
  assert.equal(unknownDept.status, 404);
});

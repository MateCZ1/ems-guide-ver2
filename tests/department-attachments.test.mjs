import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const SUPER_ADMIN_ROLE = '1539518101597462669';
const ALL_ACCESS_ROLE = '1539150568981794827';
const ADMIN_ROLES = ['555', ALL_ACCESS_ROLE, SUPER_ADMIN_ROLE];
const READER_ROLES = ['555'];

const SEED_DEPARTMENTS = [
  { id: 'cardiology', name: 'Cardiology', sort_order: 30 },
  { id: 'surgery', name: 'Surgery', sort_order: 20 },
];

function makeEnv() {
  const departments = new Map(SEED_DEPARTMENTS.map((d) => [d.id, { ...d }]));
  const memberDepartments = new Map();
  const sections = new Map([
    ['sec-1', { id: 'sec-1', department_id: 'cardiology', title: 'O oddělení' }],
    ['sec-2', { id: 'sec-2', department_id: 'surgery', title: 'O oddělení' }],
  ]);
  const attachments = new Map();
  const activity = [];
  const r2Objects = new Map(); // key -> { body, contentType }

  const statement = (sql, args) => ({
    async all() {
      if (sql.startsWith('SELECT r2_key FROM department_section_attachments WHERE department_id')) {
        return { results: [...attachments.values()].filter((a) => a.department_id === args[0]) };
      }
      if (sql.includes('FROM department_section_attachments')) {
        const rows = [...attachments.values()].filter((a) => a.section_id === args[0]);
        return { results: rows };
      }
      return { results: [] };
    },
    async first() {
      // These tests are about other features: every logged-in user already has a roster profile (see tests/profile-gate.test.mjs).
      if (sql.startsWith('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1')) return { x: 1 };
      if (sql.startsWith('SELECT 1 AS x FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2 AND is_chief')) {
        const row = memberDepartments.get(`${args[0]}|${args[1]}`);
        return row && row.is_chief ? { x: 1 } : null;
      }
      if (sql.startsWith('SELECT 1 AS x FROM roster_member_departments')) {
        return memberDepartments.has(`${args[0]}|${args[1]}`) ? { x: 1 } : null;
      }
      if (sql.startsWith('SELECT name FROM roster_departments')) {
        const d = departments.get(args[0]);
        return d ? { name: d.name } : null;
      }
      if (sql.startsWith('SELECT id, name FROM roster_departments')) {
        const d = departments.get(args[0]);
        return d ? { id: d.id, name: d.name } : null;
      }
      if (sql.startsWith('SELECT id FROM department_sections')) {
        const s = sections.get(args[0]);
        return s && s.department_id === args[1] ? { id: s.id } : null;
      }
      if (sql.startsWith('SELECT department_id, filename, content_type, r2_key FROM department_section_attachments')) {
        const a = attachments.get(args[0]);
        return a ? { department_id: a.department_id, filename: a.filename, content_type: a.content_type, r2_key: a.r2_key } : null;
      }
      if (sql.startsWith('SELECT department_id, filename, r2_key FROM department_section_attachments')) {
        const a = attachments.get(args[0]);
        return a ? { department_id: a.department_id, filename: a.filename, r2_key: a.r2_key } : null;
      }
      return null;
    },
    async run() {
      if (sql.startsWith('INSERT INTO department_section_attachments')) {
        attachments.set(args[0], {
          id: args[0], section_id: args[1], department_id: args[2], filename: args[3],
          content_type: args[4], size: args[5], r2_key: args[6], uploaded_by_name: args[8], uploaded_at: args[9],
        });
      } else if (sql.startsWith('DELETE FROM department_section_attachments WHERE department_id')) {
        [...attachments.keys()].forEach((key) => { if (attachments.get(key).department_id === args[0]) attachments.delete(key); });
      } else if (sql.startsWith('DELETE FROM department_section_attachments')) {
        attachments.delete(args[0]);
      } else if (sql.startsWith('DELETE FROM department_sections WHERE department_id')) {
        [...sections.keys()].forEach((key) => { if (sections.get(key).department_id === args[0]) sections.delete(key); });
      } else if (sql.startsWith('DELETE FROM roster_departments')) {
        departments.delete(args[0]);
      } else if (sql.startsWith('INSERT INTO activity_log')) {
        activity.push(args[3]);
      }
      return {};
    },
  });
  const db = {
    departments, memberDepartments, sections, attachments, activity,
    prepare(sql) {
      return { ...statement(sql, []), bind: (...args) => statement(sql, args) };
    },
    async batch(statements) {
      const results = [];
      for (const s of statements) results.push(await s.run());
      return results;
    },
  };
  const DEPT_FILES = {
    async put(key, body, options) {
      r2Objects.set(key, { body, contentType: options?.httpMetadata?.contentType });
    },
    async get(key) {
      const entry = r2Objects.get(key);
      return entry ? { body: entry.body, httpMetadata: { contentType: entry.contentType } } : null;
    },
    async delete(key) {
      r2Objects.delete(key);
    },
  };
  return {
    db, r2Objects,
    env: {
      DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'secret', DISCORD_GUILD_ID: '999',
      DISCORD_REQUIRED_ROLE_ID: '555', SESSION_SECRET: 'long-test-secret-at-least-thirty-two-characters',
      SESSION_TTL_HOURS: '8', SITE_URL: 'https://ems.test',
      DB: db,
      DEPT_FILES,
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

function uploadCall(env, cookie, { departmentId, sectionId, filename, type, bytes }) {
  const form = new FormData();
  form.append('departmentId', departmentId);
  form.append('sectionId', sectionId);
  form.append('file', new File([bytes], filename, { type }));
  return worker.fetch(new Request('https://ems.test/api/department/sections/attachments', {
    method: 'POST',
    headers: { Cookie: cookie },
    body: form,
  }), env);
}

function directAssign(db, discordId, departmentId, isChief) {
  db.memberDepartments.set(`${discordId}|${departmentId}`, { discord_id: discordId, department_id: departmentId, is_chief: isChief ? 1 : 0 });
}

test('chief smí nahrát přílohu jen k sekci svého oddělení; typ a velikost se validují', async () => {
  const { env, db } = makeEnv();
  directAssign(db, '1', 'cardiology', true);
  const chief = await loginCookie(env, READER_ROLES, { id: '1', nick: null });

  const ok = await uploadCall(env, chief, { departmentId: 'cardiology', sectionId: 'sec-1', filename: 'foto.png', type: 'image/png', bytes: new Uint8Array([1, 2, 3]) });
  assert.equal(ok.status, 200);
  assert.equal(db.attachments.size, 1);

  const wrongType = await uploadCall(env, chief, { departmentId: 'cardiology', sectionId: 'sec-1', filename: 'script.exe', type: 'application/x-msdownload', bytes: new Uint8Array([1]) });
  assert.equal(wrongType.status, 400);

  // a Chief may upload up to 20 MB (mostly PDFs)
  const bigPdf = await uploadCall(env, chief, { departmentId: 'cardiology', sectionId: 'sec-1', filename: 'smernice.pdf', type: 'application/pdf', bytes: new Uint8Array(12 * 1024 * 1024) });
  assert.equal(bigPdf.status, 200, 'Chief: 12 MB PDF projde');
  const tooBig = await uploadCall(env, chief, { departmentId: 'cardiology', sectionId: 'sec-1', filename: 'big.png', type: 'image/png', bytes: new Uint8Array(20 * 1024 * 1024 + 1) });
  assert.equal(tooBig.status, 400);

  const wrongDept = await uploadCall(env, chief, { departmentId: 'surgery', sectionId: 'sec-2', filename: 'foto.png', type: 'image/png', bytes: new Uint8Array([1]) });
  assert.equal(wrongDept.status, 403);
});

test('kdokoliv s přístupem k oddělení smí stáhnout přílohu, cizí oddělení ne', async () => {
  const { env, db } = makeEnv();
  directAssign(db, '2', 'cardiology', true);
  const chief = await loginCookie(env, READER_ROLES, { id: '2', nick: null });
  const uploaded = await uploadCall(env, chief, { departmentId: 'cardiology', sectionId: 'sec-1', filename: 'foto.png', type: 'image/png', bytes: new Uint8Array([9, 9, 9]) });
  const { id } = await uploaded.json();

  directAssign(db, '3', 'cardiology', false);
  const member = await loginCookie(env, READER_ROLES, { id: '3', nick: null });
  const viewOk = await call(env, member, 'GET', `/api/department/sections/attachments?id=${id}`);
  assert.equal(viewOk.status, 200);
  assert.equal(viewOk.headers.get('Content-Type'), 'image/png');

  const outsider = await loginCookie(env, READER_ROLES, { id: '4', nick: null });
  const denied = await call(env, outsider, 'GET', `/api/department/sections/attachments?id=${id}`);
  assert.equal(denied.status, 403);
});

test('jen chief nebo admin smí přílohu smazat; smazání odstraní i R2 objekt', async () => {
  const { env, db, r2Objects } = makeEnv();
  directAssign(db, '5', 'cardiology', true);
  const chief = await loginCookie(env, READER_ROLES, { id: '5', nick: null });
  const uploaded = await uploadCall(env, chief, { departmentId: 'cardiology', sectionId: 'sec-1', filename: 'foto.png', type: 'image/png', bytes: new Uint8Array([1, 2]) });
  const { id } = await uploaded.json();
  assert.equal(r2Objects.size, 1);

  const reader = await loginCookie(env, READER_ROLES, { id: '6', nick: null });
  const deniedDelete = await call(env, reader, 'DELETE', '/api/department/sections/attachments', { id });
  assert.equal(deniedDelete.status, 403);

  const admin = await loginCookie(env, ADMIN_ROLES, { id: '7', nick: null });
  const okDelete = await call(env, admin, 'DELETE', '/api/department/sections/attachments', { id });
  assert.equal(okDelete.status, 200);
  assert.equal(db.attachments.size, 0);
  assert.equal(r2Objects.size, 0, 'smazání metadat smaže i soubor v R2');
});

test('smazání celého oddělení smaže i jeho sekce, metadata příloh a soubory v R2 — jiná oddělení nechá být', async () => {
  const { env, db, r2Objects } = makeEnv();
  directAssign(db, '8', 'cardiology', true);
  directAssign(db, '9', 'surgery', true);
  const cardioChief = await loginCookie(env, READER_ROLES, { id: '8', nick: null });
  const surgeryChief = await loginCookie(env, READER_ROLES, { id: '9', nick: null });
  await uploadCall(env, cardioChief, { departmentId: 'cardiology', sectionId: 'sec-1', filename: 'a.png', type: 'image/png', bytes: new Uint8Array([1]) });
  await uploadCall(env, cardioChief, { departmentId: 'cardiology', sectionId: 'sec-1', filename: 'b.pdf', type: 'application/pdf', bytes: new Uint8Array([2]) });
  await uploadCall(env, surgeryChief, { departmentId: 'surgery', sectionId: 'sec-2', filename: 'c.png', type: 'image/png', bytes: new Uint8Array([3]) });
  assert.equal(r2Objects.size, 3);

  const superAdmin = await loginCookie(env, ADMIN_ROLES, { id: '10', nick: null });
  const deleted = await call(env, superAdmin, 'DELETE', '/api/admin/roster/departments', { id: 'cardiology' });
  assert.equal(deleted.status, 200);
  assert.equal(r2Objects.size, 1, 'soubory kardiologie z R2 zmizely, chirurgie zůstala');
  assert.ok([...r2Objects.keys()][0].startsWith('dept/surgery/'));
  assert.deepEqual([...db.attachments.values()].map((a) => a.department_id), ['surgery']);
  assert.equal(db.sections.has('sec-1'), false);
  assert.equal(db.sections.has('sec-2'), true);
});

test('příloha s diakritikou v názvu se stáhne pod správným jménem', async () => {
  const { env, db } = makeEnv();
  directAssign(db, '11', 'cardiology', true);
  const chief = await loginCookie(env, READER_ROLES, { id: '11', nick: null });
  const uploaded = await uploadCall(env, chief, { departmentId: 'cardiology', sectionId: 'sec-1', filename: 'Protokol – úraz "hlavy".pdf', type: 'application/pdf', bytes: new Uint8Array([1]) });
  const { id } = await uploaded.json();

  const response = await call(env, chief, 'GET', `/api/department/sections/attachments?id=${id}`);
  const header = response.headers.get('Content-Disposition');
  assert.equal(header, `inline; filename="Protokol _ uraz _hlavy_.pdf"; filename*=UTF-8''Protokol%20%E2%80%93%20%C3%BAraz%20%22hlavy%22.pdf`);
});

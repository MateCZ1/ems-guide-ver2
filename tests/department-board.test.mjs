import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const SUPER_ADMIN_ROLE = '1539518101597462669';
const ALL_ACCESS_ROLE = '1539150568981794827';
const ADMIN_ROLES = ['555', ALL_ACCESS_ROLE, SUPER_ADMIN_ROLE];
const PLAIN_ADMIN_ROLES = ['555', ALL_ACCESS_ROLE];
const READER_ROLES = ['555'];

const SEED_DEPARTMENTS = [
  { id: 'cardiology', name: 'Cardiology', sort_order: 30 },
  { id: 'surgery', name: 'Surgery', sort_order: 20 },
];

function makeEnv() {
  const departments = new Map(SEED_DEPARTMENTS.map((d) => [d.id, { ...d }]));
  const members = new Map();
  const memberDepartments = new Map(); // key: `${discordId}|${departmentId}`
  const postings = new Map();
  const requests = new Map();
  const activity = [];

  const statement = (sql, args) => ({
    async all() {
      if (sql.startsWith('SELECT id, application_required FROM department_postings')) {
        return { results: [...postings.values()].filter((p) => p.department_id === args[0]) };
      }
      if (sql.includes('FROM department_postings')) {
        const rows = [...postings.values()]
          .map((p) => ({ ...p, department_name: departments.get(p.department_id)?.name }))
          .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
        return { results: rows };
      }
      if (sql.startsWith('SELECT id, name, sort_order FROM roster_departments')) {
        return { results: [...departments.values()].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)) };
      }
      if (sql.startsWith('SELECT department_id, is_chief FROM roster_member_departments')) {
        const rows = [...memberDepartments.values()].filter((r) => r.discord_id === args[0]);
        return { results: rows };
      }
      if (sql.includes("FROM department_accreditation_requests WHERE discord_id = ?1 AND status = 'pending'")) {
        const rows = [...requests.values()].filter((r) => r.discord_id === args[0] && r.status === 'pending');
        return { results: rows };
      }
      if (sql.includes('FROM department_accreditation_requests dar')) {
        const rows = [...requests.values()]
          .filter((r) => r.status === 'pending')
          .map((r) => ({ ...r, department_name: departments.get(r.department_id)?.name }))
          .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
        return { results: rows };
      }
      return { results: [] };
    },
    async first() {
      // These tests are about other features: every logged-in user already has a roster profile (see tests/profile-gate.test.mjs).
      if (sql.startsWith('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1')) return { x: 1 };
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
      if (sql.startsWith('SELECT discord_id, full_name FROM roster_members')) {
        const m = members.get(args[0]);
        return m && m.active ? { discord_id: m.discord_id, full_name: m.full_name } : null;
      }
      if (sql.startsWith('SELECT discord_id FROM roster_members')) {
        const m = members.get(args[0]);
        return m && m.active ? { discord_id: m.discord_id } : null;
      }
      if (sql.startsWith('SELECT department_id, title FROM department_postings')) {
        const p = postings.get(args[0]);
        return p ? { department_id: p.department_id, title: p.title } : null;
      }
      if (sql.includes("FROM department_accreditation_requests WHERE discord_id = ?1 AND department_id = ?2 AND status = 'pending'")) {
        const already = [...requests.values()].some((r) => r.discord_id === args[0] && r.department_id === args[1] && r.status === 'pending');
        return already ? { x: 1 } : null;
      }
      if (sql.startsWith('SELECT department_id, discord_id, applicant_name, status FROM department_accreditation_requests')) {
        const r = requests.get(args[0]);
        return r ? { department_id: r.department_id, discord_id: r.discord_id, applicant_name: r.applicant_name, status: r.status } : null;
      }
      return null;
    },
    async run() {
      if (sql.startsWith('INSERT INTO roster_members')) {
        members.set(args[0], { discord_id: args[0], tag: args[1], number: args[2], full_name: args[3], active: 1 });
      } else if (sql.startsWith('INSERT INTO roster_member_departments') || sql.includes('ON CONFLICT(discord_id, department_id)')) {
        const key = `${args[0]}|${args[1]}`;
        memberDepartments.set(key, { discord_id: args[0], department_id: args[1], is_chief: args[2] });
      } else if (sql.startsWith('INSERT INTO department_postings')) {
        postings.set(args[0], { id: args[0], department_id: args[1], title: args[2], content: args[3], created_by_name: args[5], created_at: args[6], application_required: args[7], application_prompt: args[8] });
      } else if (sql.startsWith('DELETE FROM department_postings')) {
        postings.delete(args[0]);
      } else if (sql.startsWith('INSERT INTO department_accreditation_requests')) {
        requests.set(args[0], {
          id: args[0], department_id: args[1], discord_id: args[2], applicant_name: args[3], message: args[4], status: 'pending', created_at: args[5], posting_id: args[6],
        });
      } else if (sql.startsWith('UPDATE department_accreditation_requests SET status')) {
        const r = requests.get(args[0]);
        if (r) { r.status = args[1]; r.decided_at = args[2]; r.decided_by_id = args[3]; r.decided_by_name = args[4]; }
      } else if (sql.startsWith('INSERT INTO activity_log')) {
        activity.push(args[3]);
      }
      return {};
    },
  });
  const db = {
    departments, members, memberDepartments, postings, requests, activity,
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

test('chief smí zveřejnit oznámení o náboru jen za oddělení, kde je chief', async () => {
  const { env, db } = makeEnv();
  db.members.set('1', { discord_id: '1', tag: 'EMT', number: 1, full_name: 'Chief Cardio', active: 1 });
  directAssign(db, '1', 'cardiology', true);
  const chiefCookie = await loginCookie(env, READER_ROLES, { id: '1', nick: null });

  const ok = await call(env, chiefCookie, 'POST', '/api/department-board/postings', { departmentId: 'cardiology', title: 'Hledáme posily', content: 'Přidej se k nám.' });
  assert.equal(ok.status, 200);
  assert.equal(db.postings.size, 1);

  const denied = await call(env, chiefCookie, 'POST', '/api/department-board/postings', { departmentId: 'surgery', title: 'Cizí nábor', content: 'x' });
  assert.equal(denied.status, 403);
  assert.equal(db.postings.size, 1);
});

test('nástěnka ukazuje čtenáři žádost o akreditaci, stav se mění po odeslání a chief ji schválí', async () => {
  const { env, db } = makeEnv();
  db.members.set('2', { discord_id: '2', tag: 'EMT', number: 1, full_name: 'Chief Cardio', active: 1 });
  directAssign(db, '2', 'cardiology', true);
  const chiefCookie = await loginCookie(env, READER_ROLES, { id: '2', nick: null });
  await call(env, chiefCookie, 'POST', '/api/department-board/postings', { departmentId: 'cardiology', title: 'Hledáme posily', content: 'Přidej se k nám.' });

  db.members.set('3', { discord_id: '3', tag: 'EMT', number: 2, full_name: 'Zájemce Nový', active: 1 });
  const applicantCookie = await loginCookie(env, READER_ROLES, { id: '3', nick: null });

  const board = await (await call(env, applicantCookie, 'GET', '/api/department-board')).json();
  assert.equal(board.postings.length, 1);
  assert.equal(board.postings[0].myStatus, 'none');

  const requested = await call(env, applicantCookie, 'POST', '/api/department-board/requests', { departmentId: 'cardiology' });
  assert.equal(requested.status, 200);

  const boardAfter = await (await call(env, applicantCookie, 'GET', '/api/department-board')).json();
  assert.equal(boardAfter.postings[0].myStatus, 'pending');

  // Duplicitní žádost, dokud čeká na vyřízení, se odmítne.
  const dup = await call(env, applicantCookie, 'POST', '/api/department-board/requests', { departmentId: 'cardiology' });
  assert.equal(dup.status, 400);

  const chiefBoard = await (await call(env, chiefCookie, 'GET', '/api/department-board')).json();
  assert.equal(chiefBoard.pendingRequests.length, 1);
  const requestId = chiefBoard.pendingRequests[0].id;

  const decided = await call(env, chiefCookie, 'POST', '/api/department-board/requests/decide', { id: requestId, approve: true });
  assert.equal(decided.status, 200);
  assert.equal(db.memberDepartments.get('3|cardiology')?.is_chief, 0, 'schválení nikdy nedělá chiefa, jen člena');

  const boardFinal = await (await call(env, applicantCookie, 'GET', '/api/department-board')).json();
  assert.equal(boardFinal.postings[0].myStatus, 'member');
});

test('chief nesmí vyřídit žádost cizího oddělení; zamítnutí nikoho nepřidá', async () => {
  const { env, db } = makeEnv();
  db.members.set('4', { discord_id: '4', tag: 'EMT', number: 1, full_name: 'Chief Surgery', active: 1 });
  directAssign(db, '4', 'surgery', true);
  const surgeryChief = await loginCookie(env, READER_ROLES, { id: '4', nick: null });

  db.members.set('5', { discord_id: '5', tag: 'EMT', number: 2, full_name: 'Zájemce Cardio', active: 1 });
  const applicantCookie = await loginCookie(env, READER_ROLES, { id: '5', nick: null });
  await call(env, applicantCookie, 'POST', '/api/department-board/requests', { departmentId: 'cardiology' });
  const requestId = [...db.requests.values()][0].id;

  const denied = await call(env, surgeryChief, 'POST', '/api/department-board/requests/decide', { id: requestId, approve: true });
  assert.equal(denied.status, 403);

  db.members.set('6', { discord_id: '6', tag: 'EMT', number: 3, full_name: 'Chief Cardio', active: 1 });
  directAssign(db, '6', 'cardiology', true);
  const cardioChief = await loginCookie(env, READER_ROLES, { id: '6', nick: null });
  const rejected = await call(env, cardioChief, 'POST', '/api/department-board/requests/decide', { id: requestId, approve: false });
  assert.equal(rejected.status, 200);
  assert.equal(db.memberDepartments.has('5|cardiology'), false, 'zamítnutí nikoho nepřidá do oddělení');
  assert.equal(db.requests.get(requestId).status, 'rejected');
});

test('žádost o akreditaci vyžaduje volačku a nejde poslat na oddělení, kde už je člověk členem', async () => {
  const { env, db } = makeEnv();
  const noRoster = await loginCookie(env, READER_ROLES, { id: '7', nick: null });
  const denied = await call(env, noRoster, 'POST', '/api/department-board/requests', { departmentId: 'cardiology' });
  assert.equal(denied.status, 400);

  db.members.set('8', { discord_id: '8', tag: 'EMT', number: 1, full_name: 'Už člen', active: 1 });
  directAssign(db, '8', 'cardiology', false);
  const alreadyMember = await loginCookie(env, READER_ROLES, { id: '8', nick: null });
  const already = await call(env, alreadyMember, 'POST', '/api/department-board/requests', { departmentId: 'cardiology' });
  assert.equal(already.status, 400);
});

test('admin vidí a spravuje všechna oddělení na nástěnce, i bez osobního přiřazení', async () => {
  const { env } = makeEnv();
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '9', nick: null });
  const board = await (await call(env, admin, 'GET', '/api/department-board')).json();
  assert.deepEqual(board.myManagedDepartments.map((d) => d.id).sort(), ['cardiology', 'surgery']);

  const posted = await call(env, admin, 'POST', '/api/department-board/postings', { departmentId: 'surgery', title: 'Admin nábor', content: 'x' });
  assert.equal(posted.status, 200);
});

test('vlastník (chief) smí smazat oznámení, cizí chief nesmí', async () => {
  const { env, db } = makeEnv();
  db.members.set('10', { discord_id: '10', tag: 'EMT', number: 1, full_name: 'Chief Cardio', active: 1 });
  directAssign(db, '10', 'cardiology', true);
  const cardioChief = await loginCookie(env, READER_ROLES, { id: '10', nick: null });
  const created = await call(env, cardioChief, 'POST', '/api/department-board/postings', { departmentId: 'cardiology', title: 'Nábor', content: 'x' });
  const { id } = await created.json();

  db.members.set('11', { discord_id: '11', tag: 'EMT', number: 2, full_name: 'Chief Surgery', active: 1 });
  directAssign(db, '11', 'surgery', true);
  const surgeryChief = await loginCookie(env, READER_ROLES, { id: '11', nick: null });
  const deniedDelete = await call(env, surgeryChief, 'DELETE', '/api/department-board/postings', { id });
  assert.equal(deniedDelete.status, 403);
  assert.equal(db.postings.has(id), true);

  const okDelete = await call(env, cardioChief, 'DELETE', '/api/department-board/postings', { id });
  assert.equal(okDelete.status, 200);
  assert.equal(db.postings.has(id), false);
});

test('plain čtenář bez chief role nesmí zveřejnit oznámení ani vyřídit žádost', async () => {
  const { env, db } = makeEnv();
  db.members.set('12', { discord_id: '12', tag: 'EMT', number: 1, full_name: 'Plain Reader', active: 1 });
  const readerCookie = await loginCookie(env, READER_ROLES, { id: '12', nick: null });
  const posted = await call(env, readerCookie, 'POST', '/api/department-board/postings', { departmentId: 'cardiology', title: 'x', content: 'y' });
  assert.equal(posted.status, 403);

  db.members.set('13', { discord_id: '13', tag: 'EMT', number: 2, full_name: 'Applicant', active: 1 });
  const applicantCookie = await loginCookie(env, READER_ROLES, { id: '13', nick: null });
  await call(env, applicantCookie, 'POST', '/api/department-board/requests', { departmentId: 'cardiology' });
  const requestId = [...db.requests.values()][0].id;
  const decided = await call(env, readerCookie, 'POST', '/api/department-board/requests/decide', { id: requestId, approve: true });
  assert.equal(decided.status, 403);
});

test('nábor s písemnou přihláškou: bez textu žádost neprojde, s textem ano a chief ho vidí', async () => {
  const { env, db } = makeEnv();
  db.members.set('2', { discord_id: '2', tag: 'EMT', number: 1, full_name: 'Chief Cardio', active: 1 });
  directAssign(db, '2', 'cardiology', true);
  const chiefCookie = await loginCookie(env, READER_ROLES, { id: '2', nick: null });
  await call(env, chiefCookie, 'POST', '/api/department-board/postings', { departmentId: 'cardiology', title: 'Hledáme posily', content: 'Přidej se.', applicationRequired: true, applicationPrompt: 'Proč k nám?' });
  db.members.set('3', { discord_id: '3', tag: 'EMT', number: 2, full_name: 'Zájemce Nový', active: 1 });
  const applicantCookie = await loginCookie(env, READER_ROLES, { id: '3', nick: null });

  const board = await (await call(env, applicantCookie, 'GET', '/api/department-board')).json();
  assert.equal(board.postings[0].applicationRequired, true);
  assert.equal(board.postings[0].applicationPrompt, 'Proč k nám?');
  const postingId = board.postings[0].id;

  const empty = await call(env, applicantCookie, 'POST', '/api/department-board/requests', { departmentId: 'cardiology', postingId });
  assert.equal(empty.status, 400);
  const noPosting = await call(env, applicantCookie, 'POST', '/api/department-board/requests', { departmentId: 'cardiology', message: 'krátké' });
  assert.equal(noPosting.status, 400);

  const letter = 'Dobrý den, rád bych se přidal ke kardiologii, mám za sebou 40 výjezdů.';
  const ok = await call(env, applicantCookie, 'POST', '/api/department-board/requests', { departmentId: 'cardiology', postingId, message: letter });
  assert.equal(ok.status, 200);
  const chiefBoard = await (await call(env, chiefCookie, 'GET', '/api/department-board')).json();
  assert.equal(chiefBoard.pendingRequests[0].message, letter);
});

test('nábor bez přihlášky dál projde i bez textu', async () => {
  const { env, db } = makeEnv();
  db.members.set('2', { discord_id: '2', tag: 'EMT', number: 1, full_name: 'Chief Cardio', active: 1 });
  directAssign(db, '2', 'cardiology', true);
  const chiefCookie = await loginCookie(env, READER_ROLES, { id: '2', nick: null });
  await call(env, chiefCookie, 'POST', '/api/department-board/postings', { departmentId: 'cardiology', title: 'Hledáme', content: 'x', applicationRequired: false });
  db.members.set('3', { discord_id: '3', tag: 'EMT', number: 2, full_name: 'Zájemce Nový', active: 1 });
  const applicantCookie = await loginCookie(env, READER_ROLES, { id: '3', nick: null });
  const board = await (await call(env, applicantCookie, 'GET', '/api/department-board')).json();
  assert.equal(board.postings[0].applicationRequired, false);
  const ok = await call(env, applicantCookie, 'POST', '/api/department-board/requests', { departmentId: 'cardiology', postingId: board.postings[0].id });
  assert.equal(ok.status, 200);
});

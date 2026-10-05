import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const FIELD_ROLE = '1539150570407989358';
const HOSPITAL_ROLE = '1539189213461876766';

function makeEnv({ activeTestFor = null, throwOn = null } = {}) {
  const queries = [];
  const statement = (sql, args) => ({
    async all() {
      if (throwOn && sql.includes(throwOn)) throw new Error('D1 is down');
      return { results: [] };
    },
    async first() {
      // These tests are about other features: every logged-in user already has a roster profile (see tests/profile-gate.test.mjs).
      if (sql.startsWith('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1')) return { x: 1 };
      if (sql.startsWith('SELECT id FROM tests WHERE discord_id')) return args[0] === activeTestFor ? { id: 'test-1' } : null;
      if (sql.startsWith('SELECT topic_id, correct_answer FROM practice_choices')) return { topic_id: 'hospital/triage', correct_answer: 'Správně' };
      return null;
    },
    async run() { return { meta: { changes: 1 } }; },
  });
  const db = {
    queries,
    prepare(sql) {
      queries.push(sql);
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
      ASSETS: { fetch: async () => new Response('body { color: red; }', { headers: { 'Content-Type': 'text/css' } }) },
    },
  };
}

async function loginCookie(env, roles, { id = '42' } = {}) {
  const start = await worker.fetch(new Request('https://ems.test/auth/login?next=%2F'), env);
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'token' });
    if (url.endsWith('/users/@me')) return Response.json({ id, username: `tester${id}`, global_name: 'Tester' });
    if (url.includes('/guilds/999/member')) return Response.json({ roles, nick: null });
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const callback = await worker.fetch(new Request(`https://ems.test/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } }), env);
    return callback.headers.getSetCookie().find((v) => v.startsWith('ems_session=')).split(';')[0];
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function call(env, cookie, method, path, body, extraHeaders = {}) {
  return worker.fetch(new Request(`https://ems.test${path}`, {
    method,
    headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}), ...extraHeaders },
    body: body ? JSON.stringify(body) : undefined,
  }), env);
}

test('neočekávaná chyba v API vrátí JSON, ne HTML stránku o nepovedeném přihlášení', async () => {
  const { env } = makeEnv({ throwOn: 'FROM changelog_entries' });
  const cookie = await loginCookie(env, ['555', FIELD_ROLE]);
  const response = await call(env, cookie, 'GET', '/api/changelog');
  assert.equal(response.status, 500);
  assert.match(response.headers.get('Content-Type'), /application\/json/);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.ok(body.error);
});

test('statické soubory se obejdou bez dotazu do databáze na aktivní test', async () => {
  const { env, db } = makeEnv();
  const cookie = await loginCookie(env, ['555', FIELD_ROLE]);
  db.queries.length = 0;
  const response = await call(env, cookie, 'GET', '/styles.css');
  assert.equal(response.status, 200);
  // the only lookup allowed is the "log everyone out" cutoff, cached for 30 s
  assert.deepEqual(db.queries.filter((sql) => !sql.includes('sessions_valid_after')), []);
  db.queries.length = 0;
  await call(env, cookie, 'GET', '/styles.css');
  assert.deepEqual(db.queries, [], 'druhý požadavek už jde z mezipaměti');

  await call(env, cookie, 'GET', '/api/session');
  assert.ok(db.queries.some((sql) => sql.startsWith('SELECT id FROM tests WHERE discord_id')), '/api/session aktivní test pořád kontroluje');
});

test('odpověď v procvičování: cizí oblast i probíhající test se odmítnou', async () => {
  const { env } = makeEnv({ activeTestFor: '3' });
  const fieldOnly = await loginCookie(env, ['555', FIELD_ROLE], { id: '1' });
  const denied = await call(env, fieldOnly, 'POST', '/api/practice/answer', { id: 'q1', selected: 'Správně' });
  assert.equal(denied.status, 403, 'otázka je z nemocniční oblasti, terénní člen k ní nemá přístup');

  const hospital = await loginCookie(env, ['555', HOSPITAL_ROLE], { id: '2' });
  const allowed = await call(env, hospital, 'POST', '/api/practice/answer', { id: 'q1', selected: 'Správně' });
  assert.equal(allowed.status, 200);
  assert.equal((await allowed.json()).correct, true);

  const inTest = await loginCookie(env, ['555', HOSPITAL_ROLE], { id: '3' });
  const blocked = await call(env, inTest, 'POST', '/api/practice/answer', { id: 'q1', selected: 'Správně' });
  assert.equal(blocked.status, 403, 'během testu se správné odpovědi nevydávají');
});

test('odhlásit jde jen přes POST z tohoto webu, ne odkazem ani z cizí stránky', async () => {
  const { env } = makeEnv();
  const cookie = await loginCookie(env, ['555', FIELD_ROLE]);

  const viaLink = await call(env, cookie, 'GET', '/auth/logout');
  assert.equal(viaLink.status, 405);

  const crossSite = await call(env, cookie, 'POST', '/auth/logout', null, { Origin: 'https://evil.example' });
  assert.equal(crossSite.status, 403);
  assert.equal(crossSite.headers.getSetCookie().length, 0);

  const sameSite = await call(env, cookie, 'POST', '/auth/logout', null, { Origin: 'https://ems.test' });
  assert.equal(sameSite.status, 303);
  assert.match(sameSite.headers.getSetCookie().find((v) => v.startsWith('ems_session=')), /Max-Age=0/);
  // a cross-site form that the browser labels with Origin: null
  const crossNull = await call(env, cookie, 'POST', '/auth/logout', null, { Origin: 'null', 'Sec-Fetch-Site': 'cross-site' });
  assert.equal(crossNull.status, 403);

  // our own <form> on the "no section" page: Referrer-Policy no-referrer makes it Origin: null
  const ownForm = await call(env, cookie, 'POST', '/auth/logout', null, { Origin: 'null', 'Sec-Fetch-Site': 'same-origin' });
  assert.equal(ownForm.status, 303);
  assert.match(ownForm.headers.getSetCookie().find((v) => v.startsWith('ems_session=')), /Max-Age=0/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const SUPER_ADMIN_ROLE = '1539518101597462669';
const ALL_ACCESS_ROLE = '1539150568981794827';
const ADMIN_ROLES = ['555', ALL_ACCESS_ROLE, SUPER_ADMIN_ROLE];
const PLAIN_ADMIN_ROLES = ['555', ALL_ACCESS_ROLE];
const READER_ROLES = ['555'];

function makeEnv() {
  const entries = new Map();
  const activity = [];

  const statement = (sql, args) => ({
    async all() {
      if (sql.includes('FROM changelog_entries')) {
        const rows = [...entries.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
        return { results: rows };
      }
      return { results: [] };
    },
    async first() {
      // These tests are about other features: every logged-in user already has a roster profile (see tests/profile-gate.test.mjs).
      if (sql.startsWith('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1')) return { x: 1 };
      if (sql.startsWith('SELECT title FROM changelog_entries')) {
        const e = entries.get(args[0]);
        return e ? { title: e.title } : null;
      }
      return null;
    },
    async run() {
      if (sql.startsWith('INSERT INTO changelog_entries')) {
        entries.set(args[0], { id: args[0], title: args[1], body: args[2], created_by_name: args[4], created_at: args[5] });
      } else if (sql.startsWith('DELETE FROM changelog_entries')) {
        entries.delete(args[0]);
      } else if (sql.startsWith('INSERT INTO activity_log')) {
        activity.push(args[3]);
      }
      return {};
    },
  });
  const db = {
    entries, activity,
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

test('čtenář nesmí zveřejnit novinku, ale vidí je a nemá tlačítko na správu', async () => {
  const { env } = makeEnv();
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '1', nick: null });
  const created = await call(env, admin, 'POST', '/api/changelog', { title: 'Nová sekce', body: 'Popis novinky.' });
  assert.equal(created.status, 200);

  const reader = await loginCookie(env, READER_ROLES, { id: '2', nick: null });
  const denied = await call(env, reader, 'POST', '/api/changelog', { title: 'x', body: 'y' });
  assert.equal(denied.status, 403);

  const view = await (await call(env, reader, 'GET', '/api/changelog')).json();
  assert.equal(view.ok, true);
  assert.equal(view.canManage, false);
  assert.equal(view.entries.length, 1);
  assert.equal(view.entries[0].title, 'Nová sekce');

  const adminView = await (await call(env, admin, 'GET', '/api/changelog')).json();
  assert.equal(adminView.canManage, true);
});

test('admin smí smazat záznam, čtenář ne; prázdný nadpis/text se odmítne', async () => {
  const { env, db } = makeEnv();
  const admin = await loginCookie(env, ADMIN_ROLES, { id: '3', nick: null });
  const created = await call(env, admin, 'POST', '/api/changelog', { title: 'Test', body: 'Obsah' });
  const { id } = await created.json();
  assert.equal(db.entries.size, 1);

  const reader = await loginCookie(env, READER_ROLES, { id: '4', nick: null });
  const deniedDelete = await call(env, reader, 'DELETE', '/api/changelog', { id });
  assert.equal(deniedDelete.status, 403);
  assert.equal(db.entries.size, 1);

  const badCreate = await call(env, admin, 'POST', '/api/changelog', { title: '', body: '' });
  assert.equal(badCreate.status, 400);

  const okDelete = await call(env, admin, 'DELETE', '/api/changelog', { id });
  assert.equal(okDelete.status, 200);
  assert.equal(db.entries.size, 0);
});

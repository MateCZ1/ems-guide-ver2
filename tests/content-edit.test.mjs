import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const SUPER_ADMIN_ROLE = '1539518101597462669';
const ALL_ACCESS_ROLE = '1539150568981794827';

const SAMPLE = {
  version: 1,
  realms: [],
  categories: [{
    key: 'acute', realm: 'field', title: 'Akutní',
    topics: [{
      id: 'acute/sok', title: 'Šok', simple: 'Původní popis', remember: [], rp: '', level: 'x', order: 1,
      messages: [
        { kind: 'intro', content: '# Šok\n\nPůvodní text' },
        { kind: 'image', image: { file: 'a.png', alt: 'a', caption: 'c' } },
        { kind: 'text', content: 'Druhý blok' },
      ],
    }],
  }],
  stats: {},
};

function makeEnv() {
  const overrides = new Map();
  const history = [];
  const activity = [];
  const db = {
    overrides, history, activity,
    prepare(sql) {
      const statement = (args) => ({
          async all() {
            if (sql.includes('FROM content_overrides')) return { results: [...overrides.values()] };
            if (sql.includes('FROM content_history')) {
              return { results: history.filter((row) => row.topic_id === args[0] && row.target === args[1]).reverse().map((row, i) => ({ id: i, ...row })) };
            }
            return { results: [] };
          },
          // These tests are about content editing: the user already has a roster profile (see tests/profile-gate.test.mjs).
          async first() { return sql.startsWith('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1') ? { x: 1 } : null; },
          async run() {
            if (sql.startsWith('INSERT INTO content_overrides')) {
              overrides.set(`${args[0]}|${args[1]}`, { topic_id: args[0], target: args[1], value: args[2] });
            } else if (sql.startsWith('DELETE FROM content_overrides')) {
              overrides.delete(`${args[0]}|${args[1]}`);
            } else if (sql.startsWith('INSERT INTO content_history')) {
              history.push({ topic_id: args[0], target: args[1], action: args[2], value: args[3], updated_by_name: args[5], updated_at: args[6] });
            } else if (sql.startsWith('INSERT INTO activity_log')) {
              activity.push(args[3]);
            }
            return {};
          },
      });
      return { ...statement([]), bind: (...args) => statement(args) };
    },
  };
  return {
    db,
    env: {
      DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'secret', DISCORD_GUILD_ID: '999',
      DISCORD_REQUIRED_ROLE_ID: '555', SESSION_SECRET: 'long-test-secret-at-least-thirty-two-characters',
      SESSION_TTL_HOURS: '8', SITE_URL: 'https://ems.test',
      DB: db,
      ASSETS: { fetch: async () => new Response(`window.EMS_DATA = ${JSON.stringify(SAMPLE)};`) },
    },
  };
}

async function loginCookie(env, roles) {
  const start = await worker.fetch(new Request('https://ems.test/auth/login?next=%2F'), env);
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'token' });
    if (url.endsWith('/users/@me')) return Response.json({ id: '42', username: 'tester', global_name: 'EMS Tester' });
    if (url.includes('/guilds/999/member')) return Response.json({ roles });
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

async function readData(env, cookie) {
  const text = await (await call(env, cookie, 'GET', '/data.js')).text();
  return JSON.parse(text.replace(/^window\.EMS_DATA\s*=\s*/, '').replace(/;\s*$/, ''));
}

const ADMIN_ROLES = ['555', ALL_ACCESS_ROLE, SUPER_ADMIN_ROLE];
const READER_ROLES = ['555', ALL_ACCESS_ROLE];

test('běžný uživatel ani správce bez super admin role nemůže upravovat obsah', async () => {
  const { env, db } = makeEnv();
  const reader = await loginCookie(env, READER_ROLES);
  const response = await call(env, reader, 'POST', '/api/admin/content', { topicId: 'acute/sok', target: 'msg:0', value: 'Hack' });
  assert.equal(response.status, 403);
  assert.equal(db.overrides.size, 0);
});

test('super admin uloží úpravu a ostatní ji uvidí bez příznaku „edited“', async () => {
  const { env, db } = makeEnv();
  const admin = await loginCookie(env, ADMIN_ROLES);
  const saved = await call(env, admin, 'POST', '/api/admin/content', { topicId: 'acute/sok', target: 'msg:2', value: 'Nový druhý blok' });
  assert.equal(saved.status, 200);
  assert.deepEqual(db.activity, ['content.save']);

  const adminView = (await readData(env, admin)).categories[0].topics[0];
  assert.equal(adminView.messages[2].content, 'Nový druhý blok');
  assert.equal(adminView.messages[2].edited, true);
  assert.equal(adminView.messages[0].edited, undefined);

  const reader = await loginCookie(env, READER_ROLES);
  const readerView = (await readData(env, reader)).categories[0].topics[0];
  assert.equal(readerView.messages[2].content, 'Nový druhý blok');
  assert.equal(readerView.messages[2].edited, undefined);
});

test('úprava krátkého popisu se propíše do tématu', async () => {
  const { env } = makeEnv();
  const admin = await loginCookie(env, ADMIN_ROLES);
  const saved = await call(env, admin, 'POST', '/api/admin/content', { topicId: 'acute/sok', target: 'field:simple', value: 'Nový popis' });
  assert.equal(saved.status, 200);
  const topic = (await readData(env, admin)).categories[0].topics[0];
  assert.equal(topic.simple, 'Nový popis');
  assert.equal(topic.simpleEdited, true);
});

test('uložení textu shodného s originálem úpravu zruší', async () => {
  const { env, db } = makeEnv();
  const admin = await loginCookie(env, ADMIN_ROLES);
  await call(env, admin, 'POST', '/api/admin/content', { topicId: 'acute/sok', target: 'msg:2', value: 'Změna' });
  assert.equal(db.overrides.size, 1);
  const same = await call(env, admin, 'POST', '/api/admin/content', { topicId: 'acute/sok', target: 'msg:2', value: 'Druhý blok' });
  const result = await same.json();
  assert.equal(result.reverted, true);
  assert.equal(db.overrides.size, 0);
});

test('neplatné požadavky jsou odmítnuty', async () => {
  const { env } = makeEnv();
  const admin = await loginCookie(env, ADMIN_ROLES);
  const send = (body) => call(env, admin, 'POST', '/api/admin/content', body);
  assert.equal((await send({ topicId: 'acute/sok', target: 'msg:1', value: 'x' })).status, 404, 'obrázek nelze upravit');
  assert.equal((await send({ topicId: 'acute/sok', target: 'msg:99', value: 'x' })).status, 404, 'neexistující blok');
  assert.equal((await send({ topicId: 'nope', target: 'msg:0', value: 'x' })).status, 404, 'neexistující téma');
  assert.equal((await send({ topicId: 'acute/sok', target: 'title', value: 'x' })).status, 400, 'nepovolený cíl');
  assert.equal((await send({ topicId: 'acute/sok', target: 'msg:0', value: '   ' })).status, 400, 'prázdný text');
  assert.equal((await send({ topicId: 'acute/sok', target: 'msg:0', value: 'a'.repeat(40001) })).status, 400, 'příliš dlouhý text');
});

test('návrat na původní text a historie', async () => {
  const { env, db } = makeEnv();
  const admin = await loginCookie(env, ADMIN_ROLES);
  await call(env, admin, 'POST', '/api/admin/content', { topicId: 'acute/sok', target: 'msg:0', value: '# Šok\n\nUpravený' });

  const history = await (await call(env, admin, 'GET', '/api/admin/content/history?topicId=acute%2Fsok&target=msg%3A0')).json();
  assert.equal(history.ok, true);
  assert.equal(history.original, '# Šok\n\nPůvodní text');
  assert.equal(history.entries[0].action, 'save');
  assert.equal(history.entries[0].value, '# Šok\n\nUpravený');

  const reverted = await (await call(env, admin, 'DELETE', '/api/admin/content', { topicId: 'acute/sok', target: 'msg:0' })).json();
  assert.equal(reverted.original, '# Šok\n\nPůvodní text');
  assert.equal(db.overrides.size, 0);
  assert.deepEqual(db.activity, ['content.save', 'content.revert']);
  const view = (await readData(env, admin)).categories[0].topics[0];
  assert.equal(view.messages[0].content, '# Šok\n\nPůvodní text');
  assert.equal(view.messages[0].edited, undefined);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const READER_ROLES = ['555'];
const POSITIONS = [
  { id: 'emt', name: 'EMT', tag: 'EMT', sort_order: 110 },
  { id: 'paramedic', name: 'Paramedic', tag: 'PM', sort_order: 90 },
];

function makeEnv() {
  const members = new Map();
  const statement = (sql, args) => ({
    async all() {
      if (sql.includes('FROM roster_positions')) return { results: [...POSITIONS] };
      if (sql.startsWith('SELECT discord_id, number FROM roster_members WHERE tag = ?1 AND active = 1')) {
        return { results: [...members.values()].filter((m) => m.tag === args[0] && m.active) };
      }
      return { results: [] };
    },
    async first() {
      if (sql.startsWith('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1')) {
        return members.get(args[0])?.active ? { x: 1 } : null;
      }
      if (sql.startsWith('SELECT tag, number, active FROM roster_members WHERE discord_id')) {
        const m = members.get(args[0]);
        return m ? { tag: m.tag, number: m.number, active: m.active } : null;
      }
      return null;
    },
    async run() {
      if (sql.startsWith('INSERT INTO roster_members') && sql.includes('discord_username')) {
        members.set(args[0], { discord_id: args[0], tag: args[1], number: args[2], full_name: args[3], active: 1 });
      } else if (sql.startsWith('UPDATE roster_members SET full_name')) {
        Object.assign(members.get(args[0]), { full_name: args[1], active: 1 });
      }
      return { meta: { changes: 1 } };
    },
  });
  const db = { members, prepare(sql) { return { ...statement(sql, []), bind: (...args) => statement(sql, args) }; } };
  return {
    db,
    env: {
      DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'secret', DISCORD_GUILD_ID: '999',
      DISCORD_REQUIRED_ROLE_ID: '555', SESSION_SECRET: 'long-test-secret-at-least-thirty-two-characters',
      SESSION_TTL_HOURS: '8', SITE_URL: 'https://ems.test', DISCORD_BOT_TOKEN: 'bot-token',
      DB: db,
      ASSETS: { fetch: async () => new Response('window.EMS_DATA = {"categories":[{"key":"basics","realm":"field","topics":[]}],"stats":{}};') },
    },
  };
}

async function loginCookie(env, { id = '7', nick = null } = {}) {
  const start = await worker.fetch(new Request('https://ems.test/auth/login?next=%2F'), env);
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'token' });
    if (url.endsWith('/users/@me')) return Response.json({ id, username: `nick${id}`, global_name: 'Pepa' });
    if (url.includes('/users/@me/guilds/999/member')) return Response.json({ roles: READER_ROLES, nick });
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const callback = await worker.fetch(new Request(`https://ems.test/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } }), env);
    return callback.headers.getSetCookie().find((v) => v.startsWith('ems_session=')).split(';')[0];
  } finally {
    globalThis.fetch = originalFetch;
  }
}

async function call(env, cookie, method, path, body, { patchStatus = 200, patches = [] } = {}) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url.includes('/guilds/999/members/') && init?.method === 'PATCH') {
      patches.push(JSON.parse(init.body));
      return patchStatus === 200 ? Response.json({}) : new Response('{"code":50013}', { status: patchStatus });
    }
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    return await worker.fetch(new Request(`https://ems.test${path}`, {
      method,
      headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    }), env);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test('kdo nemá volačku, dostane jen formulář — ostatní API i materiály jsou zamčené', async () => {
  const { env } = makeEnv();
  const cookie = await loginCookie(env, { nick: 'Pepa bez volačky' });
  const session = await (await call(env, cookie, 'GET', '/api/session')).json();
  assert.equal(session.needsProfile, true);

  const blocked = await call(env, cookie, 'GET', '/api/changelog');
  assert.equal(blocked.status, 403);
  assert.equal((await blocked.json()).needsProfile, true);

  const data = await (await call(env, cookie, 'GET', '/data.js')).text();
  assert.match(data, /"categories":\[\]/, 'materiály se bez volačky neposílají');

  const options = await (await call(env, cookie, 'GET', '/api/profile/options')).json();
  assert.deepEqual(options.ranks.map((r) => r.tag), ['EMT'], 'nový člen si může vybrat jen EMT');
  assert.equal(options.suggestedName, 'Pepa bez volačky');
});

test('kdo má platnou přezdívku [hodnost] jméno, projde rovnou', async () => {
  const { env } = makeEnv();
  const cookie = await loginCookie(env, { id: '8', nick: '[EMT] Jana Nová' });
  assert.equal((await (await call(env, cookie, 'GET', '/api/session')).json()).needsProfile, false);
  assert.equal((await call(env, cookie, 'GET', '/api/changelog')).status, 200);
});

test('vyplnění formuláře nastaví přezdívku [volačka] jméno přes bota, založí volačku a odemkne web', async () => {
  const { env, db } = makeEnv();
  const cookie = await loginCookie(env, { nick: null });
  const patches = [];
  const response = await call(env, cookie, 'POST', '/api/profile/setup', { fullName: '  Jan   Novák ', tag: 'EMT' }, { patches });
  assert.equal(response.status, 200);
  assert.deepEqual(patches, [{ nick: '[EMT] Jan Novák' }]);
  assert.deepEqual({ tag: db.members.get('7').tag, number: db.members.get('7').number, name: db.members.get('7').full_name }, { tag: 'EMT', number: 1, name: 'Jan Novák' });

  const renewed = response.headers.getSetCookie().find((v) => v.startsWith('ems_session=')).split(';')[0];
  const session = await (await call(env, renewed, 'GET', '/api/session')).json();
  assert.equal(session.needsProfile, false);
  assert.equal(session.user.displayName, 'Jan Novák', 'na webu jméno bez volačky');
  assert.equal((await call(env, renewed, 'GET', '/api/changelog')).status, 200);
});

test('formulář přijme jen známou volačku a rozumné jméno, které se vejde do přezdívky', async () => {
  const { env } = makeEnv();
  const cookie = await loginCookie(env, { nick: null });
  const bad = async (body) => (await call(env, cookie, 'POST', '/api/profile/setup', body)).status;
  assert.equal(await bad({ fullName: 'Jan Novák', tag: 'GENERÁL' }), 400, 'volačka, kterou systém nezná');
  assert.equal(await bad({ fullName: 'Jan Novák', tag: 'PM' }), 400, 'vyšší hodnost si nový člen sám nastavit nemůže');
  assert.equal(await bad({ fullName: 'J', tag: 'EMT' }), 400);
  assert.equal(await bad({ fullName: '<script>', tag: 'EMT' }), 400);
  assert.equal(await bad({ fullName: 'Maximilián Alexandr Novák-Dvořák', tag: 'EMT' }), 400, 'přes 32 znaků');
  assert.equal(await bad({ fullName: "Jean-Luc O'Neil", tag: 'emt' }), 200, 'pomlčka a apostrof jsou v pořádku, velikost písmen volačky se sjednotí');
});

test('když bot přezdívku změnit nemůže, volačka se neuloží a formulář zůstane', async () => {
  const { env, db } = makeEnv();
  const cookie = await loginCookie(env, { nick: null });
  const response = await call(env, cookie, 'POST', '/api/profile/setup', { fullName: 'Jan Novák', tag: 'EMT' }, { patchStatus: 403 });
  assert.equal(response.status, 502);
  assert.match((await response.json()).error, /\[EMT\] Jan Novák/);
  assert.equal(db.members.has('7'), false);
  assert.equal((await (await call(env, cookie, 'GET', '/api/session')).json()).needsProfile, true);
});

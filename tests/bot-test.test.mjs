import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const SUPER_ADMIN_ROLES = ['555', '1539518101597462669'];
const ADMIN_ROLES = ['555', '1539150568981794827'];

function makeEnv() {
  const statement = () => ({
    async all() { return { results: [] }; },
    async first() { return { x: 1 }; },
    async run() { return { meta: { changes: 1 } }; },
  });
  return {
    DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'secret', DISCORD_GUILD_ID: '999',
    DISCORD_REQUIRED_ROLE_ID: '555', SESSION_SECRET: 'long-test-secret-at-least-thirty-two-characters',
    SESSION_TTL_HOURS: '8', SITE_URL: 'https://ems.test', DISCORD_BOT_TOKEN: 'bot-token',
    DB: { prepare() { return { ...statement(), bind: () => statement() }; } },
    ASSETS: { fetch: async () => new Response('') },
  };
}

async function loginCookie(env, roles, id) {
  const start = await worker.fetch(new Request('https://ems.test/auth/login?next=%2F'), env);
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'token' });
    if (url.endsWith('/users/@me')) return Response.json({ id, username: `u${id}` });
    if (url.includes('/users/@me/guilds/999/member')) return Response.json({ roles, nick: '[Deputy] Owner' });
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const callback = await worker.fetch(new Request(`https://ems.test/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } }), env);
    return callback.headers.getSetCookie().find((v) => v.startsWith('ems_session=')).split(';')[0];
  } finally {
    globalThis.fetch = originalFetch;
  }
}

async function runBotTest(env, cookie, discordId, { patchStatus = 200 } = {}) {
  const patches = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url.includes('/guilds/999/members?')) return Response.json([{ user: { id: '5' } }, { user: { id: '6' } }]);
    if (url.includes('/guilds/999/members/') && init?.method === 'PATCH') {
      patches.push(JSON.parse(init.body).nick);
      return patchStatus === 200 ? Response.json({}) : new Response('{}', { status: patchStatus });
    }
    if (url.includes('/guilds/999/members/')) return Response.json({ nick: '[EMT] Jan Novák', roles: ['555'], user: { id: discordId, username: 'jan' } });
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const response = await worker.fetch(new Request('https://ems.test/api/admin/bot-test', {
      method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ discordId }),
    }), env);
    return { response, body: await response.json(), patches };
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test('test bota změní přezdívku na zkušební a hned vrátí původní', async () => {
  const env = makeEnv();
  const cookie = await loginCookie(env, SUPER_ADMIN_ROLES, '1');
  const { response, body, patches } = await runBotTest(env, cookie, '5');
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.deepEqual(patches, ['[EMT] Jan Novák (test)', '[EMT] Jan Novák']);
  assert.equal(body.steps[0].detail, '2 členů');
});

test('když bot přezdívku změnit nesmí, test to ukáže a nic nevrací', async () => {
  const env = makeEnv();
  const cookie = await loginCookie(env, SUPER_ADMIN_ROLES, '1');
  const { body, patches } = await runBotTest(env, cookie, '5', { patchStatus: 403 });
  assert.equal(body.ok, false);
  assert.deepEqual(patches, ['[EMT] Jan Novák (test)']);
  assert.match(body.steps.find((s) => s.label === 'Změna přezdívky').detail, /Spravovat přezdívky/);
});

test('test bota smí spustit jen super admin a ne sám na sobě', async () => {
  const env = makeEnv();
  const admin = await loginCookie(env, ADMIN_ROLES, '2');
  assert.equal((await runBotTest(env, admin, '5')).response.status, 403);
  const superAdmin = await loginCookie(env, SUPER_ADMIN_ROLES, '1');
  assert.equal((await runBotTest(env, superAdmin, '1')).response.status, 400);
});

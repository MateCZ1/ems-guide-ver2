import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const SUPER_ADMIN_ROLE = '1539518101597462669';
const ALL_ACCESS_ROLE = '1539150568981794827';
const ADMIN_ROLES = ['555', ALL_ACCESS_ROLE, SUPER_ADMIN_ROLE];
const READER_ROLES = ['555'];

function makeEnv({ botToken = 'bot-token', ttlHours = '8' } = {}) {
  return {
    DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'secret', DISCORD_GUILD_ID: '999',
    DISCORD_REQUIRED_ROLE_ID: '555', SESSION_SECRET: 'long-test-secret-at-least-thirty-two-characters',
    SESSION_TTL_HOURS: ttlHours, SITE_URL: 'https://ems.test',
    ...(botToken ? { DISCORD_BOT_TOKEN: botToken } : {}),
    ASSETS: { fetch: async () => new Response('window.EMS_DATA = {"categories":[],"stats":{}};') },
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
    if (url.includes('/users/@me/guilds/999/member')) return Response.json({ roles, nick: null });
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const callback = await worker.fetch(new Request(`https://ems.test/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } }), env);
    return callback.headers.getSetCookie().find((v) => v.startsWith('ems_session=')).split(';')[0];
  } finally {
    globalThis.fetch = originalFetch;
  }
}

// Stubs the bot's single-member lookup for the duration of one refresh call.
async function refresh(env, cookie, botResponse) {
  const originalFetch = globalThis.fetch;
  const seen = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    seen.push({ url, auth: init?.headers?.Authorization });
    if (url.includes('/guilds/999/members/')) return botResponse();
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const response = await worker.fetch(new Request('https://ems.test/api/session/refresh', { method: 'POST', headers: { Cookie: cookie } }), env);
    return { response, seen };
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function sessionCookieFrom(response) {
  return response.headers.getSetCookie().find((v) => v.startsWith('ems_session='));
}

async function sessionInfo(env, cookie) {
  return (await worker.fetch(new Request('https://ems.test/api/session', { headers: { Cookie: cookie } }), env)).json();
}

test('obnovení přihlášení načte role znovu z Discordu — odebraný admin přijde o admin práva', async () => {
  const env = makeEnv();
  const cookie = await loginCookie(env, ADMIN_ROLES, { id: '1' });
  assert.equal((await sessionInfo(env, cookie)).isAdmin, true);

  const { response, seen } = await refresh(env, cookie, () => Response.json({ roles: READER_ROLES, nick: '[EMT] Přejmenovaný', user: { id: '1' } }));
  assert.equal(response.status, 200);
  assert.equal(seen[0].auth, 'Bot bot-token');
  const renewed = sessionCookieFrom(response).split(';')[0];
  const info = await sessionInfo(env, renewed);
  assert.equal(info.isAdmin, false);
  assert.equal(info.isSuperAdmin, false);
  assert.equal(info.user.displayName, 'Přejmenovaný', 'na webu jméno bez volačky');
});

test('kdo na Discordu přišel o přístupovou roli, obnovení neprojde a cookie se smaže', async () => {
  const env = makeEnv();
  const cookie = await loginCookie(env, READER_ROLES, { id: '2' });
  const { response } = await refresh(env, cookie, () => Response.json({ roles: [], user: { id: '2' } }));
  assert.equal(response.status, 401);
  assert.equal((await response.json()).sessionExpired, true);
  assert.match(sessionCookieFrom(response), /Max-Age=0/);
});

test('kdo odešel z Discord serveru, obnovení neprojde', async () => {
  const env = makeEnv();
  const cookie = await loginCookie(env, READER_ROLES, { id: '3' });
  const { response } = await refresh(env, cookie, () => new Response('{"code":10007}', { status: 404 }));
  assert.equal(response.status, 401);
  assert.match(sessionCookieFrom(response), /Max-Age=0/);
});

test('když Discord neodpovídá, obnovení projde se starými rolemi, ale nejdéle 24 h od posledního ověření', async () => {
  const env = makeEnv({ ttlHours: '24' });
  const realNow = Date.now;
  const start = realNow();
  try {
    Date.now = () => start;
    const cookie = await loginCookie(env, ADMIN_ROLES, { id: '4' });

    Date.now = () => start + 20 * 3600 * 1000;
    const early = await refresh(env, cookie, () => new Response('oops', { status: 503 }));
    assert.equal(early.response.status, 200, '20 h po ověření je to ještě v pořádku');
    const renewed = sessionCookieFrom(early.response).split(';')[0];
    assert.equal((await sessionInfo(env, renewed)).isAdmin, true);

    Date.now = () => start + 25 * 3600 * 1000;
    const late = await refresh(env, renewed, () => new Response('oops', { status: 503 }));
    assert.equal(late.response.status, 401, 'role už nikdo 25 h neověřil, takže je nutné se přihlásit znovu');
  } finally {
    Date.now = realNow;
  }
});

test('bez bot tokenu se role ověřit nedají, obnovení se řídí jen 24h limitem', async () => {
  const env = makeEnv({ botToken: null });
  const cookie = await loginCookie(env, READER_ROLES, { id: '5' });
  const { response, seen } = await refresh(env, cookie, () => { throw new Error('nemělo se volat'); });
  assert.equal(response.status, 200);
  assert.equal(seen.length, 0);
});

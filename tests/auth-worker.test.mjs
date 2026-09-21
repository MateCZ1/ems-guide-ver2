import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const env = {
  DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'secret', DISCORD_GUILD_ID: '999',
  DISCORD_REQUIRED_ROLE_ID: '555', SESSION_SECRET: 'long-test-secret-at-least-thirty-two-characters',
  SESSION_TTL_HOURS: '8', SITE_URL: 'https://ems.test',
  ASSETS: { fetch: async () => new Response('protected-material') },
};

function getCookie(response, name) {
  const values = response.headers.getSetCookie();
  return values.find((value) => value.startsWith(`${name}=`))?.split(';')[0];
}

async function login(roles = ['555']) {
  const start = await worker.fetch(new Request('https://ems.test/auth/login?next=%2F%23home'), env);
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const stateCookie = getCookie(start, 'ems_oauth_state');
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'token' });
    if (url.endsWith('/users/@me')) return Response.json({ id: '42', username: 'tester', global_name: 'EMS Tester' });
    if (url.includes('/guilds/999/member')) return Response.json({ roles });
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    return await worker.fetch(new Request(`https://ems.test/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } }), env);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test('data.js je bez přihlášení blokovaný', async () => {
  const response = await worker.fetch(new Request('https://ems.test/data.js', { headers: { Accept: 'text/html,*/*' } }), env);
  assert.equal(response.status, 401);
  assert.doesNotMatch(await response.text(), /protected-material/);
});

test('správný člen s rolí získá přístup', async () => {
  const callback = await login();
  assert.equal(callback.status, 302);
  const session = getCookie(callback, 'ems_session');
  const response = await worker.fetch(new Request('https://ems.test/data.js', { headers: { Cookie: session } }), env);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'protected-material');
});

test('člen bez role je odmítnut', async () => {
  const response = await login(['111']);
  assert.equal(response.status, 403);
  assert.match(await response.text(), /Chybí požadovaná role/);
});

test('API bez přihlášení vrací JSON 401 místo přihlašovací stránky', async () => {
  const response = await worker.fetch(new Request('https://ems.test/api/admin/overview', { headers: { Accept: '*/*' } }), env);
  assert.equal(response.status, 401);
  const body = await response.json();
  assert.equal(body.sessionExpired, true);
});

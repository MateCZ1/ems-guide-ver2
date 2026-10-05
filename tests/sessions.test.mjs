// Delší přihlášení a „odhlásit všechny“ — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, SUPER, makeEnv, login, discordFetch } from './support/real-worker.mjs';

// a request made `hours` from now; returns status + any renewed cookie
async function at(ctx, cookie, path, hours = 0, method = 'GET') {
  const realNow = Date.now;
  const original = globalThis.fetch;
  Date.now = () => realNow() + hours * 3600e3;
  globalThis.fetch = discordFetch(ctx.sent);
  try {
    const response = await worker.fetch(new Request(`https://ems.test${path}`, { method, headers: { Cookie: cookie } }), ctx.env);
    const setCookie = response.headers.getSetCookie().find((value) => value.startsWith('ems_session='));
    return { status: response.status, cookie: setCookie ? setCookie.split(';')[0] : null, maxAge: setCookie ? Number(setCookie.match(/Max-Age=(\d+)/)?.[1]) : null };
  } finally {
    Date.now = realNow;
    globalThis.fetch = original;
  }
}

test('přihlášení vydrží i po vypršení tokenu (7 dní, s kontrolou role na Discordu); pak už ne', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  assert.equal((await at(ctx, diego, '/api/session')).status, 200);
  const later = await at(ctx, diego, '/api/session', 30); // token (8 h) long expired
  assert.equal(later.status, 200, 'po 30 h pořád přihlášen');
  assert.ok(later.cookie, 'dostal obnovený token');
  assert.equal(later.maxAge, 7 * 24 * 3600, 'cookie drží 7 dní');
  assert.equal((await at(ctx, later.cookie, '/api/session', 31)).status, 200);
  assert.equal((await at(ctx, diego, '/api/session', 8 * 24)).status, 401, 'po 8 dnech bez návštěvy je potřeba se přihlásit');
});

test('super admin odhlásí všechny; sám zůstane přihlášený, ostatní ne', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const boss = await login(ctx, '101', SUPER);
  assert.equal((await at(ctx, diego, '/api/admin/sessions/logout-all', 0, 'POST')).status, 403);
  const done = await at(ctx, boss, '/api/admin/sessions/logout-all', 0.001, 'POST');
  assert.equal(done.status, 200);
  assert.equal((await at(ctx, diego, '/api/session', 0.002)).status, 401, 'ostatní musí znovu přihlásit');
  assert.equal((await at(ctx, done.cookie, '/api/session', 0.002)).status, 200, 'kdo to spustil, zůstal přihlášený');
  assert.ok(ctx.db.prepare("SELECT 1 FROM activity_log WHERE action = 'sessions.logout_all'").get());
});

// Certifikáty o absolvování kurzu — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call, pragueToday, discordFetch } from './support/real-worker.mjs';

const publicGet = async (ctx, path, init = {}) => worker.fetch(new Request(`https://ems.test${path}`, init), ctx.env, { waitUntil() {} });

async function visitorCookie(ctx, id) {
  const start = await publicGet(ctx, '/prihlaseni?next=%2Fsmlouvy');
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent, async (url) => (url.endsWith('/api/oauth2/token') ? Response.json({ access_token: 't' }) : url.endsWith('/users/@me') ? Response.json({ id, username: `u${id}` }) : null));
  try {
    const callback = await publicGet(ctx, `/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } });
    return callback.headers.getSetCookie().find((v) => v.startsWith('ems_visitor=')).split(';')[0];
  } finally {
    globalThis.fetch = original;
  }
}

test('kurzy zakládá vedení; certifikát vystaví admin i Chief oddělení kurzu, s platností a podpisem vystavitele', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const chief = await login(ctx, '3', READER);   // Chief of kardiotest
  const member = await login(ctx, '2', READER);
  assert.equal((await call(ctx, chief, 'POST', '/api/certificate-courses', { name: 'Kurz první pomoci' })).status, 403, 'kurzy jen vedení');
  const course = (await call(ctx, admin, 'POST', '/api/certificate-courses', { name: 'Kurz první pomoci pro veřejnost', description: 'KPR, zástava krvácení', validityMonths: 12, departmentId: 'kardiotest' })).body;
  const adminOnly = (await call(ctx, admin, 'POST', '/api/certificate-courses', { name: 'Kurz pro velitele', validityMonths: 0 })).body;

  const made = await call(ctx, chief, 'POST', '/api/certificates', { courseId: course.id, holderName: 'John Smith', holderOnlineId: '555666777888999', completedOn: '2026-10-10' });
  assert.equal(made.status, 200, JSON.stringify(made.body));
  assert.match(made.body.number, /^SAMS-CRT-\d{4}-001$/);
  assert.ok(ctx.sent.some((m) => JSON.stringify(m).includes(made.body.publicUrl)), 'absolvent dostal odkaz zprávou');
  assert.equal((await call(ctx, chief, 'POST', '/api/certificates', { courseId: adminOnly.id, holderName: 'Jane Doe', completedOn: '2026-10-10' })).status, 403, 'kurz bez oddělení jen vedení');
  assert.equal((await call(ctx, member, 'POST', '/api/certificates', { courseId: course.id, holderName: 'Jane Doe', completedOn: '2026-10-10' })).status, 403, 'člen ne');
  assert.equal((await call(ctx, admin, 'POST', '/api/certificates', { courseId: course.id, holderName: 'Jane Doe', completedOn: '2099-01-01' })).status, 400, 'ne v budoucnu');

  const list = (await call(ctx, chief, 'GET', '/api/certificates?departmentId=kardiotest')).body;
  assert.equal(list.certificates.length, 1);
  assert.equal(list.certificates[0].validTo, '2027-10-10', 'platnost 12 měsíců od absolvování');
  assert.equal(list.canManageCourses, false);
  assert.equal((await call(ctx, chief, 'GET', '/api/certificates?departmentId=chirurgtest')).status, 403);
  assert.equal((await call(ctx, chief, 'GET', '/api/certificates')).status, 403, 'celý přehled jen vedení');

  const detail = (await call(ctx, chief, 'GET', `/api/certificates/detail?id=${made.body.id}`)).body;
  const text = detail.html.replace(/<[^>]+>/g, ' ');
  assert.match(text, /John Smith/);
  assert.match(text, /Kurz první pomoci pro veřejnost/);
  assert.match(text, /Carla Chief/, 'podpis toho, kdo vystavil');
  assert.match(text, /10\. 10\. 2027/);
  assert.equal((await call(ctx, admin, 'POST', '/api/certificate-courses', { name: 'Dlouhý kurz', validityMonths: 24 })).status, 400, 'nejvýš 12 měsíců');
});

test('veřejný odkaz bez přihlášení, zrušení a Můj účet', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const course = (await call(ctx, admin, 'POST', '/api/certificate-courses', { name: 'Kurz první pomoci', validityMonths: 0 })).body;
  const made = (await call(ctx, admin, 'POST', '/api/certificates', { courseId: course.id, holderName: 'John Smith', holderOnlineId: '555666777888999', completedOn: pragueToday() })).body;
  const path = new URL(made.publicUrl).pathname;
  const page = await (await publicGet(ctx, path)).text();
  assert.match(page, /class="ph-header"/);
  assert.match(page, /Platný certifikát/);
  assert.match(page, /bez omezení/);
  assert.doesNotMatch(page, /Discord|555666777888999/i);
  assert.equal((await publicGet(ctx, '/certifikat/abc')).status, 404);

  const mine = await (await publicGet(ctx, '/ucet', { headers: { Cookie: await visitorCookie(ctx, '555666777888999') } })).text();
  assert.match(mine, /Můj účet/);
  assert.match(mine, new RegExp(path));
  const other = await (await publicGet(ctx, '/ucet', { headers: { Cookie: await visitorCookie(ctx, '111111111111111') } })).text();
  assert.doesNotMatch(other, /SAMS-CRT-/);

  assert.equal((await call(ctx, admin, 'POST', '/api/certificates/revoke', { id: made.id, reason: 'chyba ve jméně' })).status, 200);
  assert.match(await (await publicGet(ctx, path)).text(), /Certifikát byl zrušen/);
  assert.notEqual((await call(ctx, admin, 'DELETE', '/api/certificates', { id: made.id })).status, 200, 'mazat jen super admin');
  const superAdmin = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, superAdmin, 'DELETE', '/api/certificates', { id: made.id })).status, 200);
});

test('číslo certifikátu: po mezeře v číslování navazuje na nejvyšší', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const course = (await call(ctx, admin, 'POST', '/api/certificate-courses', { name: 'Kurz', validityMonths: 0 })).body;
  const issue = () => call(ctx, admin, 'POST', '/api/certificates', { courseId: course.id, holderName: 'John Smith', completedOn: '2026-10-10' });
  const first = await issue();
  await issue();
  ctx.db.prepare('DELETE FROM certificates WHERE id = ?').run(first.body.id); // zůstane jen -002
  const next = await issue();
  assert.equal(next.status, 200, JSON.stringify(next.body));
  assert.match(next.body.number, /-003$/);
});

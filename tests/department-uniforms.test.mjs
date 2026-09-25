// Oblečení oddělení — against real SQLite (see tests/support/real-worker.mjs).
// Roster: 100 admin (Head), 101 super admin (Director), 2 Diego (EMT, Cardiology),
// 3 Carla (PM, Chief of Cardiology), 4 Olga (EMT, no department).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

function withFakeR2(ctx) {
  const objects = new Map();
  ctx.r2 = objects;
  ctx.env.DEPT_FILES = {
    async put(key, value, options) { objects.set(key, { body: value, type: options?.httpMetadata?.contentType }); },
    async get(key) { const o = objects.get(key); return o ? { body: o.body } : null; },
    async delete(key) { objects.delete(key); },
  };
  return ctx;
}

async function upload(ctx, cookie, uniformId, gender = 'male') {
  const form = new FormData();
  form.set('uniformId', uniformId);
  form.set('gender', gender);
  form.set('file', new File([new Uint8Array([1, 2, 3])], 'let.png', { type: 'image/png' }));
  const response = await worker.fetch(new Request('https://ems.test/api/uniforms/images', { method: 'POST', headers: { Cookie: cookie }, body: form }), ctx.env);
  return { status: response.status, body: await response.json() };
}

async function setup() {
  const ctx = withFakeR2(makeEnv());
  ctx.admin = await login(ctx, '100', ADMIN);
  ctx.carla = await login(ctx, '3', READER);
  ctx.diego = await login(ctx, '2', READER);
  ctx.olga = await login(ctx, '4', READER);
  return ctx;
}

test('Chief přidá oblečení svého oddělení; vidí ho jen členové oddělení a na hlavní stránce Oblečení není', async () => {
  const ctx = await setup();
  const saved = await call(ctx, ctx.carla, 'POST', '/api/uniforms', {
    departmentId: 'kardiotest', title: 'Kardio uniforma',
    partsMale: [{ label: 'Jackets', model: '12', textures: ['1'] }],
  });
  assert.equal(saved.status, 200, 'oddělení nepotřebuje hodnosti');

  const forDiego = await call(ctx, ctx.diego, 'GET', '/api/uniforms?department=kardiotest');
  assert.equal(forDiego.status, 200);
  assert.equal(forDiego.body.canManage, false);
  assert.deepEqual(forDiego.body.uniforms.map((u) => [u.title, u.male.parts[0].model]), [['Kardio uniforma', '12']]);
  assert.equal((await call(ctx, ctx.carla, 'GET', '/api/uniforms?department=kardiotest')).body.canManage, true);
  assert.equal((await call(ctx, ctx.olga, 'GET', '/api/uniforms?department=kardiotest')).status, 403, 'kdo v oddělení není, nevidí ho');

  // the rank page stays rank-only, for members and admins alike
  assert.deepEqual((await call(ctx, ctx.diego, 'GET', '/api/uniforms')).body.uniforms, []);
  assert.deepEqual((await call(ctx, ctx.admin, 'GET', '/api/uniforms')).body.uniforms, []);
});

test('upravovat smí jen Chief daného oddělení a admin; hodnostní oblečení Chief neupraví', async () => {
  const ctx = await setup();
  assert.equal((await call(ctx, ctx.diego, 'POST', '/api/uniforms', { departmentId: 'kardiotest', title: 'X' })).status, 403, 'člen bez Chiefa ne');
  assert.equal((await call(ctx, ctx.carla, 'POST', '/api/uniforms', { departmentId: 'chirurgtest', title: 'X' })).status, 403, 'Chief jiného oddělení ne');
  assert.equal((await call(ctx, ctx.admin, 'POST', '/api/uniforms', { departmentId: 'chirurgtest', title: 'Chirurgie' })).status, 200, 'admin u všech oddělení');

  const rank = (await call(ctx, ctx.admin, 'POST', '/api/uniforms', { title: 'Služební', tags: ['EMT'] })).body.id;
  assert.equal((await call(ctx, ctx.carla, 'POST', '/api/uniforms', { id: rank, title: 'Přepsáno', tags: ['EMT'] })).status, 403);
  assert.equal((await call(ctx, ctx.carla, 'POST', '/api/uniforms', { id: rank, departmentId: 'kardiotest', title: 'Přetaženo' })).status, 400, 'nejde ho přesunout do oddělení');
  assert.equal((await call(ctx, ctx.carla, 'DELETE', '/api/uniforms', { id: rank })).status, 403);

  const own = (await call(ctx, ctx.carla, 'POST', '/api/uniforms', { departmentId: 'kardiotest', title: 'Kardio' })).body.id;
  assert.equal((await call(ctx, ctx.carla, 'POST', '/api/uniforms', { id: own, departmentId: 'kardiotest', title: 'Kardio 2' })).status, 200);
  assert.equal((await call(ctx, ctx.carla, 'DELETE', '/api/uniforms', { id: own })).status, 200);
});

test('obrázek oblečení oddělení nahraje Chief a uvidí ho jen členové oddělení', async () => {
  const ctx = await setup();
  const id = (await call(ctx, ctx.carla, 'POST', '/api/uniforms', { departmentId: 'kardiotest', title: 'Kardio' })).body.id;
  assert.equal((await upload(ctx, ctx.diego, id)).status, 403);
  const image = await upload(ctx, ctx.carla, id);
  assert.equal(image.status, 200);
  assert.equal((await upload(ctx, ctx.carla, id)).status, 409, 'i tady jen jeden obrázek na stranu');

  const fetchImage = (cookie) => worker.fetch(new Request(`https://ems.test/api/uniforms/images?id=${image.body.id}`, { headers: { Cookie: cookie } }), ctx.env);
  assert.equal((await fetchImage(ctx.diego)).status, 200);
  assert.equal((await fetchImage(ctx.olga)).status, 403);
  assert.equal((await call(ctx, ctx.diego, 'DELETE', '/api/uniforms/images', { id: image.body.id })).status, 403);
  assert.equal((await call(ctx, ctx.carla, 'DELETE', '/api/uniforms/images', { id: image.body.id })).status, 200);
});

test('sekci Oblečení zapíná Chief v nastavení oddělení; se smazáním oddělení zmizí i jeho oblečení', async () => {
  const ctx = await setup();
  assert.equal((await call(ctx, ctx.diego, 'GET', '/api/department?id=kardiotest')).body.department.uniformsEnabled, false);
  const saved = await call(ctx, ctx.carla, 'POST', '/api/department/settings', { departmentId: 'kardiotest', widgets: [], announcement: '', pinned: [], uniformsEnabled: true });
  assert.equal(saved.status, 200);
  assert.equal((await call(ctx, ctx.diego, 'GET', '/api/department?id=kardiotest')).body.department.uniformsEnabled, true);
  // saving other settings without the flag keeps it
  await call(ctx, ctx.carla, 'POST', '/api/department/settings', { departmentId: 'kardiotest', widgets: [], announcement: 'Ahoj', pinned: [] });
  assert.equal((await call(ctx, ctx.diego, 'GET', '/api/department?id=kardiotest')).body.department.uniformsEnabled, true);

  const id = (await call(ctx, ctx.carla, 'POST', '/api/uniforms', { departmentId: 'kardiotest', title: 'Kardio' })).body.id;
  await upload(ctx, ctx.carla, id);
  assert.equal(ctx.r2.size, 1);
  const superCookie = await login(ctx, '101', ['555', '1539518101597462669']);
  assert.equal((await call(ctx, superCookie, 'DELETE', '/api/admin/roster/departments', { id: 'kardiotest' })).status, 200);
  assert.equal(ctx.db.prepare("SELECT COUNT(*) AS n FROM uniforms WHERE department_id = 'kardiotest'").get().n, 0);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM uniform_images').get().n, 0);
  assert.equal(ctx.r2.size, 0);
});

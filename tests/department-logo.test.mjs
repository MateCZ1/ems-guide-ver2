// A department's logo: the Chief uploads / removes it, everyone sees it.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, makeEnv, login, call } from './support/real-worker.mjs';

const CHIEF = '720000000000000001';
const MEMBER = '720000000000000002';

function r2() {
  const store = new Map();
  return {
    store,
    async put(key, value, options) { store.set(key, { body: new Uint8Array(value), httpMetadata: options?.httpMetadata || {} }); },
    async get(key) { const item = store.get(key); return item ? { body: item.body, httpMetadata: item.httpMetadata } : null; },
    async delete(key) { store.delete(key); },
  };
}

async function upload(ctx, cookie, departmentId, type = 'image/webp', size = 100) {
  const form = new FormData();
  form.append('departmentId', departmentId);
  form.append('file', new File([new Uint8Array(size)], 'logo.webp', { type }));
  const response = await worker.fetch(new Request('https://ems.test/api/department/logo', { method: 'POST', body: form, headers: { Cookie: cookie, Origin: 'https://ems.test' } }), ctx.env, { waitUntil() {} });
  return { status: response.status, body: await response.json() };
}

test('logo oddělení: nahraje a odebere ho jen chief, ostatní ho vidí', async () => {
  const ctx = makeEnv();
  ctx.env.DEPT_FILES = r2();
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT INTO roster_departments (id, name, sort_order, created_at) VALUES ('anest', 'Anesthesiology and Resuscitation', 1, ?)").run(now);
  const member = ctx.db.prepare('INSERT OR REPLACE INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)');
  member.run(CHIEF, 'RES', 2, 'Elijah Freeman', now, now);
  member.run(MEMBER, 'RES', 5, 'Ann Lee', now, now);
  const link = ctx.db.prepare('INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES (?, ?, ?, ?)');
  link.run(CHIEF, 'anest', 1, now);
  link.run(MEMBER, 'anest', 0, now);
  const chief = await login(ctx, CHIEF, READER);
  const reader = await login(ctx, MEMBER, READER);

  assert.equal((await upload(ctx, reader, 'anest')).status, 403);
  assert.equal((await upload(ctx, chief, 'anest', 'application/pdf')).status, 400);
  assert.equal((await upload(ctx, chief, 'anest', 'image/webp', 600 * 1024)).status, 400);
  const first = await upload(ctx, chief, 'anest');
  assert.equal(first.status, 200, JSON.stringify(first.body));
  assert.match(first.body.logoUrl, /^\/api\/department\/logo\?id=anest&v=/);

  const page = (await call(ctx, reader, 'GET', '/api/department?id=anest')).body;
  assert.equal(page.department.logoUrl, first.body.logoUrl);
  const image = await worker.fetch(new Request(`https://ems.test${first.body.logoUrl}`, { headers: { Cookie: reader } }), ctx.env, { waitUntil() {} });
  assert.equal(image.status, 200);
  assert.equal(image.headers.get('Content-Type'), 'image/webp');

  await upload(ctx, chief, 'anest');
  assert.equal(ctx.env.DEPT_FILES.store.size, 1, 'staré logo se smaže');
  assert.equal((await call(ctx, reader, 'DELETE', '/api/department/logo', { departmentId: 'anest' })).status, 403);
  assert.equal((await call(ctx, chief, 'DELETE', '/api/department/logo', { departmentId: 'anest' })).status, 200);
  assert.equal(ctx.env.DEPT_FILES.store.size, 0);
  assert.equal((await call(ctx, reader, 'GET', '/api/department?id=anest')).body.department.logoUrl, '');
});

// Úložiště: přehled podle oblastí a úklid souborů, na které nic neodkazuje (zálohy a čerstvé soubory se nemažou).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

test('úložiště: najde nepoužívané soubory a smaže jen ty starší než den', async () => {
  const ctx = makeEnv();
  const old = new Date(Date.now() - 3 * 86400e3);
  const objects = new Map([
    ['backups/2026-12-01/roster_members.json', { size: 500, uploaded: old }],
    ['uniforms/u1/a-photo.png', { size: 2000, uploaded: old }],
    ['uniforms/u1/b-orphan.png', { size: 3000, uploaded: old }],
    ['public/news/fresh', { size: 100, uploaded: new Date() }],
    ['public/hero/h1', { size: 900, uploaded: old }],
  ]);
  ctx.env.DEPT_FILES = {
    async list() { return { objects: [...objects].map(([key, o]) => ({ key, ...o })), truncated: false }; },
    async delete(keys) { for (const key of [].concat(keys)) objects.delete(key); },
  };
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT INTO uniforms (id, title, updated_at) VALUES ('u1', 'Test', ?)").run(now);
  ctx.db.prepare("INSERT INTO uniform_images (id, uniform_id, filename, content_type, size, r2_key, uploaded_at) VALUES ('i1', 'u1', 'a.png', 'image/png', 2000, 'uniforms/u1/a-photo.png', ?)").run(now);
  ctx.db.prepare("INSERT INTO public_settings (key, value, updated_at) VALUES ('hero_key', 'public/hero/h1', ?)").run(now);
  const admin = await login(ctx, '100', ADMIN);
  const sup = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/storage')).status, 403);
  const audit = (await call(ctx, sup, 'GET', '/api/admin/storage')).body;
  assert.equal(audit.count, 5);
  assert.deepEqual(audit.orphans.map((o) => [o.key, o.deletable]), [['uniforms/u1/b-orphan.png', true], ['public/news/fresh', false]]);
  const clean = (await call(ctx, sup, 'POST', '/api/admin/storage/clean', {})).body;
  assert.equal(clean.deleted, 1);
  assert.deepEqual([...objects.keys()].sort(), ['backups/2026-12-01/roster_members.json', 'public/hero/h1', 'public/news/fresh', 'uniforms/u1/a-photo.png']);
});

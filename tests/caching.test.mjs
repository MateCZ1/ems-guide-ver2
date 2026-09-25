// Browser caching of the protected files — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, SUPER, makeEnv, login } from './support/real-worker.mjs';

const DATA = { categories: [{ id: 'basics', realm: 'field', topics: [{ id: 'basics/a', title: 'A', messages: [{ content: 'Text' }] }] }] };

function withAssets(ctx) {
  ctx.env.ASSETS = {
    async fetch(request) {
      const path = new URL(request.url).pathname;
      if (path === '/data.js') return new Response(`window.EMS_DATA = ${JSON.stringify(DATA)};`, { headers: { ETag: '"asset-1"' } });
      return new Response('x', { headers: { ETag: '"file-1"', 'Content-Type': path.endsWith('.webp') ? 'image/webp' : 'text/plain' } });
    },
  };
  return ctx;
}

async function get(ctx, cookie, path, headers = {}) {
  const response = await worker.fetch(new Request(`https://ems.test${path}`, { headers: { Cookie: cookie, ...headers } }), ctx.env);
  return { status: response.status, etag: response.headers.get('ETag'), cache: response.headers.get('Cache-Control'), body: await response.text() };
}

test('data.js: stejná osoba a nic se nezměnilo → 304; po úpravě textu nebo jiným oblastem nový obsah', async () => {
  const ctx = withAssets(makeEnv());
  const reader = await login(ctx, '2', [...READER, '1539150568981794827']);
  const first = await get(ctx, reader, '/data.js');
  assert.equal(first.status, 200);
  assert.equal(first.cache, 'private, no-cache');
  assert.match(first.etag, /^W\/"d-[0-9a-f]{20}"$/);
  assert.match(first.body, /window\.EMS_DATA/);

  const again = await get(ctx, reader, '/data.js', { 'If-None-Match': first.etag });
  assert.equal(again.status, 304);
  assert.equal(again.body, '');

  // a content edit changes it for everyone
  ctx.db.prepare("INSERT INTO content_overrides (topic_id, target, value, updated_by_id, updated_at) VALUES ('basics/a', 'msg:0', 'Nový text', '101', '2026-09-25T10:00:00Z')").run();
  const edited = await get(ctx, reader, '/data.js', { 'If-None-Match': first.etag });
  assert.equal(edited.status, 200);
  assert.notEqual(edited.etag, first.etag);

  // someone with different access never gets the other person's copy
  const superAdmin = await login(ctx, '101', SUPER);
  assert.equal((await get(ctx, superAdmin, '/data.js', { 'If-None-Match': edited.etag })).status, 200);
});

test('obrázky se drží den, aplikace se při každém načtení ověří, API se neukládá', async () => {
  const ctx = withAssets(makeEnv());
  const reader = await login(ctx, '2', READER);
  assert.equal((await get(ctx, reader, '/assets/trauma-head.webp')).cache, 'private, max-age=86400');
  assert.equal((await get(ctx, reader, '/app.js')).cache, 'private, no-cache');
  assert.equal((await get(ctx, reader, '/styles.css')).cache, 'private, no-cache');
  assert.match((await get(ctx, reader, '/api/session')).cache, /no-store/);
});

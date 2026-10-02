// Společná fotka pro typ vozidla — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';

function r2() {
  const store = new Map();
  return {
    store,
    async put(key, value, opts) { store.set(key, { value, type: opts?.httpMetadata?.contentType }); },
    async get(key) { const item = store.get(key); return item ? { body: new Blob([item.value]).stream() } : null; },
    async delete(key) { store.delete(key); },
  };
}

async function upload(ctx, cookie, path, fields) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent);
  try {
    const response = await worker.fetch(new Request(`https://ems.test${path}`, { method: 'POST', headers: { Cookie: cookie }, body: form }), ctx.env);
    return { status: response.status, body: await response.json() };
  } finally {
    globalThis.fetch = original;
  }
}

test('jedna fotka pro všechny sanitky; vlastní fotky jde při nahrání smazat; nahrát může jen správce', async () => {
  const ctx = makeEnv();
  ctx.env.DEPT_FILES = r2();
  const admin = await login(ctx, '100', ADMIN);
  const a = (await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'MED-1', kind: 'ambulance' })).body.id;
  await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'MED-2', kind: 'ambulance' });
  await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'QRV-1', kind: 'qrv' });
  const photo = () => new File([new Uint8Array([1, 2, 3])], 'sanitka.jpg', { type: 'image/jpeg' });
  assert.equal((await upload(ctx, admin, '/api/vehicles/image', { vehicleId: a, file: photo() })).status, 200);
  assert.equal(ctx.env.DEPT_FILES.store.size, 1);

  const reader = await login(ctx, '2', READER);
  assert.equal((await upload(ctx, reader, '/api/vehicles/kind-image', { kind: 'ambulance', file: photo() })).status, 403);

  const done = await upload(ctx, admin, '/api/vehicles/kind-image', { kind: 'ambulance', file: photo(), clearOwn: '1' });
  assert.deepEqual([done.status, done.body.cleared], [200, 1]);
  assert.equal(ctx.env.DEPT_FILES.store.size, 1, 'jen společná fotka, vlastní kopie zmizela');
  const list = (await call(ctx, admin, 'GET', '/api/vehicles')).body;
  assert.deepEqual(Object.keys(list.kindImages), ['ambulance']);
  assert.ok(list.vehicles.filter((v) => v.kind === 'ambulance').every((v) => !v.image), 'sanitky používají společnou');

  assert.equal((await call(ctx, admin, 'DELETE', '/api/vehicles/kind-image', { kind: 'ambulance' })).status, 200);
  assert.equal(ctx.env.DEPT_FILES.store.size, 0);
});

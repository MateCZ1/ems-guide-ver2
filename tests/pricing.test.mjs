// Ceník ošetření a úkonů — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

test('ceník upravuje jen admin; vidí ho každý přihlášený', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const reader = await login(ctx, '2', READER);

  assert.equal((await call(ctx, reader, 'POST', '/api/admin/pricing/section', { name: 'Zlomeniny' })).status, 403);
  const section = (await call(ctx, admin, 'POST', '/api/admin/pricing/section', { name: '  Zlomeniny ' })).body.id;
  assert.equal((await call(ctx, reader, 'POST', '/api/admin/pricing/item', { sectionId: section, name: 'Dlaha', price: 450 })).status, 403);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/pricing/item', { sectionId: section, name: 'Dlaha', price: 450, note: 'včetně fixace' })).status, 200);

  const view = await call(ctx, reader, 'GET', '/api/pricing');
  assert.equal(view.status, 200);
  assert.equal(view.body.canManage, false);
  assert.deepEqual(view.body.sections.map((s) => [s.name, s.items.map((i) => [i.name, i.price, i.note])]), [['Zlomeniny', [['Dlaha', 450, 'včetně fixace']]]]);
  assert.equal((await call(ctx, admin, 'GET', '/api/pricing')).body.canManage, true);
});

test('cena je celé nezáporné číslo a úkon musí patřit do existující sekce', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const section = (await call(ctx, admin, 'POST', '/api/admin/pricing/section', { name: 'Střelné rány' })).body.id;
  for (const price of [-1, 12.5, 'abc', 20_000_000]) {
    assert.equal((await call(ctx, admin, 'POST', '/api/admin/pricing/item', { sectionId: section, name: 'X', price })).status, 400, `cena ${price}`);
  }
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/pricing/item', { sectionId: 'neni', name: 'X', price: 1 })).status, 400);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/pricing/item', { sectionId: section, name: '', price: 1 })).status, 400);
});

test('pořadí sekcí i úkonů jde měnit; smazání sekce smaže i její úkony', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const a = (await call(ctx, admin, 'POST', '/api/admin/pricing/section', { name: 'A' })).body.id;
  const b = (await call(ctx, admin, 'POST', '/api/admin/pricing/section', { name: 'B' })).body.id;
  const x = (await call(ctx, admin, 'POST', '/api/admin/pricing/item', { sectionId: a, name: 'x', price: 1 })).body.id;
  await call(ctx, admin, 'POST', '/api/admin/pricing/item', { sectionId: a, name: 'y', price: 2 });

  await call(ctx, admin, 'POST', '/api/admin/pricing/move', { kind: 'section', id: b, dir: -1 });
  await call(ctx, admin, 'POST', '/api/admin/pricing/move', { kind: 'item', id: x, dir: 1 });
  const view = (await call(ctx, admin, 'GET', '/api/pricing')).body;
  assert.deepEqual(view.sections.map((s) => s.name), ['B', 'A']);
  assert.deepEqual(view.sections[1].items.map((i) => i.name), ['y', 'x']);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/pricing/move', { kind: 'section', id: b, dir: -1 })).body.moved, false, 'první už výš nejde');

  // editing moves an item to another section
  await call(ctx, admin, 'POST', '/api/admin/pricing/item', { id: x, sectionId: b, name: 'x', price: 5 });
  assert.equal((await call(ctx, admin, 'DELETE', '/api/admin/pricing/section', { id: a })).status, 200);
  const after = (await call(ctx, admin, 'GET', '/api/pricing')).body;
  assert.deepEqual(after.sections.map((s) => [s.name, s.items.map((i) => [i.name, i.price])]), [['B', [['x', 5]]]]);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM price_items').get().n, 1);
});

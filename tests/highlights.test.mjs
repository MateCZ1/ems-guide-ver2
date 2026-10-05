// Zvýrazňovač — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, makeEnv, login, call } from './support/real-worker.mjs';

test('zvýraznění jsou soukromá a jdou odebrat', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const olga = await login(ctx, '4', READER);
  const saved = await call(ctx, diego, 'POST', '/api/highlights', { topicId: 'acute/sok', block: 2, text: 'noradrenalin infúzí', occurrence: 0 });
  assert.equal(saved.status, 200);
  assert.equal((await call(ctx, diego, 'POST', '/api/highlights', { topicId: 'acute/sok', block: 2, text: 'x' })).status, 400);
  assert.deepEqual((await call(ctx, diego, 'GET', '/api/highlights?topic=acute/sok')).body.highlights.map((h) => h.text), ['noradrenalin infúzí']);
  assert.deepEqual((await call(ctx, olga, 'GET', '/api/highlights?topic=acute/sok')).body.highlights, [], 'cizí nevidí');
  assert.equal((await call(ctx, olga, 'DELETE', '/api/highlights', { id: saved.body.id })).status, 404, 'cizí nesmaže');
  assert.equal((await call(ctx, diego, 'DELETE', '/api/highlights', { id: saved.body.id })).status, 200);
  assert.deepEqual((await call(ctx, diego, 'GET', '/api/highlights')).body.highlights, []);
});

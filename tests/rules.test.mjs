// Interní předpisy — against real SQLite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

test('předpisy čte každý, píše, řadí a maže správce (admin i super admin)', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  const boss = await login(ctx, '101', SUPER);
  let list = (await call(ctx, reader, 'GET', '/api/rules')).body;
  assert.deepEqual(list.sections, []);
  assert.equal(list.canEdit, false);
  assert.equal((await call(ctx, reader, 'POST', '/api/rules', { title: 'X' })).status, 403, 'člen nepíše');
  assert.equal((await call(ctx, admin, 'GET', '/api/rules')).body.canEdit, true, 'admin smí');
  assert.equal((await call(ctx, boss, 'POST', '/api/rules', { title: '' })).status, 400);
  const first = (await call(ctx, boss, 'POST', '/api/rules', { title: 'Povinnosti', content: '1. Dodržuj předpisy.' })).body.id;
  const second = (await call(ctx, boss, 'POST', '/api/rules', { title: 'Práva', content: '' })).body.id;
  list = (await call(ctx, reader, 'GET', '/api/rules')).body;
  assert.deepEqual(list.sections.map((s) => s.title), ['Povinnosti', 'Práva']);
  assert.equal((await call(ctx, boss, 'GET', '/api/rules')).body.canEdit, true);

  await call(ctx, boss, 'POST', '/api/rules/move', { id: second, direction: -1 });
  assert.deepEqual((await call(ctx, reader, 'GET', '/api/rules')).body.sections.map((s) => s.title), ['Práva', 'Povinnosti']);
  await call(ctx, boss, 'POST', '/api/rules', { id: first, title: 'Povinnosti zaměstnance', content: 'nový text' });
  const edited = (await call(ctx, reader, 'GET', '/api/rules')).body.sections.find((s) => s.id === first);
  assert.equal(edited.content, 'nový text');
  assert.equal((await call(ctx, reader, 'DELETE', '/api/rules', { id: first })).status, 403);
  assert.equal((await call(ctx, admin, 'DELETE', '/api/rules', { id: first })).status, 200);
  assert.equal((await call(ctx, reader, 'GET', '/api/rules')).body.sections.length, 1);
});

test('zveřejněnou verzi musí každý potvrdit; úpravy bez zveřejnění nic nezamknou', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  const session = async (cookie) => (await call(ctx, cookie, 'GET', '/api/session')).body.rulesPending;
  assert.equal(await session(diego), null, 'bez zveřejněné verze nic');
  assert.equal((await call(ctx, admin, 'POST', '/api/rules/publish', { summary: 'První verze' })).status, 400, 'prázdné předpisy nejdou zveřejnit');

  await call(ctx, admin, 'POST', '/api/rules', { title: 'Povinnosti', content: '1. Něco.' });
  assert.equal(await session(diego), null, 'jen úprava nic nezamyká');
  let page = (await call(ctx, admin, 'GET', '/api/rules')).body;
  assert.equal(page.unpublishedChanges, true);
  assert.equal((await call(ctx, diego, 'POST', '/api/rules/publish', { summary: 'x' })).status, 403);
  assert.equal((await call(ctx, admin, 'POST', '/api/rules/publish', { summary: '' })).status, 400);
  const revision = (await call(ctx, admin, 'POST', '/api/rules/publish', { summary: 'První verze předpisů.' })).body.id;

  const pending = await session(diego);
  assert.equal(pending.id, revision);
  assert.equal(pending.summary, 'První verze předpisů.');
  assert.equal(await session(admin), null, 'kdo zveřejnil, má potvrzeno');
  page = (await call(ctx, admin, 'GET', '/api/rules')).body;
  assert.equal(page.unpublishedChanges, false);
  assert.ok(page.acks.pending.includes('EMT-1 Diego Ramirez'));
  assert.equal(page.acks.confirmed, 1);

  assert.equal((await call(ctx, diego, 'POST', '/api/rules/ack', { revisionId: 'stará' })).status, 409);
  assert.equal((await call(ctx, diego, 'POST', '/api/rules/ack', { revisionId: revision })).status, 200);
  assert.equal(await session(diego), null);
  assert.ok((await call(ctx, diego, 'GET', '/api/rules')).body.myAck);
  assert.ok(!(await call(ctx, admin, 'GET', '/api/rules')).body.acks.pending.includes('EMT-1 Diego Ramirez'));

  // a new version locks again
  await call(ctx, admin, 'POST', '/api/rules', { title: 'Práva', content: '' });
  await call(ctx, admin, 'POST', '/api/rules/publish', { summary: 'Přidána práva.' });
  assert.equal((await session(diego)).summary, 'Přidána práva.');
});

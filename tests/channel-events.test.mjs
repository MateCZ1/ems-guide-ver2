// Dřívější webhooky: nahlášená nepřesnost jde botem do kanálu vybraného na webu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUPER, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';

test('nahlášená nepřesnost jde do vybraného kanálu, bez výběru nikam', async () => {
  const ctx = makeEnv();
  globalThis.fetch = discordFetch(ctx.sent);
  const boss = await login(ctx, '101', SUPER);
  const report = () => call(ctx, boss, 'POST', '/api/report', { topicId: 'trauma/x', topicTitle: 'Téma', note: 'chyba' });
  assert.equal((await report()).status, 200);
  assert.equal(ctx.sent.filter((m) => /nepřesnost/.test(m.content || '')).length, 0);
  const saved = await call(ctx, boss, 'POST', '/api/admin/bot-settings', { settings: [{ key: 'inaccuracy_report', enabled: true, target: '900100' }] });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  await report();
  assert.deepEqual(ctx.sent.filter((m) => /nepřesnost/.test(m.content || '')).map((m) => m.channel), ['900100']);
});

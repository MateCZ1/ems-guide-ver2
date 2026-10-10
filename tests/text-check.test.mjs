// "✓ Zkontrolovat text": Workers AI proofreading with per-person and site-wide daily limits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

const TEXT = 'Každý zaměstnanec musí byt přítomen, v případě že se nemůže dostavit tak podá omluvenku.';

function withAi(ctx, content) {
  const calls = [];
  ctx.env.AI = { async run(model, input) { calls.push({ model, input }); if (content instanceof Error) throw content; return { choices: [{ message: { content } }], usage: { neurons: 123.4 } }; } };
  return calls;
}

test('kontrola textu vrátí jen návrhy, které v textu opravdu jsou', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  const calls = withAi(ctx, '```json\n' + JSON.stringify({ suggestions: [
    { original: 'byt', replacement: 'být', reason: 'pravopis' },
    { original: 'v případě že', replacement: 'v případě, že', reason: 'čárka' },
    { original: 'neexistuje v textu', replacement: 'x', reason: 'nesmysl' },
    { original: 'přítomen', replacement: 'přítomen', reason: 'beze změny' },
    { original: 'byt', replacement: 'být', reason: 'pravopis' },
  ] }) + '\n```');
  const result = await call(ctx, reader, 'POST', '/api/text-check', { text: TEXT });
  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.deepEqual(result.body.suggestions.map((s) => s.replacement), ['být', 'v případě, že']);
  assert.equal(result.body.remaining, 4, 'člen má 5 kontrol denně');
  assert.equal(calls[0].model, '@cf/openai/gpt-oss-120b');
  assert.equal(calls[0].input.messages[1].content, TEXT);
});

test('denní limity: člen 5, admin 15, nepovedená kontrola se nepočítá', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  withAi(ctx, JSON.stringify({ suggestions: [] }));
  for (let i = 0; i < 5; i += 1) assert.equal((await call(ctx, reader, 'POST', '/api/text-check', { text: TEXT })).status, 200);
  const over = await call(ctx, reader, 'POST', '/api/text-check', { text: TEXT });
  assert.equal(over.status, 429);
  assert.match(over.body.error, /vyčerpané/);
  assert.equal((await call(ctx, admin, 'POST', '/api/text-check', { text: TEXT })).body.remaining, 14);

  withAi(ctx, new Error('model down'));
  assert.equal((await call(ctx, admin, 'POST', '/api/text-check', { text: TEXT })).status, 502);
  withAi(ctx, JSON.stringify({ suggestions: [] }));
  assert.equal((await call(ctx, admin, 'POST', '/api/text-check', { text: TEXT })).body.remaining, 13, 'chyba AI se do limitu nezapočítala');

  assert.equal((await call(ctx, admin, 'POST', '/api/text-check', { text: 'x'.repeat(5001) })).status, 400);
  assert.equal((await call(ctx, admin, 'POST', '/api/text-check', { text: ' ' })).status, 400);
});

test('celý web má denní strop pod bezplatným limitem AI', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  withAi(ctx, JSON.stringify({ suggestions: [] }));
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date());
  ctx.db.prepare('INSERT INTO ai_usage (day, discord_id, count) VALUES (?, ?, ?)').run(day, '__neurons', 9000);
  const result = await call(ctx, reader, 'POST', '/api/text-check', { text: TEXT });
  assert.equal(result.status, 429);
  assert.match(result.body.error, /celého webu/);
});

test('stejná oprava na dvou místech projde dvakrát, ale ne víckrát, než je v textu', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  const fix = { original: 'byt', replacement: 'být', reason: 'pravopis' };
  withAi(ctx, JSON.stringify({ suggestions: [fix, fix, fix] }));
  const result = await call(ctx, reader, 'POST', '/api/text-check', { text: 'Musí byt tady a musí byt včas.' });
  assert.equal(result.body.suggestions.length, 2);
});

test('spotřeba AI se sčítá podle skutečně spotřebovaných jednotek', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  withAi(ctx, JSON.stringify({ suggestions: [] }));
  await call(ctx, reader, 'POST', '/api/text-check', { text: TEXT });
  await call(ctx, reader, 'POST', '/api/text-check', { text: TEXT });
  assert.equal(ctx.db.prepare("SELECT count FROM ai_usage WHERE discord_id = '__neurons'").get().count, 248);
});

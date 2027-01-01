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

test('oddělení s vlastním kanálem dostane svoji zprávu tam, ostatní zůstávají v obecném', async () => {
  const ctx = makeEnv();
  globalThis.fetch = discordFetch(ctx.sent);
  const boss = await login(ctx, '101', SUPER);
  const [department, other] = ctx.db.prepare('SELECT id FROM roster_departments LIMIT 2').all().map((row) => row.id);
  const saved = await call(ctx, boss, 'POST', '/api/admin/bot-settings', {
    settings: [{ key: 'event_created', enabled: true, target: '900100' }], departmentChannels: { [department]: { event_created: '900200', posting_created: '900300' } },
  });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  for (const departmentId of [department, other]) {
    const res = await call(ctx, boss, 'POST', '/api/calendar', { title: 'Akce', startsAt: new Date(Date.now() + 86400000).toISOString(), departmentId, ping: { send: true } });
    assert.equal(res.status, 200, JSON.stringify(res.body));
  }
  assert.deepEqual(ctx.sent.filter((m) => /Nová akce/.test(m.content || '')).map((m) => m.channel), ['900200', '900100']);
});

test('další oddělovací linky se uloží a vrátí', async () => {
  const ctx = makeEnv();
  globalThis.fetch = discordFetch(ctx.sent);
  const boss = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, boss, 'POST', '/api/admin/bot-settings', { settings: [], extraDividerRoles: ['900001', 'x', '900001'] })).status, 200);
  assert.deepEqual((await call(ctx, boss, 'GET', '/api/admin/bot-settings')).body.extraDividerRoles, ['900001']);
});

// Tituly: nastavuje jen super admin, ukazují se jen na veřejném webu.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

const publicGet = async (ctx, path) => (await worker.fetch(new Request(`https://ems.test${path}`), ctx.env, { waitUntil() {} })).text();

test('tituly: jen super admin, na webu u vedoucího a v týmu oddělení, v intranetu ne', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const sup = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/public/titles', { discordId: '3', before: 'MUDr.' })).status, 403);
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/public/titles')).status, 403);

  const name = ctx.db.prepare("SELECT full_name FROM roster_members WHERE discord_id = '3'").get().full_name;
  const saved = (await call(ctx, sup, 'POST', '/api/admin/public/titles', { discordId: '3', before: ' MUDr. <b>', after: ', Ph.D.' })).body;
  assert.equal(saved.before, 'MUDr. b');
  assert.equal(saved.after, 'Ph.D.');
  await call(ctx, sup, 'POST', '/api/admin/public/titles', { discordId: '3', before: 'MUDr.', after: 'Ph.D.' });
  await call(ctx, sup, 'POST', '/api/admin/public/titles', { discordId: '2', after: 'DiS.' });
  const list = (await call(ctx, sup, 'GET', '/api/admin/public/titles')).body.people;
  assert.equal(list.find((p) => p.discordId === '3').before, 'MUDr.');

  const page = await publicGet(ctx, '/oddeleni/kardiotest');
  assert.ok(page.includes(`MUDr. ${name}, Ph.D.`), 'vedoucí s tituly');
  const member = ctx.db.prepare("SELECT full_name FROM roster_members WHERE discord_id = '2'").get().full_name;
  assert.ok(page.includes(`${member}, DiS.`), 'člen týmu s titulem');

  const roster = (await call(ctx, sup, 'GET', '/api/roster')).body;
  assert.ok(!JSON.stringify(roster).includes('MUDr.'), 'v intranetu bez titulů');

  // empty fields remove the title
  await call(ctx, sup, 'POST', '/api/admin/public/titles', { discordId: '3', before: '', after: '' });
  assert.ok(!(await publicGet(ctx, '/oddeleni/kardiotest')).includes('MUDr.'));
});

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
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/public/titles', { discordId: '3', before: 'Dr.' })).status, 403);
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/public/titles')).status, 403);

  const name = ctx.db.prepare("SELECT full_name FROM roster_members WHERE discord_id = '3'").get().full_name;
  const saved = (await call(ctx, sup, 'POST', '/api/admin/public/titles', { discordId: '3', before: ' Dr. <b>', after: ', MD, FACEP' })).body;
  assert.equal(saved.before, 'Dr. b');
  assert.equal(saved.after, 'MD, FACEP');
  await call(ctx, sup, 'POST', '/api/admin/public/titles', { discordId: '3', before: 'Dr.', after: 'NRP, FP-C' });
  await call(ctx, sup, 'POST', '/api/admin/public/titles', { discordId: '2', after: 'EMT' });
  const list = (await call(ctx, sup, 'GET', '/api/admin/public/titles')).body.people;
  assert.equal(list.find((p) => p.discordId === '3').before, 'Dr.');

  const page = await publicGet(ctx, '/oddeleni/kardiotest');
  assert.ok(page.includes(`Dr. ${name}, NRP, FP-C`), 'vedoucí s tituly');
  const member = ctx.db.prepare("SELECT full_name FROM roster_members WHERE discord_id = '2'").get().full_name;
  assert.ok(page.includes(`${member}, EMT`), 'člen týmu s titulem');

  const roster = (await call(ctx, sup, 'GET', '/api/roster')).body;
  assert.ok(!JSON.stringify(roster).includes('FP-C'), 'v intranetu bez titulů');

  // empty fields remove the title
  await call(ctx, sup, 'POST', '/api/admin/public/titles', { discordId: '3', before: '', after: '' });
  assert.ok(!(await publicGet(ctx, '/oddeleni/kardiotest')).includes('FP-C'));
});

test('tituly za jménem: víc najednou, bez duplicit, v americkém pořadí (vzdělání → licence → certifikace → fellowship → kurzy)', async () => {
  const ctx = makeEnv();
  const sup = await login(ctx, '101', SUPER);
  const saved = (await call(ctx, sup, 'POST', '/api/admin/public/titles', { discordId: '3', after: 'acls, FACEP, nrp, MD, Vlastní, FP-C, md' })).body;
  assert.equal(saved.after, 'MD, NRP, FP-C, FACEP, ACLS, Vlastní');
});

test('tituly se propíšou do smlouvy, kterou člověk vydává; podpis je jen příjmení', async () => {
  const ctx = makeEnv();
  const sup = await login(ctx, '101', SUPER);
  await call(ctx, sup, 'POST', '/api/admin/public/titles', { discordId: '101', before: 'Dr.', after: 'MD, FACEP' });
  const preview = (await call(ctx, sup, 'POST', '/api/contracts/preview', { template: { title: 'Test', body: 'Text', fields: [] }, partyName: 'X' })).body;
  assert.equal(preview.issuedByName, 'Dr. Ben Super, MD, FACEP');
  assert.match(preview.html, /zastoupená: <span class="ct-fill">Dr\. Ben Super, MD, FACEP<\/span>/);
  assert.match(preview.html, /<span class="ct-sig">Super<\/span>/, 'podpis bez titulů');
});

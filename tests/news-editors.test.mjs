// Redaktoři aktualit (Discord role) + fotka vedoucího oddělení. Against real SQLite.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

const EDITOR_ROLE = '1400000000000000777';
const publicGet = async (ctx, path) => worker.fetch(new Request(`https://ems.test${path}`), ctx.env, { waitUntil() {} });

test('redaktor: role nastavená vedením, článek čeká na schválení, vedení ho zveřejní nebo vrátí', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const outsider = await login(ctx, '4', READER);
  assert.equal((await call(ctx, outsider, 'GET', '/api/newsroom')).status, 403, 'bez role ne');
  assert.equal((await call(ctx, outsider, 'POST', '/api/newsroom/settings', { role: EDITOR_ROLE })).status, 403);
  assert.equal((await call(ctx, admin, 'POST', '/api/newsroom/settings', { role: EDITOR_ROLE })).status, 403, 'roli vybírá super admin');
  const superAdmin = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/newsroom/settings', { role: EDITOR_ROLE })).status, 200);
  assert.equal((await call(ctx, admin, 'POST', '/api/newsroom/settings', { approval: true })).status, 200, 'schvalování přepíná vedení');

  // leadership adds people: the bot gives them the Discord role
  const editors = await call(ctx, admin, 'GET', '/api/newsroom/editors');
  assert.equal(editors.status, 200, JSON.stringify(editors.body));
  assert.ok(editors.body.roster.some((person) => person.id === '2'));
  assert.equal((await call(ctx, outsider, 'POST', '/api/newsroom/editors', { discordId: '2', add: true })).status, 403);
  assert.equal((await call(ctx, admin, 'POST', '/api/newsroom/editors', { discordId: '2', add: true })).status, 200);
  assert.ok(ctx.sent.some((m) => m.roleChange?.member === '2' && m.roleChange.role === EDITOR_ROLE && m.roleChange.add), 'role přidělena na Discordu');
  assert.equal((await call(ctx, admin, 'POST', '/api/newsroom/editors', { discordId: '2', add: false })).status, 200);
  assert.ok(ctx.sent.some((m) => m.roleChange?.member === '2' && m.roleChange.role === EDITOR_ROLE && !m.roleChange.add), 'a zase odebrána');
  assert.equal((await call(ctx, (await login(ctx, '2', READER)), 'GET', '/api/newsroom')).status, 403, 'po odebrání nemá přístup');
  await call(ctx, admin, 'POST', '/api/newsroom/editors', { discordId: '2', add: true });

  const editor = await login(ctx, '2', READER); // the role is on the notification server; the web's list decides
  assert.equal((await call(ctx, editor, 'GET', '/api/session')).body.newsEditor, true);
  const sent = await call(ctx, editor, 'POST', '/api/newsroom', { title: 'Den otevřených dveří', body: 'Přijďte se podívat na urgentní příjem.', action: 'publish' });
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  assert.equal(sent.body.published, false);
  assert.equal(sent.body.pending, true, 'čeká na vedení');
  assert.doesNotMatch(await (await publicGet(ctx, '/aktuality')).text(), /Den otevřených dveří/, 'na webu zatím není');
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '100'").get(), 'vedení dostalo upozornění');
  assert.equal((await call(ctx, editor, 'POST', '/api/newsroom/review', { id: sent.body.id, decision: 'approve' })).status, 403, 'sám si neschválí');

  assert.equal((await call(ctx, admin, 'POST', '/api/newsroom/review', { id: sent.body.id, decision: 'return', note: 'Doplň čas akce.' })).status, 200);
  const mine = (await call(ctx, editor, 'GET', '/api/newsroom')).body.news;
  assert.equal(mine[0].review, 'returned');
  assert.equal(mine[0].reviewNote, 'Doplň čas akce.');
  await call(ctx, editor, 'POST', '/api/newsroom', { id: sent.body.id, title: 'Den otevřených dveří', body: 'Přijďte v sobotu od 10:00 na urgentní příjem.', action: 'publish' });
  assert.equal((await call(ctx, admin, 'POST', '/api/newsroom/review', { id: sent.body.id, decision: 'approve' })).status, 200);
  const page = await (await publicGet(ctx, '/aktuality')).text();
  assert.match(page, /Den otevřených dveří/);

  // only own articles; a published one is taken down, not deleted, by the editor
  const adminArticle = (await call(ctx, admin, 'POST', '/api/newsroom', { title: 'Článek vedení', body: 'Text článku od vedení nemocnice.', action: 'publish' })).body;
  assert.equal(adminArticle.published, true, 'vedení zveřejňuje rovnou');
  assert.equal((await call(ctx, editor, 'GET', '/api/newsroom')).body.news.length, 1, 'redaktor vidí jen svoje');
  assert.equal((await call(ctx, editor, 'POST', '/api/newsroom', { id: adminArticle.id, title: 'Přepsáno', body: 'Cizí článek přepsat nejde.', action: 'draft' })).status, 403);
  assert.equal((await call(ctx, editor, 'DELETE', '/api/newsroom', { id: sent.body.id })).status, 403, 'zveřejněný smaže vedení');
  assert.equal((await call(ctx, editor, 'POST', '/api/newsroom/unpublish', { id: sent.body.id })).status, 200);

  // approval off: the editor publishes directly
  await call(ctx, admin, 'POST', '/api/newsroom/settings', { approval: false });
  const direct = (await call(ctx, editor, 'POST', '/api/newsroom', { title: 'Darujte krev', body: 'Krevní banka hledá dárce všech skupin.', action: 'publish' })).body;
  assert.equal(direct.published, true);
});

test('fotka vedoucího oddělení: nahraje Chief ve „Stránce na webu“, na webu je u jména vedoucího', async () => {
  const ctx = makeEnv();
  const stored = new Map();
  ctx.env.DEPT_FILES = { async put(key, value) { stored.set(key, value); }, async get(key) { return stored.has(key) ? { body: stored.get(key), httpMetadata: {} } : null; }, async delete(key) { stored.delete(key); } };
  const chief = await login(ctx, '3', READER);   // Chief of kardiotest
  const member = await login(ctx, '2', READER);
  const upload = (cookie, departmentId) => {
    const form = new FormData();
    form.append('departmentId', departmentId);
    form.append('file', new File([new Uint8Array([1, 2, 3])], 'chief.webp', { type: 'image/webp' }));
    return worker.fetch(new Request('https://ems.test/api/department/public-page/chief-photo', { method: 'POST', headers: { Cookie: cookie, Origin: 'https://ems.test', 'Sec-Fetch-Site': 'same-origin' }, body: form }), ctx.env, { waitUntil() {} });
  };
  assert.equal((await upload(member, 'kardiotest')).status, 403, 'člen ne');
  assert.equal((await upload(chief, 'chirurgtest')).status, 403, 'cizí oddělení ne');
  const ok = await upload(chief, 'kardiotest');
  assert.equal(ok.status, 200, await ok.clone().text());
  const photo = (await ok.json()).chiefPhoto;
  assert.match(photo, /^\/media\/chief\//);
  const page = await (await publicGet(ctx, '/oddeleni/kardiotest')).text();
  assert.match(page, new RegExp(`class="ph-chief-photo" src="${photo}"`));
  assert.equal((await call(ctx, chief, 'DELETE', '/api/department/public-page/chief-photo', { departmentId: 'kardiotest' })).status, 200);
  assert.doesNotMatch(await (await publicGet(ctx, '/oddeleni/kardiotest')).text(), /ph-chief-photo/);
  assert.equal(stored.size, 0, 'stará fotka smazaná z úložiště');
});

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

test('aktualita: obrázek na náhledu i v článku — nahoře, nebo dole podle volby; jde odebrat', async () => {
  const ctx = makeEnv();
  const stored = new Map();
  ctx.env.DEPT_FILES = { async put(key, value) { stored.set(key, value); }, async get(key) { return stored.has(key) ? { body: stored.get(key), httpMetadata: { contentType: 'image/png' } } : null; }, async delete(key) { stored.delete(key); } };
  const admin = await login(ctx, '100', ADMIN);
  const visit = async (path) => (await worker.fetch(new Request(`https://ems.test${path}`), ctx.env, { waitUntil() {} })).text();
  const saved = (await call(ctx, admin, 'POST', '/api/newsroom', { title: 'Nová sanitka', body: 'Dnes jsme převzali **novou** sanitku.', action: 'publish', coverPosition: 'bottom' })).body;
  const form = new FormData();
  form.append('id', saved.id);
  form.append('file', new File([new Uint8Array([137, 80, 78, 71])], 'a.png', { type: 'image/png' }));
  const upload = await worker.fetch(new Request('https://ems.test/api/newsroom/cover', { method: 'POST', headers: { Cookie: admin, Origin: 'https://ems.test', 'Sec-Fetch-Site': 'same-origin' }, body: form }), ctx.env, { waitUntil() {} });
  assert.equal(upload.status, 200);
  let page = await visit(`/aktuality/${saved.slug}`);
  assert.match(page, /<figure class="ph-wrap ph-cover bottom">/);
  assert.ok(page.indexOf('<strong>novou') < page.indexOf('ph-cover bottom'), 'obrázek až pod textem');
  assert.match(await visit('/aktuality'), /<img src="\/media\/news\//, 'náhled má obrázek');
  await call(ctx, admin, 'POST', '/api/newsroom', { id: saved.id, title: 'Nová sanitka', body: 'Dnes jsme převzali **novou** sanitku.', action: 'publish', coverPosition: 'top' });
  page = await visit(`/aktuality/${saved.slug}`);
  assert.ok(page.indexOf('<figure class="ph-wrap ph-cover">') < page.indexOf('<strong>novou') && page.includes('<figure class="ph-wrap ph-cover">'), 'obrázek nad textem');
  assert.equal((await call(ctx, admin, 'DELETE', '/api/newsroom/cover', { id: saved.id })).status, 200);
  assert.doesNotMatch(await visit(`/aktuality/${saved.slug}`), /ph-cover/);
});

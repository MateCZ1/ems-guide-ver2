// "Zaměstnanci": per-member folders kept by the department's Chief.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, makeEnv, login, call, notificationsOf } from './support/real-worker.mjs';

const CHIEF = '730000000000000001';
const MEMBER = '730000000000000002';
const OTHER = '730000000000000003';

function r2() {
  const store = new Map();
  return {
    store,
    async put(key, value, options) { store.set(key, { body: new Uint8Array(value), httpMetadata: options?.httpMetadata || {} }); },
    async get(key) { return store.get(key) || null; },
    async delete(key) { store.delete(key); },
  };
}

test('složky zaměstnanců: chief píše poznámky a soubory, člen vidí jen sdílené ve své složce', async () => {
  const ctx = makeEnv();
  ctx.env.DEPT_FILES = r2();
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT INTO roster_departments (id, name, sort_order, created_at) VALUES ('surg', 'Chirurgie', 1, ?)").run(now);
  const member = ctx.db.prepare('INSERT OR REPLACE INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)');
  member.run(CHIEF, 'MD', 1, 'Chief Surgeon', now, now);
  member.run(MEMBER, 'MD', 2, 'Young Doctor', now, now);
  member.run(OTHER, 'MD', 3, 'Other Doctor', now, now);
  const link = ctx.db.prepare('INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES (?, ?, ?, ?)');
  link.run(CHIEF, 'surg', 1, now);
  link.run(MEMBER, 'surg', 0, now);
  link.run(OTHER, 'surg', 0, now);
  const chief = await login(ctx, CHIEF, READER);
  const reader = await login(ctx, MEMBER, READER);
  const other = await login(ctx, OTHER, READER);
  const note = (cookie, body) => call(ctx, cookie, 'POST', '/api/department/folder', { departmentId: 'surg', ...body });

  assert.equal((await note(reader, { discordId: MEMBER, title: 'X' })).status, 403);
  const secret = (await note(chief, { discordId: MEMBER, title: 'Pohovor', content: 'Slabší v anatomii.' })).body;
  const shared = (await note(chief, { discordId: MEMBER, title: 'Hodnocení za září', content: 'Výborná práce.', shared: true })).body;
  assert.match(notificationsOf(ctx, MEMBER).at(-1).message, /Hodnocení za září/);

  const form = new FormData();
  form.append('departmentId', 'surg');
  form.append('discordId', MEMBER);
  form.append('title', 'Certifikát ACLS');
  form.append('shared', '1');
  form.append('file', new File([new Uint8Array(10)], 'acls.pdf', { type: 'application/pdf' }));
  const uploaded = await worker.fetch(new Request('https://ems.test/api/department/folder/file', { method: 'POST', body: form, headers: { Cookie: chief, Origin: 'https://ems.test' } }), ctx.env, { waitUntil() {} });
  assert.equal(uploaded.status, 200);

  // size: a Chief up to 20 MB, a deputy with the "people" right up to 5 MB
  const sized = (cookie, megabytes) => {
    const big = new FormData();
    big.append('departmentId', 'surg');
    big.append('discordId', MEMBER);
    big.append('file', new File([new Uint8Array(megabytes * 1024 * 1024)], 'smernice.pdf', { type: 'application/pdf' }));
    return worker.fetch(new Request('https://ems.test/api/department/folder/file', { method: 'POST', body: big, headers: { Cookie: cookie, Origin: 'https://ems.test' } }), ctx.env, { waitUntil() {} });
  };
  const keysBefore = new Set(ctx.env.DEPT_FILES.store.keys());
  ctx.db.prepare("INSERT INTO department_deputies (department_id, discord_id, rights, appointed_at) VALUES ('surg', ?, '[\"people\"]', ?)").run(OTHER, now);
  assert.equal((await sized(chief, 15)).status, 200, 'Chief: 15 MB PDF projde');
  assert.equal((await sized(chief, 21)).status, 400, 'Chief: nad 20 MB ne');
  assert.equal((await sized(other, 6)).status, 400, 'zástupce: nad 5 MB ne');
  ctx.db.prepare("DELETE FROM department_member_items WHERE kind = 'file' AND title != 'Certifikát ACLS'").run();
  ctx.db.prepare("DELETE FROM department_deputies WHERE discord_id = ?").run(OTHER);
  for (const key of [...ctx.env.DEPT_FILES.store.keys()]) if (!keysBefore.has(key)) ctx.env.DEPT_FILES.store.delete(key);

  const chiefView = (await call(ctx, chief, 'GET', `/api/department/folder?departmentId=surg&discordId=${MEMBER}`)).body;
  assert.equal(chiefView.items.length, 3);
  const mine = (await call(ctx, reader, 'GET', '/api/department/folder?departmentId=surg')).body;
  assert.deepEqual(mine.items.map((item) => item.title).sort(), ['Certifikát ACLS', 'Hodnocení za září'], 'soukromá poznámka chiefa členovi zůstane skrytá');
  assert.equal((await call(ctx, other, 'GET', `/api/department/folder?departmentId=surg&discordId=${MEMBER}`)).status, 403, 'cizí složku nevidí');
  assert.equal((await call(ctx, reader, 'GET', '/api/department/folders?departmentId=surg')).status, 403);

  const file = mine.items.find((item) => item.kind === 'file');
  const get = (cookie) => worker.fetch(new Request(`https://ems.test${file.url}`, { headers: { Cookie: cookie } }), ctx.env, { waitUntil() {} });
  assert.equal((await get(reader)).status, 200);
  assert.equal((await get(other)).status, 403);

  // přehled chiefa i po odchodu člena z oddělení
  ctx.db.prepare("DELETE FROM roster_member_departments WHERE discord_id = ? AND department_id = 'surg'").run(MEMBER);
  const folders = (await call(ctx, chief, 'GET', '/api/department/folders?departmentId=surg')).body;
  assert.deepEqual(folders.former.map((f) => [f.fullName, f.items]), [['Young Doctor', 3]]);

  await note(chief, { id: secret.id, title: 'Pohovor', content: 'Zlepšil se.', shared: true });
  assert.equal((await call(ctx, chief, 'DELETE', '/api/department/folder', { departmentId: 'surg', id: shared.id })).status, 200);
  assert.equal((await call(ctx, chief, 'DELETE', '/api/department/folder', { departmentId: 'surg', id: mine.items.find((i) => i.kind === 'file').id })).status, 200);
  assert.equal(ctx.env.DEPT_FILES.store.size, 0, 'soubor zmizí i z úložiště');
});

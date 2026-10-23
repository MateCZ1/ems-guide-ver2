// Fotky zaměstnanců: nahraje si každý sám, vedení schválí; do schválení se
// neukazuje nikde. Against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';

const publicGet = async (ctx, path) => worker.fetch(new Request(`https://ems.test${path}`), ctx.env, { waitUntil() {} });
function fakeR2(ctx) {
  const stored = new Map();
  ctx.env.DEPT_FILES = {
    async put(key, value) { stored.set(key, value instanceof ArrayBuffer ? value : new Uint8Array(value).buffer); },
    async get(key) { return stored.has(key) ? { body: stored.get(key), httpMetadata: { contentType: 'image/webp' }, arrayBuffer: async () => stored.get(key) } : null; },
    async delete(key) { stored.delete(key); },
  };
  return stored;
}
const upload = async (ctx, cookie) => {
  const form = new FormData();
  form.append('file', new File([new Uint8Array([1, 2, 3])], 'photo.webp', { type: 'image/webp' }));
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent);
  try {
    return await worker.fetch(new Request('https://ems.test/api/staff-photos/me', { method: 'POST', headers: { Cookie: cookie, Origin: 'https://ems.test', 'Sec-Fetch-Site': 'same-origin' }, body: form }), ctx.env, { waitUntil() {} });
  } finally {
    globalThis.fetch = original;
  }
};

test('fotku si nahraje zaměstnanec, do schválení se neukazuje; po schválení je v horní liště i u vedoucího na webu', async () => {
  const ctx = makeEnv();
  const stored = fakeR2(ctx);
  const chief = await login(ctx, '3', READER);   // Chief of kardiotest
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await upload(ctx, chief)).status, 200);
  assert.ok([...stored.keys()].some((key) => key.startsWith('staff-pending/3/')), 'čekající fotka mimo veřejnou část');
  const mine = (await call(ctx, chief, 'GET', '/api/staff-photos/me')).body;
  assert.equal(mine.pending, true);
  assert.equal(mine.photoUrl, '');
  assert.doesNotMatch((await call(ctx, chief, 'GET', '/api/session')).body.user.avatarUrl || '', /\/media\//, 'v liště ještě ne');
  assert.doesNotMatch(await (await publicGet(ctx, '/oddeleni/kardiotest')).text(), /<img class="ph-team-lead-photo"/, 'na webu ještě ne');
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '100'").get(), 'vedení dostalo upozornění');
  assert.equal((await call(ctx, chief, 'GET', '/api/admin/staff-photos')).status, 403, 'schvaluje jen vedení');

  assert.equal((await call(ctx, admin, 'POST', '/api/admin/staff-photos/review', { discordId: '3', decision: 'approve' })).status, 200);
  const approved = (await call(ctx, chief, 'GET', '/api/staff-photos/me')).body;
  assert.match(approved.photoUrl, /^\/media\/staff\//);
  assert.equal((await call(ctx, chief, 'GET', '/api/session')).body.user.avatarUrl, approved.photoUrl, 'místo Discord avataru');
  assert.match(await (await publicGet(ctx, '/oddeleni/kardiotest')).text(), new RegExp(`class="ph-team-lead-photo" src="${approved.photoUrl}"`));
  assert.ok(![...stored.keys()].some((key) => key.startsWith('staff-pending/')), 'čekající soubor uklizen');

  // on "Vedení" by name (not picked from the roster) still gets the staff photo
  ctx.db.prepare("INSERT INTO public_leaders (id, name, title, sort_order, created_at) VALUES ('l1', 'Carla Chief', 'Primářka', 0, '2026-01-01')").run();
  assert.match(await (await publicGet(ctx, '/vedeni')).text(), new RegExp(`src="${approved.photoUrl}"`));

  // a new upload waits again; rejecting keeps the approved one
  await upload(ctx, chief);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/staff-photos/review', { discordId: '3', decision: 'reject', note: 'Není to postava.' })).status, 200);
  const after = (await call(ctx, chief, 'GET', '/api/staff-photos/me')).body;
  assert.equal(after.photoUrl, approved.photoUrl);
  assert.equal(after.rejectNote, 'Není to postava.');
  assert.equal(after.pending, false);
});

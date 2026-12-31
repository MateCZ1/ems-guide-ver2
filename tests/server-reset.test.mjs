// Nový herní server: jen majitel (OWNER_DISCORD_ID), fráze + kód z DM, záloha,
// odebrání přístupu všem kromě majitele, smazání záznamů ze hry, obsah a nastavení zůstává.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN, SUPER, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';
import { WIPE_TABLES, PARTIAL_TABLES, KEEP_TABLES, RESET_PHRASE } from '../server-reset.js';

function fakeR2() {
  const objects = new Map();
  return {
    objects,
    async put(key, value) { objects.set(key, typeof value === 'string' ? value : new TextDecoder().decode(value)); },
    async get(key) { return objects.has(key) ? { text: async () => objects.get(key) } : null; },
    async delete(keys) { for (const key of [].concat(keys)) objects.delete(key); },
    async list({ prefix = '' } = {}) { return { objects: [...objects.keys()].filter((key) => key.startsWith(prefix)).map((key) => ({ key, size: objects.get(key).length })), truncated: false }; },
  };
}

test('nový server: každá tabulka v databázi je zařazená (smazat / část / nechat)', () => {
  const ctx = makeEnv();
  const tables = ctx.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'").all().map((row) => row.name);
  const known = new Set([...WIPE_TABLES, ...Object.keys(PARTIAL_TABLES), ...KEEP_TABLES]);
  assert.deepEqual(tables.filter((name) => !known.has(name) && name !== 'd1_migrations'), [], 'nová tabulka? zařaď ji v server-reset.js');
});

test('nový server: jen majitel, dvojí potvrzení, záloha, přístup pryč, záznamy pryč, obsah zůstává', async () => {
  const ctx = makeEnv();
  globalThis.fetch = discordFetch(ctx.sent);
  ctx.env.DEPT_FILES = fakeR2();
  const boss = await login(ctx, '101', SUPER);
  const admin = await login(ctx, '100', ADMIN);
  // without the secret nobody (not even a super admin) sees it
  assert.equal((await call(ctx, boss, 'GET', '/api/owner/reset')).status, 404);
  ctx.env.OWNER_DISCORD_ID = '101';
  assert.equal((await call(ctx, admin, 'GET', '/api/owner/reset')).status, 404, 'jiný člověk ne');
  assert.equal((await call(ctx, boss, 'GET', '/api/session')).body.owner, true);
  assert.equal((await call(ctx, admin, 'GET', '/api/session')).body.owner, false);

  // some game records + some content
  const at = '2026-10-01T10:00:00.000Z';
  ctx.db.prepare("INSERT INTO duty_shifts (id, discord_id, member_name, started_at, ended_at, last_confirmed_at, created_at) VALUES ('s1', '2', 'Diego', ?, ?, ?, ?)").run(at, at, at, at);
  ctx.db.prepare("INSERT INTO staff_photos (discord_id, photo_key, approved_at, updated_at) VALUES ('2', 'staff/2.webp', ?, ?)").run(at, at);
  await ctx.env.DEPT_FILES.put('staff/2.webp', 'img');
  ctx.db.prepare("INSERT INTO price_sections (id, name, sort_order, created_at) VALUES ('ps', 'Ošetření', 0, ?)").run(at);
  ctx.db.prepare("UPDATE users SET daily_bonus_streak = 3, daily_bonus_best_streak = 9, daily_bonus_last_date = '2026-10-01', is_test_champion = 1").run();
  const usersBefore = ctx.db.prepare('SELECT COUNT(*) AS n FROM users').get().n;

  const info = (await call(ctx, boss, 'GET', '/api/owner/reset')).body;
  assert.deepEqual(info.unclassified, []);
  assert.equal(info.people, 4, 'všichni kromě majitele');

  // the code comes to the owner's DM
  assert.equal((await call(ctx, boss, 'POST', '/api/owner/reset/code', {})).status, 200);
  const dm = ctx.sent.find((message) => message.channel === 'dm-101' && /Kód pro nový herní server/.test(message.content));
  const code = dm.content.match(/(\d{6})/)[1];
  assert.equal((await call(ctx, boss, 'POST', '/api/owner/reset/start', { phrase: 'nový', code })).status, 400, 'špatná fráze');
  assert.equal((await call(ctx, boss, 'POST', '/api/owner/reset/start', { phrase: RESET_PHRASE, code: code === '000000' ? '111111' : '000000' })).status, 400, 'špatný kód');
  const started = await call(ctx, boss, 'POST', '/api/owner/reset/start', { phrase: RESET_PHRASE, code, label: 'FiveRP 2' });
  assert.equal(started.status, 200, JSON.stringify(started.body));
  let job = started.body.job;
  for (let i = 0; i < 100 && job.phase !== 'done'; i += 1) {
    const stepped = await call(ctx, boss, 'POST', '/api/owner/reset/step', {});
    assert.equal(stepped.status, 200, JSON.stringify(stepped.body));
    job = stepped.body.job;
  }
  assert.equal(job.phase, 'done');

  // backup made before anything was deleted
  const backup = ctx.env.DEPT_FILES.objects.get(`${job.backupPrefix}duty_shifts.json`);
  assert.equal(JSON.parse(backup).length, 1);
  assert.ok(ctx.env.DEPT_FILES.objects.has(`${job.backupPrefix}manifest.json`));
  // access taken away from everyone but the owner (web-access role 555)
  const removed = ctx.sent.filter((message) => message.roleChange && !message.roleChange.add && message.roleChange.role === '555').map((message) => message.roleChange.member).sort();
  assert.deepEqual(removed, ['100', '2', '3', '4']);
  // records gone, owner stays, content and accounts stay
  assert.deepEqual(ctx.db.prepare('SELECT discord_id FROM roster_members').all().map((row) => row.discord_id), ['101']);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM duty_shifts').get().n, 0);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM staff_photos').get().n, 0);
  assert.equal(ctx.env.DEPT_FILES.objects.has('staff/2.webp'), false, 'fotka smazaná i v úložišti');
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM price_sections').get().n, 1);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM users').get().n, usersBefore);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM users WHERE daily_bonus_streak > 0 OR daily_bonus_best_streak > 0 OR daily_bonus_last_date IS NOT NULL OR is_test_champion = 1').get().n, 0, 'tituly ze starého serveru pryč');
  assert.ok(ctx.db.prepare("SELECT 1 FROM activity_log WHERE action = 'server.reset'").get(), 'zápis v historii aktivit');
  assert.ok(ctx.sent.some((message) => message.channel === 'dm-101' && /připravený pro nový herní server/.test(message.content)));
  // can't step a finished job
  assert.equal((await call(ctx, boss, 'POST', '/api/owner/reset/step', {})).status, 400);
});

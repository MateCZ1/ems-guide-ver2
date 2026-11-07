// Hlasování v oznámení: hlasy z webu i z tlačítek na Discordu, jeden hlas na
// člověka (jde změnit), počty na tlačítkách, výsledky pro vedení, ukončení.
// Roster: 100 admin, 101 super admin, 2 Diego (EMT), 3 Carla (PM), 4 Olga (EMT).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';

const CHANNEL = '1500000000000000010';
const EMT = '1400000000000000001';

async function clicker(ctx) {
  const keys = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  ctx.env.DISCORD_PUBLIC_KEY = Buffer.from(new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey))).toString('hex');
  return async (userId, customId) => {
    const body = JSON.stringify({ type: 3, guild_id: '999', member: { user: { id: userId }, roles: [] }, data: { custom_id: customId } });
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = Buffer.from(await crypto.subtle.sign('Ed25519', keys.privateKey, new TextEncoder().encode(timestamp + body))).toString('hex');
    const original = globalThis.fetch;
    globalThis.fetch = discordFetch(ctx.sent);
    try {
      const response = await worker.fetch(new Request('https://ems.test/discord/interactions', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Signature-Ed25519': signature, 'X-Signature-Timestamp': timestamp }, body }), ctx.env);
      return response.json();
    } finally {
      globalThis.fetch = original;
    }
  };
}

const inDays = (days) => new Date(Date.now() + days * 86400000).toISOString();

test('hlasování: tlačítka na Discordu, hlas z webu i z Discordu, změna hlasu, výsledky a ukončení', async () => {
  const ctx = makeEnv();
  ctx.db.prepare("INSERT INTO bot_settings (event_key, enabled, target, mention_role) VALUES ('announcement_created', 1, ?, '')").run(CHANNEL);
  const boss = await login(ctx, '101', SUPER);
  const diego = await login(ctx, '2', READER);
  const olga = await login(ctx, '4', READER);

  const bad = await call(ctx, boss, 'POST', '/api/admin/announcements', { message: 'X', expiresAt: inDays(2), poll: { options: ['Ano', 'Ano'] } });
  assert.equal(bad.status, 400, 'dvě stejné možnosti nestačí');

  const made = await call(ctx, boss, 'POST', '/api/admin/announcements', { message: 'Chceme po vládě svolání kongresu komory?', expiresAt: inDays(2), poll: { options: ['Ano', 'Ne', 'Zdržuji se'] } });
  assert.equal(made.status, 200);
  const id = made.body.announcement.id;
  const post = ctx.sent.filter((m) => m.channel === CHANNEL).at(-1);
  assert.match(post.content, /Hlasování/);
  assert.deepEqual(post.components[0].components.map((b) => [b.label, b.custom_id]), [['Ano · 0', `poll:${id}:0`], ['Ne · 0', `poll:${id}:1`], ['Zdržuji se · 0', `poll:${id}:2`]]);

  // web: v pruhu nahoře, dokud nehlasuje
  assert.deepEqual((await call(ctx, diego, 'GET', '/api/pending')).body.polls.map((p) => p.options), [['Ano', 'Ne', 'Zdržuji se']]);
  let bell = (await call(ctx, diego, 'GET', '/api/notifications')).body.entries.find((e) => e.poll);
  assert.equal(bell.poll.counts, null, 'počty až po hlasování');
  assert.equal((await call(ctx, diego, 'POST', '/api/announcements/vote', { id, option: 0 })).status, 200);
  assert.deepEqual((await call(ctx, diego, 'GET', '/api/pending')).body.polls, []);
  bell = (await call(ctx, diego, 'GET', '/api/notifications')).body.entries.find((e) => e.poll);
  assert.equal(bell.poll.myVote, 0);
  assert.deepEqual(bell.poll.counts, [1, 0, 0]);
  const edit = ctx.sent.filter((m) => m.edit).at(-1);
  assert.equal(edit.components[0].components[0].label, 'Ano · 1', 'tlačítka na Discordu ukazují počty');

  // Discord: Olga hlasuje tlačítkem, pak hlas změní
  const click = await clicker(ctx);
  let reply = await click('4', `poll:${id}:1`);
  assert.equal(reply.data.flags, 64);
  assert.match(reply.data.content, /Tvůj hlas: \*\*Ne\*\*/);
  reply = await click('4', `poll:${id}:2`);
  assert.match(reply.data.content, /Zdržuji se/);
  // cizí člověk mimo personál
  reply = await click('555000111', `poll:${id}:0`);
  assert.match(reply.data.content, /aktivní zaměstnanci/);

  let admin = (await call(ctx, boss, 'GET', '/api/admin/announcements')).body.announcements.find((a) => a.id === id);
  assert.deepEqual(admin.poll.counts, [1, 0, 1]);
  assert.equal(admin.poll.total, 2);
  assert.deepEqual(admin.poll.voters, [['Diego Ramirez'], [], ['Olga Outsider']]);
  assert.ok(admin.poll.notVoted.some((label) => /Carla/.test(label)));
  assert.equal((await call(ctx, diego, 'POST', '/api/admin/announcements/poll-close', { id })).status, 403);

  // ukončení: na Discordu výsledek místo tlačítek, hlasovat už nejde
  assert.equal((await call(ctx, boss, 'POST', '/api/admin/announcements/poll-close', { id })).status, 200);
  const final = ctx.sent.filter((m) => m.edit).at(-1);
  assert.deepEqual(final.components, []);
  assert.match(final.content, /Hlasování skončilo.*Ano: \*\*1\*\*.*Zdržuji se: \*\*1\*\*/);
  assert.doesNotMatch(final.content, /klikni na jednu z možností/);
  assert.equal((await call(ctx, olga, 'POST', '/api/announcements/vote', { id, option: 0 })).status, 409);
  reply = await click('2', `poll:${id}:1`);
  assert.equal(reply.type, 7, 'pozdní klik jen přepíše zprávu na výsledek');
  assert.deepEqual(reply.data.components, []);

  // „Ukončit teď“ u oznámení s hlasováním ho nesmaže — výsledek zůstane
  assert.equal((await call(ctx, boss, 'DELETE', '/api/admin/announcements', { id })).status, 200);
  admin = (await call(ctx, boss, 'GET', '/api/admin/announcements')).body.announcements.find((a) => a.id === id);
  assert.equal(admin.active, false);
  assert.deepEqual(admin.poll.counts, [1, 0, 1]);
});

test('hlasování: jen pro koho je oznámení; tajné bez jmen; skryté oznámení bez tlačítek', async () => {
  const ctx = makeEnv();
  ctx.db.prepare("INSERT INTO bot_settings (event_key, enabled, target, mention_role) VALUES ('announcement_created', 1, ?, '')").run(CHANNEL);
  const boss = await login(ctx, '101', SUPER);
  await call(ctx, boss, 'POST', '/api/admin/bot-settings', { rankRoles: { EMT } });
  const carla = await login(ctx, '3', READER);
  const diego = await login(ctx, '2', READER);
  const made = await call(ctx, boss, 'POST', '/api/admin/announcements', { message: 'Pro EMT', expiresAt: inDays(1), poll: { options: ['A', 'B'], anonymous: true }, discordPing: { send: true, roles: [EMT], hideText: true } });
  assert.equal(made.status, 200);
  const id = made.body.announcement.id;
  assert.equal(ctx.sent.filter((m) => m.channel === CHANNEL).at(-1)?.components ?? null, null, 'skrytý text = žádná tlačítka');
  assert.deepEqual((await call(ctx, carla, 'GET', '/api/pending')).body.polls, [], 'Carla není EMT');
  assert.equal((await call(ctx, carla, 'POST', '/api/announcements/vote', { id, option: 0 })).status, 400);
  assert.equal((await call(ctx, diego, 'POST', '/api/announcements/vote', { id, option: 1 })).status, 200);
  const admin = (await call(ctx, boss, 'GET', '/api/admin/announcements')).body.announcements.find((a) => a.id === id);
  assert.equal(admin.poll.voters, null, 'tajné: žádná jména');
  assert.deepEqual(admin.poll.counts, [0, 1]);
});

// Zpráva s tlačítkem pro roli na oznamovacím serveru: super admin ji pošle,
// kliknutí přijde na /discord/interactions a bot roli hned přidá (nebo odebere).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { ADMIN, SUPER, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';

const CHANNEL = '1200000000000000901';
const ROLE = '1400000000000000001';

async function clicker(ctx) {
  const keys = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  ctx.env.DISCORD_PUBLIC_KEY = Buffer.from(new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey))).toString('hex');
  return async (payload) => {
    const body = JSON.stringify(payload);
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

test('tlačítko pro roli: jen super admin ho pošle; klik roli přidá, podruhé řekne, že ji už má; odebrání jde, když je zapnuté', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const superAdmin = await login(ctx, '101', SUPER);
  const payload = { channelId: CHANNEL, roleId: ROLE, text: 'Vítej! Klikni a získáš přístup.', label: 'Chci oznámení', removable: true };
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/role-button', payload)).status, 403);
  const sent = await call(ctx, superAdmin, 'POST', '/api/admin/role-button', payload);
  assert.equal(sent.status, 200);
  const post = ctx.sent.find((m) => m.channel === CHANNEL && /Vítej/.test(m.content));
  assert.deepEqual(post.components[0].components.map((b) => [b.label, b.custom_id]), [['Chci oznámení', 'role_button:give'], ['Odebrat roli', 'role_button:remove']]);
  assert.equal((await call(ctx, superAdmin, 'GET', '/api/admin/bot-settings')).body.roleButton.messageId, sent.body.roleButton.messageId);

  const click = await clicker(ctx);
  const give = await click({ type: 3, guild_id: '999', member: { user: { id: '555000111' }, roles: [] }, data: { custom_id: 'role_button:give' } });
  assert.equal(give.data.flags, 64, 'vidí jen ten, kdo klikl');
  assert.match(give.data.content, /máš roli/);
  assert.ok(ctx.sent.some((m) => m.roleChange && m.roleChange.member === '555000111' && m.roleChange.role === ROLE && m.roleChange.add));
  const again = await click({ type: 3, guild_id: '999', member: { user: { id: '555000111' }, roles: [ROLE] }, data: { custom_id: 'role_button:give' } });
  assert.match(again.data.content, /už máš/);
  const remove = await click({ type: 3, guild_id: '999', member: { user: { id: '555000111' }, roles: [ROLE] }, data: { custom_id: 'role_button:remove' } });
  assert.match(remove.data.content, /odebrali/);
  assert.ok(ctx.sent.some((m) => m.roleChange && m.roleChange.member === '555000111' && !m.roleChange.add));
  const elsewhere = await click({ type: 3, guild_id: '123456789', member: { user: { id: '555000111' }, roles: [] }, data: { custom_id: 'role_button:give' } });
  assert.match(elsewhere.data.content, /nefunguje/, 'jiný server ne');

  assert.equal((await call(ctx, superAdmin, 'DELETE', '/api/admin/role-button', {})).status, 200);
  const gone = await click({ type: 3, guild_id: '999', member: { user: { id: '555000111' }, roles: [] }, data: { custom_id: 'role_button:give' } });
  assert.match(gone.data.content, /nefunguje/);
});

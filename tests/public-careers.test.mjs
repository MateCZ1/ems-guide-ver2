// Kariéra po přihlášení online ID (nikam se nikdo automaticky nepřidává): ID
// požadavku, správce pošle pozvánku na pohovor do soukromé zprávy (dojde, když
// se uchazeč sám připojil na server s oznámeními) a uchazeč termín potvrdí nebo
// si tlačítkem řekne o jiný. Against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';

const APPLICANT = '777000111222333';

async function visit(ctx, path, { method = 'GET', form = null, cookie = '' } = {}) {
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent);
  try {
    const response = await worker.fetch(new Request(`https://ems.test${path}`, {
      method,
      headers: { ...(cookie ? { Cookie: cookie } : {}), ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://ems.test' } : {}) },
      body: form ? new URLSearchParams(form).toString() : undefined,
      redirect: 'manual',
    }), ctx.env);
    return { status: response.status, text: await response.text(), headers: response.headers };
  } finally {
    globalThis.fetch = original;
  }
}
async function submit(ctx, path, fields, cookie) {
  const page = await visit(ctx, path, { cookie });
  const token = page.text.match(/name="t" value="([^"]+)"/)[1];
  const realNow = Date.now;
  Date.now = () => realNow() + 10000;
  try {
    return await visit(ctx, path, { method: 'POST', form: { ...fields, t: token, website: '' }, cookie });
  } finally {
    Date.now = realNow;
  }
}
async function applicantLogin(ctx) {
  const start = await visit(ctx, '/prihlaseni?next=%2Fkariera');
  const target = new URL(start.headers.get('location'));
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const joins = [];
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent, async (url, init) => {
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'user-token' });
    if (url.endsWith('/users/@me')) return Response.json({ id: APPLICANT, username: 'lucie.d', global_name: 'Lucie' });
    if (url.includes('/members/') && init?.method === 'PUT') { joins.push(url); return new Response(null, { status: 201 }); }
    return null;
  });
  try {
    const callback = await worker.fetch(new Request(`https://ems.test/auth/callback?code=x&state=${encodeURIComponent(target.searchParams.get('state'))}`, { headers: { Cookie: stateCookie } }), ctx.env);
    assert.equal(callback.headers.get('location'), '/kariera');
    return { scope: target.searchParams.get('scope'), joins, cookie: callback.headers.getSetCookie().find((v) => v.startsWith('ems_visitor=')).split(';')[0] };
  } finally {
    globalThis.fetch = original;
  }
}
async function interactions(ctx) {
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
const APPLY = { name: 'Lucie Dvořáková', age: '27', motivation: 'Pracovala jsem jako sestra a chci k záchranné službě.' };

test('Kariéra: bez přihlášení jen výzva k přihlášení online ID; přihlášení nikam nepřidává, přihláška má ID požadavku', async () => {
  const ctx = makeEnv();
  const gate = await visit(ctx, '/kariera');
  assert.match(gate.text, /Přihlásit se online ID/);
  assert.doesNotMatch(gate.text, /Discord/, 'veřejná stránka Discord nezmiňuje');
  assert.doesNotMatch(gate.text, /name="motivation"/);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM public_applications').get().n, 0);

  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/public/settings', { notify_invite: 'https://evil.example/x' })).status, 400, 'jen pozvánka');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/public/settings', { notify_invite: 'https://discord.gg/pillbox' })).status, 200);
  const { scope, joins, cookie } = await applicantLogin(ctx);
  assert.equal(scope, 'identify');
  assert.equal(joins.length, 0, 'nikoho nikam nepřidáváme');

  const form = await visit(ctx, '/kariera', { cookie });
  assert.match(form.text, /data-notify/);
  assert.match(form.text, /id="ph-notify"/);
  assert.match(form.text, /https:\/\/discord\.gg\/pillbox/, 'okno nabízí připojení');
  assert.match(form.text, /ID požadavku/);
  const sent = await submit(ctx, '/kariera', APPLY, cookie);
  assert.match(sent.text, /Přihláška odeslána/);
  const row = ctx.db.prepare('SELECT * FROM public_applications').get();
  assert.match(sent.text, new RegExp(row.code));
  assert.match((await visit(ctx, `/stav?kod=${row.code}`)).text, /Přihláška/);
  assert.equal(row.discord_id, APPLICANT);
  assert.equal(row.discord, 'lucie.d');
  // one open application at a time
  const again = await visit(ctx, '/kariera', { cookie });
  assert.match(again.text, /Přihlášku už máte podanou/);
  assert.match(again.text, /Vaše přihlášky/);
  await submit(ctx, '/kariera', APPLY, await login(ctx, '4', READER));
  assert.equal(ctx.db.prepare(`SELECT COUNT(*) AS n FROM public_applications WHERE discord_id = '${APPLICANT}'`).get().n, 1);
});

test('pozvánka na pohovor: bot pošle DM s tlačítky, uchazeč potvrdí nebo si řekne o jiný termín, správci se to dozví', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const { cookie } = await applicantLogin(ctx);
  await submit(ctx, '/kariera', APPLY, cookie);
  const { id } = ctx.db.prepare('SELECT id FROM public_applications').get();

  assert.equal((await call(ctx, admin, 'POST', '/api/admin/public/applications', { id, status: 'interview', sendDm: true })).status, 400, 'bez termínu ne');
  const invited = await call(ctx, admin, 'POST', '/api/admin/public/applications', { id, status: 'interview', interviewAt: '2026-10-23T18:00', interviewPlace: 'recepce Pillbox Hill', reply: 'Vezměte si občanku.', sendDm: true });
  assert.equal(invited.status, 200);
  assert.equal(invited.body.dm.ok, true);
  const dm = ctx.sent.find((m) => m.channel === `dm-${APPLICANT}`);
  assert.match(dm.content, /pozvánka na pohovor/);
  assert.match(dm.content, /pátek 23\. října v 18:00/);
  assert.match(dm.content, /Vezměte si občanku/);
  assert.match(dm.content, /ID požadavku \*\*[A-Z0-9]{4}-[A-Z0-9]{4}\*\*/);
  const buttons = dm.components[0].components.map((b) => b.custom_id);
  assert.deepEqual(buttons, [`interview:ok:${id}`, `interview:other:${id}`]);
  assert.match((await visit(ctx, '/kariera', { cookie })).text, /Pohovor:<\/b> pátek 23\. října v 18:00, recepce Pillbox Hill/);

  const click = await interactions(ctx);
  const message = { content: dm.content };
  const stranger = await click({ type: 3, user: { id: '999999999999' }, message, data: { custom_id: `interview:ok:${id}` } });
  assert.match(stranger.data.content, /už neplatí/);
  const ok = await click({ type: 3, user: { id: APPLICANT }, message, data: { custom_id: `interview:ok:${id}` } });
  assert.equal(ok.type, 7);
  assert.match(ok.data.content, /Termín jste potvrdili/);
  assert.deepEqual(ok.data.components, []);
  assert.equal(ctx.db.prepare('SELECT interview_response FROM public_applications').get().interview_response, 'confirmed');
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '100' AND message LIKE '%potvrdil%'").get());

  const modal = await click({ type: 3, user: { id: APPLICANT }, message, data: { custom_id: `interview:other:${id}` } });
  assert.equal(modal.type, 9);
  const other = await click({ type: 5, user: { id: APPLICANT }, message, data: { custom_id: `interview:note:${id}`, components: [{ type: 1, components: [{ type: 4, custom_id: 'times', value: 'čtvrtek po 19:00' }] }] } });
  assert.match(other.data.content, /jiný termín:\*\* čtvrtek po 19:00/);
  const list = (await call(ctx, admin, 'GET', '/api/admin/public/applications')).body.items[0];
  assert.equal(list.interviewResponse, 'reschedule');
  assert.equal(list.interviewResponseNote, 'čtvrtek po 19:00');
  // a new date clears the old answer
  await call(ctx, admin, 'POST', '/api/admin/public/applications', { id, status: 'interview', interviewAt: '2026-10-22T19:30', sendDm: true });
  assert.equal(ctx.db.prepare('SELECT interview_response FROM public_applications').get().interview_response, null);
  // accepted with a message
  await call(ctx, admin, 'POST', '/api/admin/public/applications', { id, status: 'accepted', reply: 'Vítejte v týmu!', sendDm: true });
  assert.ok(ctx.sent.some((m) => m.channel === `dm-${APPLICANT}` && /Přijat\/a/.test(m.content) && /Vítejte v týmu/.test(m.content)));
});

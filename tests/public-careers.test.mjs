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

test('pozvánka na pohovor: až 3 termíny, uchazeč jeden vybere (tlačítkem i na webu) a pohovor se zapíše do kalendáře; správci se to dozví', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const { cookie } = await applicantLogin(ctx);
  await submit(ctx, '/kariera', APPLY, cookie);
  const { id, code } = ctx.db.prepare('SELECT id, code FROM public_applications').get();
  const day = (offset) => new Date(Date.now() + offset * 86400e3).toISOString().slice(0, 10);
  const slots = [`${day(2)}T18:00`, `${day(3)}T19:30`, `${day(4)}T17:00`];

  assert.equal((await call(ctx, admin, 'POST', '/api/admin/public/applications', { id, status: 'interview', sendDm: true })).status, 400, 'bez termínu ne');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/public/applications', { id, status: 'interview', slots: ['2020-01-01T10:00'], sendDm: true })).status, 400, 'ne v minulosti');
  const invited = await call(ctx, admin, 'POST', '/api/admin/public/applications', { id, status: 'interview', slots, interviewPlace: 'recepce Pillbox Hill', reply: 'Vezměte si občanku.', sendDm: true });
  assert.equal(invited.status, 200, JSON.stringify(invited.body));
  assert.equal(invited.body.dm.ok, true);
  const dm = ctx.sent.find((m) => m.channel === `dm-${APPLICANT}`);
  assert.match(dm.content, /pozvánka na pohovor/);
  assert.match(dm.content, /Vyberte prosím jeden z termínů/);
  assert.match(dm.content, /recepce Pillbox Hill/);
  assert.match(dm.content, /Vezměte si občanku/);
  const buttons = dm.components[0].components.map((b) => b.custom_id);
  assert.deepEqual(buttons, [`interview:pick:${id}:0`, `interview:pick:${id}:1`, `interview:pick:${id}:2`, `interview:other:${id}`]);
  assert.match((await visit(ctx, '/kariera', { cookie })).text, /vyberte jeden/);
  assert.match((await visit(ctx, `/stav?kod=${code}`)).text, /Vyberte termín pohovoru/);

  const click = await interactions(ctx);
  const message = { content: dm.content };
  const stranger = await click({ type: 3, user: { id: '999999999999' }, message, data: { custom_id: `interview:pick:${id}:1` } });
  assert.match(stranger.data.content, /už neplatí/);
  // none fits → leadership hears what would
  const modal = await click({ type: 3, user: { id: APPLICANT }, message, data: { custom_id: `interview:other:${id}` } });
  assert.equal(modal.type, 9);
  const other = await click({ type: 5, user: { id: APPLICANT }, message, data: { custom_id: `interview:note:${id}`, components: [{ type: 1, components: [{ type: 4, custom_id: 'times', value: 'čtvrtek po 19:00' }] }] } });
  assert.match(other.data.content, /termíny nehodí/);
  let list = (await call(ctx, admin, 'GET', '/api/admin/public/applications')).body.items[0];
  assert.equal(list.interviewResponse, 'reschedule');
  assert.equal(list.interviewResponseNote, 'čtvrtek po 19:00');
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '100' AND message LIKE '%nemůže%'").get());

  // new slots clear the old answer; the applicant picks the second one
  await call(ctx, admin, 'POST', '/api/admin/public/applications', { id, status: 'interview', slots: slots.slice(1), interviewPlace: 'recepce Pillbox Hill', sendDm: true });
  assert.equal(ctx.db.prepare('SELECT interview_response FROM public_applications').get().interview_response, null);
  const picked = await click({ type: 3, user: { id: APPLICANT }, message, data: { custom_id: `interview:pick:${id}:1` } });
  assert.equal(picked.type, 7);
  assert.match(picked.data.content, /Termín pohovoru je domluvený/);
  assert.deepEqual(picked.data.components, []);
  const row = ctx.db.prepare('SELECT interview_at, interview_response, interview_event_id FROM public_applications').get();
  assert.equal(row.interview_at, slots[2]);
  assert.equal(row.interview_response, 'confirmed');
  const event = ctx.db.prepare('SELECT title, created_by_id FROM calendar_events WHERE id = ?').get(row.interview_event_id);
  assert.match(event.title, /^Pohovor: /);
  assert.equal(event.created_by_id, '100', 'v kalendáři toho, kdo termíny navrhl');
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '100' AND message LIKE '%vybral%'").get());
  list = (await call(ctx, admin, 'GET', '/api/admin/public/applications')).body.items[0];
  assert.equal(list.interviewAt, slots[2]);
  assert.match((await visit(ctx, `/stav?kod=${code}`)).text, /Termín je domluvený/);
  const again = await click({ type: 3, user: { id: APPLICANT }, message, data: { custom_id: `interview:pick:${id}:0` } });
  assert.match(again.data.content, /je domluvený/, 'druhý výběr už nic nemění');
  assert.equal(ctx.db.prepare('SELECT interview_at FROM public_applications').get().interview_at, slots[2]);

  // accepted with a message
  await call(ctx, admin, 'POST', '/api/admin/public/applications', { id, status: 'accepted', reply: 'Vítejte v týmu!', slots: [slots[2]], sendDm: true });
  assert.ok(ctx.sent.some((m) => m.channel === `dm-${APPLICANT}` && /Přijat\/a/.test(m.content) && /Vítejte v týmu/.test(m.content)));
});

test('termín pohovoru jde vybrat i na webu pod ID přihlášky', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const { cookie } = await applicantLogin(ctx);
  await submit(ctx, '/kariera', APPLY, cookie);
  const { id, code } = ctx.db.prepare('SELECT id, code FROM public_applications').get();
  const slot = `${new Date(Date.now() + 2 * 86400e3).toISOString().slice(0, 10)}T18:00`;
  await call(ctx, admin, 'POST', '/api/admin/public/applications', { id, status: 'interview', slots: [slot] });
  const page = await visit(ctx, `/stav?kod=${code}`);
  const token = page.text.match(/name="t" value="([^"]+)"/)?.[1];
  assert.ok(token, 'formulář výběru termínu');
  const realNow = Date.now;
  Date.now = () => realNow() + 10000;
  try {
    const sent = await visit(ctx, '/stav/termin', { method: 'POST', form: { kod: code, slot: '0', t: token, website: '' } });
    assert.equal(sent.status, 303);
  } finally {
    Date.now = realNow;
  }
  assert.equal(ctx.db.prepare('SELECT interview_at FROM public_applications').get().interview_at, slot);
});

test('pozvánka na pohovor ze šablony: celý dopis nahradí pozdrav bota, termíny se připojí pod něj', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const { cookie } = await applicantLogin(ctx);
  await submit(ctx, '/kariera', APPLY, cookie);
  const { id } = ctx.db.prepare('SELECT id FROM public_applications').get();
  const day = (offset) => new Date(Date.now() + offset * 86400e3).toISOString().slice(0, 10);
  const letter = 'Dobrý den,\n\nděkujeme Vám za zájem o práci v Pillbox Hill Medical Center.\n\nS pozdravem\nEmily Admin';
  const invited = await call(ctx, admin, 'POST', '/api/admin/public/applications', { id, status: 'interview', slots: [`${day(2)}T18:00`], reply: letter, sendDm: true });
  assert.equal(invited.status, 200, JSON.stringify(invited.body));
  const dm = ctx.sent.find((m) => m.channel === `dm-${APPLICANT}`);
  assert.doesNotMatch(dm.content, /děkujeme za vaši přihlášku/, 'bez druhého pozdravu od bota');
  assert.match(dm.content, /Dobrý den,\n\nděkujeme Vám[\s\S]*S pozdravem\nEmily Admin\n\n\*\*Vyberte prosím jeden z termínů:\*\*\n1️⃣/);
});

// Formuláře oddělení na veřejném webu (např. žádost o psychotesty): Chief ho
// zveřejní, návštěvník se přihlásí Discordem (jen identita), vyplní ho a záznam
// přijde oddělení do intranetu + do Discordu s označením role oddělení.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';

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
// a visitor signs in on the public site: identify only, no server membership needed
async function visitorLogin(ctx, path, id, username) {
  const start = await visit(ctx, `/prihlaseni?next=${encodeURIComponent(path)}`);
  assert.equal(start.status, 302);
  const target = new URL(start.headers.get('location'));
  assert.equal(target.searchParams.get('scope'), 'identify');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const original = globalThis.fetch;
  const asked = [];
  globalThis.fetch = discordFetch(ctx.sent, async (url) => {
    asked.push(url);
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'token' });
    if (url.endsWith('/users/@me')) return Response.json({ id, username, global_name: 'Jana Nováková' });
    return null;
  });
  try {
    const callback = await worker.fetch(new Request(`https://ems.test/auth/callback?code=x&state=${encodeURIComponent(target.searchParams.get('state'))}`, { headers: { Cookie: stateCookie } }), ctx.env);
    assert.equal(callback.headers.get('location'), path);
    assert.ok(!asked.some((url) => url.includes('/guilds/')), 'na servery se neptá');
    assert.ok(!callback.headers.getSetCookie().some((v) => v.startsWith('ems_session=')), 'žádný přístup do intranetu');
    return callback.headers.getSetCookie().find((v) => v.startsWith('ems_visitor=')).split(';')[0];
  } finally {
    globalThis.fetch = original;
  }
}
const FIELDS = [
  { type: 'select', label: 'Druh psychotestu', required: true, options: ['Letecký průkaz', 'Zbrojní průkaz'] },
  { type: 'text', label: 'Jméno a příjmení', required: true },
  { type: 'checkbox', label: 'Souhlasím se zpracováním údajů', required: true },
];

async function publicForm(ctx) {
  ctx.db.prepare("UPDATE roster_departments SET discord_role_id = '1500000000000000001' WHERE id = 'kardiotest'").run();
  ctx.db.prepare("INSERT INTO bot_settings (event_key, enabled, target, mention_role) VALUES ('public_form', 1, '1500000000000000010', '')").run();
  const chief = await login(ctx, '3', READER);
  const saved = await call(ctx, chief, 'POST', '/api/department/forms', { departmentId: 'kardiotest', title: 'Žádost o psychotesty', description: 'interní popis', fields: FIELDS, public: true, publicIntro: 'Psychotesty pro letecký a zbrojní průkaz.' });
  assert.equal(saved.status, 200);
  return { chief, formId: saved.body.id };
}

test('Chief zveřejní formulář: je na stránce oddělení, vyplnit jde až po přihlášení Discordem', async () => {
  const ctx = makeEnv();
  const { formId } = await publicForm(ctx);
  const list = await visit(ctx, '/oddeleni');
  assert.match(list.text, /Podat žádost online/);
  const detail = await visit(ctx, '/oddeleni/kardiotest');
  assert.equal(detail.status, 200);
  assert.match(detail.text, /Žádost o psychotesty/);
  assert.match(detail.text, new RegExp(`/formular/${formId}`));
  const gate = await visit(ctx, `/formular/${formId}`);
  assert.equal(gate.status, 200);
  assert.match(gate.text, /Přihlásit se přes Discord/);
  assert.doesNotMatch(gate.text, /name="f_/, 'bez přihlášení žádná pole');
  assert.match(gate.headers.get('cache-control'), /no-store/);
  // without a login a POST saves nothing
  await visit(ctx, `/formular/${formId}`, { method: 'POST', form: { f_f1: 'Letecký průkaz' } });
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM department_form_entries').get().n, 0);
  // a form that is not public is not on the web
  const chief = await login(ctx, '3', READER);
  const hidden = await call(ctx, chief, 'POST', '/api/department/forms', { departmentId: 'kardiotest', title: 'Interní protokol', fields: FIELDS });
  assert.equal((await visit(ctx, `/formular/${hidden.body.id}`)).status, 404);
  assert.equal((await visit(ctx, '/formular/neexistuje')).status, 404);
});

test('návštěvník vyplní žádost: přijde oddělení, Chiefovi do zvonečku a do Discordu s rolí oddělení; stav vidí na webu', async () => {
  const ctx = makeEnv();
  const { chief, formId } = await publicForm(ctx);
  const path = `/formular/${formId}`;
  const visitor = await visitorLogin(ctx, path, '777000111222333', 'jana.n');
  const form = await visit(ctx, path, { cookie: visitor });
  assert.match(form.text, /jana\.n/);
  const fieldNames = [...form.text.matchAll(/name="(f_[a-z0-9_]+)"/g)].map((m) => m[1]);
  assert.equal(fieldNames.length, 3);

  const missing = await submit(ctx, path, { [fieldNames[0]]: 'Letecký průkaz' }, visitor);
  assert.equal(missing.status, 400);
  assert.match(missing.text, /Vyplňte prosím/);

  const sent = await submit(ctx, path, { [fieldNames[0]]: 'Zbrojní průkaz', [fieldNames[1]]: 'Jana Nováková', [fieldNames[2]]: 'on' }, visitor);
  assert.equal(sent.status, 200);
  assert.match(sent.text, /Žádost odeslána/);
  const entry = ctx.db.prepare('SELECT * FROM department_form_entries').get();
  assert.equal(entry.source, 'public');
  assert.equal(entry.author_id, '777000111222333');
  assert.equal(entry.author_contact, 'jana.n');
  assert.equal(entry.department_id, 'kardiotest');
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '3' AND kind = 'department_form'").get(), 'Chief má zvoneček');
  const post = ctx.sent.find((m) => m.channel === '1500000000000000010');
  assert.ok(post, 'zpráva v kanálu');
  assert.match(post.content, /<@&1500000000000000001>/);
  assert.match(post.content, /Žádost o psychotesty/);
  assert.deepEqual(post.roles, ['1500000000000000001']);

  // the department sees it in its Formuláře
  const entries = (await call(ctx, chief, 'GET', '/api/department/form-entries?departmentId=kardiotest')).body.entries;
  assert.equal(entries[0].source, 'public');
  assert.equal(entries[0].answers[entries[0].fields[0].key], 'Zbrojní průkaz');
  assert.equal((await call(ctx, chief, 'POST', '/api/department/form-entries/review', { departmentId: 'kardiotest', id: entry.id, status: 'checked', note: 'Termín: pátek 18:00 v Pillboxu.' })).status, 200);
  const status = await visit(ctx, path, { cookie: visitor });
  assert.match(status.text, /Vyřízena/);
  assert.match(status.text, /Termín: pátek 18:00/);
  // other visitors don't see it
  const other = await visitorLogin(ctx, path, '888000111222333', 'cizi');
  assert.doesNotMatch((await visit(ctx, path, { cookie: other })).text, /Termín: pátek/);
});

test('nevyřízených žádostí od jednoho člověka je nejvýš pár; zaměstnanec vyplní i se svým přihlášením do intranetu', async () => {
  const ctx = makeEnv();
  const { formId } = await publicForm(ctx);
  const path = `/formular/${formId}`;
  const visitor = await visitorLogin(ctx, path, '777000111222333', 'jana.n');
  const names = [...(await visit(ctx, path, { cookie: visitor })).text.matchAll(/name="(f_[a-z0-9_]+)"/g)].map((m) => m[1]);
  const answers = { [names[0]]: 'Letecký průkaz', [names[1]]: 'Jana', [names[2]]: 'on' };
  for (let i = 0; i < 3; i += 1) assert.match((await submit(ctx, path, answers, visitor)).text, /Žádost odeslána/);
  const fourth = await submit(ctx, path, answers, visitor);
  assert.match(fourth.text, /nevyřízených žádostí/);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM department_form_entries').get().n, 3);

  const diego = await login(ctx, '2', READER);
  assert.match((await submit(ctx, path, answers, diego)).text, /Žádost odeslána/);
  assert.equal(ctx.db.prepare("SELECT author_name FROM department_form_entries WHERE author_id = '2'").get().author_name, 'EMT-1 Diego Ramirez');
});

test('přihlášení návštěvníka vrací jen na stránky formulářů a oddělení', async () => {
  const ctx = makeEnv();
  const start = await visit(ctx, '/prihlaseni?next=https://zlo.example/');
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const payload = JSON.parse(Buffer.from(state.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
  assert.equal(payload.returnTo, '/');
  const out = await visit(ctx, '/odhlaseni?next=//zlo.example');
  assert.equal(out.headers.get('location'), '/');
  assert.ok(out.headers.getSetCookie().some((v) => v.startsWith('ems_visitor=;')));
});

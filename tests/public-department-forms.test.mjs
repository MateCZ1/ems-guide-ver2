// Veřejné formuláře oddělení (např. žádost o psychotesty), stavěné jako formulář
// Google a oddělené od interních Formulářů: Chief ho zveřejní, návštěvník se
// přihlásí online ID (jen identita), vyplní ho a odpověď přijde oddělení do
// intranetu + do Discordu s označením role oddělení; odesílatel dostane ID požadavku.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';

async function visit(ctx, path, { method = 'GET', form = null, cookie = '' } = {}) {
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent);
  try {
    const response = await worker.fetch(new Request(`https://ems.test${path}`, {
      method,
      headers: { ...(cookie ? { Cookie: cookie } : {}), ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://ems.test' } : {}) },
      body: form ? new URLSearchParams(Object.entries(form).flatMap(([key, value]) => (Array.isArray(value) ? value.map((item) => [key, item]) : [[key, value]]))).toString() : undefined,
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
const QUESTIONS = [
  { id: 'druh', type: 'radio', title: 'Druh psychotestu', required: true, options: ['Letecký průkaz', 'Zbrojní průkaz'], other: true },
  { id: 'jmeno', type: 'short', title: 'Jméno a příjmení (IC)', required: true },
  { id: 'sec1', type: 'section', title: 'Zdravotní stav', help: 'Pár otázek navíc' },
  { id: 'leky', type: 'checkbox', title: 'Užíváte některé z těchto léků?', options: ['Antidepresiva', 'Sedativa'], other: true },
  { id: 'spanek', type: 'scale', title: 'Jak dobře spíte?', required: true, scale: { min: 1, max: 5, minLabel: 'špatně', maxLabel: 'výborně' } },
  { id: 'datum', type: 'date', title: 'Datum narození' },
  { id: 'rozepsana', type: 'short', title: '' },
];

async function publicForm(ctx, extra = {}) {
  ctx.db.prepare("UPDATE roster_departments SET discord_role_id = '1500000000000000001' WHERE id = 'kardiotest'").run();
  ctx.db.prepare("INSERT INTO bot_settings (event_key, enabled, target, mention_role) VALUES ('public_form', 1, '1500000000000000010', '')").run();
  const chief = await login(ctx, '3', READER);
  const saved = await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', title: 'Žádost o psychotesty', description: 'Psychotesty pro letecký a zbrojní průkaz.', questions: QUESTIONS, accepting: true, ...extra });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  return { chief, formId: saved.body.id };
}
const ANSWERS = { q_druh: 'Zbrojní průkaz', q_jmeno: 'Jana Nováková', q_spanek: '4', q_datum: '1995-04-02' };

test('veřejné formuláře jsou oddělené od interních; jen Chief je staví, zástupce s právem je vyřizuje, člen nic', async () => {
  const ctx = makeEnv();
  const { chief, formId } = await publicForm(ctx);
  assert.equal((await call(ctx, chief, 'GET', '/api/department/forms?departmentId=kardiotest')).body.forms.length, 0, 'mezi interními formuláři není');
  const list = (await call(ctx, chief, 'GET', '/api/department/public-forms?departmentId=kardiotest')).body;
  assert.equal(list.forms[0].id, formId);
  assert.equal(list.forms[0].questions, 5, 'sekce a rozepsaná otázka se nepočítají');
  const member = await login(ctx, '2', READER);
  assert.equal((await call(ctx, member, 'GET', '/api/department/public-forms?departmentId=kardiotest')).status, 403);
  ctx.db.prepare(`INSERT INTO department_deputies (department_id, discord_id, rights, appointed_at) VALUES ('kardiotest', '2', '["forms"]', '2026-01-01T00:00:00Z')`).run();
  assert.equal((await call(ctx, member, 'GET', '/api/department/public-forms?departmentId=kardiotest')).status, 200, 'zástupce s právem formulářů vidí');
  assert.equal((await call(ctx, member, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', title: 'Zkouška', questions: [] })).status, 403, 'ale nestaví');
  // a form without real questions can't go public
  const empty = await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', title: 'Prázdný', questions: [{ id: 'x', type: 'short', title: '' }], accepting: true });
  assert.equal(empty.status, 400);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', title: 'Prázdný', questions: [{ id: 'x', type: 'short', title: '' }] })).status, 200, 'rozepsaný jde uložit');
});

test('stránka oddělení ukáže zveřejněné formuláře, vyplnit jde až po přihlášení online ID', async () => {
  const ctx = makeEnv();
  const { chief, formId } = await publicForm(ctx);
  ctx.db.prepare("INSERT INTO public_departments (department_id, visible, summary, updated_at) VALUES ('kardiotest', 1, 'Péče o srdce.', 'x') ON CONFLICT(department_id) DO UPDATE SET summary = 'Péče o srdce.'").run();
  assert.match((await visit(ctx, '/oddeleni')).text, /Podat žádost online/);
  const detail = await visit(ctx, '/oddeleni/kardiotest');
  assert.match(detail.text, /Žádost o psychotesty/);
  assert.match(detail.text, new RegExp(`/formular/${formId}`));
  const gate = await visit(ctx, `/formular/${formId}`);
  assert.match(gate.text, /Přihlásit se online ID/);
  assert.doesNotMatch(gate.text, /Discord/);
  assert.doesNotMatch(gate.text, /name="q_/);
  assert.match(gate.headers.get('cache-control'), /no-store/);
  await visit(ctx, `/formular/${formId}`, { method: 'POST', form: ANSWERS });
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM public_form_responses').get().n, 0);
  // switched off: not listed and not fillable
  await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', id: formId, title: 'Žádost o psychotesty', questions: QUESTIONS, accepting: false });
  assert.doesNotMatch((await visit(ctx, '/oddeleni/kardiotest')).text, /Žádost o psychotesty/);
  assert.equal((await visit(ctx, `/formular/${formId}`)).status, 404, 'vypnutý formulář cizím lidem neukazuje ani název');
  assert.equal((await visit(ctx, '/formular/neexistuje')).status, 404);
});

test('odpověď: povinné otázky, „Jiné“, škála, sekce; přijde oddělení, do zvonečku a do Discordu s rolí; stav a odpověď vidí na webu', async () => {
  const ctx = makeEnv();
  const { chief, formId } = await publicForm(ctx);
  const path = `/formular/${formId}`;
  const visitor = await visitorLogin(ctx, path, '777000111222333', 'jana.n');
  const form = await visit(ctx, path, { cookie: visitor });
  assert.match(form.text, /jana\.n/);
  assert.match(form.text, /Zdravotní stav/, 'sekce');
  assert.match(form.text, /výborně/, 'popisky škály');
  assert.doesNotMatch(form.text, /q_rozepsana/, 'rozepsaná otázka na webu není');

  const missing = await submit(ctx, path, { q_jmeno: 'Jana' }, visitor);
  assert.equal(missing.status, 400);
  assert.match(missing.text, /2 povinné otázky/);
  assert.equal((missing.text.match(/pf-missing/g) || []).length, 2);
  assert.match(missing.text, /value="Jana"/, 'vyplněné zůstane');

  const sent = await submit(ctx, path, { ...ANSWERS, q_druh: '__other__', q_druh_other: 'Řidičský průkaz C', q_leky: ['Sedativa', '__other__'], q_leky_other: 'Melatonin' }, visitor);
  assert.equal(sent.status, 200);
  assert.match(sent.text, /Vaše odpověď byla zaznamenána/);
  const row = ctx.db.prepare('SELECT * FROM public_form_responses').get();
  assert.match(sent.text, new RegExp(row.code), 'ID požadavku');
  assert.match((await visit(ctx, `/stav?kod=${row.code}`)).text, /Žádost o psychotesty/);
  const answers = JSON.parse(row.answers);
  assert.equal(answers.druh, 'Řidičský průkaz C');
  assert.deepEqual(answers.leky, ['Sedativa', 'Melatonin']);
  assert.equal(answers.spanek, '4');
  assert.equal(row.respondent_id, '777000111222333');
  assert.equal(row.respondent_username, 'jana.n');
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '3' AND kind = 'department_form' AND link LIKE 'department/kardiotest/public-forms/%~r-%'").get(), 'Chief má zvoneček');
  const post = ctx.sent.find((m) => m.channel === '1500000000000000010');
  assert.match(post.content, /<@&1500000000000000001>/);
  assert.deepEqual(post.roles, ['1500000000000000001']);

  const one = (await call(ctx, chief, 'GET', `/api/department/public-forms/one?departmentId=kardiotest&id=${formId}`)).body;
  assert.equal(one.responses.length, 1);
  const druh = one.summary.find((item) => item.id === 'druh');
  assert.deepEqual(druh.rows.map((r) => [r.label, r.count]), [['Letecký průkaz', 0], ['Zbrojní průkaz', 0], ['Jiné', 1]]);
  assert.equal(one.summary.find((item) => item.id === 'spanek').rows.find((r) => r.label === '4').count, 1);

  const handled = await call(ctx, chief, 'POST', '/api/department/public-forms/response', { departmentId: 'kardiotest', id: row.id, status: 'done', reply: 'Termín: pátek 18:00 v Pillboxu.', sendDm: true });
  assert.equal(handled.body.dm.ok, true);
  assert.ok(ctx.sent.some((m) => m.channel === 'dm-777000111222333' && /Termín: pátek 18:00/.test(m.content) && m.content.includes(row.code)));
  assert.match((await visit(ctx, `/stav?kod=${row.code}`)).text, /Termín: pátek 18:00/);
  const status = await visit(ctx, path, { cookie: visitor });
  assert.match(status.text, /Vyřízena/);
  assert.match(status.text, /Termín: pátek 18:00/);
  const other = await visitorLogin(ctx, path, '888000111222333', 'cizi');
  assert.doesNotMatch((await visit(ctx, path, { cookie: other })).text, /Termín: pátek/);
});

test('jedna odpověď na osobu; jinak nejvýš 3 nevyřízené; smazání formuláře smaže i odpovědi', async () => {
  const ctx = makeEnv();
  const { chief, formId } = await publicForm(ctx, { onePerPerson: true });
  const path = `/formular/${formId}`;
  const visitor = await visitorLogin(ctx, path, '777000111222333', 'jana.n');
  assert.match((await submit(ctx, path, ANSWERS, visitor)).text, /zaznamenána/);
  assert.match((await visit(ctx, path, { cookie: visitor })).text, /už odpověděli/);
  await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', id: formId, title: 'Žádost o psychotesty', questions: QUESTIONS, accepting: true, onePerPerson: false });
  for (let i = 0; i < 2; i += 1) assert.match((await submit(ctx, path, ANSWERS, visitor)).text, /zaznamenána/);
  assert.match((await submit(ctx, path, ANSWERS, visitor)).text, /nevyřízených odpovědí/);
  // an employee fills it with the intranet login
  assert.match((await submit(ctx, path, ANSWERS, await login(ctx, '2', READER))).text, /zaznamenána/);
  assert.equal(ctx.db.prepare("SELECT respondent_name FROM public_form_responses WHERE respondent_id = '2'").get().respondent_name, 'EMT-1 Diego Ramirez');
  const copy = await call(ctx, chief, 'POST', '/api/department/public-forms/copy', { departmentId: 'kardiotest', id: formId });
  assert.equal(ctx.db.prepare('SELECT accepting FROM public_forms WHERE id = ?').get(copy.body.id).accepting, 0, 'kopie je nezveřejněná');
  assert.equal((await call(ctx, chief, 'DELETE', '/api/department/public-forms', { departmentId: 'kardiotest', id: formId })).status, 200);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM public_form_responses').get().n, 0);
});

test('přihlášení návštěvníka vrací jen na stránky formulářů, oddělení a kariéry', async () => {
  const ctx = makeEnv();
  const start = await visit(ctx, '/prihlaseni?next=https://zlo.example/');
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const payload = JSON.parse(Buffer.from(state.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
  assert.equal(payload.returnTo, '/');
  const out = await visit(ctx, '/odhlaseni?next=//zlo.example');
  assert.equal(out.headers.get('location'), '/');
  assert.ok(out.headers.getSetCookie().some((v) => v.startsWith('ems_visitor=;')));
});

test('Chief vybere, kdo spravuje odpovědi: vybraný člen formulář vidí a vyřizuje, ostatní ne; zástupce jde vypnout', async () => {
  const ctx = makeEnv();
  const { chief, formId } = await publicForm(ctx);
  // Diego (2) is a plain member, Olga (4) joins the department as a deputy with the forms right
  ctx.db.prepare("INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES ('4', 'kardiotest', 0, '2026-01-01T00:00:00Z')").run();
  ctx.db.prepare(`INSERT INTO department_deputies (department_id, discord_id, rights, appointed_at) VALUES ('kardiotest', '4', '["forms"]', '2026-01-01T00:00:00Z')`).run();
  const other = await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', title: 'Jiný formulář', questions: QUESTIONS });
  const diego = await login(ctx, '2', READER);
  const olga = await login(ctx, '4', READER);
  assert.equal((await call(ctx, diego, 'GET', '/api/department/public-forms?departmentId=kardiotest')).status, 403, 'bez výběru nic');
  assert.equal((await call(ctx, diego, 'GET', '/api/department?id=kardiotest')).body.publicFormHandler, false);

  // Diego picked, deputies switched off; a stranger from another department can't be picked
  await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', id: formId, title: 'Žádost o psychotesty', questions: QUESTIONS, accepting: true, handlers: { deputies: false, members: ['2', '101'] } });
  assert.deepEqual(JSON.parse(ctx.db.prepare('SELECT handlers FROM public_forms WHERE id = ?').get(formId).handlers), { deputies: false, members: ['2'] });
  assert.equal((await call(ctx, diego, 'GET', '/api/department?id=kardiotest')).body.publicFormHandler, true, 'v menu uvidí Veřejné formuláře');
  const diegoList = (await call(ctx, diego, 'GET', '/api/department/public-forms?departmentId=kardiotest')).body;
  assert.deepEqual(diegoList.forms.map((f) => f.id), [formId], 'jen svůj formulář');
  assert.equal(diegoList.canBuild, false);
  assert.equal((await call(ctx, diego, 'GET', `/api/department/public-forms/one?departmentId=kardiotest&id=${other.body.id}`)).status, 403);
  assert.equal((await call(ctx, diego, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', id: formId, title: 'Přejmenováno', questions: QUESTIONS })).status, 403, 'upravovat nesmí');
  assert.equal((await call(ctx, olga, 'GET', `/api/department/public-forms/one?departmentId=kardiotest&id=${formId}`)).status, 403, 'zástupce vypnutý');
  assert.equal((await call(ctx, olga, 'GET', `/api/department/public-forms/one?departmentId=kardiotest&id=${other.body.id}`)).status, 200, 'u jiného formuláře zástupce dál smí');

  // a new answer: the bell goes to the Chief and Diego, not to the deputy
  const visitor = await visitorLogin(ctx, `/formular/${formId}`, '777000111222333', 'jana.n');
  await submit(ctx, `/formular/${formId}`, ANSWERS, visitor);
  const told = ctx.db.prepare("SELECT discord_id FROM notifications WHERE kind = 'department_form'").all().map((row) => row.discord_id).sort();
  assert.deepEqual(told, ['2', '3']);
  const response = ctx.db.prepare('SELECT id FROM public_form_responses').get();
  assert.equal((await call(ctx, diego, 'POST', '/api/department/public-forms/response', { departmentId: 'kardiotest', id: response.id, status: 'progress' })).status, 200, 'vyřizuje');
  assert.equal((await call(ctx, olga, 'POST', '/api/department/public-forms/response', { departmentId: 'kardiotest', id: response.id, status: 'done' })).status, 403);
  // deleting answers: the Chief and admins only, not the people handling them
  assert.equal((await call(ctx, diego, 'DELETE', '/api/department/public-forms/response', { departmentId: 'kardiotest', id: response.id })).status, 403);
  ctx.db.prepare(`UPDATE department_deputies SET rights = '["forms"]' WHERE discord_id = '4'`).run();
  await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', id: formId, title: 'Žádost o psychotesty', questions: QUESTIONS, accepting: true, handlers: { deputies: true, members: ['2'] } });
  assert.equal((await call(ctx, olga, 'DELETE', '/api/department/public-forms/response', { departmentId: 'kardiotest', id: response.id })).status, 403, 'ani zástupce');
  assert.equal((await call(ctx, await login(ctx, '100', ADMIN), 'DELETE', '/api/department/public-forms/response', { departmentId: 'kardiotest', id: response.id })).status, 200, 'admin ano');
});

async function signedClicker(ctx) {
  const keys = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  ctx.env.DISCORD_PUBLIC_KEY = Buffer.from(new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey))).toString('hex');
  return async (payload) => {
    const body = JSON.stringify(payload);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = Buffer.from(await crypto.subtle.sign('Ed25519', keys.privateKey, new TextEncoder().encode(timestamp + body))).toString('hex');
    const original = globalThis.fetch;
    globalThis.fetch = discordFetch(ctx.sent);
    try {
      return (await worker.fetch(new Request('https://ems.test/discord/interactions', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Signature-Ed25519': signature, 'X-Signature-Timestamp': timestamp }, body }), ctx.env)).json();
    } finally {
      globalThis.fetch = original;
    }
  };
}

test('termíny schůzky: vyřizující nabídne až 3, odesílatel vybere na webu nebo tlačítkem a schůzka se vyřizujícímu zapíše do kalendáře', async () => {
  const ctx = makeEnv();
  const { chief, formId } = await publicForm(ctx);
  const path = `/formular/${formId}`;
  const visitor = await visitorLogin(ctx, path, '777000111222333', 'jana.n');
  await submit(ctx, path, ANSWERS, visitor);
  const response = ctx.db.prepare('SELECT id, code FROM public_form_responses').get();
  // slots go with the reply in one save ("Vyřízení"); /meeting only cancels them
  const propose = ({ cancel, slots, place, sendDm, reply }) => (cancel
    ? call(ctx, chief, 'POST', '/api/department/public-forms/meeting', { departmentId: 'kardiotest', id: response.id })
    : call(ctx, chief, 'POST', '/api/department/public-forms/response', { departmentId: 'kardiotest', id: response.id, status: 'progress', reply, sendDm, meeting: { slots, place } }));
  assert.equal((await propose({ slots: ['2099-03-10T18:00'] })).status, 400, 'u formuláře vypnuté');
  await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', id: formId, title: 'Žádost o psychotesty', questions: QUESTIONS, accepting: true, meetingSlots: true });
  assert.equal((await propose({ slots: ['2020-01-01T10:00'] })).status, 400, 'jen budoucí');
  const before = ctx.sent.length;
  const offered = await propose({ slots: ['2099-03-10T18:00', '2099-03-12T09:30', '2099-03-14T14:00', '2099-03-15T14:00'], place: 'Pillbox, 2. patro', sendDm: true, reply: 'Vezměte si s sebou průkaz.' });
  assert.equal(offered.status, 200);
  const dms = ctx.sent.slice(before).filter((m) => m.channel === 'dm-777000111222333');
  assert.equal(dms.length, 1, 'stav, odpověď i termíny v jedné zprávě');
  const dm = dms[0];
  assert.match(dm.content, /Vyřizujeme/);
  assert.match(dm.content, /Vezměte si s sebou průkaz/);
  assert.match(dm.content, /osobní schůzku/);
  assert.deepEqual(dm.components[0].components.map((b) => b.custom_id), [`meeting:pick:${response.id}:0`, `meeting:pick:${response.id}:1`, `meeting:pick:${response.id}:2`, `meeting:none:${response.id}`], 'nejvýš 3 termíny + nehodí se');

  // the sender picks on /stav by the request ID
  const status = await visit(ctx, `/stav?kod=${response.code}`);
  assert.match(status.text, /Vyberte termín osobní schůzky/);
  assert.match(status.text, /Pillbox, 2\. patro/);
  const token = status.text.match(/name="t" value="([^"]+)"/)[1];
  const realNow = Date.now;
  Date.now = () => realNow() + 10000;
  let picked;
  try {
    picked = await visit(ctx, '/stav/termin', { method: 'POST', form: { kod: response.code, slot: '1', t: token, website: '' } });
  } finally {
    Date.now = realNow;
  }
  assert.equal(picked.status, 303);
  const row = ctx.db.prepare('SELECT * FROM public_form_responses').get();
  assert.equal(row.meeting_status, 'confirmed');
  assert.equal(row.meeting_at, '2099-03-12T09:30');
  const event = ctx.db.prepare('SELECT * FROM calendar_events WHERE id = ?').get(row.meeting_event_id);
  assert.equal(event.starts_at, '2099-03-12T08:30:00.000Z', 'pražský čas → UTC');
  assert.equal(event.created_by_id, '3');
  assert.deepEqual(JSON.parse(event.audience).people, ['3']);
  assert.ok(ctx.db.prepare("SELECT 1 FROM calendar_signups WHERE event_id = ? AND discord_id = '3'").get(row.meeting_event_id));
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '3' AND message LIKE '%vybral/a termín schůzky%'").get());
  const chiefCalendar = (await call(ctx, chief, 'GET', '/api/calendar?from=2099-03-01T00:00:00Z&to=2099-04-01T00:00:00Z')).body;
  assert.ok(chiefCalendar.events.some((e) => e.id === row.meeting_event_id && e.signedUp));
  const diego = await login(ctx, '2', READER);
  assert.ok(!(await call(ctx, diego, 'GET', '/api/calendar?from=2099-03-01T00:00:00Z&to=2099-04-01T00:00:00Z')).body.events.some((e) => e.id === row.meeting_event_id), 'ostatní ji nevidí');
  assert.match((await visit(ctx, `/stav?kod=${response.code}`)).text, /Termín je domluvený/);

  // new slots replace the agreed meeting; the DM buttons pick or turn them down
  await propose({ slots: ['2099-04-01T10:00', '2099-04-02T10:00'] });
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM calendar_events').get().n, 0, 'stará schůzka zmizela z kalendáře');
  const click = await signedClicker(ctx);
  const stranger = await click({ type: 3, user: { id: '999' }, message: { content: 'x' }, data: { custom_id: `meeting:pick:${response.id}:0` } });
  assert.match(stranger.data.content, /neplatí/);
  const modal = await click({ type: 3, user: { id: '777000111222333' }, message: { content: 'x' }, data: { custom_id: `meeting:none:${response.id}` } });
  assert.equal(modal.type, 9);
  const declined = await click({ type: 5, user: { id: '777000111222333' }, message: { content: 'x' }, data: { custom_id: `meeting:note:${response.id}`, components: [{ type: 1, components: [{ type: 4, custom_id: 'note', value: 'jen víkendy' }] }] } });
  assert.match(declined.data.content, /nehodí/);
  assert.equal(ctx.db.prepare('SELECT meeting_note FROM public_form_responses').get().meeting_note, 'jen víkendy');
  await propose({ slots: ['2099-04-05T10:00'] });
  const ok = await click({ type: 3, user: { id: '777000111222333' }, message: { content: 'x' }, data: { custom_id: `meeting:pick:${response.id}:0` } });
  assert.match(ok.data.content, /Termín je domluvený/);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM calendar_events').get().n, 1);
  // cancelling removes it again
  assert.equal((await propose({ cancel: true })).status, 200);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM calendar_events').get().n, 0);
});

test('souhlas: jedno povinné zaškrtávací políčko; bez zaškrtnutí formulář neodejde', async () => {
  const ctx = makeEnv();
  const consent = { id: 'souhlas', type: 'consent', title: 'Potvrzuji, že jsem v dotazníku uvedl/a úplné a pravdivé informace.', required: true };
  const { chief, formId } = await publicForm(ctx, { questions: [...QUESTIONS, consent] });
  const path = `/formular/${formId}`;
  const visitor = await visitorLogin(ctx, path, '777000111222333', 'jana.n');
  const page = await visit(ctx, path, { cookie: visitor });
  assert.match(page.text, /name="q_souhlas" value="yes"/);
  assert.match(page.text, /úplné a pravdivé informace/);
  const without = await submit(ctx, path, ANSWERS, visitor);
  assert.equal(without.status, 400);
  assert.match(without.text, /Bez tohoto souhlasu formulář nejde odeslat/);
  const sent = await submit(ctx, path, { ...ANSWERS, q_souhlas: 'yes' }, visitor);
  assert.match(sent.text, /zaznamenána/);
  assert.equal(JSON.parse(ctx.db.prepare('SELECT answers FROM public_form_responses').get().answers).souhlas, 'Souhlasím');
  const summary = (await call(ctx, chief, 'GET', `/api/department/public-forms/one?departmentId=kardiotest&id=${formId}`)).body.summary;
  assert.deepEqual(summary.find((item) => item.id === 'souhlas').rows, [{ label: 'Souhlasím', count: 1 }]);
});

test('vyřizující vidí IC jméno z odpovědi, ne Discord jméno', async () => {
  const ctx = makeEnv();
  const { chief, formId } = await publicForm(ctx);
  const path = `/formular/${formId}`;
  const visitor = await visitorLogin(ctx, path, '777000111222333', 'jana.n');
  await submit(ctx, path, { ...ANSWERS, q_jmeno: 'Kateřina Svobodová' }, visitor);
  const response = (await call(ctx, chief, 'GET', `/api/department/public-forms/one?departmentId=kardiotest&id=${formId}`)).body.responses[0];
  assert.equal(response.icName, 'Kateřina Svobodová');
  assert.match(response.code, /^[A-Z0-9]{4}-[A-Z0-9]{4}$/, 'bez jména zbude ID žádosti');
});

test('formulář na úvodu a v menu + krátká adresa: jen otevřený, adresa vede na formulář, obsazené a rezervované odmítne', async () => {
  const ctx = makeEnv();
  const { chief, formId } = await publicForm(ctx, { featured: true, shortPath: ' Psychotesty ' });
  const one = (await call(ctx, chief, 'GET', `/api/department/public-forms/one?departmentId=kardiotest&id=${formId}`)).body;
  assert.equal(one.form.featured, true);
  assert.equal(one.form.shortPath, 'psychotesty', 'malá písmena, bez mezer');
  assert.equal(one.url, '/psychotesty');
  const home = await visit(ctx, '/');
  assert.match(home.text, /class="ph-er-forms"><p>Online žádosti<\/p><a href="\/psychotesty"><span><b>Žádost o psychotesty<\/b>/);
  assert.match(home.text, /class="ph-dd-menu"[^>]*><a href="\/psychotesty">Žádost o psychotesty<\/a>/, 'v menu Pro pacienty');
  assert.match((await visit(ctx, '/kontakt')).text, /<a href="\/psychotesty">Žádost o psychotesty<\/a><br>/, 'v patičce na každé stránce');
  const short = await visit(ctx, '/psychotesty');
  assert.equal(short.status, 302);
  assert.equal(short.headers.get('location'), `/formular/${formId}`);
  assert.equal((await visit(ctx, `/formular/${formId}`)).status, 200);
  // the other form can't take the same address; pages of the site are off limits
  const other = await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', title: 'Druhý', questions: QUESTIONS, shortPath: 'psychotesty' });
  assert.equal(other.status, 409);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', title: 'Druhý', questions: QUESTIONS, shortPath: 'kariera' })).status, 400);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', title: 'Druhý', questions: QUESTIONS, shortPath: 'a/b' })).status, 400);
  // closed → off the home page and the menu (the short address still leads to the form page)
  await call(ctx, chief, 'POST', '/api/department/public-forms', { departmentId: 'kardiotest', id: formId, title: 'Žádost o psychotesty', questions: QUESTIONS, accepting: false, featured: true, shortPath: 'psychotesty' });
  assert.doesNotMatch((await visit(ctx, '/')).text, /ph-er-forms|href="\/psychotesty"/);
  // an unknown one-word address still goes on to the intranet as before
  assert.ok(!String((await visit(ctx, '/neexistuje')).headers.get('location') || '').startsWith('/formular/'));
  assert.ok(!String((await visit(ctx, '/intranet')).headers.get('location') || '').startsWith('/formular/'));
});

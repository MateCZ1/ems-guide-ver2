// Veřejný web nemocnice (bez přihlášení) a jeho správa v intranetu.
// Against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';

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
// a form needs its signed timestamp and a few seconds of "typing"
async function submit(ctx, path, fields, cookie = '') {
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

test('veřejný web jde bez přihlášení; intranet je na /intranet a chce přihlášení', async () => {
  const ctx = makeEnv();
  const home = await visit(ctx, '/');
  assert.equal(home.status, 200);
  assert.match(home.text, /Pillbox Hill/);
  assert.match(home.text, /Urgentní příjem/);
  for (const path of ['/aktuality', '/oddeleni', '/vedeni', '/kariera', '/stiznosti', '/kontakt']) assert.equal((await visit(ctx, path)).status, 200, path);
  assert.match((await visit(ctx, '/neexistuje-nic')).text, /Discord/, 'cokoliv jiného je pořád za přihlášením');
  assert.equal((await visit(ctx, '/api/roster')).status, 401);
  const intranet = await visit(ctx, '/intranet');
  assert.match(intranet.text, /Discord/, 'nepřihlášený vidí přihlašovací stránku');
  const cookie = await login(ctx, '2', READER);
  const app = await visit(ctx, '/intranet', { cookie });
  assert.equal(app.status, 200);
  // public pages never show the roster's private data
  assert.doesNotMatch(home.text, /discord_id|discordId/);
});

test('přihláška z Kariéry: kód, přehled pro správce, stav s odpovědí pod kódem', async () => {
  const ctx = makeEnv();
  // an intranet login counts as the Discord login the Kariéra page asks for
  const sent = await submit(ctx, '/kariera', { name: 'Lucie Dvořáková', age: '27', motivation: 'Pracovala jsem jako sestra a chci k záchranné službě.' }, await login(ctx, '4', READER));
  assert.equal(sent.status, 200);
  const code = sent.text.match(/class="ph-code">([A-Z0-9-]+)</)[1];
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '100' AND kind = 'public_application'").get(), 'správce dostal upozornění');

  const admin = await login(ctx, '100', ADMIN);
  const list = (await call(ctx, admin, 'GET', '/api/admin/public/applications')).body;
  assert.equal(list.items[0].name, 'Lucie Dvořáková');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/public/applications', { id: list.items[0].id, status: 'interview', reply: 'Ozveme se vám na Discordu.' })).status, 200);
  assert.equal((await visit(ctx, `/kariera/stav?kod=${code}`)).status, 301, 'stará adresa přesměruje');
  const status = await visit(ctx, `/stav?kod=${code}`);
  assert.match(status.text, /Pozvánka na pohovor/);
  assert.match(status.text, /Ozveme se vám na Discordu/);
  assert.equal((await call(ctx, await login(ctx, '4', READER), 'GET', '/api/admin/public/applications')).status, 403, 'běžný člen nic nevidí');
});

test('formulář: chybějící údaje, vyplněné skryté pole a odeslání bez podpisu neprojdou', async () => {
  const ctx = makeEnv();
  const short = await submit(ctx, '/kariera', { name: 'X', age: '12', motivation: 'krátké' }, await login(ctx, '4', READER));
  assert.equal(short.status, 400);
  assert.match(short.text, /Vyplňte jméno/);
  const noToken = await visit(ctx, '/kontakt', { method: 'POST', form: { name: 'Jan', contact: 'jan', subject: 'Ahoj', body: 'Dlouhá zpráva pro vedení nemocnice.' } });
  assert.match(noToken.text, /Formulář vypršel/);
  const page = await visit(ctx, '/kontakt');
  const token = page.text.match(/name="t" value="([^"]+)"/)[1];
  const bot = await visit(ctx, '/kontakt', { method: 'POST', form: { name: 'Bot', contact: 'bot', subject: 'Spam', body: 'Kupte si levné hodinky.', t: token, website: 'http://spam' } });
  assert.match(bot.text, /Děkujeme/, 'robot dostane normální poděkování');
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM public_messages').get().n, 0, 'ale nic se neuloží');
});

test('stížnost na zaměstnance: propojí se se seznamem, správce ji zapíše do disciplinárky', async () => {
  const ctx = makeEnv();
  const sent = await submit(ctx, '/stiznosti', { kind: 'complaint', about: 'Diego Ramirez', body: 'Při převozu byl záchranář velmi nepříjemný a neodpovídal na otázky.' });
  assert.equal(sent.status, 200);
  const row = ctx.db.prepare('SELECT * FROM public_complaints').get();
  assert.equal(row.about_discord_id, '2');
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/public/complaints', { id: row.id, status: 'resolved', reply: 'Řešeno.', toDiscipline: 'reprimand' })).status, 200);
  const record = ctx.db.prepare("SELECT * FROM discipline_records WHERE discord_id = '2'").get();
  assert.equal(record.kind, 'reprimand');
  assert.match(record.reason, /Stížnost z veřejného webu/);
  assert.match((await visit(ctx, `/stav?kod=${row.code}`)).text, /Vyřízena/);
});

test('aktuality: koncept na webu není, zveřejněný článek ano; vedení a oddělení podle správy', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const draft = (await call(ctx, admin, 'POST', '/api/newsroom', { title: 'Den otevřených dveří', body: 'V sobotu otevíráme **dveře** veřejnosti.', action: 'draft' })).body;
  assert.equal((await visit(ctx, `/aktuality/${draft.slug}`)).status, 404);
  await call(ctx, admin, 'POST', '/api/newsroom', { id: draft.id, title: 'Den otevřených dveří', body: 'V sobotu otevíráme **dveře** veřejnosti.', action: 'publish' });
  const article = await visit(ctx, `/aktuality/${draft.slug}`);
  assert.equal(article.status, 200);
  assert.match(article.text, /<strong>dveře<\/strong>/);
  assert.match((await visit(ctx, '/')).text, /Den otevřených dveří/);

  await call(ctx, admin, 'POST', '/api/admin/public/leaders', { name: 'Ben Super', title: 'Ředitel nemocnice' });
  assert.match((await visit(ctx, '/vedeni')).text, /Ředitel nemocnice/);
  await call(ctx, admin, 'POST', '/api/admin/public/departments', { id: 'chirurgtest', visible: false, summary: '' });
  await call(ctx, admin, 'POST', '/api/admin/public/departments', { id: 'kardiotest', visible: true, summary: 'Péče o srdce nonstop.' });
  const departments = (await visit(ctx, '/oddeleni')).text;
  assert.match(departments, /Péče o srdce nonstop/);
  assert.match(departments, /Carla Chief/, 'vedoucí oddělení podle Chiefa');
  assert.equal((departments.match(/>Surgery<\/a><\/h3>/g) || []).length, (await (async () => ctx.db.prepare("SELECT COUNT(*) AS n FROM roster_departments WHERE name = 'Surgery'").get().n - 1)()), 'skryté oddělení na webu není');
});

test('staré odkazy z Discordu vedou do intranetu', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  // a promotion vote link the bot would send
  const { siteLinkExample } = { siteLinkExample: 'https://ems.test/intranet#promotions' };
  ctx.db.prepare("INSERT INTO bot_settings (event_key, enabled, target, mention_role, updated_at) VALUES ('leave_created', 1, 'dm', '', '2026-01-01T00:00:00Z')").run();
  await call(ctx, await login(ctx, '2', READER), 'POST', '/api/leave', { startsOn: new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' }), endsOn: new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' }), reason: 'Nemoc' });
  assert.ok(ctx.sent.some((m) => m.content?.includes('https://ems.test/intranet#')), 'odkazy v DM míří na /intranet');
  void admin; void siteLinkExample;
});

test('zpráva vedení a stížnost: ID požadavku a stav na /stav; přihlášenému jde poslat oznámení, nepřihlášenému ne; veřejný web nezmiňuje Discord', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  for (const path of ['/', '/kariera', '/stiznosti', '/kontakt', '/stav', '/oddeleni']) assert.doesNotMatch((await visit(ctx, path)).text, /discord/i, path);
  const contact = await visit(ctx, '/kontakt');
  assert.match(contact.text, /Přihlásit se online ID/, 'nepovinné přihlášení');
  assert.match(contact.text, /data-notify/);

  // anonymous message: ID, no notification possible
  const anon = await submit(ctx, '/kontakt', { name: 'Robert Hale', contact: '555-0101', subject: 'Zdravotní dozor', body: 'Chceme domluvit zdravotní dozor na závod.' });
  const anonCode = anon.text.match(/class="ph-code">([A-Z0-9-]+)</)[1];
  const messages = (await call(ctx, admin, 'GET', '/api/admin/public/messages')).body.items;
  assert.equal(messages[0].code, anonCode);
  assert.equal(messages[0].discordId, '');
  const noDm = await call(ctx, admin, 'POST', '/api/admin/public/messages', { id: messages[0].id, status: 'done', reply: 'Ozveme se na telefon.', sendDm: true });
  assert.equal(noDm.body.dm.ok, false);
  const status = await visit(ctx, `/stav?kod=${anonCode}`);
  assert.match(status.text, /Zpráva vedení/);
  assert.match(status.text, /Vyřízena/);
  assert.match(status.text, /Ozveme se na telefon/);

  // signed in (an intranet login counts as the online ID): the sender gets notified
  const olga = await login(ctx, '4', READER);
  const signedIn = await visit(ctx, '/stiznosti', { cookie: olga });
  assert.match(signedIn.text, /Přihlášeni online ID/);
  await submit(ctx, '/stiznosti', { kind: 'praise', about: 'Carla Chief', body: 'Děkuji za skvělou péči o mého otce po infarktu.' }, olga);
  const complaint = ctx.db.prepare("SELECT * FROM public_complaints WHERE kind = 'praise'").get();
  assert.equal(complaint.discord_id, '4');
  const dm = await call(ctx, admin, 'POST', '/api/admin/public/complaints', { id: complaint.id, status: 'resolved', reply: 'Poděkování jsme předali.', sendDm: true });
  assert.equal(dm.body.dm.ok, true);
  assert.ok(ctx.sent.some((m) => m.channel === 'dm-4' && /Vaše pochvala/.test(m.content) && m.content.includes(complaint.code)));
  assert.equal((await visit(ctx, '/stav?kod=ZZZZ-ZZZZ')).text.includes('Pod tímto ID nic nemáme'), true);
});

test('vyplněné přihlášky, stížnosti i zprávy maže jen super admin; formuláře oddělení smaže i on', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '4', READER);
  await submit(ctx, '/kariera', { name: 'Lucie Dvořáková', age: '27', motivation: 'Pracovala jsem jako sestra a chci k záchranné službě.' }, reader);
  await submit(ctx, '/stiznosti', { kind: 'complaint', body: 'Při převozu byl záchranář nepříjemný a neodpovídal.' });
  await submit(ctx, '/kontakt', { name: 'Robert Hale', contact: '555-0101', subject: 'Dozor', body: 'Chceme domluvit zdravotní dozor na závod.' });
  const admin = await login(ctx, '100', ADMIN);
  const superAdmin = await login(ctx, '101', SUPER);
  for (const [kind, table] of [['applications', 'public_applications'], ['complaints', 'public_complaints'], ['messages', 'public_messages']]) {
    const { id, code } = ctx.db.prepare(`SELECT id, code FROM ${table}`).get();
    assert.equal((await call(ctx, admin, 'DELETE', `/api/admin/public/${kind}`, { id })).status, 403, `${kind}: admin ne`);
    assert.equal((await call(ctx, superAdmin, 'DELETE', `/api/admin/public/${kind}`, { id })).status, 200, `${kind}: super admin ano`);
    assert.equal(ctx.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n, 0);
    assert.match((await visit(ctx, `/stav?kod=${code}`)).text, /Pod tímto ID nic nemáme/);
  }
  // a department's public form response: the super admin may delete it like the Chief
  ctx.db.prepare("INSERT INTO public_form_responses (id, form_id, department_id, form_title, questions, answers, respondent_id, status, created_at, updated_at, code) VALUES ('r1', 'f1', 'kardiotest', 'Žádost', '[]', '{}', '9', 'new', 'x', 'x', 'AAAA-BBBB')").run();
  assert.equal((await call(ctx, superAdmin, 'DELETE', '/api/department/public-forms/response', { departmentId: 'kardiotest', id: 'r1' })).status, 200);
});

test('veřejný web neprozradí seznam zaměstnanců ani Discord ID; nezveřejněný formulář je 404', async () => {
  const ctx = makeEnv();
  for (const path of ['/', '/oddeleni', '/vedeni', '/kariera', '/stiznosti', '/kontakt', '/stav']) {
    const page = await visit(ctx, path);
    assert.doesNotMatch(page.text, /Olga Outsider|Diego Ramirez/, `${path}: řadoví zaměstnanci`);
    assert.doesNotMatch(page.text, /\b\d{17,20}\b/, `${path}: Discord ID`);
    assert.doesNotMatch(page.text, /<datalist/, `${path}: našeptávač`);
  }
  ctx.db.prepare("INSERT INTO public_forms (id, department_id, title, questions, accepting, created_at, updated_at) VALUES ('draft1', 'kardiotest', 'Rozpracovaný', '[]', 0, 'x', 'x')").run();
  assert.equal((await visit(ctx, '/formular/draft1')).status, 404);
});

test('logo oddělení z intranetu je i na veřejném webu; skryté oddělení ho nevydá', async () => {
  const ctx = makeEnv();
  const files = new Map([['logos/kardio.webp', 'LOGO']]);
  ctx.env.DEPT_FILES = { get: async (key) => (files.has(key) ? { body: files.get(key), httpMetadata: { contentType: 'image/webp' } } : null) };
  ctx.db.prepare("UPDATE roster_departments SET logo_key = 'logos/kardio.webp', logo_updated_at = '2026-10-01T10:00:00Z' WHERE id = 'kardiotest'").run();
  ctx.db.prepare("INSERT INTO public_departments (department_id, visible, summary, updated_at) VALUES ('kardiotest', 1, 'Péče o srdce.', 'x')").run();
  const list = await visit(ctx, '/oddeleni');
  const src = list.text.match(/src="(\/oddeleni\/kardiotest\/logo\?v=[^"]+)"/)[1].replace(/&amp;/g, '&');
  assert.match((await visit(ctx, '/')).text, /\/oddeleni\/kardiotest\/logo/, 'i na úvodní stránce');
  assert.match((await visit(ctx, '/oddeleni/kardiotest')).text, /ph-dept-logo/);
  const logo = await visit(ctx, src);
  assert.equal(logo.status, 200);
  assert.equal(logo.text, 'LOGO');
  assert.match(logo.headers.get('cache-control'), /immutable/);
  ctx.db.prepare("UPDATE public_departments SET visible = 0 WHERE department_id = 'kardiotest'").run();
  assert.equal((await visit(ctx, src)).status, 404, 'skryté oddělení');
  assert.equal((await visit(ctx, '/oddeleni/chirurgtest/logo')).status, 404, 'bez loga');
});

test('stránka oddělení na webu: Chief napíše krátký popisek a dlouhý popis v editoru; ostatní ne; správce popisek nepřepíše dlouhý text', async () => {
  const ctx = makeEnv();
  const chief = await login(ctx, '3', READER);
  const member = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, member, 'POST', '/api/department/public-page', { departmentId: 'kardiotest', summary: 'x' })).status, 403);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/public-page', { departmentId: 'chirurgtest', summary: 'x' })).status, 403, 'jen svoje oddělení');
  const saved = await call(ctx, chief, 'POST', '/api/department/public-page', { departmentId: 'kardiotest', summary: 'Péče o srdce a cévy nonstop.', description: '## Co děláme\nKatetrizační sál je připravený **24 hodin denně**.\n\n- infarkty\n- arytmie\n\n<script>alert(1)</script>' });
  assert.equal(saved.status, 200);
  const page = (await call(ctx, chief, 'GET', '/api/department/public-page?departmentId=kardiotest')).body;
  assert.equal(page.summary, 'Péče o srdce a cévy nonstop.');
  const list = await visit(ctx, '/oddeleni');
  assert.match(list.text, /Péče o srdce a cévy nonstop\./, 'krátký popisek na kartě');
  assert.doesNotMatch(list.text, /Katetrizační sál/, 'dlouhý text na kartě není');
  const detail = await visit(ctx, '/oddeleni/kardiotest');
  assert.match(detail.text, /<h3>Co děláme<\/h3>/);
  assert.match(detail.text, /<strong>24 hodin denně<\/strong>/);
  assert.match(detail.text, /<li>arytmie<\/li>/);
  assert.doesNotMatch(detail.text, /<script>alert/, 'HTML z textu se nevykoná');
  // the admin's list saves the summary + visibility only
  await call(ctx, admin, 'POST', '/api/admin/public/departments', { id: 'kardiotest', visible: true, summary: 'Nový popisek.' });
  assert.match((await visit(ctx, '/oddeleni/kardiotest')).text, /24 hodin denně/);
  assert.match((await visit(ctx, '/oddeleni')).text, /Nový popisek\./);
});

test('ceník z intranetu je na veřejném webu (sekce, položky, poznámky, ceny); prázdné sekce se neukazují', async () => {
  const ctx = makeEnv();
  ctx.db.prepare("INSERT INTO price_sections (id, name, sort_order, created_at) VALUES ('s1', 'Zlomeniny', 1, 'x'), ('s2', 'Prázdná', 2, 'x')").run();
  ctx.db.prepare("INSERT INTO price_items (id, section_id, name, price, note, sort_order, updated_at) VALUES ('i1', 's1', 'Zlomenina léčená neinvazivně', 500, 'léčeno dlahou/sádrou', 1, 'x'), ('i2', 's1', 'Zlomenina léčená chirurgicky', 1000, '', 2, 'x')").run();
  const page = await visit(ctx, '/cenik');
  assert.equal(page.status, 200);
  assert.match(page.text, /Zlomenina léčená neinvazivně/);
  assert.match(page.text, /léčeno dlahou\/sádrou/);
  assert.match(page.text, /\$1[\s ]000/);
  assert.doesNotMatch(page.text, /Prázdná/);
  assert.match((await visit(ctx, '/')).text, /href="\/cenik"/, 'v menu');
  // a change in the intranet shows right away
  ctx.db.prepare("UPDATE price_items SET price = 650 WHERE id = 'i1'").run();
  assert.match((await visit(ctx, '/cenik')).text, /\$650/);
});

test('veřejný web: český název oddělení (anglický menším pod ním), oddělení bez popisu se ukáže s „připravujeme“, /smlouvy → Můj účet', async () => {
  const ctx = makeEnv();
  const chief = await login(ctx, '3', READER);
  assert.match((await visit(ctx, '/oddeleni')).text, />Cardiology<\/a>[\s\S]*?Popis oddělení připravujeme/, 'bez popisu taky, s „připravujeme“');
  const saved = await call(ctx, chief, 'POST', '/api/department/public-page', { departmentId: 'kardiotest', nameCs: 'Kardiologie', summary: 'Péče o srdce nonstop.', description: '' });
  assert.equal(saved.status, 200);
  const list = (await visit(ctx, '/oddeleni')).text;
  assert.match(list, />Kardiologie<\/a><small class="ph-dept-en">Cardiology<\/small>/);
  assert.match((await visit(ctx, '/oddeleni/kardiotest')).text, /<h1>Kardiologie/);
  assert.equal((await call(ctx, chief, 'GET', '/api/department/public-page?departmentId=kardiotest')).body.nameCs, 'Kardiologie');
  const old = await visit(ctx, '/smlouvy');
  assert.equal(old.status, 301);
  assert.match(old.headers.get('location'), /\/ucet$/);
  const home = (await visit(ctx, '/')).text;
  assert.match(home, /Můj účet/);
  assert.doesNotMatch(home, /Pro zaměstnance|Stav žádosti/);
  assert.match(home, /class="ph-index"/, 'oddělení na úvodní stránce jako rejstřík s obrázkem');
  assert.doesNotMatch(home, /glass\.css|look\.js|data-g-ecg/, 'veřejný web nenačítá vzhled intranetu');
});

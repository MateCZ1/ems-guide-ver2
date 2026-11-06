// Smlouvy — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call, cron, pragueToday, shift, notificationsOf, discordFetch } from './support/real-worker.mjs';

const issue = (ctx, cookie, extra = {}) => call(ctx, cookie, 'POST', '/api/contracts', {
  templateId: 'tpl-pojisteni', partyKind: 'org', partyName: 'San Andreas State Police', partyAddress: 'Mission Row, Los Santos', partyRep: 'Robert Hale', partyRepRole: 'Commissioner',
  validFrom: pragueToday(), validTo: shift(pragueToday(), 30), values: { rozsah: 'příslušníky SASP mimo službu', pocet: '25', cena: '500', kryti: 'přednostní ošetření\nhospitalizace', splatnost: 'do 7. dne každého měsíce' }, ...extra,
});
const publicGet = async (ctx, path, init = {}) => worker.fetch(new Request(`https://ems.test${path}`, init), ctx.env, { waitUntil() {} });

// "Ověřit online ID": the Discord sign-in used only to prove who signs
async function verifySigner(ctx, path, discordId) {
  const start = await publicGet(ctx, `${path}/overit`);
  assert.equal(start.status, 302);
  const location = new URL(start.headers.get('location'));
  assert.equal(location.searchParams.get('scope'), 'identify', 'jen jméno a ID, nic víc');
  const state = location.searchParams.get('state');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const original = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'token' });
    if (url.endsWith('/users/@me')) return Response.json({ id: discordId, username: `discord_${discordId}` });
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const callback = await publicGet(ctx, `/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } });
    assert.equal(callback.status, 302);
    assert.equal(callback.headers.get('location'), `${path}#podpis`);
    const cookies = callback.headers.getSetCookie();
    assert.ok(!cookies.some((v) => v.startsWith('ems_session=') && !v.includes('Max-Age=0')), 'podpis nedává přístup na web');
    return cookies.find((v) => v.startsWith('ems_contract_signer=')).split(';')[0];
  } finally {
    globalThis.fetch = original;
  }
}
const signForm = (ctx, path, cookie, fields) => publicGet(ctx, path, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Sec-Fetch-Site': 'same-origin', ...(cookie ? { Cookie: cookie } : {}) }, body: new URLSearchParams(fields).toString() });

test('vedení vystaví smlouvu z předlohy; číslo, výpočty a vystavitel se doplní sami', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  const plainAdmin = await login(ctx, '100', ADMIN);
  const admin = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, reader, 'GET', '/api/contracts')).status, 403);
  const adminList = (await call(ctx, plainAdmin, 'GET', '/api/contracts')).body;
  assert.deepEqual(adminList.templates.map((t) => t.id), ['tpl-pracovni'], 'adminům zatím jen pracovní smlouva');
  assert.equal(adminList.canManageTemplates, false);
  assert.equal((await issue(ctx, plainAdmin)).status, 404, 'jiné předlohy admin vystavit nemůže');
  assert.equal((await call(ctx, plainAdmin, 'GET', '/api/contract-templates')).status, 403);
  const list = (await call(ctx, admin, 'GET', '/api/contracts')).body;
  assert.equal(list.templates.length, 8, 'osm výchozích předloh');
  assert.equal((await issue(ctx, admin, { partyName: '' })).status, 400);
  assert.equal((await issue(ctx, admin, { values: { pocet: '25' } })).status, 400, 'chybí povinná pole');
  const made = await issue(ctx, admin);
  assert.equal(made.status, 200);
  assert.match(made.body.number, /^SAMS-SM-\d{4}-001$/);
  assert.match(made.body.publicUrl, /\/smlouva\/[a-f0-9]{36}$/);

  const detail = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.body.id}`)).body;
  assert.equal(detail.contract.state, 'awaiting');
  assert.match(detail.html, /12 500 \$/, '25 × 500 $ měsíčně');
  assert.ok(detail.html.includes(detail.contract.issuedByName), 'za SAMS jedná ten, kdo vystavil');
  assert.match(detail.html, /přednostní ošetření/);
  assert.match(detail.html, /čeká na podpis/);
  assert.equal((await issue(ctx, admin)).body.number.endsWith('-002'), true);
});

test('veřejná stránka bez přihlášení: stejná smlouva, podpis druhé strany, po konci „pozbyla platnosti“', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  const made = (await issue(ctx, admin)).body;
  const path = new URL(made.publicUrl).pathname;

  const page = await publicGet(ctx, path);
  assert.equal(page.status, 200, 'bez cookie');
  const html = await page.text();
  assert.match(html, /s-interview">Čeká na podpis/);
  assert.match(html, /class="ph-header"/, "vzhled veřejného webu");
  assert.doesNotMatch(html, /Discord/i);
  assert.match(html, /San Andreas State Police/);
  assert.match(html, /Ověřit online ID a podepsat/);
  assert.doesNotMatch(html, /name="agree"/, 'bez ověření se formulář neukáže');
  assert.equal((await publicGet(ctx, '/smlouva/neexistuje')).status, 404);
  assert.equal((await publicGet(ctx, `/smlouva/${'0'.repeat(36)}`)).status, 404);

  assert.equal((await signForm(ctx, path, null, { name: 'Robert Hale', agree: '1' })).status, 403, 'bez ověření online ID nejde podepsat');
  const signer = await verifySigner(ctx, path, '555000111222333444');
  assert.match(await (await publicGet(ctx, path, { headers: { Cookie: signer } })).text(), /Ověřeno přes online ID/);
  assert.equal((await signForm(ctx, path, signer, { name: 'Robert Hale' })).status, 400, 'bez souhlasu ne');
  assert.equal((await publicGet(ctx, path, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Sec-Fetch-Site': 'cross-site', Cookie: signer }, body: 'name=X&agree=1' })).status, 403);
  const signed = await signForm(ctx, path, signer, { name: 'Robert Hale', role: 'Commissioner', agree: '1' });
  assert.equal(signed.status, 303);
  const detail = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.id}`)).body.contract;
  assert.equal(detail.signedName, 'Robert Hale', 'IC jméno, ne Discord jméno');
  assert.equal(detail.signedOnlineId, '555000111222333444');
  assert.equal(detail.signedOnlineName, 'discord_555000111222333444', 'Discord jméno vidí jen SAMS');
  assert.ok(notificationsOf(ctx, '101').some((n) => n.kind === 'contract_signed'), 'vystavitel dostane upozornění');
  const after = await (await publicGet(ctx, path)).text();
  assert.match(after, /s-accepted">Platná/);
  assert.match(after, /Podepsáno elektronicky/);
  assert.match(after, /ověřeno přes online ID/);
  assert.doesNotMatch(after, /discord_555/, 'veřejně se Discord jméno neukazuje');
  assert.doesNotMatch(after, /name="agree"/, 'podruhé podepsat nejde');

  // ended yesterday → the sheet says so for everyone
  ctx.db.prepare('UPDATE contracts SET valid_from = ?, valid_to = ? WHERE id = ?').run(shift(pragueToday(), -40), shift(pragueToday(), -1), made.id);
  const ended = await (await publicGet(ctx, path)).text();
  assert.match(ended, /SMLOUVA POZBYLA PLATNOSTI DNE/);
  assert.match((await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.id}`)).body.html, /POZBYLA PLATNOSTI/);
});

test('zrušení, mazání podepsané jen super admin, upozornění 7 dní před koncem', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  const boss = admin;
  await call(ctx, boss, 'POST', '/api/admin/bot-settings', { settings: [{ key: 'contract_expiring', enabled: true, target: '1200000000000000901' }] });
  const soon = (await issue(ctx, admin, { validTo: shift(pragueToday(), 6) })).body;
  const later = (await issue(ctx, admin, { validTo: shift(pragueToday(), 60) })).body;
  ctx.db.prepare('UPDATE contracts SET signed_at = ?, signed_name = ? WHERE id = ?').run(new Date().toISOString(), 'Robert Hale', later.id);

  ctx.sent.length = 0;
  let nine = null;
  for (let h = 0; h < 24; h += 1) {
    const when = new Date(`${pragueToday()}T${String(h).padStart(2, '0')}:00:00Z`);
    if (Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', hourCycle: 'h23' }).format(when)) === 9) nine = when;
  }
  await cron(ctx, nine);
  const reminders = ctx.sent.filter((m) => m.content?.includes('končí'));
  assert.equal(reminders.length, 1, 'jen ta, co končí do 7 dní');
  assert.match(reminders[0].content, new RegExp(soon.number));
  await cron(ctx, nine);
  assert.equal(ctx.sent.filter((m) => m.content?.includes('končí')).length, 1, 'jen jednou');

  assert.equal((await call(ctx, admin, 'POST', '/api/contracts/cancel', { id: later.id, reason: 'Dohoda stran' })).status, 200);
  assert.match((await call(ctx, admin, 'GET', `/api/contracts/detail?id=${later.id}`)).body.html, /SMLOUVA ZRUŠENA/);
  assert.equal((await call(ctx, boss, 'DELETE', '/api/contracts', { id: later.id })).status, 200);
  assert.equal((await call(ctx, admin, 'DELETE', '/api/contracts', { id: soon.id })).status, 200, 'nepodepsanou smaže i admin');
});

test('předlohy jdou upravit na webu; vystavené smlouvy se tím nezmění', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  const made = (await issue(ctx, admin)).body;
  const tpl = (await call(ctx, admin, 'GET', '/api/contract-templates')).body.templates.find((t) => t.id === 'tpl-pojisteni');
  const saved = await call(ctx, admin, 'POST', '/api/contract-templates', { ...tpl, body: '## Článek I | Nový text\n1. Úplně nové znění {{pocet}}.' });
  assert.equal(saved.status, 200);
  assert.equal((await call(ctx, admin, 'POST', '/api/contract-templates', { ...tpl, fields: [...tpl.fields, { ...tpl.fields[0] }] })).status, 400, 'duplicitní klíč');
  assert.doesNotMatch((await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.id}`)).body.html, /Úplně nové znění/, 'stará smlouva drží své znění');
  const fresh = (await issue(ctx, admin)).body;
  assert.match((await call(ctx, admin, 'GET', `/api/contracts/detail?id=${fresh.id}`)).body.html, /Úplně nové znění/);
  const preview = await call(ctx, admin, 'POST', '/api/contracts/preview', { template: { title: 'Test', body: 'Cena {{= a * 2 | $}}', fields: [{ key: 'a', label: 'A', type: 'number' }] }, values: { a: '21' }, partyName: 'X' });
  assert.match(preview.body.html, /42 \$/);
  const created = await call(ctx, admin, 'POST', '/api/contract-templates', { title: 'Vlastní předloha', body: 'Text {{x}}', fields: [{ key: 'x', label: 'X', type: 'text' }] });
  assert.equal(created.status, 200);
  assert.equal((await call(ctx, admin, 'DELETE', '/api/contract-templates', { id: created.body.id })).status, 200);
  assert.ok(!(await call(ctx, admin, 'GET', '/api/contracts')).body.templates.some((t) => t.title === 'Vlastní předloha'), 'archivovaná se nenabízí');
});

test('určené online ID: podepsat smí jen ten účet', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  assert.equal((await issue(ctx, admin, { signerOnlineId: 'abc' })).status, 400);
  const made = (await issue(ctx, admin, { signerOnlineId: '111222333444555666' })).body;
  const path = new URL(made.publicUrl).pathname;
  const wrong = await verifySigner(ctx, path, '999888777666555444');
  assert.match(await (await publicGet(ctx, path, { headers: { Cookie: wrong } })).text(), /může podepsat jen určená osoba/);
  assert.equal((await signForm(ctx, path, wrong, { name: 'Podvodník', agree: '1' })).status, 403);
  const right = await verifySigner(ctx, path, '111222333444555666');
  assert.equal((await signForm(ctx, path, right, { name: 'Robert Hale', agree: '1' })).status, 303);
  // the verification cookie is only good for its own contract
  const other = (await issue(ctx, admin)).body;
  assert.equal((await signForm(ctx, new URL(other.publicUrl).pathname, right, { name: 'X Y', agree: '1' })).status, 403);
});

test('pracovní smlouva: po podpisu ukazuje aktuální funkci a zařazení podle IS, text smlouvy zůstává', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT OR IGNORE INTO roster_positions (id, name, tag, sort_order, created_at) VALUES ('p-emt', 'EMT', 'EMT', 1, ?), ('p-para', 'Paramedic', 'PAR', 2, ?)").run(now, now);
  ctx.db.prepare("INSERT OR IGNORE INTO roster_departments (id, name, sort_order, created_at) VALUES ('d-ls', 'Letecká služba', 1, ?)").run(now);
  ctx.db.prepare("INSERT OR REPLACE INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at) VALUES ('777000111222333444', 'EMT', 12, 'Jane Carter', 1, ?, ?)").run(now, now);
  const made = (await call(ctx, admin, 'POST', '/api/contracts', {
    templateId: 'tpl-pracovni', partyKind: 'person', partyName: 'Jane Carter', partyAddress: '1995-03-12', signerOnlineId: '777000111222333444',
    validFrom: pragueToday(), validTo: '', indefinite: true,
    values: { funkce: 'EMT', oddeleni: 'bez zařazení do oddělení', zkusebni: '30 dní', plat: 'podle platového řádu', vyplata: 'jednou týdně', sluzba: 'pravidelně', vypoved: '7 dní' },
  })).body;
  assert.ok(made.id, JSON.stringify(made));
  let detail = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.id}`)).body;
  assert.doesNotMatch(detail.html, /ct-current/, 'před podpisem se neukazuje');
  assert.match(detail.html, /datum narození <span[^>]*>12\. 3\. 1995</, 'místo adresy datum narození');
  assert.doesNotMatch(detail.html, /bytem/);
  const noBirth = await call(ctx, admin, 'POST', '/api/contracts', { templateId: 'tpl-pracovni', partyKind: 'person', partyName: 'X Y', partyAddress: 'Grove Street 12', validFrom: pragueToday(), indefinite: true, values: { funkce: 'EMT', oddeleni: 'x', zkusebni: '0', plat: 'x', vyplata: 'x', sluzba: 'x', vypoved: 'x' } });
  assert.equal(noBirth.status, 400);
  assert.match(noBirth.body.error, /datum narození/);

  ctx.db.prepare("UPDATE contracts SET signed_at = ?, signed_name = 'Jane Carter', signed_online_id = '777000111222333444' WHERE id = ?").run(new Date(Date.now() - 86400e3).toISOString(), made.id);
  ctx.db.prepare("DELETE FROM roster_members WHERE discord_id = '777000111222333444'").run();
  detail = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.id}`)).body;
  assert.match(detail.html, /zatím nebyl zařazen/, 'nový člen podepisuje dřív, než dostane přístup na web');
  ctx.db.prepare("INSERT INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at) VALUES ('777000111222333444', 'PAR', 12, 'Jane Carter', 1, ?, ?)").run(now, now);
  ctx.db.prepare("INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES ('777000111222333444', 'd-ls', 0, ?)").run(now);
  ctx.db.prepare("INSERT INTO promotion_requests (id, discord_id, applicant_name, current_position, desired_position, status, created_at, decided_at) VALUES ('pr1', '777000111222333444', 'Jane Carter', 'EMT', 'Paramedic', 'approved', ?, ?)").run(now, now);
  detail = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.id}`)).body;
  assert.match(detail.html, /ct-current/);
  assert.match(detail.html, /Funkce: <b>Paramedic<\/b> \(od /, 'nová hodnost i datum povýšení');
  assert.match(detail.html, /Letecká služba/);
  assert.match(detail.html, /ve funkci <strong><span class="ct-fill">EMT/, 'text smlouvy se nemění');
  assert.equal(detail.contract.currentPosition, undefined, 'do JSON detailu se neposílá');

  const page = await (await worker.fetch(new Request(made.publicUrl), ctx.env, { waitUntil() {} })).text();
  assert.match(page, /Aktuální stav podle IS SAMS/);

  ctx.db.prepare("UPDATE roster_members SET active = 0 WHERE discord_id = '777000111222333444'").run();
  detail = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.id}`)).body;
  assert.match(detail.html, /už není veden v seznamu/);
});

test('ukončení pracovního poměru: způsob, poslední den, razítko po konci, zpět jen super admin', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  const today = pragueToday();
  const made = (await call(ctx, admin, 'POST', '/api/contracts', {
    templateId: 'tpl-pracovni', partyKind: 'person', partyName: 'John Miller', partyAddress: '1990-01-01', validFrom: shift(today, -40), validTo: '', indefinite: true,
    values: { funkce: 'EMT', oddeleni: 'bez zařazení do oddělení', zkusebni: '30 dní', plat: 'podle řádu', vyplata: 'jednou týdně', sluzba: 'pravidelně', vypoved: '7 dní' },
  })).body;
  const end = (body) => call(ctx, admin, 'POST', '/api/contracts/end', { id: made.id, ...body });
  assert.equal((await end({ kind: 'vypoved', date: today })).status, 400, 'nepodepsanou smlouvu jde jen zrušit');
  ctx.db.prepare("UPDATE contracts SET signed_at = ?, signed_name = 'John Miller' WHERE id = ?").run(new Date(Date.now() - 30 * 86400e3).toISOString(), made.id);
  assert.equal((await end({ kind: 'nic', date: today })).status, 400);
  assert.equal((await end({ kind: 'propusteni', date: today })).status, 400, 'propuštění bez důvodu');
  assert.equal((await end({ kind: 'vypoved', date: shift(today, -60) })).status, 400, 'před začátkem smlouvy');

  assert.equal((await end({ kind: 'vypoved', date: shift(today, 7), reason: 'odchod k SAFR' })).status, 200);
  assert.equal((await end({ kind: 'dohoda', date: today })).status, 400, 'podruhé ne');
  let detail = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.id}`)).body;
  assert.equal(detail.contract.state, 'active', 'do posledního dne platí');
  assert.equal(detail.contract.endKind, 'vypoved');
  assert.match(detail.html, /Pracovní poměr skončí <b>výpovědí zaměstnance<\/b>/);
  assert.doesNotMatch(detail.html, /ct-void/);

  ctx.db.prepare('UPDATE contracts SET valid_to = ? WHERE id = ?').run(shift(today, -1), made.id);
  detail = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.id}`)).body;
  assert.equal(detail.contract.state, 'expired');
  assert.match(detail.html, /PRACOVNÍ POMĚR SKONČIL DNE .*<br>VÝPOVĚDÍ ZAMĚSTNANCE/);
  assert.match(detail.html, /uzavírá se <span class="ct-fill">na dobu neurčitou/, 'text smlouvy se ukončením nemění');
  const page = await (await worker.fetch(new Request(made.publicUrl), ctx.env, { waitUntil() {} })).text();
  assert.match(page, /Pracovní poměr skončil/);
  assert.match(page, /odchod k SAFR/, 'důvod vidí i zaměstnanec');

  const plain = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, plain, 'DELETE', '/api/contracts/end', { id: made.id })).status, 403);
  assert.equal((await call(ctx, admin, 'DELETE', '/api/contracts/end', { id: made.id })).status, 200);
  detail = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.id}`)).body;
  assert.equal(detail.contract.state, 'active');
  assert.equal(detail.contract.validTo, null, 'zpět na dobu neurčitou');

  const other = (await issue(ctx, admin)).body;
  ctx.db.prepare("UPDATE contracts SET signed_at = ? WHERE id = ?").run(new Date().toISOString(), other.id);
  assert.equal((await call(ctx, admin, 'POST', '/api/contracts/end', { id: other.id, kind: 'dohoda', date: today })).status, 400, 'jen u pracovní smlouvy');
});

test('admin vidí a spravuje jen pracovní smlouvy; ostatní smlouvy a předlohy zůstávají super adminovi', async () => {
  const ctx = makeEnv();
  const plain = await login(ctx, '100', ADMIN);
  const sup = await login(ctx, '101', SUPER);
  const other = (await issue(ctx, sup)).body;
  const job = (await call(ctx, plain, 'POST', '/api/contracts', {
    templateId: 'tpl-pracovni', partyKind: 'person', partyName: 'Ann Lee', partyAddress: '1988-07-20', validFrom: pragueToday(), validTo: '', indefinite: true,
    values: { funkce: 'EMT', oddeleni: 'bez zařazení do oddělení', zkusebni: '30 dní', plat: 'podle řádu', vyplata: 'jednou týdně', sluzba: 'pravidelně', vypoved: '7 dní' },
  }));
  assert.equal(job.status, 200, JSON.stringify(job.body));
  const mine = (await call(ctx, plain, 'GET', '/api/contracts')).body.contracts.map((c) => c.id);
  assert.deepEqual(mine, [job.body.id]);
  assert.equal((await call(ctx, plain, 'GET', `/api/contracts/detail?id=${other.id}`)).status, 404);
  assert.equal((await call(ctx, plain, 'POST', '/api/contracts/cancel', { id: other.id })).status, 404);
  assert.equal((await call(ctx, plain, 'GET', `/api/contracts/detail?id=${job.body.id}`)).status, 200);
  assert.equal((await call(ctx, plain, 'POST', '/api/contracts/preview', { template: { title: 'X', body: 'Y', fields: [] } })).status, 403);
  assert.equal((await call(ctx, plain, 'POST', '/api/contract-templates', { title: 'X', body: 'Y' })).status, 403);
  assert.equal((await call(ctx, sup, 'GET', '/api/contracts')).body.contracts.length, 2, 'super admin vidí vše');
});

test('pracovní smlouva: zkušební doba 0 dní pro lidi, kteří už v SAMS slouží', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const tpl = (await call(ctx, admin, 'GET', '/api/contracts')).body.templates.find((t) => t.id === 'tpl-pracovni');
  const zero = tpl.fields.find((f) => f.key === 'zkusebni').options[0];
  assert.match(zero, /^0 dní/);
  const preview = (await call(ctx, admin, 'POST', '/api/contracts/preview', {
    templateId: 'tpl-pracovni', partyKind: 'person', partyName: 'Old Timer', partyAddress: '1970-05-05', validFrom: pragueToday(), indefinite: true,
    values: { funkce: 'Paramedic', oddeleni: 'bez zařazení do oddělení', zkusebni: zero, plat: 'podle řádu', vyplata: 'jednou týdně', sluzba: 'pravidelně', vypoved: '7 dní' },
  })).body;
  assert.match(preview.html, /Zkušební doba činí <span class="ct-fill">0 dní – zaměstnanec již v SAMS slouží/);
  assert.match(preview.html, /není-li zkušební doba sjednána, získává je dnem vzniku služebního poměru/);
});

test('předloha „zdravotní zajištění během výkonu služby“: pro libovolnou složku, výpočet pojistného a všechna pole se doplní', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  const template = (await call(ctx, admin, 'GET', '/api/contracts')).body.templates.find((t) => t.id === 'tpl-sluzba');
  assert.ok(template, 'předloha existuje');
  const values = Object.fromEntries(template.fields.map((field) => [field.key, field.default]));
  const made = await issue(ctx, admin, { templateId: 'tpl-sluzba', partyName: 'Los Santos Police Department', partyAddress: 'Mission Row, Los Santos', partyRep: 'Jack Daniels', partyRepRole: 'Chief of Police', validTo: shift(pragueToday(), 89), values: { ...values, pocet: '30', cena: '300' } });
  assert.equal(made.status, 200, JSON.stringify(made.body));
  const html = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.body.id}`)).body.html;
  assert.match(html, /Los Santos Police Department/);
  assert.match(html, /během výkonu služby/);
  assert.match(html, /9 000 \$/, '30 × 300 $ měsíčně');
  assert.match(html, /27 000 \$/, 'za tři měsíce');
  assert.match(html, /48 hodin od ošetření/);
  assert.match(html, /psychologickou podporu/);
  assert.doesNotMatch(html, /ct-fill empty/, 'nic nezůstalo nevyplněné');
});

test('pojištění na dobu neurčitou: platba za každý další měsíc, ne „za celou dobu“', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  for (const templateId of ['tpl-pojisteni', 'tpl-sluzba']) {
    const template = (await call(ctx, admin, 'GET', '/api/contracts')).body.templates.find((t) => t.id === templateId);
    const values = { ...Object.fromEntries(template.fields.map((field) => [field.key, field.default])), pocet: '20', cena: '300' };
    const open = await issue(ctx, admin, { templateId, validTo: '', indefinite: true, values });
    assert.equal(open.status, 200, JSON.stringify(open.body));
    const html = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${open.body.id}`)).body.html;
    assert.match(html.replace(/<[^>]+>/g, ''), /6 000 \$ měsíčně, a dále 6 000 \$ za každý další měsíc/, templateId);
    assert.doesNotMatch(html, /na dobu určitou|uplynutím sjednané doby/, templateId);
    assert.doesNotMatch(html, /za celou dobu trvání smlouvy/, templateId);
    assert.doesNotMatch(html, /\{\{/, 'žádné zbylé značky');
    const fixed = await issue(ctx, admin, { templateId, validTo: shift(pragueToday(), 89), values });
    const fixedHtml = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${fixed.body.id}`)).body.html;
    assert.match(fixedHtml.replace(/<[^>]+>/g, ''), /18 000 \$ za celou dobu trvání smlouvy/, templateId);
    assert.doesNotMatch(fixedHtml, /každý další měsíc/, templateId);
  }
});

test('převzetí hotovosti: potvrzení pod smlouvou i na odkazu druhé strany, mazat jen super admin', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  const made = await issue(ctx, superAdmin);
  assert.equal(made.status, 200, JSON.stringify(made.body));
  const bad = await call(ctx, superAdmin, 'POST', '/api/contracts/payments', { id: made.body.id, amount: 0, date: pragueToday(), purpose: 'pojistné', payer: 'Robert Hale' });
  assert.equal(bad.status, 400);
  const future = await call(ctx, superAdmin, 'POST', '/api/contracts/payments', { id: made.body.id, amount: 12500, date: shift(pragueToday(), 1), purpose: 'pojistné', payer: 'Robert Hale' });
  assert.equal(future.status, 400, 'ne v budoucnu');
  const paid = await call(ctx, superAdmin, 'POST', '/api/contracts/payments', { id: made.body.id, amount: 12500, date: pragueToday(), purpose: 'pojistné za listopad 2026', payer: 'Robert Hale' });
  assert.equal(paid.status, 200, JSON.stringify(paid.body));
  assert.equal(paid.body.number, `${made.body.number}/P1`);
  const detail = (await call(ctx, superAdmin, 'GET', `/api/contracts/detail?id=${made.body.id}`)).body;
  assert.equal(detail.contract.payments.length, 1);
  const text = detail.html.replace(/<[^>]+>/g, '');
  assert.match(text, /Potvrzení o převzetí hotovosti/);
  assert.match(text, /12 500 \$/);
  assert.match(text, /od Robert Hale za San Andreas State Police/);
  assert.match(text, /pojistné za listopad 2026/);
  const token = new URL(made.body.publicUrl).pathname.split('/').pop();
  const page = await (await worker.fetch(new Request(`https://ems.test/smlouva/${token}`), ctx.env, { waitUntil() {} })).text();
  assert.match(page, /Potvrzení o převzetí hotovosti/, 'druhá strana potvrzení vidí');
  const admin = await login(ctx, '102', ADMIN);
  const cancelled = await issue(ctx, superAdmin);
  await call(ctx, superAdmin, 'POST', '/api/contracts/cancel', { id: cancelled.body.id, reason: 'x' });
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/contracts/payments', { id: cancelled.body.id, amount: 5, date: pragueToday(), purpose: 'platba', payer: 'Robert Hale' })).status, 400, 'zrušená smlouva');
  const paymentId = detail.contract.payments[0].id;
  assert.notEqual((await call(ctx, admin, 'DELETE', '/api/contracts/payments', { id: paymentId })).status, 200);
  assert.equal((await call(ctx, superAdmin, 'DELETE', '/api/contracts/payments', { id: paymentId })).status, 200);
  assert.equal((await call(ctx, superAdmin, 'GET', `/api/contracts/detail?id=${made.body.id}`)).body.contract.payments.length, 0);
});

// visitor sign-in on the public site (online ID, identify only)
async function visitorCookie(ctx, id) {
  const start = await publicGet(ctx, '/prihlaseni?next=%2Fsmlouvy');
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent, async (url) => (url.endsWith('/api/oauth2/token') ? Response.json({ access_token: 't' }) : url.endsWith('/users/@me') ? Response.json({ id, username: `u${id}` }) : null));
  try {
    const callback = await publicGet(ctx, `/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } });
    assert.equal(callback.headers.get('location'), '/smlouvy');
    return callback.headers.getSetCookie().find((v) => v.startsWith('ems_visitor=')).split(';')[0];
  } finally {
    globalThis.fetch = original;
  }
}

test('Můj účet: po přihlášení online ID jen smlouvy tohoto ID (podepsané nebo čekající na jeho podpis)', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  const mine = (await issue(ctx, admin, { signerOnlineId: '555666777888999' })).body;
  const cancelled = (await issue(ctx, admin, { signerOnlineId: '555666777888999', partyName: 'Zrušená Firma' })).body;
  await call(ctx, admin, 'POST', '/api/contracts/cancel', { id: cancelled.id, reason: 'x' });
  await issue(ctx, admin, { signerOnlineId: '111111111111111', partyName: 'Cizí Firma' });
  const anonymous = await (await publicGet(ctx, '/ucet')).text();
  assert.match(anonymous, /Přihlásit se online ID/);
  assert.doesNotMatch(anonymous, /SAMS-SM-/);
  assert.doesNotMatch(anonymous, /Discord/i, 'na veřejném webu „online ID“');
  const cookie = await visitorCookie(ctx, '555666777888999');
  const page = await (await publicGet(ctx, '/ucet', { headers: { Cookie: cookie } })).text();
  assert.match(page, new RegExp(mine.number));
  assert.match(page, new RegExp(new URL(mine.publicUrl).pathname));
  assert.match(page, /Čeká na váš podpis/);
  assert.doesNotMatch(page, /Cizí Firma|Zrušená Firma/);
  const other = await (await publicGet(ctx, '/ucet', { headers: { Cookie: await visitorCookie(ctx, '222222222222222') } })).text();
  assert.match(other, /žádnou žádost, smlouvu ani certifikát/);
  assert.doesNotMatch(other, /SAMS-SM-/);
});

test('potvrzení o převzetí hotovosti podepíše předávající na odkazu smlouvy po ověření online ID', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  const made = (await issue(ctx, admin)).body;
  const paid = (await call(ctx, admin, 'POST', '/api/contracts/payments', { id: made.id, amount: 12500, date: pragueToday(), purpose: 'pojistné za listopad 2026', payer: 'Robert Hale' })).body;
  const path = new URL(made.publicUrl).pathname;
  const before = await (await publicGet(ctx, path)).text();
  assert.match(before, /čeká na podpis/);
  const cookie = await verifySigner(ctx, path, '888777666555444');
  const page = await (await publicGet(ctx, path, { headers: { Cookie: cookie } })).text();
  assert.match(page, /Podpis potvrzení o převzetí hotovosti/);
  assert.match(page, new RegExp(`name="receipt" value="${paid.id}"`));
  const noAgree = await signForm(ctx, path, cookie, { receipt: paid.id, name: 'Robert Hale' });
  assert.equal(noAgree.status, 400);
  const signed = await signForm(ctx, path, cookie, { receipt: paid.id, name: 'Robert J. Hale', agree: '1' });
  assert.equal(signed.status, 303);
  const after = await (await publicGet(ctx, path)).text();
  assert.match(after, /Robert J\. Hale/);
  assert.match(after, /Podepsáno elektronicky .* ověřeno přes online ID/);
  assert.doesNotMatch(after, /888777666555444/, 'online ID se veřejně neukazuje');
  assert.equal((await signForm(ctx, path, cookie, { receipt: paid.id, name: 'Někdo Jiný', agree: '1' })).status, 400, 'podruhé ne');
  const payment = (await call(ctx, admin, 'GET', `/api/contracts/detail?id=${made.id}`)).body.contract.payments[0];
  assert.equal(payment.payerSignedName, 'Robert J. Hale');
  assert.equal(payment.payerOnlineId, '888777666555444');
  assert.equal((await signForm(ctx, path, '', { receipt: paid.id, name: 'X Y Z', agree: '1' })).status, 400);
});

test('číslo smlouvy: po smazání starší smlouvy se další vystaví s novým číslem, nekoliduje s existující', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  const first = await issue(ctx, admin);
  const second = await issue(ctx, admin);
  const third = await issue(ctx, admin);
  assert.match(third.body.number, /-003$/);
  assert.equal((await call(ctx, admin, 'DELETE', '/api/contracts', { id: first.body.id })).status, 200);
  const next = await issue(ctx, admin);
  assert.equal(next.status, 200, JSON.stringify(next.body));
  assert.match(next.body.number, /-004$/, 'nejvyšší číslo + 1, ne počet + 1');
  assert.notEqual(next.body.number, second.body.number);
});

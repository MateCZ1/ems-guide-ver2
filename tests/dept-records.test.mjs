// Záznamy oddělení — against real SQLite (see tests/support/real-worker.mjs).
// Roster: 100 admin, 101 super admin, 2 Diego (EMT, Cardiology), 3 Carla (Chief of Cardiology), 4 Olga (no department).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';

const POSUDEK = {
  departmentId: 'kardiotest', name: 'Psychologický posudek', prefix: 'psy', subjectLabel: 'Posuzovaná osoba',
  fields: [
    { type: 'choice', label: 'Účel', options: ['Nástup', 'Zbrojní průkaz'], required: true },
    { type: 'textarea', label: 'Závěr', required: true },
    { type: 'person', label: 'Přítomen' },
  ],
};
function priceItem(ctx) {
  const at = '2026-01-01T00:00:00.000Z';
  ctx.db.prepare("INSERT OR IGNORE INTO price_sections (id, name, sort_order, created_at) VALUES ('ps-psy', 'Psychologie', 0, ?)").run(at);
  ctx.db.prepare("INSERT OR IGNORE INTO price_items (id, section_id, name, price, sort_order, updated_at) VALUES ('pi-psy', 'ps-psy', 'Psychologický posudek', 750, 0, ?)").run(at);
}

test('Chief navrhne druh záznamu; člen ho napíše, číslo podle zkratky, formulář se kontroluje', async () => {
  const ctx = makeEnv();
  const carla = await login(ctx, '3', READER);
  const diego = await login(ctx, '2', READER);
  const olga = await login(ctx, '4', READER);
  assert.equal((await call(ctx, diego, 'POST', '/api/dept-records/types', POSUDEK)).status, 403, 'člen druhy nespravuje');
  const created = await call(ctx, carla, 'POST', '/api/dept-records/types', POSUDEK);
  assert.equal(created.status, 200, JSON.stringify(created.body));
  assert.equal((await call(ctx, carla, 'POST', '/api/dept-records/types', { ...POSUDEK, name: 'Jiný' })).body.error, 'Zkratku PSY už má záznam „Psychologický posudek“.');

  const list = (await call(ctx, diego, 'GET', '/api/dept-records?departmentId=kardiotest')).body;
  const type = list.types[0];
  assert.equal(type.canWrite, true);
  assert.equal((await call(ctx, olga, 'GET', '/api/dept-records?departmentId=kardiotest')).status, 403, 'cizí oddělení');

  const [purpose, conclusion, present] = type.fields;
  const missing = await call(ctx, diego, 'POST', '/api/dept-records', { typeId: type.id, subjectName: 'John Smith', values: { [purpose.id]: 'Nástup' } });
  assert.equal(missing.body.error, 'Vyplň „Závěr“.');
  const bad = await call(ctx, diego, 'POST', '/api/dept-records', { typeId: type.id, subjectName: 'John Smith', values: { [purpose.id]: 'Podvrh', [conclusion.id]: 'Způsobilý.' } });
  assert.equal(bad.body.error, 'Vyplň „Účel“.', 'jen nabídnuté možnosti');
  const saved = await call(ctx, diego, 'POST', '/api/dept-records', { typeId: type.id, subjectName: 'John Smith', values: { [purpose.id]: 'Nástup', [conclusion.id]: 'Způsobilý k výkonu služby.', [present.id]: '3' } });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.match(saved.body.number, /^PSY-\d{4}-001$/);

  const detail = (await call(ctx, diego, 'GET', `/api/dept-records/detail?id=${saved.body.id}`)).body;
  assert.equal(detail.record.values[present.id].name, 'Carla Chief', 'zaměstnanec ze seznamu');
  assert.match(detail.html, /Psychologický posudek/);
  assert.match(detail.html, /Způsobilý k výkonu služby/);
  assert.equal(detail.canPublish, false, 'zveřejňuje jen vedení oddělení');

  // the form changes later: the record keeps its own copy, a correction keeps dropped fields
  await call(ctx, carla, 'POST', '/api/dept-records/types', { ...POSUDEK, id: type.id, fields: [{ id: conclusion.id, type: 'textarea', label: 'Závěr posudku', required: true }] });
  const again = (await call(ctx, diego, 'GET', `/api/dept-records/detail?id=${saved.body.id}`)).body;
  assert.deepEqual(again.record.form.fields.map((f) => f.label), ['Účel', 'Závěr', 'Přítomen']);
  const fixed = await call(ctx, diego, 'POST', '/api/dept-records', { id: saved.body.id, values: { [conclusion.id]: 'Způsobilý.', [purpose.id]: 'Nástup' } });
  assert.equal(fixed.status, 200);
  const after = (await call(ctx, diego, 'GET', `/api/dept-records/detail?id=${saved.body.id}`)).body;
  assert.deepEqual(after.record.form.fields.map((f) => f.label), ['Závěr posudku', 'Účel', 'Přítomen']);
  assert.equal(after.record.values[purpose.id], 'Nástup');
  assert.ok(after.record.editedAt);
  assert.equal((await call(ctx, carla, 'POST', '/api/dept-records/types', { ...POSUDEK, id: type.id, prefix: 'PSYX' })).status, 400, 'zkratku s očíslovanými záznamy nejde změnit');
});

test('důvěrný druh čte jen autor a vedení; psát mohou jen vybrané hodnosti', async () => {
  const ctx = makeEnv();
  const carla = await login(ctx, '3', READER);
  const diego = await login(ctx, '2', READER);
  ctx.db.prepare("INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES ('4', 'kardiotest', 0, ?)").run(new Date().toISOString());
  const olga = await login(ctx, '4', READER);
  const { body: { id: typeId } } = await call(ctx, carla, 'POST', '/api/dept-records/types', { ...POSUDEK, visibility: 'author' });
  const type = (await call(ctx, diego, 'GET', '/api/dept-records?departmentId=kardiotest')).body.types[0];
  const values = { [type.fields[0].id]: 'Nástup', [type.fields[1].id]: 'Text.' };
  const { body: { id } } = await call(ctx, diego, 'POST', '/api/dept-records', { typeId, subjectName: 'John Smith', values });
  assert.equal((await call(ctx, olga, 'GET', `/api/dept-records/detail?id=${id}`)).status, 404, 'kolega cizí důvěrný záznam nevidí');
  assert.equal((await call(ctx, olga, 'GET', '/api/dept-records?departmentId=kardiotest')).body.records.length, 0);
  assert.equal((await call(ctx, carla, 'GET', '/api/dept-records?departmentId=kardiotest')).body.records.length, 1, 'Chief ano');

  // only ranks picked by the Chief may write (an empty list = the leaders only)
  await call(ctx, carla, 'POST', '/api/dept-records/types', { ...POSUDEK, id: typeId, fields: type.fields, writeRanks: [] });
  ctx.db.prepare("UPDATE roster_departments SET ranks_enabled = 1 WHERE id = 'kardiotest'").run();
  assert.equal((await call(ctx, diego, 'POST', '/api/dept-records', { typeId, subjectName: 'John Smith', values })).status, 403);
  assert.equal((await call(ctx, carla, 'POST', '/api/dept-records', { typeId, subjectName: 'John Smith', values })).status, 200, 'vedení může vždy');
});

test('cena jde do Financí jako příjem oddělení; zrušením zmizí; zveřejnění odkazem', async () => {
  const ctx = makeEnv();
  priceItem(ctx);
  const carla = await login(ctx, '3', READER);
  const diego = await login(ctx, '2', READER);
  const { body: { id: typeId } } = await call(ctx, carla, 'POST', '/api/dept-records/types', { ...POSUDEK, priceMode: 'required' });
  const type = (await call(ctx, diego, 'GET', '/api/dept-records?departmentId=kardiotest')).body.types[0];
  const values = { [type.fields[0].id]: 'Nástup', [type.fields[1].id]: 'Text.' };
  const noPrice = await call(ctx, diego, 'POST', '/api/dept-records', { typeId, subjectName: 'John Smith', values });
  assert.match(noPrice.body.error, /Zaznamenej cenu/);
  const saved = await call(ctx, diego, 'POST', '/api/dept-records', { typeId, subjectName: 'John Smith', values, price: { items: [{ id: 'pi-psy', qty: 1, price: 1 }], agency: 'safr' } });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const income = ctx.db.prepare('SELECT amount, category, direction, note FROM expenses WHERE record_id = ?').get(saved.body.id);
  assert.deepEqual([income.amount, income.category, income.direction], [750, 'dept_record', 'in'], 'cena z ceníku na serveru, ne z prohlížeče');
  assert.match(income.note, new RegExp(`· Psychologický posudek ${saved.body.number} — John Smith$`));
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM agency_treatments').get().n, 0, 'nikdy ošetření složky');

  const publish = await call(ctx, carla, 'POST', '/api/dept-records/publish', { id: saved.body.id, public: true });
  assert.match(publish.body.publicUrl, /\/dokument\/[a-f0-9]{36}$/);
  assert.equal((await call(ctx, diego, 'POST', '/api/dept-records/publish', { id: saved.body.id, public: true })).status, 403);

  await call(ctx, diego, 'POST', '/api/dept-records/cancel', { id: saved.body.id, reason: 'omyl' });
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM expenses WHERE record_id = ?').get(saved.body.id).n, 0);
  assert.equal(ctx.db.prepare('SELECT public_token FROM dept_records WHERE id = ?').get(saved.body.id).public_token, null, 'zrušený záznam už není veřejný');
});

test('prémii za druh záznamu nastavuje jen super admin; autor ji dostane ve výpočtu', async () => {
  const ctx = makeEnv();
  const carla = await login(ctx, '3', READER);
  const diego = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  const sup = await login(ctx, '101', SUPER);
  const { body: { id: typeId } } = await call(ctx, carla, 'POST', '/api/dept-records/types', POSUDEK);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/dept-records/bonus', { id: typeId, amount: 300 })).status, 403);
  assert.equal((await call(ctx, carla, 'POST', '/api/dept-records/types', { ...POSUDEK, id: typeId, bonusAmount: 9999 })).status, 200);
  assert.equal(ctx.db.prepare('SELECT bonus_amount FROM dept_record_types').get().bonus_amount, 0, 'Chief si prémii nenastaví');
  assert.equal((await call(ctx, sup, 'POST', '/api/admin/dept-records/bonus', { id: typeId, amount: 300 })).status, 200);
  assert.deepEqual((await call(ctx, sup, 'GET', '/api/admin/dept-records/types')).body.types.filter((t) => t.id === typeId).map((t) => t.bonusAmount), [300]);

  const type = (await call(ctx, diego, 'GET', '/api/dept-records?departmentId=kardiotest')).body.types[0];
  const values = { [type.fields[0].id]: 'Nástup', [type.fields[1].id]: 'Text posudku.' };
  await call(ctx, diego, 'POST', '/api/dept-records', { typeId, subjectName: 'John Smith', values });
  const { body: { id: second } } = await call(ctx, diego, 'POST', '/api/dept-records', { typeId, subjectName: 'Jane Doe', values });
  let row = (await call(ctx, sup, 'GET', '/api/admin/duty')).body.rows.find((r) => r.discordId === '2');
  assert.equal(row.deptRecords, 2);
  assert.equal(row.deptAmount, 600);
  assert.equal(row.amount, 600);

  // a later change of the rate leaves written records alone; a cancelled one doesn't count
  await call(ctx, sup, 'POST', '/api/admin/dept-records/bonus', { id: typeId, amount: 0 });
  await call(ctx, diego, 'POST', '/api/dept-records/cancel', { id: second });
  row = (await call(ctx, sup, 'GET', '/api/admin/duty')).body.rows.find((r) => r.discordId === '2');
  assert.equal(row.deptAmount, 300);
  const review = (await call(ctx, sup, 'GET', '/api/admin/duty/records')).body.items.filter((item) => item.kind === 'dept');
  assert.equal(review.length, 1);
  await call(ctx, sup, 'POST', '/api/admin/duty/exclude', { kind: 'dept', id: review[0].id, excluded: true, note: 'test' });
  assert.equal((await call(ctx, sup, 'GET', '/api/admin/duty')).body.rows.find((r) => r.discordId === '2')?.deptAmount || 0, 0);
});

test('klikací pole: dlaždice (jedna / více možností) a nadpisy částí', async () => {
  const ctx = makeEnv();
  const carla = await login(ctx, '3', READER);
  const created = await call(ctx, carla, 'POST', '/api/dept-records/types', {
    departmentId: 'kardiotest', name: 'Vyšetření', prefix: 'vys', subjectLabel: 'Pacient',
    fields: [
      { type: 'heading', label: 'Stav', required: true },
      { type: 'tiles', label: 'Důvod', options: ['Úraz', 'Nemoc'], required: true },
      { type: 'multi', label: 'Nálezy', options: ['Rána', 'Krvácení', 'Zlomenina'] },
      { type: 'yesno', label: 'K9' },
      { type: 'heading', label: 'Závěr' },
      { type: 'textarea', label: 'Doporučení' },
    ],
  });
  assert.equal(created.status, 200, JSON.stringify(created.body));
  const type = (await call(ctx, carla, 'GET', '/api/dept-records?departmentId=kardiotest')).body.types[0];
  const [head, reason, findings, k9] = type.fields;
  assert.equal(head.required, false, 'nadpis není povinný');
  assert.equal((await call(ctx, carla, 'POST', '/api/dept-records', { typeId: type.id, subjectName: 'Rex', values: { [reason.id]: 'Jiné' } })).body.error, 'Vyplň „Důvod“.', 'jen nabídnuté dlaždice');
  const saved = await call(ctx, carla, 'POST', '/api/dept-records', { typeId: type.id, subjectName: 'Rex', values: { [head.id]: 'x', [reason.id]: 'Úraz', [findings.id]: ['Zlomenina', 'Rána', 'Podvrh'], [k9.id]: 'ano' } });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const detail = (await call(ctx, carla, 'GET', `/api/dept-records/detail?id=${saved.body.id}`)).body;
  assert.deepEqual(detail.record.values[findings.id], ['Rána', 'Zlomenina'], 'v pořadí formuláře, bez neznámých');
  assert.equal(detail.record.values[head.id], undefined, 'nadpis nemá hodnotu');
  assert.match(detail.html, /I\. STAV[\s\S]*Rána, Zlomenina[\s\S]*Ano[\s\S]*II\. ZÁVĚR[\s\S]*Doporučení/);
});

test('kartotéka: záznamy se seskupí podle identifikátoru (číslo čipu), údaje z nejnovějšího', async () => {
  const ctx = makeEnv();
  const carla = await login(ctx, '3', READER);
  const make = (name, prefix, fields) => call(ctx, carla, 'POST', '/api/dept-records/types', { departmentId: 'kardiotest', name, prefix, subjectLabel: 'Zvíře', fields });
  assert.equal((await make('Zpráva', 'zpr', [
    { type: 'heading', label: 'Pacient' },
    { type: 'tiles', label: 'Druh', options: ['Pes', 'Kočka'] },
    { type: 'registry', label: 'Číslo mikročipu' },
    { type: 'registry', label: 'Druhý čip' },
    { type: 'heading', label: 'Nález' },
    { type: 'text', label: 'Diagnóza' },
  ])).status, 200);
  assert.equal((await make('Osvědčení', 'osv', [{ type: 'registry', label: 'Číslo mikročipu' }, { type: 'tiles', label: 'Plemeno', options: ['Malinois', 'Ovčák'] }])).status, 200);
  const types = (await call(ctx, carla, 'GET', '/api/dept-records?departmentId=kardiotest')).body.types;
  const report = types.find((t) => t.name === 'Zpráva');
  const cert = types.find((t) => t.name === 'Osvědčení');
  assert.deepEqual(report.fields.map((f) => f.type), ['heading', 'tiles', 'registry', 'text', 'heading', 'text'], 'jen jeden identifikátor na formulář');
  const [, kind, chip, , , diagnosis] = report.fields;
  assert.equal((await call(ctx, carla, 'POST', '/api/dept-records', { typeId: report.id, subjectName: 'Rex', values: { [chip.id]: '9*9' } })).body.error, '„Číslo mikročipu“ může obsahovat jen písmena a číslice (3 až 40 znaků).');
  await call(ctx, carla, 'POST', '/api/dept-records', { typeId: report.id, subjectName: 'Rex', values: { [kind.id]: 'Pes', [chip.id]: '203 098 100 123 456', [diagnosis.id]: 'Zlomenina' } });
  await call(ctx, carla, 'POST', '/api/dept-records', { typeId: report.id, subjectName: 'Micka', values: { [kind.id]: 'Kočka', [chip.id]: '203098100999999' } });
  await call(ctx, carla, 'POST', '/api/dept-records', { typeId: report.id, subjectName: 'Bez čipu', values: { [kind.id]: 'Pes' } });
  await call(ctx, carla, 'POST', '/api/dept-records', { typeId: cert.id, subjectName: 'Rex', values: { [cert.fields[0].id]: '203098100123456', [cert.fields[1].id]: 'Malinois' } });
  const reg = (await call(ctx, carla, 'GET', '/api/dept-records/registry?departmentId=kardiotest')).body;
  assert.equal(reg.keyLabel, 'Číslo mikročipu');
  assert.deepEqual(reg.entries.map((e) => [e.key, e.subjectName, e.records.length]), [['203098100123456', 'Rex', 2], ['203098100999999', 'Micka', 1]]);
  assert.deepEqual(reg.entries[0].profile, [{ label: 'Plemeno', value: 'Malinois' }, { label: 'Druh', value: 'Pes' }], 'údaje z první části, novější první; diagnóza ne');
  assert.deepEqual(reg.entries[0].records.map((r) => r.typeName), ['Osvědčení', 'Zpráva']);
});

test('platnost: kartotéka ukáže do kdy platí nejnovější osvědčení, v 9:00 přijde upozornění týden předem a v den konce', async () => {
  const ctx = makeEnv();
  const carla = await login(ctx, '3', READER);
  assert.equal((await call(ctx, carla, 'POST', '/api/dept-records/types', { departmentId: 'kardiotest', name: 'Osvědčení', prefix: 'osv', subjectLabel: 'Pes', fields: [
    { type: 'registry', label: 'Čip' }, { type: 'date', label: 'Datum prohlídky' }, { type: 'validity', label: 'Platnost', options: ['6 měsíců', '12 měsíců', 'Do kontroly'] },
  ] })).status, 200);
  const type = (await call(ctx, carla, 'GET', '/api/dept-records?departmentId=kardiotest')).body.types[0];
  const [chip, date, validity] = type.fields;
  const write = (name, key, day, valid) => call(ctx, carla, 'POST', '/api/dept-records', { typeId: type.id, subjectName: name, values: { [chip.id]: key, [date.id]: day, [validity.id]: valid } });
  assert.equal((await write('Ares', 'AA1', '2025-12-01', '12 měsíců')).status, 200); // older — replaced by the next one
  await write('Ares', 'AA1', '2026-01-08', '6 měsíců'); // → 2026-07-08
  await write('Bobo', 'BB2', '2025-07-01', '12 měsíců'); // → 2026-07-01
  await write('Cid', 'CC3', '2026-03-01', '12 měsíců');
  await write('Dax', 'DD4', '2026-06-01', 'Do kontroly');
  const reg = (await call(ctx, carla, 'GET', '/api/dept-records/registry?departmentId=kardiotest')).body.entries;
  assert.deepEqual(Object.fromEntries(reg.map((e) => [e.key, e.validity.until])), { AA1: '2026-07-08', BB2: '2026-07-01', CC3: '2027-03-01', DD4: null });
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent);
  try {
    // 07:00 UTC = 09:00 in Prague (summer time)
    const pending = [];
    await worker.scheduled({ cron: '0 * * * *', scheduledTime: Date.parse('2026-07-01T07:00:00Z') }, ctx.env, { waitUntil: (p) => pending.push(p) });
    await Promise.all(pending);
  } finally { globalThis.fetch = original; }
  const bells = ctx.db.prepare("SELECT message, link FROM notifications WHERE discord_id = '3' AND kind = 'record_expiring' ORDER BY message").all();
  assert.equal(bells.length, 2, JSON.stringify(bells));
  assert.match(bells[0].message, /Ares \(Čip AA1\): platnost končí za 7 dní/);
  assert.match(bells[1].message, /Bobo \(Čip BB2\): platnost končí dnes/);
  assert.equal(bells[0].link, 'department/kardiotest/records/kartoteka~AA1');
});

test('číslo záznamu oddělení: i po víc smazaných navazuje na nejvyšší', async () => {
  const ctx = makeEnv();
  const carla = await login(ctx, '3', READER);
  await call(ctx, carla, 'POST', '/api/dept-records/types', { departmentId: 'kardiotest', name: 'Zpráva', prefix: 'zpr', subjectLabel: 'Pacient', fields: [{ type: 'text', label: 'Poznámka' }] });
  const type = (await call(ctx, carla, 'GET', '/api/dept-records?departmentId=kardiotest')).body.types[0];
  const write = () => call(ctx, carla, 'POST', '/api/dept-records', { typeId: type.id, subjectName: 'Rex', values: {} });
  const made = await write();
  assert.equal(made.status, 200, JSON.stringify(made.body));
  ctx.db.prepare('UPDATE dept_records SET number = ? WHERE id = ?').run(made.body.number.replace(/\d{3}$/, '009'), made.body.id);
  assert.match((await write()).body.number, /-010$/);
});

test('pole zaměstnanec „jen členové oddělení“: nabídka i server pustí jen členy', async () => {
  const ctx = makeEnv();
  const carla = await login(ctx, '3', READER); // Chief of kardiotest; Diego (2) is a member, Olga (4) is not
  await call(ctx, carla, 'POST', '/api/dept-records/types', { departmentId: 'kardiotest', name: 'Let', prefix: 'let', subjectLabel: 'Pacient', fields: [
    { type: 'person', label: 'Pilot', required: true, onlyDept: true }, { type: 'person', label: 'Svědek' },
  ] });
  const list = (await call(ctx, carla, 'GET', '/api/dept-records?departmentId=kardiotest')).body;
  const [pilot, witness] = list.types[0].fields;
  assert.equal(pilot.onlyDept, true);
  assert.equal(witness.onlyDept, undefined);
  assert.equal(list.staff.find((s) => s.id === '2').member, true);
  assert.equal(list.staff.find((s) => s.id === '4').member, false);
  const write = (who) => call(ctx, carla, 'POST', '/api/dept-records', { typeId: list.types[0].id, subjectName: 'John Doe', values: { [pilot.id]: who, [witness.id]: '4' } });
  assert.equal((await write('4')).body.error, 'Do pole „Pilot“ jde vybrat jen člen oddělení.');
  const ok = await write('2');
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
});

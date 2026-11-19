// Lékařské záznamy: vystavují lékaři od nastavené hodnosti a vedení, číst může
// každý v intranetu, pacient je otevře na odkazu nebo podle ID bez přihlášení.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

const publicGet = async (ctx, path) => worker.fetch(new Request(`https://ems.test${path}`), ctx.env, { waitUntil() {} });
const surgery = (extra = {}) => ({
  kind: 'report', patientName: 'John Smith', patientBirth: '1990-04-02',
  fields: { examAt: '2026-10-20T13:10', mainDx: { code: 'K35.8', name: 'Akutní apendicitida, jiná a NS' }, treatment: 'Operativně', opAt: '2026-10-20T14:30', opProcedure: 'Laparoskopická apendektomie', opTechnique: 'Bez komplikací.\n\nRána uzavřena.', meds: [{ name: 'Cefazolin', dose: '2 g', route: 'IV' }] },
  ...extra,
});

test('lékařský záznam: vystaví vedení, pacient ho otevře na odkazu i podle ID; zaměstnanec pod hodností jen čte', async () => {
  const ctx = makeEnv();
  ctx.db.prepare("DELETE FROM roster_positions WHERE id LIKE 'pos-%'").run(); // keep the real ladder (EMT is at the bottom)
  const admin = await login(ctx, '100', ADMIN);
  const reader = await login(ctx, '2', READER); // EMT

  assert.equal((await call(ctx, admin, 'POST', '/api/medical-records', surgery({ fields: { examAt: '2026-10-20T13:10', treatment: 'Operativně', opAt: '2026-10-20T14:30' } }))).status, 400, 'povinná pole');
  const issued = await call(ctx, admin, 'POST', '/api/medical-records', surgery());
  assert.equal(issued.status, 200);
  assert.match(issued.body.number, /^SAMS-LZ-\d{4}-001$/);
  assert.match(issued.body.code, /^[A-Z0-9]{4}-[A-Z0-9]{4}$/);

  // everyone in the intranet can search and read; the EMT can't issue
  const list = (await call(ctx, reader, 'GET', '/api/medical-records?q=smith')).body;
  assert.equal(list.canIssue, false);
  assert.equal(list.records.length, 1);
  assert.equal((await call(ctx, reader, 'GET', `/api/medical-records/detail?id=${issued.body.id}`)).status, 200);
  assert.equal((await call(ctx, reader, 'POST', '/api/medical-records', surgery())).status, 403);
  assert.equal((await call(ctx, reader, 'POST', '/api/medical-records/cancel', { id: issued.body.id })).status, 403);

  // public: the link and the ID, without logging in
  const token = issued.body.publicUrl.split('/zaznam/')[1];
  const page = await (await publicGet(ctx, `/zaznam/${token}`)).text();
  assert.match(page, /Lékařská zpráva/);
  assert.match(page, /Medical Examination, Treatment &amp; Operative Report/);
  assert.match(page, /John Smith/);
  assert.match(page, /Laparoskopická apendektomie/);
  assert.match(page, /MKN-10: <b>K35\.8<\/b>/);
  assert.match(page, /20\.10\.2026 – 14:30/);
  assert.match(page, /<td>Cefazolin<\/td><td>2 g<\/td><td>i\.v\.<\/td>/);
  assert.match(page, /VI\. OPERAČNÍ VÝKON/);
  const found = await publicGet(ctx, `/zaznam?kod=${issued.body.code.toLowerCase()}`);
  assert.equal(found.status, 303);
  assert.equal(found.headers.get('location'), `/zaznam/${token}`);
  assert.equal((await publicGet(ctx, '/zaznam?kod=ZZZZ-9999')).status, 404);
  assert.equal((await publicGet(ctx, '/zaznam/nonsense')).status, 404);

  // the issuer corrects and cancels it
  assert.equal((await call(ctx, admin, 'POST', '/api/medical-records', surgery({ id: issued.body.id, patientName: 'John A. Smith' }))).status, 200);
  assert.equal((await call(ctx, admin, 'POST', '/api/medical-records/cancel', { id: issued.body.id, reason: 'chybný pacient' })).status, 200);
  const cancelled = await (await publicGet(ctx, `/zaznam/${token}`)).text();
  assert.match(cancelled, /Záznam byl zrušen/);
  assert.match(cancelled, /John A\. Smith/);
  assert.equal((await call(ctx, admin, 'POST', '/api/medical-records', surgery({ id: issued.body.id }))).status, 400, 'zrušený už opravit nejde');
  assert.equal((await call(ctx, admin, 'DELETE', '/api/medical-records', { id: issued.body.id })).status, 403, 'mazat smí jen super admin');
});

test('lékařský záznam: od nastavené hodnosti výš vystaví i zaměstnanec, který není vedení', async () => {
  const ctx = makeEnv();
  const now = new Date().toISOString();
  ctx.db.prepare("DELETE FROM roster_positions").run();
  ctx.db.prepare("INSERT INTO roster_positions (id, name, tag, sort_order, created_at) VALUES ('p-ap', 'Attending Physician', 'PM', 40, ?), ('p-int', 'Resident Doctor', 'RES', 60, ?), ('p-emt', 'EMT', 'EMT', 110, ?)").run(now, now, now);
  const doctor = await login(ctx, '3', READER); // tag PM = Attending Physician
  const emt = await login(ctx, '2', READER);
  const sup = await login(ctx, '101', SUPER);
  // default: "Resident Doctor" and up
  assert.equal((await call(ctx, doctor, 'GET', '/api/medical-records')).body.canIssue, true);
  assert.equal((await call(ctx, emt, 'GET', '/api/medical-records')).body.canIssue, false);
  const sick = await call(ctx, doctor, 'POST', '/api/medical-records', { kind: 'sickleave', patientName: 'Jane Doe', fields: { from: '2026-10-20', to: '2026-10-27', regime: 'Klidový režim.' } });
  assert.equal(sick.status, 200);
  const html = (await call(ctx, doctor, 'GET', `/api/medical-records/detail?id=${sick.body.id}`)).body.html;
  assert.match(html, /je od <b>20\.10\.2026<\/b> předpokládaně do <b>27\.10\.2026<\/b> v dočasné pracovní neschopnosti/);

  // a super admin raises the bar above the doctor
  assert.equal((await call(ctx, doctor, 'POST', '/api/medical-records/settings', { minPositionId: 'p-emt' })).status, 403);
  await call(ctx, sup, 'POST', '/api/medical-records/settings', { minPositionId: 'p-ap' });
  assert.equal((await call(ctx, doctor, 'GET', '/api/medical-records')).body.canIssue, true);
  await call(ctx, sup, 'POST', '/api/medical-records/settings', { minPositionId: 'p-int' });
  ctx.db.prepare("UPDATE roster_positions SET sort_order = 70 WHERE id = 'p-ap'").run();
  assert.equal((await call(ctx, doctor, 'GET', '/api/medical-records')).body.canIssue, false, 'pod nastavenou hodností už ne');
});

test('lékařský záznam: kód MKN-10 musí mít správný tvar, vitální funkce a zaškrtnutí se propíšou', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const base = { kind: 'report', patientName: 'Mark Steele', fields: { examAt: '2026-10-21T09:05', treatment: 'Ambulantně (bez nutnosti operace)', mainDx: { code: 'S06.0', name: 'Otřes mozku (komoce)' } } };
  assert.equal((await call(ctx, admin, 'POST', '/api/medical-records', { ...base, fields: { ...base.fields, mainDx: { code: 'otres', name: 'x' } } })).status, 400);
  const saved = await call(ctx, admin, 'POST', '/api/medical-records', { ...base, fields: { ...base.fields, vitals: { bp: '130/85', hr: '92' }, orientation: ['Osobou', 'Časem', 'nesmysl'], disposition: 'Hospitalizace (Hospital Admission)', otherDx: [{ code: 'S01.0', name: 'Otevřená rána vlasaté části hlavy' }] } });
  assert.equal(saved.status, 200);
  const html = (await call(ctx, admin, 'GET', `/api/medical-records/detail?id=${saved.body.id}`)).body.html;
  assert.match(html, /<span>TK \(BP\)<\/span><b>130\/85 mmHg<\/b>/);
  assert.match(html, /orientován\/a osobou i časem, neorientován\/a místem i situací/);
  assert.match(html, /Způsob ukončení péče:<\/span> <span class="mr-value">Hospitalizace \(Hospital Admission\)/);
  assert.match(html, /<b>S01\.0<\/b> Otevřená rána/);
  assert.match(html, /I\. ANAMNÉZA <span>\(ANAMNESIS\)<\/span><\/h2><p><span class="mr-empty">Neuvedeno/, "prázdný oddíl jako jeden řádek");
  // searchable by the diagnosis code
  assert.equal((await call(ctx, admin, 'GET', '/api/medical-records?q=S06.0')).body.records.length, 1);
});

test('lékařský záznam: zúčastnění lékaři ze seznamu zaměstnanců, s tituly', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const sup = await login(ctx, '101', SUPER);
  await call(ctx, sup, 'POST', '/api/admin/public/titles', { discordId: '3', before: 'Dr.', after: 'MD' });
  const list = (await call(ctx, admin, 'GET', '/api/medical-records')).body;
  assert.ok(list.staff.some((person) => person.discordId === '3'));
  const saved = await call(ctx, admin, 'POST', '/api/medical-records', surgery({ team: [{ discordId: '3' }, { discordId: '2' }, { discordId: '3' }, { discordId: 'nikdo' }] }));
  assert.equal(saved.status, 200);
  const detail = (await call(ctx, admin, 'GET', `/api/medical-records/detail?id=${saved.body.id}`)).body;
  assert.equal(detail.record.fields._team.length, 2, 'bez duplicit a bez neznámých');
  assert.match(detail.html, /<dt>Zúčastnění lékaři<\/dt><dd>Dr\. Carla Chief, MD<br>Diego Ramirez<\/dd>/);
});

test('lékařská zpráva: operace je její součást — ambulantně bez oddílu Operační výkon, operační protokol už nejde vystavit nový', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const base = { kind: 'report', patientName: 'Mark Steele', fields: { examAt: '2026-10-21T09:05', mainDx: { code: 'S06.0', name: 'Otřes mozku' } } };
  assert.equal((await call(ctx, admin, 'POST', '/api/medical-records', base)).status, 400, 'Řešeno je povinné');
  const ambulant = await call(ctx, admin, 'POST', '/api/medical-records', { ...base, fields: { ...base.fields, treatment: 'Ambulantně (bez nutnosti operace)', opProcedure: 'nemá se uložit' } });
  assert.equal(ambulant.status, 200);
  const detail = (await call(ctx, admin, 'GET', `/api/medical-records/detail?id=${ambulant.body.id}`)).body;
  assert.equal(detail.record.fields.opProcedure, undefined);
  assert.doesNotMatch(detail.html, /OPERAČNÍ VÝKON/);
  assert.equal((await call(ctx, admin, 'POST', '/api/medical-records', { ...base, fields: { ...base.fields, treatment: 'Operativně' } })).status, 400, 'operace chce název a průběh');
  const old = await call(ctx, admin, 'POST', '/api/medical-records', { kind: 'surgery', patientName: 'X Y', fields: { opAt: '2026-10-20T14:30', preDx: { code: 'K35.8' }, procedure: 'A', technique: 'B' } });
  assert.equal(old.status, 400);
  assert.match(old.body.error, /součástí lékařské zprávy/);
});

test('číslo záznamu: i po víc smazaných navazuje na nejvyšší', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  const made = await call(ctx, admin, 'POST', '/api/medical-records', surgery());
  assert.equal(made.status, 200, JSON.stringify(made.body));
  ctx.db.prepare('UPDATE medical_records SET number = ? WHERE id = ?').run(made.body.number.replace(/\d{3}$/, '009'), made.body.id);
  const next = await call(ctx, admin, 'POST', '/api/medical-records', surgery());
  assert.match(next.body.number, /-010$/);
});

test('lékařská zpráva: opakovaný pacient – našeptávač vrátí dřívější pacienty s alergiemi a medikací z nejnovějšího záznamu', async () => {
  const ctx = makeEnv();
  ctx.db.prepare("DELETE FROM roster_positions WHERE id LIKE 'pos-%'").run();
  const admin = await login(ctx, '100', ADMIN);
  const reader = await login(ctx, '2', READER);
  const older = surgery({ patientSex: 'žena', fields: { ...surgery().fields, allergy: 'Penicilin', chronicMeds: 'Metformin 500 mg', personal: 'Diabetes 2. typu' } });
  assert.equal((await call(ctx, admin, 'POST', '/api/medical-records', older)).status, 200);
  // a newer visit without the history filled in: the older values still come back
  assert.equal((await call(ctx, admin, 'POST', '/api/medical-records', surgery({ patientName: 'john  smith', patientBirth: '' }))).status, 200);
  assert.equal((await call(ctx, admin, 'POST', '/api/medical-records', surgery({ patientName: 'Jane Doe' }))).status, 200);
  const found = (await call(ctx, admin, 'GET', '/api/medical-records/patients?q=smi')).body.patients;
  assert.equal(found.length, 1, 'stejné jméno = jeden pacient');
  assert.deepEqual({ count: found[0].count, birth: found[0].birth, sex: found[0].sex, allergy: found[0].allergy, meds: found[0].chronicMeds, personal: found[0].personal },
    { count: 2, birth: '1990-04-02', sex: 'žena', allergy: 'Penicilin', meds: 'Metformin 500 mg', personal: 'Diabetes 2. typu' });
  assert.deepEqual((await call(ctx, admin, 'GET', '/api/medical-records/patients?q=j')).body.patients, [], 'aspoň 2 znaky');
  assert.equal((await call(ctx, reader, 'GET', '/api/medical-records/patients?q=smi')).status, 403, 'jen kdo vystavuje');
});

test('lékařská zpráva: krátký pobyt na JIP jako věta, poučení pacienta jen u nových zpráv', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const base = { kind: 'report', patientName: 'mary jones', patientSex: 'žena', fields: { examAt: '2026-11-16T10:20', treatment: 'Ambulantně (bez nutnosti operace)', mainDx: { code: 'S61.0', name: 'Otevřená rána prstu ruky' } } };
  const saved = await call(ctx, admin, 'POST', '/api/medical-records', { ...base, fields: { ...base.fields,
    disposition: 'Překlad na ICU (Intensive Care Unit)', stayFrom: '2026-11-16T10:40', stayTo: '2026-11-16T10:58', stayCourse: 'bez komplikací', stayCondition: 'Zlepšený', stayEnd: 'Do domácí péče',
    instructions: { items: ['wound', 'warning', 'nesmysl'], touched: [], followup: '7d', followupNote: 'na chirurgické ambulanci' } } });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const detail = (await call(ctx, admin, 'GET', `/api/medical-records/detail?id=${saved.body.id}`)).body;
  assert.match(detail.html, /Pacientka přijata na JIP v 10:40\. Bez komplikací\. Propuštěna v 10:58 do domácí péče ve stavu zlepšeném\./);
  assert.match(detail.html, /POUČENÍ PACIENTA[\s\S]*Péče o ránu:[\s\S]*Varovné příznaky:/);
  assert.match(detail.html, /Kontrola:<\/span> <span class="mr-value">za 7 dní – na chirurgické ambulanci/);
  assert.match(detail.html, /Pacientka byla o dalším postupu poučena, poučení porozuměla\./);
  assert.match(detail.html, /<b>Mary Jones<\/b>/, 'jméno s velkými písmeny');
  assert.deepEqual([...detail.record.fields.instructions.items], ['wound', 'warning'], 'neznámé bloky se zahodí');
  assert.match(detail.text, /POUČENÍ PACIENTA\n- Péče o ránu: [\s\S]*Pacientka byla o dalším postupu poučena/);
  // a record written before (no instructions saved) shows no such part; no stay part without ICU / admission
  const old = await call(ctx, admin, 'POST', '/api/medical-records', base);
  const oldHtml = (await call(ctx, admin, 'GET', `/api/medical-records/detail?id=${old.body.id}`)).body.html;
  assert.doesNotMatch(oldHtml, /POUČENÍ PACIENTA|PRŮBĚH HOSPITALIZACE|poučení porozuměl/);
  // against medical advice: the instruction is about the risks
  const ama = await call(ctx, admin, 'POST', '/api/medical-records', { ...base, fields: { ...base.fields, disposition: 'Propuštění na negativní reverz (Against Medical Advice)', instructions: { items: ['warning'] } } });
  assert.match((await call(ctx, admin, 'GET', `/api/medical-records/detail?id=${ama.body.id}`)).body.html, /poučena o možných rizicích předčasného ukončení péče/);
});

test('lékařská zpráva: úmrtí na sále během resuscitace — věta na listu, bez poučení, čas úmrtí povinný', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const fields = {
    examAt: '2026-11-18T20:30', treatment: 'Operativně', opAt: '2026-11-18T20:45', opProcedure: 'Akutní revize', opTechnique: 'Zahájena revize, během výkonu oběhová zástava.',
    mainDx: { code: 'T57.0', name: 'Toxický účinek arsenu a jeho sloučenin' },
    disposition: 'Úmrtí pacienta (Death)', deathPlace: 'Operační sál', deathCircumstance: 'Během neúspěšné resuscitace', cprDuration: '35 min',
    cprCourse: 'Asystolie, adrenalin 1 mg á 4 min, KPR ukončena ve 21:14.', deathCause: 'srdeční zástava při otravě lewisitem', deathBody: 'Předáno koronerovi k ohledání a pitvě',
    instructions: { items: ['warning'], touched: [], followup: '7d' },
  };
  const missing = await call(ctx, admin, 'POST', '/api/medical-records', { kind: 'report', patientName: 'John Doe', patientSex: 'muž', fields });
  assert.equal(missing.status, 400, 'bez času úmrtí to nejde');
  const saved = await call(ctx, admin, 'POST', '/api/medical-records', { kind: 'report', patientName: 'John Doe', patientSex: 'muž', fields: { ...fields, deathAt: '2026-11-18T21:14' } });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const detail = (await call(ctx, admin, 'GET', `/api/medical-records/detail?id=${saved.body.id}`)).body;
  assert.match(detail.html, /ÚMRTÍ PACIENTA/);
  assert.match(detail.html, /Pacient zemřel v 21:14 na operačním sále během neúspěšné resuscitace \(KPR 35 min\)\. Bezprostřední příčina smrti: srdeční zástava při otravě lewisitem\. Tělo předáno koronerovi k ohledání a pitvě\./);
  assert.match(detail.html, /Průběh resuscitace:[\s\S]*adrenalin 1 mg/);
  assert.doesNotMatch(detail.html, /POUČENÍ PACIENTA|poučení porozuměl/, 'zemřelému se poučení nepíše');
  assert.match(detail.text, /ÚMRTÍ PACIENTA\nPacient zemřel v 21:14/);
});

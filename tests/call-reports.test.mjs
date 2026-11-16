// Zápisy výjezdů: každý člen EMS zapíše výjezd (skoro jen klikáním), posádka
// dostane prémii za výjezd, stejný pacient se nabídne jako "přidat se do posádky",
// vedení může záznam zveřejnit odkazem a zase ho stáhnout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

const publicGet = async (ctx, path) => worker.fetch(new Request(`https://ems.test${path}`), ctx.env, { waitUntil() {} });
const today = () => new Date().toISOString().slice(0, 16);
const report = (extra = {}) => ({
  patientName: 'John Smith', patientSex: 'muž', location: 'Legion Square', occurredAt: today(),
  answers: {
    reason: 'gunshot', survey: { d: 'alert', x: 'heavy', b: 'bogus' }, vitals: { bp: '100/60', hr: '118', spo2: '95' }, times: { arrived: '14:11', handed: 'later' },
    injuries: [{ type: 'gunshot', part: 'thighL', bleed: 'heavy', open: true }, { type: 'fracture', part: 'belly' }, { type: 'bogus', part: 'head' }, { type: 'fracture', part: 'legR', open: true, bleed: 'nope' }],
    care: ['tourniquet', 'nonsense'], meds: [{ name: 'Fentanyl', dose: '50 µg' }, { name: 'Heroin', dose: '1 g' }], outcome: 'transport', priority: 'urgent', handover: 'stable',
  },
  ...extra,
});

test('zápis výjezdu: zapíše člen EMS, popis se napíše sám, neznámé odpovědi se zahodí', async () => {
  const ctx = makeEnv();
  const emt = await login(ctx, '2', READER);
  assert.equal((await call(ctx, emt, 'POST', '/api/call-reports', report({ location: '' }))).status, 400, 'místo je povinné');
  assert.equal((await call(ctx, emt, 'POST', '/api/call-reports', report({ answers: { reason: 'gunshot' } }))).status, 400, 'výsledek je povinný');
  const saved = await call(ctx, emt, 'POST', '/api/call-reports', report());
  assert.equal(saved.status, 200);
  assert.match(saved.body.number, /^SAMS-VJ-\d{4}-001$/);
  const detail = (await call(ctx, emt, 'GET', `/api/call-reports/detail?id=${saved.body.id}`)).body;
  const answers = detail.record.answers;
  assert.deepEqual([...answers.injuries].map((i) => ({ ...i })), [{ type: 'gunshot', part: 'thighL', bleed: 'heavy' }, { type: 'fracture', part: 'legR', open: true }], 'zlomenina břicha ani neznámý druh se neuloží');
  assert.deepEqual({ ...answers.survey }, { d: 'alert', x: 'heavy' });
  assert.deepEqual({ ...answers.times }, { arrived: '14:11' });
  assert.deepEqual([...answers.care], ['tourniquet']);
  assert.deepEqual([...answers.meds].map((m) => ({ ...m })), [{ name: 'Fentanyl', dose: '50 µg', route: 'i.v.' }]);
  assert.match(detail.record.description, /^Posádka vyslána v \d{2}:\d{2} ke střelnému poranění, místo zásahu Legion Square\. Na místě v 14:11 nalezen muž/);
  assert.match(detail.record.description, /Vyšetřením celého těla zjištěno: střelné poranění levého stehna se silným krvácením a suspektní otevřená zlomenina pravého bérce\./);
  assert.match(detail.record.description, /Na místě provedeno: aplikace turniketu v oblasti levého stehna\. Podáno: fentanyl 50 µg i\.v\.\n\nPacient transportován/);
  assert.match(detail.html, /Záznam o výjezdu/);
  assert.match(detail.html, /S71\.1<\/b> Otevřená rána stehna/);
  assert.match(detail.html, /cr-triage t-yellow/);
  assert.match(detail.html, /<td>Fentanyl<\/td><td>50 µg<\/td><td>i\.v\.<\/td>/);
  assert.match(detail.html, /Interní záznam/);
  assert.equal(detail.canPublish, false, 'zveřejňuje jen vedení');
  // an unknown person needs no name
  const unknown = await call(ctx, emt, 'POST', '/api/call-reports', report({ patientName: '', patientUnknown: true }));
  assert.equal(unknown.status, 200);
});

test('zápis výjezdu: stejný pacient → přidat se do posádky; prémie za výjezd dostane každý z posádky', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const sup = await login(ctx, '101', SUPER);
  const emt = await login(ctx, '2', READER);
  const first = await call(ctx, admin, 'POST', '/api/call-reports', report());
  assert.equal(first.status, 200);

  const again = await call(ctx, emt, 'POST', '/api/call-reports', report({ patientName: 'john  SMITH' }));
  assert.equal(again.status, 409);
  assert.equal(again.body.duplicate.id, first.body.id);
  assert.equal(again.body.duplicate.inCrew, false);
  assert.equal((await call(ctx, emt, 'POST', '/api/call-reports/join', { id: first.body.id })).status, 200);
  assert.equal((await call(ctx, emt, 'POST', '/api/call-reports/join', { id: first.body.id })).body.already, true);
  // a different call with the same name can still be saved on purpose
  assert.equal((await call(ctx, emt, 'POST', '/api/call-reports', report({ force: true }))).status, 200);

  await call(ctx, sup, 'POST', '/api/admin/duty/settings', { callRate: 80 });
  const rows = (await call(ctx, sup, 'GET', '/api/admin/duty')).body.rows;
  const byId = Object.fromEntries(rows.map((row) => [row.discordId, row]));
  assert.equal(byId['100'].calls, 1);
  assert.equal(byId['100'].callAmount, 80);
  assert.equal(byId['2'].calls, 2, 'jednou v posádce, jednou vlastní zápis');
  assert.equal(byId['2'].callAmount, 160);

  // cancelled calls don't pay
  await call(ctx, admin, 'POST', '/api/call-reports/cancel', { id: first.body.id, reason: 'omylem' });
  const after = Object.fromEntries((await call(ctx, sup, 'GET', '/api/admin/duty')).body.rows.map((row) => [row.discordId, row]));
  assert.equal(after['100']?.calls || 0, 0);
  assert.equal(after['2'].calls, 1);
});

test('zápis výjezdu: vedení ho zveřejní odkazem a zase stáhne; mazat smí jen super admin', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const emt = await login(ctx, '2', READER);
  const saved = await call(ctx, emt, 'POST', '/api/call-reports', report());
  assert.equal((await call(ctx, emt, 'POST', '/api/call-reports/publish', { id: saved.body.id, public: true })).status, 403);
  const published = await call(ctx, admin, 'POST', '/api/call-reports/publish', { id: saved.body.id, public: true });
  const path = new URL(published.body.publicUrl).pathname;
  const page = await publicGet(ctx, path);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /John Smith/);
  await call(ctx, admin, 'POST', '/api/call-reports/publish', { id: saved.body.id, public: false });
  assert.equal((await publicGet(ctx, path)).status, 404, 'stažený odkaz přestane fungovat');
  assert.equal((await publicGet(ctx, '/vyjezd/nonsense')).status, 404);
  assert.equal((await call(ctx, admin, 'DELETE', '/api/call-reports', { id: saved.body.id })).status, 403);
  // the author corrects; someone else from the crew can't
  assert.equal((await call(ctx, emt, 'POST', '/api/call-reports', report({ id: saved.body.id, location: 'Vespucci Beach' }))).status, 200);
  const other = await login(ctx, '3', READER);
  assert.equal((await call(ctx, other, 'POST', '/api/call-reports', report({ id: saved.body.id }))).status, 403);
});

const loadBuilder = () => {
  const sandbox = { window: {} };
  vm.runInNewContext(readFileSync(new URL('../call-report-builder.js', import.meta.url), 'utf8'), sandbox);
  return sandbox.window.EMS_CALL_BUILDER;
};

test('zápis výjezdu: doporučení podle toho, KDE poranění je — turniket jen na končetinu', () => {
  const B = loadBuilder();
  const care = (a) => B.recommend(a).care.map((c) => c.key);
  const meds = (a) => B.recommend(a).meds.map((m) => m.name);
  const chest = { reason: 'gunshot', survey: { x: 'heavy', b: 'fast', d: 'alert', pain: 'strong' }, injuries: [{ type: 'gunshot', part: 'chest' }] };
  assert.ok(!care(chest).includes('tourniquet'), 'střelná rána hrudníku: žádný turniket');
  assert.ok(care(chest).includes('chestseal'));
  assert.ok(care(chest).includes('decompression'), 'se zhoršeným dýcháním');
  assert.ok(!care({ ...chest, survey: { ...chest.survey, b: 'normal' } }).includes('decompression'));
  const thigh = { reason: 'gunshot', survey: { x: 'massive', d: 'alert' }, injuries: [{ type: 'gunshot', part: 'thighR' }] };
  assert.ok(care(thigh).includes('tourniquet'));
  assert.ok(meds(thigh).includes('Kyselina tranexamová'));
  assert.ok(!care({ ...thigh, survey: { x: 'mild' } }).includes('tourniquet'), 'mírné krvácení = tlakový obvaz');
  assert.ok(care({ ...thigh, survey: { x: 'mild' } }).includes('pressure'));
  const groin = { reason: 'stab', survey: { x: 'heavy' }, injuries: [{ type: 'stab', part: 'pelvis' }] };
  assert.ok(care(groin).includes('packing') && !care(groin).includes('tourniquet'), 'třísla: tamponáda, ne turniket');
  const belly = { reason: 'stab', survey: { x: 'mild' }, injuries: [{ type: 'stab', part: 'belly' }] };
  assert.ok(care(belly).includes('moist') && !care(belly).includes('packing'));
  // pain relief only when the patient can say it hurts, and ketamine in shock
  assert.ok(meds(chest).includes('Fentanyl'));
  assert.ok(meds({ ...chest, survey: { ...chest.survey, c: 'weak' } }).includes('Ketamin'));
  // no pulse: resuscitation, no pain relief
  const arrest = { reason: 'arrest', survey: { c: 'none', b: 'none', d: 'none', pain: 'strong' } };
  assert.ok(care(arrest).includes('cpr') && meds(arrest).includes('Adrenalin') && !meds(arrest).includes('Fentanyl'));
  assert.equal(B.triage(arrest), 'red');
  assert.equal(B.triage({ ...arrest, outcome: 'deceased' }), 'black');
  assert.equal(B.triage({ reason: 'fall', survey: { d: 'alert' }, injuries: [{ type: 'graze', part: 'handL' }] }), 'green');
  // several injuries, each with its own bleeding: the tourniquet goes only where it bleeds heavily
  const two = { reason: 'gunshot', survey: { d: 'alert' }, injuries: [{ type: 'gunshot', part: 'armL', bleed: 'massive' }, { type: 'gunshot', part: 'legR', bleed: 'mild' }, { type: 'fracture', part: 'legL', open: true, bleed: 'mild' }] };
  const twoCare = B.recommend(two).care;
  assert.match(twoCare.find((c) => c.key === 'tourniquet').why, /levé paže s masivním krvácením/);
  assert.doesNotMatch(twoCare.find((c) => c.key === 'tourniquet').why, /bérce/);
  assert.match(twoCare.find((c) => c.key === 'pressure').why, /pravého bérce s mírným krvácením/);
  assert.match(twoCare.find((c) => c.key === 'dressing').why, /otevřená zlomenina levého bérce/);
  assert.equal(B.triage(two), 'red', 'masivní krvácení z jednoho poranění');
  assert.match(B.describe(two), /střelné poranění levé paže s masivním krvácením, střelné poranění pravého bérce s mírným krvácením a suspektní otevřená zlomenina levého bérce s mírným krvácením/);
  // nonsense combinations aren't offered
  assert.equal(B.allowed('fracture', 'belly'), false);
  assert.equal(B.allowed('gunshot', 'belly'), true);
});

test('zápis výjezdu: kódy MKN-10 existují a nesou oficiální název; popis bez děr', () => {
  const B = loadBuilder();
  const names = new Map(JSON.parse(readFileSync(new URL('../mkn10.json', import.meta.url), 'utf8')).map(([code, name]) => [code, name]));
  for (const [code, name] of Object.entries(B.DX_NAMES)) assert.equal(names.get(code), name, code);
  for (const reason of B.REASONS) for (const code of reason.dx || []) assert.ok(B.DX_NAMES[code], code);
  for (const [type] of B.INJURY_TYPES) for (const [part] of B.BODY_PARTS) if (B.allowed(type, part)) assert.ok(B.diagnoses({ injuries: [{ type, part }] })[0]?.code.startsWith(type === 'burn' ? 'T' : 'S'), `${type}/${part}`);
  const pick = (list, n) => list[n % list.length];
  let n = 7;
  for (const sex of ['muž', 'žena']) {
    for (const reason of B.REASONS) {
      for (const [outcome] of B.OUTCOMES) {
        n += 3;
        const survey = Object.fromEntries(B.SURVEY.map((q, i) => [q.key, pick(q.options, n + i)[0]]));
        const injuries = B.INJURY_TYPES.map(([type], i) => ({ type, part: B.BODY_PARTS[(i + n) % B.BODY_PARTS.length][0] }));
        const rec = B.recommend({ reason: reason.key, survey, injuries });
        for (const c of rec.care) assert.ok(c.label && c.why, `${c.key} bez důvodu`);
        for (const m of rec.meds) assert.ok(B.MEDS.some(([name]) => name === m.name) && m.why, m.name);
        const text = B.describe({ sex, location: 'Davis', occurredAt: '2026-10-23T10:05', times: { arrived: '10:11', handed: '10:40' }, reason: reason.key, reasonOther: 'pád ze žebříku', survey, vitals: { bp: '120/80', spo2: '97' }, injuries, care: rec.care.map((c) => c.key), meds: rec.meds.map((m) => ({ name: m.name, dose: '1 mg', route: 'i.v.' })), outcome, priority: 'urgent', handover: 'worse' });
        assert.doesNotMatch(text, /undefined|null|\{|\}|  |\.\.|, \.|; \./, `${reason.key}/${outcome}/${sex}: ${text}`);
        if (sex === 'žena') assert.doesNotMatch(text, /Pacient |transportován |předán |ošetřen /, text);
      }
    }
  }
});

test('zápis výjezdu: podezření na vnitřní krvácení — jen trup, doporučí objem + TXA, pánev pánevní pás, MKN-10 a triáž', () => {
  const B = globalThis.EMS_CALL_BUILDER;
  assert.ok(B.allowed('internal', 'belly') && B.allowed('internal', 'chest') && B.allowed('internal', 'pelvis') && B.allowed('internal', 'back'));
  assert.ok(!B.allowed('internal', 'head') && !B.allowed('internal', 'thighL'), 'na končetinách a hlavě ne');
  const belly = { reason: 'traffic', survey: { x: 'none', c: 'normal', skin: 'normal', d: 'alert' }, injuries: [{ type: 'internal', part: 'belly' }] };
  const r = B.recommend(belly);
  assert.ok(r.care.some((c) => c.key === 'iv' && /vnitřní krvácení/.test(c.why)));
  assert.ok(r.meds.some((m) => m.name === 'Kyselina tranexamová'));
  assert.ok(r.meds.some((m) => m.name === 'Ringerův roztok'));
  assert.ok(!r.care.some((c) => c.key === 'tourniquet'), 'turniket ne');
  assert.equal(B.triage(belly), 'yellow', 'bez šoku žlutá');
  assert.equal(B.triage({ ...belly, survey: { ...belly.survey, c: 'weak', skin: 'pale' } }), 'red', 'se šokem červená');
  const dx = B.diagnoses({ ...belly, survey: { ...belly.survey, c: 'weak', skin: 'pale' } }).map((d) => d.code);
  assert.ok(dx.includes('S36.9') && dx.includes('T79.4'));
  assert.ok(B.recommend({ ...belly, injuries: [{ type: 'internal', part: 'pelvis' }] }).care.some((c) => c.key === 'pelvic'), 'pánev → pánevní pás');
  assert.ok(B.diagnoses({ ...belly, injuries: [{ type: 'internal', part: 'chest' }] }).some((d) => d.code === 'S27.1'), 'hrudník → hemotorax');
  assert.match(B.describe({ ...belly, outcome: 'transport' }), /suspektní vnitřní krvácení v oblasti břicha/);
});

test('číslo výjezdu: i po víc smazaných navazuje na nejvyšší', async () => {
  const ctx = makeEnv();
  const emt = await login(ctx, '2', READER);
  const made = await call(ctx, emt, 'POST', '/api/call-reports', report());
  assert.equal(made.status, 200, JSON.stringify(made.body));
  ctx.db.prepare('UPDATE call_reports SET number = ? WHERE id = ?').run(made.body.number.replace(/\d{3}$/, '009'), made.body.id);
  const next = await call(ctx, emt, 'POST', '/api/call-reports', report({ patientName: 'Jane Doe' }));
  assert.equal(next.status, 200, JSON.stringify(next.body));
  assert.match(next.body.number, /-010$/);
});

test('zápis výjezdu i lékařská zpráva: celý záznam jako prostý text (bez tabulek a našich čísel)', async () => {
  const ctx = makeEnv();
  ctx.db.prepare("DELETE FROM roster_positions WHERE id LIKE 'pos-%'").run();
  const admin = await login(ctx, '100', ADMIN);
  const saved = await call(ctx, admin, 'POST', '/api/call-reports', report());
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const text = (await call(ctx, admin, 'GET', `/api/call-reports/detail?id=${saved.body.id}`)).body.text;
  for (const part of ['ZÁZNAM O VÝJEZDU', 'Místo zásahu: Legion Square', 'Pacient: John Smith (muž)', 'PRIMÁRNÍ VYŠETŘENÍ (XABCDE)', 'VITÁLNÍ FUNKCE', '- Fentanyl 50 µg', 'PŘEDÁNÍ PACIENTA']) assert.ok(text.includes(part), `chybí „${part}“\n${text}`);
  assert.doesNotMatch(text, /<|\||SAMS-VJ/, 'žádné HTML, tabulky ani naše číslo');
  // straight from the form, without saving
  const before = ctx.db.prepare('SELECT COUNT(*) AS n FROM call_reports').get().n;
  const draftText = (await call(ctx, admin, 'POST', '/api/call-reports/preview', report({ patientName: 'Jane Doe' }))).body.text;
  assert.match(draftText, /Pacient: Jane Doe/);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM call_reports').get().n, before, 'nic se neuložilo');
  assert.match((await call(ctx, admin, 'POST', '/api/medical-records/preview', { kind: 'report', patientName: 'Jane Doe', fields: { allergy: 'Latex' } })).body.text, /Alergologická anamnéza: Latex/);

  const record = await call(ctx, admin, 'POST', '/api/medical-records', {
    kind: 'report', patientName: 'John Smith', patientBirth: '1990-04-02',
    fields: { examAt: '2026-10-20T13:10', allergy: 'Penicilin', mainDx: { code: 'S72.0', name: 'Zlomenina krčku stehenní kosti' }, treatment: 'Ambulantně (bez nutnosti operace)', vitals: { bp: '120/80', hr: '88' }, meds: [{ name: 'Morfin', dose: '5 mg', route: 'IV' }], summary: 'Stav stabilizován.\nPředán na lůžko.' },
  });
  assert.equal(record.status, 200, JSON.stringify(record.body));
  const mrText = (await call(ctx, admin, 'GET', `/api/medical-records/detail?id=${record.body.id}`)).body.text;
  for (const part of ['LÉKAŘSKÁ ZPRÁVA', 'Pacient: John Smith', 'Datum a čas vyšetření: 20.10.2026 – 13:10', 'Alergologická anamnéza: Penicilin', 'Zlomenina krčku stehenní kosti (MKN-10: S72.0)', 'TK 120/80 mmHg', '- Morfin 5 mg i.v.', 'Stav stabilizován.\nPředán na lůžko.']) assert.ok(mrText.includes(part), `chybí „${part}“\n${mrText}`);
  assert.doesNotMatch(mrText, /<|\||SAMS-LZ|Neuvedeno/, 'žádné HTML, tabulky, naše číslo ani prázdná pole');
});

// Zaznamenat cenu v zápisu výjezdu a v lékařské zprávě: ceny z ceníku (server), u člena složky
// rovnou ošetření složky navázané na záznam; úprava / zrušení záznamu ho upraví / odebere,
// dokud není ve vyúčtování pro vládu. U převozu do nemocnice se cena nezapisuje.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

function priceList(ctx) {
  const at = '2026-01-01T00:00:00.000Z';
  ctx.db.prepare("INSERT INTO price_sections (id, name, sort_order, created_at) VALUES ('s1', 'Ošetření', 1, ?)").run(at);
  ctx.db.prepare("INSERT INTO price_items (id, section_id, name, price, sort_order, updated_at) VALUES ('i1', 's1', 'Sešití rány', 700, 1, ?), ('i2', 's1', 'Obvaz', 100, 2, ?)").run(at, at);
}
const treatments = (ctx) => ctx.db.prepare('SELECT * FROM agency_treatments ORDER BY created_at').all();

test('zápis výjezdu: cena po položkách; člen složky → ošetření složky; změna, převoz a zrušení ho upraví / odeberou; ve vyúčtování zamčené', async () => {
  const ctx = makeEnv();
  priceList(ctx);
  const emt = await login(ctx, '2', READER);
  const base = { patientName: 'John Smith', location: 'Davis', occurredAt: '2026-10-28T14:00' };
  // ordinary person: price in the record, server prices (the browser's 1 $ is ignored)
  const plain = await call(ctx, emt, 'POST', '/api/call-reports', { ...base, answers: { reason: 'fall', outcome: 'scene', price: { items: [{ id: 'i1', qty: 2, price: 1 }, { id: 'i2', qty: 1 }], agency: '' } } });
  assert.equal(plain.status, 200, JSON.stringify(plain.body));
  const savedPlain = JSON.parse(ctx.db.prepare('SELECT answers_json FROM call_reports WHERE id = ?').get(plain.body.id).answers_json).price;
  assert.equal(savedPlain.total, 1500);
  assert.equal(treatments(ctx).length, 0, 'obyčejná osoba → žádné ošetření složky');
  const sheet = (await call(ctx, emt, 'GET', `/api/call-reports/detail?id=${plain.body.id}`)).body.html;
  assert.match(sheet, /ÚČTOVANÉ POLOŽKY[\s\S]*Sešití rány[\s\S]*Hradí pacient/);

  // an agency member: needs the patient's name, then the agency treatment appears, linked to the record
  assert.equal((await call(ctx, emt, 'POST', '/api/call-reports', { ...base, patientName: '', patientUnknown: true, answers: { reason: 'fall', outcome: 'scene', price: { items: [{ id: 'i1', qty: 1 }], agency: 'safr' } } })).status, 400);
  const officer = await call(ctx, emt, 'POST', '/api/call-reports', { ...base, patientName: 'Officer Bob', answers: { reason: 'gunshot', outcome: 'scene', price: { items: [{ id: 'i1', qty: 1 }], agency: 'safr' } } });
  assert.equal(officer.status, 200, JSON.stringify(officer.body));
  let [t] = treatments(ctx);
  assert.deepEqual({ agency: t.agency_key, patient: t.patient_name, total: t.total, material: t.material, record: t.record_id, source: t.source, who: t.treated_by_id }, { agency: 'safr', patient: 'Officer Bob', total: 700, material: 350, record: officer.body.id, source: 'call', who: '2' });
  assert.equal((await call(ctx, emt, 'DELETE', '/api/agency-treatments', { id: t.id })).status, 400, 'navázané se maže přes záznam');
  // changed price → the same treatment updated; then switched to an ordinary person → removed
  await call(ctx, emt, 'POST', '/api/call-reports', { ...base, id: officer.body.id, patientName: 'Officer Bob', answers: { reason: 'gunshot', outcome: 'scene', price: { items: [{ id: 'i1', qty: 1 }, { id: 'i2', qty: 3 }], agency: 'sasp' } } });
  [t] = treatments(ctx);
  assert.equal(treatments(ctx).length, 1);
  assert.deepEqual({ agency: t.agency_key, total: t.total }, { agency: 'sasp', total: 1000 });
  // taken to hospital → no price on the call, no treatment
  await call(ctx, emt, 'POST', '/api/call-reports', { ...base, id: officer.body.id, patientName: 'Officer Bob', answers: { reason: 'gunshot', outcome: 'transport', price: { items: [{ id: 'i1', qty: 1 }], agency: 'sasp' } } });
  assert.equal(treatments(ctx).length, 0, 'převoz → bez ceny');
  assert.equal(JSON.parse(ctx.db.prepare('SELECT answers_json FROM call_reports WHERE id = ?').get(officer.body.id).answers_json).price, undefined);
  // other outcomes keep the price (refused transport, handed to police…)
  await call(ctx, emt, 'POST', '/api/call-reports', { ...base, id: officer.body.id, patientName: 'Officer Bob', answers: { reason: 'gunshot', outcome: 'police', price: { items: [{ id: 'i1', qty: 1 }], agency: 'sasp' } } });
  assert.equal(treatments(ctx).length, 1);
  // cancelling the record removes it
  await call(ctx, emt, 'POST', '/api/call-reports/cancel', { id: officer.body.id, reason: 'omyl' });
  assert.equal(treatments(ctx).length, 0, 'zrušený záznam → ošetření pryč');
  // once claimed by a settlement it is locked: the record keeps the price, the treatment stays
  const third = await call(ctx, emt, 'POST', '/api/call-reports', { ...base, patientName: 'Gov Gary', answers: { reason: 'fall', outcome: 'scene', price: { items: [{ id: 'i2', qty: 2 }], agency: 'gov' } } });
  ctx.db.prepare("UPDATE agency_treatments SET status = 'claimed' WHERE record_id = ?").run(third.body.id);
  await call(ctx, emt, 'POST', '/api/call-reports', { ...base, id: third.body.id, patientName: 'Gov Gary', answers: { reason: 'fall', outcome: 'scene', price: { items: [{ id: 'i1', qty: 5 }], agency: '' } } });
  assert.equal(treatments(ctx)[0].total, 200, 've vyúčtování se nemění');
  assert.equal(JSON.parse(ctx.db.prepare('SELECT answers_json FROM call_reports WHERE id = ?').get(third.body.id).answers_json).price.total, 200, 'záznam si nechá původní cenu');
  await call(ctx, emt, 'POST', '/api/call-reports/cancel', { id: third.body.id, reason: 'omyl' });
  assert.equal(treatments(ctx).length, 1, 'vykázané zůstane');
});

test('lékařská zpráva: cena se zapíše (a u člena složky ošetření složky); propouštěcí zpráva a neschopenka cenu nemají', async () => {
  const ctx = makeEnv();
  priceList(ctx);
  const admin = await login(ctx, '100', ADMIN);
  const base = { kind: 'report', patientName: 'Mark Steele', fields: { examAt: '2026-10-21T09:05', treatment: 'Ambulantně (bez nutnosti operace)', mainDx: { code: 'S06.0', name: 'Otřes mozku (komoce)' } } };
  const saved = await call(ctx, admin, 'POST', '/api/medical-records', { ...base, price: { items: [{ id: 'i1', qty: 1 }], agency: 'gov' } });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const [t] = treatments(ctx);
  assert.deepEqual({ agency: t.agency_key, total: t.total, source: t.source, record: t.record_id }, { agency: 'gov', total: 700, source: 'medical', record: saved.body.id });
  const detail = (await call(ctx, admin, 'GET', `/api/medical-records/detail?id=${saved.body.id}`)).body;
  assert.match(detail.html, /Ošetřující lékař:[\s\S]*PŘÍLOHA – VYÚČTOVÁNÍ[\s\S]*Sešití rány[\s\S]*Government/);
  assert.equal(detail.record.fields._price.total, 700, 'formulář si cenu načte zpátky');
  await call(ctx, admin, 'POST', '/api/medical-records/cancel', { id: saved.body.id, reason: 'omyl' });
  assert.equal(treatments(ctx).length, 0);
  const sick = await call(ctx, admin, 'POST', '/api/medical-records', { kind: 'sickleave', patientName: 'Jane Doe', fields: { from: '2026-10-20', to: '2026-10-27', regime: 'Klid.' }, price: { items: [{ id: 'i1', qty: 1 }], agency: 'gov' } });
  assert.equal(sick.status, 200);
  assert.equal(JSON.parse(ctx.db.prepare('SELECT fields_json FROM medical_records WHERE id = ?').get(sick.body.id).fields_json)._price, undefined);
  assert.equal(treatments(ctx).length, 0, 'neschopenka bez ceny');
});

test('ceny za občany se propíšou do Financí („Ošetření občanů“), mění se se záznamem; přehledy rozliší občany a složky', async () => {
  const ctx = makeEnv();
  priceList(ctx);
  const emt = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' });
  const base = { patientName: 'John Smith', location: 'Davis', occurredAt: `${day}T14:00` };
  const income = () => ctx.db.prepare("SELECT * FROM expenses WHERE category = 'treatment'").all();
  const citizen = await call(ctx, emt, 'POST', '/api/call-reports', { ...base, answers: { reason: 'fall', outcome: 'scene', price: { items: [{ id: 'i1', qty: 1 }], agency: '' } } });
  let [row] = income();
  assert.deepEqual({ amount: row.amount, dir: row.direction, day: row.spent_on, record: row.record_id }, { amount: 700, dir: 'in', day, record: citizen.body.id });
  assert.match(row.note, /Výjezd SAMS-VJ-\d{4}-\d+ — John Smith/);
  // the Finance row follows the record and can't be changed by hand
  assert.equal((await call(ctx, admin, 'DELETE', '/api/admin/expenses', { id: row.id })).status, 400);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/expenses', { id: row.id, spentOn: day, amount: 5, category: 'treatment' })).status, 400);
  await call(ctx, emt, 'POST', '/api/call-reports', { ...base, id: citizen.body.id, answers: { reason: 'fall', outcome: 'scene', price: { items: [{ id: 'i1', qty: 2 }], agency: '' } } });
  [row] = income();
  assert.equal(row.amount, 1400, 'změna ceny → změna příjmu');
  // switched to an agency member → no citizen income, an agency treatment instead
  await call(ctx, emt, 'POST', '/api/call-reports', { ...base, id: citizen.body.id, answers: { reason: 'fall', outcome: 'scene', price: { items: [{ id: 'i1', qty: 2 }], agency: 'safr' } } });
  assert.equal(income().length, 0);
  // a medical report for a citizen, then cancelled → its income is gone
  const report = await call(ctx, admin, 'POST', '/api/medical-records', { kind: 'report', patientName: 'Mark Steele', fields: { examAt: `${day}T09:05`, treatment: 'Ambulantně (bez nutnosti operace)', mainDx: { code: 'S06.0', name: 'Otřes mozku (komoce)' } }, price: { items: [{ id: 'i2', qty: 3 }], agency: '' } });
  assert.equal(income()[0].amount, 300);
  assert.match(income()[0].note, /Lékařská zpráva SAMS-LZ-/);
  // the week in Finance and the leadership dashboard tell citizens and agencies apart
  const week = (await call(ctx, admin, 'GET', `/api/admin/expenses?week=${day}`)).body;
  assert.equal(week.treatments.citizens, 300);
  assert.deepEqual(week.treatments.agencies.map((a) => [a.label, a.material]), [['SAFR', 700]]);
  assert.ok(week.incomeByCategory.some((c) => c.key === 'treatment' && c.label === 'Ošetření občanů' && c.total === 300));
  const dash = (await call(ctx, admin, 'GET', '/api/admin/dashboard')).body;
  assert.deepEqual(dash.finance.treatments.map((t) => [t.name, t.values.at(-1)]), [['Běžní občané', 300], ['SAFR', 700]], 'po týdnech: občané a složky (materiál)');
  const earn = (await call(ctx, admin, 'GET', '/api/monitor')).body.earn;
  assert.deepEqual({ total: earn.total, citizens: earn.citizens, agencies: earn.agencies }, { total: 1000, citizens: 300, agencies: 700 }, 'monitor: dnešní příjmy z ošetření');
  assert.deepEqual(earn.byCategory.map((c) => c.label), ['SAFR', 'Běžní občané']);
  await call(ctx, admin, 'POST', '/api/medical-records/cancel', { id: report.body.id, reason: 'omyl' });
  assert.equal(income().length, 0, 'zrušený záznam → příjem pryč');
});

test('dashboard: „Vláda dluží“ jen vydaná nezaplacená vyúčtování (u složek materiál), zvlášť co čeká na příští', async () => {
  const ctx = makeEnv();
  priceList(ctx);
  const admin = await login(ctx, '100', ADMIN);
  const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' });
  await call(ctx, admin, 'POST', '/api/agency-treatments', { agency: 'safr', patientName: 'Officer Bob', items: [{ id: 'i1', qty: 2 }] }); // 1400 → material 700
  let dash = (await call(ctx, admin, 'GET', '/api/admin/dashboard')).body;
  assert.equal(dash.finance.govOwed, 0, 'nic vydaného');
  assert.equal(dash.finance.govWaiting, 700, 'čeká jen materiál, ne plná cena');
  await call(ctx, admin, 'POST', '/api/admin/gov-settlements/settings', { responsible: [{ name: 'Hana Vládní', onlineId: '700000000000000001' }], intervalDays: 7, startsOn: '2026-01-05', reminderDays: 3 });
  const { id } = (await call(ctx, admin, 'POST', '/api/admin/gov-settlements', { from: '2026-01-05', to: day })).body;
  dash = (await call(ctx, admin, 'GET', '/api/admin/dashboard')).body;
  assert.deepEqual([dash.finance.govOwed, dash.finance.govWaiting], [0, 0], 'koncept ještě nedluží');
  await call(ctx, admin, 'POST', `/api/admin/gov-settlements/${id}/issue`, {});
  dash = (await call(ctx, admin, 'GET', '/api/admin/dashboard')).body;
  assert.equal(dash.finance.govOwed, 700, 'vydané vyúčtování: materiál');
});

test('cena je povinná: výjezd (kromě převozu a úmrtí) i lékařská zpráva se bez ní neuloží; převoz, úmrtí, propouštěcí zpráva a neschopenka ano', async () => {
  const ctx = makeEnv();
  priceList(ctx);
  const emt = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  const base = { patientName: 'John Smith', location: 'Davis', occurredAt: '2026-10-28T14:00' };
  for (const outcome of ['scene', 'refused', 'police', 'fire']) {
    const res = await call(ctx, emt, 'POST', '/api/call-reports', { ...base, answers: { reason: 'fall', outcome, price: null } });
    assert.equal(res.status, 400, outcome);
    assert.match(res.body.error, /Zaznamenej cenu/);
  }
  assert.equal((await call(ctx, emt, 'POST', '/api/call-reports', { ...base, answers: { reason: 'fall', outcome: 'transport', price: null } })).status, 200, 'převoz bez ceny');
  assert.equal((await call(ctx, emt, 'POST', '/api/call-reports', { ...base, patientName: 'Jim Dead', answers: { reason: 'arrest', outcome: 'deceased', price: null } })).status, 200, 'úmrtí bez ceny');
  const report = await call(ctx, admin, 'POST', '/api/medical-records', { kind: 'report', patientName: 'Mark Steele', fields: { examAt: '2026-10-21T09:05', treatment: 'Ambulantně (bez nutnosti operace)', mainDx: { code: 'S06.0', name: 'Otřes mozku (komoce)' } }, price: null });
  assert.equal(report.status, 400);
  assert.match(report.body.error, /Zaznamenej cenu/);
  assert.equal((await call(ctx, admin, 'POST', '/api/medical-records', { kind: 'sickleave', patientName: 'Jane Doe', fields: { from: '2026-10-20', to: '2026-10-27', regime: 'Klid.' }, price: null })).status, 200, 'neschopenka bez ceny');
  // the preview still draws without one
  assert.equal((await call(ctx, admin, 'POST', '/api/medical-records/preview', { kind: 'report', patientName: 'Mark Steele', fields: {}, price: null })).status, 200);
});

test('změna ceníku: přepočet už zapsaných záznamů (náhled, pak zápis) i s příjmy a ošetřením složek; vyúčtované zůstávají', async () => {
  const ctx = makeEnv();
  priceList(ctx);
  const emt = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  const base = { location: 'Davis', occurredAt: '2026-10-28T14:00' };
  const citizen = await call(ctx, emt, 'POST', '/api/call-reports', { ...base, patientName: 'John Smith', answers: { reason: 'fall', outcome: 'scene', price: { items: [{ id: 'i1', qty: 2 }, { id: 'i2', qty: 1 }], agency: '' } } });
  const officer = await call(ctx, emt, 'POST', '/api/call-reports', { ...base, patientName: 'Officer Bob', answers: { reason: 'fall', outcome: 'scene', price: { items: [{ id: 'i1', qty: 1 }], agency: 'safr' } } });
  const claimed = await call(ctx, emt, 'POST', '/api/call-reports', { ...base, patientName: 'Gov Gary', answers: { reason: 'fall', outcome: 'scene', price: { items: [{ id: 'i1', qty: 1 }], agency: 'gov' } } });
  ctx.db.prepare("UPDATE agency_treatments SET status = 'claimed' WHERE record_id = ?").run(claimed.body.id);
  const report = await call(ctx, admin, 'POST', '/api/medical-records', { kind: 'report', patientName: 'Mark Steele', fields: { examAt: '2026-10-21T09:05', treatment: 'Ambulantně (bez nutnosti operace)', mainDx: { code: 'S06.0', name: 'Otřes mozku (komoce)' } }, price: { items: [{ id: 'i2', qty: 3 }], agency: '' } });
  assert.equal(report.status, 200, JSON.stringify(report.body));

  assert.equal((await call(ctx, emt, 'GET', '/api/admin/pricing/reprice')).status, 403, 'jen vedení');
  const none = (await call(ctx, admin, 'GET', '/api/admin/pricing/reprice')).body;
  assert.equal(none.count, 0, 'beze změny ceníku nic');

  // the price list changes: stitches 700 → 900, bandage 100 → 150
  ctx.db.prepare("UPDATE price_items SET price = 900 WHERE id = 'i1'").run();
  ctx.db.prepare("UPDATE price_items SET price = 150 WHERE id = 'i2'").run();
  const preview = (await call(ctx, admin, 'GET', '/api/admin/pricing/reprice')).body;
  assert.deepEqual({ count: preview.count, locked: preview.locked, before: preview.before, after: preview.after }, { count: 3, locked: 1, before: 1500 + 700 + 300, after: 1950 + 900 + 450 });
  const priceOf = (id) => JSON.parse(ctx.db.prepare('SELECT answers_json FROM call_reports WHERE id = ?').get(id).answers_json).price;
  assert.equal(priceOf(citizen.body.id).total, 1500, 'náhled nic nemění');

  const applied = await call(ctx, admin, 'POST', '/api/admin/pricing/reprice', {});
  assert.equal(applied.body.count, 3);
  assert.equal(priceOf(citizen.body.id).total, 1950);
  assert.equal(priceOf(citizen.body.id).items[0].price, 900);
  assert.equal(ctx.db.prepare('SELECT amount FROM expenses WHERE record_id = ?').get(citizen.body.id).amount, 1950, 'příjem ve Financích');
  assert.equal(JSON.parse(ctx.db.prepare('SELECT fields_json FROM medical_records WHERE id = ?').get(report.body.id).fields_json)._price.total, 450);
  assert.equal(ctx.db.prepare('SELECT amount FROM expenses WHERE record_id = ?').get(report.body.id).amount, 450);
  const t = ctx.db.prepare('SELECT total, material FROM agency_treatments WHERE record_id = ?').get(officer.body.id);
  assert.deepEqual({ total: t.total, material: t.material }, { total: 900, material: 450 }, 'ošetření složky');
  assert.equal(priceOf(claimed.body.id).total, 700, 've vyúčtování zůstává');
  assert.equal(ctx.db.prepare('SELECT total FROM agency_treatments WHERE record_id = ?').get(claimed.body.id).total, 700);
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/pricing/reprice')).body.count, 0, 'podruhé už nic');
});

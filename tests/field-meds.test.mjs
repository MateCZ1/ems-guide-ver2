// Léky na výjezdu: dávky vydá server jen pozicím od Paramedica výš (EMT a Advanced EMT léky nepodávají);
// každý lék, který doporučí zápis výjezdu, má kartu s dávkou.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../call-report-builder.js';
import { FIELD_MEDS } from '../field-meds.js';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

test('léky na výjezdu: EMT a AEMT ne, Paramedic a výš ano; přihlášení ví, jestli odkaz ukázat', async () => {
  const ctx = makeEnv();
  // the real position list only (the test seed adds placeholders with the same tags)
  ctx.db.prepare('DELETE FROM roster_positions WHERE sort_order = 1').run();
  ctx.db.prepare("INSERT OR REPLACE INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at) VALUES ('5', 'AEMT', 3, 'Ann Advanced', 1, '2026-01-01', '2026-01-01'), ('6', 'APM', 4, 'Paul Advanced', 1, '2026-01-01', '2026-01-01')").run();
  const emt = await login(ctx, '2', READER);
  const aemt = await login(ctx, '5', READER);
  const pm = await login(ctx, '3', READER);
  const apm = await login(ctx, '6', READER);
  const admin = await login(ctx, '100', ADMIN);
  for (const [who, cookie] of [['EMT', emt], ['AEMT', aemt]]) {
    const res = await call(ctx, cookie, 'GET', '/api/meds');
    assert.equal(res.status, 403, `${who} léky nepodává`);
    assert.equal(res.body.meds, undefined, `${who} nedostane ani dávky`);
    assert.equal((await call(ctx, cookie, 'GET', '/api/session')).body.canMeds, false);
  }
  for (const [who, cookie] of [['PM', pm], ['APM', apm], ['vedení', admin]]) {
    const res = await call(ctx, cookie, 'GET', '/api/meds');
    assert.equal(res.status, 200, `${who} ano`);
    assert.ok(res.body.meds.length > 10);
    assert.equal((await call(ctx, cookie, 'GET', '/api/session')).body.canMeds, true);
  }
});

test('léky na výjezdu: každý lék ze zápisu výjezdu má kartu s dávkou; doporučení podle stavu', () => {
  const B = globalThis.EMS_CALL_BUILDER;
  const names = new Set(FIELD_MEDS.map((m) => m.name));
  for (const [name] of B.MEDS) assert.ok(names.has(name), `chybí karta: ${name}`);
  // silné krvácení po úrazu se šokem a silnou bolestí → TXA, Ringer, ketamin (ne fentanyl), kyslík
  const reco = B.recommend({ reason: 'gunshot', survey: { x: 'heavy', c: 'weak', skin: 'pale', d: 'alert', pain: 'strong' }, vitals: {}, injuries: [] }).meds.map((m) => m.name);
  for (const name of ['Kyselina tranexamová', 'Ringerův roztok', 'Ketamin', 'Kyslík']) assert.ok(reco.includes(name), name);
  assert.ok(!reco.includes('Fentanyl'), 'při šoku ne fentanyl');
  // dávky na kilogram mají maximum na jednu dávku
  for (const med of FIELD_MEDS.filter((m) => m.perKg)) assert.ok(med.perKg.cap > 0, `${med.name} bez maxima`);
});

test('zápis výjezdu: EMT léky neuloží; Paramedic ano; když EMT upraví zápis s léky, léky zůstanou', async () => {
  const ctx = makeEnv();
  ctx.db.prepare('DELETE FROM roster_positions WHERE sort_order = 1').run();
  const emt = await login(ctx, '2', READER);
  const pm = await login(ctx, '3', READER);
  const base = { patientName: 'John Smith', location: 'Davis', occurredAt: new Date().toISOString().slice(0, 16) };
  const meds = [{ name: 'Fentanyl', dose: '100 µg', route: 'i.v.' }];
  const byEmt = await call(ctx, emt, 'POST', '/api/call-reports', { ...base, answers: { reason: 'fall', outcome: 'scene', meds, medsOther: 'Morfin 5 mg' } });
  assert.equal(byEmt.status, 200, JSON.stringify(byEmt.body));
  const savedEmt = JSON.parse(ctx.db.prepare('SELECT answers_json FROM call_reports WHERE id = ?').get(byEmt.body.id).answers_json);
  assert.deepEqual(savedEmt.meds, [], 'EMT léky nezapíše');
  assert.equal(savedEmt.medsOther || '', '');
  const byPm = await call(ctx, pm, 'POST', '/api/call-reports', { ...base, patientName: 'Jane Doe', answers: { reason: 'fall', outcome: 'scene', meds } });
  const id = byPm.body.id;
  assert.equal(JSON.parse(ctx.db.prepare('SELECT answers_json FROM call_reports WHERE id = ?').get(id).answers_json).meds[0].name, 'Fentanyl', 'Paramedic ano');
  // the EMT (crew) can't change who gave what: leadership edits keep it too; here the author check stops a stranger anyway,
  // so let the EMT be the author of a record a Paramedic filled in earlier
  ctx.db.prepare("UPDATE call_reports SET author_id = '2' WHERE id = ?").run(id);
  const edited = await call(ctx, emt, 'POST', '/api/call-reports', { ...base, id, patientName: 'Jane Doe', answers: { reason: 'fall', outcome: 'transport', meds: [] } });
  assert.equal(edited.status, 200, JSON.stringify(edited.body));
  const after = JSON.parse(ctx.db.prepare('SELECT answers_json FROM call_reports WHERE id = ?').get(id).answers_json);
  assert.equal(after.outcome, 'transport');
  assert.equal(after.meds[0]?.name, 'Fentanyl', 'podané léky zůstanou');
});

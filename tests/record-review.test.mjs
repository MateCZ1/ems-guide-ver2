// Kontrola zápisů, propojení výjezdu se zprávou a historie pacienta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

const today = () => new Date().toISOString().slice(0, 16);
const run = (extra = {}) => ({ patientName: 'John Smith', patientSex: 'muž', location: 'Davis', occurredAt: today(), answers: { reason: 'fall', survey: { d: 'alert' }, outcome: 'transport' }, ...extra });

test('kontrola zápisů: zápis mimo službu a prázdný zápis jsou označené; vyřazený zápis se do prémií nepočítá', async () => {
  const ctx = makeEnv();
  ctx.db.prepare('DELETE FROM duty_shifts').run();
  const sup = await login(ctx, '101', SUPER);
  const emt = await login(ctx, '2', READER);
  const reader = await login(ctx, '3', READER);
  await call(ctx, sup, 'POST', '/api/admin/duty/settings', { callRate: 100 });
  const empty = await call(ctx, emt, 'POST', '/api/call-reports', run({ answers: { reason: 'fall', outcome: 'scene' } }));
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT INTO duty_shifts (id, discord_id, member_name, started_at, last_confirmed_at, created_at) VALUES ('s1', '3', 'X', ?, ?, ?)").run(now, now, now);
  const fine = await call(ctx, reader, 'POST', '/api/call-reports', run({ patientName: 'Jane Doe', answers: { reason: 'fall', survey: { d: 'alert' }, care: ['splint'], outcome: 'transport' } }));
  const review = (await call(ctx, sup, 'GET', '/api/admin/duty/records')).body;
  const byId = Object.fromEntries(review.items.map((item) => [item.id, item]));
  assert.deepEqual(byId[empty.body.id].flags.map((f) => f.key).sort(), ['offduty', 'thin']);
  assert.deepEqual(byId[fine.body.id].flags, []);
  assert.equal(review.flagged, 1);
  assert.equal((await call(ctx, emt, 'POST', '/api/admin/duty/exclude', { kind: 'call', id: empty.body.id, excluded: true })).status, 403, 'jen vedení');
  assert.equal((await call(ctx, sup, 'POST', '/api/admin/duty/exclude', { kind: 'call', id: empty.body.id, excluded: true, note: 'prázdný zápis' })).status, 200);
  const rows = Object.fromEntries((await call(ctx, sup, 'GET', '/api/admin/duty')).body.rows.map((row) => [row.discordId, row]));
  assert.equal(rows['2']?.calls || 0, 0, 'vyřazený se nepočítá');
  assert.equal(rows['3'].calls, 1);
  const after = (await call(ctx, sup, 'GET', '/api/admin/duty/records')).body;
  assert.equal(after.items.find((item) => item.id === empty.body.id).excluded, true);
  assert.match(after.items.find((item) => item.id === empty.body.id).note, /prázdný zápis/);
});

test('lékařská zpráva navázaná na výjezd: odkaz oběma směry; historie pacienta ukáže obojí', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const emt = await login(ctx, '2', READER);
  const callRes = await call(ctx, emt, 'POST', '/api/call-reports', run());
  const record = await call(ctx, admin, 'POST', '/api/medical-records', { kind: 'report', callReportId: callRes.body.id, patientName: 'john smith', fields: { examAt: today(), mainDx: { code: 'S06.0', name: 'Otřes mozku' }, treatment: 'Ambulantně (bez nutnosti operace)' } });
  assert.equal(record.status, 200);
  assert.equal((await call(ctx, admin, 'GET', `/api/medical-records/detail?id=${record.body.id}`)).body.callReport.id, callRes.body.id);
  assert.equal((await call(ctx, emt, 'GET', `/api/call-reports/detail?id=${callRes.body.id}`)).body.medicalRecords[0].id, record.body.id);
  const found = (await call(ctx, emt, 'GET', '/api/patients?q=smi')).body.patients;
  assert.equal(found.length, 1, 'stejné jméno bez ohledu na velikost písmen = jeden pacient');
  assert.deepEqual([found[0].calls, found[0].records], [1, 1]);
  const history = (await call(ctx, emt, 'GET', `/api/patients/history?name=${encodeURIComponent(found[0].name)}`)).body;
  assert.deepEqual(history.items.map((item) => item.kind).sort(), ['call', 'record']);
  assert.equal((await call(ctx, emt, 'GET', '/api/patients/history?name=Nikdo')).status, 404);
});

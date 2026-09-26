// Záznamy výjezdů — against real SQLite (see tests/support/real-worker.mjs).
// Roster: 100 admin (Head-1 Emily Admin), 2 Diego (EMT-1), 3 Carla (PM-1), 4 Olga (EMT-2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

const record = (overrides = {}) => ({
  patientName: 'Jan Novák',
  sex: 'Muž',
  location: 'Sandy Shores',
  startedAt: Date.parse('2026-09-26T10:00:00Z'),
  riskFlags: ['Léky na ředění krve'],
  outcome: 'Stabilní stav po prvním vyšetření.',
  assessment: [{ label: 'Krvácení', value: 'Bez zjištěného život ohrožujícího zevního krvácení.' }],
  deceased: false,
  records: [
    { at: Date.parse('2026-09-26T10:00:00Z'), category: 'Událost', title: 'Výjezd zahájen', detail: '', phase: '' },
    { at: Date.parse('2026-09-26T10:01:00Z'), category: 'Krok', title: 'Je přítomné krvácení?', detail: 'Ne', phase: 'X' },
  ],
  report: '**ZÁZNAM O ZRANĚNÉ OSOBĚ**\n…',
  ...overrides,
});

test('záznam uloží člen s volačkou; ošetřujícího doplní server z rosteru, ne z formuláře', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const saved = await call(ctx, diego, 'POST', '/api/call-records', record({ responderName: 'Podvrh' }));
  assert.equal(saved.status, 200);
  const detail = (await call(ctx, diego, 'GET', `/api/call-records/detail?id=${saved.body.id}`)).body.record;
  assert.deepEqual(detail.responder, { id: '2', name: 'Diego Ramirez', callsign: 'EMT-1' });
  assert.equal(detail.patientName, 'Jan Novák');
  assert.deepEqual(detail.timeline.map((item) => item.title), ['Výjezd zahájen', 'Je přítomné krvácení?']);
  assert.deepEqual(detail.riskFlags, ['Léky na ředění krve']);

  assert.equal((await call(ctx, diego, 'POST', '/api/call-records', record({ sex: 'Jiné' }))).status, 400);
  assert.equal((await call(ctx, diego, 'POST', '/api/call-records', record({ location: '' }))).status, 400);
  assert.equal((await call(ctx, diego, 'POST', '/api/call-records', record({ report: '  ' }))).status, 400);
  // someone without a callsign can't save
  const olga = await login(ctx, '4', READER);
  ctx.db.prepare("UPDATE roster_members SET active = 0 WHERE discord_id = '4'").run();
  assert.equal((await call(ctx, olga, 'POST', '/api/call-records', record())).status, 403);
});

test('záznamy vidí všichni; hledá se podle pacienta i ošetřujícího bez diakritiky', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const carla = await login(ctx, '3', READER);
  await call(ctx, diego, 'POST', '/api/call-records', record({ patientName: 'Jan Novák' }));
  await call(ctx, carla, 'POST', '/api/call-records', record({ patientName: 'Petra Dvořáková' }));
  await call(ctx, carla, 'POST', '/api/call-records', record({ patientName: '' }));

  const olga = await login(ctx, '4', READER);
  const names = async (query) => (await call(ctx, olga, 'GET', `/api/call-records?${query}`)).body.records.map((r) => r.patientName || '—').sort();
  assert.deepEqual(await names(''), ['Jan Novák', 'Petra Dvořáková', '—'].sort());
  assert.deepEqual(await names('q=novak'), ['Jan Novák']);
  assert.deepEqual(await names('q=DVORAK&in=patient'), ['Petra Dvořáková']);
  assert.deepEqual(await names('q=carla&in=responder'), ['Petra Dvořáková', '—'].sort());
  assert.deepEqual(await names('q=emt-1&in=responder'), ['Jan Novák']);
  assert.deepEqual(await names('q=carla&in=patient'), []);
  assert.equal((await call(ctx, olga, 'GET', '/api/call-records')).body.canDelete, false);
  assert.deepEqual((await call(ctx, diego, 'GET', '/api/call-records?mine=1')).body.records.map((r) => r.patientName), ['Jan Novák']);
});

test('filtr podle data a stránkování po 30', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  for (let i = 0; i < 32; i += 1) await call(ctx, diego, 'POST', '/api/call-records', record({ patientName: `P${i}` }));
  ctx.db.prepare("UPDATE call_records SET created_at = '2026-01-15T12:00:00.000Z' WHERE patient_name = 'P0'").run();
  const first = (await call(ctx, diego, 'GET', '/api/call-records')).body;
  assert.equal(first.records.length, 30);
  assert.ok(first.nextBefore);
  const second = (await call(ctx, diego, 'GET', `/api/call-records?before=${encodeURIComponent(first.nextBefore)}`)).body;
  assert.equal(second.records.length, 2);
  assert.equal(second.nextBefore, null);
  assert.deepEqual((await call(ctx, diego, 'GET', '/api/call-records?from=2026-01-01&to=2026-01-31')).body.records.map((r) => r.patientName), ['P0']);
});

test('uložený záznam nejde upravit; smazat ho může jen admin a zapíše se to do logu', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const id = (await call(ctx, diego, 'POST', '/api/call-records', record())).body.id;
  assert.equal((await call(ctx, diego, 'DELETE', '/api/call-records', { id })).status, 403, 'ani autor ne');
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'GET', '/api/call-records')).body.canDelete, true);
  assert.equal((await call(ctx, admin, 'DELETE', '/api/call-records', { id })).status, 200);
  assert.equal((await call(ctx, diego, 'GET', `/api/call-records/detail?id=${id}`)).status, 404);
  assert.ok(ctx.db.prepare("SELECT 1 FROM activity_log WHERE action = 'call_record.delete'").get());
});

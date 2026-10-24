// Půlnoc v Praze i v noci, kdy se mění čas (den má 23 nebo 25 hodin) — Monitor → Výdaje dnes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDuty } from '../duty.js';

test('pražská půlnoc: letní, zimní a obě noci změny času', () => {
  const { pragueMidnight } = createDuty({});
  const iso = (ymd) => new Date(pragueMidnight(ymd)).toISOString();
  assert.equal(iso('2026-07-01'), '2026-06-30T22:00:00.000Z');
  assert.equal(iso('2026-12-01'), '2026-11-30T23:00:00.000Z');
  assert.equal(iso('2026-10-25'), '2026-10-24T22:00:00.000Z', 'půlnoc ještě v letním čase');
  assert.equal(pragueMidnight('2026-10-26') - pragueMidnight('2026-10-25'), 25 * 3600e3, 'den změny na zimní má 25 h');
  assert.equal(iso('2026-03-29'), '2026-03-28T23:00:00.000Z', 'půlnoc ještě v zimním čase');
  assert.equal(pragueMidnight('2026-03-30') - pragueMidnight('2026-03-29'), 23 * 3600e3, 'den změny na letní má 23 h');
});

// Průvodce XABCDE — the decision tree and its data (field-guide-data.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadData() {
  const window = {};
  vm.runInNewContext(fs.readFileSync(new URL('../field-guide-data.js', import.meta.url), 'utf8'), { window });
  // plain objects of this realm, so strict deepEqual compares values only
  return JSON.parse(JSON.stringify(window.FIELD_GUIDE_DATA));
}

const data = loadData();
const { nodes, phases } = data;
const edges = new Set(Object.entries(nodes).flatMap(([id, node]) => node.choices.map((choice) => `${id}>${choice.target}`)));

test('každá volba vede na existující krok', () => {
  const missing = Object.entries(nodes).flatMap(([id, node]) => node.choices.filter((choice) => !nodes[choice.target]).map((choice) => `${id} → ${choice.target}`));
  assert.deepEqual(missing, []);
});

test('každý krok je dosažitelný z úvodu', () => {
  const visited = new Set(['intro']);
  const queue = ['intro'];
  while (queue.length) {
    for (const choice of nodes[queue.shift()].choices) {
      if (!visited.has(choice.target)) { visited.add(choice.target); queue.push(choice.target); }
    }
  }
  assert.deepEqual(Object.keys(nodes).filter((id) => !visited.has(id)), []);
});

test('každý krok má fázi XABCDE, nadpis a (kromě konce) aspoň jednu volbu', () => {
  const phaseIds = new Set(phases.map((phase) => phase.id));
  const broken = Object.entries(nodes).filter(([id, node]) => !phaseIds.has(node.phase) || !node.title || (!node.choices.length && id !== 'deceased')).map(([id]) => id);
  assert.deepEqual(broken, []);
});

test('léky, rychlé záznamy a přechody zhodnocení odkazují na skutečné kroky a volby', () => {
  assert.deepEqual(data.medications.filter((medication) => !nodes[medication.relatedNode]).map((medication) => medication.id), []);
  assert.deepEqual(Object.keys(data.contextualActions).filter((id) => !nodes[id]), []);
  // an assessment transition that no choice can ever produce would silently never fire
  assert.deepEqual(Object.keys(data.assessmentTransitions).filter((edge) => !edges.has(edge)), []);
});

test('kontexty mají popisek i tipy a místa převzetí nejsou prázdná', () => {
  for (const option of data.riskOptions) {
    assert.ok(data.riskLabels[option.id], option.id);
    assert.ok(data.contextTips[option.id], option.id);
  }
  assert.ok(data.pickupLocations.length > 0);
  assert.ok(data.quickEventLabels.length > 0);
});

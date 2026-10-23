// Předvolby lékařských záznamů: every preset with every combination of answers
// writes text without gaps, and every MKN-10 code it uses exists in mkn10.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const here = new URL('..', import.meta.url);
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(new URL('medical-presets.js', here), 'utf8'), sandbox);
const names = new Map(JSON.parse(readFileSync(new URL('mkn10.json', here), 'utf8')).map(([code, name]) => [code, name]));

test('předvolby: všechny kombinace vypíšou text bez děr a jen s existujícími kódy MKN-10', () => {
  const problems = [];
  let combinations = 0;
  for (const [kind, presets] of Object.entries(sandbox.window.EMS_MR_PRESETS)) {
    for (const preset of presets) {
      // a follow-up question only offers the options for the answer it depends on
      const combos = preset.params.reduce((acc, param) => acc.flatMap((a) => (param.dependsOn ? param.optionsBy[a[param.dependsOn]] : param.options).map(([value]) => ({ ...a, [param.key]: value }))), [{}]);
      for (const params of combos) {
        for (const female of [false, true]) {
          combinations += 1;
          const out = preset.build(params, { g: (m, f) => (female ? f : m), P: female ? 'Pacientka' : 'Pacient', dx: (code) => (code ? { code, name: names.get(code) || '' } : null) });
          for (const [key, value] of Object.entries(out)) {
            if (typeof value === 'string' && /undefined|NaN|null/.test(value)) problems.push(`${kind}/${preset.key}.${key}`);
            for (const item of [].concat(value || [])) if (item && item.code && !item.name) problems.push(`${kind}/${preset.key} ${item.code}`);
          }
        }
      }
    }
  }
  assert.ok(combinations > 100);
  assert.deepEqual([...new Set(problems)], []);
});

test('MKN-10: celý oficiální číselník je k dispozici', () => {
  assert.ok(names.size > 15000);
  assert.equal(names.get('S52.9'), 'Zlomenina předloktí, část NS');
});

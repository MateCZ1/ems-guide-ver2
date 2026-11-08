// Předvolby lékařských záznamů: random walks through the questions (respecting
// which questions are asked and which options they offer) write text without
// gaps, use only MKN-10 codes that exist, and every answer gets tried.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const here = new URL('..', import.meta.url);
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(new URL('medical-presets.js', here), 'utf8'), sandbox);
const names = new Map(JSON.parse(readFileSync(new URL('mkn10.json', here), 'utf8')).map(([code, name]) => [code, name]));

// the same rules the form uses: options may depend on answers above, showIf hides a question
function answer(preset, pick) {
  const p = {};
  for (const param of preset.params) {
    const options = typeof param.options === 'function' ? param.options(p) : param.options;
    if ((param.showIf && !param.showIf(p)) || !options.length) continue;
    p[param.key] = param.type === 'checks' ? options.filter(() => pick(2) === 0).map(([value]) => value) : options[pick(options.length)][0];
  }
  return p;
}

test('předvolby: tisíce kombinací odpovědí vypíšou text bez děr a jen s existujícími kódy MKN-10', () => {
  let seed = 20261023;
  // mulberry32: an even spread even for small n
  const pick = (n) => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
  };
  const problems = new Set();
  for (const [kind, presets] of Object.entries(sandbox.window.EMS_MR_PRESETS)) {
    for (const preset of presets) {
      const seen = new Map();
      for (let i = 0; i < 3000; i += 1) {
        const p = answer(preset, pick);
        for (const [key, value] of Object.entries(p)) for (const v of [].concat(value)) seen.set(`${key}=${v}`, true);
        for (const female of [false, true]) {
          let out;
          try {
            out = preset.build(p, { g: (m, f) => (female ? f : m), P: female ? 'Pacientka' : 'Pacient', dx: (code) => (code ? { code, name: names.get(code) || '' } : null), has: (code) => names.has(code) });
          } catch (error) { problems.add(`${kind}/${preset.key} ${JSON.stringify(p)}: ${error.message}`); continue; }
          for (const [key, value] of Object.entries(out)) {
            if (typeof value === 'string' && /undefined|NaN|null|\[object/.test(value)) problems.add(`${kind}/${preset.key}.${key}: ${value.slice(0, 80)}`);
            for (const item of [].concat(value || [])) if (item && typeof item === 'object' && 'code' in item && !item.name) problems.add(`${kind}/${preset.key} unknown ${item.code}`);
          }
        }
      }
      // every answer of every question was tried at least once
      for (const param of preset.params) {
        if (typeof param.options !== 'function' && !param.showIf) for (const [value] of param.options) if (!seen.has(`${param.key}=${value}`) && param.type !== 'checks') problems.add(`${kind}/${preset.key}: never tried ${param.key}=${value}`);
      }
    }
  }
  assert.deepEqual([...problems].slice(0, 20), []);
});

test('předvolby: struktury v oblasti — tepna přidá CT angiografii a kód poranění, orgán indikuje operaci a ICU', () => {
  const gunshot = sandbox.window.EMS_MR_PRESETS.report.find((preset) => preset.key === 'gunshot');
  const c = { g: (m) => m, P: 'Pacient', dx: (code) => ({ code, name: names.get(code) }), has: (code) => names.has(code) };
  const thigh = gunshot.build({ region: 'lower', place: 'stehno', side: 'l', count: '1', weapon: 'pistol', canal: 'through', contam: 'clean', bleed: 'arterial', field: 'tourniquet', tq: '30', struct: ['art', 'bone'], gcs: '15', breath: 'ok', circ: 'stable', cause: 'assault', dispo: 'auto' }, c);
  assert.match(thigh.tests, /CT angiografie/);
  assert.match(thigh.hpi, /turniket/);
  assert.deepEqual([...thigh.otherDx.map((dx) => dx.code)], ['S75.0', 'S72.31', 'X95']);
  assert.equal(thigh.disposition, 'Překlad na ICU (Intensive Care Unit)');
  const belly = gunshot.build({ region: 'abdomen', place: 'bricho', side: '', count: '1', weapon: 'rifle', canal: 'retained', contam: 'dirty', bleed: 'massive', field: 'pressure', struct: ['spleen'], gcs: '6', breath: 'vent', cause: 'assault', dispo: 'auto' }, c);
  assert.match(belly.procedures, /laparotomii/);
  assert.match(belly.procedures, /intubace/);
  assert.ok(belly.otherDx.some((dx) => dx.code === 'R57.1'));
  assert.equal(belly.vitals.gcs, '6');
});

test('MKN-10: celý oficiální číselník je k dispozici', () => {
  assert.ok(names.size > 15000);
  assert.equal(names.get('S52.9'), 'Zlomenina předloktí, část NS');
});

test('více zranění v jednom záznamu: hlavní diagnóza z prvního, ostatní vedlejší, stav podle nejhoršího', () => {
  const report = sandbox.window.EMS_MR_PRESETS.report;
  const c = { g: (m) => m, P: 'Pacient', dx: (code) => ({ code, name: names.get(code) }), has: (code) => names.has(code) };
  const fracture = report.find((preset) => preset.key === 'fracture').build({ boneRegion: 'upper', bone: 'radius', side: 'r', open: 'closed', disl: 'yes', nv: 'no', comp: 'no', care: 'reduction', dispo: 'auto' }, c);
  const stab = report.find((preset) => preset.key === 'stab').build({ region: 'chest', place: 'hrudnik', side: 'l', count: '1', contam: 'clean', bleed: 'venous', field: 'pressure', struct: ['ptx'], gcs: '15', breath: 'dyspnea', circ: 'stable', cause: 'assault', dispo: 'auto' }, c);
  const merged = sandbox.window.EMS_MR_MERGE([fracture, stab]);
  assert.equal(merged.mainDx.code, 'S52.50');
  assert.deepEqual([...merged.otherDx.map((dx) => dx.code)], ['S21.1', 'S27.0', 'X99']);
  assert.equal(merged.disposition, 'Překlad na ICU (Intensive Care Unit)');
  assert.equal(merged.anesthesia, 'Celková');
  assert.match(merged.chief, /zlomeninu distálního konce kosti vřetenní vpravo\. Bodné poranění přední stěny hrudníku vlevo\./);
  assert.equal(merged.summary.match(/přeložen na jednotku intenzivní péče/g).length, 1, 'jen jeden závěr o ukončení péče');
  assert.doesNotMatch(merged.summary, /propuštěn do domácího/);
  assert.equal(new Set(merged.meds.map((m) => m.name)).size, merged.meds.length, 'léky bez opakování');
  assert.equal(merged.vitals.spo2, '89');
});

test('krvácení do mozku: tepenné povrchové = epidurální, žilní povrchové = subdurální, hloubkové = nitromozkové; útlak → operace a JIP', () => {
  const brain = sandbox.window.EMS_MR_PRESETS.report.find((preset) => preset.key === 'brainbleed');
  const c = { g: (m) => m, P: 'Pacient', dx: (code) => ({ code, name: names.get(code) }), has: (code) => names.has(code) };
  const base = { cause: 'trauma', mech: 'fall', side: 'l', size: 'small', pupils: 'equal', anticoag: 'no', gcs: '15', breath: 'ok', dispo: 'auto', treat: 'ambulant' };
  assert.equal(brain.build({ ...base, vessel: 'arterial', depth: 'surface' }, c).mainDx.code, 'S06.40');
  assert.equal(brain.build({ ...base, vessel: 'venous', depth: 'surface' }, c).mainDx.code, 'S06.50');
  assert.equal(brain.build({ ...base, vessel: 'arterial', depth: 'deep' }, c).mainDx.code, 'S06.30');
  const spont = brain.build({ ...base, cause: 'spont', vessel: 'arterial', depth: 'deep' }, c);
  assert.equal(spont.mainDx.code, 'I61.0');
  assert.ok(spont.otherDx.some((dx) => dx.code === 'I10'));
  assert.match(spont.neuro, /Pravostranná hemiparéza/, 'krvácení vlevo → slabost vpravo');
  const big = brain.build({ ...base, vessel: 'arterial', depth: 'surface', size: 'large', pupils: 'dilated', gcs: '6', treat: 'operative', compl: 'no', loss: '300' }, c);
  assert.equal(big.treatment, 'Operativně');
  assert.match(big.opProcedure, /kraniektomie/);
  assert.equal(big.disposition, 'Překlad na ICU (Intensive Care Unit)');
  assert.ok(big.otherDx.some((dx) => dx.code === 'G93.5'));
});

test('vnitřní krvácení bez rány: zdroj může být orgán nebo jen tepna / žíla; neotevřená rána, embolizace, operace', () => {
  const internal = sandbox.window.EMS_MR_PRESETS.report.find((preset) => preset.key === 'internal');
  const c = { g: (m) => m, P: 'Pacient', dx: (code) => ({ code, name: names.get(code) }), has: (code) => names.has(code) };
  const base = { mech: 'traffic', gcs: '15', breath: 'ok', dispo: 'auto', treat: 'ambulant', manage: 'observe' };
  const spleen = internal.build({ ...base, area: 'abdomen', source: 'spleen', grade: 'small' }, c);
  assert.equal(spleen.mainDx.code, 'S36.00', 'neotevřená rána');
  assert.match(spleen.summary, /bez zevní rány/);
  const artery = internal.build({ ...base, area: 'thigh', side: 'r', source: 'art', grade: 'massive', manage: 'embolize' }, c);
  assert.equal(artery.mainDx.code, 'S75.0');
  assert.match(artery.chief, /tepenné vnitřní krvácení/);
  assert.match(artery.procedures, /embolizací/);
  assert.ok(artery.otherDx.some((dx) => dx.code === 'R57.1'));
  const vein = internal.build({ ...base, area: 'pelvis', side: '', source: 'vein', pelvfx: 'yes', grade: 'moderate', treat: 'operative', transf: '2', compl: 'no', loss: '800' }, c);
  assert.match(vein.chief, /žilní vnitřní krvácení/);
  assert.match(vein.opTechnique, /pánevních žilních plexů/);
  assert.ok(vein.otherDx.some((dx) => /^S32\.8/.test(dx.code)));
});

test('běžné úrazy a nemoci: vykloubení, pokousání, KPR, cukrovka', () => {
  const find = (key) => sandbox.window.EMS_MR_PRESETS.report.find((preset) => preset.key === key);
  const c = { g: (m) => m, P: 'Pacient', dx: (code) => ({ code, name: names.get(code) }), has: (code) => names.has(code) };
  const shoulder = find('dislocation').build({ joint: 'shoulder', side: 'r', mech: 'fall', recur: 'no', fx: 'no', nv: 'no', reduce: 'ok', dispo: 'auto', treat: 'ambulant' }, c);
  assert.equal(shoulder.mainDx.code, 'S43.0');
  assert.equal(shoulder.disposition, 'Propuštění do domácí péče (Discharged Home)');
  const wild = find('bite').build({ animal: 'wild', region: 'lower', place: 'lytko', side: 'l', depth: 'deep', struct: [], dispo: 'auto' }, c);
  assert.ok(wild.otherDx.some((dx) => dx.code === 'Z20.3'), 'divoké zvíře → vzteklina');
  assert.ok(wild.meds.some((m) => /vzteklin/.test(m.name)));
  const k9 = find('bite').build({ animal: 'k9', region: 'upper', place: 'paze', side: 'r', depth: 'superficial', dispo: 'auto' }, c);
  assert.ok(!k9.otherDx.some((dx) => dx.code === 'Z20.3'), 'služební pes je očkovaný');
  const dead = find('cpr').build({ cause: 'heart', witness: 'no', rhythm: 'asys', duration: '40', rosc: 'no' }, c);
  assert.equal(dead.mainDx.code, 'I46.9');
  assert.match(dead.outcome, /^Exitus letalis/);
  assert.equal(dead.disposition, '');
  assert.equal(find('cpr').build({ cause: 'heart', witness: 'yes', rhythm: 'vf', duration: '10', rosc: 'yes' }, c).mainDx.code, 'I46.0');
  assert.equal(find('diabetes').build({ kind: 'hypo', dtype: '1', cause: 'skipped', gcs: '6', dispo: 'auto' }, c).mainDx.code, 'E10.0', 'diabetik v kómatu, ne E15');
  assert.equal(find('diabetes').build({ kind: 'hyper', dtype: '1', cause2: 'skipped', gcs: '13', dispo: 'auto' }, c).mainDx.code, 'E10.1');
});

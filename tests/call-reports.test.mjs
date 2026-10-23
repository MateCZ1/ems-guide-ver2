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
  answers: { reason: 'gunshot', state: { consc: 'alert', bleed: 'heavy' }, injuries: [{ type: 'gunshot', part: 'thighL' }, { type: 'bogus', part: 'head' }], care: ['tourniquet', 'nonsense'], meds: ['Fentanyl', 'Heroin'], outcome: 'transport', priority: 'urgent', handover: 'stable' },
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
  assert.deepEqual([...detail.record.answers.injuries], [{ type: 'gunshot', part: 'thighL' }]);
  assert.deepEqual([...detail.record.answers.care], ['tourniquet']);
  assert.deepEqual([...detail.record.answers.meds], ['Fentanyl']);
  assert.match(detail.record.description, /^Výjezd ke střelnému poranění, místo: Legion Square\./);
  assert.match(detail.record.description, /Zjištěno: střelné poranění levého stehna\./);
  assert.match(detail.html, /Záznam o výjezdu/);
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

test('zápis výjezdu: popis bez děr pro všechny důvody, stavy a výsledky', () => {
  const sandbox = { window: {} };
  vm.runInNewContext(readFileSync(new URL('../call-report-builder.js', import.meta.url), 'utf8'), sandbox);
  const B = sandbox.window.EMS_CALL_BUILDER;
  for (const sex of ['muž', 'žena']) {
    for (const reason of B.REASONS) {
      for (const [outcome] of B.OUTCOMES) {
        const state = Object.fromEntries(B.STATE.map((q, i) => [q.key, q.options[(i + reason.key.length) % q.options.length][0]]));
        const text = B.describe({ sex, location: 'Davis', reason: reason.key, reasonOther: 'pád ze žebříku', state, injuries: B.INJURY_TYPES.map(([type], i) => ({ type, part: B.BODY_PARTS[i][0] })), care: reason.care, meds: reason.meds, outcome, priority: 'urgent', handover: 'worse' });
        assert.doesNotMatch(text, /undefined|\{|\}|  |\.\.|, \./, `${reason.key}/${outcome}/${sex}: ${text}`);
        if (sex === 'žena') assert.doesNotMatch(text, /Pacient /, text);
        for (const care of reason.care) assert.ok(B.CARE.some((g) => g.items.some(([key]) => key === care)), `neznámé ošetření ${care}`);
        for (const med of reason.meds) assert.ok(B.MEDS.includes(med), `neznámý lék ${med}`);
      }
    }
  }
});

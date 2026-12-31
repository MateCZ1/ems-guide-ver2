// Psychotesty — against real SQLite. 100 admin, 2 Diego (member here), 3 Carla (Chief here), 4 Olga (not).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { drawTest, evaluate, PLAN, bankForTests } from '../psych-bank.js';
import { assess } from '../license-exams.js';
import { READER, makeEnv, login, call } from './support/real-worker.mjs';

const best = (questions) => Object.fromEntries(questions.map((q) => [q.id, q.options.findIndex((o) => o.points === 2)]));

test('banka: každý test má plný počet otázek z každé oblasti a každá otázka správnou odpověď', () => {
  assert.equal(new Set(bankForTests.map((q) => q.id)).size, bankForTests.length);
  for (const q of bankForTests) assert.ok(q.options.every((o) => /\|([012X])$/.test(o)) && q.options.some((o) => o.endsWith('|2')), q.id);
  for (const kind of ['letecky', 'zbrojni']) {
    for (let i = 0; i < 200; i += 1) {
      const drawn = drawTest(kind);
      for (const [area, count] of Object.entries(PLAN)) assert.equal(drawn.filter((q) => q.area === area).length, count, area);
      assert.equal(new Set(drawn.map((q) => q.id)).size, drawn.length);
      for (const q of drawn.filter((x) => x.pair)) assert.equal(drawn.filter((x) => x.pair === q.pair).length, 2, q.pair);
      assert.equal(evaluate(drawn, best(drawn)).passed, true);
    }
  }
});

test('tři testy po sobě nemají ani jednu stejnou otázku', () => {
  for (const kind of ['letecky', 'zbrojni']) {
    for (let i = 0; i < 100; i += 1) {
      const seen = new Set();
      for (let n = 0; n < 3; n += 1) for (const q of drawTest(kind, seen)) { assert.ok(!seen.has(q.id), `${kind} ${q.id}`); seen.add(q.id); }
    }
  }
});

test('vyřazovací odpověď a protichůdné odpovědi', () => {
  let drawn;
  do drawn = drawTest('zbrojni'); while (!drawn.some((q) => q.options.some((o) => o.points === 'X')));
  const answers = best(drawn);
  const q = drawn.find((x) => x.options.some((o) => o.points === 'X'));
  answers[q.id] = q.options.findIndex((o) => o.points === 'X');
  assert.equal(evaluate(drawn, answers).passed, false);
  const contradicting = best(drawn);
  const paired = drawn.find((x) => x.pair && x.options.some((o) => o.points === 0));
  contradicting[paired.id] = paired.options.findIndex((o) => o.points === 0);
  assert.equal(evaluate(drawn, contradicting).inconsistent.length, 1);
});

function setup() {
  const ctx = makeEnv();
  const now = '2026-01-01T00:00:00.000Z';
  ctx.db.prepare("INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES ('3', 'psychology', 1, ?), ('2', 'psychology', 0, ?)").run(now, now);
  return ctx;
}

test('jen psychologie; prošlý test vystaví potvrzení, to jde ověřit a nejde upravit', async () => {
  const ctx = setup();
  const diego = await login(ctx, '2', READER);
  const olga = await login(ctx, '4', READER);
  assert.equal((await call(ctx, olga, 'GET', '/api/psych-tests')).status, 403);
  const created = (await call(ctx, diego, 'POST', '/api/psych-tests', { kind: 'zbrojni', subjectName: 'John Smith' })).body;
  assert.ok(created.ok, JSON.stringify(created));
  assert.equal((await call(ctx, diego, 'POST', '/api/psych-tests', { kind: 'zbrojni', subjectName: 'john smith' })).body.id, created.id, 'rozpracovaný se nelosuje znovu');

  const detail = (await call(ctx, diego, 'GET', `/api/psych-tests/detail?id=${created.id}`)).body;
  assert.ok(detail.test.questions.every((q) => q.options.every((o) => !('points' in o))), 'body se během testu neposílají');
  assert.equal((await call(ctx, diego, 'POST', '/api/psych-tests/finish', { id: created.id, answers: {} })).status, 400);
  const answers = best(JSON.parse(ctx.db.prepare('SELECT questions_json FROM psych_tests WHERE id = ?').get(created.id).questions_json));
  const done = await call(ctx, diego, 'POST', '/api/psych-tests/finish', { id: created.id, answers });
  assert.equal(done.body.passed, true, JSON.stringify(done.body));
  assert.equal((await call(ctx, diego, 'POST', '/api/psych-tests/finish', { id: created.id, answers })).status, 400, 'jen jednou');

  const { certificate } = (await call(ctx, diego, 'GET', `/api/psych-tests/detail?id=${created.id}`)).body;
  assert.match(certificate.number, /^PSYZ-\d{4}-001$/);
  assert.match(certificate.url, /^\/dokument\/[a-f0-9]{36}$/);
  const record = (await call(ctx, diego, 'GET', `/api/dept-records/detail?id=${certificate.id}`)).body;
  assert.equal(record.canEdit, false);
  assert.equal((await call(ctx, diego, 'POST', '/api/dept-records', { id: certificate.id, values: {} })).status, 400);
  assert.equal((await call(ctx, diego, 'POST', '/api/dept-records', { typeId: 'psytest-zbrojni', subjectName: 'Podvrh', values: {} })).status, 400);
  const carla = await login(ctx, '3', READER);
  assert.equal((await call(ctx, carla, 'DELETE', '/api/dept-records/types', { id: 'psytest-zbrojni' })).status, 400);

  const verify = async (number) => (await worker.fetch(new Request(`https://ems.test/overeni-psychotestu?cislo=${number}`), ctx.env)).text();
  const page = await verify(certificate.number);
  assert.match(page, /Platné potvrzení/);
  assert.match(page, /J\. S\./);
  assert.doesNotMatch(page, /John Smith/);
  await call(ctx, carla, 'POST', '/api/dept-records/cancel', { id: certificate.id });
  assert.match(await verify(certificate.number), /Zrušené potvrzení/);
  assert.match(await verify('PSYZ-2000-999'), /Nenalezeno/);
});

test('po neúspěchu nový pokus až za 2 dny, historie zůstává; z žádosti se převezme online ID', async () => {
  const ctx = setup();
  const diego = await login(ctx, '2', READER);
  const at = new Date().toISOString();
  ctx.db.prepare("INSERT INTO public_form_responses (id, form_id, department_id, form_title, questions, answers, respondent_id, created_at, updated_at) VALUES ('r1', 'f1', 'psychology', 'Psychotest — zbrojní průkaz', ?, ?, '777', ?, ?)")
    .run(JSON.stringify([{ id: 'q1', type: 'short', title: 'Jméno a příjmení' }]), JSON.stringify({ q1: 'Jane Doe' }), at, at);
  const [applicant] = (await call(ctx, diego, 'GET', '/api/psych-tests')).body.applicants;
  assert.deepEqual([applicant.name, applicant.kind], ['Jane Doe', 'zbrojni']);
  const { id } = (await call(ctx, diego, 'POST', '/api/psych-tests', { kind: 'zbrojni', subjectName: applicant.name, responseId: applicant.id })).body;
  const questions = JSON.parse(ctx.db.prepare('SELECT questions_json FROM psych_tests WHERE id = ?').get(id).questions_json);
  const worst = Object.fromEntries(questions.map((q) => [q.id, q.options.findIndex((o) => o.points !== 2)]));
  assert.equal((await call(ctx, diego, 'POST', '/api/psych-tests/finish', { id, answers: worst })).body.passed, false);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM dept_records').get().n, 0);
  // a different name, the same online ID
  const again = await call(ctx, diego, 'POST', '/api/psych-tests', { kind: 'zbrojni', subjectName: 'J. Doe', responseId: 'r1' });
  assert.match(again.body.error, /Nový pokus je možný od/);
  ctx.db.prepare('UPDATE psych_tests SET finished_at = ?').run(new Date(Date.now() - 49 * 3600_000).toISOString());
  const next = (await call(ctx, diego, 'POST', '/api/psych-tests', { kind: 'zbrojni', subjectName: 'Jane Doe' })).body;
  assert.ok(next.ok);
  const detail = (await call(ctx, diego, 'GET', `/api/psych-tests/detail?id=${next.id}`)).body;
  assert.equal(detail.history.length, 1);
});

const HEALTHY = { epilepsy: 'Ne', heart: 'Ne', meds: 'Ne', addiction: 'Ne', glasses: 'Bez brýlí', visionL: '20/20', visionR: '20/30', color: 'V pořádku', hearing: 'Ano', sys: 130, dia: 85, drugs: 'Negativní', alcohol: 'Negativní', balance: 'Zvládl', tremor: 'Bez třesu' };

test('zdravotní prohlídka: limity se liší podle průkazu', () => {
  for (const kind of ['letecky', 'zbrojni']) assert.equal(assess(kind, HEALTHY).result, 'fit');
  assert.equal(assess('letecky', { ...HEALTHY, sys: 158 }).result, 'unfit');
  assert.equal(assess('zbrojni', { ...HEALTHY, sys: 158 }).result, 'fit');
  assert.equal(assess('letecky', { ...HEALTHY, color: 'Porucha' }).result, 'unfit');
  assert.equal(assess('zbrojni', { ...HEALTHY, color: 'Porucha' }).result, 'fit');
  assert.equal(assess('zbrojni', { ...HEALTHY, visionR: '20/50' }).result, 'unfit');
  assert.equal(assess('zbrojni', { ...HEALTHY, glasses: 'S brýlemi nebo čočkami' }).result, 'limited');
});

test('prohlídku dělá jen psychologie; vystaví potvrzení a ověření ukáže i chybějící psychotest', async () => {
  const ctx = setup();
  const diego = await login(ctx, '2', READER);
  const olga = await login(ctx, '4', READER);
  const body = { kind: 'zbrojni', subjectName: 'John Smith', values: HEALTHY };
  assert.equal((await call(ctx, olga, 'POST', '/api/license-exams', body)).status, 403);
  assert.equal((await call(ctx, diego, 'POST', '/api/license-exams', { ...body, values: { ...HEALTHY, sys: '' } })).status, 400);
  const done = await call(ctx, diego, 'POST', '/api/license-exams', body);
  assert.equal(done.body.result, 'fit', JSON.stringify(done.body));
  const { certificate } = (await call(ctx, diego, 'GET', `/api/license-exams/detail?id=${done.body.id}`)).body;
  assert.match(certificate.number, /^ZDRZ-\d{4}-001$/);
  const page = await (await worker.fetch(new Request(`https://ems.test/overeni-psychotestu?cislo=${certificate.number}`), ctx.env)).text();
  assert.match(page, /Platné potvrzení/);
  assert.match(page, /Psychotest: nemá/);
  const bad = await call(ctx, diego, 'POST', '/api/license-exams', { ...body, values: { ...HEALTHY, drugs: 'Pozitivní' } });
  assert.equal(bad.body.result, 'unfit');
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM dept_records').get().n, 1);
});

// Kurzy BLS → ALS → ALS+: obsah je konzistentní (ID, odpovědi, křivky), přístup jen pro
// super admina a pak podle pravidla, odemykání postupně, závěrečný test hodnotí server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ALS_MODULES } from '../als-content/index.js';
import { ALS_GLOSSARY } from '../als-content/glossary.js';
import { ALS_INTRO } from '../als-content/intro.js';
import { ALS_VYKLAD } from '../als-content/vyklad/index.js';
import { BLS_MODULES } from '../courses/bls/index.js';
import { ALS_BASIC_MODULES } from '../courses/als/index.js';
import { NEM1_MODULES } from '../courses/nem1/index.js';
import { NEM2_MODULES } from '../courses/nem2/index.js';
import { NEM3_MODULES } from '../courses/nem3/index.js';

const ALL_MODULES = [...BLS_MODULES, ...ALS_BASIC_MODULES, ...ALS_MODULES, ...NEM1_MODULES, ...NEM2_MODULES, ...NEM3_MODULES];
const bankOf = (modules) => new Map(modules.flatMap((m) => m.lessons.flatMap((l) => l.quiz.map((q, i) => [`${l.id}#${i}`, q.answer]))));
import { READER, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

const sandbox = { window: {} };
vm.runInNewContext(readFileSync(new URL('../als-ecg.js', import.meta.url), 'utf8'), sandbox);
const E = sandbox.window.ALS_ECG;

test('obsah kurzu: jedinečná ID, platné odpovědi, existující křivky a typy bloků', () => {
  const ids = new Set();
  const problems = [];
  const wave = (kind, key, where) => {
    const list = { ecg: E.RHYTHMS, twelve: E.TWELVE, capno: E.CAPNO }[kind];
    if (!list[key]) problems.push(`${where}: neznámá křivka ${kind}:${key}`);
  };
  for (const m of ALL_MODULES) {
    assert.ok(m.id && m.title && m.lessons.length, `modul ${m.id}`);
    for (const l of m.lessons) {
      if (ids.has(l.id)) problems.push(`duplicitní lekce ${l.id}`);
      ids.add(l.id);
      if (!/^[a-z0-9-]+$/.test(l.id)) problems.push(`ID ${l.id}`);
      for (const b of l.blocks) {
        if (!['p', 'ecg', 'twelve', 'capno', 'table', 'drugs', 'steps', 'box'].includes(b.t)) problems.push(`${l.id}: blok ${b.t}`);
        if (['ecg', 'twelve', 'capno'].includes(b.t)) wave(b.t, b.k, l.id);
        if (b.t === 'table' && b.rows.some((r) => r.length !== b.head.length)) problems.push(`${l.id}: tabulka má nesourodé řádky`);
        if (b.t === 'drugs' && b.rows.some((r) => r.length !== 3)) problems.push(`${l.id}: lékový řádek nemá 3 sloupce`);
      }
      if (!(l.quiz || []).length) problems.push(`${l.id}: bez otázek`);
      for (const q of l.quiz || []) {
        if (!(q.answer >= 0 && q.answer < q.options.length)) problems.push(`${l.id}: odpověď mimo rozsah „${q.q}“`);
        if (new Set(q.options).size !== q.options.length) problems.push(`${l.id}: duplicitní možnosti „${q.q}“`);
        for (const kind of ['ecg', 'twelve', 'capno']) if (q[kind]) wave(kind, q[kind], l.id);
      }
    }
  }
  assert.deepEqual(problems, []);
  assert.ok(ids.size >= 100, `lekcí: ${ids.size}`);
  for (const l of [...BLS_MODULES, ...ALS_BASIC_MODULES, ...NEM1_MODULES, ...NEM2_MODULES, ...NEM3_MODULES].flatMap((m) => m.lessons)) {
    assert.ok(l.intro, `úvod chybí: ${l.id}`);
    assert.ok(l.vyklad && l.vyklad.split(/\s+/).length >= 150, `krátký výklad: ${l.id}`);
  }
});

test('křivky: každý rytmus, 12svod i kapnogram se vykreslí bez NaN', () => {
  for (const key of Object.keys(E.RHYTHMS)) assert.doesNotMatch(E.strip(key), /NaN|undefined/, key);
  for (const key of Object.keys(E.TWELVE)) assert.doesNotMatch(E.twelve(key), /NaN|undefined/, key);
  for (const key of Object.keys(E.CAPNO)) assert.doesNotMatch(E.capno(key), /NaN|undefined/, key);
});

test('kurzy: přístup, postup a závěrečný test hodnocený serverem', async () => {
  const ctx = makeEnv();
  const boss = await login(ctx, '101', SUPER);
  const diego = await login(ctx, '2', READER);
  assert.equal((await call(ctx, diego, 'GET', '/api/als')).status, 403, 'zatím jen super admin');
  assert.equal((await call(ctx, diego, 'GET', '/api/session')).body.alsAccess, false);
  const overview = await call(ctx, boss, 'GET', '/api/als');
  assert.equal(overview.status, 200);
  assert.deepEqual(overview.body.courses.map((c) => c.id), ['bls', 'als', 'alsplus', 'nem1', 'nem2', 'nem3']);
  assert.ok(overview.body.courses.every((c) => c.visible), 'super admin vidí vše');
  const bls = (await call(ctx, boss, 'GET', '/api/als/course?id=bls')).body;
  const lessonId = bls.modules[0].lessons[0].id;
  const lessonRes = (await call(ctx, boss, 'GET', `/api/als/lesson?id=${lessonId}`)).body;
  assert.equal(lessonRes.courseId, 'bls');
  const lesson = lessonRes.lesson;
  assert.ok(lesson.blocks.length && lesson.quiz.length);
  assert.equal(lesson.blocks[0].title, 'Jednoduše');

  assert.equal((await call(ctx, diego, 'POST', '/api/als/access', { course: 'bls', people: ['2'] })).status, 403);
  assert.equal((await call(ctx, boss, 'POST', '/api/als/access', { course: 'bls', people: ['2'] })).status, 200);
  assert.equal((await call(ctx, diego, 'GET', '/api/session')).body.alsAccess, true);
  assert.equal((await call(ctx, diego, 'POST', '/api/als/progress', { lessonId, score: 99 })).status, 200);
  const prog = (await call(ctx, diego, 'GET', '/api/als/course?id=bls')).body.progress[lessonId];
  assert.equal(prog.score, lesson.quiz.length, 'skóre nepřesáhne počet otázek');
  assert.equal((await call(ctx, diego, 'GET', '/api/als/exam?course=bls')).status, 400, 'test až po všech lekcích');
  assert.equal((await call(ctx, diego, 'GET', '/api/als/course?id=als')).status, 403, 'bez přístupu k ALS');

  // super admin smí test hned; správné odpovědi z obsahu → složeno, podvržená sada → odmítnuto
  const exam = (await call(ctx, boss, 'GET', '/api/als/exam?course=alsplus')).body;
  assert.equal(exam.questions.length, 40);
  assert.ok(!('answer' in exam.questions[0]), 'odpovědi se neposílají');
  const bank = bankOf(ALS_MODULES);
  const answers = Object.fromEntries(exam.ids.map((id) => [id, bank.get(id)]));
  const graded = await call(ctx, boss, 'POST', '/api/als/exam', { course: 'alsplus', ids: exam.ids, issued: exam.issued, token: exam.token, answers });
  assert.equal(graded.body.score, 40);
  assert.equal(graded.body.passed, true);
  const forged = await call(ctx, boss, 'POST', '/api/als/exam', { course: 'alsplus', ids: exam.ids.slice(0, 5), issued: exam.issued, token: exam.token, answers });
  assert.equal(forged.status, 400);
  const otherCourse = await call(ctx, boss, 'POST', '/api/als/exam', { course: 'bls', ids: exam.ids, issued: exam.issued, token: exam.token, answers });
  assert.equal(otherCourse.status, 400, 'sada jednoho kurzu neplatí pro jiný');
  const admin = (await call(ctx, boss, 'GET', '/api/als/admin')).body;
  const byId = Object.fromEntries(admin.courses.map((c) => [c.id, c]));
  assert.ok(byId.alsplus.learners.some((l) => l.id === '101' && l.passed));
  assert.ok(byId.bls.learners.some((l) => l.id === '2' && l.done === 1 && l.access));
});

test('kurzy se odemykají postupně: ALS až po BLS, ALS+ až po ALS', async () => {
  const ctx = makeEnv();
  const boss = await login(ctx, '101', SUPER);
  const diego = await login(ctx, '2', READER);
  for (const course of ['bls', 'als', 'alsplus', 'nem1', 'nem2', 'nem3']) assert.equal((await call(ctx, boss, 'POST', '/api/als/access', { course, people: ['2'] })).status, 200);
  const states = async () => Object.fromEntries((await call(ctx, diego, 'GET', '/api/als')).body.courses.map((c) => [c.id, c.visible]));
  assert.deepEqual(await states(), { bls: true, als: false, alsplus: false, nem1: true, nem2: false, nem3: false }, 'nemocniční řada nezávisí na výjezdové');
  assert.equal((await call(ctx, diego, 'GET', '/api/als/course?id=als')).status, 403);
  const alsLesson = ALS_BASIC_MODULES[0].lessons[0].id;
  assert.equal((await call(ctx, diego, 'GET', `/api/als/lesson?id=${alsLesson}`)).status, 403);

  // projde všechny lekce BLS a složí test
  const pass = async (id, modules) => {
    for (const l of modules.flatMap((m) => m.lessons)) await call(ctx, diego, 'POST', '/api/als/progress', { lessonId: l.id, score: l.quiz.length });
    const exam = (await call(ctx, diego, 'GET', `/api/als/exam?course=${id}`)).body;
    assert.ok(exam.ids?.length, `test ${id}`);
    const bank = bankOf(modules);
    const res = await call(ctx, diego, 'POST', '/api/als/exam', { course: id, ids: exam.ids, issued: exam.issued, token: exam.token, answers: Object.fromEntries(exam.ids.map((q) => [q, bank.get(q)])) });
    assert.equal(res.body.passed, true);
    return res.body;
  };
  const blsResult = await pass('bls', BLS_MODULES);
  // passing adds the credential after the name and issues a certificate (once)
  assert.deepEqual(blsResult.awarded.credentials, ['BLS']);
  assert.match(blsResult.awarded.certificate.number, /^SAMS-CRT-\d{4}-/);
  assert.equal(ctx.db.prepare("SELECT title_after FROM person_titles WHERE discord_id = '2'").get().title_after, 'BLS');
  const cert = ctx.db.prepare("SELECT holder_name, course_name, issued_by_id FROM certificates WHERE holder_online_id = '2'").get();
  assert.equal(cert.holder_name, 'Diego Ramirez');
  assert.match(cert.course_name, /^BLS/);
  assert.deepEqual(await states(), { bls: true, als: true, alsplus: false, nem1: true, nem2: false, nem3: false });
  const alsResult = await pass('als', ALS_BASIC_MODULES);
  assert.deepEqual(alsResult.awarded.credentials, ['ACLS']);
  assert.deepEqual(alsResult.awarded.replaced, ['BLS']);
  assert.equal(ctx.db.prepare("SELECT title_after FROM person_titles WHERE discord_id = '2'").get().title_after, 'ACLS', 'vyšší kurz nahradí titul nižšího');
  assert.deepEqual(await states(), { bls: true, als: true, alsplus: true, nem1: true, nem2: false, nem3: false });
  await pass('nem1', NEM1_MODULES);
  assert.equal(ctx.db.prepare("SELECT title_after FROM person_titles WHERE discord_id = '2'").get().title_after, 'MD, ACLS', 'nemocniční řada nesahá na výjezdové tituly');
  assert.equal(ctx.db.prepare("SELECT COUNT(*) AS n FROM certificates WHERE holder_online_id = '2'").get().n, 3);
  assert.deepEqual(await states(), { bls: true, als: true, alsplus: true, nem1: true, nem2: true, nem3: false });
  await pass('nem2', NEM2_MODULES);
  assert.equal(ctx.db.prepare("SELECT title_after FROM person_titles WHERE discord_id = '2'").get().title_after, 'MD, FACEP, ACLS', 'MD zůstává, atestace se nahrazují');
  assert.equal((await states()).nem3, true);
  await pass('nem3', NEM3_MODULES);
  assert.equal(ctx.db.prepare("SELECT title_after FROM person_titles WHERE discord_id = '2'").get().title_after, 'MD, FACS, ACLS', 'FACS nahradí FACEP, MD zůstane');
});

test('slovníček a úvody: každá lekce má „Jednoduše“, hesla jsou unikátní a vzory platné, server je posílá', async () => {
  for (const m of ALS_MODULES) for (const l of m.lessons) assert.ok(ALS_INTRO[l.id], `úvod chybí: ${l.id}`);
  const terms = ALS_GLOSSARY.map(([term]) => term);
  assert.equal(new Set(terms).size, terms.length, 'duplicitní heslo');
  for (const [term, patterns, text] of ALS_GLOSSARY) {
    assert.ok(text.length > 20, `krátké vysvětlení: ${term}`);
    for (const raw of patterns.split('|')) assert.doesNotThrow(() => new RegExp(`(?<![\\p{L}\\d])${raw.replace(/\*$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u'), term);
  }
  const ctx = makeEnv();
  const boss = await login(ctx, '101', SUPER);
  const overview = (await call(ctx, boss, 'GET', '/api/als')).body;
  assert.equal(overview.glossary.length, ALS_GLOSSARY.length);
  const lesson = (await call(ctx, boss, 'GET', '/api/als/lesson?id=lp-spo2')).body.lesson;
  assert.equal(lesson.blocks[0].title, 'Jednoduše');
  assert.ok(lesson.blocks.some((b) => /Masimo Rainbow/.test(b.md || '')), 'vysvětlení, jak se měří SpCO a SpMet');
});

test('výklad: každá lekce má učebnicový text (aspoň ~150 slov) a server ho vloží za „Jednoduše“', async () => {
  for (const m of ALS_MODULES) for (const l of m.lessons) {
    assert.ok(ALS_VYKLAD[l.id], `výklad chybí: ${l.id}`);
    assert.ok(ALS_VYKLAD[l.id].split(/\s+/).length >= 150, `krátký výklad: ${l.id}`);
  }
  const ctx = makeEnv();
  const boss = await login(ctx, '101', SUPER);
  const lesson = (await call(ctx, boss, 'GET', '/api/als/lesson?id=kpr-algoritmus')).body.lesson;
  assert.equal(lesson.blocks[0].title, 'Jednoduše');
  assert.match(lesson.blocks[1].md, /Co se děje v těle při zástavě/);
  assert.match(lesson.blocks[2].md, /Shrnutí/);
});

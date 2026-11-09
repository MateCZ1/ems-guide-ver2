// Kurz ALS: obsah je konzistentní (ID, odpovědi, křivky), přístup jen pro
// super admina a pak podle pravidla, postup se ukládá, závěrečný test hodnotí server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ALS_MODULES } from '../als-content/index.js';
import { ALS_GLOSSARY } from '../als-content/glossary.js';
import { ALS_INTRO } from '../als-content/intro.js';
import { ALS_VYKLAD } from '../als-content/vyklad/index.js';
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
  for (const m of ALS_MODULES) {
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
  assert.ok(ids.size >= 60, `lekcí: ${ids.size}`);
});

test('křivky: každý rytmus, 12svod i kapnogram se vykreslí bez NaN', () => {
  for (const key of Object.keys(E.RHYTHMS)) assert.doesNotMatch(E.strip(key), /NaN|undefined/, key);
  for (const key of Object.keys(E.TWELVE)) assert.doesNotMatch(E.twelve(key), /NaN|undefined/, key);
  for (const key of Object.keys(E.CAPNO)) assert.doesNotMatch(E.capno(key), /NaN|undefined/, key);
});

test('kurz ALS: přístup, postup a závěrečný test hodnocený serverem', async () => {
  const ctx = makeEnv();
  const boss = await login(ctx, '101', SUPER);
  const diego = await login(ctx, '2', READER);
  assert.equal((await call(ctx, diego, 'GET', '/api/als')).status, 403, 'zatím jen super admin');
  assert.equal((await call(ctx, diego, 'GET', '/api/session')).body.alsAccess, false);
  const overview = await call(ctx, boss, 'GET', '/api/als');
  assert.equal(overview.status, 200);
  const lessonId = overview.body.modules[0].lessons[0].id;
  const lesson = (await call(ctx, boss, 'GET', `/api/als/lesson?id=${lessonId}`)).body.lesson;
  assert.ok(lesson.blocks.length && lesson.quiz.length);

  assert.equal((await call(ctx, diego, 'POST', '/api/als/access', { people: ['2'] })).status, 403);
  assert.equal((await call(ctx, boss, 'POST', '/api/als/access', { people: ['2'] })).status, 200);
  assert.equal((await call(ctx, diego, 'GET', '/api/session')).body.alsAccess, true);
  assert.equal((await call(ctx, diego, 'POST', '/api/als/progress', { lessonId, score: 99 })).status, 200);
  const prog = (await call(ctx, diego, 'GET', '/api/als')).body.progress[lessonId];
  assert.equal(prog.score, lesson.quiz.length, 'skóre nepřesáhne počet otázek');
  assert.equal((await call(ctx, diego, 'GET', '/api/als/exam')).status, 400, 'test až po všech lekcích');

  // super admin smí test hned; správné odpovědi z obsahu → složeno, podvržená sada → odmítnuto
  const exam = (await call(ctx, boss, 'GET', '/api/als/exam')).body;
  assert.equal(exam.questions.length, 40);
  assert.ok(!('answer' in exam.questions[0]), 'odpovědi se neposílají');
  const bank = new Map(ALS_MODULES.flatMap((m) => m.lessons.flatMap((l) => l.quiz.map((q, i) => [`${l.id}#${i}`, q.answer]))));
  const answers = Object.fromEntries(exam.ids.map((id) => [id, bank.get(id)]));
  const graded = await call(ctx, boss, 'POST', '/api/als/exam', { ids: exam.ids, issued: exam.issued, token: exam.token, answers });
  assert.equal(graded.body.score, 40);
  assert.equal(graded.body.passed, true);
  const forged = await call(ctx, boss, 'POST', '/api/als/exam', { ids: exam.ids.slice(0, 5), issued: exam.issued, token: exam.token, answers });
  assert.equal(forged.status, 400);
  const admin = (await call(ctx, boss, 'GET', '/api/als/admin')).body;
  assert.ok(admin.learners.some((l) => l.id === '101' && l.passed));
  assert.ok(admin.learners.some((l) => l.id === '2' && l.done === 1));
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

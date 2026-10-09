// Own question sections: admins add question topics that are not a chapter
// of the materials and pick which chapter they fall under.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

const fill = (n, prefix) => Array.from({ length: n }, (_, i) => ({ text: `${prefix} ${i + 1}?`, answer: 'odpověď' }));

test('vlastní sekce otázek: vytvoření, otázky, přesun mezi kapitolami, smazání', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  const save = (body) => call(ctx, admin, 'POST', '/api/admin/question-sections', body);

  assert.equal((await call(ctx, reader, 'POST', '/api/admin/question-sections', { title: 'X', categoryKey: 'basics' })).status, 403);
  assert.equal((await save({ title: 'Radiokomunikace', categoryKey: 'neexistuje' })).status, 400);
  assert.equal((await save({ title: 'Radiokomunikace', categoryKey: 'constructor' })).status, 400);
  assert.equal((await save({ title: ' ', categoryKey: 'basics' })).status, 400);

  const made = (await save({ title: '  Radiokomunikace ', categoryKey: 'basics' })).body.section;
  assert.match(made.id, /^basics\/vlastni-[0-9a-f]{8}$/, 'stejný tvar id jako témata materiálů');
  assert.equal(made.title, 'Radiokomunikace');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/questions', { topicId: made.id, questions: fill(3, 'Kanál') })).status, 200);

  let list = (await call(ctx, admin, 'GET', '/api/admin/questions')).body;
  assert.deepEqual(list.sections.map((s) => s.title), ['Radiokomunikace']);
  assert.equal(list.banks[made.id].length, 3);

  // přesun do jiné kapitoly přenese otázky i historii testů
  ctx.db.prepare("INSERT INTO tests (id, discord_id, user_name, assigned_by_id, assigned_by_name, source_topics, status, assigned_at) VALUES ('t1', '2', 'R', '100', 'A', '[]', 'submitted', ?)").run(new Date().toISOString());
  ctx.db.prepare("INSERT INTO test_questions (id, test_id, position, type, text, topic_id) VALUES ('tq1', 't1', 0, 'question', 'Kanál 1?', ?)").run(made.id);
  const moved = (await save({ id: made.id, title: 'Radiokomunikace a hlášení', categoryKey: 'hospital' })).body.section;
  assert.equal(moved.id, made.id.replace(/^basics\//, 'hospital/'));
  list = (await call(ctx, admin, 'GET', '/api/admin/questions')).body;
  assert.equal(list.banks[made.id], undefined);
  assert.equal(list.banks[moved.id].length, 3);
  assert.equal(list.sections[0].categoryKey, 'hospital');
  assert.equal(ctx.db.prepare("SELECT topic_id FROM test_questions WHERE id = 'tq1'").get().topic_id, moved.id);

  // přejmenování ve stejné kapitole id nemění
  assert.equal((await save({ id: moved.id, title: 'Rádio', categoryKey: 'hospital' })).body.section.id, moved.id);

  assert.equal((await call(ctx, admin, 'DELETE', '/api/admin/question-sections', { id: moved.id })).status, 200);
  list = (await call(ctx, admin, 'GET', '/api/admin/questions')).body;
  assert.equal(list.sections.length, 0);
  assert.equal(list.banks[moved.id], undefined, 'otázky sekce se smažou');
  assert.equal(ctx.db.prepare("SELECT text FROM test_questions WHERE id = 'tq1'").get().text, 'Kanál 1?', 'napsané testy zůstanou');
});

test('vlastní sekce nemá horní limit otázek, témata materiálů dál nejvýš 10', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const section = (await call(ctx, admin, 'POST', '/api/admin/question-sections', { title: 'Velká sekce', categoryKey: 'basics' })).body.section;
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/questions', { topicId: section.id, questions: fill(25, 'Q') })).body.questions.length, 25);
  const list = (await call(ctx, admin, 'GET', '/api/admin/questions')).body.banks[section.id];
  assert.deepEqual(list.map((q) => q.text).slice(19, 22), ['Q 20?', 'Q 21?', 'Q 22?'], 'pořadí drží i přes hranici dávky');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/questions', { topicId: section.id, questions: fill(1, 'Q') })).status, 400, 'minimum 2 platí dál');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/questions', { topicId: 'basics/what-is-ems', questions: fill(25, 'Q') })).body.questions.length, 10);
});

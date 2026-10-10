// Department "Postup" checklist and department-only tests run by the Chief.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call, notificationsOf } from './support/real-worker.mjs';

const CHIEF = '700000000000000001';
const MEMBER = '700000000000000002';
const OTHER = '700000000000000003';

function seed(ctx) {
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT INTO roster_departments (id, name, sort_order, created_at) VALUES ('surg', 'Chirurgie', 1, ?), ('psy', 'Psychiatrie', 2, ?)").run(now, now);
  const member = ctx.db.prepare('INSERT OR REPLACE INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)');
  member.run(CHIEF, 'MD', 1, 'Chief Surgeon', now, now);
  member.run(MEMBER, 'MD', 2, 'Young Doctor', now, now);
  member.run(OTHER, 'MD', 3, 'Psy Person', now, now);
  const link = ctx.db.prepare('INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES (?, ?, ?, ?)');
  link.run(CHIEF, 'surg', 1, now);
  link.run(MEMBER, 'surg', 0, now);
  link.run(OTHER, 'psy', 0, now);
}

test('postup: chief spravuje úkoly a odškrtává je členům, člen vidí jen sebe', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  const member = await login(ctx, MEMBER, READER);
  const other = await login(ctx, OTHER, READER);

  assert.equal((await call(ctx, member, 'POST', '/api/department/checklist/tasks', { departmentId: 'surg', tasks: [{ title: 'X' }] })).status, 403);
  const saved = (await call(ctx, chief, 'POST', '/api/department/checklist/tasks', { departmentId: 'surg', tasks: [
    { stage: '1. Nováček', title: 'Asistence u 3 operací' },
    { stage: '1. Nováček', title: 'Sterilita sálu', description: 'Ukázat mytí a oblékání' },
    { stage: '2. Samostatný', title: 'Samostatná apendektomie' },
    { title: '   ' },
  ] })).body.tasks;
  assert.equal(saved.length, 3, 'prázdný úkol se neuloží');

  assert.equal((await call(ctx, member, 'POST', '/api/department/checklist/progress', { departmentId: 'surg', discordId: MEMBER, taskId: saved[0].id })).status, 403, 'člen si úkol sám neodškrtne');
  assert.equal((await call(ctx, chief, 'POST', '/api/department/checklist/progress', { departmentId: 'surg', discordId: OTHER, taskId: saved[0].id })).status, 404, 'jen členům oddělení');
  const tick = await call(ctx, chief, 'POST', '/api/department/checklist/progress', { departmentId: 'surg', discordId: MEMBER, taskId: saved[0].id, note: 'výborně' });
  assert.equal(tick.status, 200);
  assert.match(notificationsOf(ctx, MEMBER).at(-1).message, /potvrdil\/a úkol „Asistence u 3 operací“/);

  const mine = (await call(ctx, member, 'GET', '/api/department/checklist?departmentId=surg')).body;
  assert.equal(mine.canEdit, false);
  assert.deepEqual(mine.members.map((m) => m.discordId), [MEMBER], 'člen vidí jen svůj postup');
  assert.equal(mine.members[0].done[saved[0].id].note, 'výborně');
  const all = (await call(ctx, chief, 'GET', '/api/department/checklist?departmentId=surg')).body;
  assert.equal(all.members.length, 2);
  assert.equal((await call(ctx, other, 'GET', '/api/department/checklist?departmentId=surg')).status, 403);

  // přejmenování drží odškrtnutí, smazání úkolu ho odstraní
  await call(ctx, chief, 'POST', '/api/department/checklist/tasks', { departmentId: 'surg', tasks: [{ ...saved[0], title: 'Asistence u 5 operací' }, saved[2]] });
  const after = (await call(ctx, member, 'GET', '/api/department/checklist?departmentId=surg')).body;
  assert.equal(after.tasks.length, 2);
  assert.ok(after.members[0].done[saved[0].id], 'odškrtnutí zůstalo');
  await call(ctx, chief, 'POST', '/api/department/checklist/progress', { departmentId: 'surg', discordId: MEMBER, taskId: saved[2].id });
  assert.match(notificationsOf(ctx, MEMBER).at(-1).message, /všechny úkoly v oddělení Chirurgie/);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/checklist/progress', { departmentId: 'surg', discordId: MEMBER, taskId: saved[2].id, done: false })).body.done, null);
});

test('testy oddělení: chief má vlastní otázky, zadá test členům a ohodnotí ho', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  const member = await login(ctx, MEMBER, READER);
  const admin = await login(ctx, '100', ADMIN);

  assert.equal((await call(ctx, member, 'GET', '/api/department/questions?departmentId=surg')).status, 403);
  const section = (await call(ctx, chief, 'POST', '/api/department/question-sections', { departmentId: 'surg', title: 'Sterilita' })).body.section;
  assert.match(section.id, /^dept\//);
  const fill = Array.from({ length: 12 }, (_, i) => ({ text: `Otázka ${i + 1}?`, answer: `Odpověď ${i + 1}` }));
  assert.equal((await call(ctx, chief, 'POST', '/api/department/questions', { departmentId: 'surg', topicId: section.id, questions: fill })).status, 200);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/questions', { topicId: section.id, questions: fill })).status, 400, 'oddělení si otázky spravuje samo');
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/questions')).body.sections.length, 0, 'sekce oddělení nejsou v celowebových otázkách');

  assert.equal((await call(ctx, chief, 'POST', '/api/department/tests', { departmentId: 'surg', discordIds: [OTHER], sectionIds: [section.id] })).status, 400, 'jen členům oddělení');
  assert.equal((await call(ctx, chief, 'POST', '/api/department/tests', { departmentId: 'surg', discordIds: [MEMBER], sectionIds: [section.id], count: 30 })).status, 400, 'málo otázek');
  const assigned = await call(ctx, chief, 'POST', '/api/department/tests', { departmentId: 'surg', discordIds: [MEMBER], sectionIds: [section.id], count: 5 });
  assert.equal(assigned.status, 200, JSON.stringify(assigned.body));
  assert.equal(assigned.body.assigned.length, 1);
  assert.match(notificationsOf(ctx, MEMBER).at(-1).message, /test oddělení Chirurgie/);

  const list = (await call(ctx, chief, 'GET', '/api/department/tests?departmentId=surg')).body.tests;
  assert.equal(list.length, 1);
  assert.equal(list[0].questionCount, 5);
  const again = (await call(ctx, chief, 'POST', '/api/department/tests', { departmentId: 'surg', discordIds: [MEMBER], sectionIds: [section.id], count: 5 })).body;
  assert.deepEqual(again.assigned, [], 'kdo má rozpracovaný test, dostane další až po něm');
  assert.equal(again.skipped.length, 1);

  // člen test vyplní a odevzdá běžnou cestou
  const active = (await call(ctx, member, 'GET', '/api/test')).body;
  assert.equal(active.test.questions.length, 5);
  const answers = Object.fromEntries(active.test.questions.map((q) => [q.id, 'moje odpověď']));
  assert.equal((await call(ctx, member, 'POST', '/api/test/submit', { answers })).status, 200);

  // chief hodnotí ve stejném okně jako admin
  const detail = (await call(ctx, chief, 'GET', `/api/admin/tests?discordId=${MEMBER}&id=${list[0].id}`)).body;
  assert.equal(detail.test.questions.length, 5);
  assert.equal((await call(ctx, chief, 'POST', '/api/admin/test/mark', { discordId: MEMBER, testId: list[0].id, questionId: detail.test.questions[0].id, correct: true })).status, 200);
  assert.equal((await call(ctx, chief, 'POST', '/api/admin/test/grade', { discordId: MEMBER, testId: list[0].id, grade: 'passed' })).body.test.grade, 'passed');
  assert.equal((await call(ctx, member, 'GET', `/api/admin/tests?discordId=${MEMBER}&id=${list[0].id}`)).status, 403, 'člen cizí hodnocení nevidí');
  assert.equal((await call(ctx, chief, 'GET', '/api/admin/tests')).status, 403, 'celkový seznam testů zůstává adminům');
  const adminList = (await call(ctx, admin, 'GET', '/api/admin/tests')).body.tests;
  assert.equal(adminList[0].departmentName, 'Chirurgie');
});

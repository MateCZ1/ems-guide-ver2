// Department ranks: labels that limit who sees sections, forms, announcements
// and rule chapters. No rights; the Chief, deputies and admins see everything.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call, notificationsOf } from './support/real-worker.mjs';

const CHIEF = '780000000000000001';
const DEPUTY = '780000000000000002';
const APPRENTICE = '780000000000000003';
const JUNIOR = '780000000000000004';
const NORANK = '780000000000000005';
const ADMIN_ID = '780000000000000006';

function seed(ctx) {
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT INTO roster_departments (id, name, sort_order, created_at) VALUES ('surg', 'Chirurgie', 1, ?)").run(now);
  const member = ctx.db.prepare('INSERT OR REPLACE INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)');
  const link = ctx.db.prepare('INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES (?, ?, ?, ?)');
  [[CHIEF, 'Chief Surgeon', 1], [DEPUTY, 'Deputy Doctor', 0], [APPRENTICE, 'Apprentice One', 0], [JUNIOR, 'Junior Two', 0], [NORANK, 'Plain Three', 0]].forEach(([id, name, chief], index) => {
    member.run(id, 'MD', index + 1, name, now, now);
    link.run(id, 'surg', chief, now);
  });
  member.run(ADMIN_ID, 'MD', 9, 'Admin Person', now, now);
}

async function setup() {
  const ctx = makeEnv();
  seed(ctx);
  ctx.env.DEPT_FILES = { get: async () => ({ body: 'pdf' }) };
  const people = {
    chief: await login(ctx, CHIEF, READER),
    deputy: await login(ctx, DEPUTY, READER),
    apprentice: await login(ctx, APPRENTICE, READER),
    junior: await login(ctx, JUNIOR, READER),
    norank: await login(ctx, NORANK, READER),
    admin: await login(ctx, ADMIN_ID, ADMIN),
  };
  return { ctx, ...people };
}

async function enableRanks(ctx, chief) {
  assert.equal((await call(ctx, chief, 'POST', '/api/department/settings', { departmentId: 'surg', widgets: [], announcement: '', pinned: [], ranksEnabled: true })).status, 200);
  const saved = await call(ctx, chief, 'POST', '/api/department/ranks', { departmentId: 'surg', ranks: [{ name: 'Učeň' }, { name: 'Junior' }] });
  assert.equal(saved.status, 200);
  const [učeň, junior] = saved.body.ranks;
  assert.equal((await call(ctx, chief, 'POST', '/api/department/rank', { departmentId: 'surg', discordId: APPRENTICE, rankId: učeň.id })).status, 200);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/rank', { departmentId: 'surg', discordId: JUNIOR, rankId: junior.id })).status, 200);
  return { učeň, junior };
}

test('hodnosti: jen chief je vytváří, přidělit smí i zástupce s právem, člen se dozví', async () => {
  const { ctx, chief, deputy, apprentice } = await setup();
  assert.equal((await call(ctx, chief, 'POST', '/api/department/ranks', { departmentId: 'surg', ranks: [{ name: 'Učeň' }] })).status, 200);
  // vypnuté hodnosti nejde přidělovat
  const rankId = ctx.db.prepare('SELECT id FROM department_ranks').get().id;
  assert.equal((await call(ctx, chief, 'POST', '/api/department/rank', { departmentId: 'surg', discordId: APPRENTICE, rankId })).status, 400);
  const { učeň } = await enableRanks(ctx, chief);
  assert.match(notificationsOf(ctx, APPRENTICE).at(-1).message, /hodnost v oddělení Chirurgie je teď „Učeň“/);

  assert.equal((await call(ctx, apprentice, 'POST', '/api/department/ranks', { departmentId: 'surg', ranks: [] })).status, 403);
  assert.equal((await call(ctx, deputy, 'POST', '/api/department/rank', { departmentId: 'surg', discordId: APPRENTICE, rankId: null })).status, 403);
  await call(ctx, chief, 'POST', '/api/department/deputies', { departmentId: 'surg', discordId: DEPUTY, rights: ['ranks'] });
  assert.equal((await call(ctx, deputy, 'POST', '/api/department/ranks', { departmentId: 'surg', ranks: [] })).status, 403, 'seznam hodností jen chief');
  assert.equal((await call(ctx, deputy, 'POST', '/api/department/rank', { departmentId: 'surg', discordId: NORANK, rankId: učeň.id })).status, 200);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/ranks', { departmentId: 'surg', ranks: [{ name: 'A' }, { name: 'a' }] })).status, 400, 'stejné názvy');

  // hodnosti vidí členové oddělení na stránce oddělení
  const page = (await call(ctx, apprentice, 'GET', '/api/department?id=surg')).body;
  assert.equal(page.department.ranksEnabled, true);
  assert.equal(page.members.find((m) => m.discordId === APPRENTICE).rankId, učeň.id);
  assert.deepEqual(page.ranks.map((rank) => rank.name), ['Učeň', 'Junior']);
});

test('sekce, formuláře, předpisy: vidí jen vybrané hodnosti, vedení všechno, bez hodnosti jen pro všechny', async () => {
  const { ctx, chief, deputy, apprentice, junior, norank, admin } = await setup();
  const { učeň } = await enableRanks(ctx, chief);
  await call(ctx, chief, 'POST', '/api/department/deputies', { departmentId: 'surg', discordId: DEPUTY, rights: ['messages'] });

  const open = (await call(ctx, chief, 'POST', '/api/department/sections', { departmentId: 'surg', title: 'Pro všechny', content: 'x' })).body.id;
  const secret = (await call(ctx, chief, 'POST', '/api/department/sections', { departmentId: 'surg', title: 'Pro učně', content: 'x', visibleRanks: [učeň.id] })).body.id;
  const page = (await call(ctx, chief, 'POST', '/api/department/sections', { departmentId: 'surg', parentId: secret, title: 'Stránka učně', content: 'y' })).body.id;
  ctx.db.prepare("INSERT INTO department_section_attachments (id, department_id, section_id, filename, content_type, size, r2_key, uploaded_at) VALUES ('att1', 'surg', ?, 'a.pdf', 'application/pdf', 1, 'k1', ?)").run(page, new Date().toISOString());

  const titles = async (who) => (await call(ctx, who, 'GET', '/api/department?id=surg')).body.sections.map((s) => s.title).sort();
  assert.deepEqual(await titles(apprentice), ['Pro všechny', 'Pro učně', 'Stránka učně'].sort());
  assert.deepEqual(await titles(junior), ['Pro všechny'], 'stránka v cizí sekci je skrytá taky');
  assert.deepEqual(await titles(norank), ['Pro všechny']);
  assert.equal((await titles(deputy)).length, 3, 'zástupce vidí všechno');
  assert.equal((await titles(admin)).length, 3, 'admin vidí všechno');
  const chiefView = (await call(ctx, chief, 'GET', '/api/department?id=surg')).body.sections.find((s) => s.id === secret);
  assert.deepEqual(chiefView.visibleRanks, [učeň.id]);
  assert.equal((await call(ctx, junior, 'GET', '/api/department/sections/attachments?id=att1')).status, 404, 'ani příloha');

  // vyhledávání neprozradí skryté stránky
  const found = (await call(ctx, junior, 'GET', '/api/search?q=učně')).body.pages;
  assert.equal(found.length, 0);
  assert.equal((await call(ctx, apprentice, 'GET', '/api/search?q=učně')).body.pages.length, 2);

  // formuláře: skrytý nejde ani vyplnit
  const formId = (await call(ctx, chief, 'POST', '/api/department/forms', { departmentId: 'surg', title: 'Deník učně', fields: [{ type: 'text', label: 'Co jsem dělal' }], visibleRanks: [učeň.id] })).body.id;
  assert.deepEqual((await call(ctx, junior, 'GET', '/api/department/forms?departmentId=surg')).body.forms, []);
  assert.equal((await call(ctx, apprentice, 'GET', '/api/department/forms?departmentId=surg')).body.forms.length, 1);
  const fieldKey = (await call(ctx, apprentice, 'GET', '/api/department/forms?departmentId=surg')).body.forms[0].fields[0].key;
  assert.equal((await call(ctx, junior, 'POST', '/api/department/form-entries', { departmentId: 'surg', formId, answers: { [fieldKey]: 'nic' } })).status, 404);
  assert.equal((await call(ctx, apprentice, 'POST', '/api/department/form-entries', { departmentId: 'surg', formId, answers: { [fieldKey]: 'šití' } })).status, 200);

  // kapitoly předpisů
  await call(ctx, chief, 'POST', '/api/rules', { departmentId: 'surg', title: 'Obecné', content: 'a' });
  await call(ctx, chief, 'POST', '/api/rules', { departmentId: 'surg', title: 'Jen pro učně', content: 'b', visibleRanks: [učeň.id] });
  const rules = async (who) => (await call(ctx, who, 'GET', '/api/rules?departmentId=surg')).body.sections.map((s) => s.title);
  assert.deepEqual(await rules(norank), ['Obecné']);
  assert.deepEqual(await rules(apprentice), ['Obecné', 'Jen pro učně']);
  assert.deepEqual(await rules(chief), ['Obecné', 'Jen pro učně']);

  // vypnutí hodností nic neomezuje
  await call(ctx, chief, 'POST', '/api/department/settings', { departmentId: 'surg', widgets: [], announcement: '', pinned: [], ranksEnabled: false });
  assert.equal((await titles(norank)).length, 3);
  assert.equal((await call(ctx, norank, 'GET', '/api/department?id=surg')).body.members.find((m) => m.discordId === APPRENTICE).rankId, null);
});

test('oznámení pro vybrané hodnosti: jen jejich držitelé, na Discordu jmenovitě', async () => {
  const { ctx, chief, apprentice, junior, norank } = await setup();
  const { učeň } = await enableRanks(ctx, chief);
  ctx.db.prepare("INSERT INTO bot_settings (event_key, enabled, target, mention_role) VALUES ('announcement_created', 1, '1500000000000000010', '')").run();
  ctx.db.prepare("UPDATE roster_departments SET discord_role_id = '1500000000000000002' WHERE id = 'surg'").run();
  assert.equal((await call(ctx, chief, 'POST', '/api/department/announcements', { departmentId: 'surg', message: 'Učni, zítra školení.', requireAck: true, visibleRanks: [učeň.id] })).status, 200);

  const post = ctx.sent.filter((m) => m.channel === '1500000000000000010').at(-1);
  assert.deepEqual(post.roles || [], [], 'ne role oddělení');
  assert.match(post.content, new RegExp(`<@${APPRENTICE}>`));
  assert.doesNotMatch(post.content, new RegExp(`<@${JUNIOR}>`));

  const list = async (who) => (await call(ctx, who, 'GET', '/api/department/announcements?departmentId=surg')).body.announcements.length;
  assert.equal(await list(apprentice), 1);
  assert.equal(await list(junior), 0);
  assert.equal(await list(norank), 0);
  const pending = async (who) => (await call(ctx, who, 'GET', '/api/pending')).body.announcements.length;
  assert.equal(await pending(apprentice), 1);
  assert.equal(await pending(junior), 0);
  const chiefList = (await call(ctx, chief, 'GET', '/api/department/announcements?departmentId=surg')).body.announcements[0];
  assert.deepEqual(chiefList.visibleRanks, [učeň.id]);
  assert.equal(chiefList.acks.total, 1, 'potvrzovat mají jen učni');
});

test('Postup: splněná fáze dá hodnost sama, ale nevrátí na dřívější', async () => {
  const { ctx, chief, apprentice } = await setup();
  await enableRanks(ctx, chief);
  const tasks = (await call(ctx, chief, 'POST', '/api/department/checklist/tasks', { departmentId: 'surg', tasks: [{ stage: '1. Nováček', title: 'A' }, { stage: '2. Samostatný', title: 'B' }] })).body.tasks;
  const ranks = (await call(ctx, chief, 'POST', '/api/department/ranks', { departmentId: 'surg', ranks: (await call(ctx, chief, 'GET', '/api/department?id=surg')).body.ranks.map((rank) => ({ ...rank, stage: rank.name === 'Učeň' ? '1. Nováček' : '2. Samostatný' })) })).body.ranks;
  const rankOf = () => ctx.db.prepare('SELECT rank_id FROM roster_member_departments WHERE discord_id = ?').get(NORANK).rank_id;
  const tick = (taskId, done = true) => call(ctx, chief, 'POST', '/api/department/checklist/progress', { departmentId: 'surg', discordId: NORANK, taskId, done });

  let result = await tick(tasks[0].id);
  assert.equal(result.body.rankGranted, 'Učeň');
  assert.equal(rankOf(), ranks[0].id);
  result = await tick(tasks[1].id);
  assert.equal(result.body.rankGranted, 'Junior');
  await tick(tasks[0].id, false);
  result = await tick(tasks[0].id);
  assert.equal(result.body.rankGranted, null, 'zpátky na Učně ne');
  assert.equal(rankOf(), ranks[1].id);

  // smazaná hodnost zmizí členům i ze seznamů „kdo uvidí“ (zbyde jen pro vedení)
  const secret = (await call(ctx, chief, 'POST', '/api/department/sections', { departmentId: 'surg', title: 'Junior only', content: 'x', visibleRanks: [ranks[1].id] })).body.id;
  await call(ctx, chief, 'POST', '/api/department/ranks', { departmentId: 'surg', ranks: [ranks[0]] });
  assert.equal(rankOf(), null);
  assert.equal(ctx.db.prepare('SELECT visible_ranks FROM department_sections WHERE id = ?').get(secret).visible_ranks, '[]');
  const titles = (await call(ctx, apprentice, 'GET', '/api/department?id=surg')).body.sections.map((s) => s.title);
  assert.ok(!titles.includes('Junior only'));
});

test('sekce oddělení: 100 000 znaků se uloží celé, delší text se odmítne (ne ořízne)', async () => {
  const { ctx, chief } = await setup();
  const long = 'a'.repeat(30000);
  const saved = await call(ctx, chief, 'POST', '/api/department/sections', { departmentId: 'surg', title: 'Dlouhá', content: long });
  assert.equal(saved.status, 200);
  assert.equal(ctx.db.prepare('SELECT length(content) AS n FROM department_sections WHERE id = ?').get(saved.body.id).n, 30000);
  const tooLong = await call(ctx, chief, 'POST', '/api/department/sections', { departmentId: 'surg', id: saved.body.id, title: 'Dlouhá', content: 'b'.repeat(100001) });
  assert.equal(tooLong.status, 400);
  assert.match(tooLong.body.error, /moc dlouhý/);
  assert.equal(ctx.db.prepare('SELECT length(content) AS n FROM department_sections WHERE id = ?').get(saved.body.id).n, 30000, 'původní text zůstal');
});

test('Postup: úkol jen pro hodnost nebo jednotlivce — ostatní ho nemají a nepočítá se jim', async () => {
  const { ctx, chief, apprentice, junior } = await setup();
  const { učeň } = await enableRanks(ctx, chief);
  const tasks = (await call(ctx, chief, 'POST', '/api/department/checklist/tasks', { departmentId: 'surg', tasks: [
    { stage: 'F1', title: 'Pro všechny' },
    { stage: 'F1', title: 'Jen učeň', assignedTo: { ranks: [učeň.id], people: [] } },
    { stage: 'F1', title: 'Jen Junior Two', assignedTo: { ranks: [], people: [JUNIOR, 'cizi-id'] } },
  ] })).body.tasks;
  assert.deepEqual(tasks[2].assignedTo, { ranks: [], people: [JUNIOR] }, 'cizí lidé se zahodí');

  const mine = async (who) => (await call(ctx, who, 'GET', '/api/department/checklist?departmentId=surg')).body.tasks.map((task) => task.title);
  assert.deepEqual(await mine(apprentice), ['Pro všechny', 'Jen učeň']);
  assert.deepEqual(await mine(junior), ['Pro všechny', 'Jen Junior Two']);
  const chiefView = (await call(ctx, chief, 'GET', '/api/department/checklist?departmentId=surg')).body;
  assert.equal(chiefView.tasks.length, 3);
  assert.deepEqual(chiefView.members.find((m) => m.discordId === NORANK).taskIds, [tasks[0].id]);

  // úkol, který se člena netýká, nejde odškrtnout
  assert.equal((await call(ctx, chief, 'POST', '/api/department/checklist/progress', { departmentId: 'surg', discordId: NORANK, taskId: tasks[1].id })).status, 400);
  // splnit vše = jen úkoly, které člověk má
  const done = await call(ctx, chief, 'POST', '/api/department/checklist/progress', { departmentId: 'surg', discordId: NORANK, taskId: tasks[0].id });
  assert.equal(done.body.allDone, true);
  await call(ctx, chief, 'POST', '/api/department/checklist/progress', { departmentId: 'surg', discordId: APPRENTICE, taskId: tasks[0].id });
  assert.equal((await call(ctx, chief, 'POST', '/api/department/checklist/progress', { departmentId: 'surg', discordId: APPRENTICE, taskId: tasks[1].id })).body.allDone, true);

  // smazání úkolu
  await call(ctx, chief, 'POST', '/api/department/checklist/tasks', { departmentId: 'surg', tasks: [] });
  assert.equal(ctx.db.prepare("SELECT COUNT(*) AS n FROM department_tasks WHERE department_id = 'surg'").get().n, 0);
  assert.equal(ctx.db.prepare("SELECT COUNT(*) AS n FROM department_task_progress WHERE department_id = 'surg'").get().n, 0);
});

// Department announcements and department rules, both run by the Chief.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call, notificationsOf } from './support/real-worker.mjs';

const CHIEF = '710000000000000001';
const MEMBER = '710000000000000002';
const OTHER = '710000000000000003';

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

test('oznámení oddělení: vidí ho jen členové, povinné musí potvrdit, chief vidí kdo chybí', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  const member = await login(ctx, MEMBER, READER);
  const other = await login(ctx, OTHER, READER);

  assert.equal((await call(ctx, member, 'POST', '/api/department/announcements', { departmentId: 'surg', message: 'Ahoj všichni' })).status, 403);
  const made = await call(ctx, chief, 'POST', '/api/department/announcements', { departmentId: 'surg', message: 'Nový protokol sálu platí od pondělí.', requireAck: true });
  assert.equal(made.status, 200, JSON.stringify(made.body));

  const pendingMember = (await call(ctx, member, 'GET', '/api/pending')).body;
  assert.deepEqual(pendingMember.announcements.map((a) => a.message), ['Nový protokol sálu platí od pondělí.']);
  assert.equal((await call(ctx, other, 'GET', '/api/pending')).body.announcements.length, 0, 'jiné oddělení ho nevidí');
  assert.equal((await call(ctx, chief, 'GET', '/api/pending')).body.announcements.length, 0, 'autor ho nepotvrzuje');
  const bell = (await call(ctx, other, 'GET', '/api/notifications')).body.entries.filter((entry) => entry.kind === 'announcement');
  assert.equal(bell.length, 0, 'ani ve zvonečku');

  let list = (await call(ctx, chief, 'GET', '/api/department/announcements?departmentId=surg')).body;
  assert.equal(list.announcements[0].acks.confirmed, 0);
  assert.deepEqual(list.announcements[0].acks.pending.map((p) => p.id), [MEMBER]);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/announcements/remind', { departmentId: 'surg', id: made.body.id })).body.reminded, 1);

  assert.equal((await call(ctx, member, 'POST', '/api/announcements/ack', { id: made.body.id })).status, 200);
  list = (await call(ctx, chief, 'GET', '/api/department/announcements?departmentId=surg')).body;
  assert.equal(list.announcements[0].acks.confirmed, 1);
  const mine = (await call(ctx, member, 'GET', '/api/department/announcements?departmentId=surg')).body;
  assert.equal(mine.announcements[0].acked, true);
  assert.equal((await call(ctx, other, 'GET', '/api/department/announcements?departmentId=surg')).status, 403);

  assert.equal((await call(ctx, chief, 'POST', '/api/department/announcements/close', { departmentId: 'surg', id: made.body.id })).status, 200);
  assert.equal((await call(ctx, member, 'GET', '/api/department/announcements?departmentId=surg')).body.announcements.length, 0, 'uzavřené členům zmizí');
  assert.equal((await call(ctx, chief, 'DELETE', '/api/department/announcements', { departmentId: 'psy', id: made.body.id })).status, 403);
  assert.equal((await call(ctx, chief, 'DELETE', '/api/department/announcements', { departmentId: 'surg', id: made.body.id })).status, 200);
});

test('předpisy oddělení: oddělené od interních předpisů, nová verze = lišta k potvrzení (bez zamčení webu)', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  const member = await login(ctx, MEMBER, READER);
  const other = await login(ctx, OTHER, READER);
  const admin = await login(ctx, '100', ADMIN);

  assert.equal((await call(ctx, member, 'POST', '/api/rules', { departmentId: 'surg', title: 'X', content: 'Y' })).status, 403);
  assert.equal((await call(ctx, chief, 'POST', '/api/rules', { title: 'X', content: 'Y' })).status, 403, 'celowebové předpisy chief nemění');
  assert.equal((await call(ctx, chief, 'POST', '/api/rules', { departmentId: 'surg', title: 'Sterilita', content: 'Na sál jen v čistém.' })).status, 200);
  await call(ctx, admin, 'POST', '/api/rules', { title: 'Obecná pravidla', content: 'Celé EMS.' });

  const surgRules = (await call(ctx, member, 'GET', '/api/rules?departmentId=surg')).body;
  assert.deepEqual(surgRules.sections.map((s) => s.title), ['Sterilita']);
  assert.equal(surgRules.canEdit, false);
  assert.deepEqual((await call(ctx, member, 'GET', '/api/rules')).body.sections.map((s) => s.title), ['Obecná pravidla']);
  assert.equal((await call(ctx, other, 'GET', '/api/rules?departmentId=surg')).status, 403);
  assert.equal((await call(ctx, chief, 'GET', '/api/rules?departmentId=surg')).body.unpublishedChanges, true);

  const published = await call(ctx, chief, 'POST', '/api/rules/publish', { departmentId: 'surg', summary: 'První verze předpisů sálu.' });
  assert.equal(published.status, 200);
  const session = (await call(ctx, member, 'GET', '/api/session')).body;
  assert.equal(session.rulesPending, null, 'předpisy oddělení web nezamykají');
  const pending = (await call(ctx, member, 'GET', '/api/pending')).body.departmentRules;
  assert.deepEqual(pending.map((p) => [p.departmentName, p.summary]), [['Chirurgie', 'První verze předpisů sálu.']]);
  assert.equal((await call(ctx, other, 'GET', '/api/pending')).body.departmentRules.length, 0);

  let status = (await call(ctx, chief, 'GET', '/api/rules?departmentId=surg')).body;
  assert.equal(status.acks.total, 2, 'počítají se jen členové oddělení');
  assert.equal(status.acks.confirmed, 1, 'chief potvrdil zveřejněním');
  assert.equal((await call(ctx, member, 'POST', '/api/rules/ack', { departmentId: 'surg', revisionId: published.body.id })).status, 200);
  assert.equal((await call(ctx, member, 'GET', '/api/pending')).body.departmentRules.length, 0);
  status = (await call(ctx, chief, 'GET', '/api/rules?departmentId=surg')).body;
  assert.equal(status.acks.confirmed, 2);
  assert.equal((await call(ctx, other, 'POST', '/api/rules/ack', { departmentId: 'surg', revisionId: published.body.id })).status, 403);
});

test('oznámení i předpisy oddělení jdou do kanálu oznámení a označí roli oddělení (bez role členy)', async () => {
  const ctx = makeEnv();
  seed(ctx);
  ctx.db.prepare("INSERT INTO bot_settings (event_key, enabled, target, mention_role) VALUES ('announcement_created', 1, '1500000000000000010', '1500000000000000070')").run();
  ctx.db.prepare("UPDATE roster_departments SET discord_role_id = '1500000000000000002' WHERE id = 'surg'").run();
  const chief = await login(ctx, CHIEF, READER);
  await call(ctx, chief, 'POST', '/api/department/announcements', { departmentId: 'surg', message: 'Porada v neděli.' });
  const post = ctx.sent.filter((m) => m.channel === '1500000000000000010').at(-1);
  assert.match(post.content, /^<@&1500000000000000002>\n📣 \*\*Oznámení oddělení Chirurgie\*\*/);
  assert.deepEqual(post.roles, ['1500000000000000002'], 'jen role oddělení, ne celé EMS');
  assert.ok(!ctx.sent.some((m) => m.channel === `dm-${MEMBER}`), 'žádné soukromé zprávy');

  await call(ctx, chief, 'POST', '/api/rules', { departmentId: 'surg', title: 'Sterilita', content: 'Text' });
  await call(ctx, chief, 'POST', '/api/rules/publish', { departmentId: 'surg', summary: 'První verze.' });
  assert.match(ctx.sent.filter((m) => m.channel === '1500000000000000010').at(-1).content, /Nové předpisy oddělení Chirurgie/);

  // oddělení bez role na Discordu: bot označí členy
  ctx.db.prepare("UPDATE roster_departments SET discord_role_id = NULL WHERE id = 'surg'").run();
  await call(ctx, chief, 'POST', '/api/department/announcements', { departmentId: 'surg', message: 'Druhé.' });
  const second = ctx.sent.filter((m) => m.channel === '1500000000000000010').at(-1);
  assert.deepEqual(second.mentions, [MEMBER]);
  assert.deepEqual(second.roles, []);
});

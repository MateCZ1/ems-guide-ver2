// Zpráva vedení — against real SQLite (see tests/support/real-worker.mjs).
// Roster: 100 admin (Emily), 101 super admin (Ben), 2 Diego, 3 Carla, 4 Olga.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call, notificationsOf } from './support/real-worker.mjs';

const CHANNEL = '1200000000000000901';

test('zprávu vidí jen autor a vedení; ostatní ani nepoznají, že existuje', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const olga = await login(ctx, '4', READER);
  const created = await call(ctx, diego, 'POST', '/api/leadership', { subject: 'Problém se směnou', body: 'Kolega mi opakovaně nepředává vůz.' });
  assert.equal(created.status, 200);
  const id = created.body.id;

  assert.deepEqual((await call(ctx, diego, 'GET', '/api/leadership')).body.mine.map((t) => t.subject), ['Problém se směnou']);
  const olgaList = (await call(ctx, olga, 'GET', '/api/leadership')).body;
  assert.deepEqual(olgaList.mine, []);
  assert.equal(olgaList.all, null, 'člen nevidí seznam všech');
  assert.equal((await call(ctx, olga, 'GET', `/api/leadership/thread?id=${id}`)).status, 404);
  assert.equal((await call(ctx, olga, 'POST', '/api/leadership/reply', { id, body: 'Já taky!' })).status, 404, 'cizí zprávě neodpoví');
  assert.equal((await call(ctx, olga, 'POST', '/api/leadership/status', { id })).status, 404, 'cizí zprávu nezavře a ani se nedozví, že existuje');
  assert.equal((await call(ctx, diego, 'POST', '/api/leadership/status', { id })).status, 403, 'autor si zprávu sám neuzavře');

  const admin = await login(ctx, '100', ADMIN);
  const adminList = (await call(ctx, admin, 'GET', '/api/leadership')).body;
  assert.equal(adminList.isLeadership, true);
  assert.equal(adminList.waiting, 1);
  assert.deepEqual(adminList.all.map((t) => t.author.name), ['Diego Ramirez']);
});

test('vedení odpoví, autor dostane upozornění; autor může doplnit; uzavřená konverzace nejde dál psát', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { settings: [{ key: 'leadership_message', enabled: true, target: CHANNEL }] });
  const diego = await login(ctx, '2', READER);
  ctx.sent.length = 0;
  const { body: { id } } = await call(ctx, diego, 'POST', '/api/leadership', { subject: 'Dovolená', body: 'Soukromý text, který nemá jít na Discord.' });
  const post = ctx.sent.find((m) => m.channel === CHANNEL);
  assert.match(post.content, /Nová zpráva vedení od \*\*Diego Ramirez \(EMT-1\)\*\*: „Dovolená“/);
  assert.ok(!post.content.includes('Soukromý text'), 'text zprávy na Discord nejde');

  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'POST', '/api/leadership/reply', { id, body: 'Schváleno.' })).status, 200);
  assert.ok(notificationsOf(ctx, '2').some((n) => n.kind === 'leadership_reply'));
  assert.ok(ctx.sent.some((m) => m.channel === 'dm-2' && m.content.includes('Vedení ti odpovědělo')));
  let thread = (await call(ctx, diego, 'GET', `/api/leadership/thread?id=${id}`)).body;
  assert.deepEqual(thread.messages.map((m) => [m.fromLeadership, m.body]), [[false, 'Soukromý text, který nemá jít na Discord.'], [true, 'Schváleno.']]);
  assert.equal(thread.thread.status, 'answered');
  assert.equal((await call(ctx, diego, 'GET', '/api/leadership')).body.unread, 0, 'otevřením je přečteno');

  assert.equal((await call(ctx, diego, 'POST', '/api/leadership/reply', { id, body: 'Díky!' })).status, 200);
  assert.equal((await call(ctx, admin, 'GET', '/api/leadership')).body.waiting, 1, 'doplnění zase čeká na vedení');

  assert.equal((await call(ctx, diego, 'POST', '/api/leadership/status', { id })).status, 403, 'uzavřít může jen vedení');
  assert.equal((await call(ctx, admin, 'POST', '/api/leadership/status', { id })).body.status, 'closed');
  assert.equal((await call(ctx, diego, 'POST', '/api/leadership/reply', { id, body: 'Ještě…' })).status, 400);
  thread = (await call(ctx, diego, 'GET', `/api/leadership/thread?id=${id}`)).body;
  assert.equal(thread.canReply, false);
});

test('prázdnou zprávu nepošleš a otevřených zpráv je nejvýš 5', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  assert.equal((await call(ctx, diego, 'POST', '/api/leadership', { subject: '', body: 'x' })).status, 400);
  for (let i = 0; i < 5; i += 1) assert.equal((await call(ctx, diego, 'POST', '/api/leadership', { subject: `S${i}`, body: 'x' })).status, 200);
  assert.equal((await call(ctx, diego, 'POST', '/api/leadership', { subject: 'S5', body: 'x' })).status, 400);
});

test('anonymní zpráva: vedení nevidí autora nikde, autor ji najde, vedení odpoví', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const olga = await login(ctx, '4', READER);
  const created = await call(ctx, diego, 'POST', '/api/leadership', { subject: 'Šikana na směně', body: 'Nechci psát jménem.', anonymous: true });
  assert.equal(created.status, 200);
  const id = created.body.id;

  // nothing in the database points at Diego
  const row = ctx.db.prepare('SELECT author_id, author_name, author_key FROM leadership_threads WHERE id = ?').get(id);
  assert.equal(row.author_id, 'anonymous');
  assert.equal(row.author_name, 'Anonym');
  assert.ok(row.author_key && !row.author_key.includes('2'));
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM leadership_messages WHERE thread_id = ? AND sender_id = ?').get(id, '2').n, 0);

  const mine = (await call(ctx, diego, 'GET', '/api/leadership')).body.mine;
  assert.deepEqual(mine.map((t) => [t.subject, t.anonymous]), [['Šikana na směně', true]]);
  assert.equal((await call(ctx, olga, 'GET', `/api/leadership/thread?id=${id}`)).status, 404, 'cizí ji nevidí');

  const admin = await login(ctx, '100', ADMIN);
  const seen = (await call(ctx, admin, 'GET', `/api/leadership/thread?id=${id}`)).body;
  assert.equal(seen.thread.author.name, 'Anonym');
  assert.equal(seen.thread.author.id, null);
  assert.deepEqual(seen.messages.map((m) => m.sender), ['Anonym']);
  assert.ok(!JSON.stringify(seen).includes('Diego'));
  assert.ok(notificationsOf(ctx, '100').some((n) => n.message.includes('anonymního')));

  assert.equal((await call(ctx, admin, 'POST', '/api/leadership/reply', { id, body: 'Děkujeme, prověříme to.' })).status, 200);
  assert.equal(notificationsOf(ctx, '2').length, 0, 'anonymnímu autorovi se nedá nic poslat');
  assert.equal((await call(ctx, diego, 'GET', '/api/leadership')).body.unread, 1, 'odpověď uvidí na webu');
  assert.equal((await call(ctx, diego, 'POST', '/api/leadership/reply', { id, body: 'Stalo se to znovu.' })).status, 200);
  const after = (await call(ctx, admin, 'GET', `/api/leadership/thread?id=${id}`)).body;
  assert.deepEqual(after.messages.map((m) => m.sender), ['Anonym', after.messages[1].sender, 'Anonym']);
  assert.ok(!JSON.stringify(after).includes('Diego'));
});

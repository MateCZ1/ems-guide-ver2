// Omluvenky, disciplinární záznamy, kalendář akcí, Discord oznámení a časový
// limit hlasování o povýšení — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call, cron, pragueToday, shift, notificationsOf } from './support/real-worker.mjs';

// ---------- omluvenky ----------

test('omluvenka platí hned; dostanou ji správci a Chief oddělení, v Zaměstnancích je „nepřítomen do“', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const today = pragueToday();
  const created = await call(ctx, diego, 'POST', '/api/leave', { startsOn: today, endsOn: shift(today, 3), reason: 'Dovolená' });
  assert.equal(created.status, 200);

  const mine = (await call(ctx, diego, 'GET', '/api/leave')).body;
  assert.equal(mine.activeLeave.endsOn, shift(today, 3));
  assert.equal(mine.overview, null, 'běžný člen nevidí přehled ostatních');

  for (const id of ['100', '101', '3']) assert.ok(notificationsOf(ctx, id).some((n) => n.kind === 'leave_created'), `upozornění pro ${id}`);
  assert.equal(notificationsOf(ctx, '4').length, 0, 'člověk mimo vedení a oddělení nic nedostane');
  const dms = ctx.sent.filter((m) => m.content.includes('Nová omluvenka')).map((m) => m.channel).sort();
  assert.deepEqual(dms, ['dm-100', 'dm-101', 'dm-3']);

  const roster = (await call(ctx, await login(ctx, '4', READER), 'GET', '/api/roster')).body;
  const row = roster.members.find((m) => m.discordId === '2');
  assert.equal(row.absentUntil, shift(today, 3));
  assert.equal(row.discipline, undefined, 'běžný člen počty záznamů nevidí');
});

test('omluvenka: neplatný rozsah, překryv a příliš dlouhá délka neprojdou', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const today = pragueToday();
  assert.equal((await call(ctx, diego, 'POST', '/api/leave', { startsOn: shift(today, 3), endsOn: today })).status, 400);
  assert.equal((await call(ctx, diego, 'POST', '/api/leave', { startsOn: shift(today, -10), endsOn: shift(today, -8) })).status, 400);
  assert.equal((await call(ctx, diego, 'POST', '/api/leave', { startsOn: today, endsOn: shift(today, 90) })).status, 400);
  assert.equal((await call(ctx, diego, 'POST', '/api/leave', { startsOn: today, endsOn: shift(today, 5) })).status, 200);
  const overlap = await call(ctx, diego, 'POST', '/api/leave', { startsOn: shift(today, 5), endsOn: shift(today, 7) });
  assert.equal(overlap.status, 400);
  assert.match(overlap.body.error, /už máš omluvenku/);
});

test('„Jsem zpět“ ukončí běžící omluvenku včera, budoucí zruší; cizí ukončit nejde', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const today = pragueToday();
  await call(ctx, diego, 'POST', '/api/leave', { startsOn: shift(today, -2), endsOn: shift(today, 2) });
  await call(ctx, diego, 'POST', '/api/leave', { startsOn: shift(today, 10), endsOn: shift(today, 12) });
  const { myLeaves } = (await call(ctx, diego, 'GET', '/api/leave')).body;
  const running = myLeaves.find((l) => l.state === 'active');
  const future = myLeaves.find((l) => l.state === 'upcoming');

  assert.equal((await call(ctx, await login(ctx, '4', READER), 'POST', '/api/leave/end', { id: running.id })).status, 403);
  assert.equal((await call(ctx, diego, 'POST', '/api/leave/end', { id: running.id })).status, 200);
  assert.equal((await call(ctx, diego, 'POST', '/api/leave/end', { id: future.id })).status, 200);
  const after = (await call(ctx, diego, 'GET', '/api/leave')).body.myLeaves;
  assert.equal(after.find((l) => l.id === running.id).endsOn, shift(today, -1));
  assert.equal(after.find((l) => l.id === running.id).state, 'ended');
  assert.equal(after.find((l) => l.id === future.id).state, 'cancelled');
});

test('správce omluvenku jen přijme (neschvaluje) — člověk dostane potvrzení, podruhé to nejde', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const today = pragueToday();
  const { body: { id } } = await call(ctx, diego, 'POST', '/api/leave', { startsOn: today, endsOn: today });
  assert.equal((await call(ctx, await login(ctx, '4', READER), 'POST', '/api/leave/acknowledge', { id })).status, 403);

  const admin = await login(ctx, '100', ADMIN);
  const overview = (await call(ctx, admin, 'GET', '/api/leave')).body.overview;
  assert.equal(overview.unacknowledged, 1);
  assert.equal(overview.current[0].callsign, 'EMT-1');
  assert.equal((await call(ctx, admin, 'POST', '/api/leave/acknowledge', { id })).status, 200);
  assert.equal((await call(ctx, admin, 'POST', '/api/leave/acknowledge', { id })).status, 409);
  assert.ok(notificationsOf(ctx, '2').some((n) => n.kind === 'leave_acknowledged'));
  assert.ok(ctx.sent.some((m) => m.channel === 'dm-2' && m.content.includes('přijata')));
  assert.equal((await call(ctx, admin, 'GET', '/api/leave')).body.overview.unacknowledged, 0);
});

test('ráno v 8:00 přijde připomínka konce omluvenky (jen jednou) a přehled nepřítomných do kanálu', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const superAdmin = await login(ctx, '101', SUPER);
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { settings: [{ key: 'absence_digest', enabled: true, target: '1200000000000000901' }] });
  const today = pragueToday();
  await call(ctx, diego, 'POST', '/api/leave', { startsOn: today, endsOn: shift(today, 1) });
  ctx.sent.length = 0;

  // Find the UTC hour that is 8:00 in Prague (depends on summer/winter time).
  let when = null;
  for (let h = 0; h < 24; h += 1) {
    const candidate = new Date(`${today}T${String(h).padStart(2, '0')}:00:00Z`);
    if (Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', hourCycle: 'h23' }).format(candidate)) === 8) when = candidate;
  }
  assert.ok(when);
  await cron(ctx, when);
  await cron(ctx, when);
  assert.equal(notificationsOf(ctx, '2').filter((n) => n.kind === 'leave_ending').length, 1);
  assert.equal(ctx.sent.filter((m) => m.channel === 'dm-2').length, 1);
  const digest = ctx.sent.filter((m) => m.channel === '1200000000000000901');
  assert.equal(digest.length, 2, 'přehled chodí každé ráno v 8:00 (tady dvakrát spuštěný cron)');
  assert.match(digest[0].content, /Dnes nepřítomní \(1\)[\s\S]*EMT-1 Diego Ramirez/);

  ctx.sent.length = 0;
  await cron(ctx, new Date(when.getTime() + 3600e3));
  assert.equal(ctx.sent.length, 0, 'v jinou hodinu nic');
});

// ---------- disciplinární záznamy ----------

test('disciplinární záznamy vidí a spravují jen správci; platnost jen ručně odebere správce', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const diego = await login(ctx, '2', READER);
  assert.equal((await call(ctx, diego, 'POST', '/api/admin/discipline', { discordId: '4', kind: 'warning', reason: 'x' })).status, 403);
  assert.equal((await call(ctx, diego, 'GET', '/api/admin/discipline?discordId=2')).status, 403, 'ani své vlastní záznamy člověk nevidí');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/discipline', { discordId: '2', kind: 'bogus', reason: 'x' })).status, 400);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/discipline', { discordId: '100', kind: 'note', reason: 'x' })).status, 400, 'ne sám sobě');

  const warn = await call(ctx, admin, 'POST', '/api/admin/discipline', { discordId: '2', kind: 'warning', reason: 'Nedostavil se na službu.' });
  await call(ctx, admin, 'POST', '/api/admin/discipline', { discordId: '2', kind: 'note', reason: 'Pozdní příchod.' });
  assert.equal(warn.status, 200);
  assert.equal(notificationsOf(ctx, '2').length, 0, 'člověk o záznamu nedostane upozornění');

  let roster = (await call(ctx, admin, 'GET', '/api/roster')).body;
  assert.deepEqual(roster.members.find((m) => m.discordId === '2').discipline, { note: 1, reprimand: 0, warning: 1, commendation: 0, suspension: 0 });

  assert.equal((await call(ctx, admin, 'POST', '/api/admin/discipline/revoke', { id: warn.body.id })).status, 200);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/discipline/revoke', { id: warn.body.id })).status, 400);
  roster = (await call(ctx, admin, 'GET', '/api/roster')).body;
  assert.deepEqual(roster.members.find((m) => m.discordId === '2').discipline, { note: 1, reprimand: 0, warning: 0, commendation: 0, suspension: 0 });
  const records = (await call(ctx, admin, 'GET', '/api/admin/discipline?discordId=2')).body.records;
  assert.equal(records.length, 2, 'odebraný záznam zůstane v historii');
  assert.ok(records.find((r) => r.id === warn.body.id).revokedAt);
});

// ---------- kalendář ----------

const inHours = (h) => new Date(Date.now() + h * 3600e3).toISOString();

test('akci pro celou nemocnici vytvoří jen správce, Chief jen pro své oddělení', async () => {
  const ctx = makeEnv();
  const chief = await login(ctx, '3', READER);
  const member = await login(ctx, '2', READER);
  assert.equal((await call(ctx, member, 'POST', '/api/calendar', { title: 'Školení', startsAt: inHours(24) })).status, 403);
  assert.equal((await call(ctx, chief, 'POST', '/api/calendar', { title: 'Školení', startsAt: inHours(24) })).status, 403);
  assert.equal((await call(ctx, chief, 'POST', '/api/calendar', { title: 'Školení', startsAt: inHours(24), departmentId: 'chirurgtest' })).status, 403);
  const ok = await call(ctx, chief, 'POST', '/api/calendar', { title: 'EKG workshop', startsAt: inHours(24), departmentId: 'kardiotest', capacity: 1 });
  assert.equal(ok.status, 200);
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'POST', '/api/calendar', { title: 'Porada', startsAt: inHours(48), endsAt: inHours(47) })).status, 400, 'konec před začátkem');
  assert.equal((await call(ctx, admin, 'POST', '/api/calendar', { title: 'Porada', startsAt: inHours(48) })).status, 200);

  const view = (await call(ctx, member, 'GET', '/api/calendar')).body;
  assert.deepEqual(view.upcoming.map((e) => e.title), ['EKG workshop', 'Porada']);
  assert.equal(view.canCreate, false);
  assert.equal((await call(ctx, chief, 'GET', '/api/calendar')).body.upcoming.find((e) => e.title === 'EKG workshop').canEdit, true);
});

test('přihlášení na akci: oddělení, kapacita a odhlášení', async () => {
  const ctx = makeEnv();
  const chief = await login(ctx, '3', READER);
  const { body: { id } } = await call(ctx, chief, 'POST', '/api/calendar', { title: 'EKG workshop', startsAt: inHours(24), departmentId: 'kardiotest', capacity: 1 });
  const outsider = await login(ctx, '4', READER);
  const diego = await login(ctx, '2', READER);
  assert.equal((await call(ctx, outsider, 'POST', '/api/calendar/signup', { id })).status, 403, 'mimo oddělení ne');
  assert.equal((await call(ctx, diego, 'POST', '/api/calendar/signup', { id })).status, 200);
  assert.equal((await call(ctx, chief, 'POST', '/api/calendar/signup', { id })).status, 400, 'plno');
  const event = (await call(ctx, diego, 'GET', '/api/calendar')).body.upcoming[0];
  assert.equal(event.signedUp, true);
  assert.deepEqual(event.signups.map((s) => s.name), ['Diego Ramirez']);
  assert.equal((await call(ctx, diego, 'POST', '/api/calendar/signup', { id, join: false })).status, 200);
  assert.equal((await call(ctx, chief, 'POST', '/api/calendar/signup', { id })).status, 200, 'po odhlášení je zase místo');
});

test('přihlášeným přijde připomínka zhruba hodinu před akcí — jen jednou; nová akce jde do kanálu', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { settings: [{ key: 'event_created', enabled: true, target: '1200000000000000901' }] });
  const start = new Date(Date.now() + 5 * 3600e3);
  const { body: { id } } = await call(ctx, superAdmin, 'POST', '/api/calendar', { title: 'Porada vedení', startsAt: start.toISOString(), location: 'Zasedačka' });
  assert.match(ctx.sent.find((m) => m.channel === '1200000000000000901').content, /Nová akce: \*\*Porada vedení\*\*/);
  await call(ctx, await login(ctx, '2', READER), 'POST', '/api/calendar/signup', { id });

  await cron(ctx, new Date(start.getTime() - 3 * 3600e3));
  assert.equal(notificationsOf(ctx, '2').filter((n) => n.kind === 'event_reminder').length, 0, 'moc brzo');
  await cron(ctx, new Date(start.getTime() - 50 * 60e3));
  await cron(ctx, new Date(start.getTime() - 10 * 60e3));
  assert.equal(notificationsOf(ctx, '2').filter((n) => n.kind === 'event_reminder').length, 1);
  assert.equal(ctx.sent.filter((m) => m.channel === 'dm-2' && /Připomínka/.test(m.content || '')).length, 1);
  // an event for the whole EMS reminds everyone, signed up or not
  assert.equal(notificationsOf(ctx, '3').filter((n) => n.kind === 'event_reminder').length, 1, 'i nepřihlášený');
  assert.equal(ctx.sent.filter((m) => m.channel === 'dm-3' && /Připomínka/.test(m.content || '')).length, 1);
});

test('akce oddělení připomíná jen přihlášeným', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const departmentId = ctx.db.prepare('SELECT id FROM roster_departments LIMIT 1').get()?.id;
  assert.ok(departmentId, 'v testovacích datech je oddělení');
  ctx.db.prepare('INSERT OR IGNORE INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES (?, ?, 0, ?)').run('2', departmentId, new Date().toISOString());
  const start = new Date(Date.now() + 5 * 3600e3);
  const { body: { id } } = await call(ctx, admin, 'POST', '/api/calendar', { title: 'Výcvik oddělení', startsAt: start.toISOString(), departmentId });
  assert.equal((await call(ctx, await login(ctx, '2', READER), 'POST', '/api/calendar/signup', { id })).status, 200);
  await cron(ctx, new Date(start.getTime() - 50 * 60e3));
  assert.equal(notificationsOf(ctx, '2').filter((n) => n.kind === 'event_reminder').length, 1);
  assert.equal(notificationsOf(ctx, '3').filter((n) => n.kind === 'event_reminder').length, 0);
});

// ---------- nastavení Discord oznámení ----------

test('nastavení oznámení: jen super admin, výběr kanálu, kanálové události nejdou do DM', async () => {
  const ctx = makeEnv();
  assert.equal((await call(ctx, await login(ctx, '100', ADMIN), 'GET', '/api/admin/bot-settings')).status, 403);
  const superAdmin = await login(ctx, '101', SUPER);
  const view = (await call(ctx, superAdmin, 'GET', '/api/admin/bot-settings')).body;
  assert.deepEqual(view.channels, [{ id: '1200000000000000901', name: 'oznameni', category: 'Vedení' }], 'jen textové kanály');
  const vote = view.events.find((e) => e.key === 'promotion_vote');
  assert.deepEqual([vote.enabled, vote.target], [true, 'dm'], 'osobní události jdou ve výchozím stavu do DM');
  const congrats = view.events.find((e) => e.key === 'promotion_congrats');
  assert.deepEqual([congrats.enabled, congrats.target], [false, ''], 'kanálové čekají, až se vybere kanál');

  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { settings: [{ key: 'promotion_congrats', enabled: true, target: 'dm' }] })).status, 400);
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { settings: [{ key: 'leave_created', enabled: true, target: '1200000000000000901' }, { key: 'leave_acknowledged', enabled: false, target: 'dm' }] })).status, 200);

  const test1 = await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings/test', { key: 'leave_created', target: '1200000000000000901' });
  assert.equal(test1.status, 200);
  assert.ok(ctx.sent.some((m) => m.channel === '1200000000000000901' && m.content.includes('Zkušební zpráva')));

  // leave_created now posts once into the channel, mentioning the recipients; leave_acknowledged is off
  ctx.sent.length = 0;
  const diego = await login(ctx, '2', READER);
  const today = pragueToday();
  const { body: { id } } = await call(ctx, diego, 'POST', '/api/leave', { startsOn: today, endsOn: today });
  const posts = ctx.sent.filter((m) => m.content.includes('Nová omluvenka'));
  assert.equal(posts.length, 1);
  assert.equal(posts[0].channel, '1200000000000000901');
  assert.deepEqual(posts[0].mentions.sort(), ['100', '101', '3']);
  assert.match(posts[0].content, /^<@\d+> <@\d+> <@\d+>\n/);
  await call(ctx, superAdmin, 'POST', '/api/leave/acknowledge', { id });
  assert.equal(ctx.sent.filter((m) => m.channel === 'dm-2').length, 0, 'vypnutá událost se na Discord nepošle');
  assert.ok(notificationsOf(ctx, '2').some((n) => n.kind === 'leave_acknowledged'), 'zvonek na webu chodí vždy');
});

// ---------- časový limit hlasování o povýšení ----------

async function fileRequest(ctx) {
  const diego = await login(ctx, '2', READER);
  const response = await call(ctx, diego, 'POST', '/api/promotions', { desiredPosition: 'PM', message: 'Prosím.' });
  assert.equal(response.status, 200);
  const row = ctx.db.prepare('SELECT created_at, deadline_at FROM promotion_requests WHERE id = ?').get(response.body.id);
  return { id: response.body.id, diego, created: new Date(row.created_at), deadline: new Date(row.deadline_at) };
}

test('hlasování má limit 4 dny; hlasující dostanou DM s termínem', async () => {
  const ctx = makeEnv();
  const { created, deadline } = await fileRequest(ctx);
  assert.equal(deadline - created, 4 * 86400e3);
  const dms = ctx.sent.filter((m) => m.content.includes('Nové hlasování')).map((m) => m.channel).sort();
  assert.deepEqual(dms, ['dm-100', 'dm-101']);
});

test('připomínky nehlasujícím: po 2 dnech a 12 h před koncem, každá jen jednou', async () => {
  const ctx = makeEnv();
  const { id, created, deadline } = await fileRequest(ctx);
  await call(ctx, await login(ctx, '100', ADMIN), 'POST', '/api/promotions/vote', { id, vote: 'for' });
  ctx.sent.length = 0;

  await cron(ctx, new Date(created.getTime() + 47 * 3600e3));
  assert.equal(ctx.sent.filter((m) => /hlasoval/.test(m.content)).length, 0);
  await cron(ctx, new Date(created.getTime() + 49 * 3600e3));
  await cron(ctx, new Date(created.getTime() + 50 * 3600e3));
  // only the vote reminders — on some dates the cron also sends a Chief's weekly digest
  const reminders = () => ctx.sent.filter((m) => /hlasoval/.test(m.content)).map((m) => m.channel);
  assert.deepEqual(reminders(), ['dm-101'], 'jen kdo nehlasoval, jen jednou');
  await cron(ctx, new Date(deadline.getTime() - 11 * 3600e3));
  await cron(ctx, new Date(deadline.getTime() - 10 * 3600e3));
  assert.deepEqual(reminders(), ['dm-101', 'dm-101']);
  assert.equal(notificationsOf(ctx, '101').filter((n) => n.kind === 'promotion_reminder').length, 2);
});

test('po vypršení rozhodnou odevzdané hlasy — většina schválí, remíza (i nikdo) zamítne; pak už hlasovat nejde', async () => {
  const ctx = makeEnv();
  const { id, deadline } = await fileRequest(ctx);
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/promotions/vote', { id, vote: 'for' });
  await cron(ctx, new Date(deadline.getTime() - 3600e3));
  assert.equal(ctx.db.prepare('SELECT status FROM promotion_requests WHERE id = ?').get(id).status, 'pending');
  ctx.sent.length = 0;
  await cron(ctx, new Date(deadline.getTime() + 60e3));
  assert.equal(ctx.db.prepare('SELECT status FROM promotion_requests WHERE id = ?').get(id).status, 'approved', '1 pro, 0 proti');
  assert.ok(ctx.sent.some((m) => m.channel === 'dm-2' && m.content.includes('schválena')));
  assert.deepEqual(ctx.sent.filter((m) => m.content.includes('Čeká, až ho někdo')).map((m) => m.channel).sort(), ['dm-100', 'dm-101']);

  const ctx2 = makeEnv();
  const second = await fileRequest(ctx2);
  ctx2.db.prepare('UPDATE promotion_requests SET deadline_at = ? WHERE id = ?').run(new Date(Date.now() - 60e3).toISOString(), second.id);
  const late = await call(ctx2, await login(ctx2, '100', ADMIN), 'POST', '/api/promotions/vote', { id: second.id, vote: 'for' });
  assert.equal(late.status, 400);
  assert.match(late.body.error, /vypršel/);
  assert.equal(ctx2.db.prepare('SELECT status FROM promotion_requests WHERE id = ?').get(second.id).status, 'rejected', 'nikdo nehlasoval → zamítnuto');
  const view = (await call(ctx2, second.diego, 'GET', '/api/promotions')).body;
  assert.equal(view.myRequests[0].status, 'rejected');
});

test('správci u hlasování vidí počet aktivních záznamů žadatele, žadatel ne', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/admin/discipline', { discordId: '2', kind: 'reprimand', reason: 'x' });
  const { diego } = await fileRequest(ctx);
  const adminView = (await call(ctx, admin, 'GET', '/api/promotions')).body;
  assert.deepEqual(adminView.pendingRequests[0].discipline, { note: 0, reprimand: 1, warning: 0, commendation: 0, suspension: 0 });
  assert.ok(adminView.pendingRequests[0].deadlineAt);
  const own = (await call(ctx, diego, 'GET', '/api/promotions')).body;
  assert.deepEqual(own.pendingRequests, []);
  assert.equal(JSON.stringify(own).includes('reprimand'), false);
});

test('provedené povýšení: DM povýšenému a gratulace do kanálu', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { settings: [{ key: 'promotion_congrats', enabled: true, target: '1200000000000000901' }] });
  const { id } = await fileRequest(ctx);
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/promotions/vote', { id, vote: 'for' });
  await call(ctx, superAdmin, 'POST', '/api/promotions/vote', { id, vote: 'for' });
  ctx.sent.length = 0;
  const done = await call(ctx, admin, 'POST', '/api/promotions/execute', { id, skipDiscord: true });
  assert.equal(done.status, 200);
  assert.match(ctx.sent.find((m) => m.channel === 'dm-2').content, /PM-\d/);
  assert.match(ctx.sent.find((m) => m.channel === '1200000000000000901').content, /Diego Ramirez\*\* byl\/a povýšen\/a na \*\*PM\*\*/);
});

test('akreditace: Chief dostane žádost, žadatel výsledek', async () => {
  const ctx = makeEnv();
  const outsider = await login(ctx, '4', READER);
  assert.equal((await call(ctx, outsider, 'POST', '/api/department-board/requests', { departmentId: 'kardiotest', message: 'Rád bych.' })).status, 200);
  assert.ok(notificationsOf(ctx, '3').some((n) => n.kind === 'accreditation_request'));
  assert.ok(ctx.sent.some((m) => m.channel === 'dm-3' && m.content.includes('Olga Outsider')));
  const requestId = ctx.db.prepare('SELECT id FROM department_accreditation_requests').get().id;
  assert.equal((await call(ctx, await login(ctx, '3', READER), 'POST', '/api/department-board/requests/decide', { id: requestId, approve: true })).status, 200);
  assert.ok(notificationsOf(ctx, '4').some((n) => n.kind === 'accreditation_approved'));
  assert.ok(ctx.sent.some((m) => m.channel === 'dm-4' && m.content.includes('schválena')));
});

test('ping role: výběr z rolí serveru, jen u kanálu (ne DM), zpráva roli označí', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  const view = (await call(ctx, superAdmin, 'GET', '/api/admin/bot-settings')).body;
  assert.deepEqual(view.roles.map((r) => r.name), ['Vedení', 'EMS'], 'bez @everyone a rolí botů, seřazené podle pozice');

  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { settings: [
    { key: 'event_created', enabled: true, target: '1200000000000000901', mentionRole: '1400000000000000001' },
    { key: 'leave_acknowledged', enabled: true, target: 'dm', mentionRole: '1400000000000000001' },
  ] });
  const saved = (await call(ctx, superAdmin, 'GET', '/api/admin/bot-settings')).body.events;
  assert.equal(saved.find((e) => e.key === 'event_created').mentionRole, '1400000000000000001');
  assert.equal(saved.find((e) => e.key === 'leave_acknowledged').mentionRole, '', 'u DM se role neukládá');

  await call(ctx, superAdmin, 'POST', '/api/calendar', { title: 'Školení', startsAt: inHours(24) });
  const post = ctx.sent.find((m) => m.channel === '1200000000000000901');
  assert.match(post.content, /^<@&1400000000000000001>\n📆 Nová akce/);
  assert.deepEqual(post.roles, ['1400000000000000001']);

  ctx.sent.length = 0;
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings/test', { key: 'event_created', target: '1200000000000000901', mentionRole: '1400000000000000002' });
  assert.deepEqual(ctx.sent[0].roles, ['1400000000000000002']);
  assert.match(ctx.sent[0].content, /^<@&1400000000000000002> /);
});

// ---------- oznamovací server + výběr role autorem ----------

const CARDIO_ROLE = '1500000000000000001';
const SURGERY_ROLE = '1500000000000000002';
const SAMS_ROLE = '1500000000000000070';
const EMS_EVENTS_CHANNEL = '1500000000000000010';

async function notifyServerSetup(ctx) {
  const superAdmin = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { notifyGuildId: '1600000000000000888' })).status, 200);
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', {
    settings: [{ key: 'event_created', enabled: true, target: EMS_EVENTS_CHANNEL, mentionRole: '' }],
    departmentRoles: { kardiotest: CARDIO_ROLE, chirurgtest: SURGERY_ROLE },
  });
  return superAdmin;
}

test('oznamovací server jde přepnout na jiný server s botem; kanály a role se pak berou z něj a stará nastavení kanálů se vyčistí', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { settings: [{ key: 'event_created', enabled: true, target: '1200000000000000901', mentionRole: '1400000000000000001' }] });
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { notifyGuildId: '1600000000000000777' })).status, 400, 'bot na tom serveru není');
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { notifyGuildId: '1600000000000000888' })).status, 200);

  const view = (await call(ctx, superAdmin, 'GET', '/api/admin/bot-settings')).body;
  assert.equal(view.notifyGuildId, '1600000000000000888');
  assert.equal(view.accessGuildId, '999');
  assert.deepEqual(view.guilds.map((g) => g.name), ['Přístup na web', 'EMS hlavní']);
  assert.deepEqual(view.channels.map((c) => c.name), ['akce']);
  assert.deepEqual(view.roles.map((r) => r.name), ['Cardiology', 'Surgery', 'SAMS']);
  const event = view.events.find((e) => e.key === 'event_created');
  assert.deepEqual([event.enabled, event.target, event.mentionRole], [false, '', ''], 'kanál ze starého serveru neplatí');
  assert.equal(view.events.find((e) => e.key === 'promotion_vote').target, 'dm', 'DM zůstávají');
});

test('Chief může pingnout jen roli svého oddělení, správce kteroukoli povolenou, @everyone jen super admin', async () => {
  const ctx = makeEnv();
  const superAdmin = await notifyServerSetup(ctx);
  const chief = await login(ctx, '3', READER);
  const options = (await call(ctx, chief, 'GET', '/api/discord/ping-options?event=event_created')).body;
  assert.equal(options.available, true);
  assert.equal(options.channelName, 'akce');
  assert.deepEqual(options.roles.map((r) => r.name), ['Cardiology']);
  assert.deepEqual(options.departmentRoles, { kardiotest: CARDIO_ROLE });
  assert.equal(options.canEveryone, false);
  assert.equal((await call(ctx, await login(ctx, '2', READER), 'GET', '/api/discord/ping-options?event=event_created')).status, 403, 'běžný člen oznámení neposílá');

  const base = { title: 'Porada kardiologie', startsAt: inHours(24), departmentId: 'kardiotest' };
  assert.equal((await call(ctx, chief, 'POST', '/api/calendar', { ...base, discordPing: { send: true, roles: [SURGERY_ROLE] } })).status, 403);
  ctx.sent.length = 0;
  assert.equal((await call(ctx, chief, 'POST', '/api/calendar', { ...base, discordPing: { send: true, roles: [CARDIO_ROLE] } })).status, 200);
  assert.equal(ctx.sent.length, 1);
  assert.equal(ctx.sent[0].channel, EMS_EVENTS_CHANNEL);
  assert.match(ctx.sent[0].content, new RegExp(`^<@&${CARDIO_ROLE}>\\n📆 Nová akce: \\*\\*Porada kardiologie\\*\\*`));
  assert.deepEqual(ctx.sent[0].roles, [CARDIO_ROLE]);

  const admin = await login(ctx, '100', ADMIN);
  assert.deepEqual((await call(ctx, admin, 'GET', '/api/discord/ping-options?event=event_created')).body.roles.map((r) => r.name), ['Cardiology', 'Surgery', 'SAMS']);
  assert.equal((await call(ctx, admin, 'POST', '/api/calendar', { title: 'Porada', startsAt: inHours(30), discordPing: { send: true, roles: [], everyone: 'everyone' } })).status, 403);

  ctx.sent.length = 0;
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/calendar', { title: 'Celonemocniční porada', startsAt: inHours(30), discordPing: { send: true, roles: [SURGERY_ROLE], everyone: 'here' } })).status, 200);
  assert.match(ctx.sent[0].content, new RegExp(`^@here <@&${SURGERY_ROLE}>\\n`));
  assert.deepEqual(ctx.sent[0].parse, ['everyone']);

  ctx.sent.length = 0;
  assert.equal((await call(ctx, admin, 'POST', '/api/calendar', { title: 'Tichá akce', startsAt: inHours(40), discordPing: { send: false } })).status, 200);
  assert.equal(ctx.sent.length, 0, 'bez oznámení na Discord');
});

test('seznam povolených rolí omezí i Chiefa; úprava akce pingne jen na vyžádání', async () => {
  const ctx = makeEnv();
  const superAdmin = await notifyServerSetup(ctx);
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { pingableRoles: [SURGERY_ROLE] });
  const chief = await login(ctx, '3', READER);
  assert.deepEqual((await call(ctx, chief, 'GET', '/api/discord/ping-options?event=event_created')).body.roles, []);
  assert.deepEqual((await call(ctx, superAdmin, 'GET', '/api/admin/bot-settings')).body.pingableRoles, [SURGERY_ROLE]);

  const { body: { id } } = await call(ctx, chief, 'POST', '/api/calendar', { title: 'Porada', startsAt: inHours(24), departmentId: 'kardiotest', discordPing: { send: true, roles: [] } });
  ctx.sent.length = 0;
  await call(ctx, chief, 'POST', '/api/calendar', { id, title: 'Porada', startsAt: inHours(25), departmentId: 'kardiotest' });
  assert.equal(ctx.sent.length, 0, 'úprava bez zaškrtnutí nic nepošle');
  await call(ctx, chief, 'POST', '/api/calendar', { id, title: 'Porada', startsAt: inHours(26), departmentId: 'kardiotest', discordPing: { send: true, roles: [] } });
  assert.match(ctx.sent[0].content, /^✏️ Změna akce: \*\*Porada\*\*/);
});

test('výběr role funguje i u náboru, novinek a oznámení', async () => {
  const ctx = makeEnv();
  const superAdmin = await notifyServerSetup(ctx);
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { settings: [
    { key: 'posting_created', enabled: true, target: EMS_EVENTS_CHANNEL },
    { key: 'changelog_created', enabled: true, target: EMS_EVENTS_CHANNEL },
    { key: 'announcement_created', enabled: true, target: EMS_EVENTS_CHANNEL },
  ] });
  // A recruitment notice is for people not yet in the department: the Chief
  // pings the general EMS role (SAMS), not their own department or its members.
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { employeeRole: SAMS_ROLE });
  const chief = await login(ctx, '3', READER);
  const options = (await call(ctx, chief, 'GET', '/api/discord/ping-options?event=posting_created')).body;
  assert.deepEqual([options.roles.map((r) => r.name), options.defaultRoleId, options.people, options.departmentRoles], [['SAMS'], SAMS_ROLE, [], {}]);
  ctx.sent.length = 0;
  const post = (ping) => call(ctx, chief, 'POST', '/api/department-board/postings', { departmentId: 'kardiotest', title: 'Hledáme', content: 'Text', discordPing: ping });
  assert.equal((await post({ send: true, roles: [CARDIO_ROLE] })).status, 403, 'vlastní oddělení u náboru ne');
  assert.equal((await post({ send: true, roles: [SAMS_ROLE], users: ['2'] })).status, 403, 'lidi z oddělení u náboru ne');
  assert.equal((await post({ send: true, roles: [SAMS_ROLE] })).status, 200);
  // unticking the role (or Discord altogether) doesn't stop the ping
  assert.equal((await post({ send: false })).status, 200);
  assert.equal((await post({ send: true, roles: [] })).status, 200);
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/changelog', { title: 'Novinka', body: 'x', discordPing: { send: true, roles: [SURGERY_ROLE] } });
  await call(ctx, admin, 'POST', '/api/admin/announcements', { message: 'Údržba', expiresAt: inHours(5), discordPing: { send: false } });
  assert.deepEqual(ctx.sent.map((m) => m.roles), [[SAMS_ROLE], [SAMS_ROLE], [SAMS_ROLE], [SURGERY_ROLE]]);
});

test('osobní zpráva v DM začíná označením toho, koho se týká', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  const today = pragueToday();
  const { body: { id } } = await call(ctx, diego, 'POST', '/api/leave', { startsOn: today, endsOn: today });
  ctx.sent.length = 0;
  await call(ctx, await login(ctx, '100', ADMIN), 'POST', '/api/leave/acknowledge', { id });
  assert.match(ctx.sent.find((m) => m.channel === 'dm-2').content, /^<@2> ✅ Tvoje omluvenka/);
});

test('pochvala je nový typ záznamu; u hlasování ji správci vidí zvlášť od napomenutí', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/admin/discipline', { discordId: '2', kind: 'commendation', reason: 'Skvělý zásah u autonehody.' });
  await call(ctx, admin, 'POST', '/api/admin/discipline', { discordId: '2', kind: 'commendation', reason: 'Pomoc při školení.' });
  await call(ctx, admin, 'POST', '/api/admin/discipline', { discordId: '2', kind: 'reprimand', reason: 'Pozdní příchod.' });
  const records = (await call(ctx, admin, 'GET', '/api/admin/discipline?discordId=2')).body.records;
  assert.equal(records.filter((r) => r.kind === 'commendation' && r.kindLabel === 'Pochvala').length, 2);
  const { diego } = await fileRequest(ctx);
  const adminView = (await call(ctx, admin, 'GET', '/api/promotions')).body;
  assert.deepEqual(adminView.pendingRequests[0].discipline, { note: 0, reprimand: 1, warning: 0, commendation: 2, suspension: 0 });
  assert.equal((await call(ctx, diego, 'GET', '/api/admin/discipline?discordId=2')).status, 403, 'ani pochvaly člověk zatím nevidí');
});

test('oznámení může označit i konkrétní lidi (admin kohokoli, Chief jen své oddělení); když je posílání vypnuté, řekne proč', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  const admin = await login(ctx, '100', ADMIN);
  const off = (await call(ctx, admin, 'GET', '/api/discord/ping-options?event=announcement_created')).body;
  assert.deepEqual([off.available, off.reason, off.canConfigure], [false, 'disabled', false]);
  assert.equal((await call(ctx, superAdmin, 'GET', '/api/discord/ping-options?event=announcement_created')).body.canConfigure, true);

  const CHANNEL = '1200000000000000901';
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { settings: [
    { key: 'announcement_created', enabled: true, target: CHANNEL },
    { key: 'event_created', enabled: true, target: CHANNEL },
  ] });
  const options = (await call(ctx, admin, 'GET', '/api/discord/ping-options?event=announcement_created')).body;
  assert.equal(options.available, true);
  assert.ok(options.people.some((p) => p.id === '4' && p.callsign === 'EMT-2'));

  ctx.sent.length = 0;
  const posted = await call(ctx, admin, 'POST', '/api/admin/announcements', {
    message: 'Porada vedení.', expiresAt: new Date(Date.now() + 3600e3).toISOString(),
    discordPing: { send: true, roles: [], users: ['3', '4'] },
  });
  assert.equal(posted.status, 200);
  assert.match(ctx.sent[0].content, /^<@3> <@4>\n📣 \*\*Oznámení:\*\* Porada vedení\./);
  assert.deepEqual(ctx.sent[0].mentions, ['3', '4']);

  const chief = await login(ctx, '3', READER);
  assert.deepEqual((await call(ctx, chief, 'GET', '/api/discord/ping-options?event=event_created')).body.people.map((p) => p.id).sort(), ['2', '3'], 'jen lidé z kardiologie');
  assert.equal((await call(ctx, chief, 'POST', '/api/calendar', { title: 'Porada', startsAt: new Date(Date.now() + 86400e3).toISOString(), departmentId: 'kardiotest', discordPing: { send: true, roles: [], users: ['4'] } })).status, 403, 'Olga do kardiologie nepatří');
});

test('oznámení s pingem role vidí na webu jen ti, koho se role týká (hodnost, oddělení, Chief, lidé); jinak všichni', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  const EMT = '1400000000000000001';
  const CHIEF_CARDIO = '1400000000000000002';
  const CHANNEL = '1200000000000000901';
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', {
    settings: [{ key: 'announcement_created', enabled: true, target: CHANNEL }],
    rankRoles: { EMT }, departmentChiefRoles: { kardiotest: CHIEF_CARDIO },
  });
  const options = (await call(ctx, superAdmin, 'GET', '/api/discord/ping-options?event=announcement_created')).body;
  assert.equal(options.roleAudience[EMT], 'hodnost EMT');
  assert.equal(options.roleAudience[CHIEF_CARDIO], 'Chief Cardiology');

  const expiresAt = new Date(Date.now() + 3600e3).toISOString();
  const post = (message, discordPing) => call(ctx, superAdmin, 'POST', '/api/admin/announcements', { message, expiresAt, discordPing });
  await post('Pro EMT', { send: true, roles: [EMT] });
  await post('Pro Chiefa kardiologie', { send: false, roles: [CHIEF_CARDIO] });
  await post('Pro Olgu', { send: true, roles: [], users: ['4'] });
  await post('Pro všechny', { send: true, roles: [] });

  const seen = async (id, roles = READER) => (await call(ctx, await login(ctx, id, roles), 'GET', '/api/notifications')).body.entries
    .filter((entry) => entry.kind === 'announcement').map((entry) => entry.message).sort();
  assert.deepEqual(await seen('2'), ['Pro EMT', 'Pro všechny'], 'Diego je EMT');
  assert.deepEqual(await seen('3'), ['Pro Chiefa kardiologie', 'Pro všechny'], 'Carla (PM) je Chief kardiologie — ne EMT');
  assert.deepEqual(await seen('4'), ['Pro EMT', 'Pro Olgu', 'Pro všechny'], 'Olga je EMT a je vybraná osobně');
  assert.deepEqual(await seen('100', ADMIN), ['Pro všechny'], 'ani admin nevidí oznámení, která nejsou pro něj');
  assert.equal((await seen('101', SUPER)).length, 4, 'autor vidí svoje oznámení vždy');

  const history = (await call(ctx, superAdmin, 'GET', '/api/admin/announcements')).body.announcements;
  assert.equal(history.find((a) => a.message === 'Pro Olgu').audienceLabel, 'Olga Outsider');
  assert.equal(history.find((a) => a.message === 'Pro všechny').audienceLabel, '');
});

test('role, která není na webu s ničím propojená, znamená „všichni“; „cenzura“ na Discord pošle jen upozornění', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  const UNLINKED = '1400000000000000002';
  const CHANNEL = '1200000000000000901';
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', { settings: [{ key: 'announcement_created', enabled: true, target: CHANNEL }] });
  ctx.sent.length = 0;
  await call(ctx, superAdmin, 'POST', '/api/admin/announcements', {
    message: 'Tajná porada vedení v pátek.', expiresAt: new Date(Date.now() + 3600e3).toISOString(),
    discordPing: { send: true, roles: [UNLINKED], hideText: true },
  });
  const entries = (await call(ctx, await login(ctx, '4', READER), 'GET', '/api/notifications')).body.entries;
  assert.ok(entries.some((entry) => entry.message === 'Tajná porada vedení v pátek.'), 'nepropojená role → vidí všichni');
  assert.match(ctx.sent[0].content, /^<@&1400000000000000002>\n📣 Na webu je nové oznámení/);
  assert.equal(ctx.sent[0].content.includes('Tajná porada'), false, 'text oznámení na Discord nejde');
});

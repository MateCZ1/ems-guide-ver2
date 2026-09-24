// Omluvenky, disciplinární záznamy, kalendář akcí, Discord oznámení a časový
// limit hlasování o povýšení. Unlike the other suites this one runs the worker
// against a real SQLite database with every migration applied, so the SQL is
// exercised exactly as D1 would run it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../_worker.js';

const SUPER_ADMIN_ROLE = '1539518101597462669';
const ALL_ACCESS_ROLE = '1539150568981794827';
const READER = ['555'];
const ADMIN = ['555', ALL_ACCESS_ROLE];
const SUPER = ['555', SUPER_ADMIN_ROLE];

function d1(db) {
  const statement = (sql, args = []) => ({
    bind: (...next) => statement(sql, next),
    async first() { return db.prepare(sql).get(...args) ?? null; },
    async all() { return { results: db.prepare(sql).all(...args) }; },
    async run() { return { meta: { changes: Number(db.prepare(sql).run(...args).changes) } }; },
  });
  return {
    prepare: (sql) => statement(sql),
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const out = [];
        for (const s of statements) out.push(await s.run());
        db.exec('COMMIT');
        return out;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

// Discord as the bot sees it: 100 admin, 101 super admin, 2/3/4 members.
const GUILD = [
  { user: { id: '100', username: 'emily' }, nick: '[Head] Emily Admin', roles: ['555', ALL_ACCESS_ROLE] },
  { user: { id: '101', username: 'ben' }, nick: '[Director] Ben Super', roles: ['555', SUPER_ADMIN_ROLE] },
  { user: { id: '2', username: 'diego' }, nick: '[EMT] Diego Ramirez', roles: ['555'] },
  { user: { id: '3', username: 'chief' }, nick: '[PM] Carla Chief', roles: ['555'] },
  { user: { id: '4', username: 'outsider' }, nick: '[EMT] Olga Outsider', roles: ['555'] },
];

function makeEnv() {
  const db = new DatabaseSync(':memory:');
  for (const file of fs.readdirSync(new URL('../migrations', import.meta.url)).sort()) {
    db.exec(fs.readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
  }
  const now = '2026-01-01T00:00:00.000Z';
  const roster = [['100', 'Head', 1, 'Emily Admin'], ['101', 'Director', 1, 'Ben Super'], ['2', 'EMT', 1, 'Diego Ramirez'], ['3', 'PM', 1, 'Carla Chief'], ['4', 'EMT', 2, 'Olga Outsider']];
  for (const [id, tag, number, name] of roster) {
    db.prepare("INSERT OR IGNORE INTO roster_positions (id, name, tag, sort_order, created_at) VALUES (?, ?, ?, 1, ?)").run(`pos-${tag}`, tag, tag, now);
    db.prepare('INSERT INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)').run(id, tag, number, name, now, now);
  }
  db.prepare("INSERT INTO roster_departments (id, name, sort_order, created_at) VALUES ('kardiotest', 'Cardiology', 1, ?), ('chirurgtest', 'Surgery', 2, ?)").run(now, now);
  db.prepare("INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES ('3', 'kardiotest', 1, ?), ('2', 'kardiotest', 0, ?)").run(now, now);
  const sent = [];
  return {
    db, sent,
    env: {
      DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'secret', DISCORD_GUILD_ID: '999',
      DISCORD_REQUIRED_ROLE_ID: '555', SESSION_SECRET: 'long-test-secret-at-least-thirty-two-characters',
      SESSION_TTL_HOURS: '8', SITE_URL: 'https://ems.test', DISCORD_BOT_TOKEN: 'bot-token',
      DB: d1(db),
      ASSETS: { fetch: async () => new Response('') },
    },
  };
}

// Stubs every Discord call the worker makes; DMs and channel posts land in `sent`.
function discordFetch(sent, extra) {
  return async (input, init) => {
    const url = String(input);
    if (extra) {
      const handled = await extra(url, init);
      if (handled) return handled;
    }
    if (url.includes('/guilds/999/members?')) return Response.json(GUILD);
    if (url.includes('/guilds/999/channels')) return Response.json([
      { id: '1200000000000000900', type: 4, name: 'Vedení', position: 0 },
      { id: '1200000000000000901', type: 0, name: 'oznameni', position: 1, parent_id: '1200000000000000900' },
      { id: '1200000000000000902', type: 2, name: 'voice', position: 2 },
    ]);
    // A second server the bot was invited to: the main EMS Discord for notifications.
    if (url.endsWith('/users/@me/guilds')) return Response.json([{ id: '999', name: 'Přístup na web' }, { id: '1600000000000000888', name: 'EMS hlavní' }]);
    if (url.includes('/guilds/1600000000000000888/channels')) return Response.json([{ id: '1500000000000000010', type: 0, name: 'akce', position: 1 }]);
    if (url.includes('/guilds/1600000000000000888/roles')) return Response.json([
      { id: '1600000000000000888', name: '@everyone', position: 0, managed: false },
      { id: '1500000000000000001', name: 'Cardiology', position: 3, managed: false },
      { id: '1500000000000000002', name: 'Surgery', position: 2, managed: false },
    ]);
    if (url.includes('/guilds/999/roles')) return Response.json([
      { id: '999', name: '@everyone', position: 0, managed: false, mentionable: false },
      { id: '1400000000000000001', name: 'EMS', position: 2, managed: false, mentionable: true },
      { id: '1400000000000000002', name: 'Vedení', position: 5, managed: false, mentionable: false },
      { id: '1400000000000000003', name: 'EMS Bot', position: 6, managed: true, mentionable: false },
    ]);
    const member = url.match(/\/guilds\/999\/members\/(\d+)$/);
    if (member) {
      const found = GUILD.find((m) => m.user.id === member[1]);
      return found ? Response.json(found) : new Response('{}', { status: 404 });
    }
    if (url.endsWith('/users/@me/channels')) return Response.json({ id: `dm-${JSON.parse(init.body).recipient_id}` });
    const posted = url.match(/\/channels\/([^/]+)\/messages$/);
    if (posted) {
      const body = JSON.parse(init.body);
      sent.push({ channel: posted[1], content: body.content, mentions: body.allowed_mentions?.users || [], roles: body.allowed_mentions?.roles || [], parse: body.allowed_mentions?.parse || [] });
      return Response.json({ id: 'm' });
    }
    throw new Error(`Unexpected request: ${url}`);
  };
}

async function login(ctx, id, roles) {
  const { env } = ctx;
  const start = await worker.fetch(new Request('https://ems.test/auth/login?next=%2F'), env);
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const nick = GUILD.find((m) => m.user.id === id)?.nick || null;
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent, async (url) => {
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'token' });
    if (url.endsWith('/users/@me')) return Response.json({ id, username: `u${id}` });
    if (url.includes('/users/@me/guilds/999/member')) return Response.json({ roles, nick });
    return null;
  });
  try {
    const callback = await worker.fetch(new Request(`https://ems.test/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } }), env);
    return callback.headers.getSetCookie().find((v) => v.startsWith('ems_session=')).split(';')[0];
  } finally {
    globalThis.fetch = original;
  }
}

async function call(ctx, cookie, method, path, body) {
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent);
  try {
    const response = await worker.fetch(new Request(`https://ems.test${path}`, {
      method, headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined,
    }), ctx.env);
    return { status: response.status, body: await response.json() };
  } finally {
    globalThis.fetch = original;
  }
}

async function cron(ctx, when, expression = '0 * * * *') {
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent);
  const pending = [];
  try {
    await worker.scheduled({ cron: expression, scheduledTime: new Date(when).getTime() }, ctx.env, { waitUntil: (p) => pending.push(p) });
    await Promise.all(pending);
  } finally {
    globalThis.fetch = original;
  }
}

const pragueToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date());
const shift = (ymd, days) => { const d = new Date(`${ymd}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const notificationsOf = (ctx, id) => ctx.db.prepare('SELECT kind, message, link FROM notifications WHERE discord_id = ? ORDER BY created_at').all(id);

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
  assert.deepEqual(roster.members.find((m) => m.discordId === '2').discipline, { note: 1, reprimand: 0, warning: 1 });

  assert.equal((await call(ctx, admin, 'POST', '/api/admin/discipline/revoke', { id: warn.body.id })).status, 200);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/discipline/revoke', { id: warn.body.id })).status, 400);
  roster = (await call(ctx, admin, 'GET', '/api/roster')).body;
  assert.deepEqual(roster.members.find((m) => m.discordId === '2').discipline, { note: 1, reprimand: 0, warning: 0 });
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
  assert.equal(ctx.sent.filter((m) => m.channel === 'dm-2').length, 1);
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
  assert.equal(ctx.sent.length, 0);
  await cron(ctx, new Date(created.getTime() + 49 * 3600e3));
  await cron(ctx, new Date(created.getTime() + 50 * 3600e3));
  assert.deepEqual(ctx.sent.map((m) => m.channel), ['dm-101'], 'jen kdo nehlasoval, jen jednou');
  await cron(ctx, new Date(deadline.getTime() - 11 * 3600e3));
  await cron(ctx, new Date(deadline.getTime() - 10 * 3600e3));
  assert.deepEqual(ctx.sent.map((m) => m.channel), ['dm-101', 'dm-101']);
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
  assert.deepEqual(adminView.pendingRequests[0].discipline, { note: 0, reprimand: 1, warning: 0 });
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
  assert.deepEqual(view.roles.map((r) => r.name), ['Cardiology', 'Surgery']);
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
  assert.deepEqual((await call(ctx, admin, 'GET', '/api/discord/ping-options?event=event_created')).body.roles.map((r) => r.name), ['Cardiology', 'Surgery']);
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
  const chief = await login(ctx, '3', READER);
  ctx.sent.length = 0;
  assert.equal((await call(ctx, chief, 'POST', '/api/department-board/postings', { departmentId: 'kardiotest', title: 'Hledáme', content: 'Text', discordPing: { send: true, roles: [SURGERY_ROLE] } })).status, 403);
  assert.equal((await call(ctx, chief, 'POST', '/api/department-board/postings', { departmentId: 'kardiotest', title: 'Hledáme', content: 'Text', discordPing: { send: true, roles: [CARDIO_ROLE] } })).status, 200);
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/changelog', { title: 'Novinka', body: 'x', discordPing: { send: true, roles: [SURGERY_ROLE] } });
  await call(ctx, admin, 'POST', '/api/admin/announcements', { message: 'Údržba', expiresAt: inHours(5), discordPing: { send: false } });
  assert.deepEqual(ctx.sent.map((m) => m.roles), [[CARDIO_ROLE], [SURGERY_ROLE]]);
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

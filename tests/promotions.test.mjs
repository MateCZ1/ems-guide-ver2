import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const SUPER_ADMIN_ROLE = '1539518101597462669';
const ALL_ACCESS_ROLE = '1539150568981794827';
const PLAIN_ADMIN_ROLES = ['555', ALL_ACCESS_ROLE];
const SUPER_ADMIN_ROLES = ['555', SUPER_ADMIN_ROLE];
const READER_ROLES = ['555'];

const SEED_POSITIONS = [
  { id: 'emt', name: 'EMT', tag: 'EMT', sort_order: 110 },
  { id: 'advanced-emt', name: 'Advanced EMT', tag: 'AEMT', sort_order: 100 },
  { id: 'hospital-director', name: 'Hospital Director', tag: 'Director', sort_order: 10 },
  { id: 'deputy-director', name: 'Deputy Director', tag: 'Director', sort_order: 20 },
];

// Discord guild as the bot sees it. 101 holds BOTH admin roles and must still
// count as a single voter; 103 is a plain member, 104 is a bot.
const GUILD = [
  { user: { id: '100', username: 'emily' }, nick: 'Emily Nováková', roles: ['555', ALL_ACCESS_ROLE] },
  { user: { id: '101', username: 'ben' }, nick: '[Deputy] Benjamin Walker', roles: ['555', ALL_ACCESS_ROLE, SUPER_ADMIN_ROLE] },
  { user: { id: '102', username: 'jane' }, nick: 'Jane Doe', roles: ['555', SUPER_ADMIN_ROLE] },
  { user: { id: '103', username: 'reader' }, nick: 'Reader', roles: ['555'] },
  { user: { id: '104', username: 'helper-bot', bot: true }, roles: [ALL_ACCESS_ROLE] },
];

function makeEnv() {
  const positions = new Map(SEED_POSITIONS.map((p) => [p.id, { ...p }]));
  const members = new Map();
  const requests = new Map();
  const votes = new Map(); // `${requestId}|${voterId}` -> row
  const notifications = [];
  const activity = [];
  const discipline = []; // rows { discord_id, kind, n }
  const botMessages = [];
  const votesOf = (requestId) => [...votes.values()].filter((v) => v.request_id === requestId);

  const statement = (sql, args) => ({
    async all() {
      if (sql.includes('FROM roster_positions')) {
        return { results: [...positions.values()].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)) };
      }
      if (sql.includes("WHERE status = 'approved' AND executed_at IS NULL")) {
        return { results: [...requests.values()].filter((r) => r.status === 'approved' && !r.executed_at) };
      }
      if (sql.startsWith('SELECT discord_id, number FROM roster_members WHERE tag = ?1 AND active = 1')) {
        return { results: [...members.values()].filter((m) => m.tag === args[0] && m.active) };
      }
      if (sql.includes("FROM promotion_requests WHERE status = 'pending'")) {
        return { results: [...requests.values()].filter((r) => r.status === 'pending').sort((a, b) => a.created_at.localeCompare(b.created_at)) };
      }
      if (sql.startsWith('SELECT id, current_position, desired_position, message, status, created_at, decided_at, executed_at, executed_callsign, deadline_at FROM promotion_requests WHERE discord_id')) {
        return { results: [...requests.values()].filter((r) => r.discord_id === args[0]).sort((a, b) => b.created_at.localeCompare(a.created_at)) };
      }
      if (sql.startsWith('SELECT request_id, voter_id, voter_name, vote FROM promotion_votes WHERE request_id IN')) {
        const ids = new Set(args);
        return { results: [...votes.values()].filter((v) => ids.has(v.request_id)).sort((a, b) => a.voter_name.localeCompare(b.voter_name)) };
      }
      if (sql.startsWith("SELECT id FROM promotion_requests WHERE deadline_at <= ?1 AND status = 'pending'")) {
        return { results: [...requests.values()].filter((r) => r.status === 'pending' && r.deadline_at && r.deadline_at <= args[0]).map((r) => ({ id: r.id })) };
      }
      if (sql.startsWith('SELECT id, applicant_name, desired_position, created_at, deadline_at, reminder_stage FROM promotion_requests')) {
        return { results: [...requests.values()].filter((r) => r.status === 'pending' && r.deadline_at && r.reminder_stage < 2).map((r) => ({ ...r })) };
      }
      if (sql.startsWith('SELECT voter_id FROM promotion_votes WHERE request_id = ?1 AND vote IS NULL')) {
        return { results: votesOf(args[0]).filter((v) => !v.vote).map((v) => ({ voter_id: v.voter_id })) };
      }
      if (sql.startsWith('SELECT discord_id, kind, COUNT(*) AS n FROM discipline_records')) {
        return { results: discipline };
      }
      if (sql.startsWith('SELECT v.request_id, v.voter_id FROM promotion_votes v JOIN promotion_requests r')) {
        return { results: [...votes.values()].filter((v) => requests.get(v.request_id)?.status === 'pending').map((v) => ({ request_id: v.request_id, voter_id: v.voter_id })) };
      }
      return { results: [] };
    },
    async first() {
      // These tests are about other features: every logged-in user already has a roster profile (see tests/profile-gate.test.mjs).
      if (sql.startsWith('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1')) return { x: 1 };
      if (sql.startsWith('SELECT tag, number, assigned_at FROM roster_members')) {
        const m = members.get(args[0]);
        return m && m.active ? { tag: m.tag, number: m.number, assigned_at: m.assigned_at } : null;
      }
      if (sql.startsWith('SELECT discord_id, full_name, tag, number, assigned_at FROM roster_members')) {
        const m = members.get(args[0]);
        return m && m.active ? { discord_id: m.discord_id, full_name: m.full_name, tag: m.tag, number: m.number, assigned_at: m.assigned_at } : null;
      }
      if (sql.startsWith('SELECT 1 AS x FROM promotion_requests WHERE discord_id = ?1 AND (status')) {
        return [...requests.values()].some((r) => r.discord_id === args[0] && (r.status === 'pending' || (r.status === 'approved' && !r.executed_at))) ? { x: 1 } : null;
      }
      if (sql.startsWith('SELECT discord_id, applicant_name, desired_position, status, executed_at FROM promotion_requests WHERE id')) {
        const r = requests.get(args[0]);
        return r ? { ...r, executed_at: r.executed_at || null } : null;
      }
      if (sql.startsWith('SELECT tag FROM roster_positions WHERE name = ?1')) {
        const position = [...positions.values()].sort((a, b) => a.sort_order - b.sort_order).find((pos) => pos.name === args[0]);
        return position ? { tag: position.tag } : null;
      }
      if (sql.startsWith('SELECT full_name, tag FROM roster_members WHERE discord_id = ?1 AND active = 1')) {
        const m = members.get(args[0]);
        return m && m.active ? { full_name: m.full_name, tag: m.tag } : null;
      }
      if (sql.startsWith('SELECT discord_id, applicant_name, current_position, desired_position, status, executed_at FROM promotion_requests WHERE id')) {
        const r = requests.get(args[0]);
        return r ? { ...r, executed_at: r.executed_at || null } : null;
      }
      if (sql.startsWith('SELECT status, deadline_at FROM promotion_requests WHERE id')) {
        const r = requests.get(args[0]);
        return r ? { status: r.status, deadline_at: r.deadline_at || null } : null;
      }
      if (sql.startsWith('SELECT discord_id, applicant_name, current_position, desired_position FROM promotion_requests WHERE id')) {
        const r = requests.get(args[0]);
        return r ? { ...r } : null;
      }
      return null;
    },
    async run() {
      if (sql.startsWith('INSERT INTO promotion_requests')) {
        requests.set(args[0], {
          id: args[0], discord_id: args[1], applicant_name: args[2], current_position: args[3], desired_position: args[4],
          message: args[5], tenure_since: args[6], status: 'pending', created_at: args[7], decided_at: null, deadline_at: args[8], reminder_stage: 0,
        });
      } else if (sql.startsWith('INSERT INTO promotion_votes')) {
        const key = `${args[0]}|${args[1]}`;
        if (votes.has(key)) throw new Error('UNIQUE constraint failed: promotion_votes');
        votes.set(key, { request_id: args[0], voter_id: args[1], voter_name: args[2], vote: null, voted_at: null });
      } else if (sql.startsWith('UPDATE promotion_votes SET vote')) {
        const v = votes.get(`${args[0]}|${args[1]}`);
        if (!v) return { meta: { changes: 0 } };
        v.vote = args[2]; v.voted_at = args[3];
      } else if (sql.startsWith('DELETE FROM promotion_votes WHERE request_id = ?1 AND voter_id = ?2')) {
        votes.delete(`${args[0]}|${args[1]}`);
      } else if (sql.startsWith('DELETE FROM promotion_votes WHERE request_id = ?1') && !sql.includes('voter_id')) {
        for (const v of votesOf(args[0])) votes.delete(`${v.request_id}|${v.voter_id}`);
      } else if (sql.startsWith('DELETE FROM promotion_requests WHERE id = ?1 AND executed_at IS NULL')) {
        const r = requests.get(args[0]);
        if (!r || r.executed_at) return { meta: { changes: 0 } };
        requests.delete(args[0]);
      } else if (sql.startsWith('UPDATE promotion_requests SET reminder_stage')) {
        const r = requests.get(args[0]);
        if (!r || r.reminder_stage >= args[1]) return { meta: { changes: 0 } };
        r.reminder_stage = args[1];
      } else if (sql.startsWith('UPDATE promotion_requests SET status')) {
        const r = requests.get(args[0]);
        if (!r || r.status !== 'pending') return { meta: { changes: 0 } };
        r.status = args[1]; r.decided_at = args[2];
      } else if (sql.startsWith('UPDATE promotion_requests SET executed_at')) {
        const r = requests.get(args[0]);
        if (!r || r.executed_at) return { meta: { changes: 0 } };
        Object.assign(r, { executed_at: args[1], executed_by_id: args[2], executed_by_name: args[3], executed_callsign: args[4] });
      } else if (sql.startsWith('UPDATE roster_members SET tag = ?2, number = ?3')) {
        Object.assign(members.get(args[0]), { tag: args[1], number: args[2] });
      } else if (sql.startsWith('INSERT INTO notifications')) {
        notifications.push({ discordId: args[1], kind: args[2], message: args[3], link: args[4] });
      } else if (sql.startsWith('INSERT INTO activity_log')) {
        activity.push(args[3]);
      }
      return { meta: { changes: 1 } };
    },
  });
  const db = {
    positions, members, requests, votes, notifications, activity, votesOf, discipline, botMessages,
    prepare(sql) {
      return { ...statement(sql, []), bind: (...args) => statement(sql, args) };
    },
    async batch(statements) {
      const results = [];
      for (const s of statements) results.push(await s.run());
      return results;
    },
  };
  return {
    db,
    env: {
      DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'secret', DISCORD_GUILD_ID: '999',
      DISCORD_REQUIRED_ROLE_ID: '555', SESSION_SECRET: 'long-test-secret-at-least-thirty-two-characters',
      SESSION_TTL_HOURS: '8', SITE_URL: 'https://ems.test', DISCORD_BOT_TOKEN: 'bot-token',
      DB: db,
      ASSETS: { fetch: async () => new Response('window.EMS_DATA = {"categories":[],"stats":{}};') },
    },
  };
}

async function loginCookie(env, roles, { id = '42', nick = null } = {}) {
  const start = await worker.fetch(new Request('https://ems.test/auth/login?next=%2F'), env);
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'token' });
    if (url.endsWith('/users/@me')) return Response.json({ id, username: `tester${id}`, global_name: 'Tester' });
    if (url.includes('/users/@me/guilds/999/member')) return Response.json({ roles, nick });
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const callback = await worker.fetch(new Request(`https://ems.test/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } }), env);
    return callback.headers.getSetCookie().find((v) => v.startsWith('ems_session=')).split(';')[0];
  } finally {
    globalThis.fetch = originalFetch;
  }
}

// Every request runs with the bot's guild-member listing stubbed to `guild`.
async function call(env, cookie, method, path, body, { guild = GUILD, discordMember = null } = {}) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url.includes('/guilds/999/members?')) return guild ? Response.json(guild) : new Response('down', { status: 503 });
    if (discordMember && url.includes('/guilds/999/members/')) return discordMember(url, init);
    if (url.endsWith('/users/@me/channels')) return Response.json({ id: `dm-${JSON.parse(init.body).recipient_id}` });
    const posted = url.match(/\/channels\/([^/]+)\/messages$/);
    if (posted) { env.DB.botMessages.push({ channel: posted[1], content: JSON.parse(init.body).content }); return Response.json({ id: 'm' }); }
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    return await worker.fetch(new Request(`https://ems.test${path}`, {
      method,
      headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    }), env);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function applicant(db, id = '2', tag = 'EMT') {
  db.members.set(id, { discord_id: id, tag, number: 1, full_name: 'Diego Ramirez', assigned_at: '2024-01-15T00:00:00.000Z', active: 1 });
}

async function fileRequest(env, db, id = '2') {
  applicant(db, id);
  const cookie = await loginCookie(env, READER_ROLES, { id });
  const response = await call(env, cookie, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT', message: 'Mám splněné kurzy.' });
  return { cookie, response, body: await response.json() };
}

const vote = (env, cookie, id, value) => call(env, cookie, 'POST', '/api/promotions/vote', { id, vote: value });

test('žádost vyžaduje volačku, nejde podat dvakrát najednou a aktuální pozice se bere z rosteru', async () => {
  const { env, db } = makeEnv();
  const noRoster = await loginCookie(env, READER_ROLES, { id: '1' });
  assert.equal((await call(env, noRoster, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT' })).status, 400);

  const { cookie, response } = await fileRequest(env, db);
  assert.equal(response.status, 200);
  assert.equal([...db.requests.values()][0].current_position, 'EMT');
  assert.equal((await call(env, cookie, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT' })).status, 400);
});

test('hlasují všichni s rolí admin nebo super admin — kdo má obě role, má jen jeden hlas; bot ani běžný člen ne', async () => {
  const { env, db } = makeEnv();
  const { body } = await fileRequest(env, db);
  assert.equal(body.voters, 3);
  const voters = db.votesOf(body.id).map((v) => v.voter_id).sort();
  assert.deepEqual(voters, ['100', '101', '102'], '101 má obě admin role a je v seznamu právě jednou');
  assert.deepEqual(db.votesOf(body.id).find((v) => v.voter_id === '101').voter_name, '[Deputy] Benjamin Walker');
});

test('žadatel, který je sám správce, o své žádosti nehlasuje', async () => {
  const { env, db } = makeEnv();
  const { body, cookie } = await fileRequest(env, db, '101');
  assert.deepEqual(db.votesOf(body.id).map((v) => v.voter_id).sort(), ['100', '102']);
  const ownVote = await vote(env, cookie, body.id, 'for');
  assert.equal(ownVote.status, 403, 'žadatel bez admin role v session ani nemůže hlasovat');
});

test('každý hlasující dostane upozornění do zvonku, že začalo nové hlasování', async () => {
  const { env, db } = makeEnv();
  await fileRequest(env, db);
  const voteNotices = db.notifications.filter((n) => n.kind === 'promotion_vote');
  assert.deepEqual(voteNotices.map((n) => n.discordId).sort(), ['100', '101', '102']);
  assert.ok(voteNotices.every((n) => n.link === 'promotions' && n.message.includes('Diego Ramirez') && n.message.includes('Advanced EMT')));
});

test('když Discord bot nejde načíst, žádost se nezaloží', async () => {
  const { env, db } = makeEnv();
  applicant(db);
  const cookie = await loginCookie(env, READER_ROLES, { id: '2' });
  const response = await call(env, cookie, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT' }, { guild: null });
  assert.equal(response.status, 503);
  assert.equal(db.requests.size, 0);
});

test('hlas jde měnit, dokud hlasování běží; rozhodne většina, až hlasují všichni', async () => {
  const { env, db } = makeEnv();
  const { body } = await fileRequest(env, db);
  const emily = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '100' });
  const ben = await loginCookie(env, SUPER_ADMIN_ROLES.concat(ALL_ACCESS_ROLE), { id: '101' });
  const jane = await loginCookie(env, SUPER_ADMIN_ROLES, { id: '102' });

  assert.equal((await vote(env, emily, body.id, 'against')).status, 200);
  assert.equal((await vote(env, emily, body.id, 'for')).status, 200, 'změna hlasu');
  assert.equal(db.votes.get(`${body.id}|100`).vote, 'for');
  assert.equal((await (await vote(env, ben, body.id, 'against')).json()).closed, false);
  assert.equal(db.requests.get(body.id).status, 'pending', 'dokud nehlasují všichni, visí to nevyřešené');

  const last = await (await vote(env, jane, body.id, 'for')).json();
  assert.equal(last.closed, true);
  assert.equal(db.requests.get(body.id).status, 'approved', '2 pro : 1 proti');
  assert.equal((await vote(env, emily, body.id, 'against')).status, 400, 'po skončení už hlas změnit nejde');

  const result = db.notifications.find((n) => n.discordId === '2');
  assert.equal(result.kind, 'promotion_approved');
  assert.match(result.message, /2 pro, 1 proti/);
});

test('remíza znamená zamítnutí', async () => {
  const { env, db } = makeEnv();
  const guild = GUILD.filter((m) => m.user.id !== '102');
  applicant(db);
  const cookie = await loginCookie(env, READER_ROLES, { id: '2' });
  const { id } = await (await call(env, cookie, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT' }, { guild })).json();
  await vote(env, await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '100' }), id, 'for');
  await vote(env, await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '101' }), id, 'against');
  assert.equal(db.requests.get(id).status, 'rejected');
});

test('hlasovat smí jen správce ze seznamu', async () => {
  const { env, db } = makeEnv();
  const { body } = await fileRequest(env, db);
  const reader = await loginCookie(env, READER_ROLES, { id: '103' });
  assert.equal((await vote(env, reader, body.id, 'for')).status, 403);
  const lateAdmin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '200' });
  assert.equal((await vote(env, lateAdmin, body.id, 'for')).status, 403, 'kdo se stal správcem až po podání, v seznamu není');
  assert.equal((await vote(env, lateAdmin, body.id, 'maybe')).status, 400);
});

test('žadatel vidí během hlasování jen počet hlasujících, po skončení pro/proti — nikdy jména', async () => {
  const { env, db } = makeEnv();
  const { body, cookie } = await fileRequest(env, db);
  await vote(env, await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '100' }), body.id, 'against');

  const during = await (await call(env, cookie, 'GET', '/api/promotions')).json();
  assert.deepEqual(during.myRequests[0].voting, { total: 3, voted: 1 });
  assert.deepEqual(during.pendingRequests, []);
  assert.equal(JSON.stringify(during).includes('Emily'), false);

  await vote(env, await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '101' }), body.id, 'for');
  await vote(env, await loginCookie(env, SUPER_ADMIN_ROLES, { id: '102' }), body.id, 'for');
  const after = await (await call(env, cookie, 'GET', '/api/promotions')).json();
  assert.deepEqual(after.myRequests[0].voting, { total: 3, voted: 3, for: 2, against: 1 });
  assert.equal(after.myRequests[0].status, 'approved');
  assert.equal(/Emily|Benjamin|Jane/.test(JSON.stringify(after)), false, 'jména hlasujících žadatel nevidí ani po skončení');
});

test('správce vidí, kdo jak hlasoval, svůj hlas a kolik hlasování na něj čeká', async () => {
  const { env, db } = makeEnv();
  const { body } = await fileRequest(env, db);
  const emily = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '100' });
  const jane = await loginCookie(env, SUPER_ADMIN_ROLES, { id: '102' });
  await vote(env, jane, body.id, 'against');

  const view = await (await call(env, emily, 'GET', '/api/promotions')).json();
  assert.equal(view.awaitingMyVote, 1);
  const [open] = view.pendingRequests;
  assert.equal(open.canVote, true);
  assert.equal(open.myVote, null);
  assert.deepEqual(open.voting.voters.map((v) => [v.name, v.vote]), [['[Deputy] Benjamin Walker', null], ['Emily Nováková', null], ['Jane Doe', 'against']]);

  await vote(env, emily, body.id, 'for');
  const after = await (await call(env, emily, 'GET', '/api/promotions')).json();
  assert.equal(after.awaitingMyVote, 0);
  assert.equal(after.pendingRequests[0].myVote, 'for');
});

test('kdo mezitím přijde o roli správce, z hlasování vypadne (při synchronizaci) — a to může hlasování uzavřít', async () => {
  const { env, db } = makeEnv();
  const { body } = await fileRequest(env, db);
  await vote(env, await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '100' }), body.id, 'for');
  await vote(env, await loginCookie(env, SUPER_ADMIN_ROLES, { id: '102' }), body.id, 'for');

  const superAdmin = await loginCookie(env, SUPER_ADMIN_ROLES, { id: '102' });
  const demoted = GUILD.map((m) => (m.user.id === '101' ? { ...m, roles: ['555'] } : m));
  const resync = await (await call(env, superAdmin, 'POST', '/api/admin/roster/resync', null, { guild: demoted })).json();
  assert.equal(resync.votersRemoved, 1);
  assert.deepEqual(db.votesOf(body.id).map((v) => v.voter_id).sort(), ['100', '102']);
  assert.equal(db.requests.get(body.id).status, 'approved', 'zbylí dva hlasovali, takže hlasování skončilo');
});

test('po vyřízení jde podat další žádost a v historii jsou obě', async () => {
  const { env, db } = makeEnv();
  const { body, cookie } = await fileRequest(env, db);
  for (const [id, roles] of [['100', PLAIN_ADMIN_ROLES], ['101', PLAIN_ADMIN_ROLES], ['102', SUPER_ADMIN_ROLES]]) {
    await vote(env, await loginCookie(env, roles, { id }), body.id, 'against');
  }
  assert.equal(db.requests.get(body.id).status, 'rejected');
  assert.equal((await call(env, cookie, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT' })).status, 200);
  const view = await (await call(env, cookie, 'GET', '/api/promotions')).json();
  assert.equal(view.myRequests.length, 2);
  assert.equal(view.hasPendingRequest, true);
});

test('zkratka sdílená dvěma pozicemi: číslo 1 je vyšší pozice, ostatní čísla nižší', async () => {
  const { env, db } = makeEnv();
  db.members.set('8', { discord_id: '8', tag: 'Director', number: 1, full_name: 'Ředitel', assigned_at: '2022-01-01T00:00:00.000Z', active: 1 });
  db.members.set('9', { discord_id: '9', tag: 'Director', number: 2, full_name: 'Zástupce', assigned_at: '2022-01-01T00:00:00.000Z', active: 1 });
  const cookie = await loginCookie(env, READER_ROLES, { id: '8' });
  assert.equal((await (await call(env, cookie, 'GET', '/api/promotions')).json()).currentPositionName, 'Hospital Director');
  const deputy = await loginCookie(env, READER_ROLES, { id: '9' });
  assert.equal((await (await call(env, deputy, 'GET', '/api/promotions')).json()).currentPositionName, 'Deputy Director');
  await call(env, deputy, 'POST', '/api/promotions', { desiredPosition: 'Hospital Director' });
  assert.equal([...db.requests.values()][0].current_position, 'Deputy Director');
});

// ---------- carrying out an approved promotion ----------

async function approvedRequest(env, db) {
  const { body, cookie } = await fileRequest(env, db);
  for (const [id, roles] of [['100', PLAIN_ADMIN_ROLES], ['101', PLAIN_ADMIN_ROLES], ['102', SUPER_ADMIN_ROLES]]) {
    await vote(env, await loginCookie(env, roles, { id }), body.id, 'for');
  }
  assert.equal(db.requests.get(body.id).status, 'approved');
  return { id: body.id, applicantCookie: cookie };
}

// Fake Discord member endpoint: GET returns `nick`, PATCH records the new one (or fails with `patchStatus`).
function discordStub(nick, { patchStatus = 200 } = {}) {
  const calls = [];
  const handler = async (url, init) => {
    calls.push({ method: init?.method || 'GET', url, body: init?.body ? JSON.parse(init.body) : null });
    if (init?.method === 'PATCH') return patchStatus === 200 ? Response.json({}) : new Response('{"code":50013}', { status: patchStatus });
    return Response.json({ nick, roles: ['555'], user: { id: '2', username: 'diego' } });
  };
  return { handler, calls };
}

test('po schválení povýšení čeká na provedení: žadatel zatím nemůže podat další žádost, správci ho vidí ve frontě', async () => {
  const { env, db } = makeEnv();
  const { id, applicantCookie } = await approvedRequest(env, db);
  const mine = await (await call(env, applicantCookie, 'GET', '/api/promotions')).json();
  assert.equal(mine.hasPendingRequest, true);
  assert.equal((await call(env, applicantCookie, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT' })).status, 400);

  const adminView = await (await call(env, await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '100' }), 'GET', '/api/promotions')).json();
  assert.deepEqual(adminView.awaitingExecution.map((r) => [r.id, r.desiredPosition, r.voting.for]), [[id, 'Advanced EMT', 3]]);
});

test('provedení přepíše hodnost a první volné číslo v tabulce a na Discordu změní jen prefix přezdívky', async () => {
  const { env, db } = makeEnv();
  db.members.set('50', { discord_id: '50', tag: 'AEMT', number: 1, full_name: 'Obsazené číslo', active: 1 });
  const { id, applicantCookie } = await approvedRequest(env, db);
  const discord = discordStub('[EMT] Diego "Doc" Ramirez');
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '100' });

  const response = await call(env, admin, 'POST', '/api/promotions/execute', { id }, { discordMember: discord.handler });
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.callsign, 'AEMT-2', 'AEMT-1 je obsazené, dostane první volné');
  const patch = discord.calls.find((c) => c.method === 'PATCH');
  assert.deepEqual(patch.body, { nick: '[AEMT] Diego "Doc" Ramirez' }, 'zbytek přezdívky zůstane beze změny');
  assert.deepEqual({ tag: db.members.get('2').tag, number: db.members.get('2').number }, { tag: 'AEMT', number: 2 });
  assert.equal(db.requests.get(id).executed_callsign, 'AEMT-2');
  assert.ok(db.notifications.some((n) => n.discordId === '2' && n.kind === 'promotion_executed' && n.message.includes('AEMT-2')));

  assert.equal((await call(env, admin, 'POST', '/api/promotions/execute', { id }, { discordMember: discord.handler })).status, 400, 'podruhé už ne');
  const mine = await (await call(env, applicantCookie, 'GET', '/api/promotions')).json();
  assert.equal(mine.hasPendingRequest, false, 'po provedení jde podat další žádost');
  assert.equal(mine.myRequests[0].executedCallsign, 'AEMT-2');
});

test('když Discord přezdívku změnit nedovolí, nic se nezmění; správce pak může provést povýšení bez Discordu', async () => {
  const { env, db } = makeEnv();
  const { id } = await approvedRequest(env, db);
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '100' });
  const refused = discordStub('[EMT] Diego Ramirez', { patchStatus: 403 });

  const failed = await call(env, admin, 'POST', '/api/promotions/execute', { id }, { discordMember: refused.handler });
  const failedBody = await failed.json();
  assert.equal(failed.status, 502);
  assert.equal(failedBody.discordFailed, true);
  assert.match(failedBody.error, /Spravovat přezdívky/);
  assert.equal(db.members.get('2').tag, 'EMT');
  assert.equal(db.requests.get(id).executed_at, undefined);

  const skipped = await call(env, admin, 'POST', '/api/promotions/execute', { id, skipDiscord: true });
  assert.equal(skipped.status, 200);
  assert.equal((await skipped.json()).discordUpdated, false);
  assert.equal(db.members.get('2').tag, 'AEMT');
});

test('přezdívka bez prefixu ho dostane na začátek; příliš dlouhou Discord nepřijme', async () => {
  const { env, db } = makeEnv();
  const { id } = await approvedRequest(env, db);
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '100' });

  const tooLong = discordStub('Diego Alejandro Ramirez de la Vega');
  const long = await call(env, admin, 'POST', '/api/promotions/execute', { id }, { discordMember: tooLong.handler });
  assert.equal(long.status, 400);
  assert.equal(tooLong.calls.some((c) => c.method === 'PATCH'), false);

  const plain = discordStub('Diego');
  assert.equal((await call(env, admin, 'POST', '/api/promotions/execute', { id }, { discordMember: plain.handler })).status, 200);
  assert.deepEqual(plain.calls.find((c) => c.method === 'PATCH').body, { nick: '[AEMT] Diego' });
});

test('provést smí jen správce, ne vlastní povýšení, a jen schválenou žádost', async () => {
  const { env, db } = makeEnv();
  const { body } = await fileRequest(env, db);
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '100' });
  assert.equal((await call(env, admin, 'POST', '/api/promotions/execute', { id: body.id })).status, 400, 'hlasování ještě běží');

  const { env: env2, db: db2 } = makeEnv();
  const { id } = await approvedRequest(env2, db2);
  const reader = await loginCookie(env2, READER_ROLES, { id: '103' });
  assert.equal((await call(env2, reader, 'POST', '/api/promotions/execute', { id })).status, 403);
  db2.requests.get(id).discord_id = '100';
  const self = await loginCookie(env2, PLAIN_ADMIN_ROLES, { id: '100' });
  assert.equal((await call(env2, self, 'POST', '/api/promotions/execute', { id, skipDiscord: true })).status, 403, 'vlastní povýšení provede jiný správce');
});

// ---------- super admin cancelling a request ----------

const remove = (env, cookie, id) => call(env, cookie, 'POST', '/api/promotions/delete', { id });

test('super admin zruší běžící hlasování: žádost i hlasy zmizí, žadatel dostane upozornění a může podat novou', async () => {
  const { env, db } = makeEnv();
  const { body, cookie } = await fileRequest(env, db);
  const jane = await loginCookie(env, SUPER_ADMIN_ROLES, { id: '102' });
  await vote(env, jane, body.id, 'for');

  const response = await remove(env, jane, body.id);
  assert.equal(response.status, 200);
  assert.equal(db.requests.size, 0);
  assert.equal(db.votes.size, 0);
  assert.ok(db.notifications.some((n) => n.discordId === '2' && n.kind === 'promotion_deleted' && n.link === 'promotions'));
  assert.ok(db.activity.includes('promotion.delete'));

  const view = await (await call(env, cookie, 'GET', '/api/promotions')).json();
  assert.equal(view.hasPendingRequest, false);
  assert.equal((await call(env, cookie, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT' })).status, 200);
});

test('super admin smaže i schválenou, ale neprovedenou žádost; provedenou už ne', async () => {
  const { env, db } = makeEnv();
  const { id } = await approvedRequest(env, db);
  const jane = await loginCookie(env, SUPER_ADMIN_ROLES, { id: '102' });
  assert.equal((await remove(env, jane, id)).status, 200);
  assert.equal(db.requests.has(id), false);

  const { env: env2, db: db2 } = makeEnv();
  const { id: done } = await approvedRequest(env2, db2);
  const admin = await loginCookie(env2, PLAIN_ADMIN_ROLES, { id: '100' });
  await call(env2, admin, 'POST', '/api/promotions/execute', { id: done, skipDiscord: true });
  const superAdmin = await loginCookie(env2, SUPER_ADMIN_ROLES, { id: '102' });
  assert.equal((await remove(env2, superAdmin, done)).status, 400);
  assert.equal(db2.requests.has(done), true);
});

test('zrušit a smazat žádost smí jen super admin', async () => {
  const { env, db } = makeEnv();
  const { body, cookie } = await fileRequest(env, db);
  assert.equal((await remove(env, cookie, body.id)).status, 403, 'žadatel ne');
  assert.equal((await remove(env, await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '100' }), body.id)).status, 403, 'běžný admin ne');
  assert.equal(db.requests.has(body.id), true);
  assert.equal((await remove(env, await loginCookie(env, SUPER_ADMIN_ROLES, { id: '102' }), 'neexistuje')).status, 404);
});

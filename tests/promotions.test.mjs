import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const SUPER_ADMIN_ROLE = '1539518101597462669';
const ALL_ACCESS_ROLE = '1539150568981794827';
const ADMIN_ROLES = ['555', ALL_ACCESS_ROLE, SUPER_ADMIN_ROLE];
const PLAIN_ADMIN_ROLES = ['555', ALL_ACCESS_ROLE];
const READER_ROLES = ['555'];

const SEED_POSITIONS = [
  { id: 'emt', name: 'EMT', tag: 'EMT', sort_order: 110 },
  { id: 'advanced-emt', name: 'Advanced EMT', tag: 'AEMT', sort_order: 100 },
  { id: 'hospital-director', name: 'Hospital Director', tag: 'Director', sort_order: 10 },
  { id: 'deputy-director', name: 'Deputy Director', tag: 'Director', sort_order: 20 },
];

function makeEnv() {
  const positions = new Map(SEED_POSITIONS.map((p) => [p.id, { ...p }]));
  const members = new Map();
  const requests = new Map();
  const activity = [];

  const statement = (sql, args) => ({
    async all() {
      if (sql.includes('FROM roster_positions')) {
        return { results: [...positions.values()].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)) };
      }
      if (sql.includes("FROM promotion_requests WHERE status = 'pending'")) {
        const rows = [...requests.values()].filter((r) => r.status === 'pending').sort((a, b) => a.created_at.localeCompare(b.created_at));
        return { results: rows };
      }
      if (sql.startsWith('SELECT id, current_position, desired_position, message, status, created_at, decided_at FROM promotion_requests WHERE discord_id')) {
        const rows = [...requests.values()].filter((r) => r.discord_id === args[0]).sort((a, b) => b.created_at.localeCompare(a.created_at));
        return { results: rows };
      }
      return { results: [] };
    },
    async first() {
      if (sql.startsWith('SELECT tag, number, assigned_at FROM roster_members')) {
        const m = members.get(args[0]);
        return m && m.active ? { tag: m.tag, number: m.number, assigned_at: m.assigned_at } : null;
      }
      if (sql.startsWith('SELECT discord_id, full_name, tag, assigned_at FROM roster_members')) {
        const m = members.get(args[0]);
        return m && m.active ? { discord_id: m.discord_id, full_name: m.full_name, tag: m.tag, assigned_at: m.assigned_at } : null;
      }
      if (sql.startsWith("SELECT 1 AS x FROM promotion_requests WHERE discord_id = ?1 AND status = 'pending'")) {
        const has = [...requests.values()].some((r) => r.discord_id === args[0] && r.status === 'pending');
        return has ? { x: 1 } : null;
      }
      if (sql.startsWith('SELECT applicant_name, current_position, desired_position, status FROM promotion_requests')) {
        const r = requests.get(args[0]);
        return r ? { applicant_name: r.applicant_name, current_position: r.current_position, desired_position: r.desired_position, status: r.status } : null;
      }
      return null;
    },
    async run() {
      if (sql.startsWith('INSERT INTO roster_members')) {
        members.set(args[0], { discord_id: args[0], tag: args[1], number: args[2], full_name: args[3], assigned_at: args[4] || new Date().toISOString(), active: 1 });
      } else if (sql.startsWith('INSERT INTO promotion_requests')) {
        requests.set(args[0], {
          id: args[0], discord_id: args[1], applicant_name: args[2], current_position: args[3], desired_position: args[4],
          message: args[5], tenure_since: args[6], status: 'pending', created_at: args[7],
        });
      } else if (sql.startsWith('UPDATE promotion_requests SET status')) {
        const r = requests.get(args[0]);
        if (r) { r.status = args[1]; r.decided_at = args[2]; r.decided_by_id = args[3]; r.decided_by_name = args[4]; }
      } else if (sql.startsWith('INSERT INTO activity_log')) {
        activity.push(args[3]);
      }
      return {};
    },
  });
  const db = {
    positions, members, requests, activity,
    prepare(sql) {
      return { ...statement(sql, []), bind: (...args) => statement(sql, args) };
    },
  };
  return {
    db,
    env: {
      DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'secret', DISCORD_GUILD_ID: '999',
      DISCORD_REQUIRED_ROLE_ID: '555', SESSION_SECRET: 'long-test-secret-at-least-thirty-two-characters',
      SESSION_TTL_HOURS: '8', SITE_URL: 'https://ems.test',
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
    if (url.includes('/guilds/999/member')) return Response.json({ roles, nick });
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const callback = await worker.fetch(new Request(`https://ems.test/auth/callback?code=x&state=${encodeURIComponent(state)}`, { headers: { Cookie: stateCookie } }), env);
    return callback.headers.getSetCookie().find((v) => v.startsWith('ems_session=')).split(';')[0];
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function call(env, cookie, method, path, body) {
  return worker.fetch(new Request(`https://ems.test${path}`, {
    method,
    headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }), env);
}

test('žádost o povýšení vyžaduje volačku a nejde poslat duplicitně, dokud čeká na vyřízení', async () => {
  const { env, db } = makeEnv();
  const noRoster = await loginCookie(env, READER_ROLES, { id: '1', nick: null });
  const denied = await call(env, noRoster, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT' });
  assert.equal(denied.status, 400);

  db.members.set('2', { discord_id: '2', tag: 'EMT', number: 1, full_name: 'Žadatel', assigned_at: '2024-01-15T00:00:00.000Z', active: 1 });
  const withRoster = await loginCookie(env, READER_ROLES, { id: '2', nick: null });
  const ok = await call(env, withRoster, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT', message: 'Jsem tu už dlouho.' });
  assert.equal(ok.status, 200);
  assert.equal(db.requests.get([...db.requests.keys()][0]).current_position, 'EMT', 'aktuální pozice se dopočítá z hodnosti v rosteru, ne z požadavku');

  const dup = await call(env, withRoster, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT' });
  assert.equal(dup.status, 400);
});

test('/api/promotions vrací pozice, aktuální pozici, dobu u EMS a celou vlastní historii; admin navíc vidí čekající žádosti', async () => {
  const { env, db } = makeEnv();
  db.members.set('3', { discord_id: '3', tag: 'EMT', number: 2, full_name: 'Emily Nováková', assigned_at: '2024-01-01T00:00:00.000Z', active: 1 });
  const applicant = await loginCookie(env, READER_ROLES, { id: '3', nick: null });
  await call(env, applicant, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT', message: 'Zasloužím si to.' });

  const mine = await (await call(env, applicant, 'GET', '/api/promotions')).json();
  assert.equal(mine.positions.length, 4);
  assert.equal(mine.currentCallsign, 'EMT-2');
  assert.equal(mine.currentPositionName, 'EMT', 'jednoznačná hodnost se dá přeložit na název pozice');
  assert.equal(mine.joinedAt, '2024-01-01T00:00:00.000Z');
  assert.equal(mine.hasPendingRequest, true);
  assert.equal(mine.myRequests.length, 1);
  assert.equal(mine.myRequests[0].status, 'pending');
  assert.equal(mine.myRequests[0].desiredPosition, 'Advanced EMT');
  assert.deepEqual(mine.pendingRequests, [], 'plain čtenář čekající žádosti ostatních nevidí');

  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '4', nick: null });
  const adminView = await (await call(env, admin, 'GET', '/api/promotions')).json();
  assert.equal(adminView.pendingRequests.length, 1);
  assert.equal(adminView.pendingRequests[0].applicantName, 'Emily Nováková');
});

test('jen admin smí žádost schválit nebo zamítnout, dvakrát vyřídit nejde; po vyřízení jde poslat další žádost a vidí se v historii', async () => {
  const { env, db } = makeEnv();
  db.members.set('5', { discord_id: '5', tag: 'EMT', number: 3, full_name: 'Žadatel Pět', assigned_at: '2023-06-01T00:00:00.000Z', active: 1 });
  const applicant = await loginCookie(env, READER_ROLES, { id: '5', nick: null });
  await call(env, applicant, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT' });
  const requestId = [...db.requests.values()][0].id;

  const reader = await loginCookie(env, READER_ROLES, { id: '6', nick: null });
  const deniedReader = await call(env, reader, 'POST', '/api/promotions/decide', { id: requestId, approve: true });
  assert.equal(deniedReader.status, 403);

  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '7', nick: null });
  const approved = await call(env, admin, 'POST', '/api/promotions/decide', { id: requestId, approve: true });
  assert.equal(approved.status, 200);
  assert.equal(db.requests.get(requestId).status, 'approved');

  const again = await call(env, admin, 'POST', '/api/promotions/decide', { id: requestId, approve: false });
  assert.equal(again.status, 400, 'jednou vyřízená žádost se znovu vyřídit nedá');

  const afterDecision = await (await call(env, applicant, 'GET', '/api/promotions')).json();
  assert.equal(afterDecision.hasPendingRequest, false, 'po schválení už nic nečeká na vyřízení');

  // Po vyřízení může žadatel poslat novou žádost (roster jejich hodnost nezměnil, takže je pořád EMT).
  const another = await call(env, applicant, 'POST', '/api/promotions', { desiredPosition: 'Advanced EMT', message: 'Zkusím to znovu.' });
  assert.equal(another.status, 200);

  const historyView = await (await call(env, applicant, 'GET', '/api/promotions')).json();
  assert.equal(historyView.myRequests.length, 2, 'obě žádosti (vyřízená i nová) se v historii vidí');
  assert.equal(historyView.hasPendingRequest, true);
});

test('když volačka odpovídá víc pojmenovaným pozicím naráz, aktuální pozice se ukáže jako holá hodnost', async () => {
  const { env, db } = makeEnv();
  db.members.set('8', { discord_id: '8', tag: 'Director', number: 1, full_name: 'Nejednoznačný Ředitel', assigned_at: '2022-01-01T00:00:00.000Z', active: 1 });
  const applicant = await loginCookie(env, READER_ROLES, { id: '8', nick: null });

  const session = await (await call(env, applicant, 'GET', '/api/promotions')).json();
  assert.equal(session.currentPositionName, 'Director', 'dvě pozice sdílí tag Director, takže se nedá vybrat jedna jednoznačně');

  await call(env, applicant, 'POST', '/api/promotions', { desiredPosition: 'Hospital Director' });
  assert.equal([...db.requests.values()][0].current_position, 'Director');
});

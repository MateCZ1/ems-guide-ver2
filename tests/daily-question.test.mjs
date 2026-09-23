import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const ALL_ACCESS_ROLE = '1539150568981794827';
const ROLES = ['555', ALL_ACCESS_ROLE];

const DATA = {
  categories: [{ key: 'basics', realm: 'field', title: 'Základy', topics: [{ id: 'basics/a', title: 'A' }, { id: 'basics/b', title: 'B' }] }],
  stats: {},
};
const BANK = [
  { id: 'dq-1', topicId: 'basics/a', topicTitle: 'A', question: 'Otázka 1?', options: ['a', 'b', 'c', 'd'], correctIndex: 0 },
  { id: 'dq-2', topicId: 'basics/b', topicTitle: 'B', question: 'Otázka 2?', options: ['a', 'b', 'c', 'd'], correctIndex: 1 },
  { id: 'dq-3', topicId: 'basics/a', topicTitle: 'A', question: 'Otázka 3?', options: ['a', 'b', 'c', 'd'], correctIndex: 2 },
];

function makeEnv() {
  const users = new Map();
  const statement = (sql, args) => ({
    async all() { return { results: [] }; },
    async first() {
      // These tests are about other features: every logged-in user already has a roster profile (see tests/profile-gate.test.mjs).
      if (sql.startsWith('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1')) return { x: 1 };
      if (sql.startsWith('SELECT * FROM users WHERE discord_id')) {
        // Snapshot first, then delay: parallel requests all see the same
        // pre-write state — the real-world race the conditional upsert has to survive.
        const row = users.get(args[0]);
        const snapshot = row ? { ...row } : null;
        await new Promise((resolve) => setTimeout(resolve, 5));
        return snapshot;
      }
      return null;
    },
    async run() {
      if (sql.startsWith('INSERT INTO users') && sql.includes('daily_bonus_last_date')) {
        // Mirrors the upsert's trailing WHERE: a second answer for the same day is a no-op.
        const existing = users.get(args[0]);
        if (existing && existing.daily_bonus_last_date === args[3]) return { meta: { changes: 0 } };
        users.set(args[0], {
          seen_secret_badges: null,
          ...(existing || {}), discord_id: args[0], username: args[1], display_name: args[2],
          daily_bonus_last_date: args[3], daily_bonus_streak: args[4], daily_bonus_best_streak: args[5],
          daily_bonus_correct_streak: args[6], daily_bonus_best_correct_streak: args[7],
          daily_bonus_monthly_best_streak: args[8], daily_bonus_monthly_best_month_key: args[9],
          daily_bonus_count: args[10], daily_bonus_correct_count: args[11], daily_bonus_last_correct: args[12],
        });
        return { meta: { changes: 1 } };
      }
      return { meta: { changes: 1 } };
    },
  });
  const db = {
    users,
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
      USER_DATA: { get: async (key) => (key === 'dailyquiz:bank' ? BANK : null) },
      ASSETS: { fetch: async () => new Response(`window.EMS_DATA = ${JSON.stringify(DATA)};`) },
    },
  };
}

async function loginCookie(env, roles, { id = '42' } = {}) {
  const start = await worker.fetch(new Request('https://ems.test/auth/login?next=%2F'), env);
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const stateCookie = start.headers.getSetCookie().find((v) => v.startsWith('ems_oauth_state=')).split(';')[0];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/api/oauth2/token')) return Response.json({ access_token: 'token' });
    if (url.endsWith('/users/@me')) return Response.json({ id, username: `tester${id}`, global_name: 'Tester' });
    if (url.includes('/guilds/999/member')) return Response.json({ roles, nick: null });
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

async function todaysQuestion(env, cookie) {
  const result = await (await call(env, cookie, 'GET', '/api/daily-question')).json();
  return { question: result.question, correctIndex: BANK.find((q) => q.id === result.question.id).correctIndex };
}

test('odpověď na jinou než dnešní otázku (třeba včerejší se známou odpovědí) server odmítne', async () => {
  const { env, db } = makeEnv();
  const cookie = await loginCookie(env, ROLES, { id: '1' });
  const { question } = await todaysQuestion(env, cookie);
  const other = BANK.find((q) => q.id !== question.id);

  const response = await call(env, cookie, 'POST', '/api/daily-question/answer', {
    dateKey: question.dateKey, questionId: other.id, selectedIndex: other.correctIndex,
  });
  assert.equal(response.status, 400);
  assert.equal(db.users.has('1'), false, 'nic se nezapsalo, série se nezměnila');
});

test('na dnešní otázku jde odpovědět jen jednou', async () => {
  const { env, db } = makeEnv();
  const cookie = await loginCookie(env, ROLES, { id: '2' });
  const { question, correctIndex } = await todaysQuestion(env, cookie);
  const body = { dateKey: question.dateKey, questionId: question.id, selectedIndex: correctIndex };

  const first = await (await call(env, cookie, 'POST', '/api/daily-question/answer', body)).json();
  assert.equal(first.alreadyAnswered, false);
  assert.equal(first.correct, true);

  const again = await (await call(env, cookie, 'POST', '/api/daily-question/answer', { ...body, selectedIndex: (correctIndex + 1) % 4 })).json();
  assert.equal(again.alreadyAnswered, true);
  assert.equal(db.users.get('2').daily_bonus_count, 1);
});

test('několik odpovědí odeslaných naráz se započítá jen jednou', async () => {
  const { env, db } = makeEnv();
  const cookie = await loginCookie(env, ROLES, { id: '3' });
  const { question } = await todaysQuestion(env, cookie);

  const results = await Promise.all([0, 1, 2, 3].map((selectedIndex) =>
    call(env, cookie, 'POST', '/api/daily-question/answer', { dateKey: question.dateKey, questionId: question.id, selectedIndex }).then((r) => r.json())
  ));
  assert.equal(results.filter((r) => r.alreadyAnswered === false).length, 1, 'jen jedna odpověď se opravdu zapsala');
  assert.equal(db.users.get('3').daily_bonus_count, 1);
  const winner = results.find((r) => r.alreadyAnswered === false);
  assert.ok(results.every((r) => r.correct === winner.correct), 'všechny odpovědi hlásí výsledek té jedné zapsané');
});

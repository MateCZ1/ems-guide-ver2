import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const ALL_ACCESS_ROLE = '1539150568981794827';
const ADMIN_ROLES = ['555', ALL_ACCESS_ROLE];
const READER_ROLES = ['555'];
const TOPICS = ['basics/a', 'basics/b', 'basics/c', 'basics/d', 'basics/e'];

function makeEnv() {
  const bank = [];
  TOPICS.forEach((topicId) => {
    for (let i = 0; i < 3; i += 1) bank.push({ id: `bank-${topicId}-${i}`, topic_id: topicId, text: `Otázka ${topicId} ${i}`, answer: 'odpověď' });
  });
  const tests = new Map();
  const questions = new Map();

  const statement = (sql, args) => ({
    async all() {
      if (sql.startsWith('SELECT id, text, answer FROM question_bank_items WHERE topic_id')) {
        return { results: bank.filter((q) => q.topic_id === args[0]) };
      }
      if (sql.startsWith('SELECT * FROM test_questions WHERE test_id')) {
        return { results: [...questions.values()].filter((q) => q.test_id === args[0]).sort((a, b) => a.position - b.position) };
      }
      return { results: [] };
    },
    async first() {
      // These tests are about other features: every logged-in user already has a roster profile (see tests/profile-gate.test.mjs).
      if (sql.startsWith('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1')) return { x: 1 };
      if (sql.startsWith('SELECT id FROM tests WHERE discord_id = ?1 AND status = ?2')) {
        const t = [...tests.values()].find((row) => row.discord_id === args[0] && row.status === args[1]);
        return t ? { id: t.id } : null;
      }
      if (sql.startsWith('SELECT id FROM tests WHERE id = ?1 AND discord_id = ?2')) {
        const t = tests.get(args[0]);
        return t && t.discord_id === args[1] ? { id: t.id } : null;
      }
      if (sql.startsWith('SELECT * FROM tests WHERE id = ?1 AND discord_id = ?2')) {
        const t = tests.get(args[0]);
        return t && t.discord_id === args[1] ? { ...t } : null;
      }
      if (sql.startsWith('SELECT id FROM test_questions WHERE id = ?1 AND test_id = ?2')) {
        const q = questions.get(args[0]);
        return q && q.test_id === args[1] ? { id: q.id } : null;
      }
      return null;
    },
    async run() {
      if (sql.startsWith('INSERT INTO tests')) {
        tests.set(args[0], { id: args[0], discord_id: args[1], user_name: args[2], source_topics: args[5], status: args[6], assigned_at: args[7] });
      } else if (sql.startsWith('INSERT INTO test_questions')) {
        // Mirrors the real schema: test_questions.id is a PRIMARY KEY.
        if (questions.has(args[0])) throw new Error('UNIQUE constraint failed: test_questions.id');
        questions.set(args[0], { id: args[0], test_id: args[1], position: args[2], type: args[3], text: args[4], answer: args[5], topic_id: args[6], marked_correct: null, submitted_answer: null });
      } else if (sql.startsWith('UPDATE test_questions SET submitted_answer')) {
        const q = questions.get(args[1]);
        if (q && q.test_id === args[2]) q.submitted_answer = args[0];
      } else if (sql.startsWith('UPDATE test_questions SET marked_correct')) {
        const q = questions.get(args[1]);
        if (q && q.test_id === args[2]) q.marked_correct = args[0];
      } else if (sql.startsWith('UPDATE tests SET status')) {
        const t = tests.get(args[2]);
        if (t) { t.status = args[0]; t.submitted_at = args[1]; }
      }
      return { meta: { changes: 1 } };
    },
  });
  const db = {
    bank, tests, questions,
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
      SESSION_TTL_HOURS: '8', SITE_URL: 'https://ems.test',
      DB: db,
      ASSETS: { fetch: async () => new Response('window.EMS_DATA = {"categories":[],"stats":{}};') },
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

test('dva testy ze stejných témat jdou zadat za sebou — otázky dostanou vlastní ID, ne ID z banky', async () => {
  const { env, db } = makeEnv();
  const admin = await loginCookie(env, ADMIN_ROLES, { id: '1' });

  const first = await call(env, admin, 'POST', '/api/admin/test/assign', { discordId: '10', userName: 'A', topicIds: TOPICS });
  assert.equal(first.status, 200);
  const second = await call(env, admin, 'POST', '/api/admin/test/assign', { discordId: '11', userName: 'B', topicIds: TOPICS });
  assert.equal(second.status, 200, '15 otázek v bance, 10 v testu — druhý test se s prvním určitě překrývá');

  const bankIds = new Set(db.bank.map((q) => q.id));
  const rowIds = [...db.questions.keys()];
  assert.equal(rowIds.length, 20);
  assert.equal(new Set(rowIds).size, 20);
  assert.ok(rowIds.every((rowId) => !bankIds.has(rowId)));
});

test('hromadné zadání stejných témat více lidem projde pro všechny', async () => {
  const { env } = makeEnv();
  const admin = await loginCookie(env, ADMIN_ROLES, { id: '1' });
  const response = await call(env, admin, 'POST', '/api/admin/test/assign/bulk', {
    users: [{ discordId: '20' }, { discordId: '21' }, { discordId: '22' }], topicIds: TOPICS,
  });
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.assigned, 3);
  assert.deepEqual(result.skipped, []);
});

test('odevzdání a známkování mění jen otázky svého vlastního testu', async () => {
  const { env, db } = makeEnv();
  const admin = await loginCookie(env, ADMIN_ROLES, { id: '1' });
  await call(env, admin, 'POST', '/api/admin/test/assign', { discordId: '30', topicIds: TOPICS });
  await call(env, admin, 'POST', '/api/admin/test/assign', { discordId: '31', topicIds: TOPICS });
  const [testA, testB] = [...db.tests.values()];
  const questionsOf = (testId) => [...db.questions.values()].filter((q) => q.test_id === testId);

  const student = await loginCookie(env, READER_ROLES, { id: '30' });
  const answers = Object.fromEntries(questionsOf(testA.id).map((q) => [q.id, 'moje odpověď']));
  const submit = await call(env, student, 'POST', '/api/test/submit', { answers });
  assert.equal(submit.status, 200);
  assert.ok(questionsOf(testA.id).every((q) => q.submitted_answer === 'moje odpověď'));
  assert.ok(questionsOf(testB.id).every((q) => q.submitted_answer === null));

  const target = questionsOf(testA.id)[0];
  const mark = await call(env, admin, 'POST', '/api/admin/test/mark', { discordId: '30', testId: testA.id, questionId: target.id, correct: true });
  assert.equal(mark.status, 200);
  assert.equal(db.questions.get(target.id).marked_correct, 1);
  assert.ok(questionsOf(testB.id).every((q) => q.marked_correct === null));
});

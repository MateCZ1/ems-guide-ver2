// Shared harness: runs the worker against a real SQLite database with every
// migration applied (node:sqlite behind a tiny D1 adapter), with Discord stubbed.
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../../_worker.js';

export const SUPER_ADMIN_ROLE = '1539518101597462669';
export const ALL_ACCESS_ROLE = '1539150568981794827';
export const READER = ['555'];
export const ADMIN = ['555', ALL_ACCESS_ROLE];
export const SUPER = ['555', SUPER_ADMIN_ROLE];

export function d1(db) {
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
export const GUILD = [
  { user: { id: '100', username: 'emily' }, nick: '[Head] Emily Admin', roles: ['555', ALL_ACCESS_ROLE] },
  { user: { id: '101', username: 'ben' }, nick: '[Director] Ben Super', roles: ['555', SUPER_ADMIN_ROLE] },
  { user: { id: '2', username: 'diego' }, nick: '[EMT] Diego Ramirez', roles: ['555'] },
  { user: { id: '3', username: 'chief' }, nick: '[PM] Carla Chief', roles: ['555'] },
  { user: { id: '4', username: 'outsider' }, nick: '[EMT] Olga Outsider', roles: ['555'] },
];

export function makeEnv() {
  const db = new DatabaseSync(':memory:');
  for (const file of fs.readdirSync(new URL('../../migrations', import.meta.url)).sort()) {
    db.exec(fs.readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8'));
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
export function discordFetch(sent, extra) {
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
      { id: '1500000000000000070', name: 'SAMS', position: 1, managed: false },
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
      sent.push({ channel: posted[1], content: body.content, mentions: body.allowed_mentions?.users || [], roles: body.allowed_mentions?.roles || [], parse: body.allowed_mentions?.parse || [], components: body.components || null });
      return Response.json({ id: `m${sent.length}` });
    }
    const roleChange = url.match(/\/guilds\/([^/]+)\/members\/([^/]+)\/roles\/([^/]+)$/);
    if (roleChange && (init?.method === 'PUT' || init?.method === 'DELETE')) {
      sent.push({ roleChange: { guild: roleChange[1], member: roleChange[2], role: roleChange[3], add: init.method === 'PUT' } });
      return new Response(null, { status: 204 });
    }
    const edited = url.match(/\/channels\/([^/]+)\/messages\/([^/]+)$/);
    if (edited && init?.method === 'PATCH') {
      const body = JSON.parse(init.body);
      sent.push({ channel: edited[1], edit: edited[2], content: body.content, components: body.components });
      return Response.json({ id: edited[2] });
    }
    throw new Error(`Unexpected request: ${url}`);
  };
}

export async function login(ctx, id, roles) {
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

// a call report / medical report needs a price ("Zaznamenat cenu"): tests that aren't about prices
// save records without saying one and get a test price-list item (send `price: null` to send none)
const PRICED = { '/api/call-reports': 'answers', '/api/medical-records': '' };
function withPrice(ctx, path, body) {
  if (!body || !(path in PRICED)) return body;
  const holder = PRICED[path] ? body[PRICED[path]] || {} : body;
  if ('price' in holder) return body;
  const at = '2026-01-01T00:00:00.000Z';
  ctx.db.prepare("INSERT OR IGNORE INTO price_sections (id, name, sort_order, created_at) VALUES ('ps-test', 'Test', 0, ?)").run(at);
  ctx.db.prepare("INSERT OR IGNORE INTO price_items (id, section_id, name, price, sort_order, updated_at) VALUES ('pi-test', 'ps-test', 'Ošetření (test)', 100, 0, ?)").run(at);
  const price = { items: [{ id: 'pi-test', qty: 1 }], agency: '' };
  return PRICED[path] ? { ...body, answers: { ...holder, price } } : { ...body, price };
}

export async function call(ctx, cookie, method, path, body) {
  if (method === 'POST') body = withPrice(ctx, path, body);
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

export async function cron(ctx, when, expression = '0 * * * *') {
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

export const pragueToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date());
export const shift = (ymd, days) => { const d = new Date(`${ymd}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
export const notificationsOf = (ctx, id) => ctx.db.prepare('SELECT kind, message, link FROM notifications WHERE discord_id = ? ORDER BY created_at').all(id);


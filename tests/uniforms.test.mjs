import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';

const SUPER_ADMIN_ROLE = '1539518101597462669';
const ALL_ACCESS_ROLE = '1539150568981794827';
const SUPER_ADMIN_ROLES = ['555', SUPER_ADMIN_ROLE];
const PLAIN_ADMIN_ROLES = ['555', ALL_ACCESS_ROLE];
const READER_ROLES = ['555'];

const SEED_POSITIONS = [
  { id: 'emt', name: 'EMT', tag: 'EMT', sort_order: 110 },
  { id: 'paramedic', name: 'Paramedic', tag: 'PM', sort_order: 90 },
  { id: 'hospital-director', name: 'Hospital Director', tag: 'Director', sort_order: 10 },
  { id: 'deputy-director', name: 'Deputy Director', tag: 'Director', sort_order: 20 },
];

function makeEnv() {
  const members = new Map();
  const uniforms = new Map();
  const ranks = new Set(); // `${uniformId}|${tag}`
  const images = new Map();
  const r2Objects = new Map();

  const tagsOf = (uniformId) => [...ranks].filter((key) => key.startsWith(`${uniformId}|`)).map((key) => key.split('|')[1]);
  const statement = (sql, args) => ({
    async all() {
      if (sql.includes('FROM roster_positions')) return { results: [...SEED_POSITIONS].sort((a, b) => a.sort_order - b.sort_order) };
      if (sql.startsWith('SELECT id, title, variant, body_female, body_male, parts_female, parts_male, updated_by_name, updated_at FROM uniforms')) {
        return { results: [...uniforms.values()] };
      }
      if (sql.includes('FROM uniforms u JOIN uniform_ranks r')) {
        return { results: [...uniforms.values()].filter((u) => tagsOf(u.id).includes(args[0])) };
      }
      if (sql.startsWith('SELECT uniform_id, tag FROM uniform_ranks')) {
        return { results: [...ranks].map((key) => { const [uniform_id, tag] = key.split('|'); return { uniform_id, tag }; }) };
      }
      if (sql.startsWith('SELECT id, uniform_id, gender, filename, content_type FROM uniform_images')) return { results: [...images.values()] };
      if (sql.startsWith('SELECT r2_key FROM uniform_images WHERE uniform_id')) return { results: [...images.values()].filter((i) => i.uniform_id === args[0]) };
      return { results: [] };
    },
    async first() {
      // These tests are about other features: every logged-in user already has a roster profile (see tests/profile-gate.test.mjs).
      if (sql.startsWith('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1')) return { x: 1 };
      if (sql.startsWith('SELECT tag FROM roster_members WHERE discord_id')) {
        const m = members.get(args[0]);
        return m && m.active ? { tag: m.tag } : null;
      }
      if (sql.startsWith('SELECT 1 AS x FROM uniform_ranks')) return ranks.has(`${args[0]}|${args[1]}`) ? { x: 1 } : null;
      if (sql.startsWith('SELECT id, department_id FROM uniforms WHERE id')) return uniforms.has(args[0]) ? { id: args[0], department_id: null } : null;
      if (sql.startsWith('SELECT department_id FROM uniforms WHERE id')) return uniforms.has(args[0]) ? { department_id: null } : null;
      if (sql.startsWith('SELECT title FROM uniforms WHERE id')) return uniforms.has(args[0]) ? { title: uniforms.get(args[0]).title } : null;
      if (sql.startsWith('SELECT MAX(sort_order) AS m FROM uniforms')) return { m: Math.max(0, ...[...uniforms.values()].map((u) => u.sort_order)) };
      if (sql.startsWith('SELECT uniform_id, filename, content_type, r2_key FROM uniform_images')) return images.get(args[0]) || null;
      if (sql.startsWith('SELECT filename, r2_key, uniform_id FROM uniform_images')) return images.get(args[0]) || null;
      if (sql.startsWith('SELECT COUNT(*) AS n FROM uniform_images WHERE uniform_id')) return { n: [...images.values()].filter((i) => i.uniform_id === args[0] && i.gender === args[1]).length };
      return null;
    },
    async run() {
      if (sql.startsWith('INSERT INTO uniforms')) {
        uniforms.set(args[0], { id: args[0], title: args[1], variant: args[2], body_female: args[3], body_male: args[4], sort_order: args[5], updated_by_name: args[7], updated_at: args[8], parts_female: args[9], parts_male: args[10] });
      } else if (sql.startsWith('UPDATE uniforms SET')) {
        Object.assign(uniforms.get(args[0]), { title: args[1], variant: args[2], body_female: args[3], body_male: args[4], updated_by_name: args[6], updated_at: args[7], parts_female: args[8], parts_male: args[9] });
      } else if (sql.startsWith('DELETE FROM uniforms WHERE id')) {
        uniforms.delete(args[0]);
      } else if (sql.startsWith('DELETE FROM uniform_ranks WHERE uniform_id')) {
        tagsOf(args[0]).forEach((tag) => ranks.delete(`${args[0]}|${tag}`));
      } else if (sql.startsWith('INSERT INTO uniform_ranks')) {
        ranks.add(`${args[0]}|${args[1]}`);
      } else if (sql.startsWith('INSERT INTO uniform_images')) {
        images.set(args[0], { id: args[0], uniform_id: args[1], gender: args[2], filename: args[3], content_type: args[4], size: args[5], r2_key: args[6] });
      } else if (sql.startsWith('DELETE FROM uniform_images WHERE uniform_id')) {
        [...images.keys()].forEach((key) => { if (images.get(key).uniform_id === args[0]) images.delete(key); });
      } else if (sql.startsWith('DELETE FROM uniform_images WHERE id')) {
        images.delete(args[0]);
      }
      return { meta: { changes: 1 } };
    },
  });
  const db = {
    members, uniforms, ranks, images, tagsOf,
    prepare(sql) {
      return { ...statement(sql, []), bind: (...args) => statement(sql, args) };
    },
    async batch(statements) {
      const results = [];
      for (const s of statements) results.push(await s.run());
      return results;
    },
  };
  const DEPT_FILES = {
    async put(key, body, options) { r2Objects.set(key, { body, contentType: options?.httpMetadata?.contentType }); },
    async get(key) { const e = r2Objects.get(key); return e ? { body: e.body } : null; },
    async delete(key) { r2Objects.delete(key); },
  };
  return {
    db, r2Objects,
    env: {
      DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'secret', DISCORD_GUILD_ID: '999',
      DISCORD_REQUIRED_ROLE_ID: '555', SESSION_SECRET: 'long-test-secret-at-least-thirty-two-characters',
      SESSION_TTL_HOURS: '8', SITE_URL: 'https://ems.test',
      DB: db, DEPT_FILES,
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

function uploadImage(env, cookie, uniformId, { filename = 'foto.png', type = 'image/png', gender = 'male' } = {}) {
  const form = new FormData();
  form.append('uniformId', uniformId);
  if (gender !== null) form.append('gender', gender);
  form.append('file', new File([new Uint8Array([1, 2, 3])], filename, { type }));
  return worker.fetch(new Request('https://ems.test/api/uniforms/images', { method: 'POST', headers: { Cookie: cookie }, body: form }), env);
}

function member(db, discordId, tag) {
  db.members.set(discordId, { discord_id: discordId, tag, active: 1 });
}

async function seedTwoUniforms(env) {
  const admin = await loginCookie(env, SUPER_ADMIN_ROLES, { id: 'admin' });
  const emt = await (await call(env, admin, 'POST', '/api/uniforms', { title: 'EMT uniforma', variant: 'Letní', bodyFemale: '- **Tričko:** 188', bodyMale: '- **Tričko:** 250', tags: ['EMT'] })).json();
  const pm = await (await call(env, admin, 'POST', '/api/uniforms', { title: 'Paramedic uniforma', bodyMale: '- **Bunda:** 300', tags: ['PM', 'Director'] })).json();
  return { admin, emtId: emt.id, pmId: pm.id };
}

test('člen vidí jen oblečení své hodnosti a nedozví se, pro jaké další hodnosti existuje', async () => {
  const { env, db } = makeEnv();
  const { admin, emtId, pmId } = await seedTwoUniforms(env);
  await uploadImage(env, admin, emtId);
  await uploadImage(env, admin, pmId);

  member(db, '1', 'EMT');
  const emtMember = await loginCookie(env, READER_ROLES, { id: '1' });
  const view = await (await call(env, emtMember, 'GET', '/api/uniforms')).json();
  assert.equal(view.myTag, 'EMT');
  assert.equal(view.canManage, false);
  assert.deepEqual(view.uniforms.map((u) => u.title), ['EMT uniforma']);
  assert.equal(view.uniforms[0].male.images.length, 1);
  assert.equal(view.uniforms[0].female.images.length, 0);
  assert.equal('tags' in view.uniforms[0], false, 'člen nevidí seznam hodností u oblečení');
  assert.deepEqual(view.ranks, []);
  assert.equal(JSON.stringify(view).includes('Paramedic'), false, 'o oblečení cizí hodnosti se člen nic nedozví');
});

test('člen bez volačky nevidí žádné oblečení', async () => {
  const { env } = makeEnv();
  await seedTwoUniforms(env);
  const nobody = await loginCookie(env, READER_ROLES, { id: '2' });
  const view = await (await call(env, nobody, 'GET', '/api/uniforms')).json();
  assert.equal(view.myTag, null);
  assert.deepEqual(view.uniforms, []);
});

test('po povýšení člověk hned vidí oblečení nové hodnosti — hodnost se čte živě z rosteru', async () => {
  const { env, db } = makeEnv();
  await seedTwoUniforms(env);
  member(db, '3', 'EMT');
  const cookie = await loginCookie(env, READER_ROLES, { id: '3' });
  assert.deepEqual((await (await call(env, cookie, 'GET', '/api/uniforms')).json()).uniforms.map((u) => u.title), ['EMT uniforma']);

  db.members.get('3').tag = 'PM';
  assert.deepEqual((await (await call(env, cookie, 'GET', '/api/uniforms')).json()).uniforms.map((u) => u.title), ['Paramedic uniforma']);
});

test('admin i superadmin vidí všechno včetně hodností a seznamu hodností pro editor', async () => {
  const { env } = makeEnv();
  await seedTwoUniforms(env);
  for (const roles of [PLAIN_ADMIN_ROLES, SUPER_ADMIN_ROLES]) {
    const cookie = await loginCookie(env, roles, { id: `a-${roles.length}` });
    const view = await (await call(env, cookie, 'GET', '/api/uniforms')).json();
    assert.equal(view.canManage, true);
    assert.equal(view.uniforms.length, 2);
    assert.deepEqual(view.uniforms.find((u) => u.title === 'Paramedic uniforma').tags.sort(), ['Director', 'PM']);
    assert.deepEqual(view.ranks.map((r) => r.tag), ['Director', 'PM', 'EMT']);
    assert.deepEqual(view.ranks.find((r) => r.tag === 'Director').names, ['Hospital Director', 'Deputy Director']);
  }
});

test('přidávat, upravovat a mazat smí jen admin; hodnosti se validují', async () => {
  const { env, db } = makeEnv();
  const { emtId } = await seedTwoUniforms(env);
  member(db, '4', 'EMT');
  const reader = await loginCookie(env, READER_ROLES, { id: '4' });
  assert.equal((await call(env, reader, 'POST', '/api/uniforms', { title: 'X', tags: ['EMT'] })).status, 403);
  assert.equal((await call(env, reader, 'DELETE', '/api/uniforms', { id: emtId })).status, 403);
  assert.equal((await uploadImage(env, reader, emtId)).status, 403);

  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: '5' });
  assert.equal((await call(env, admin, 'POST', '/api/uniforms', { title: 'Bez hodnosti', tags: [] })).status, 400);
  assert.equal((await call(env, admin, 'POST', '/api/uniforms', { title: 'Cizí', tags: ['NEEXISTUJE'] })).status, 400);
  assert.equal((await call(env, admin, 'POST', '/api/uniforms', { title: '', tags: ['EMT'] })).status, 400);

  const edited = await call(env, admin, 'POST', '/api/uniforms', { id: emtId, title: 'EMT uniforma (nová)', variant: 'Zimní', body: 'text', tags: ['EMT', 'PM'] });
  assert.equal(edited.status, 200);
  assert.equal(db.uniforms.get(emtId).title, 'EMT uniforma (nová)');
  assert.deepEqual(db.tagsOf(emtId).sort(), ['EMT', 'PM'], 'úprava nahradí seznam hodností');
});

test('obrázek oblečení stáhne jen člen dané hodnosti nebo admin; nahrát jde jen obrázek', async () => {
  const { env, db } = makeEnv();
  const { admin, emtId } = await seedTwoUniforms(env);
  const uploaded = await (await uploadImage(env, admin, emtId)).json();
  assert.equal((await uploadImage(env, admin, emtId, { filename: 'navod.pdf', type: 'application/pdf' })).status, 400);

  member(db, '6', 'EMT');
  member(db, '7', 'PM');
  const emtMember = await loginCookie(env, READER_ROLES, { id: '6' });
  const pmMember = await loginCookie(env, READER_ROLES, { id: '7' });
  assert.equal((await call(env, emtMember, 'GET', `/api/uniforms/images?id=${uploaded.id}`)).status, 200);
  assert.equal((await call(env, pmMember, 'GET', `/api/uniforms/images?id=${uploaded.id}`)).status, 403);
  assert.equal((await call(env, admin, 'GET', `/api/uniforms/images?id=${uploaded.id}`)).status, 200);
});

test('smazání oblečení odstraní i jeho hodnosti, obrázky a soubory v R2', async () => {
  const { env, db, r2Objects } = makeEnv();
  const { admin, emtId, pmId } = await seedTwoUniforms(env);
  await uploadImage(env, admin, emtId, { gender: 'male' });
  await uploadImage(env, admin, emtId, { gender: 'female' });
  await uploadImage(env, admin, pmId);
  assert.equal(r2Objects.size, 3);

  assert.equal((await call(env, admin, 'DELETE', '/api/uniforms', { id: emtId })).status, 200);
  assert.equal(db.uniforms.has(emtId), false);
  assert.deepEqual(db.tagsOf(emtId), []);
  assert.equal([...db.images.values()].filter((i) => i.uniform_id === emtId).length, 0);
  assert.equal(r2Objects.size, 1);
  assert.ok([...r2Objects.keys()][0].startsWith(`uniforms/${pmId}/`));
});

test('každé oblečení má zvlášť popis i obrázky pro ženy a pro muže', async () => {
  const { env, db } = makeEnv();
  const { admin, emtId } = await seedTwoUniforms(env);
  assert.equal((await uploadImage(env, admin, emtId, { filename: 'zena.png', gender: 'female' })).status, 200);
  assert.equal((await uploadImage(env, admin, emtId, { filename: 'muz-predek.png', gender: 'male' })).status, 200);
  assert.equal((await uploadImage(env, admin, emtId, { filename: 'muz-zada.png', gender: 'male' })).status, 409, 'na každé straně je jen jeden obrázek');
  assert.equal((await uploadImage(env, admin, emtId, { filename: 'bez.png', gender: null })).status, 400, 'bez určení ženy/muži se obrázek nenahraje');
  assert.equal((await uploadImage(env, admin, emtId, { filename: 'jine.png', gender: 'other' })).status, 400);

  member(db, '8', 'EMT');
  const cookie = await loginCookie(env, READER_ROLES, { id: '8' });
  const [uniform] = (await (await call(env, cookie, 'GET', '/api/uniforms')).json()).uniforms;
  assert.equal(uniform.female.body, '- **Tričko:** 188');
  assert.equal(uniform.male.body, '- **Tričko:** 250');
  assert.deepEqual(uniform.female.images.map((i) => i.filename), ['zena.png']);
  assert.deepEqual(uniform.male.images.map((i) => i.filename), ['muz-predek.png']);

  const edited = await call(env, admin, 'POST', '/api/uniforms', { id: emtId, title: 'EMT uniforma', bodyFemale: 'jen ženy', bodyMale: '', tags: ['EMT'] });
  assert.equal(edited.status, 200);
  assert.equal(db.uniforms.get(emtId).body_female, 'jen ženy');
  assert.equal(db.uniforms.get(emtId).body_male, '', 'jedna strana smí zůstat prázdná');
});

test('každá strana má FiveM části: model a víc textur; nesmysly se zahodí', async () => {
  const { env } = makeEnv();
  const admin = await loginCookie(env, PLAIN_ADMIN_ROLES, { id: 'parts-admin' });
  const saved = await (await call(env, admin, 'POST', '/api/uniforms', {
    title: 'Služební', tags: ['PM'],
    partsFemale: [{ label: 'Jackets', model: '250', textures: ['0', '3', '3', 'x7'] }, { label: 'Shoes', model: '', textures: [] }, { label: '', model: '5' }],
    partsMale: [{ label: 'Legs', model: '96a', textures: [2] }],
  })).json();
  assert.equal(saved.ok, true);
  const view = await (await call(env, admin, 'GET', '/api/uniforms')).json();
  const uniform = view.uniforms.find((u) => u.id === saved.id);
  assert.deepEqual(uniform.female.parts, [{ label: 'Jackets', model: '250', textures: ['0', '3', '7'] }, { label: 'Shoes', model: '', textures: [] }]);
  assert.deepEqual(uniform.male.parts, [{ label: 'Legs', model: '96', textures: ['2'] }]);
});

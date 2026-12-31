import { readFileSync } from 'node:fs';
// Vzhled webu (Liquid Glass A/B/C): volba se ukládá zaměstnanci na server.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

test('vzhled: výchozí podle systému, uloží se A/B/C, neznámá hodnota = podle systému', async () => {
  const ctx = makeEnv();
  const diego = await login(ctx, '2', READER);
  assert.equal((await call(ctx, diego, 'GET', '/api/look')).body.look, 'auto');
  assert.equal((await call(ctx, diego, 'POST', '/api/look', { look: 'c' })).body.look, 'c');
  assert.equal((await call(ctx, diego, 'GET', '/api/look')).body.look, 'c');
  assert.equal(ctx.db.prepare("SELECT look FROM users WHERE discord_id = '2'").get().look, 'c');
  assert.equal((await call(ctx, diego, 'POST', '/api/look', { look: 'neon' })).body.look, 'auto');
  assert.equal(ctx.db.prepare("SELECT look FROM users WHERE discord_id = '2'").get().look, null);
  // the intranet themes are saved the same way
  assert.equal((await call(ctx, diego, 'POST', '/api/look', { look: 'coast' })).body.look, 'coast');
  assert.equal((await call(ctx, diego, 'GET', '/api/look')).body.look, 'coast');
  // only for logged-in people
  const anonymous = await worker.fetch(new Request('https://ems.test/api/look'), ctx.env, { waitUntil() {} });
  assert.equal(anonymous.status, 401);
});

test('vzhled: look.js, glass.css a glass.js jsou veřejné (i pro veřejný web)', async () => {
  const ctx = makeEnv();
  for (const path of ['/look.js', '/glass.css', '/glass.js']) {
    const response = await worker.fetch(new Request(`https://ems.test${path}`), ctx.env, { waitUntil() {} });
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('Cache-Control'), 'public, no-cache');
  }
});

test('motivy intranetu: každý motiv z nabídky má v skins.css své barvy', () => {
  const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
  const ids = [...read('skins.js').matchAll(/^    (\w+): \['/gm)].map((m) => m[1]);
  assert.equal(ids.length, 6);
  const server = read('_worker.js').match(/const LOOKS = new Set\(\[(.*)\]\)/)[1];
  for (const id of ids) {
    assert.ok(read('skins.css').includes(`[data-skin="${id}"][data-look] {`), id);
    assert.ok(server.includes(`'${id}'`), `server neuloží ${id}`);
  }
  assert.match(read('index.html'), /skins\.js[\s\S]*skins-layout\.css[\s\S]*skins\.css/);
});

test('the sectioned menu still reaches every page', async () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const menu = app.slice(app.indexOf('function intranetNavHtml'), app.indexOf('const ADMIN_GROUP_ICONS'));
  for (const route of ['me', 'requests', 'mytests', 'costs', 'badges', 'bookmarks', 'notes', 'calls', 'meds', 'pricing', 'vehicles', 'xabcde', 'als', 'runs', 'records', 'patients', 'sales', 'staff', 'calendar', 'board', 'rules', 'uniforms', 'newsroom', 'library', 'practice', 'kurz', 'scenarios', 'sources']) {
    assert.ok(menu.includes(`link('${route}'`), route);
  }
  assert.match(menu, /departmentsNavHtml\(\)/);
});

test('the heartbeat line is drawn by a registered property the mask actually reads', () => {
  const css = readFileSync(new URL('../skins-layout.css', import.meta.url), 'utf8');
  assert.match(css, /@property --head \{/);
  assert.match(css, /\.ecg \.sweep \{[^}]*var\(--head\)/);
});

test('every Christmas picture season.js asks for is served', () => {
  const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
  for (const [file] of read('season.js').matchAll(/\/assets\/xmas-[a-z-]+\.webp/g)) assert.ok(read('_worker.js').includes(`'${file}'`), file);
});

test('text on an accent fill never uses the translucent --bg-deep, and no form relies on an inline handler', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /(^|[{;] *)color: var\(--bg-deep\)|border: solid var\(--bg-deep\)/m);
  assert.doesNotMatch(readFileSync(new URL('../app.js', import.meta.url), 'utf8'), /\son[a-z]+="return false"/);
});

test('Přehled správy lists what is still empty after a fresh start', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '101', SUPER);
  const { body } = await call(ctx, admin, 'GET', '/api/admin/dashboard');
  assert.ok(body.setup.some((item) => item.link === 'settings/pricing'), JSON.stringify(body.setup));
});

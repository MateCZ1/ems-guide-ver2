// Ošetření složek: zápis z kalkulačky, ceny z ceníku na serveru, materiál = % z ceny.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

function priceList(ctx) {
  ctx.db.prepare("INSERT INTO price_sections (id, name, sort_order, created_at) VALUES ('s1', 'Ošetření', 0, '2026-01-01')").run();
  const item = ctx.db.prepare("INSERT INTO price_items (id, section_id, name, price, sort_order, updated_at) VALUES (?, 's1', ?, ?, 0, '2026-01-01')");
  item.run('i1', 'Podání fyziologického roztoku', 250);
  item.run('i2', 'Sešití rány', 700);
}

test('ošetření složky: cena z ceníku (ne z prohlížeče), materiál 50 %, složka platí 0; vedení vidí souhrn po složkách', async () => {
  const ctx = makeEnv();
  priceList(ctx);
  const diego = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  const options = (await call(ctx, diego, 'GET', '/api/agency-treatments')).body;
  assert.equal(options.percent, 50);
  assert.ok(options.agencies.some((agency) => agency.key === 'safr'));

  assert.equal((await call(ctx, diego, 'POST', '/api/agency-treatments', { agency: 'safr', patientName: 'Jakub Bezejména', items: [] })).status, 400, 'bez úkonů ne');
  assert.equal((await call(ctx, diego, 'POST', '/api/agency-treatments', { agency: 'nope', patientName: 'Jakub Bezejména', items: [{ id: 'i1', qty: 1 }] })).status, 400, 'neznámá složka');
  const made = await call(ctx, diego, 'POST', '/api/agency-treatments', { agency: 'safr', patientName: 'Jakub Bezejména', patientBadge: '1234', items: [{ id: 'i1', qty: 1, price: 1 }, { id: 'i2', qty: 2 }] });
  assert.equal(made.status, 200, JSON.stringify(made.body));
  assert.equal(made.body.total, 250 + 2 * 700, 'ceny z ceníku, ne z požadavku');
  assert.equal(made.body.material, 825);

  const overview = (await call(ctx, admin, 'GET', '/api/admin/agency-treatments')).body;
  assert.equal(overview.totals.material, 825);
  assert.equal(overview.byAgency[0].label, 'SAFR');
  assert.equal(overview.items[0].treatedBy, 'EMT-1 Diego Ramirez');
  assert.equal((await call(ctx, diego, 'GET', '/api/admin/agency-treatments')).status, 403);

  // the percent: super admin only; older records keep theirs
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/agency-treatments/settings', { percent: 40 })).status, 403);
  const superAdmin = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, superAdmin, 'POST', '/api/admin/agency-treatments/settings', { percent: 40 })).status, 200);
  const second = (await call(ctx, diego, 'POST', '/api/agency-treatments', { agency: 'gov', patientName: 'Guvernér', items: [{ id: 'i2', qty: 1 }] })).body;
  assert.equal(second.material, 280);
  assert.equal(ctx.db.prepare("SELECT material FROM agency_treatments WHERE id = ?").get(made.body.id).material, 825);

  // agencies: leadership edits the list; a removed one is archived
  const agencies = overview.settings.agencies.filter((agency) => agency.key !== 'safr').concat([{ label: 'DOJ' }]);
  const saved = (await call(ctx, admin, 'POST', '/api/admin/agency-treatments/settings', { agencies })).body;
  assert.ok(saved.settings.agencies.some((agency) => agency.label === 'DOJ' && agency.active));
  assert.equal(saved.settings.agencies.find((agency) => agency.key === 'safr').active, false);
  assert.ok(!(await call(ctx, diego, 'GET', '/api/agency-treatments')).body.agencies.some((agency) => agency.key === 'safr'));

  // deleting: own within 24 h, otherwise leadership
  const carla = await login(ctx, '3', READER);
  assert.equal((await call(ctx, carla, 'DELETE', '/api/agency-treatments', { id: made.body.id })).status, 403, 'cizí ne');
  assert.equal((await call(ctx, diego, 'DELETE', '/api/agency-treatments', { id: made.body.id })).status, 200);
  ctx.db.prepare("UPDATE agency_treatments SET created_at = '2026-01-01T00:00:00.000Z' WHERE id = ?").run(second.id);
  assert.equal((await call(ctx, diego, 'DELETE', '/api/agency-treatments', { id: second.id })).status, 403, 'po 24 h jen vedení');
  assert.equal((await call(ctx, admin, 'DELETE', '/api/agency-treatments', { id: second.id })).status, 200);
});

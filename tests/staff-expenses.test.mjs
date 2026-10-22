// Náklady zaměstnanců: zapíše zaměstnanec (oprava, tankování), schválí vedení,
// po proplacení vládou se vyplatí a zapíše do Financí.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call, pragueToday } from './support/real-worker.mjs';

function vehicle(ctx) {
  ctx.db.prepare("INSERT INTO vehicles (id, callsign, model, kind, status, created_at, updated_at) VALUES ('v1', 'MED-4', 'Ambulance', 'ambulance', 'active', '2026-01-01', '2026-01-01')").run();
}

test('zaměstnanec zapíše náklad, vedení schválí, po proplacení vládou vyplatí → výdaj ve Financích', async () => {
  const ctx = makeEnv();
  vehicle(ctx);
  const diego = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, diego, 'POST', '/api/staff-expenses', { kind: 'license', amount: 500, spentOn: pragueToday() })).status, 400, 'průkaz zapisuje vedení');
  assert.equal((await call(ctx, diego, 'POST', '/api/staff-expenses', { kind: 'fuel', amount: 120, spentOn: pragueToday() })).status, 400, 'bez vozidla ne');
  assert.equal((await call(ctx, diego, 'POST', '/api/staff-expenses', { kind: 'repair', vehicleId: 'v1', amount: 800, spentOn: pragueToday() })).status, 400, 'oprava potřebuje popis');
  const fuel = (await call(ctx, diego, 'POST', '/api/staff-expenses', { kind: 'fuel', vehicleId: 'v1', amount: 120, spentOn: pragueToday() })).body.id;
  const repair = (await call(ctx, diego, 'POST', '/api/staff-expenses', { kind: 'repair', vehicleId: 'v1', amount: 800, spentOn: pragueToday(), note: 'výměna pneumatiky' })).body.id;
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '100' AND message LIKE '%čeká na schválení%'").get());
  assert.equal((await call(ctx, diego, 'GET', '/api/admin/staff-expenses')).status, 403);

  let mine = (await call(ctx, diego, 'GET', '/api/staff-expenses')).body;
  assert.equal(mine.totals.waiting, 920);
  assert.equal(mine.items.find((item) => item.id === repair).vehicle, 'MED-4 (Ambulance)');

  assert.equal((await call(ctx, admin, 'POST', '/api/admin/staff-expenses/review', { ids: [repair], decision: 'reject' })).status, 400, 'zamítnutí s důvodem');
  await call(ctx, admin, 'POST', '/api/admin/staff-expenses/review', { ids: [fuel, repair], decision: 'approve' });
  mine = (await call(ctx, diego, 'GET', '/api/staff-expenses')).body;
  assert.equal(mine.totals.onTheWay, 920);
  assert.equal((await call(ctx, diego, 'POST', '/api/staff-expenses', { id: fuel, kind: 'fuel', vehicleId: 'v1', amount: 999, spentOn: pragueToday() })).status, 400, 'schválený už neupraví');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/staff-expenses/payout', { discordId: '2' })).status, 400, 'před proplacením vládou ne');

  await call(ctx, admin, 'POST', '/api/admin/staff-expenses/reimbursed', { ids: [fuel, repair] });
  const paid = await call(ctx, admin, 'POST', '/api/admin/staff-expenses/payout', { discordId: '2' });
  assert.equal(paid.status, 200);
  assert.equal(paid.body.total, 920);
  const finance = ctx.db.prepare('SELECT * FROM expenses WHERE id = ?').get(paid.body.expenseId);
  assert.equal(finance.amount, 920);
  assert.equal(finance.category, 'reimbursement');
  assert.equal(finance.recipient_id, '2');
  mine = (await call(ctx, diego, 'GET', '/api/staff-expenses')).body;
  assert.equal(mine.totals.paid, 920);
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '2' AND message LIKE '%vyplaceny%'").get());

  // deleting the payout in Finance (super admin only) puts the costs back "to pay"
  assert.equal((await call(ctx, admin, 'DELETE', '/api/admin/expenses', { id: paid.body.expenseId })).status, 403);
  const superAdmin = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, superAdmin, 'DELETE', '/api/admin/expenses', { id: paid.body.expenseId })).status, 200);
  assert.equal((await call(ctx, diego, 'GET', '/api/staff-expenses')).body.totals.toPay, 920);
});

test('vedení zapíše průkaz za člověka (dostane ho zpátky) nebo za nemocnici (rovnou výdaj z kasy)', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const forPerson = await call(ctx, admin, 'POST', '/api/admin/staff-expenses', { discordId: '3', kind: 'license', amount: 5000, spentOn: pragueToday(), note: 'pilotní průkaz' });
  assert.equal(forPerson.status, 200);
  const hospital = await call(ctx, admin, 'POST', '/api/admin/staff-expenses', { kind: 'license', amount: 4000, spentOn: pragueToday() });
  assert.equal(hospital.status, 200);
  const items = (await call(ctx, admin, 'GET', '/api/admin/staff-expenses')).body.items;
  assert.equal(items.find((item) => item.id === forPerson.body.id).status, 'approved');
  assert.equal(items.find((item) => item.id === hospital.body.id).hospital, true);
  assert.equal(ctx.db.prepare("SELECT COUNT(*) AS n FROM expenses WHERE category = 'license'").get().n, 1, 'jen ten z kasy jde rovnou do Financí');
  const carla = await login(ctx, '3', READER);
  assert.equal((await call(ctx, carla, 'GET', '/api/staff-expenses')).body.totals.onTheWay, 5000);
  // the hospital's own cost is never "to pay" to anyone
  await call(ctx, admin, 'POST', '/api/admin/staff-expenses/reimbursed', { ids: [hospital.body.id] });
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/staff-expenses', { id: hospital.body.id }, )).status, 400);
  assert.equal((await call(ctx, admin, 'DELETE', '/api/admin/staff-expenses', { id: hospital.body.id })).status, 200);
  assert.equal(ctx.db.prepare("SELECT COUNT(*) AS n FROM expenses WHERE category = 'license'").get().n, 0, 'smazání vezme i výdaj z kasy');
});

test('kategorie nákladů upravuje super admin na webu: nová jde zapsat, vyřazená se nenabízí, ale staré náklady si název drží', async () => {
  const ctx = makeEnv();
  vehicle(ctx);
  const diego = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  const superAdmin = await login(ctx, '101', SUPER);
  const fuel = (await call(ctx, diego, 'POST', '/api/staff-expenses', { kind: 'fuel', vehicleId: 'v1', amount: 100, spentOn: pragueToday() })).body.id;
  const kinds = (await call(ctx, admin, 'GET', '/api/admin/staff-expenses')).body.kinds;
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/staff-expenses/kinds', { kinds })).status, 403, 'jen super admin');

  const edited = kinds.filter((kind) => kind.key !== 'fuel').concat([{ label: 'Zdravotnický materiál', employees: true, vehicle: false, note: true }]);
  const saved = await call(ctx, superAdmin, 'POST', '/api/admin/staff-expenses/kinds', { kinds: edited });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const material = saved.body.kinds.find((kind) => kind.label === 'Zdravotnický materiál');
  assert.ok(material.key);
  assert.equal(saved.body.kinds.find((kind) => kind.key === 'fuel').active, false, 'vyřazená, ne smazaná');

  const offered = (await call(ctx, diego, 'GET', '/api/staff-expenses')).body;
  assert.deepEqual(offered.kinds.map((kind) => kind.label), ['Oprava vozidla', 'Zdravotnický materiál']);
  assert.equal(offered.items.find((item) => item.id === fuel).kindLabel, 'Tankování', 'starý náklad si název drží');
  assert.equal((await call(ctx, diego, 'POST', '/api/staff-expenses', { kind: 'fuel', vehicleId: 'v1', amount: 100, spentOn: pragueToday() })).status, 400, 'vyřazená nejde');
  assert.equal((await call(ctx, diego, 'POST', '/api/staff-expenses', { kind: material.key, amount: 300, spentOn: pragueToday() })).status, 400, 'povinná poznámka');
  assert.equal((await call(ctx, diego, 'POST', '/api/staff-expenses', { kind: material.key, amount: 300, spentOn: pragueToday(), note: 'obvazy' })).status, 200, 'bez vozidla');
});

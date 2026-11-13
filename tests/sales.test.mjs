// Prodej léků a bandáží: denní limit na osobu (jméno + datum narození) napříč prodávajícími,
// cena a limit od super admina, zákaz prodeje, storno, tržba za den jako jeden řádek ve Financích.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

const settings = (extra = {}) => ({
  products: [{ id: 'painkillers', name: 'Léky na bolest', price: 50, limit: 3, active: true }, { id: 'bandages', name: 'Bandáže', price: 20, limit: 5, active: true }],
  access: { everyone: true }, ...extra,
});

test('prodej: cena a limit od super admina, limit napříč prodávajícími a zápisy jména, tržba do Financí', async () => {
  const ctx = makeEnv();
  const boss = await login(ctx, '101', SUPER);
  const admin = await login(ctx, '100', ADMIN);
  const emt = await login(ctx, '2', READER);
  const pm = await login(ctx, '3', READER);
  assert.equal((await call(ctx, emt, 'GET', '/api/session')).body.canSell, true, 'výchozí: prodávat smí všichni zaměstnanci');
  // no price yet → can't sell
  const unpriced = await call(ctx, emt, 'POST', '/api/sales', { buyerName: 'John Smith', buyerBirth: '1990-04-02', items: [{ productId: 'painkillers', qty: 1 }] });
  assert.equal(unpriced.status, 400);
  assert.match(unpriced.body.error, /nemá nastavenou cenu/);
  assert.equal((await call(ctx, emt, 'POST', '/api/admin/sales/settings', settings())).status, 403, 'nastavení jen vedení');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/sales/settings', settings())).status, 200, 'admin smí nastavit ceny');
  assert.equal((await call(ctx, boss, 'POST', '/api/admin/sales/settings', settings())).status, 200);

  assert.equal((await call(ctx, emt, 'POST', '/api/sales', { buyerName: 'John Smith', buyerBirth: '', items: [{ productId: 'painkillers', qty: 1 }] })).status, 400, 'datum narození je povinné');
  const first = await call(ctx, emt, 'POST', '/api/sales', { buyerName: 'John Smith', buyerBirth: '1990-04-02', items: [{ productId: 'painkillers', qty: 2 }, { productId: 'bandages', qty: 1 }] });
  assert.equal(first.status, 200, JSON.stringify(first.body));
  assert.equal(first.body.total, 120);
  // another seller, the name written differently → the same person, over the limit
  const over = await call(ctx, pm, 'POST', '/api/sales', { buyerName: '  john   SMITH ', buyerBirth: '1990-04-02', items: [{ productId: 'painkillers', qty: 2 }] });
  assert.equal(over.status, 400);
  assert.match(over.body.error, /Dnes už koupil\/a 2, smí ještě 1/);
  assert.equal((await call(ctx, pm, 'POST', '/api/sales', { buyerName: 'John Smith', buyerBirth: '1990-04-02', items: [{ productId: 'painkillers', qty: 1 }] })).status, 200);
  // a different birth date is a different person
  assert.equal((await call(ctx, pm, 'POST', '/api/sales', { buyerName: 'John Smith', buyerBirth: '1985-01-01', items: [{ productId: 'painkillers', qty: 3 }] })).status, 200);
  // what the seller sees while typing
  const lookup = (await call(ctx, emt, 'GET', '/api/sales/buyer?name=John%20Smith&birth=1990-04-02')).body;
  assert.deepEqual(lookup.today.bought, { painkillers: 3, bandages: 1 });
  assert.equal(lookup.buyers.length, 2, 'dva různí John Smithové');
  // patients from medical reports are suggested too (after earlier buyers, the same person only once)
  const addPatient = (n, name, birth) => ctx.db.prepare(`INSERT INTO medical_records (id, number, code, public_token, kind, patient_name, patient_birth, fields_json, issued_by_id, issued_by_name, created_at, updated_at)
    VALUES (?1, ?1, ?1, ?1, 'report', ?2, ?3, '{}', '3', 'Doktor', '2026-01-01T10:00:00.000Z', '2026-01-01T10:00:00.000Z')`).run(`mr-${n}`, name, birth);
  addPatient(1, 'Mary Jones', '1980-05-05');
  addPatient(2, 'John Smith', '1990-04-02');
  const patients = (await call(ctx, emt, 'GET', '/api/sales/buyer?name=mary&birth=')).body.buyers;
  assert.deepEqual(patients.map((b) => [b.name, b.birth, b.source]), [['Mary Jones', '1980-05-05', 'patient']]);
  assert.equal((await call(ctx, emt, 'GET', '/api/sales/buyer?name=John%20Smith&birth=')).body.buyers.length, 2, 'pacient, který už nakoupil, se neopakuje');
  // Finance: one income row for the day, re-counted
  const day = ctx.db.prepare("SELECT amount, category, direction FROM expenses WHERE record_id LIKE 'sales:%'").all().map((row) => ({ ...row }));
  assert.deepEqual(day, [{ amount: 120 + 50 + 150, category: 'sales', direction: 'in' }]);

  // storno: the seller within 15 minutes, otherwise only leadership; the limit frees up again
  const saleId = first.body.ids[0];
  ctx.db.prepare("UPDATE sales SET created_at = '2000-01-01T00:00:00.000Z' WHERE id = ?").run(saleId);
  assert.equal((await call(ctx, emt, 'POST', '/api/sales/cancel', { id: saleId })).status, 403);
  assert.equal((await call(ctx, admin, 'POST', '/api/sales/cancel', { id: saleId, reason: 'překlep' })).status, 200);
  assert.equal(ctx.db.prepare("SELECT amount FROM expenses WHERE record_id LIKE 'sales:%'").get().amount, 20 + 50 + 150);
  assert.equal((await call(ctx, emt, 'POST', '/api/sales', { buyerName: 'John Smith', buyerBirth: '1990-04-02', items: [{ productId: 'painkillers', qty: 2 }] })).status, 200, 'po stornu zase smí');
  // the Finance row can't be deleted by hand
  const rowId = ctx.db.prepare("SELECT id FROM expenses WHERE record_id LIKE 'sales:%'").get().id;
  assert.equal((await call(ctx, boss, 'DELETE', '/api/admin/expenses', { id: rowId })).status, 400);

  // leadership overview
  const overview = (await call(ctx, admin, 'GET', '/api/admin/sales')).body;
  assert.equal(overview.totals.sales, 4, "platné prodeje (zrušený se nepočítá)");
  assert.equal(overview.totals.cancelled, 1);
  assert.equal(overview.byProduct[0].label, 'Léky na bolest');
  assert.equal((await call(ctx, emt, 'GET', '/api/admin/sales')).status, 403);
});

test('prodej: zákaz prodeje konkrétní osobě a omezení, kdo smí prodávat', async () => {
  const ctx = makeEnv();
  const boss = await login(ctx, '101', SUPER);
  const admin = await login(ctx, '100', ADMIN);
  const emt = await login(ctx, '2', READER);
  await call(ctx, boss, 'POST', '/api/admin/sales/settings', settings());
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/sales/blocks', { buyerName: 'Jane Doe', reason: 'zneužívání' })).status, 200);
  const blocked = await call(ctx, emt, 'POST', '/api/sales', { buyerName: 'jane doe', buyerBirth: '1992-02-02', items: [{ productId: 'bandages', qty: 1 }] });
  assert.equal(blocked.status, 403);
  assert.match(blocked.body.error, /neprodává.*zneužívání/);
  assert.deepEqual((await call(ctx, emt, 'GET', '/api/sales/buyer?name=Jane%20Doe&birth=1992-02-02')).body.today.blocked, { reason: 'zneužívání' });
  // only chosen people may sell
  await call(ctx, boss, 'POST', '/api/admin/sales/settings', settings({ access: { everyone: false, people: ['3'] } }));
  assert.equal((await call(ctx, emt, 'GET', '/api/session')).body.canSell, false);
  assert.equal((await call(ctx, emt, 'POST', '/api/sales', { buyerName: 'John Smith', buyerBirth: '1990-04-02', items: [{ productId: 'bandages', qty: 1 }] })).status, 403);
  const pm = await login(ctx, '3', READER);
  assert.equal((await call(ctx, pm, 'POST', '/api/sales', { buyerName: 'John Smith', buyerBirth: '1990-04-02', items: [{ productId: 'bandages', qty: 1 }] })).status, 200);
});

// Zápis ošetření složek a nákladů přes Discord (panel + průvodce).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';

// the worker caches the Discord public key, so one key pair for the whole file
const keysPromise = crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
async function clicker(ctx) {
  const keys = await keysPromise;
  ctx.env.DISCORD_PUBLIC_KEY = Buffer.from(new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey))).toString('hex');
  return async (payload) => {
    const body = JSON.stringify(payload);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = Buffer.from(await crypto.subtle.sign('Ed25519', keys.privateKey, new TextEncoder().encode(timestamp + body))).toString('hex');
    const original = globalThis.fetch;
    globalThis.fetch = discordFetch(ctx.sent);
    try {
      return (await worker.fetch(new Request('https://ems.test/discord/interactions', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Signature-Ed25519': signature, 'X-Signature-Timestamp': timestamp }, body }), ctx.env)).json();
    } finally {
      globalThis.fetch = original;
    }
  };
}
const as = (id) => ({ member: { user: { id } } });
const customIds = (message) => (message.data.components || []).flatMap((r) => r.components).map((c) => c.custom_id);
const draftOf = (message) => customIds(message).find((id) => /:[0-9a-f]{12}$/.test(id)).split(':').pop();
const modalSubmit = (customId, fields) => ({ type: 5, data: { custom_id: customId, components: Object.entries(fields).map(([key, value]) => ({ type: 1, components: [{ type: 4, custom_id: key, value }] })) } });

test('Discord: ošetření složky krok za krokem — složka, úkony, počty, pacient → zapsáno jako na webu', async () => {
  const ctx = makeEnv();
  ctx.db.prepare("INSERT INTO price_sections (id, name, sort_order, created_at) VALUES ('s1', 'Ošetření', 0, '2026-01-01')").run();
  const item = ctx.db.prepare("INSERT INTO price_items (id, section_id, name, price, sort_order, updated_at) VALUES (?, 's1', ?, ?, 0, '2026-01-01')");
  item.run('i1', 'Podání fyziologického roztoku', 250);
  item.run('i2', 'Sešití rány', 700);
  const click = await clicker(ctx);

  const stranger = await click({ type: 3, ...as('999999999'), data: { custom_id: 'log:treat' } });
  assert.match(stranger.data.content, /Zapisovat můžou jen zaměstnanci/);

  let message = await click({ type: 3, ...as('2'), data: { custom_id: 'log:treat' } });
  assert.equal(message.data.flags, 64, 'vidí jen ten, kdo zapisuje');
  const draft = draftOf(message);
  message = await click({ type: 3, ...as('2'), data: { custom_id: `log:t-agency:${draft}`, values: ['safr'] } });
  assert.match(message.data.content, /Složka: \*\*SAFR\*\*/);
  // someone else can't continue it
  const other = await click({ type: 3, ...as('3'), data: { custom_id: `log:t-section:${draft}`, values: ['s1'] } });
  assert.match(other.data.content, /už neplatí/);
  message = await click({ type: 3, ...as('2'), data: { custom_id: `log:t-section:${draft}`, values: ['s1'] } });
  message = await click({ type: 3, ...as('2'), data: { custom_id: `log:t-items:${draft}`, values: ['i1', 'i2'] } });
  assert.match(message.data.content, /Cena ošetření 950 \$/);
  const qtyModal = await click({ type: 3, ...as('2'), data: { custom_id: `log:t-qty:${draft}` } });
  assert.equal(qtyModal.type, 9);
  message = await click({ ...as('2'), ...modalSubmit(`log:t-qtyset:${draft}`, { i1: '1', i2: '2' }) });
  assert.match(message.data.content, /Cena ošetření 1 650 \$ · materiál k proplacení 825 \$/);
  const patientModal = await click({ type: 3, ...as('2'), data: { custom_id: `log:t-finish:${draft}` } });
  assert.equal(patientModal.type, 9);
  const done = await click({ ...as('2'), ...modalSubmit(`log:t-save:${draft}`, { patient: 'Jakub Bezejména', badge: '1234', note: '' }) });
  assert.equal(done.type, 7);
  assert.match(done.data.content, /Ošetření zapsáno/);
  assert.deepEqual(done.data.components, []);
  const row = ctx.db.prepare('SELECT * FROM agency_treatments').get();
  assert.equal(row.total, 1650);
  assert.equal(row.material, 825);
  assert.equal(row.source, 'discord');
  assert.equal(row.treated_by_id, '2');
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM bot_drafts').get().n, 0, 'rozpracovaný zápis uklizen');
});

test('Discord: náklad — kategorie, vozidlo, částka → čeká na schválení vedením', async () => {
  const ctx = makeEnv();
  ctx.db.prepare("INSERT INTO vehicles (id, callsign, model, kind, status, created_at, updated_at) VALUES ('v1', 'MED-4', 'Ambulance', 'ambulance', 'active', '2026-01-01', '2026-01-01')").run();
  const click = await clicker(ctx);
  let message = await click({ type: 3, ...as('2'), data: { custom_id: 'log:cost' } });
  const draft = draftOf(message);
  message = await click({ type: 3, ...as('2'), data: { custom_id: `log:c-kind:${draft}`, values: ['fuel'] } });
  assert.match(message.data.content, /vyber vozidlo/);
  const amountModal = await click({ type: 3, ...as('2'), data: { custom_id: `log:c-veh:${draft}`, values: ['v1'] } });
  assert.equal(amountModal.type, 9);
  const bad = await click({ ...as('2'), ...modalSubmit(`log:c-save:${draft}`, { amount: '140', note: '', date: '32.13.2026' }) });
  assert.match(bad.data.content, /Datum napiš/);
  const done = await click({ ...as('2'), ...modalSubmit(`log:c-save:${draft}`, { amount: '140', note: '', date: '' }) });
  assert.match(done.data.content, /Náklad zapsán/);
  const row = ctx.db.prepare('SELECT * FROM staff_expenses').get();
  assert.equal(row.amount, 140);
  assert.equal(row.vehicle_label, 'MED-4 (Ambulance)');
  assert.equal(row.status, 'pending');
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/staff-expenses')).body.items.length, 1);
  // a category without a vehicle goes straight to the amount
  const repairDraft = draftOf(await click({ type: 3, ...as('2'), data: { custom_id: 'log:cost' } }));
  ctx.db.prepare(`INSERT INTO bot_config (key, value, updated_at) VALUES ('staff_expense_kinds', '[{"key":"mat","label":"Materiál","employees":true,"vehicle":false,"note":true,"active":true}]', 'x')`).run();
  const direct = await click({ type: 3, ...as('2'), data: { custom_id: `log:c-kind:${repairDraft}`, values: ['mat'] } });
  assert.equal(direct.type, 9, 'bez vozidla rovnou formulář');
});

test('Discord: oprava u autoservisu — vozidlo, autoservis ze seznamu, částka; jen evidence', async () => {
  const ctx = makeEnv();
  ctx.db.prepare("INSERT INTO vehicles (id, callsign, model, kind, status, created_at, updated_at) VALUES ('v1', 'MED-4', 'Ambulance', 'ambulance', 'active', '2026-01-01', '2026-01-01')").run();
  ctx.db.prepare(`INSERT INTO bot_config (key, value, updated_at) VALUES ('staff_expense_kinds', '[{"key":"repair","label":"Oprava vozidla","employees":true,"vehicle":true,"note":true,"workshop":true,"billable":false,"active":true}]', 'x')`).run();
  ctx.db.prepare(`INSERT INTO bot_config (key, value, updated_at) VALUES ('staff_expense_workshops', '[{"id":"w1","name":"LS Customs Burton","active":true},{"id":"w2","name":"Starý servis","active":false}]', 'x')`).run();
  const click = await clicker(ctx);
  const draft = draftOf(await click({ type: 3, ...as('2'), data: { custom_id: 'log:cost' } }));
  let message = await click({ type: 3, ...as('2'), data: { custom_id: `log:c-kind:${draft}`, values: ['repair'] } });
  assert.match(message.data.content, /jen \*\*eviduje\*\*/);
  message = await click({ type: 3, ...as('2'), data: { custom_id: `log:c-veh:${draft}`, values: ['v1'] } });
  assert.equal(message.type, 7, 'po vozidle ještě autoservis');
  const options = message.data.components[0].components[0].options.map((item) => item.label);
  assert.deepEqual(options, ['LS Customs Burton'], 'vyřazený se nenabízí');
  const amountModal = await click({ type: 3, ...as('2'), data: { custom_id: `log:c-shop:${draft}`, values: ['w1'] } });
  assert.equal(amountModal.type, 9);
  assert.match(JSON.stringify(amountModal.data), /Poznámka \(nepovinné\)/, 'poznámka už není povinná');
  const done = await click({ ...as('2'), ...modalSubmit(`log:c-save:${draft}`, { amount: '900', note: '', date: '' }) });
  assert.match(done.data.content, /LS Customs Burton/);
  assert.match(done.data.content, /Jen evidence/);
  const row = ctx.db.prepare('SELECT workshop, billable FROM staff_expenses').get();
  assert.deepEqual({ ...row }, { workshop: 'LS Customs Burton', billable: 0 });
});

test('panel zápisů: posílá jen super admin', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const member = await login(ctx, '2', READER);
  assert.equal((await call(ctx, member, 'POST', '/api/admin/log-panel', { channelId: '1400000000000000001' })).status, 403);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/log-panel', { channelId: '1400000000000000001' })).status, 403);
});

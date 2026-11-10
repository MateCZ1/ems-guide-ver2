// Výplaty: prémie + proplacené náklady na jednom místě. Nevykázané prémie hned,
// vykázané prémie a náklady až po proplacení vládou; výplata se propíše do Prémií,
// Nákladů zaměstnanců i Financí, zaměstnanec dostane DM, super admin ji umí vrátit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call, discordFetch } from './support/real-worker.mjs';

const at = '2026-10-01T10:00:00.000Z';
function seed(ctx) {
  globalThis.fetch = discordFetch(ctx.sent);
  // a bonus the hospital pays itself (not claimed from the government)
  ctx.db.prepare("INSERT INTO bonuses (id, discord_id, member_name, amount, reason, awarded_on, created_by_id, created_by_name, created_at, updated_at) VALUES ('b-free', '2', 'Diego Ramirez', 300, 'Za pomoc při akci', '2026-10-01', '101', 'Ben', ?, ?)").run(at, at);
  // a bonus from a period claimed from the government (run → staff_expenses claim row)
  ctx.db.prepare("INSERT INTO duty_bonus_runs (period_start, period_end, total, bonus_count, created_by_name, created_at, gov_expense_id) VALUES ('2026-09-21', '2026-10-04', 500, 1, 'Ben', '2026-10-05T08:00:00.000Z', 'gov-claim')").run();
  ctx.db.prepare("INSERT INTO bonuses (id, discord_id, member_name, amount, reason, awarded_on, created_by_id, created_by_name, created_at, updated_at) VALUES ('b-gov', '2', 'Diego Ramirez', 500, 'Období 21.09.–04.10.: služba 5 h ($500)', '2026-10-04', '101', 'Ben', '2026-10-05T08:00:00.000Z', '2026-10-05T08:00:00.000Z')").run();
  ctx.db.prepare("INSERT INTO staff_expenses (id, discord_id, member_name, kind, amount, spent_on, status, created_at, updated_at, billable) VALUES ('gov-claim', NULL, NULL, 'bonus', 500, '2026-10-04', 'claimed', ?, ?, 1)").run(at, at);
  // an employee's cost, approved (waits for the government)
  ctx.db.prepare("INSERT INTO staff_expenses (id, discord_id, member_name, kind, amount, spent_on, status, created_at, updated_at, billable) VALUES ('cost-1', '2', 'Diego Ramirez', 'fuel', 120, '2026-10-02', 'approved', ?, ?, 1)").run(at, at);
}

test('výplaty: co je k vyplacení a co čeká na vládu', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const admin = await login(ctx, '100', ADMIN);
  const reader = await login(ctx, '2', READER);
  assert.equal((await call(ctx, reader, 'GET', '/api/admin/payouts')).status, 403);
  const data = (await call(ctx, admin, 'GET', '/api/admin/payouts')).body;
  const diego = data.people.find((person) => person.discordId === '2');
  assert.deepEqual(diego.ready.map((item) => item.id), ['b-free'], 'nevykázaná prémie hned');
  assert.deepEqual(diego.waiting.map((item) => item.id).sort(), ['b-gov', 'cost-1'], 'vykázaná prémie a náklad čekají na vládu');
  assert.deepEqual(data.totals, { ready: 300, waiting: 620, readyPeople: 1 });
  // a waiting item can't be paid even when asked for explicitly
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/payouts', { discordId: '2', bonusIds: ['b-gov'], costIds: [] })).status, 400);
  // the government confirms → both become payable
  ctx.db.prepare("UPDATE staff_expenses SET status = 'reimbursed' WHERE id IN ('gov-claim', 'cost-1')").run();
  const after = (await call(ctx, admin, 'GET', '/api/admin/payouts')).body.people.find((person) => person.discordId === '2');
  assert.deepEqual(after.ready.map((item) => item.id).sort(), ['b-free', 'b-gov', 'cost-1']);
  assert.equal(after.readyTotal, 920);
});

test('výplaty: odkliknutí se propíše do Prémií, Nákladů i Financí, DM zaměstnanci; super admin vrátí', async () => {
  const ctx = makeEnv();
  seed(ctx);
  ctx.db.prepare("UPDATE staff_expenses SET status = 'reimbursed' WHERE id IN ('gov-claim', 'cost-1')").run();
  const admin = await login(ctx, '100', ADMIN);
  const boss = await login(ctx, '101', SUPER);
  // only part of it first: the hospital's own bonus
  const first = await call(ctx, admin, 'POST', '/api/admin/payouts', { discordId: '2', bonusIds: ['b-free'], costIds: [] });
  assert.equal(first.status, 200, JSON.stringify(first.body));
  assert.equal(first.body.total, 300);
  // then the rest (no list = everything payable)
  const second = await call(ctx, admin, 'POST', '/api/admin/payouts', { discordId: '2' });
  assert.equal(second.status, 200, JSON.stringify(second.body));
  assert.deepEqual({ total: second.body.total, bonus: second.body.bonusTotal, cost: second.body.costTotal }, { total: 620, bonus: 500, cost: 120 });
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/payouts', { discordId: '2' })).status, 400, 'nic dalšího');

  // Prémie: both paid, each with its own Finance row (as ticking "Vyplaceno" there)
  const bonuses = ctx.db.prepare("SELECT id, paid_on, expense_id FROM bonuses ORDER BY id").all();
  assert.ok(bonuses.every((row) => row.paid_on && row.expense_id));
  // Náklady zaměstnanců: paid, one reimbursement row
  const cost = ctx.db.prepare("SELECT status, expense_id FROM staff_expenses WHERE id = 'cost-1'").get();
  assert.equal(cost.status, 'paid');
  const finance = ctx.db.prepare("SELECT category, amount FROM expenses WHERE recipient_id = '2' ORDER BY category, amount").all();
  assert.deepEqual(finance.map((row) => `${row.category}:${row.amount}`), ['bonus:300', 'bonus:500', 'reimbursement:120']);
  // the hospital's government claim row is never paid out to anyone
  assert.equal(ctx.db.prepare("SELECT status FROM staff_expenses WHERE id = 'gov-claim'").get().status, 'reimbursed');
  // DM + bell
  assert.ok(ctx.sent.some((message) => message.channel === 'dm-2' && /vyplatila 620 \$/.test(message.content) && /Prémie: 500 \$/.test(message.content) && /Proplacení nákladů: 120 \$/.test(message.content)));
  assert.equal(ctx.db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE discord_id = '2' AND kind = 'payout'").get().n, 2);

  const history = (await call(ctx, admin, 'GET', '/api/admin/payouts')).body.history;
  assert.equal(history.length, 2);
  assert.equal(history[0].dmOk, true);
  // undo: super admin only; Finance rows go, items are payable again
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/payouts/revert', { id: history[0].id })).status, 403);
  assert.equal((await call(ctx, boss, 'POST', '/api/admin/payouts/revert', { id: history[0].id })).status, 200);
  assert.equal(ctx.db.prepare("SELECT status FROM staff_expenses WHERE id = 'cost-1'").get().status, 'reimbursed');
  assert.equal(ctx.db.prepare("SELECT paid_on FROM bonuses WHERE id = 'b-gov'").get().paid_on, null);
  assert.ok(ctx.db.prepare("SELECT paid_on FROM bonuses WHERE id = 'b-free'").get().paid_on, 'první výplata zůstává');
  assert.deepEqual(ctx.db.prepare("SELECT category FROM expenses WHERE recipient_id = '2'").all().map((row) => row.category), ['bonus']);
  const again = (await call(ctx, admin, 'GET', '/api/admin/payouts')).body.people.find((person) => person.discordId === '2');
  assert.equal(again.readyTotal, 620);
});

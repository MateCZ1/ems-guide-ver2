// Stav kasy — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call, cron, pragueToday, shift } from './support/real-worker.mjs';

function pragueAt(ymd, hour) {
  for (let h = 0; h < 24; h += 1) {
    const candidate = new Date(`${ymd}T${String(h).padStart(2, '0')}:00:00Z`);
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(candidate);
    const get = (type) => parts.find((part) => part.type === type).value;
    if (`${get('year')}-${get('month')}-${get('day')}` === ymd && Number(get('hour')) === hour) return candidate;
  }
  throw new Error('no such hour');
}
const lastSunday = (ymd) => shift(ymd, -new Date(`${ymd}T12:00:00Z`).getUTCDay());

test('stav kasy: jen admin, jen k neděli; dokud chybí, hlásí se jako nevyřízený', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  assert.equal((await call(ctx, reader, 'GET', '/api/admin/cash/status')).status, 403);
  const admin = await login(ctx, '100', ADMIN);
  const sunday = lastSunday(pragueToday());

  let status = (await call(ctx, admin, 'GET', '/api/admin/cash/status')).body;
  assert.deepEqual(status, { ok: true, due: true, sunday });
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/cash', { sunday: shift(sunday, -1), amount: 1000 })).status, 400, 'sobota ne');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/cash', { sunday: shift(sunday, 7), amount: 1000 })).status, 400, 'budoucí neděle ne');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/cash', { sunday, amount: -5 })).status, 400);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/cash', { sunday, amount: 50000 })).status, 200);
  status = (await call(ctx, admin, 'GET', '/api/admin/cash/status')).body;
  assert.equal(status.due, false);
  // přepsání stejné neděle
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/cash', { sunday, amount: 52000, note: 'opraveno' })).status, 200);
  const report = (await call(ctx, admin, 'GET', '/api/admin/cash')).body;
  assert.equal(report.entries.length, 1);
  assert.equal(report.entries[0].amount, 52000);
  assert.equal(report.canDelete, false);
  assert.equal((await call(ctx, admin, 'DELETE', '/api/admin/cash', { sunday })).status, 403, 'mazat jen super admin');
  const boss = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, boss, 'DELETE', '/api/admin/cash', { sunday })).status, 200);
});

test('týdenní report: změna kasy, zapsané příjmy a výdaje a nezapsaný rozdíl', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/admin/cash', { sunday: '2026-09-13', amount: 10000 });
  await call(ctx, admin, 'POST', '/api/admin/cash', { sunday: '2026-09-20', amount: 12000 });
  const expense = (spentOn, amount, category) => call(ctx, admin, 'POST', '/api/admin/expenses', { spentOn, amount, category, recipient: { kind: 'member', id: '2' }, note: 'x' });
  await expense('2026-09-13', 999, 'invoice'); // patří ještě do předchozího týdne
  await expense('2026-09-14', 1000, 'bonus');
  await expense('2026-09-20', 500, 'invoice');
  await expense('2026-09-21', 777, 'invoice'); // už další týden
  await call(ctx, admin, 'POST', '/api/admin/expenses', { spentOn: '2026-09-16', amount: 3000, category: 'subsidy', recipient: { kind: 'none' }, note: 'Dotace od státu' });
  const report = (await call(ctx, admin, 'GET', '/api/admin/cash')).body;
  const [latest, first] = report.entries;
  assert.equal(latest.sunday, '2026-09-20');
  assert.equal(latest.change, 2000);
  assert.equal(latest.expenses, 1500);
  assert.equal(latest.bonuses, 1000);
  assert.equal(latest.income, 3000, 'zapsaná dotace');
  assert.equal(latest.expected, 1500, '+3000 − 1500');
  assert.equal(latest.difference, 500, 'kasa +2000, podle zápisů +1500 → 500 nikdo nezapsal');
  assert.equal(first.change, null, 'nejstarší zápis nemá s čím srovnat');
});

test('Discord připomínka v neděli v 18:00, jen když kasa chybí', async () => {
  const ctx = makeEnv();
  const boss = await login(ctx, '101', SUPER);
  await call(ctx, boss, 'POST', '/api/admin/bot-settings', { settings: [{ key: 'cash_reminder', enabled: true, target: '1200000000000000901' }] });
  ctx.sent.length = 0;
  await cron(ctx, pragueAt('2026-09-20', 17));
  assert.equal(ctx.sent.filter((m) => m.content?.includes('stav kasy')).length, 0, 'v 17:00 ještě ne');
  await cron(ctx, pragueAt('2026-09-20', 18));
  assert.equal(ctx.sent.filter((m) => m.content?.includes('Chybí stav kasy')).length, 1);
  await call(ctx, boss, 'POST', '/api/admin/cash', { sunday: '2026-09-20', amount: 1 });
  ctx.sent.length = 0;
  await cron(ctx, pragueAt('2026-09-21', 12));
  assert.equal(ctx.sent.filter((m) => m.content?.includes('Chybí stav kasy')).length, 0, 'zapsáno → pondělní připomínka nepřijde');
});

test('neděle před začátkem povinnosti (cash_required_from) se nehlásí jako chybějící', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const sunday = lastSunday(pragueToday());
  ctx.db.prepare("INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('cash_required_from', ?, 'x', NULL)").run(shift(sunday, 7));
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/cash/status')).body.due, false);
  ctx.db.prepare("UPDATE bot_config SET value = ? WHERE key = 'cash_required_from'").run(sunday);
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/cash/status')).body.due, true);
});

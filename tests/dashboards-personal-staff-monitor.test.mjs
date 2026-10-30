// Můj přehled (bez peněz), Personál pro vedení a monitor bez jmen pacientů.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';
import { createDuty } from '../duty.js';

const nowLocal = () => new Date().toISOString().slice(0, 16);
const pragueToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' });
// the minutes of [a, b) that fall into today (Prague) — the Monitor counts only today, so right after midnight less
const minutesToday = (a, b) => Math.max(0, (Math.min(b, Date.now()) - Math.max(a, createDuty({}).pragueMidnight(pragueToday()))) / 6e4);

test('můj přehled: hodiny, mřížka 91 dní a zápisy — žádné částky', async () => {
  const ctx = makeEnv();
  const emt = await login(ctx, '2', READER);
  const start = new Date(Date.now() - 3 * 3600e3).toISOString();
  const end = new Date(Date.now() - 3600e3).toISOString();
  ctx.db.prepare("INSERT INTO duty_shifts (id, discord_id, member_name, started_at, ended_at, last_confirmed_at, created_at) VALUES ('m1', '2', 'EMT', ?, ?, ?, ?)").run(start, end, end, start);
  await call(ctx, emt, 'POST', '/api/call-reports', { patientName: 'John Smith', location: 'Davis', occurredAt: nowLocal(), answers: { reason: 'fall', outcome: 'scene' } });
  const res = await call(ctx, emt, 'GET', '/api/duty/stats');
  assert.equal(res.status, 200);
  assert.equal(res.body.heat.length, 91);
  assert.equal(res.body.daily.length, 28);
  assert.equal(res.body.month.minutes, 120);
  assert.equal(res.body.month.calls, 1);
  assert.equal(res.body.weeks.at(-1).calls, 1);
  assert.doesNotMatch(JSON.stringify(res.body), /amount|rate|\$/i, 'žádné peníze');
});

test('personál: jen pro vedení; nástupy, omluvení a nejméně hodin', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const emt = await login(ctx, '2', READER);
  assert.equal((await call(ctx, emt, 'GET', '/api/admin/staff-dashboard')).status, 403);
  const today = pragueToday();
  ctx.db.prepare("INSERT INTO leave_notices (id, discord_id, member_name, starts_on, ends_on, created_at) VALUES ('l1', '2', 'EMT', ?, ?, ?)").run(today, today, new Date().toISOString());
  const d = (await call(ctx, admin, 'GET', '/api/admin/staff-dashboard')).body;
  assert.equal(d.ok, true);
  assert.equal(d.weeks.length, 12);
  assert.equal(d.now.absentToday, 1);
  assert.ok(d.now.active > 0);
  assert.ok(!d.lowHours.rows.some((r) => /Diego/.test(r.name)), 'kdo je dnes omluvený, v „nejméně hodin“ není');
  assert.equal(d.tenure.reduce((sum, t) => sum + t.value, 0), d.now.active);
});

test('monitor: kdo slouží a dnešní zápisy — nikdy jméno pacienta', async () => {
  const ctx = makeEnv();
  const emt = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, emt, 'GET', '/api/monitor')).status, 403, 'monitor je pro vedení');
  await call(ctx, emt, 'POST', '/api/call-reports', { patientName: 'Tajný Pacient', location: 'Davis', occurredAt: nowLocal(), answers: { reason: 'gunshot', survey: { x: 'massive' }, outcome: 'transport' } });
  const d = (await call(ctx, admin, 'GET', '/api/monitor')).body;
  assert.equal(d.ok, true);
  assert.equal(d.today.calls, 1);
  assert.equal(d.recent[0].title, 'Střelné poranění');
  assert.equal(d.recent[0].triage, 'red');
  assert.deepEqual(d.charts.triage.map((t) => [t.key, t.value]), [['red', 1]]);
  assert.deepEqual(d.charts.reasons, [{ label: 'Střelné poranění', value: 1 }]);
  assert.equal(d.charts.hourly.length, 24);
  assert.equal(d.charts.hourly.reduce((sum, h) => sum + h.calls, 0), 1);
  assert.doesNotMatch(JSON.stringify(d), /Tajný|Davis/, 'bez pacienta a místa');
  assert.deepEqual({ total: d.spend.total, staff: d.spend.staff.total }, { total: 0, staff: 0 }, 'dnes zatím žádné náklady');
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' });
  const at = new Date().toISOString();
  ctx.db.prepare("INSERT INTO expenses (id, spent_on, amount, category, recipient_kind, created_by_id, created_at, updated_at) VALUES ('e1', ?, 1200, 'invoice', 'none', '100', ?, ?), ('e2', ?, 300, 'other', 'none', '100', ?, ?)").run(today, at, at, today, at, at);
  const spend = (await call(ctx, admin, 'GET', '/api/monitor')).body.spend;
  assert.equal(spend.total, 1500);
  assert.equal(spend.items, 2);
  assert.equal(spend.byCategory[0].value, 1200);
  // an employee's repair today counts in; one paid from the till already has its Finance row (not twice); a payout doesn't count
  ctx.db.prepare("INSERT INTO staff_expenses (id, discord_id, member_name, kind, amount, spent_on, status, created_at, updated_at) VALUES ('s1', '2', 'EMT', 'repair', 500, ?, 'approved', ?, ?)").run(today, at, at);
  ctx.db.prepare("INSERT INTO staff_expenses (id, discord_id, member_name, kind, amount, spent_on, status, created_at, updated_at, expense_id) VALUES ('s2', NULL, NULL, 'fuel', 300, ?, 'approved', ?, ?, 'e2')").run(today, at, at);
  ctx.db.prepare("INSERT INTO expenses (id, spent_on, amount, category, recipient_kind, created_by_id, created_at, updated_at) VALUES ('e3', ?, 900, 'reimbursement', 'member', '100', ?, ?)").run(today, at, at);
  const both = (await call(ctx, admin, 'GET', '/api/monitor')).body.spend;
  assert.equal(both.total, 2000, '1200 + 300 + 500 opravy, bez proplacení a bez dvojího tankování');
  assert.equal(both.staff.total, 500);
  assert.ok(both.byCategory.some((c) => c.label === 'Oprava vozidla' && c.value === 500));
  // a bonus awarded today counts once — also after it is paid and synced into Finance
  ctx.db.prepare("INSERT INTO bonuses (id, discord_id, member_name, amount, reason, awarded_on, created_by_id, created_at, updated_at, paid_on, expense_id) VALUES ('b1', '2', 'EMT', 700, 'výjezdy', ?, '100', ?, ?, ?, 'e4')").run(today, at, at, today);
  ctx.db.prepare("INSERT INTO expenses (id, spent_on, amount, category, recipient_kind, created_by_id, created_at, updated_at) VALUES ('e4', ?, 700, 'bonus', 'member', '100', ?, ?)").run(today, at, at);
  const withBonus = (await call(ctx, admin, 'GET', '/api/monitor')).body.spend;
  assert.equal(withBonus.total, 2700);
  assert.equal(withBonus.bonuses, 700);
  assert.ok(withBonus.byCategory.some((c) => c.label === 'Prémie' && c.value === 700));
});

test('monitor: výdaje dnes obsahují prémie, které dnes naskočily z výpočtu (služba, zprávy, výjezdy)', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const emt = await login(ctx, '2', READER);
  const { SUPER } = await import('./support/real-worker.mjs');
  const sup = await login(ctx, '101', SUPER);
  await call(ctx, sup, 'POST', '/api/admin/duty/settings', { rate: 100, recordRate: 50, callRate: 30, mode: 'time' });
  ctx.db.prepare('DELETE FROM duty_shifts').run();
  const start = new Date(Date.now() - 3 * 3600e3).toISOString();
  const end = new Date(Date.now() - 3600e3).toISOString();
  ctx.db.prepare("INSERT INTO duty_shifts (id, discord_id, member_name, started_at, ended_at, last_confirmed_at, created_at) VALUES ('a1', '2', 'EMT', ?, ?, ?, ?)").run(start, end, end, start);
  await call(ctx, emt, 'POST', '/api/call-reports', { patientName: 'Pat Doe', location: 'Davis', occurredAt: nowLocal(), team: ['100'], answers: { reason: 'fall', outcome: 'scene' } });
  const spend = (await call(ctx, admin, 'GET', '/api/monitor')).body.spend;
  const duty = Math.round((minutesToday(Date.parse(start), Date.parse(end)) / 60) * 100);
  assert.deepEqual({ ...spend.accrued, minutes: undefined }, { duty, records: 0, calls: 60, dept: 0, total: duty + 60, minutes: undefined }, '2 h × 100 (jen dnešní část) + výjezd × 30 pro 2 lidi');
  assert.equal(spend.total, duty + 60);
  // a running shift counts up to now, one waiting for approval too; a rejected one doesn't
  const runStart = new Date(Date.now() - 30 * 60e3).toISOString();
  ctx.db.prepare("INSERT INTO duty_shifts (id, discord_id, member_name, started_at, last_confirmed_at, created_at) VALUES ('a2', '100', 'Admin', ?, ?, ?)").run(runStart, runStart, runStart);
  ctx.db.prepare("INSERT INTO duty_shifts (id, discord_id, member_name, started_at, ended_at, last_confirmed_at, created_at, review) VALUES ('a3', '2', 'EMT', ?, ?, ?, ?, 'rejected')").run(start, end, end, start);
  const live = (await call(ctx, admin, 'GET', '/api/monitor')).body.spend.accrued;
  const expected = ((minutesToday(Date.parse(start), Date.parse(end)) + minutesToday(Date.parse(runStart), Date.now())) / 60) * 100;
  assert.ok(Math.abs(live.duty - expected) <= 2, `2 h + běžící půlhodina × 100 = ~${Math.round(expected)} (${live.duty})`);
  // a period bonus run later doesn't add the same money again
  const today = pragueToday();
  ctx.db.prepare("INSERT INTO bonuses (id, discord_id, member_name, amount, reason, awarded_on, created_by_id, created_at, updated_at) VALUES ('pb', '2', 'EMT', 999, 'Období 10.10.–23.10.: služba', ?, '100', ?, ?)").run(today, new Date().toISOString(), new Date().toISOString());
  assert.ok(Math.abs((await call(ctx, admin, 'GET', '/api/monitor')).body.spend.total - (expected + 60)) <= 3, 'prémie z běhu výpočtu „Období …“ se nepřičtou');
});

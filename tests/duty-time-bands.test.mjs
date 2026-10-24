// Sazba podle denní doby: služba se rozdělí podle pásem (pražský čas), i přes půlnoc a jen ve vybrané dny.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

// a Prague wall-clock time as an ISO instant
const pragueIso = (ymd, hhmm) => {
  const guess = new Date(`${ymd}T${hhmm}:00Z`);
  const offset = Date.parse(guess.toLocaleString('en-US', { timeZone: 'Europe/Prague' })) - Date.parse(guess.toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(guess.getTime() - offset).toISOString();
};
const addDays = (ymd, n) => new Date(Date.parse(`${ymd}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

test('sazba podle denní doby: 12–23 = 4 h × 200 + 6 h × 500 + 1 h × 200; přes půlnoc; jen vybrané dny', async () => {
  const ctx = makeEnv();
  const sup = await login(ctx, '101', SUPER);
  const admin = await login(ctx, '100', ADMIN);
  // a Monday a week ago, so every shift is finished and inside one 14-day period
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' });
  const dow = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(today, -dow - 7);
  await call(ctx, sup, 'POST', '/api/admin/duty/settings', {
    periodDays: 14, periodStart: monday, rate: 200, mode: 'time',
    timeBands: [{ from: '16:00', to: '22:00', rate: 500, days: [0, 1, 2, 3, 4, 5, 6] }, { from: '22:00', to: '02:00', rate: 300, days: [4] }, { from: 'xx', to: '10:00', rate: 1, days: [0] }],
  });
  ctx.db.prepare('DELETE FROM duty_shifts').run();
  const shift = (id, who, ymdA, a, ymdB, b) => ctx.db.prepare('INSERT INTO duty_shifts (id, discord_id, member_name, started_at, ended_at, last_confirmed_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, who, 'X', pragueIso(ymdA, a), pragueIso(ymdB, b), pragueIso(ymdB, b), pragueIso(ymdA, a));
  shift('s1', '2', monday, '12:00', monday, '23:00');                       // Monday: 4×200 + 6×500 + 1×200
  shift('s2', '3', addDays(monday, 4), '21:00', addDays(monday, 5), '03:00'); // Friday night: 1×500 + 4×300 (22–02 Fri only) + 1×200
  const data = (await call(ctx, admin, 'GET', `/api/admin/duty?period=${monday}`)).body;
  assert.deepEqual(data.settings.timeBands.length, 2, 'neplatné pásmo se neuloží');
  const byId = Object.fromEntries(data.rows.map((row) => [row.discordId, row]));
  assert.equal(byId['2'].dutyAmount, 4000);
  assert.deepEqual(byId['2'].byRate.map((r) => [r.rate, r.minutes]), [[500, 360], [200, 300]]);
  assert.equal(byId['3'].dutyAmount, 500 + 1200 + 200);
  // without bands it's hours × base rate again
  await call(ctx, sup, 'POST', '/api/admin/duty/settings', { timeBands: [] });
  assert.equal(Object.fromEntries((await call(ctx, admin, 'GET', `/api/admin/duty?period=${monday}`)).body.rows.map((r) => [r.discordId, r]))['2'].dutyAmount, 11 * 200);
});

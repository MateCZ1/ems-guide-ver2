// Pozastavený provoz: web běží, ale lišta k potvrzení je prázdná, nic nepřipomíná
// a po obnovení se běžící lhůty posunou o dobu pauzy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

test('pozastavený provoz: zapíná jen super admin, lišta je prázdná, lhůty se po obnovení posunou', async () => {
  const ctx = makeEnv();
  const reader = await login(ctx, '2', READER);
  const admin = await login(ctx, '100', ADMIN);
  const sup = await login(ctx, '101', SUPER);
  const deadline = new Date(Date.now() + 2 * 86400e3).toISOString();
  ctx.db.prepare("INSERT INTO activity_checks (id, message, created_at, deadline) VALUES ('c1', 'Jste tu?', ?, ?)").run(new Date().toISOString(), deadline);
  assert.ok((await call(ctx, reader, 'GET', '/api/pending')).body.activityCheck, 'bez pauzy kontrola aktivity svítí');

  assert.equal((await call(ctx, admin, 'POST', '/api/admin/pause', { note: 'x' })).status, 403);
  const on = await call(ctx, sup, 'POST', '/api/admin/pause', { note: 'Server stojí.' });
  assert.equal(on.status, 200);
  assert.equal(on.body.paused.note, 'Server stojí.');
  const pending = (await call(ctx, reader, 'GET', '/api/pending')).body;
  assert.equal(pending.paused, true);
  assert.equal(pending.activityCheck, null);

  // the pause began 3 days ago → the check's deadline moves on by 3 days
  const since = new Date(Date.now() - 3 * 86400e3).toISOString();
  ctx.db.prepare("UPDATE public_settings SET value = ? WHERE key = 'paused'").run(JSON.stringify({ since, by: 'x', note: '' }));
  ctx.db.prepare("UPDATE activity_checks SET created_at = ? WHERE id = 'c1'").run(new Date(Date.now() - 4 * 86400e3).toISOString());
  // created mid-pause (1 day ago): only that 1 day stood still
  const deadline2 = new Date(Date.now() + 86400e3).toISOString();
  ctx.db.prepare("INSERT INTO activity_checks (id, message, created_at, deadline) VALUES ('c2', 'Další', ?, ?)").run(new Date(Date.now() - 86400e3).toISOString(), deadline2);
  const off = await call(ctx, sup, 'POST', '/api/admin/pause', { off: true });
  assert.equal(off.body.paused, null);
  assert.equal(off.body.shiftedDays, 3);
  const moved = ctx.db.prepare("SELECT deadline FROM activity_checks WHERE id = 'c1'").get().deadline;
  assert.ok(Math.abs(Date.parse(moved) - Date.parse(deadline) - 3 * 86400e3) < 5000, `posunuto o 3 dny (${moved})`);
  const moved2 = ctx.db.prepare("SELECT deadline FROM activity_checks WHERE id = 'c2'").get().deadline;
  assert.ok(Math.abs(Date.parse(moved2) - Date.parse(deadline2) - 86400e3) < 5000, `založená v pauze: posunuto o 1 den (${moved2})`);
  assert.equal((await call(ctx, sup, 'POST', '/api/admin/pause', { off: true })).body.shiftedDays, 0, 'druhé vypnutí už nic neposouvá');
  assert.ok((await call(ctx, reader, 'GET', '/api/pending')).body.activityCheck, 'po obnovení kontrola zase svítí');
});

test('pozastavený provoz: nic nového se nezapisuje a běžící služba skončí', async () => {
  const ctx = makeEnv();
  const pm = await login(ctx, '3', READER);
  const sup = await login(ctx, '101', SUPER);
  assert.equal((await call(ctx, pm, 'POST', '/api/duty/start', {})).status, 200, 'bez pauzy nastoupí');
  await call(ctx, sup, 'POST', '/api/admin/pause', {});
  assert.ok(ctx.db.prepare("SELECT ended_at, end_reason FROM duty_shifts WHERE discord_id = '3'").get().end_reason === 'pause', 'služba skončila pauzou');
  const start = await call(ctx, pm, 'POST', '/api/duty/start', {});
  assert.equal(start.status, 423);
  assert.match(start.body.error, /pozastavený/);
  for (const path of ['/api/call-reports', '/api/medical-records', '/api/sales', '/api/staff-expenses']) {
    assert.equal((await call(ctx, pm, 'POST', path, {})).status, 423, path);
  }
  assert.equal((await call(ctx, pm, 'GET', '/api/duty')).status, 200, 'číst jde dál');
  await call(ctx, sup, 'POST', '/api/admin/pause', { off: true });
  assert.equal((await call(ctx, pm, 'POST', '/api/duty/start', {})).status, 200, 'po obnovení zase nastoupí');
});

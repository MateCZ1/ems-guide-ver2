// Povinná oznámení, docházka na povinných akcích, kontrola aktivity — real SQLite.
// Roster: 100 admin (Emily), 101 super admin (Ben), 2 Diego (EMT), 3 Carla (PM, Chief kardio), 4 Olga (EMT).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call, cron, pragueToday, shift, notificationsOf } from './support/real-worker.mjs';

const EMT = '1400000000000000001';

test('povinné oznámení: pruh do potvrzení, admin vidí kdo chybí, připomene a uzavře', async () => {
  const ctx = makeEnv();
  const boss = await login(ctx, '101', SUPER);
  await call(ctx, boss, 'POST', '/api/admin/bot-settings', { rankRoles: { EMT } });
  const diego = await login(ctx, '2', READER);
  const carla = await login(ctx, '3', READER);
  const posted = await call(ctx, boss, 'POST', '/api/admin/announcements', { message: 'Nový postup KPR od pondělí.', requireAck: true, discordPing: { send: false, roles: [EMT] } });
  assert.equal(posted.status, 200, 'povinné nepotřebuje datum konce');
  const id = posted.body.announcement.id;

  assert.deepEqual((await call(ctx, diego, 'GET', '/api/pending')).body.announcements.map((a) => a.message), ['Nový postup KPR od pondělí.']);
  assert.deepEqual((await call(ctx, carla, 'GET', '/api/pending')).body.announcements, [], 'Carla není EMT');
  assert.deepEqual((await call(ctx, boss, 'GET', '/api/pending')).body.announcements, [], 'autor nepotvrzuje');

  let mine = (await call(ctx, boss, 'GET', '/api/admin/announcements')).body.announcements.find((a) => a.id === id);
  assert.equal(mine.requiresAck, true);
  assert.ok(mine.acks.pending.some((p) => p.id === '2'));
  const before = mine.acks.confirmed;

  assert.equal((await call(ctx, diego, 'POST', '/api/announcements/ack', { id })).status, 200);
  assert.deepEqual((await call(ctx, diego, 'GET', '/api/pending')).body.announcements, []);
  mine = (await call(ctx, boss, 'GET', '/api/admin/announcements')).body.announcements.find((a) => a.id === id);
  assert.equal(mine.acks.confirmed, before + 1);

  const reminded = await call(ctx, boss, 'POST', '/api/admin/announcements/remind', { id });
  assert.ok(reminded.body.reminded >= 1);
  assert.ok(notificationsOf(ctx, '4').some((n) => n.kind === 'announcement_ack_reminder'), 'Olga (EMT) dostane připomínku');
  assert.ok(!notificationsOf(ctx, '2').some((n) => n.kind === 'announcement_ack_reminder'), 'Diego už potvrdil');

  const olga = await login(ctx, '4', READER);
  assert.equal((await call(ctx, boss, 'POST', '/api/admin/announcements/close', { id })).status, 200);
  assert.deepEqual((await call(ctx, olga, 'GET', '/api/pending')).body.announcements, [], 'po uzavření už nic');
});

test('povinná akce: omluva den předem / pozdě, docházku zapisuje jen autor a jen po začátku', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const boss = await login(ctx, '101', SUPER);
  const diego = await login(ctx, '2', READER);
  const olga = await login(ctx, '4', READER);
  const inThreeDays = new Date(Date.now() + 3 * 86400e3).toISOString();
  const id = (await call(ctx, admin, 'POST', '/api/calendar', { title: 'Porada', startsAt: inThreeDays, mandatory: true })).body.id;

  const shown = (await call(ctx, diego, 'GET', '/api/calendar')).body.upcoming.find((e) => e.id === id);
  assert.equal(shown.mandatory, true);
  assert.equal(shown.mustAttend, true);
  assert.equal((await call(ctx, diego, 'POST', '/api/calendar/excuse', { id, reason: '' })).status, 400);
  const excused = await call(ctx, diego, 'POST', '/api/calendar/excuse', { id, reason: 'Jsem v práci.' });
  assert.equal(excused.body.late, false, '3 dny předem = včas');
  assert.equal((await call(ctx, diego, 'GET', '/api/calendar')).body.upcoming.find((e) => e.id === id).myExcuse.reason, 'Jsem v práci.');

  assert.equal((await call(ctx, boss, 'GET', `/api/calendar/attendance?id=${id}`)).status, 403, 'ani super admin, zapisuje autor');
  const sheet = (await call(ctx, admin, 'GET', `/api/calendar/attendance?id=${id}`)).body;
  assert.equal(sheet.started, false);
  assert.equal(sheet.people.find((p) => p.id === '2').status, 'excused');
  assert.equal(sheet.people.find((p) => p.id === '4').status, 'present');
  assert.equal((await call(ctx, admin, 'POST', '/api/calendar/attendance', { id, entries: [{ discordId: '4', status: 'absent' }] })).status, 400, 'až po začátku');

  // move the event into the past and take attendance
  ctx.db.prepare('UPDATE calendar_events SET starts_at = ? WHERE id = ?').run(new Date(Date.now() - 3600e3).toISOString(), id);
  assert.equal((await call(ctx, admin, 'POST', '/api/calendar/attendance', { id, entries: [{ discordId: '2', status: 'excused' }, { discordId: '4', status: 'absent' }, { discordId: 'cizi', status: 'present' }] })).status, 200);
  const absences = (await call(ctx, admin, 'GET', '/api/admin/absences')).body.absences;
  assert.deepEqual(absences.map((a) => [a.name, a.eventTitle]), [['Olga Outsider', 'Porada']]);
  assert.equal((await call(ctx, olga, 'GET', '/api/admin/absences')).status, 403);
  assert.deepEqual((await call(ctx, olga, 'GET', '/api/me')).body.attendance, { present: 0, excused: 0, absent: 1 });
});

test('omluva v den akce je pozdě', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const diego = await login(ctx, '2', READER);
  const laterToday = new Date(Date.now() + 30 * 60e3).toISOString();
  const id = (await call(ctx, admin, 'POST', '/api/calendar', { title: 'Porada dnes', startsAt: laterToday, mandatory: true })).body.id;
  const startsDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date(laterToday));
  const excused = await call(ctx, diego, 'POST', '/api/calendar/excuse', { id, reason: 'Nestihnu to.' });
  assert.equal(excused.body.late, startsDay === pragueToday());
});

test('kontrola aktivity: vyhlásí admin, každý odklikne, kdo je na omluvence se nepočítá, výsledky k řešení', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const diego = await login(ctx, '2', READER);
  const olga = await login(ctx, '4', READER);
  const carla = await login(ctx, '3', READER);
  assert.equal((await call(ctx, diego, 'POST', '/api/admin/activity-checks', { days: 7 })).status, 403);
  await call(ctx, carla, 'POST', '/api/leave', { startsOn: pragueToday(), endsOn: shift(pragueToday(), 10) });
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/activity-checks', { days: 0 })).status, 400);
  const started = await call(ctx, admin, 'POST', '/api/admin/activity-checks', { days: 7, message: 'Měsíční kontrola.' });
  assert.equal(started.status, 200);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/activity-checks', { days: 7 })).status, 400, 'jen jedna naráz');
  assert.ok(notificationsOf(ctx, '2').some((n) => n.kind === 'activity_check'));

  assert.ok((await call(ctx, diego, 'GET', '/api/pending')).body.activityCheck);
  assert.equal((await call(ctx, carla, 'GET', '/api/pending')).body.activityCheck, null, 'na omluvence nepotvrzuje');
  assert.equal((await call(ctx, diego, 'POST', '/api/activity-check/ack', {})).status, 200);
  assert.equal((await call(ctx, diego, 'GET', '/api/pending')).body.activityCheck, null);

  let check = (await call(ctx, admin, 'GET', '/api/admin/activity-checks')).body.checks[0];
  assert.equal(check.open, true);
  assert.ok(check.confirmed >= 1);
  assert.ok(check.missing.some((m) => m.id === '4'));
  assert.ok(!check.missing.some((m) => m.id === '3'), 'Carla je omluvená');

  // day before the deadline at 18:00 → reminder for those missing
  ctx.sent.length = 0;
  const deadlineDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date(check.deadline));
  const dayBefore = shift(deadlineDay, -1);
  for (let h = 0; h < 24; h += 1) {
    const when = new Date(`${dayBefore}T${String(h).padStart(2, '0')}:00:00Z`);
    if (Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', hourCycle: 'h23' }).format(when)) === 18) { await cron(ctx, when); break; }
  }
  assert.ok(notificationsOf(ctx, '4').filter((n) => n.kind === 'activity_check').length >= 2, 'Olga dostala připomínku');
  assert.equal(notificationsOf(ctx, '2').filter((n) => n.kind === 'activity_check').length, 1, 'Diego ne');

  assert.equal((await call(ctx, admin, 'POST', '/api/admin/activity-checks/resolve', { checkId: check.id, discordId: '4', resolution: 'resolved' })).status, 200);
  check = (await call(ctx, admin, 'GET', '/api/admin/activity-checks')).body.checks[0];
  assert.equal(check.missing.find((m) => m.id === '4').resolution, 'resolved');
  void olga;
});

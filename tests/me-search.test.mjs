// Moje (profile overview) and global search — against real SQLite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call, pragueToday, shift } from './support/real-worker.mjs';

async function setup() {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const med = (await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'MED-12', model: 'Ford F-450', plate: '5EMS123', kind: 'ambulance' })).body.id;
  const air = (await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'AIR-1', model: 'Bell 412', kind: 'helicopter' })).body.id;
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'department', ref: 'kardiotest' });
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'person', ref: '2', role: 'lead' });
  const eventId = (await call(ctx, admin, 'POST', '/api/calendar', { title: 'Školení KPR', startsAt: new Date(Date.now() + 86400e3).toISOString(), location: 'Pillbox' })).body.id;
  ctx.db.prepare("INSERT INTO department_sections (id, department_id, parent_id, title, content, sort_order, updated_at) VALUES ('sec-stemi', 'kardiotest', NULL, 'Protokol STEMI', '', 10, 'x'), ('sec-chir', 'chirurgtest', NULL, 'Sterilní pole', '', 10, 'x')").run();
  return { ctx, admin, med, air, eventId };
}

test('Moje: profil, oddělení, moje auta, omluvenka, přihlášené akce, povýšení a testy na jednom místě', async () => {
  const { ctx, med, eventId } = await setup();
  const diego = await login(ctx, '2', READER);
  const today = pragueToday();
  await call(ctx, diego, 'POST', '/api/leave', { startsOn: today, endsOn: shift(today, 2) });
  await call(ctx, diego, 'POST', '/api/calendar/signup', { id: eventId });
  await call(ctx, diego, 'POST', '/api/vehicles/defects', { vehicleId: med, description: 'Maják' });
  const me = (await call(ctx, diego, 'GET', '/api/me')).body;
  assert.equal(me.profile.fullName, 'Diego Ramirez');
  assert.equal(me.profile.callsign, 'EMT-1');
  assert.deepEqual(me.departments.map((d) => d.name), ['Cardiology']);
  assert.deepEqual(me.vehicles.map((v) => [v.callsign, v.myRole, v.openDefects]), [['MED-12', 'lead', 1]], 'AIR-1 k němu nepatří');
  assert.equal(me.leave.active.endsOn, shift(today, 2));
  assert.deepEqual(me.events.map((e) => e.title), ['Školení KPR']);
  assert.equal(me.promotion, null);
  assert.deepEqual(me.tests, { total: 0, inProgress: false, lastGrade: null });
  assert.deepEqual(me.msu, { certified: false, certifiedAt: null, revoked: false, pending: false });
  assert.deepEqual(me.inbox, { total: 0, open: 0, unread: 0 });
  await call(ctx, diego, 'POST', '/api/msu/request', {});
  await call(ctx, diego, 'POST', '/api/leadership', { subject: 'Dotaz', body: 'Kdy je další školení?' });
  const after = (await call(ctx, diego, 'GET', '/api/me')).body;
  assert.equal(after.msu.pending, true);
  assert.equal(after.inbox.open, 1);
});

test('hledání najde lidi i bez diakritiky, jen svoje auta, akce a stránky jen svých oddělení', async () => {
  const { ctx, admin } = await setup();
  const olga = await login(ctx, '4', READER);
  const search = async (cookie, q) => (await call(ctx, cookie, 'GET', `/api/search?q=${encodeURIComponent(q)}`)).body;

  assert.deepEqual((await search(olga, 'ramirez')).people.map((p) => p.callsign), ['EMT-1']);
  assert.deepEqual((await search(olga, 'emt-2')).people.map((p) => p.name), ['Olga Outsider']);
  assert.deepEqual((await search(olga, 'med')).vehicles, [], 'Olga k MED-12 nepatří');
  assert.deepEqual((await search(admin, 'med')).vehicles.map((v) => v.callsign), ['MED-12']);
  assert.deepEqual((await search(admin, '5ems')).vehicles.map((v) => v.callsign), ['MED-12'], 'i podle SPZ');
  assert.deepEqual((await search(olga, 'skoleni')).events.map((e) => e.title), ['Školení KPR']);

  const diego = await login(ctx, '2', READER);
  assert.deepEqual((await search(diego, 'stemi')).pages.map((p) => p.title), ['Protokol STEMI']);
  assert.deepEqual((await search(diego, 'sterilni')).pages, [], 'chirurgie není jeho oddělení');
  assert.deepEqual((await search(admin, 'sterilni')).pages.map((p) => p.departmentName), ['Surgery']);
  assert.deepEqual((await search(diego, 'x')).people, [], 'aspoň dva znaky');
});

test('oznámení přijde všem do zvonečku (i těm, kdo se přihlásí později), přečtení je pro každého zvlášť, po vypršení zmizí', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const created = await call(ctx, admin, 'POST', '/api/admin/announcements', { message: 'V sobotu porada celé EMS.', expiresAt: new Date(Date.now() + 86400e3).toISOString() });
  assert.equal(created.status, 200);

  const diego = await login(ctx, '2', READER);
  const bell = async (cookie) => (await call(ctx, cookie, 'GET', '/api/notifications')).body;
  let mine = await bell(diego);
  assert.equal(mine.unreadCount, 1);
  assert.equal(mine.entries[0].kind, 'announcement');
  assert.equal(mine.entries[0].message, 'V sobotu porada celé EMS.');
  assert.equal(mine.entries[0].read, false);

  await call(ctx, diego, 'POST', '/api/notifications/read', { id: mine.entries[0].id });
  mine = await bell(diego);
  assert.equal(mine.unreadCount, 0);
  assert.equal(mine.entries[0].read, true);
  assert.equal((await bell(await login(ctx, '4', READER))).unreadCount, 1, 'Olga ho má pořád nepřečtené');

  await call(ctx, admin, 'POST', '/api/notifications/read', { all: true });
  assert.equal((await bell(admin)).unreadCount, 0, '„označit vše“ zahrne i oznámení');

  ctx.db.prepare('UPDATE announcements SET expires_at = ?').run(new Date(Date.now() - 1000).toISOString());
  assert.equal((await bell(await login(ctx, '4', READER))).entries.length, 0, 'po vypršení zmizí');
});

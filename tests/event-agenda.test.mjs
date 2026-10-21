// Agenda u porady v Kalendáři: jen vedení + ten, kdo akci založil.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

const soon = (hours) => new Date(Date.now() + hours * 3600e3).toISOString();

test('agenda: zapne se u akce, body vidí jen vedení a zakladatel; probráno s výsledkem, pořadí, přesun neprobraných', async () => {
  const ctx = makeEnv();
  const chief = await login(ctx, '3', READER);   // Chief of kardiotest — may create department events
  const admin = await login(ctx, '100', ADMIN);
  const member = await login(ctx, '2', READER);
  const made = await call(ctx, chief, 'POST', '/api/calendar', { title: 'Porada kardiologie', startsAt: soon(2), departmentId: 'kardiotest', agenda: true });
  assert.equal(made.status, 200, JSON.stringify(made.body));
  const eventId = made.body.id;
  const calendar = (who) => call(ctx, who, 'GET', `/api/calendar?from=${encodeURIComponent(soon(-24))}&to=${encodeURIComponent(soon(48))}`);
  assert.equal((await calendar(chief)).body.events.find((e) => e.id === eventId).canAgenda, true);
  assert.equal((await calendar(member)).body.events.find((e) => e.id === eventId)?.canAgenda, false, 'člen agendu nevidí');
  assert.equal((await call(ctx, member, 'GET', `/api/calendar/agenda?eventId=${eventId}`)).status, 403);
  assert.equal((await call(ctx, member, 'POST', '/api/calendar/agenda', { eventId, title: 'Můj bod' })).status, 403);

  const a = (await call(ctx, chief, 'POST', '/api/calendar/agenda', { eventId, kind: 'discuss', title: 'Nové směny', description: 'Návrh rozpisu' })).body.id;
  const b = (await call(ctx, admin, 'POST', '/api/calendar/agenda', { eventId, kind: 'info', title: 'Nový defibrilátor' })).body.id;
  const c = (await call(ctx, chief, 'POST', '/api/calendar/agenda', { eventId, title: 'Školení' })).body.id;
  assert.equal((await call(ctx, chief, 'POST', '/api/calendar/agenda/order', { eventId, ids: [b, a, c] })).status, 200);
  let agenda = (await call(ctx, admin, 'GET', `/api/calendar/agenda?eventId=${eventId}`)).body;
  assert.deepEqual(agenda.items.map((item) => item.id), [b, a, c]);
  assert.equal(agenda.items[0].kind, 'info');
  assert.equal((await call(ctx, chief, 'POST', '/api/calendar/agenda/done', { id: a, done: true, outcome: 'Schváleno od pondělí.' })).status, 200);
  agenda = (await call(ctx, chief, 'GET', `/api/calendar/agenda?eventId=${eventId}`)).body;
  assert.equal(agenda.items.find((item) => item.id === a).outcome, 'Schváleno od pondělí.');
  assert.equal(agenda.items.find((item) => item.id === a).done, true);

  // the next meeting gets the undiscussed points
  const next = (await call(ctx, chief, 'POST', '/api/calendar', { title: 'Další porada', startsAt: soon(170), departmentId: 'kardiotest', agenda: true })).body.id;
  agenda = (await call(ctx, chief, 'GET', `/api/calendar/agenda?eventId=${eventId}`)).body;
  assert.ok(agenda.moveTargets.some((target) => target.id === next));
  const moved = await call(ctx, chief, 'POST', '/api/calendar/agenda/move', { eventId, toEventId: next });
  assert.equal(moved.body.moved, 2);
  const nextAgenda = (await call(ctx, chief, 'GET', `/api/calendar/agenda?eventId=${next}`)).body;
  assert.deepEqual(nextAgenda.items.map((item) => item.title), ['Nový defibrilátor', 'Školení']);
  assert.equal(nextAgenda.items[0].movedFrom, 'Porada kardiologie');
  assert.equal((await call(ctx, chief, 'GET', `/api/calendar/agenda?eventId=${eventId}`)).body.items.length, 1, 'probraný zůstal');

  // without the switch there is no agenda
  const plain = (await call(ctx, chief, 'POST', '/api/calendar', { title: 'Školení bez agendy', startsAt: soon(5), departmentId: 'kardiotest' })).body.id;
  assert.equal((await call(ctx, chief, 'GET', `/api/calendar/agenda?eventId=${plain}`)).status, 403);
});

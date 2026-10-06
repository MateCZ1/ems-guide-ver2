// Kalendář: akce jen pro vybrané role/lidi — against real SQLite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

const EMT = '1400000000000000001';
const CHIEF_CARDIO = '1400000000000000002';

async function setup() {
  const ctx = makeEnv();
  const boss = await login(ctx, '101', SUPER);
  await call(ctx, boss, 'POST', '/api/admin/bot-settings', {
    settings: [{ key: 'event_created', enabled: true, target: '1200000000000000901' }],
    rankRoles: { EMT }, departmentChiefRoles: { kardiotest: CHIEF_CARDIO },
  });
  return { ctx, boss };
}
const soon = () => new Date(Date.now() + 86400e3).toISOString();
const titles = (body) => body.upcoming.map((event) => event.title).sort();

test('akci vybraných rolí/lidí vidí a přihlásit se na ni můžou jen oni', async () => {
  const { ctx, boss } = await setup();
  const make = (title, discordPing) => call(ctx, boss, 'POST', '/api/calendar', { title, startsAt: soon(), discordPing });
  const emt = (await make('Školení EMT', { send: false, roles: [EMT] })).body.id;
  await make('Pro Olgu', { send: false, roles: [], users: ['4'] });
  await make('Pro všechny', { send: false, roles: [] });

  const diego = await login(ctx, '2', READER); // EMT
  const carla = await login(ctx, '3', READER); // PM, Chief kardiologie
  const olga = await login(ctx, '4', READER); // EMT
  assert.deepEqual(titles((await call(ctx, diego, 'GET', '/api/calendar')).body), ['Pro všechny', 'Školení EMT']);
  assert.deepEqual(titles((await call(ctx, carla, 'GET', '/api/calendar')).body), ['Pro všechny']);
  assert.deepEqual(titles((await call(ctx, olga, 'GET', '/api/calendar')).body), ['Pro Olgu', 'Pro všechny', 'Školení EMT']);

  assert.equal((await call(ctx, carla, 'POST', '/api/calendar/signup', { id: emt })).status, 403, 'Carla není EMT');
  assert.equal((await call(ctx, diego, 'POST', '/api/calendar/signup', { id: emt })).status, 200);

  const shown = (await call(ctx, diego, 'GET', '/api/calendar')).body.upcoming.find((event) => event.id === emt);
  assert.equal(shown.audienceLabel, 'hodnost EMT');
  assert.equal(shown.canSignUp, true);
  assert.equal(shown.audiencePick, null, 'výběr rolí vidí jen ten, kdo akci upravuje');

  // admin sees it in the month view, but can't sign up when not picked
  const admin = await login(ctx, '100', ADMIN);
  const from = new Date(Date.now() - 86400e3).toISOString();
  const to = new Date(Date.now() + 3 * 86400e3).toISOString();
  const month = (await call(ctx, admin, 'GET', `/api/calendar?from=${from}&to=${to}`)).body.events.find((event) => event.id === emt);
  assert.equal(month.invited, false);
  assert.equal(month.canSignUp, false);
  assert.deepEqual(month.audiencePick.roles, [EMT]);
  // hidden from search too
  assert.equal((await call(ctx, carla, 'GET', '/api/search?q=skoleni')).body.events.length, 0);
});

test('úprava bez výběru (formulář ho nenačetl) omezení zachová; s výběrem ho změní', async () => {
  const { ctx, boss } = await setup();
  const id = (await call(ctx, boss, 'POST', '/api/calendar', { title: 'Porada', startsAt: soon(), discordPing: { send: false, roles: [CHIEF_CARDIO] } })).body.id;
  await call(ctx, boss, 'POST', '/api/calendar', { id, title: 'Porada Chiefů', startsAt: soon() });
  const diego = await login(ctx, '2', READER);
  assert.deepEqual(titles((await call(ctx, diego, 'GET', '/api/calendar')).body), []);
  await call(ctx, boss, 'POST', '/api/calendar', { id, title: 'Porada pro všechny', startsAt: soon(), discordPing: { send: false, roles: [] } });
  assert.deepEqual(titles((await call(ctx, diego, 'GET', '/api/calendar')).body), ['Porada pro všechny']);
});

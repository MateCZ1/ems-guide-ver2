// MSU certifikace — against real SQLite (see tests/support/real-worker.mjs).
// Roster: 100 admin, 101 super admin, 2 Diego (EMT), 3 Carla (PM), 4 Olga (EMT).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call } from './support/real-worker.mjs';

const MSU_ROLE = '1400000000000000002';

test('žádost o zkoušku → jízda pod limitem bez nehody = certifikace + role na Discordu; QRV pak jde přiřadit', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/msu/settings', { limit: '1:45', roleId: MSU_ROLE })).status, 200);
  const diego = await login(ctx, '2', READER);
  assert.equal((await call(ctx, diego, 'POST', '/api/msu/request', { note: 'Klidně večer' })).status, 200);
  assert.equal((await call(ctx, diego, 'POST', '/api/msu/request', {})).status, 400, 'jedna žádost naráz');
  assert.equal((await call(ctx, admin, 'GET', '/api/msu')).body.requests.length, 1);
  assert.equal((await call(ctx, diego, 'POST', '/api/admin/msu/attempt', { discordId: '2', result: 'pass', time: '1:00' })).status, 403, 'časy zapisuje jen správce');

  const qrv = (await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'QRV-1', kind: 'qrv' })).body.id;
  assert.equal((await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: qrv, scope: 'person', ref: '2' })).status, 400, 'bez MSU ke QRV ne');

  ctx.sent.length = 0;
  const run = await call(ctx, admin, 'POST', '/api/admin/msu/attempt', { discordId: '2', result: 'pass', time: '1:42,500' });
  assert.deepEqual([run.status, run.body.passed, run.body.timeMs, run.body.newlyCertified], [200, true, 102500, true]);
  assert.ok(ctx.sent.some((m) => m.roleChange && m.roleChange.member === '2' && m.roleChange.role === MSU_ROLE && m.roleChange.add), 'role MSU přidělena');
  const mine = (await call(ctx, diego, 'GET', '/api/msu')).body.me;
  assert.equal(mine.certified, true);
  assert.equal(mine.pendingRequest, null, 'jízda žádost uzavřela');
  assert.equal((await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: qrv, scope: 'person', ref: '2' })).status, 200);
  assert.equal((await call(ctx, admin, 'GET', '/api/roster')).body.members.find((m) => m.discordId === '2').msu, true, 'štítek u zaměstnanců');
});

test('výsledek je uspěl/neuspěl; čas jen u úspěchu; žebříček z úspěšných jízd; odebrání vezme roli', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/admin/msu/settings', { limit: '1:45', roleId: MSU_ROLE });
  const attempt = (body) => call(ctx, admin, 'POST', '/api/admin/msu/attempt', body);
  assert.equal((await attempt({ discordId: '4' })).status, 400, 'bez výsledku ne');
  assert.equal((await attempt({ discordId: '4', result: 'pass' })).status, 400, 'úspěch bez času ne');
  const failed = await attempt({ discordId: '4', result: 'fail', note: 'Vyboural v zatáčce' });
  assert.deepEqual([failed.status, failed.body.passed, failed.body.timeMs], [200, false, 0], 'neúspěch bez času jde');
  assert.equal((await attempt({ discordId: '4', result: 'pass', time: '4:30' })).body.passed, true, 'admin rozhoduje — i nad limitem');
  assert.equal((await attempt({ discordId: '3', result: 'pass', time: 'rychle' })).status, 400);
  await attempt({ discordId: '3', result: 'pass', time: '95.2' });
  const board = (await call(ctx, admin, 'GET', '/api/msu')).body.leaderboard;
  assert.deepEqual(board.map((row) => [row.callsign, row.bestMs]), [['PM-1', 95200], ['EMT-2', 270000]], 'žebříček jen z úspěšných jízd s časem');

  ctx.sent.length = 0;
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/msu/revoke', { discordId: '4' })).status, 400, 'bez důvodu ne');
  assert.equal((await call(ctx, admin, 'POST', '/api/admin/msu/revoke', { discordId: '4', reason: 'Nehoda ve službě' })).status, 200);
  assert.ok(ctx.sent.some((m) => m.roleChange && m.roleChange.member === '4' && !m.roleChange.add), 'role odebrána');
  const olga = await login(ctx, '4', READER);
  const me = (await call(ctx, olga, 'GET', '/api/msu')).body.me;
  assert.deepEqual([me.certified, me.revoked.reason], [false, 'Nehoda ve službě']);
  assert.equal((await call(ctx, olga, 'POST', '/api/msu/request', {})).status, 200, 'po odebrání může znovu na zkoušku');
});

test('po vyhodnocení (jízda nebo zamítnutí) může člověk znovu žádat až za 24 h; vlastní zrušení pauzu nespouští', async () => {
  const ctx = makeEnv();
  const admin = await login(ctx, '100', ADMIN);
  const olga = await login(ctx, '4', READER);
  const ask = () => call(ctx, olga, 'POST', '/api/msu/request', {});
  const pending = async () => (await call(ctx, olga, 'GET', '/api/msu')).body.me.pendingRequest;

  assert.equal((await ask()).status, 200);
  assert.equal((await call(ctx, olga, 'DELETE', '/api/msu/request', { id: (await pending()).id })).body.status, 'cancelled');
  assert.equal((await ask()).status, 200, 'po vlastním zrušení hned znovu');

  assert.equal((await call(ctx, admin, 'DELETE', '/api/msu/request', { id: (await pending()).id, reason: 'Teď není volná trať' })).body.status, 'rejected');
  assert.ok(ctx.db.prepare("SELECT 1 FROM notifications WHERE discord_id = '4' AND kind = 'msu_result' AND message LIKE '%zamítnuta%'").get());
  const blocked = await ask();
  assert.equal(blocked.status, 400, 'po zamítnutí 24 h pauza');
  assert.ok((await call(ctx, olga, 'GET', '/api/msu')).body.me.nextRequestAt);

  // 25 hours later it's open again; a recorded run is also a decision
  ctx.db.prepare("UPDATE msu_requests SET closed_at = ?").run(new Date(Date.now() - 25 * 3600e3).toISOString());
  assert.equal((await ask()).status, 200);
  await call(ctx, admin, 'POST', '/api/admin/msu/attempt', { discordId: '4', result: 'fail' });
  assert.equal((await ask()).status, 400, 'po zapsané jízdě taky 24 h');
});

// „Zobrazit jako“: vedení si web prohlédne jako běžný zaměstnanec nebo Chief
// oddělení (na školení), bez změny rolí na Discordu.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

async function viewAs(ctx, cookie, body) {
  const response = await worker.fetch(new Request('https://ems.test/api/view-as', { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), ctx.env);
  const set = response.headers.getSetCookie().find((value) => value.startsWith('ems_view_as='))?.split(';')[0] || '';
  return { status: response.status, cookie: set && !set.endsWith('=') ? `${cookie}; ${set}` : cookie };
}

test('zobrazit jako zaměstnanec / Chief: jen vedení, práva vedení se dočasně vypnou, Chief jen vybraného oddělení', async () => {
  const ctx = makeEnv();
  const superAdmin = await login(ctx, '101', SUPER);
  const member = await login(ctx, '2', READER);
  assert.equal((await viewAs(ctx, member, { mode: 'member' })).status, 403, 'běžný člen ne');

  const asMember = (await viewAs(ctx, superAdmin, { mode: 'member' })).cookie;
  const session = (await call(ctx, asMember, 'GET', '/api/session')).body;
  assert.equal(session.isAdmin, false);
  assert.equal(session.isSuperAdmin, false);
  assert.equal(session.viewAs.mode, 'member');
  assert.equal(session.canViewAs, true, 'přepnout zpátky jde dál');
  assert.equal((await call(ctx, asMember, 'GET', '/api/admin/staff-photos')).status, 403, 'administrace zavřená');
  assert.equal((await call(ctx, asMember, 'GET', '/api/department?id=kardiotest')).status, 403, 'cizí oddělení nevidí');

  const asChief = (await viewAs(ctx, superAdmin, { mode: 'chief', departmentId: 'kardiotest' })).cookie;
  const chiefSession = (await call(ctx, asChief, 'GET', '/api/session')).body;
  assert.deepEqual(chiefSession.myDepartments.filter((d) => d.isChief).map((d) => d.id), ['kardiotest']);
  const page = await call(ctx, asChief, 'GET', '/api/department?id=kardiotest');
  assert.equal(page.status, 200, JSON.stringify(page.body));
  assert.equal(page.body.canEdit, true, 'jako Chief smí upravovat');
  assert.equal((await call(ctx, asChief, 'GET', '/api/department?id=chirurgtest')).status, 403, 'jiné oddělení ne');
  assert.equal((await call(ctx, asChief, 'GET', '/api/admin/staff-photos')).status, 403);

  // the real login is untouched: without the preview cookie everything is back
  assert.equal((await call(ctx, superAdmin, 'GET', '/api/session')).body.isSuperAdmin, true);
  const off = await worker.fetch(new Request('https://ems.test/api/view-as', { method: 'POST', headers: { Cookie: asChief, 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'off' }) }), ctx.env);
  assert.ok(off.headers.getSetCookie().some((value) => value.startsWith('ems_view_as=;')), 'ukončení smaže náhled');
});

// Online objednání — against real SQLite. 100 admin, 2 Diego (member), 3 Carla (Chief of Cardiology), 4 Olga (no department).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, makeEnv, login, call, discordFetch, notificationsOf } from './support/real-worker.mjs';

const local = (days) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague', dateStyle: 'short', timeStyle: 'short' }).format(Date.now() + days * 864e5).replace(' ', 'T');
async function visit(ctx, path, fields) {
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent);
  try {
    if (!fields) return await (await worker.fetch(new Request(`https://ems.test${path}`), ctx.env)).text();
    // the signed time token, taken from the page with that form and made old enough
    const realNow = Date.now;
    Date.now = () => realNow() - 60_000;
    const page = await (await worker.fetch(new Request(`https://ems.test${fields.kod ? `/stav?kod=${fields.kod}` : '/objednani'}`), ctx.env)).text();
    Date.now = realNow;
    const token = page.match(/name="t" value="([^"]+)"/)[1];
    fields = { ...fields, t: fields.t ?? token };
    const response = await worker.fetch(new Request(`https://ems.test${path}`, { method: 'POST', body: new URLSearchParams(fields), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }), ctx.env);
    return await response.text();
  } finally {
    globalThis.fetch = original;
  }
}

test('chief zapne objednávání a vybere lidi; pacient se objedná a termín skončí v kalendáři', async () => {
  const ctx = makeEnv();
  const carla = await login(ctx, '3', READER);
  const diego = await login(ctx, '2', READER);
  const settings = { departmentId: 'kardiotest', enabled: true, handlers: ['2'] };
  assert.equal((await call(ctx, diego, 'POST', '/api/bookings/settings', settings)).status, 403, 'nastavuje jen chief');
  assert.match(await visit(ctx, '/objednani'), /žádné oddělení nenabízí/);
  assert.equal((await call(ctx, carla, 'POST', '/api/bookings/settings', settings)).status, 200);
  assert.match(await visit(ctx, '/objednani'), /<option value="kardiotest"/);

  const order = { oddeleni: 'kardiotest', jmeno: 'John Smith', duvod: 'Bolest na hrudi', t1: local(2), t2: local(3) };
  // the token was made against another page load, so the form is rejected without it
  assert.match(await visit(ctx, '/objednani', { ...order, t: 'x.y' }), /Formulář vypršel/);
  const sent = await visit(ctx, '/objednani', order);
  const code = sent.match(/class="ph-code">([A-Z0-9-]+)</)?.[1];
  assert.ok(code, sent.slice(sent.indexOf('<main'), sent.indexOf('<main') + 600));
  assert.match(await visit(ctx, '/objednani', order), /otevřenou objednávku/);
  assert.equal(notificationsOf(ctx, '2').length, 1, 'jen vybraný člověk');
  assert.equal(notificationsOf(ctx, '3').length, 0);

  const list = (await call(ctx, diego, 'GET', '/api/bookings?departmentId=kardiotest')).body;
  assert.equal(list.canManage, false);
  const olga = await login(ctx, '4', READER);
  assert.equal((await call(ctx, olga, 'GET', '/api/bookings?departmentId=kardiotest')).status, 403);
  const { id } = list.bookings[0];
  assert.equal((await call(ctx, diego, 'POST', '/api/bookings/action', { id, action: 'confirm', slot: 0 })).status, 200);
  const event = ctx.db.prepare('SELECT * FROM calendar_events').get();
  assert.match(event.title, /John Smith/);
  assert.match(await visit(ctx, `/stav?kod=${code}`), /Termín potvrzen/);

  await call(ctx, diego, 'POST', '/api/bookings/action', { id, action: 'offer', slot: local(4) });
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM calendar_events').get().n, 0, 'starý termín z kalendáře zmizí');
  await visit(ctx, '/stav/objednavka', { kod: code, akce: 'prijmout' });
  assert.equal(ctx.db.prepare('SELECT status FROM bookings').get().status, 'confirmed');
  await visit(ctx, '/stav/objednavka', { kod: code, akce: 'zrusit' });
  assert.equal(ctx.db.prepare('SELECT status FROM bookings').get().status, 'cancelled');
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM calendar_events').get().n, 0);
});

// Vozidla — against real SQLite (see tests/support/real-worker.mjs).
// Roster: 100 admin (Head), 101 super admin (Director), 2 Diego (EMT, Cardiology),
// 3 Carla (PM, Chief of Cardiology), 4 Olga (EMT, no department).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { READER, ADMIN, SUPER, makeEnv, login, call, discordFetch, notificationsOf } from './support/real-worker.mjs';

function withFakeR2(ctx) {
  const objects = new Map();
  ctx.r2 = objects;
  ctx.env.DEPT_FILES = {
    async put(key, value, options) { objects.set(key, { body: value, type: options?.httpMetadata?.contentType }); },
    async get(key) { const o = objects.get(key); return o ? { body: o.body } : null; },
    async delete(key) { objects.delete(key); },
  };
  return ctx;
}

async function upload(ctx, cookie, vehicleId, type = 'image/jpeg') {
  const form = new FormData();
  form.set('vehicleId', vehicleId);
  form.set('file', new File([new Uint8Array([1, 2, 3])], 'sanitka.jpg', { type }));
  const response = await worker.fetch(new Request('https://ems.test/api/vehicles/image', { method: 'POST', headers: { Cookie: cookie }, body: form }), ctx.env);
  return { status: response.status, body: await response.json() };
}

async function rawGet(ctx, cookie, path) {
  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent);
  try {
    return await worker.fetch(new Request(`https://ems.test${path}`, { headers: { Cookie: cookie } }), ctx.env);
  } finally {
    globalThis.fetch = original;
  }
}

async function fleet(ctx) {
  const admin = await login(ctx, '100', ADMIN);
  const med = (await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'MED-12', model: 'Ford F-450', plate: '5ems123', kind: 'ambulance', topicId: 'equipment/vybaveni-sanitky', topicTitle: 'Vybavení sanitky' })).body.id;
  const qrv = (await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'QRV-1', model: 'Tahoe', kind: 'qrv' })).body.id;
  const heli = (await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'AIR-1', kind: 'helicopter', status: 'retired' })).body.id;
  return { admin, med, qrv, heli };
}

const names = (list) => list.map((v) => v.callsign).sort();

test('člen vidí jen auta, ke kterým je přiřazený — osobně, přes oddělení nebo hodnost; správce vidí všechna', async () => {
  const ctx = makeEnv();
  const { admin, med, qrv } = await fleet(ctx);
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'person', ref: '3', role: 'lead' });
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'department', ref: 'kardiotest' });
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: qrv, scope: 'tag', ref: 'EMT' });
  // QRV needs the MSU certificate: Diego has it, Olga (also EMT) doesn't
  ctx.db.prepare("INSERT INTO msu_certs (discord_id, certified_at) VALUES ('2', '2026-01-01T00:00:00.000Z')").run();

  const view = async (id) => (await call(ctx, await login(ctx, id, READER), 'GET', '/api/vehicles')).body;
  const carla = await view('3');
  assert.deepEqual(names(carla.vehicles), ['MED-12']);
  assert.equal(carla.vehicles[0].myRole, 'lead');
  assert.equal(carla.canManage, false);
  assert.equal(carla.vehicles[0].assignments, undefined, 'člen nevidí seznam přiřazení');
  assert.equal(carla.unassigned, null);

  const diego = await view('2');
  assert.deepEqual(names(diego.vehicles), ['MED-12', 'QRV-1'], 'kardiologie + hodnost EMT');
  assert.deepEqual(diego.vehicles.map((v) => v.myRole), ['user', 'user']);
  assert.deepEqual(diego.vehicles.find((v) => v.callsign === 'MED-12').leads.map((l) => l.name), ['Carla Chief']);

  assert.deepEqual(names((await view('4')).vehicles), [], 'EMT bez MSU QRV nevidí');

  const adminView = (await call(ctx, admin, 'GET', '/api/vehicles')).body;
  assert.deepEqual(names(adminView.vehicles), ['AIR-1', 'MED-12', 'QRV-1']);
  assert.equal(adminView.vehicles.find((v) => v.callsign === 'MED-12').plate, '5EMS123');
  assert.deepEqual(adminView.vehicles.find((v) => v.callsign === 'MED-12').assignments.map((a) => `${a.scope}:${a.name}:${a.role}`).sort(),
    ['department:Cardiology:user', 'person:Carla Chief:lead']);
  assert.deepEqual(adminView.unassigned.map((m) => m.name).sort(), ['Ben Super', 'Emily Admin', 'Olga Outsider'], 'upozornění: kdo nemá žádné auto (QRV bez MSU se nepočítá)');
});

test('vyřazené auto se do „má auto“ nepočítá', async () => {
  const ctx = makeEnv();
  const { admin, heli } = await fleet(ctx);
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: heli, scope: 'person', ref: '4' });
  const view = (await call(ctx, admin, 'GET', '/api/vehicles')).body;
  assert.ok(view.unassigned.some((m) => m.discordId === '4'));
});

test('spravovat auta smí jen správce; označení je unikátní; „odpovídá“ jde dát jen člověku', async () => {
  const ctx = makeEnv();
  const { admin, med } = await fleet(ctx);
  const chief = await login(ctx, '3', READER);
  assert.equal((await call(ctx, chief, 'POST', '/api/vehicles', { callsign: 'X-1', kind: 'qrv' })).status, 403);
  assert.equal((await call(ctx, chief, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'person', ref: '3' })).status, 403);
  assert.equal((await call(ctx, chief, 'DELETE', '/api/vehicles', { id: med })).status, 403);
  assert.equal((await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'med-12', kind: 'qrv' })).status, 409);
  assert.equal((await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'X-2', kind: 'tank' })).status, 400);
  assert.equal((await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'tag', ref: 'NOPE' })).status, 400);
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'department', ref: 'kardiotest', role: 'lead' });
  assert.equal(ctx.db.prepare('SELECT role FROM vehicle_assignments WHERE scope = ?').get('department').role, 'user');
  assert.equal((await call(ctx, admin, 'DELETE', '/api/vehicles/assign', { vehicleId: med, scope: 'department', ref: 'kardiotest' })).status, 200);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM vehicle_assignments').get().n, 0);
});

test('odpovědná osoba pošle oznámení všem přiřazeným (zvonek + Discord) a může změnit stav; jen jednou za pár minut', async () => {
  const ctx = makeEnv();
  const { admin, med } = await fleet(ctx);
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'person', ref: '3', role: 'lead' });
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'department', ref: 'kardiotest' });
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'person', ref: '4' });

  assert.equal((await call(ctx, await login(ctx, '2', READER), 'POST', '/api/vehicles/notice', { vehicleId: med, message: 'x' })).status, 403, 'běžný uživatel auta ne');
  const chief = await login(ctx, '3', READER);
  ctx.sent.length = 0;
  const sent = await call(ctx, chief, 'POST', '/api/vehicles/notice', { vehicleId: med, message: 'Stojí rozbité v garáži, prosím opravte ho.', status: 'service' });
  assert.equal(sent.status, 200);
  assert.equal(sent.body.recipients, 2, 'Diego (oddělení) a Olga, ne odesílatel');
  for (const id of ['2', '4']) assert.ok(notificationsOf(ctx, id).some((n) => n.kind === 'vehicle_notice' && n.message.includes('rozbité') && n.message.includes('V servisu')));
  assert.equal(notificationsOf(ctx, '3').length, 0);
  assert.deepEqual(ctx.sent.map((m) => m.channel).sort(), ['dm-2', 'dm-4']);
  assert.match(ctx.sent[0].content, /^<@\d> 🚑 \*\*MED-12 \(Ford F-450\)\*\* — Stojí rozbité/);
  assert.equal(ctx.db.prepare('SELECT status FROM vehicles WHERE id = ?').get(med).status, 'service');

  assert.equal((await call(ctx, chief, 'POST', '/api/vehicles/notice', { vehicleId: med, message: 'Znovu' })).status, 429);
  assert.equal((await call(ctx, admin, 'POST', '/api/vehicles/notice', { vehicleId: med, message: 'Opraveno', status: 'active' })).status, 200, 'správce limit nemá');
});

test('fotku vidí jen ten, kdo má k autu přístup; se smazáním auta zmizí i z úložiště', async () => {
  const ctx = withFakeR2(makeEnv());
  const { admin, med } = await fleet(ctx);
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'person', ref: '2' });
  assert.equal((await upload(ctx, admin, med, 'application/pdf')).status, 400);
  assert.equal((await upload(ctx, await login(ctx, '2', READER), med)).status, 403);
  assert.equal((await upload(ctx, admin, med)).status, 200);
  assert.equal((await upload(ctx, admin, med)).status, 200, 'nová fotka nahradí starou');
  assert.equal(ctx.r2.size, 1);

  assert.equal((await rawGet(ctx, await login(ctx, '2', READER), `/api/vehicles/image?id=${med}`)).status, 200);
  assert.equal((await rawGet(ctx, await login(ctx, '4', READER), `/api/vehicles/image?id=${med}`)).status, 403);
  assert.ok((await call(ctx, admin, 'GET', '/api/vehicles')).body.vehicles.find((v) => v.id === med).image);

  assert.equal((await call(ctx, admin, 'DELETE', '/api/vehicles', { id: med })).status, 200);
  assert.equal(ctx.r2.size, 0);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM vehicle_assignments').get().n, 0);
});

test('oznámení k vozidlu v kanálu označí roli oddělení/hodnosti místo jejích lidí; kdo je jen osobně nebo bez role, je označen zvlášť', async () => {
  const ctx = makeEnv();
  const { admin, med } = await fleet(ctx);
  const superAdmin = await login(ctx, '101', SUPER);
  const CHANNEL = '1200000000000000901';
  const CARDIO = '1400000000000000001';
  const EMT = '1400000000000000002';
  await call(ctx, superAdmin, 'POST', '/api/admin/bot-settings', {
    settings: [{ key: 'vehicle_notice', enabled: true, target: CHANNEL }],
    departmentRoles: { kardiotest: CARDIO },
    rankRoles: { EMT },
  });
  const ranks = (await call(ctx, superAdmin, 'GET', '/api/admin/bot-settings')).body.ranks;
  assert.equal(ranks.find((rank) => rank.tag === 'EMT').discordRoleId, EMT);

  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'person', ref: '3', role: 'lead' });
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'department', ref: 'kardiotest' }); // Diego
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'tag', ref: 'EMT' }); // Diego + Olga
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'tag', ref: 'Head' }); // Emily, no role mapped
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'person', ref: '101' });

  ctx.sent.length = 0;
  const sent = await call(ctx, await login(ctx, '3', READER), 'POST', '/api/vehicles/notice', { vehicleId: med, message: 'Rozbité.' });
  assert.equal(sent.body.recipients, 4, 'Diego, Olga, Emily, Ben — ne odesílatel');
  assert.equal(ctx.sent.length, 1, 'jedna zpráva do kanálu');
  const post = ctx.sent[0];
  assert.equal(post.channel, CHANNEL);
  assert.deepEqual(post.roles.sort(), [CARDIO, EMT].sort());
  assert.deepEqual(post.mentions.sort(), ['100', '101'], 'Emily (hodnost bez role) a Ben (osobně)');
  assert.match(post.content, /^<@&1400000000000000001> <@&1400000000000000002> (<@100> <@101>|<@101> <@100>)\n🚑/, 'nejdřív role, pak jednotlivci');
  assert.ok(notificationsOf(ctx, '2').some((n) => n.kind === 'vehicle_notice'), 'zvonek dostane každý');
});

test('závadu nahlásí kdokoli z přiřazených: auto jde do servisu a ostatní to vědí; po opravě zpět do provozu a vědí to odpovědná osoba a ten, kdo ji nahlásil', async () => {
  const ctx = makeEnv();
  const { admin, med } = await fleet(ctx);
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'person', ref: '3', role: 'lead' });
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'department', ref: 'kardiotest' });
  const diego = await login(ctx, '2', READER);
  assert.equal((await call(ctx, await login(ctx, '4', READER), 'POST', '/api/vehicles/defects', { vehicleId: med, description: 'x' })).status, 403, 'kdo k autu nepatří, závadu nenahlásí');
  const CHANNEL = '1200000000000000901';
  const MECHANICS = '1400000000000000002'; // role údržbářů
  await call(ctx, await login(ctx, '101', SUPER), 'POST', '/api/admin/bot-settings', { settings: [{ key: 'vehicle_defect', enabled: true, target: CHANNEL, mentionRole: MECHANICS }] });

  ctx.sent.length = 0;
  const first = await call(ctx, diego, 'POST', '/api/vehicles/defects', { vehicleId: med, description: 'Nefunguje maják.' });
  assert.equal(first.status, 200);
  await call(ctx, diego, 'POST', '/api/vehicles/defects', { vehicleId: med, description: 'Prázdná kyslíková lahev.' });
  assert.equal(ctx.db.prepare('SELECT status FROM vehicles WHERE id = ?').get(med).status, 'service');
  assert.ok(notificationsOf(ctx, '3').some((n) => n.kind === 'vehicle_defect' && n.message.includes('maják')));
  const posted = ctx.sent.filter((m) => m.content.includes('🔧 **Závada na MED-12'));
  assert.deepEqual(posted.map((m) => m.channel), [CHANNEL, CHANNEL], 'jen do kanálu závad, žádné DM přiřazeným');
  assert.ok(posted[0].content.startsWith(`<@&${MECHANICS}>`), 'označí jen roli údržbářů');
  assert.ok(!/<@\d/.test(posted[0].content), 'lidi s autem neoznačí');

  let view = (await call(ctx, diego, 'GET', '/api/vehicles')).body.vehicles.find((v) => v.id === med);
  assert.deepEqual(view.openDefects.map((d) => d.description).sort(), ['Nefunguje maják.', 'Prázdná kyslíková lahev.']);

  const carla = await login(ctx, '3', READER);
  const ids = view.openDefects.map((d) => d.id);
  assert.equal((await call(ctx, carla, 'POST', '/api/vehicles/defects/fix', { id: ids[0], note: 'Vyměněná žárovka' })).body.backInService, false, 'jedna závada ještě zbývá');
  assert.equal((await call(ctx, carla, 'POST', '/api/vehicles/defects/fix', { id: ids[0] })).status, 409);
  ctx.sent.length = 0;
  assert.equal((await call(ctx, carla, 'POST', '/api/vehicles/defects/fix', { id: ids[1] })).body.backInService, true);
  assert.equal(ctx.db.prepare('SELECT status FROM vehicles WHERE id = ?').get(med).status, 'active');
  assert.ok(notificationsOf(ctx, '2').some((n) => n.kind === 'vehicle_fixed'), 'kdo nahlásil, ví že je opraveno');
  assert.deepEqual(ctx.sent.filter((m) => !m.edit).map((m) => m.channel), ['dm-2'], 'odpovědná osoba opravovala sama, tak jen nahlašovatel');
  assert.ok(ctx.sent.some((m) => m.edit && m.channel === CHANNEL && m.components.length === 0), 'u příspěvku v Discordu zmizí tlačítko');

  view = (await call(ctx, diego, 'GET', '/api/vehicles')).body.vehicles.find((v) => v.id === med);
  assert.equal(view.openDefects.length, 0);
  assert.equal(view.defectHistory.length, 2);
  assert.ok(view.defectHistory.some((d) => d.fixNote === 'Vyměněná žárovka' && d.fixedBy === 'Carla Chief'));

  await call(ctx, admin, 'DELETE', '/api/vehicles', { id: med });
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM vehicle_defects').get().n, 0);
});

// ---------- tlačítko „Opraveno“ v Discordu ----------
test('údržba označí závadu jako opravenou tlačítkem v Discordu — bez přístupu na web; podpis se ověřuje', async () => {
  const ctx = makeEnv();
  const { admin, med } = await fleet(ctx);
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'person', ref: '2' });
  const CHANNEL = '1200000000000000901';
  const MECHANICS = '1400000000000000002';
  await call(ctx, await login(ctx, '101', SUPER), 'POST', '/api/admin/bot-settings', { settings: [{ key: 'vehicle_defect', enabled: true, target: CHANNEL, mentionRole: MECHANICS }] });

  const keys = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey));
  ctx.env.DISCORD_PUBLIC_KEY = Buffer.from(raw).toString('hex');
  const click = async (payload, { sign = true } = {}) => {
    const body = JSON.stringify(payload);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = Buffer.from(await crypto.subtle.sign('Ed25519', keys.privateKey, new TextEncoder().encode(timestamp + body))).toString('hex');
    const original = globalThis.fetch;
    globalThis.fetch = discordFetch(ctx.sent);
    try {
      const response = await worker.fetch(new Request('https://ems.test/discord/interactions', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Signature-Ed25519': sign ? signature : '0'.repeat(128), 'X-Signature-Timestamp': timestamp }, body,
      }), ctx.env);
      return { status: response.status, body: response.status === 200 ? await response.json() : null };
    } finally {
      globalThis.fetch = original;
    }
  };

  assert.deepEqual((await click({ type: 1 })).body, { type: 1 }, 'Discord si ověří adresu');
  assert.equal((await click({ type: 1 }, { sign: false })).status, 401, 'nepodepsaný požadavek neprojde');

  ctx.sent.length = 0;
  const diego = await login(ctx, '2', READER);
  await call(ctx, diego, 'POST', '/api/vehicles/defects', { vehicleId: med, description: 'Nefunguje maják.' });
  const post = ctx.sent.find((m) => m.channel === CHANNEL);
  const button = post.components[0].components[0];
  assert.equal(button.label, 'Opraveno');

  const press = (roles) => click({ type: 3, data: { custom_id: button.custom_id }, member: { roles, nick: 'Mechanik Franta', user: { id: '777', username: 'franta' } } });
  const denied = await press(['1400000000000000001']); // '777' není na webu vůbec
  assert.equal(denied.body.type, 4);
  assert.equal(denied.body.data.flags, 64, 'odmítnutí vidí jen ten, kdo klikl');
  assert.equal(ctx.db.prepare('SELECT status FROM vehicles WHERE id = ?').get(med).status, 'service');

  const done = await press([MECHANICS]);
  assert.equal(done.body.type, 7, 'zpráva se upraví');
  assert.deepEqual(done.body.data.components, [], 'tlačítko zmizí');
  assert.match(done.body.data.content, /Opraveno\*\* — Mechanik Franta/);
  assert.equal(ctx.db.prepare('SELECT status FROM vehicles WHERE id = ?').get(med).status, 'active');
  assert.equal(ctx.db.prepare('SELECT fixed_by_name FROM vehicle_defects').get().fixed_by_name, 'Mechanik Franta');
  assert.ok(notificationsOf(ctx, '2').some((n) => n.kind === 'vehicle_fixed'), 'kdo nahlásil, ví že je opraveno');
  assert.match((await press([MECHANICS])).body.data.content, /Mechanik Franta/, 'druhé kliknutí nic nezmění');

  // a web admin without the mechanics role may confirm it from Discord too
  await call(ctx, diego, 'POST', '/api/vehicles/defects', { vehicleId: med, description: 'Bliká kontrolka.' });
  const adminPost = ctx.sent.filter((m) => m.channel === CHANNEL && m.components).at(-1);
  const byAdmin = await click({ type: 3, data: { custom_id: adminPost.components[0].components[0].custom_id }, member: { roles: [], nick: '[Head-1] Emily Admin', user: { id: '100', username: 'emily' } } });
  assert.equal(byAdmin.body.type, 7, 'správce webu potvrdí opravu z Discordu');
  assert.match(byAdmin.body.data.content, /Opraveno\*\* — Emily Admin/, 'jméno ze seznamu zaměstnanců, bez volačky');

  // fixed on the web instead → the Discord post loses its button too
  ctx.sent.length = 0;
  await call(ctx, diego, 'POST', '/api/vehicles/defects', { vehicleId: med, description: 'Prázdná lahev.' });
  const second = ctx.sent.find((m) => m.channel === CHANNEL && !m.edit);
  const open = (await call(ctx, diego, 'GET', '/api/vehicles')).body.vehicles.find((v) => v.id === med).openDefects[0];
  await call(ctx, admin, 'POST', '/api/vehicles/defects/fix', { id: open.id });
  const edit = ctx.sent.find((m) => m.edit);
  assert.ok(edit && edit.channel === CHANNEL && edit.components.length === 0 && /Opraveno/.test(edit.content), `upravena zpráva ${second && 'z kanálu'}`);
});

test('na kartě auta je vidět, kdo ho smí používat — i pro běžného člena', async () => {
  const ctx = makeEnv();
  const { admin, med } = await fleet(ctx);
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'person', ref: '3', role: 'lead' });
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'tag', ref: 'EMT' });
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'department', ref: 'kardiotest' });
  await call(ctx, admin, 'POST', '/api/vehicles/assign', { vehicleId: med, scope: 'person', ref: '4' });
  const diego = await login(ctx, '2', READER);
  const view = (await call(ctx, diego, 'GET', '/api/vehicles')).body.vehicles.find((v) => v.id === med);
  assert.equal(view.assignments, undefined, 'správa přiřazení zůstává adminům');
  assert.deepEqual(view.usedBy.map((u) => [u.scope, u.label]), [['tag', 'EMT'], ['department', 'Cardiology'], ['person', 'EMT-2 Olga Outsider']], 'hodnosti, oddělení, lidi; odpovědná osoba je zvlášť');
});

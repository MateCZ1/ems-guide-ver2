// Nightly backup to R2 — against real SQLite (see tests/support/real-worker.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import worker from '../_worker.js';
import { ADMIN, SUPER, makeEnv, login, call, cron, discordFetch } from './support/real-worker.mjs';

function fakeR2() {
  const objects = new Map();
  return {
    objects,
    async put(key, value) { objects.set(key, typeof value === 'string' ? value : new TextDecoder().decode(value)); },
    async get(key) { return objects.has(key) ? { text: async () => objects.get(key), body: objects.get(key) } : null; },
    async delete(keys) { for (const key of [].concat(keys)) objects.delete(key); },
    async list({ prefix = '', delimiter } = {}) {
      const keys = [...objects.keys()].filter((key) => key.startsWith(prefix)).sort();
      if (!delimiter) return { objects: keys.map((key) => ({ key, size: objects.get(key).length })), truncated: false };
      const prefixes = new Set();
      const direct = [];
      for (const key of keys) {
        const rest = key.slice(prefix.length);
        const cut = rest.indexOf(delimiter);
        if (cut >= 0) prefixes.add(prefix + rest.slice(0, cut + 1)); else direct.push({ key, size: objects.get(key).length });
      }
      return { objects: direct, delimitedPrefixes: [...prefixes], truncated: false };
    },
  };
}

// UTC instant that is <hour>:00 in Prague on the given Prague date.
function pragueAt(ymd, hour) {
  for (let h = 0; h < 24; h += 1) {
    const candidate = new Date(`${ymd}T${String(h).padStart(2, '0')}:00:00Z`);
    const local = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(candidate);
    const get = (type) => local.find((part) => part.type === type).value;
    if (`${get('year')}-${get('month')}-${get('day')}` === ymd && Number(get('hour')) === hour) return candidate;
  }
  // Early Prague hours fall on the previous UTC day.
  const previous = new Date(`${ymd}T00:00:00Z`);
  previous.setUTCDate(previous.getUTCDate() - 1);
  for (let h = 20; h < 24; h += 1) {
    const candidate = new Date(`${previous.toISOString().slice(0, 10)}T${h}:00:00Z`);
    if (Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', hourCycle: 'h23' }).format(candidate)) === hour) return candidate;
  }
  throw new Error('no such hour');
}

async function runNight(ctx, ymd) {
  for (const hour of [1, 2, 3, 4, 5]) await cron(ctx, pragueAt(ymd, hour));
}

test('v noci se postupně zálohují všechny tabulky, na konci schema + manifest bez chybějících', async () => {
  const ctx = makeEnv();
  ctx.env.DEPT_FILES = fakeR2();
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'MED-12', kind: 'ambulance' });

  await cron(ctx, pragueAt('2026-09-20', 1));
  const afterFirst = [...ctx.env.DEPT_FILES.objects.keys()];
  assert.ok(afterFirst.length > 10 && !afterFirst.includes('backups/2026-09-20/practice_choices.json'), 'v 1:00 první polovina malých tabulek, velké mají svou hodinu');
  await cron(ctx, pragueAt('2026-09-20', 2));
  assert.ok(ctx.env.DEPT_FILES.objects.has('backups/2026-09-20/practice_choices.json'), 've 2:00 velká tabulka');
  await runNight(ctx, '2026-09-20');

  const tables = ctx.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name != 'd1_migrations'").all().map((row) => row.name);
  for (const table of tables) assert.ok(ctx.env.DEPT_FILES.objects.has(`backups/2026-09-20/${table}.json`), `${table} zálohováno`);
  const manifest = JSON.parse(ctx.env.DEPT_FILES.objects.get('backups/2026-09-20/manifest.json'));
  assert.deepEqual(manifest.missing, []);
  assert.match(ctx.env.DEPT_FILES.objects.get('backups/2026-09-20/schema.sql'), /CREATE TABLE vehicles/);
  assert.equal(JSON.parse(ctx.env.DEPT_FILES.objects.get('backups/2026-09-20/vehicles.json'))[0].callsign, 'MED-12');

  await cron(ctx, pragueAt('2026-09-20', 13));
  assert.equal(ctx.env.DEPT_FILES.objects.size, tables.length + 2, 'přes den se nic nezálohuje');
});

test('starší zálohy než 14 dní se mažou; seznam a stažení jen pro super admina; stažená záloha jde obnovit', async () => {
  const ctx = makeEnv();
  ctx.env.DEPT_FILES = fakeR2();
  ctx.env.DEPT_FILES.objects.set('backups/2026-09-01/users.json', '[]');
  ctx.env.DEPT_FILES.objects.set('backups/2026-09-01/manifest.json', '{"missing":[],"tables":[]}');
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, admin, 'POST', '/api/vehicles', { callsign: 'MED-12', kind: 'ambulance', note: "Stání 3, pozor na 'uvozovky'" });
  await runNight(ctx, '2026-09-20');
  assert.equal([...ctx.env.DEPT_FILES.objects.keys()].some((key) => key.startsWith('backups/2026-09-01/')), false, 'záloha z 1. 9. je starší než 14 dní');

  assert.equal((await call(ctx, admin, 'GET', '/api/admin/backups')).status, 403);
  const superAdmin = await login(ctx, '101', SUPER);
  const list = (await call(ctx, superAdmin, 'GET', '/api/admin/backups')).body;
  assert.equal(list.backups.length, 1);
  assert.equal(list.backups[0].date, '2026-09-20');
  assert.equal(list.backups[0].complete, true);

  const original = globalThis.fetch;
  globalThis.fetch = discordFetch(ctx.sent);
  let response;
  try {
    response = await worker.fetch(new Request('https://ems.test/api/admin/backups/download?date=2026-09-20', { headers: { Cookie: superAdmin } }), ctx.env);
  } finally {
    globalThis.fetch = original;
  }
  assert.equal(response.status, 200);
  const backup = JSON.parse(await response.text());
  assert.equal(backup.date, '2026-09-20');
  assert.equal(backup.tables.vehicles[0].callsign, 'MED-12');

  // Restore script → SQL that brings the data back into an empty copy of the schema.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ems-backup-'));
  const backupFile = path.join(dir, 'backup.json');
  fs.writeFileSync(backupFile, JSON.stringify(backup));
  const sql = execFileSync(process.execPath, [new URL('../scripts/restore-backup.mjs', import.meta.url).pathname, backupFile, '--tables', 'vehicles'], { encoding: 'utf8' });
  const fresh = new DatabaseSync(':memory:');
  fresh.exec(backup.schema);
  fresh.exec(sql);
  assert.equal(fresh.prepare('SELECT note FROM vehicles').get().note, "Stání 3, pozor na 'uvozovky'");
});

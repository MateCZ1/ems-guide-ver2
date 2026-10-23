// Veřejný web: čísla na úvodní stránce se počítají ze zápisů — jen souhrny a až od prahu.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { makeEnv } from './support/real-worker.mjs';

const home = async (ctx) => (await worker.fetch(new Request('https://ems.test/'), ctx.env, { waitUntil() {} })).text();

test('veřejný web: výjezdy, ošetření a doba dojezdu se ukážou až od 10 zápisů; ve službě jen když někdo slouží', async () => {
  const ctx = makeEnv();
  const now = new Date().toISOString();
  ctx.db.prepare('DELETE FROM duty_shifts').run();
  let page = await home(ctx);
  assert.doesNotMatch(page, /výjezdů za posledních 30 dní|ošetřených pacientů|doba dojezdu|právě ve službě/);
  assert.match(page, /specializovaných oddělení/, 'málo živých čísel → zůstanou oddělení');

  const call = ctx.db.prepare("INSERT INTO call_reports (id, number, occurred_at, answers_json, author_id, author_name, created_at, updated_at) VALUES (?, ?, ?, ?, '2', 'EMT', ?, ?)");
  const record = ctx.db.prepare("INSERT INTO medical_records (id, number, code, public_token, kind, patient_name, issued_by_id, issued_by_name, created_at, updated_at) VALUES (?, ?, ?, ?, 'report', 'P', '100', 'A', ?, ?)");
  for (let i = 0; i < 10; i += 1) {
    // výzva 23:55, na místě 00:0X — přes půlnoc
    call.run(`c${i}`, `SAMS-VJ-2026-${i}`, '2026-10-20T23:55', JSON.stringify({ times: { arrived: `00:0${i}` } }), now, now);
    record.run(`r${i}`, `SAMS-LZ-2026-${i}`, `AAAA-000${i}`, `t${i}`, now, now);
  }
  ctx.db.prepare("INSERT INTO duty_shifts (id, discord_id, member_name, started_at, last_confirmed_at, created_at) VALUES ('s1', '2', 'EMT', ?, ?, ?)").run(now, now, now);
  page = await home(ctx);
  assert.match(page, /<b>10<\/b><span>výjezdů za posledních 30 dní/);
  assert.match(page, /<b>10<\/b><span>ošetřených pacientů za 30 dní/);
  assert.match(page, /<b>10 min<\/b><span>obvyklá doba dojezdu/);
  assert.match(page, /1 je právě ve službě/);
  assert.doesNotMatch(page, /Pacient|EMT-1/, 'žádná jména');
});

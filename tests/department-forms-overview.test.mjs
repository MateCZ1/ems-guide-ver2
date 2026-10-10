// Department forms, Postup phase → permission, and the admin overview of departments.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READER, ADMIN, makeEnv, login, call, notificationsOf } from './support/real-worker.mjs';

const CHIEF = '750000000000000001';
const MEMBER = '750000000000000002';
const OTHER = '750000000000000003';

function seed(ctx) {
  const now = new Date().toISOString();
  ctx.db.prepare("INSERT INTO roster_departments (id, name, sort_order, created_at) VALUES ('surg', 'Chirurgie', 1, ?), ('psy', 'Psychiatrie', 2, ?)").run(now, now);
  const member = ctx.db.prepare('INSERT OR REPLACE INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)');
  member.run(CHIEF, 'MD', 1, 'Chief Surgeon', now, now);
  member.run(MEMBER, 'MD', 2, 'Young Doctor', now, now);
  member.run(OTHER, 'MD', 3, 'Psy Person', now, now);
  const link = ctx.db.prepare('INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at) VALUES (?, ?, ?, ?)');
  link.run(CHIEF, 'surg', 1, now);
  link.run(MEMBER, 'surg', 0, now);
  link.run(OTHER, 'psy', 0, now);
}

test('formuláře oddělení: chief sestaví, člen vyplní, chief vrátí k opravě a zkontroluje', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  const member = await login(ctx, MEMBER, READER);
  const other = await login(ctx, OTHER, READER);
  const fields = [
    { type: 'heading', label: 'Pacient' },
    { key: 'patient', type: 'text', label: 'Jméno pacienta', required: true },
    { key: 'kind', type: 'select', label: 'Typ výkonu', options: ['Plánovaný', 'Akutní'], required: true },
    { key: 'date', type: 'date', label: 'Datum' },
    { key: 'asa', type: 'number', label: 'ASA' },
    { key: 'done', type: 'checkbox', label: 'Bez komplikací' },
    { key: 'notes', type: 'textarea', label: 'Průběh' },
  ];
  assert.equal((await call(ctx, member, 'POST', '/api/department/forms', { departmentId: 'surg', title: 'X', fields })).status, 403);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/forms', { departmentId: 'surg', title: 'Jen nadpis', fields: [{ type: 'heading', label: 'A' }] })).status, 400);
  const form = (await call(ctx, chief, 'POST', '/api/department/forms', { departmentId: 'surg', title: 'Operační protokol', fields })).body;

  const list = (await call(ctx, member, 'GET', '/api/department/forms?departmentId=surg')).body;
  assert.equal(list.forms[0].fields.length, 7);
  assert.equal((await call(ctx, other, 'GET', '/api/department/forms?departmentId=surg')).status, 403);

  assert.equal((await call(ctx, member, 'POST', '/api/department/form-entries', { departmentId: 'surg', formId: form.id, answers: { kind: 'Akutní' } })).status, 400, 'povinné pole');
  assert.equal((await call(ctx, member, 'POST', '/api/department/form-entries', { departmentId: 'surg', formId: form.id, answers: { patient: 'John Doe', kind: 'Jiný' } })).status, 400, 'jen nabídnuté možnosti');
  const entry = (await call(ctx, member, 'POST', '/api/department/form-entries', { departmentId: 'surg', formId: form.id, answers: { patient: 'John Doe', kind: 'Akutní', date: '2026-10-10', asa: '2', done: true, notes: 'Bez obtíží.' } })).body;
  assert.match(notificationsOf(ctx, CHIEF).at(-1).message, /vyplnil\/a formulář „Operační protokol“/);

  // změna formuláře staré záznamy nerozbije
  await call(ctx, chief, 'POST', '/api/department/forms', { departmentId: 'surg', id: form.id, title: 'Operační protokol v2', fields: [{ key: 'x', type: 'text', label: 'Nové pole' }] });
  let entries = (await call(ctx, chief, 'GET', `/api/department/form-entries?departmentId=surg&formId=${form.id}`)).body.entries;
  assert.equal(entries[0].fields.length, 7);
  assert.equal(entries[0].answers.patient, 'John Doe');
  assert.equal(entries[0].answers.done, true);

  assert.equal((await call(ctx, member, 'POST', '/api/department/form-entries/review', { departmentId: 'surg', id: entry.id, status: 'checked' })).status, 403);
  assert.equal((await call(ctx, chief, 'POST', '/api/department/form-entries/review', { departmentId: 'surg', id: entry.id, status: 'returned' })).status, 400, 'vrácení potřebuje důvod');
  await call(ctx, chief, 'POST', '/api/department/form-entries/review', { departmentId: 'surg', id: entry.id, status: 'returned', note: 'Doplň ASA správně.' });
  assert.match(notificationsOf(ctx, MEMBER).at(-1).message, /vrácený k opravě: Doplň ASA správně/);
  assert.equal((await call(ctx, member, 'POST', '/api/department/form-entries', { departmentId: 'surg', id: entry.id, answers: { patient: 'John Doe', kind: 'Akutní', asa: '3' } })).status, 200);
  entries = (await call(ctx, member, 'GET', '/api/department/form-entries?departmentId=surg')).body.entries;
  assert.equal(entries[0].status, 'new');
  assert.equal(entries[0].answers.asa, '3');
  await call(ctx, chief, 'POST', '/api/department/form-entries/review', { departmentId: 'surg', id: entry.id, status: 'checked' });
  assert.equal((await call(ctx, member, 'POST', '/api/department/form-entries', { departmentId: 'surg', id: entry.id, answers: { patient: 'X', kind: 'Akutní' } })).status, 400, 'zkontrolovaný záznam už nezmění');
  assert.equal((await call(ctx, member, 'DELETE', '/api/department/form-entries', { departmentId: 'surg', id: entry.id })).status, 403);
  assert.equal((await call(ctx, chief, 'DELETE', '/api/department/forms', { departmentId: 'surg', id: form.id })).status, 200);
  assert.equal((await call(ctx, chief, 'GET', '/api/department/form-entries?departmentId=surg')).body.entries.length, 1, 'záznamy zůstanou');
});

test('splnění fáze postupu udělí oprávnění navázané na tu fázi', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const chief = await login(ctx, CHIEF, READER);
  const tasks = (await call(ctx, chief, 'POST', '/api/department/checklist/tasks', { departmentId: 'surg', tasks: [
    { stage: '1. Nováček', title: 'A' }, { stage: '1. Nováček', title: 'B' }, { stage: '2. Samostatný', title: 'C' },
  ] })).body.tasks;
  await call(ctx, chief, 'POST', '/api/department/permissions', { departmentId: 'surg', name: 'Asistence u operací', stage: '1. Nováček', validDays: 90 });
  const tick = (taskId) => call(ctx, chief, 'POST', '/api/department/checklist/progress', { departmentId: 'surg', discordId: MEMBER, taskId });
  assert.deepEqual((await tick(tasks[0].id)).body.granted, []);
  assert.deepEqual((await tick(tasks[1].id)).body.granted, ['Asistence u operací']);
  const grants = (await call(ctx, chief, 'GET', '/api/department/permissions?departmentId=surg')).body.grants;
  assert.equal(grants.length, 1);
  assert.match(grants[0].grantedBy, /automaticky \(fáze 1\. Nováček\)/);
  assert.ok(grants[0].expiresAt, 'platnost oprávnění se použije');
  assert.deepEqual((await tick(tasks[1].id)).body.granted, [], 'podruhé se neuděluje');
});

test('přehled oddělení v administraci', async () => {
  const ctx = makeEnv();
  seed(ctx);
  const member = await login(ctx, MEMBER, READER);
  const admin = await login(ctx, '100', ADMIN);
  await call(ctx, member, 'POST', '/api/leadership', { departmentId: 'surg', subject: 'Dotaz', body: 'Text' });
  assert.equal((await call(ctx, member, 'GET', '/api/admin/departments/overview')).status, 403);
  const overview = (await call(ctx, admin, 'GET', '/api/admin/departments/overview')).body.departments;
  const surg = overview.find((d) => d.id === 'surg');
  assert.equal(surg.members, 2);
  assert.deepEqual(surg.chiefs, ['MD-1 Chief Surgeon']);
  assert.equal(surg.openMessages, 1);
  assert.equal(overview.find((d) => d.id === 'psy').chiefs.length, 0);
});

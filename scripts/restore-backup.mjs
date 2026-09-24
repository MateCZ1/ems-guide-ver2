#!/usr/bin/env node
// Turns a downloaded backup (Administrace → Zálohy → Stáhnout, ems-zaloha-<date>.json)
// into an SQL file that replaces the data of the listed tables:
//
//   node scripts/restore-backup.mjs ems-zaloha-2026-09-24.json > restore.sql
//   node scripts/restore-backup.mjs ems-zaloha-2026-09-24.json --tables vehicles,vehicle_assignments > restore.sql
//   npx wrangler d1 execute ems-guide-db --remote --file restore.sql
//
// Only data is restored (DELETE + INSERT per table); the schema must already
// exist. Check the output before running it against production.
import fs from 'node:fs';

const [file, ...rest] = process.argv.slice(2);
if (!file) {
  console.error('Použití: node scripts/restore-backup.mjs <záloha.json> [--tables a,b,c]');
  process.exit(1);
}
const tablesFlag = rest.indexOf('--tables');
const only = tablesFlag >= 0 ? new Set(String(rest[tablesFlag + 1] || '').split(',').map((name) => name.trim()).filter(Boolean)) : null;

const backup = JSON.parse(fs.readFileSync(file, 'utf8'));
const quoteId = (name) => `"${String(name).replace(/"/g, '""')}"`;
const literal = (value) => {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL';
  if (typeof value === 'boolean') return value ? '1' : '0';
  return `'${String(value).replace(/'/g, "''")}'`;
};

const out = [`-- Obnova ze zálohy ${backup.date}`];
for (const [table, rows] of Object.entries(backup.tables)) {
  if (only && !only.has(table)) continue;
  out.push(`DELETE FROM ${quoteId(table)};`);
  for (const row of rows) {
    const columns = Object.keys(row);
    out.push(`INSERT INTO ${quoteId(table)} (${columns.map(quoteId).join(', ')}) VALUES (${columns.map((column) => literal(row[column])).join(', ')});`);
  }
}
process.stdout.write(`${out.join('\n')}\n`);

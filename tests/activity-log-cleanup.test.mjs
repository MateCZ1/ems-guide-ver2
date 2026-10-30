// Log aktivity a přečtená upozornění si drží jen poslední měsíc — úklid běží jednou denně v 5:00 (Praha).
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeEnv, cron } from './support/real-worker.mjs';

test('log aktivity: v 5:00 se smažou záznamy starší než 30 dní, novější zůstanou; v jinou hodinu se nemaže', async () => {
  const ctx = makeEnv();
  const now = Date.parse('2026-11-20T04:00:00Z'); // 5:00 Prague (winter time)
  const add = (id, daysAgo) => ctx.db.prepare('INSERT INTO activity_log (id, actor_id, actor_name, action, target_label, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, '100', 'Emily', 'test', id, new Date(now - daysAgo * 86400e3).toISOString());
  add('old', 31); add('edge', 29); add('fresh', 1);
  await cron(ctx, now - 3600e3); // 4:00 — nothing yet
  assert.equal(ctx.db.prepare("SELECT COUNT(*) AS n FROM activity_log WHERE action = 'test'").get().n, 3);
  await cron(ctx, now);
  assert.deepEqual(ctx.db.prepare("SELECT id FROM activity_log WHERE action = 'test' ORDER BY id").all().map((r) => r.id), ['edge', 'fresh']);
});

test('upozornění: v 5:00 se smažou přečtená starší než 30 dní; nepřečtená a novější zůstanou', async () => {
  const ctx = makeEnv();
  const now = Date.parse('2026-11-20T04:00:00Z');
  const add = (id, daysAgo, read) => ctx.db.prepare('INSERT INTO notifications (id, discord_id, kind, message, link, read, created_at) VALUES (?, ?, ?, ?, NULL, ?, ?)')
    .run(id, '2', 'test', id, read, new Date(now - daysAgo * 86400e3).toISOString());
  add('old-read', 40, 1); add('old-unread', 40, 0); add('new-read', 5, 1);
  await cron(ctx, now);
  assert.deepEqual(ctx.db.prepare("SELECT id FROM notifications WHERE kind = 'test' ORDER BY id").all().map((r) => r.id), ['new-read', 'old-unread']);
});

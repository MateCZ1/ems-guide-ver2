// Výplaty zaměstnancům (Správa → Peníze → Výplaty): prémie a proplacené náklady
// jednoho člověka na jednom místě, vyplacené jedním kliknutím.
//   • co je k vyplacení:
//       – prémie, které nejsou vykázané vládě (nemocnice je platí sama), hned,
//       – prémie z období vykázaného vládě až po proplacení vládou,
//       – náklady zaměstnanců až po proplacení vládou (status reimbursed),
//     co ještě čeká na vládu, je vidět zvlášť (jen pro přehled),
//   • „Vyplaceno“ zapíše na obě místa: prémie → Vyplaceno v Prémiích (jeden řádek
//     „Prémie“ ve Financích za každou, stejně jako zaškrtnutí v Prémiích), náklady →
//     status paid (jeden řádek „Proplacení nákladů“ ve Financích),
//   • zaměstnanec dostane zprávu na Discord (a do zvonečku),
//   • výplatu vrátí jen super admin (smaže řádky ve Financích, položky jsou zase k vyplacení).

import { SYSTEM_KINDS } from './staff-expenses.js';

export function createPayouts(h) {
  const nowIso = () => new Date().toISOString();
  const money = (value) => `${Math.round(Number(value) || 0).toLocaleString('cs-CZ').replace(/ /g, ' ')} $`;
  const parse = (text) => { try { const value = JSON.parse(text || '[]'); return Array.isArray(value) ? value : []; } catch { return []; } };
  const count = (n, one, few, many) => `${n} ${n === 1 ? one : n > 1 && n < 5 ? few : many}`;

  async function memberNames(env) {
    const { results } = await env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members').all();
    return new Map((results || []).map((row) => [String(row.discord_id), row.tag ? `${row.tag}-${row.number} ${row.full_name}` : row.full_name]));
  }

  // everything unpaid, with its state: ready (k vyplacení) or waiting (čeká na vládu)
  async function openItems(env) {
    const [{ results: bonusRows }, { results: costRows }, kinds] = await Promise.all([
      env.DB.prepare(`SELECT b.*, g.status AS gov_status, s.number AS settlement_number
        FROM bonuses b
        LEFT JOIN duty_bonus_runs r ON r.period_end = b.awarded_on AND r.created_at = b.created_at
        LEFT JOIN staff_expenses g ON g.id = r.gov_expense_id
        LEFT JOIN gov_settlements s ON s.id = g.settlement_id
        WHERE b.paid_on IS NULL ORDER BY b.awarded_on, b.created_at`).all(),
      env.DB.prepare(`SELECT e.*, s.number AS settlement_number FROM staff_expenses e LEFT JOIN gov_settlements s ON s.id = e.settlement_id
        WHERE e.discord_id IS NOT NULL AND e.billable = 1 AND e.status IN ('approved', 'claimed', 'reimbursed') ORDER BY e.spent_on, e.created_at`).all(),
      h.staffExpenses().loadKinds(env),
    ]);
    const labels = new Map([...Object.entries(SYSTEM_KINDS), ...kinds.map((kind) => [kind.key, kind.label])]);
    const bonuses = (bonusRows || []).map((row) => {
      const claimed = Boolean(row.gov_status);
      const ready = !claimed || ['reimbursed', 'paid'].includes(row.gov_status);
      return {
        id: row.id, type: 'bonus', discordId: String(row.discord_id), memberName: row.member_name, amount: row.amount, date: row.awarded_on,
        label: 'Prémie', detail: String(row.reason || '').replace(/^Období [^:]*:\s*/, ''), period: (String(row.reason || '').match(/^Období ([^:]*):/) || [])[1] || '',
        ready, state: ready ? (claimed ? 'Proplaceno vládou' : 'Platí nemocnice') : row.gov_status === 'claimed' ? `Ve vyúčtování ${row.settlement_number || ''}`.trim() : 'Čeká na vyúčtování pro vládu',
      };
    });
    const costs = (costRows || []).map((row) => ({
      id: row.id, type: 'cost', discordId: String(row.discord_id), memberName: row.member_name, amount: row.amount, date: row.spent_on,
      label: labels.get(row.kind) || row.kind, detail: [row.vehicle_label, row.workshop, row.note].filter(Boolean).join(' · '),
      ready: row.status === 'reimbursed',
      state: row.status === 'reimbursed' ? 'Proplaceno vládou' : row.status === 'claimed' ? `Ve vyúčtování ${row.settlement_number || ''}`.trim() : 'Čeká na vyúčtování pro vládu',
    }));
    return [...bonuses, ...costs];
  }

  function groupPeople(items, names) {
    const people = new Map();
    for (const item of items) {
      if (!people.has(item.discordId)) people.set(item.discordId, { discordId: item.discordId, name: names.get(item.discordId) || item.memberName || item.discordId, ready: [], waiting: [] });
      people.get(item.discordId)[item.ready ? 'ready' : 'waiting'].push(item);
    }
    const sum = (list) => list.reduce((total, item) => total + item.amount, 0);
    return [...people.values()].map((person) => ({
      ...person,
      readyTotal: sum(person.ready), waitingTotal: sum(person.waiting),
      readyBonus: sum(person.ready.filter((item) => item.type === 'bonus')), readyCosts: sum(person.ready.filter((item) => item.type === 'cost')),
    })).sort((a, b) => (b.readyTotal > 0) - (a.readyTotal > 0) || a.name.localeCompare(b.name, 'cs'));
  }

  const payoutView = (row) => ({
    id: row.id, discordId: row.discord_id, name: row.member_name || row.discord_id, bonusTotal: row.bonus_total, costTotal: row.cost_total,
    total: row.bonus_total + row.cost_total, bonusCount: parse(row.bonus_ids).length, costCount: parse(row.cost_ids).length,
    paidOn: row.paid_on, paidBy: row.paid_by_name || '', createdAt: row.created_at, dmOk: row.dm_ok === null ? null : Boolean(row.dm_ok),
    revertedAt: row.reverted_at || null, revertedBy: row.reverted_by_name || '',
  });

  async function pay(env, session, input) {
    const discordId = String(input.discordId || '');
    const names = await memberNames(env);
    const mine = (await openItems(env)).filter((item) => item.discordId === discordId && item.ready);
    const wanted = (list, type) => (Array.isArray(list) ? new Set(list.map(String)) : null);
    const pickBonus = wanted(input.bonusIds);
    const pickCost = wanted(input.costIds);
    const bonuses = mine.filter((item) => item.type === 'bonus' && (!pickBonus || pickBonus.has(item.id)));
    const costs = mine.filter((item) => item.type === 'cost' && (!pickCost || pickCost.has(item.id)));
    if (pickBonus && bonuses.length !== pickBonus.size) return { error: 'Některá vybraná prémie se teď vyplatit nedá (už je vyplacená, nebo čeká na vládu). Obnov stránku.' };
    if (pickCost && costs.length !== pickCost.size) return { error: 'Některý vybraný náklad se teď vyplatit nedá (už je vyplacený, nebo čeká na vládu). Obnov stránku.' };
    if (!bonuses.length && !costs.length) return { error: 'Tomuhle zaměstnanci teď nic vyplatit nejde.' };
    const name = names.get(discordId) || mine[0]?.memberName || discordId;
    const at = nowIso();
    const paidOn = h.pragueDate();
    const by = session.displayName || null;
    const statements = [];
    const expenseIds = [];
    // bonuses: one Finance row each — the same as ticking "Vyplaceno" in Prémie (editing / un-ticking there keeps working)
    for (const bonus of bonuses) {
      const expenseId = crypto.randomUUID();
      expenseIds.push(expenseId);
      statements.push(
        env.DB.prepare(`INSERT INTO expenses (id, spent_on, amount, category, recipient_kind, recipient_id, recipient_name, note, created_by_id, created_by_name, created_at, updated_by_name, updated_at)
          VALUES (?1, ?2, ?3, 'bonus', 'member', ?4, ?5, ?6, ?7, ?8, ?9, ?8, ?9)`)
          .bind(expenseId, paidOn, bonus.amount, discordId, bonus.memberName || name, (bonus.detail ? `Prémie: ${bonus.period ? `Období ${bonus.period}: ` : ''}${bonus.detail}` : 'Prémie').slice(0, 300), session.sub, by, at),
        env.DB.prepare('UPDATE bonuses SET paid_on = ?2, paid_by_name = ?3, expense_id = ?4, updated_at = ?5 WHERE id = ?1 AND paid_on IS NULL').bind(bonus.id, paidOn, by, expenseId, at),
      );
    }
    // costs: one Finance row for all of them — the same as "Vyplaceno" in Náklady zaměstnanců → K vyplacení
    if (costs.length) {
      const expenseId = crypto.randomUUID();
      expenseIds.push(expenseId);
      const kinds = [...new Set(costs.map((item) => item.label))].join(', ');
      statements.push(
        env.DB.prepare(`INSERT INTO expenses (id, spent_on, amount, category, recipient_kind, recipient_id, recipient_name, note, created_by_id, created_by_name, created_at, updated_by_name, updated_at, direction)
          VALUES (?1, ?2, ?3, 'reimbursement', 'member', ?4, ?5, ?6, ?7, ?8, ?9, ?8, ?9, 'out')`)
          .bind(expenseId, paidOn, costs.reduce((t, item) => t + item.amount, 0), discordId, name, `Proplacení nákladů (${count(costs.length, 'položka', 'položky', 'položek')}): ${kinds}`.slice(0, 300), session.sub, by, at),
        ...costs.map((item) => env.DB.prepare("UPDATE staff_expenses SET status = 'paid', paid_at = ?2, paid_by_name = ?3, expense_id = ?4, updated_at = ?2 WHERE id = ?1 AND status = 'reimbursed'").bind(item.id, at, by, expenseId)),
      );
    }
    const bonusTotal = bonuses.reduce((t, item) => t + item.amount, 0);
    const costTotal = costs.reduce((t, item) => t + item.amount, 0);
    const id = crypto.randomUUID();
    statements.push(env.DB.prepare(`INSERT INTO payouts (id, discord_id, member_name, bonus_total, cost_total, bonus_ids, cost_ids, expense_ids, paid_on, paid_by_id, paid_by_name, created_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`)
      .bind(id, discordId, name, bonusTotal, costTotal, JSON.stringify(bonuses.map((item) => item.id)), JSON.stringify(costs.map((item) => item.id)), JSON.stringify(expenseIds), paidOn, String(session.sub), by, at));
    await env.DB.batch(statements);
    const total = bonusTotal + costTotal;
    const parts = [bonusTotal ? `prémie ${money(bonusTotal)}` : '', costTotal ? `proplacení nákladů ${money(costTotal)}` : ''].filter(Boolean).join(', ');
    await h.logActivity(env, session, 'payout.paid', `${name}: ${money(total)} (${parts})`, { id, discordId });
    await h.notify(env, discordId, 'payout', `💵 Bylo ti vyplaceno ${money(total)} (${parts}).`, 'me');
    let dmOk = false;
    try {
      const result = await h.sendDiscordDm(env, discordId, `💵 **San Andreas Medical Services ti vyplatila ${money(total)}**\n${[
        bonusTotal ? `• Prémie: ${money(bonusTotal)}${bonuses.length > 1 ? ` (${count(bonuses.length, 'prémie', 'prémie', 'prémií')})` : ''}` : '',
        costTotal ? `• Proplacení nákladů: ${money(costTotal)} (${count(costs.length, 'položka', 'položky', 'položek')})` : '',
      ].filter(Boolean).join('\n')}\nVyplatil/a ${by || 'vedení'} dne ${paidOn.split('-').reverse().map(Number).join('. ')}.`);
      dmOk = result?.ok !== false;
    } catch { dmOk = false; }
    await env.DB.prepare('UPDATE payouts SET dm_ok = ?2 WHERE id = ?1').bind(id, dmOk ? 1 : 0).run();
    return { id, total, bonusTotal, costTotal, dmOk };
  }

  // super admin: undo a payout — its Finance rows go, its items are "to pay" again
  async function revert(env, session, payoutId) {
    const row = await env.DB.prepare('SELECT * FROM payouts WHERE id = ?1').bind(String(payoutId || '')).first();
    if (!row) return { error: 'Výplata nenalezena.', status: 404 };
    if (row.reverted_at) return { error: 'Výplata už je vrácená.' };
    const at = nowIso();
    const statements = [];
    for (const expenseId of parse(row.expense_ids)) {
      statements.push(
        env.DB.prepare('DELETE FROM expenses WHERE id = ?1').bind(expenseId),
        env.DB.prepare("UPDATE staff_expenses SET status = 'reimbursed', paid_at = NULL, paid_by_name = NULL, expense_id = NULL, updated_at = ?2 WHERE expense_id = ?1 AND status = 'paid'").bind(expenseId, at),
        env.DB.prepare('UPDATE bonuses SET paid_on = NULL, paid_by_name = NULL, expense_id = NULL, updated_at = ?2 WHERE expense_id = ?1').bind(expenseId, at),
      );
    }
    statements.push(env.DB.prepare('UPDATE payouts SET reverted_at = ?2, reverted_by_name = ?3 WHERE id = ?1').bind(row.id, at, session.displayName || null));
    await env.DB.batch(statements);
    await h.logActivity(env, session, 'payout.reverted', `${row.member_name}: ${money(row.bonus_total + row.cost_total)}`, { id: row.id });
    return { ok: true };
  }

  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/admin/payouts')) return null;
    if (!h.isAdmin(session)) return h.json({ ok: false, error: 'Jen pro správce.' }, 403);
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const method = request.method;
    const input = method === 'POST' ? await request.json().catch(() => ({})) : {};
    if (path === '/api/admin/payouts' && method === 'GET') {
      const [items, names, { results: history }] = await Promise.all([
        openItems(env), memberNames(env),
        env.DB.prepare('SELECT * FROM payouts ORDER BY created_at DESC LIMIT 200').all(),
      ]);
      const people = groupPeople(items, names);
      return h.json({
        ok: true, canRevert: h.isSuperAdmin(session), people,
        totals: { ready: people.reduce((t, p) => t + p.readyTotal, 0), waiting: people.reduce((t, p) => t + p.waitingTotal, 0), readyPeople: people.filter((p) => p.readyTotal > 0).length },
        history: (history || []).map(payoutView),
      });
    }
    if (path === '/api/admin/payouts' && method === 'POST') {
      const result = await pay(env, session, input);
      if (result.error) return h.json({ ok: false, error: result.error }, 400);
      return h.json({ ok: true, ...result });
    }
    if (path === '/api/admin/payouts/revert' && method === 'POST') {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Výplatu vrací jen super admin.' }, 403);
      const result = await revert(env, session, input.id);
      if (result.error) return h.json({ ok: false, error: result.error }, result.status || 400);
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  return { route };
}

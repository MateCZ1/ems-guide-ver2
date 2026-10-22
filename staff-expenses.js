// Náklady zaměstnanců — opravy aut mimo smluvní dílnu a tankování zapisuje
// každý zaměstnanec (platí ze svého a peníze dostane zpátky, až náklady
// proplatí vláda); letecké průkazy a jiné náklady zapisuje vedení — za
// konkrétního člověka, nebo jako náklad nemocnice placený z kasy.
//   pending → approved / rejected → claimed (vyúčtování pro vládu, vlna 6)
//   → reimbursed (vláda proplatila) → paid (vyplaceno, zapsáno do Financí)

export const STAFF_EXPENSE_KINDS = { repair: 'Oprava vozidla', fuel: 'Tankování', license: 'Letecký průkaz', other: 'Jiný náklad' };
export const STAFF_EXPENSE_STATUS = {
  pending: 'Čeká na schválení', approved: 'Schváleno', rejected: 'Zamítnuto', claimed: 'Vykázáno vládě',
  reimbursed: 'Proplaceno vládou', paid: 'Vyplaceno',
};
const MEMBER_KINDS = new Set(['repair', 'fuel']);
const VEHICLE_KINDS = new Set(['repair', 'fuel']);

export function createStaffExpenses(h) {
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const money = (amount) => `${Number(amount || 0).toLocaleString('cs-CZ')} $`;

  const view = (row) => ({
    id: row.id, discordId: row.discord_id || '', memberName: row.member_name || '', hospital: !row.discord_id,
    kind: row.kind, kindLabel: STAFF_EXPENSE_KINDS[row.kind] || row.kind, vehicleId: row.vehicle_id || '', vehicle: row.vehicle_label || '',
    amount: row.amount, spentOn: row.spent_on, note: row.note || '', status: row.status, statusLabel: STAFF_EXPENSE_STATUS[row.status] || row.status,
    createdBy: row.created_by_name || '', createdAt: row.created_at, reviewedBy: row.reviewed_by_name || '', reviewedAt: row.reviewed_at || null,
    rejectNote: row.reject_note || '', reimbursedAt: row.reimbursed_at || null, paidAt: row.paid_at || null, paidBy: row.paid_by_name || '',
    settlementId: row.settlement_id || null,
  });

  async function vehicles(env) {
    const { results } = await env.DB.prepare("SELECT id, callsign, model FROM vehicles WHERE status != 'retired' ORDER BY callsign COLLATE NOCASE ASC").all();
    return (results || []).map((row) => ({ id: row.id, label: row.model ? `${row.callsign} (${row.model})` : row.callsign }));
  }
  async function memberLabel(env, discordId) {
    const row = await env.DB.prepare('SELECT tag, number, full_name FROM roster_members WHERE discord_id = ?1').bind(String(discordId)).first();
    return row ? `${row.tag}-${row.number} ${row.full_name}` : '';
  }

  // validates the shared fields of a new / edited cost
  async function readCost(env, input, { leadership }) {
    const kind = STAFF_EXPENSE_KINDS[input.kind] ? input.kind : '';
    if (!kind || (!leadership && !MEMBER_KINDS.has(kind))) return { error: 'Vyber, o jaký náklad jde.' };
    const amount = Math.round(Number(input.amount));
    if (!Number.isFinite(amount) || amount < 1 || amount > 10000000) return { error: 'Zadej částku v celých dolarech.' };
    const spentOn = String(input.spentOn || '');
    if (!h.isYmd(spentOn) || spentOn > h.pragueDate()) return { error: 'Zadej datum (ne v budoucnu).' };
    let vehicleId = null; let vehicleLabel = null;
    if (VEHICLE_KINDS.has(kind)) {
      const vehicle = (await vehicles(env)).find((item) => item.id === String(input.vehicleId || ''));
      if (!vehicle) return { error: 'Vyber vozidlo.' };
      vehicleId = vehicle.id; vehicleLabel = vehicle.label;
    }
    const note = String(input.note || '').trim().slice(0, 500) || null;
    if ((kind === 'repair' || kind === 'other') && !note) return { error: kind === 'repair' ? 'Napiš, co se opravovalo.' : 'Napiš, o jaký náklad jde.' };
    return { kind, amount, spentOn, vehicleId, vehicleLabel, note };
  }

  // a Finance row (direction out) — the payout to an employee, or a cost paid from the till
  async function financeExpense(env, session, { spentOn, amount, category, recipientId, recipientName, note }) {
    const id = crypto.randomUUID();
    const at = nowIso();
    await env.DB.prepare(`INSERT INTO expenses (id, spent_on, amount, category, recipient_kind, recipient_id, recipient_name, note, created_by_id, created_by_name, created_at, updated_by_name, updated_at, direction)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?10, ?11, 'out')`)
      .bind(id, spentOn, amount, category, recipientId ? 'member' : 'none', recipientId || null, recipientName || null, note || null, session.sub, session.displayName || null, at).run();
    return id;
  }

  async function route(request, env, session, url) {
    const p = url.pathname; const m = request.method;
    if (!p.startsWith('/api/staff-expenses') && !p.startsWith('/api/admin/staff-expenses')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const input = m === 'GET' ? {} : await request.json().catch(() => ({}));
    const me = String(session.sub);

    // ----- my costs -----
    if (p === '/api/staff-expenses' && m === 'GET') {
      const { results } = await env.DB.prepare('SELECT * FROM staff_expenses WHERE discord_id = ?1 ORDER BY spent_on DESC, created_at DESC LIMIT 300').bind(me).all();
      const items = (results || []).map(view);
      const sum = (statuses) => items.filter((item) => statuses.includes(item.status)).reduce((total, item) => total + item.amount, 0);
      return h.json({ ok: true, items, vehicles: await vehicles(env), kinds: { repair: STAFF_EXPENSE_KINDS.repair, fuel: STAFF_EXPENSE_KINDS.fuel }, statuses: STAFF_EXPENSE_STATUS,
        totals: { waiting: sum(['pending']), onTheWay: sum(['approved', 'claimed']), toPay: sum(['reimbursed']), paid: sum(['paid']) } });
    }
    if (p === '/api/staff-expenses' && m === 'POST') {
      if (!(await env.DB.prepare('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(me).first())) return h.json({ ok: false, error: 'Náklady zapisují zaměstnanci ze seznamu zaměstnanců.' }, 403);
      const cost = await readCost(env, input, { leadership: false });
      if (cost.error) return h.json({ ok: false, error: cost.error }, 400);
      const at = nowIso();
      if (input.id) {
        const row = await env.DB.prepare('SELECT * FROM staff_expenses WHERE id = ?1 AND discord_id = ?2').bind(String(input.id), me).first();
        if (!row) return h.json({ ok: false, error: 'Náklad nenalezen.' }, 404);
        if (!['pending', 'rejected'].includes(row.status)) return h.json({ ok: false, error: 'Schválený náklad už upravit nejde.' }, 400);
        await env.DB.prepare("UPDATE staff_expenses SET kind = ?2, vehicle_id = ?3, vehicle_label = ?4, amount = ?5, spent_on = ?6, note = ?7, status = 'pending', reject_note = NULL, updated_at = ?8 WHERE id = ?1")
          .bind(row.id, cost.kind, cost.vehicleId, cost.vehicleLabel, cost.amount, cost.spentOn, cost.note, at).run();
        return h.json({ ok: true, id: row.id });
      }
      const id = crypto.randomUUID();
      const name = await memberLabel(env, me) || session.displayName || '';
      await env.DB.prepare(`INSERT INTO staff_expenses (id, discord_id, member_name, kind, vehicle_id, vehicle_label, amount, spent_on, note, status, created_by_id, created_by_name, created_at, updated_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'pending', ?2, ?10, ?11, ?11)`)
        .bind(id, me, name, cost.kind, cost.vehicleId, cost.vehicleLabel, cost.amount, cost.spentOn, cost.note, session.displayName || null, at).run();
      await h.logActivity(env, session, 'staff_expense.create', `${STAFF_EXPENSE_KINDS[cost.kind]} ${money(cost.amount)}${cost.vehicleLabel ? ` · ${cost.vehicleLabel}` : ''}`, { id });
      for (const discordId of await h.adminDiscordIds(env)) await h.notify(env, discordId, 'staff_expense', `🧾 ${name || 'Zaměstnanec'} zapsal/a náklad ${money(cost.amount)} (${STAFF_EXPENSE_KINDS[cost.kind]}${cost.vehicleLabel ? `, ${cost.vehicleLabel}` : ''}) — čeká na schválení.`, 'admin/staffexpenses');
      return h.json({ ok: true, id });
    }
    if (p === '/api/staff-expenses' && m === 'DELETE') {
      const row = await env.DB.prepare('SELECT * FROM staff_expenses WHERE id = ?1 AND discord_id = ?2').bind(String(input.id || ''), me).first();
      if (!row) return h.json({ ok: false, error: 'Náklad nenalezen.' }, 404);
      if (!['pending', 'rejected'].includes(row.status)) return h.json({ ok: false, error: 'Schválený náklad smaže jen vedení.' }, 400);
      await env.DB.prepare('DELETE FROM staff_expenses WHERE id = ?1').bind(row.id).run();
      return h.json({ ok: true });
    }

    // ----- leadership -----
    if (!h.isAdmin(session)) return h.json({ ok: false, error: 'Náklady schvaluje vedení.' }, 403);
    if (p === '/api/admin/staff-expenses' && m === 'GET') {
      const [{ results }, { results: roster }, vehicleList] = await Promise.all([
        env.DB.prepare("SELECT * FROM staff_expenses ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'reimbursed' THEN 1 ELSE 2 END, spent_on DESC, created_at DESC LIMIT 1000").all(),
        env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY tag, number').all(),
        vehicles(env),
      ]);
      return h.json({ ok: true, items: (results || []).map(view), kinds: STAFF_EXPENSE_KINDS, statuses: STAFF_EXPENSE_STATUS, vehicles: vehicleList,
        roster: (roster || []).map((row) => ({ id: String(row.discord_id), name: `${row.tag}-${row.number} ${row.full_name}` })) });
    }
    // leadership records a cost: for a person (they paid) or for the hospital (paid from the till)
    if (p === '/api/admin/staff-expenses' && m === 'POST') {
      const cost = await readCost(env, input, { leadership: true });
      if (cost.error) return h.json({ ok: false, error: cost.error }, 400);
      const payer = String(input.discordId || '').trim();
      const name = payer ? await memberLabel(env, payer) : '';
      if (payer && !name) return h.json({ ok: false, error: 'Vyber zaměstnance, který náklad zaplatil.' }, 400);
      const at = nowIso();
      const id = crypto.randomUUID();
      const expenseId = payer ? null : await financeExpense(env, session, { spentOn: cost.spentOn, amount: cost.amount, category: cost.kind === 'license' ? 'license' : 'other',
        note: `${STAFF_EXPENSE_KINDS[cost.kind]}${cost.vehicleLabel ? ` · ${cost.vehicleLabel}` : ''}${cost.note ? `: ${cost.note}` : ''} (k proplacení vládou)` });
      await env.DB.prepare(`INSERT INTO staff_expenses (id, discord_id, member_name, kind, vehicle_id, vehicle_label, amount, spent_on, note, status, created_by_id, created_by_name, created_at, reviewed_by_name, reviewed_at, expense_id, updated_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'approved', ?10, ?11, ?12, ?11, ?12, ?13, ?12)`)
        .bind(id, payer || null, name || null, cost.kind, cost.vehicleId, cost.vehicleLabel, cost.amount, cost.spentOn, cost.note, me, session.displayName || null, at, expenseId).run();
      await h.logActivity(env, session, 'staff_expense.record', `${STAFF_EXPENSE_KINDS[cost.kind]} ${money(cost.amount)} — ${name || 'nemocnice'}`, { id });
      if (payer && payer !== me) await h.notify(env, payer, 'staff_expense', `🧾 Vedení ti zapsalo náklad ${money(cost.amount)} (${STAFF_EXPENSE_KINDS[cost.kind]}) — dostaneš ho zpátky po proplacení vládou.`, 'costs');
      return h.json({ ok: true, id });
    }
    if (p === '/api/admin/staff-expenses/review' && m === 'POST') {
      const ids = (Array.isArray(input.ids) ? input.ids : [input.id]).map(String).filter(Boolean).slice(0, 200);
      const reject = input.decision === 'reject';
      const note = String(input.note || '').trim().slice(0, 300) || null;
      if (reject && !note) return h.json({ ok: false, error: 'Napiš, proč náklad neschvaluješ — zaměstnanec to uvidí.' }, 400);
      const at = nowIso();
      let done = 0;
      for (const id of ids) {
        const row = await env.DB.prepare("SELECT * FROM staff_expenses WHERE id = ?1 AND status = 'pending'").bind(id).first();
        if (!row) continue;
        await env.DB.prepare('UPDATE staff_expenses SET status = ?2, reviewed_by_name = ?3, reviewed_at = ?4, reject_note = ?5, updated_at = ?4 WHERE id = ?1')
          .bind(row.id, reject ? 'rejected' : 'approved', session.displayName || null, at, reject ? note : null).run();
        if (row.discord_id) await h.notify(env, row.discord_id, 'staff_expense', reject ? `🧾 Vedení neschválilo tvůj náklad ${money(row.amount)} (${STAFF_EXPENSE_KINDS[row.kind]}): ${note}` : `🧾 Tvůj náklad ${money(row.amount)} (${STAFF_EXPENSE_KINDS[row.kind]}) je schválený — dostaneš ho zpátky po proplacení vládou.`, 'costs');
        done += 1;
      }
      await h.logActivity(env, session, reject ? 'staff_expense.reject' : 'staff_expense.approve', `${done} položek`, { ids });
      return h.json({ ok: true, done });
    }
    // until the government settlement (wave 6) does it: mark costs as paid by the government by hand
    if (p === '/api/admin/staff-expenses/reimbursed' && m === 'POST') {
      const ids = (Array.isArray(input.ids) ? input.ids : []).map(String).slice(0, 500);
      const at = nowIso();
      let done = 0;
      for (const id of ids) {
        const result = await env.DB.prepare("UPDATE staff_expenses SET status = 'reimbursed', reimbursed_at = ?2, updated_at = ?2 WHERE id = ?1 AND status IN ('approved', 'claimed')").bind(id, at).run();
        done += result?.meta?.changes || 0;
      }
      await h.logActivity(env, session, 'staff_expense.reimbursed', `${done} položek`, { ids });
      return h.json({ ok: true, done });
    }
    // pay an employee everything the government has reimbursed → one Finance row
    if (p === '/api/admin/staff-expenses/payout' && m === 'POST') {
      const discordId = String(input.discordId || '');
      const { results } = await env.DB.prepare("SELECT * FROM staff_expenses WHERE discord_id = ?1 AND status = 'reimbursed'").bind(discordId).all();
      if (!(results || []).length) return h.json({ ok: false, error: 'Tomuhle zaměstnanci teď nic vyplatit nejde.' }, 400);
      const total = results.reduce((sum, row) => sum + row.amount, 0);
      const name = results[0].member_name || await memberLabel(env, discordId);
      const paidOn = h.pragueDate();
      const expenseId = await financeExpense(env, session, { spentOn: paidOn, amount: total, category: 'reimbursement', recipientId: discordId, recipientName: name,
        note: `Proplacení nákladů (${results.length} ${results.length === 1 ? 'položka' : results.length < 5 ? 'položky' : 'položek'}): ${results.map((row) => STAFF_EXPENSE_KINDS[row.kind]).filter((v, i, a) => a.indexOf(v) === i).join(', ')}` });
      const at = nowIso();
      await env.DB.batch(results.map((row) => env.DB.prepare("UPDATE staff_expenses SET status = 'paid', paid_at = ?2, paid_by_name = ?3, expense_id = ?4, updated_at = ?2 WHERE id = ?1").bind(row.id, at, session.displayName || null, expenseId)));
      await h.logActivity(env, session, 'staff_expense.payout', `${name}: ${money(total)} (${results.length})`, { discordId, expenseId });
      await h.notify(env, discordId, 'staff_expense', `💵 Byly ti vyplaceny náklady ${money(total)} (${results.length} ${results.length === 1 ? 'položka' : results.length < 5 ? 'položky' : 'položek'}).`, 'costs');
      return h.json({ ok: true, total, expenseId });
    }
    if (p === '/api/admin/staff-expenses' && m === 'DELETE') {
      const row = await env.DB.prepare('SELECT * FROM staff_expenses WHERE id = ?1').bind(String(input.id || '')).first();
      if (!row) return h.json({ ok: false, error: 'Náklad nenalezen.' }, 404);
      if (row.status === 'paid') return h.json({ ok: false, error: 'Vyplacený náklad smazat nejde — zruš nejdřív výplatu ve Financích (jen super admin).' }, 400);
      if (row.status === 'claimed') return h.json({ ok: false, error: 'Náklad je ve vyúčtování pro vládu — nejdřív ho odeber z vyúčtování.' }, 400);
      await env.DB.batch([
        ...(row.expense_id && !row.discord_id ? [env.DB.prepare('DELETE FROM expenses WHERE id = ?1').bind(row.expense_id)] : []),
        env.DB.prepare('DELETE FROM staff_expenses WHERE id = ?1').bind(row.id),
      ]);
      await h.logActivity(env, session, 'staff_expense.delete', `${STAFF_EXPENSE_KINDS[row.kind]} ${money(row.amount)} — ${row.member_name || 'nemocnice'}`, { id: row.id });
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  return { route };
}

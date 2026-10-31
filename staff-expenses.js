// Náklady zaměstnanců — náklady, které zaměstnanec zaplatil ze svého (třeba
// oprava auta mimo smluvní dílnu nebo tankování) a dostane je zpátky, až je
// proplatí vláda; vedení zapisuje i další (letecké průkazy…) — za konkrétního
// člověka, nebo jako náklad nemocnice placený z kasy. Kategorie nákladů
// spravuje super admin na webu (bot_config 'staff_expense_kinds').
//   pending → approved / rejected → claimed (vyúčtování pro vládu, vlna 6)
//   → reimbursed (vláda proplatila) → paid (vyplaceno, zapsáno do Financí)
// Kategorie „jen evidovat“ (billable = 0): nikdo nic neplatí, ve vyúčtování je náklad
// jen pro kontrolu (např. opravy u smluvního autoservisu) → po proplacení vyúčtování „logged“.
// Autoservisy (bot_config 'staff_expense_workshops') spravuje vedení na webu.

// default categories (until a super admin edits them); keys stay stable for stored costs
export const DEFAULT_EXPENSE_KINDS = [
  { key: 'repair', label: 'Oprava vozidla', employees: true, vehicle: true, note: true, workshop: false, billable: true, active: true },
  { key: 'fuel', label: 'Tankování', employees: true, vehicle: true, note: false, workshop: false, billable: true, active: true },
  { key: 'license', label: 'Letecký průkaz', employees: false, vehicle: false, note: false, workshop: false, billable: true, active: true },
  { key: 'other', label: 'Jiný náklad', employees: false, vehicle: false, note: true, workshop: false, billable: true, active: true },
];
// costs the site writes itself (not offered in the forms): a period's bonuses claimed from the government
export const SYSTEM_KINDS = { bonus: 'Prémie zaměstnancům' };
export const STAFF_EXPENSE_STATUS = {
  pending: 'Čeká na schválení', approved: 'Schváleno', rejected: 'Zamítnuto', claimed: 'Vykázáno vládě',
  reimbursed: 'Proplaceno vládou', paid: 'Vyplaceno', logged: 'Evidováno',
};

export function createStaffExpenses(h) {
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const money = (amount) => `${Number(amount || 0).toLocaleString('cs-CZ')} $`;

  async function loadKinds(env) {
    const row = await env.DB.prepare("SELECT value FROM bot_config WHERE key = 'staff_expense_kinds'").first().catch(() => null);
    let saved = null;
    try { saved = JSON.parse(row?.value || 'null'); } catch { saved = null; }
    return Array.isArray(saved) && saved.length ? saved : DEFAULT_EXPENSE_KINDS;
  }
  const kindMap = (kinds) => new Map(kinds.map((kind) => [kind.key, kind]));
  const billableKind = (kind) => kind?.billable !== false;
  async function loadWorkshops(env) {
    const row = await env.DB.prepare("SELECT value FROM bot_config WHERE key = 'staff_expense_workshops'").first().catch(() => null);
    try { const list = JSON.parse(row?.value || '[]'); return Array.isArray(list) ? list : []; } catch { return []; }
  }
  const kindLabel = (kinds, key) => kindMap(kinds).get(key)?.label || SYSTEM_KINDS[key] || key;

  const view = (row, kinds) => ({
    id: row.id, discordId: row.discord_id || '', memberName: row.member_name || '', hospital: !row.discord_id,
    kind: row.kind, kindLabel: kindLabel(kinds, row.kind), vehicleId: row.vehicle_id || '', vehicle: row.vehicle_label || '',
    amount: row.amount, spentOn: row.spent_on, note: row.note || '', status: row.status, statusLabel: STAFF_EXPENSE_STATUS[row.status] || row.status,
    createdBy: row.created_by_name || '', createdAt: row.created_at, reviewedBy: row.reviewed_by_name || '', reviewedAt: row.reviewed_at || null,
    rejectNote: row.reject_note || '', reimbursedAt: row.reimbursed_at || null, paidAt: row.paid_at || null, paidBy: row.paid_by_name || '',
    settlementId: row.settlement_id || null, billable: row.billable !== 0, workshop: row.workshop || '',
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
    const kinds = kindMap(await loadKinds(env));
    const config = kinds.get(String(input.kind || ''));
    if (!config || !config.active || (!leadership && !config.employees)) return { error: 'Vyber, o jaký náklad jde.' };
    const kind = config.key;
    // an only-recorded cost (nobody pays, e.g. a contracted workshop) may be 0 $
    const amount = Math.round(Number(input.amount));
    const lowest = billableKind(config) ? 1 : 0;
    if (String(input.amount ?? '').trim() === '' || !Number.isFinite(amount) || amount < lowest || amount > 10000000) return { error: lowest ? 'Zadej částku v celých dolarech.' : 'Zadej částku v celých dolarech (může být i 0 $).' };
    const spentOn = String(input.spentOn || '');
    if (!h.isYmd(spentOn) || spentOn > h.pragueDate()) return { error: 'Zadej datum (ne v budoucnu).' };
    let vehicleId = null; let vehicleLabel = null;
    if (config.vehicle) {
      const vehicle = (await vehicles(env)).find((item) => item.id === String(input.vehicleId || ''));
      if (!vehicle) return { error: 'Vyber vozidlo.' };
      vehicleId = vehicle.id; vehicleLabel = vehicle.label;
    }
    // a repair names the workshop from leadership's list instead of a note
    // (with no workshops on the list yet, the note rule applies as before)
    let workshop = null;
    const workshops = config.workshop ? (await loadWorkshops(env)).filter((item) => item.active !== false) : [];
    if (workshops.length) {
      const found = workshops.find((item) => item.id === String(input.workshopId || ''));
      if (!found) return { error: 'Vyber autoservis.' };
      workshop = found.name;
    }
    const note = String(input.note || '').trim().slice(0, 500) || null;
    if (config.note && !workshop && !note) return { error: `U nákladu „${config.label}“ napiš do poznámky podrobnosti.` };
    return { kind, label: config.label, amount, spentOn, vehicleId, vehicleLabel, note, workshop, billable: billableKind(config) };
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

  // an employee records (or edits) a cost they paid — shared by the web and the Discord bot
  async function recordMemberCost(env, actor, input, session = null) {
    const me = String(actor.id);
    if (!(await env.DB.prepare('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(me).first())) return { error: 'Náklady zapisují zaměstnanci ze seznamu zaměstnanců.', status: 403 };
    const cost = await readCost(env, input, { leadership: false });
    if (cost.error) return { error: cost.error };
    const at = nowIso();
    if (input.id) {
      const row = await env.DB.prepare('SELECT * FROM staff_expenses WHERE id = ?1 AND discord_id = ?2').bind(String(input.id), me).first();
      if (!row) return { error: 'Náklad nenalezen.', status: 404 };
      if (!['pending', 'rejected'].includes(row.status)) return { error: 'Schválený náklad už upravit nejde.' };
      await env.DB.prepare("UPDATE staff_expenses SET kind = ?2, vehicle_id = ?3, vehicle_label = ?4, amount = ?5, spent_on = ?6, note = ?7, status = 'pending', reject_note = NULL, updated_at = ?8, workshop = ?9, billable = ?10 WHERE id = ?1")
        .bind(row.id, cost.kind, cost.vehicleId, cost.vehicleLabel, cost.amount, cost.spentOn, cost.note, at, cost.workshop, cost.billable ? 1 : 0).run();
      return { ok: true, id: row.id, cost };
    }
    const id = crypto.randomUUID();
    const name = await memberLabel(env, me) || actor.name || '';
    await env.DB.prepare(`INSERT INTO staff_expenses (id, discord_id, member_name, kind, vehicle_id, vehicle_label, amount, spent_on, note, status, created_by_id, created_by_name, created_at, updated_at, workshop, billable)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'pending', ?2, ?10, ?11, ?11, ?12, ?13)`)
      .bind(id, me, name, cost.kind, cost.vehicleId, cost.vehicleLabel, cost.amount, cost.spentOn, cost.note, actor.name || name || null, at, cost.workshop, cost.billable ? 1 : 0).run();
    if (session) await h.logActivity(env, session, 'staff_expense.create', `${cost.label} ${money(cost.amount)}${cost.vehicleLabel ? ` · ${cost.vehicleLabel}` : ''}`, { id });
    for (const discordId of await h.adminDiscordIds(env)) await h.notify(env, discordId, 'staff_expense', `🧾 ${name || 'Zaměstnanec'} zapsal/a náklad ${money(cost.amount)} (${cost.label}${cost.vehicleLabel ? `, ${cost.vehicleLabel}` : ''}) — čeká na schválení.`, 'admin/staffexpenses');
    return { ok: true, id, cost, name };
  }

  async function route(request, env, session, url) {
    const p = url.pathname; const m = request.method;
    if (!p.startsWith('/api/staff-expenses') && !p.startsWith('/api/admin/staff-expenses')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const input = m === 'GET' ? {} : await request.json().catch(() => ({}));
    const me = String(session.sub);

    // ----- my costs -----
    if (p === '/api/staff-expenses' && m === 'GET') {
      const [{ results }, kinds] = await Promise.all([env.DB.prepare('SELECT * FROM staff_expenses WHERE discord_id = ?1 ORDER BY spent_on DESC, created_at DESC LIMIT 300').bind(me).all(), loadKinds(env)]);
      const items = (results || []).map((row) => view(row, kinds));
      // only-recorded costs (nobody paid) never come back to anyone
      const sum = (statuses) => items.filter((item) => item.billable && statuses.includes(item.status)).reduce((total, item) => total + item.amount, 0);
      return h.json({ ok: true, items, vehicles: await vehicles(env), kinds: kinds.filter((kind) => kind.active && kind.employees), workshops: (await loadWorkshops(env)).filter((item) => item.active !== false), statuses: STAFF_EXPENSE_STATUS,
        totals: { waiting: sum(['pending']), onTheWay: sum(['approved', 'claimed']), toPay: sum(['reimbursed']), paid: sum(['paid']) } });
    }
    if (p === '/api/staff-expenses' && m === 'POST') {
      const result = await recordMemberCost(env, { id: me, name: session.displayName }, input, session);
      if (result.error) return h.json({ ok: false, error: result.error }, result.status || 400);
      return h.json({ ok: true, id: result.id });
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
      const [{ results }, { results: roster }, vehicleList, kinds, periods] = await Promise.all([
        env.DB.prepare("SELECT * FROM staff_expenses ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'reimbursed' THEN 1 ELSE 2 END, spent_on DESC, created_at DESC LIMIT 1000").all(),
        env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY tag, number').all(),
        vehicles(env),
        loadKinds(env),
        h.periodSettings ? h.periodSettings(env).catch(() => null) : null,
      ]);
      // the same period grid as the settlements for the government, for the filter
      return h.json({ ok: true, items: (results || []).map((row) => view(row, kinds)), kinds, periods: periods ? { startsOn: periods.startsOn, intervalDays: periods.intervalDays } : null, canEditKinds: h.isSuperAdmin(session), statuses: STAFF_EXPENSE_STATUS, vehicles: vehicleList, workshops: await loadWorkshops(env),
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
      // a cost that is only recorded wasn't paid by anyone, so it isn't a Finance row either
      const expenseId = payer || !cost.billable ? null : await financeExpense(env, session, { spentOn: cost.spentOn, amount: cost.amount, category: cost.kind === 'license' ? 'license' : 'other',
        note: `${cost.label}${cost.vehicleLabel ? ` · ${cost.vehicleLabel}` : ''}${cost.note ? `: ${cost.note}` : ''} (k proplacení vládou)` });
      await env.DB.prepare(`INSERT INTO staff_expenses (id, discord_id, member_name, kind, vehicle_id, vehicle_label, amount, spent_on, note, status, created_by_id, created_by_name, created_at, reviewed_by_name, reviewed_at, expense_id, updated_at, workshop, billable)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'approved', ?10, ?11, ?12, ?11, ?12, ?13, ?12, ?14, ?15)`)
        .bind(id, payer || null, name || null, cost.kind, cost.vehicleId, cost.vehicleLabel, cost.amount, cost.spentOn, cost.note, me, session.displayName || null, at, expenseId, cost.workshop, cost.billable ? 1 : 0).run();
      await h.logActivity(env, session, 'staff_expense.record', `${cost.label} ${money(cost.amount)} — ${name || 'nemocnice'}`, { id });
      if (payer && payer !== me) await h.notify(env, payer, 'staff_expense', cost.billable ? `🧾 Vedení ti zapsalo náklad ${money(cost.amount)} (${cost.label}) — dostaneš ho zpátky po proplacení vládou.` : `🧾 Vedení u tebe zaevidovalo ${cost.label.toLowerCase()} ${money(cost.amount)} — jen pro evidenci, nic se neproplácí.`, 'costs');
      return h.json({ ok: true, id });
    }
    if (p === '/api/admin/staff-expenses/review' && m === 'POST') {
      const ids = (Array.isArray(input.ids) ? input.ids : [input.id]).map(String).filter(Boolean).slice(0, 200);
      const reject = input.decision === 'reject';
      const note = String(input.note || '').trim().slice(0, 300) || null;
      if (reject && !note) return h.json({ ok: false, error: 'Napiš, proč náklad neschvaluješ — zaměstnanec to uvidí.' }, 400);
      const at = nowIso();
      const kinds = await loadKinds(env);
      let done = 0;
      for (const id of ids) {
        const row = await env.DB.prepare("SELECT * FROM staff_expenses WHERE id = ?1 AND status = 'pending'").bind(id).first();
        if (!row) continue;
        await env.DB.prepare('UPDATE staff_expenses SET status = ?2, reviewed_by_name = ?3, reviewed_at = ?4, reject_note = ?5, updated_at = ?4 WHERE id = ?1')
          .bind(row.id, reject ? 'rejected' : 'approved', session.displayName || null, at, reject ? note : null).run();
        if (row.discord_id) await h.notify(env, row.discord_id, 'staff_expense', reject ? `🧾 Vedení neschválilo tvůj náklad ${money(row.amount)} (${kindLabel(kinds, row.kind)}): ${note}` : row.billable === 0 ? `🧾 Tvůj zápis ${kindLabel(kinds, row.kind)} ${money(row.amount)} je schválený (jen evidence, nic se neproplácí).` : `🧾 Tvůj náklad ${money(row.amount)} (${kindLabel(kinds, row.kind)}) je schválený — dostaneš ho zpátky po proplacení vládou.`, 'costs');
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
        const result = await env.DB.prepare("UPDATE staff_expenses SET status = 'reimbursed', reimbursed_at = ?2, updated_at = ?2 WHERE id = ?1 AND status IN ('approved', 'claimed') AND billable = 1").bind(id, at).run();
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
      const kinds = await loadKinds(env);
      const name = results[0].member_name || await memberLabel(env, discordId);
      const paidOn = h.pragueDate();
      const expenseId = await financeExpense(env, session, { spentOn: paidOn, amount: total, category: 'reimbursement', recipientId: discordId, recipientName: name,
        note: `Proplacení nákladů (${results.length} ${results.length === 1 ? 'položka' : results.length < 5 ? 'položky' : 'položek'}): ${results.map((row) => kindLabel(kinds, row.kind)).filter((v, i, a) => a.indexOf(v) === i).join(', ')}` });
      const at = nowIso();
      await env.DB.batch(results.map((row) => env.DB.prepare("UPDATE staff_expenses SET status = 'paid', paid_at = ?2, paid_by_name = ?3, expense_id = ?4, updated_at = ?2 WHERE id = ?1").bind(row.id, at, session.displayName || null, expenseId)));
      await h.logActivity(env, session, 'staff_expense.payout', `${name}: ${money(total)} (${results.length})`, { discordId, expenseId });
      await h.notify(env, discordId, 'staff_expense', `💵 Byly ti vyplaceny náklady ${money(total)} (${results.length} ${results.length === 1 ? 'položka' : results.length < 5 ? 'položky' : 'položek'}).`, 'costs');
      return h.json({ ok: true, total, expenseId });
    }
    // the categories themselves — super admin, on the web
    if (p === '/api/admin/staff-expenses/kinds' && m === 'POST') {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Kategorie nákladů upravuje super admin.' }, 403);
      const current = kindMap(await loadKinds(env));
      const seen = new Set();
      const kinds = [];
      for (const raw of (Array.isArray(input.kinds) ? input.kinds : []).slice(0, 40)) {
        const label = line(raw?.label, 60);
        if (label.length < 2) return h.json({ ok: false, error: 'Každá kategorie potřebuje název.' }, 400);
        let key = current.has(String(raw?.key || '')) ? String(raw.key) : '';
        if (!key) {
          const base = label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'naklad';
          key = base;
          while (current.has(key) || seen.has(key)) key = `${base}-${crypto.randomUUID().slice(0, 4)}`;
        }
        if (seen.has(key)) continue;
        seen.add(key);
        kinds.push({ key, label, employees: raw?.employees === true, vehicle: raw?.vehicle === true, note: raw?.note === true, workshop: raw?.workshop === true, billable: raw?.billable !== false, active: raw?.active !== false });
      }
      // a category that was in use stays known (archived), so old costs keep their name
      for (const [key, kind] of current) if (!seen.has(key)) kinds.push({ ...kind, active: false });
      if (!kinds.some((kind) => kind.active)) return h.json({ ok: false, error: 'Aspoň jedna kategorie musí zůstat aktivní.' }, 400);
      await env.DB.prepare(`INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('staff_expense_kinds', ?1, ?2, ?3)
        ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`).bind(JSON.stringify(kinds), nowIso(), session.displayName || null).run();
      // costs not yet in a settlement follow the category's "charge / only record" switch
      await env.DB.batch(kinds.map((kind) => env.DB.prepare("UPDATE staff_expenses SET billable = ?2 WHERE kind = ?1 AND status IN ('pending', 'approved', 'rejected') AND billable != ?2").bind(kind.key, billableKind(kind) ? 1 : 0)));
      await h.logActivity(env, session, 'staff_expense.kinds', kinds.filter((kind) => kind.active).map((kind) => kind.label).join(', '), null);
      return h.json({ ok: true, kinds });
    }
    // the workshops a repair can name — leadership keeps the list
    if (p === '/api/admin/staff-expenses/workshops' && m === 'POST') {
      const current = new Map((await loadWorkshops(env)).map((item) => [item.id, item]));
      const seen = new Set();
      const workshops = [];
      for (const raw of (Array.isArray(input.workshops) ? input.workshops : []).slice(0, 60)) {
        const name = line(raw?.name, 80);
        if (!name) continue;
        if (name.length < 2) return h.json({ ok: false, error: 'Název autoservisu je moc krátký.' }, 400);
        const key = name.toLowerCase();
        if (seen.has(key)) return h.json({ ok: false, error: `Autoservis „${name}“ je v seznamu dvakrát.` }, 400);
        seen.add(key);
        const id = current.has(String(raw?.id || '')) ? String(raw.id) : crypto.randomUUID().slice(0, 8);
        workshops.push({ id, name, active: raw?.active !== false });
      }
      await env.DB.prepare(`INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('staff_expense_workshops', ?1, ?2, ?3)
        ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`).bind(JSON.stringify(workshops), nowIso(), session.displayName || null).run();
      await h.logActivity(env, session, 'staff_expense.workshops', workshops.filter((item) => item.active).map((item) => item.name).join(', '), null);
      return h.json({ ok: true, workshops });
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
      await h.logActivity(env, session, 'staff_expense.delete', `${kindLabel(await loadKinds(env), row.kind)} ${money(row.amount)} — ${row.member_name || 'nemocnice'}`, { id: row.id });
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  return { route, recordMemberCost, loadKinds, loadWorkshops, vehicles };
}

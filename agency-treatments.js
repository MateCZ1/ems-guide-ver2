// Ošetření složek — policie, vláda a další složky mají ošetření zdarma; vláda
// proplácí spotřebovaný materiál = procento z ceny ošetření (výchozí 50 %,
// mění super admin). Zápis z kalkulačky v Ceníku a faktuře (nebo přes
// Discord); ceny se berou z ceníku na serveru, ne z prohlížeče.
// Seznam složek spravuje vedení na webu (bot_config 'agency_treatment_settings').

export const DEFAULT_AGENCY_SETTINGS = {
  percent: 50,
  agencies: [
    { key: 'lspd', label: 'LSPD', active: true },
    { key: 'bcso', label: 'BCSO', active: true },
    { key: 'sasp', label: 'SASP', active: true },
    { key: 'safr', label: 'SAFR', active: true },
    { key: 'gov', label: 'Government (GOV)', active: true },
  ],
};
export const TREATMENT_STATUS = { recorded: 'Zapsáno', claimed: 'Vykázáno vládě', reimbursed: 'Proplaceno vládou' };
const OWN_EDIT_HOURS = 24;

export function createAgencyTreatments(h) {
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

  async function loadSettings(env) {
    const row = await env.DB.prepare("SELECT value FROM bot_config WHERE key = 'agency_treatment_settings'").first().catch(() => null);
    let saved = {};
    try { saved = JSON.parse(row?.value || '{}') || {}; } catch { saved = {}; }
    return {
      percent: Number.isInteger(saved.percent) ? saved.percent : DEFAULT_AGENCY_SETTINGS.percent,
      agencies: Array.isArray(saved.agencies) && saved.agencies.length ? saved.agencies : DEFAULT_AGENCY_SETTINGS.agencies,
    };
  }
  async function storeSettings(env, settings, who) {
    await env.DB.prepare(`INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('agency_treatment_settings', ?1, ?2, ?3)
      ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`).bind(JSON.stringify(settings), nowIso(), who || null).run();
  }

  const view = (row) => {
    let items = [];
    try { items = JSON.parse(row.items || '[]'); } catch { items = []; }
    return {
      id: row.id, agency: row.agency_key, agencyLabel: row.agency_label, patientName: row.patient_name, patientBadge: row.patient_badge || '',
      items, total: row.total, percent: row.percent, material: row.material, treatedById: row.treated_by_id, treatedBy: row.treated_by_name || '',
      treatedOn: row.treated_on, note: row.note || '', source: row.source, status: row.status, statusLabel: TREATMENT_STATUS[row.status] || row.status,
      settlementId: row.settlement_id || null, createdAt: row.created_at, fromRecord: Boolean(row.record_id),
    };
  };

  async function memberLabel(env, discordId) {
    const row = await env.DB.prepare('SELECT tag, number, full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(String(discordId)).first();
    return row ? `${row.tag}-${row.number} ${row.full_name}` : '';
  }

  // records one treatment for `actor` ({ id, name }) — shared by the web and the Discord bot
  async function record(env, actor, input, source = 'web') {
    const name = await memberLabel(env, actor.id);
    if (!name) return { error: 'Ošetření složek zapisují zaměstnanci ze seznamu zaměstnanců.' };
    const settings = await loadSettings(env);
    const agency = settings.agencies.find((item) => item.key === String(input.agency || '') && item.active);
    if (!agency) return { error: 'Vyber složku.' };
    const patientName = line(input.patientName, 80);
    if (patientName.length < 3) return { error: 'Napiš jméno pacienta.' };
    const treatedOn = h.isYmd(String(input.treatedOn || '')) ? String(input.treatedOn) : h.pragueDate();
    if (treatedOn > h.pragueDate()) return { error: 'Datum ošetření nemůže být v budoucnu.' };
    // prices come from the price list, not from the browser
    const wanted = (Array.isArray(input.items) ? input.items : []).slice(0, 60)
      .map((item) => ({ id: String(item?.id || ''), qty: Math.round(Number(item?.qty) || 0) })).filter((item) => item.id && item.qty > 0 && item.qty <= 999);
    if (!wanted.length) return { error: 'Vyber aspoň jeden úkon z ceníku.' };
    const placeholders = wanted.map((_, i) => `?${i + 1}`).join(',');
    const { results } = await env.DB.prepare(`SELECT id, name, price FROM price_items WHERE id IN (${placeholders})`).bind(...wanted.map((item) => item.id)).all();
    const byId = new Map((results || []).map((row) => [row.id, row]));
    const items = wanted.filter((item) => byId.has(item.id)).map((item) => ({ name: byId.get(item.id).name, price: byId.get(item.id).price, qty: item.qty }));
    if (!items.length) return { error: 'Vybrané úkony v ceníku už nejsou.' };
    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const material = Math.round((total * settings.percent) / 100);
    const id = crypto.randomUUID();
    const at = nowIso();
    await env.DB.prepare(`INSERT INTO agency_treatments (id, agency_key, agency_label, patient_name, patient_badge, items, total, percent, material, treated_by_id, treated_by_name, treated_on, note, source, status, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, 'recorded', ?15, ?15)`)
      .bind(id, agency.key, agency.label, patientName, line(input.patientBadge, 40) || null, JSON.stringify(items), total, settings.percent, material, String(actor.id), name, treatedOn,
        String(input.note || '').trim().slice(0, 500) || null, source, at).run();
    return { ok: true, id, agency: agency.label, total, percent: settings.percent, material, items, patientName };
  }

  // ---------- the price written in a call report / medical report ----------
  // { items: [{ id, qty }], agency: '' | key } from the form → the priced lines from the price
  // list (server prices). Once the linked agency treatment is in a government settlement the
  // price is locked: the record keeps the one it had.
  async function priceFor(env, raw, { recordId = '', patientName = '', previous = null } = {}) {
    if (recordId) {
      const linked = await env.DB.prepare('SELECT status FROM agency_treatments WHERE record_id = ?1').bind(String(recordId)).first().catch(() => null);
      if (linked && linked.status !== 'recorded') return { price: previous || null, locked: true };
    }
    if (!raw || typeof raw !== 'object') return { price: null };
    const wanted = (Array.isArray(raw.items) ? raw.items : []).slice(0, 60)
      .map((item) => ({ id: String(item?.id || ''), qty: Math.round(Number(item?.qty) || 0) })).filter((item) => item.id && item.qty > 0 && item.qty <= 999);
    if (!wanted.length) return { price: null };
    const { results } = await env.DB.prepare(`SELECT id, name, price FROM price_items WHERE id IN (${wanted.map((_, i) => `?${i + 1}`).join(',')})`).bind(...wanted.map((item) => item.id)).all();
    const byId = new Map((results || []).map((row) => [row.id, row]));
    const items = wanted.filter((item) => byId.has(item.id)).map((item) => ({ id: item.id, name: byId.get(item.id).name, price: byId.get(item.id).price, qty: item.qty }));
    if (!items.length) return { price: null };
    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const key = String(raw.agency || '');
    if (!key) return { price: { items, total } };
    const settings = await loadSettings(env);
    const agency = settings.agencies.find((item) => item.key === key && item.active);
    if (!agency) return { error: 'Vyber složku, ke které pacient patří.' };
    if (line(patientName, 80).length < 3) return { error: 'U ošetření člena složky napiš jméno pacienta.' };
    return { price: { items, total, agency: agency.key, agencyLabel: agency.label, percent: settings.percent, material: Math.round((total * settings.percent) / 100) } };
  }
  // after the record is saved, the money follows the price: an ordinary citizen's price is a
  // Finance income row ("Ošetření občanů"); an agency member's is an agency treatment
  async function syncRecordPrice(env, { recordId, source, price, patientName, treatedById, treatedByName, treatedOn, label = '' }) {
    await syncCitizenIncome(env, { recordId, price: price && !price.agency ? price : null, patientName, treatedById, treatedByName, treatedOn, label });
    const linked = await env.DB.prepare('SELECT * FROM agency_treatments WHERE record_id = ?1').bind(String(recordId)).first();
    if (linked && linked.status !== 'recorded') return linked.id;
    if (!price?.agency) {
      if (linked) await env.DB.prepare('DELETE FROM agency_treatments WHERE id = ?1').bind(linked.id).run();
      return null;
    }
    const items = JSON.stringify(price.items.map(({ name, price: each, qty }) => ({ name, price: each, qty })));
    const name = (await memberLabel(env, treatedById)) || treatedByName || null;
    const day = h.isYmd(String(treatedOn || '')) ? String(treatedOn) : h.pragueDate();
    const at = nowIso();
    if (linked) {
      await env.DB.prepare('UPDATE agency_treatments SET agency_key = ?2, agency_label = ?3, patient_name = ?4, items = ?5, total = ?6, percent = ?7, material = ?8, treated_on = ?9, updated_at = ?10 WHERE id = ?1')
        .bind(linked.id, price.agency, price.agencyLabel, line(patientName, 80), items, price.total, price.percent, price.material, day, at).run();
      return linked.id;
    }
    const id = crypto.randomUUID();
    await env.DB.prepare(`INSERT INTO agency_treatments (id, agency_key, agency_label, patient_name, items, total, percent, material, treated_by_id, treated_by_name, treated_on, source, status, created_at, updated_at, record_id)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'recorded', ?13, ?13, ?14)`)
      .bind(id, price.agency, price.agencyLabel, line(patientName, 80), items, price.total, price.percent, price.material, String(treatedById), name, day, source, at, String(recordId)).run();
    return id;
  }
  // the "Účtované položky" section of a call report / medical report sheet
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dollars = (value) => `$${Math.round(Number(value) || 0).toLocaleString('cs-CZ')}`;
  function priceSheetHtml(price) {
    const rows = (price.items || []).map((item) => `<tr><td>${esc(item.name)}</td><td>${esc(item.qty)}×</td><td>${dollars(item.price)}</td><td>${dollars(item.price * item.qty)}</td></tr>`).join('');
    const payer = price.agency
      ? `Ošetření člena složky <b>${esc(price.agencyLabel)}</b> — pacient neplatí; vládě se vykáže spotřebovaný materiál ${esc(price.percent)} % (${dollars(price.material)}).`
      : 'Hradí pacient.';
    return `<div class="mr-item mr-block"><table class="mr-table mr-charges"><thead><tr><th>Položka</th><th>Počet</th><th>Cena za kus</th><th>Celkem</th></tr></thead><tbody>${rows}</tbody>
      <tfoot><tr><th colspan="3">Celkem</th><th>${dollars(price.total)}</th></tr></tfoot></table></div>
      <div class="mr-item mr-row"><span class="mr-label">Úhrada:</span> <span class="mr-value">${payer}</span></div>`;
  }
  // the Finance income row of an ordinary citizen's price (added, changed or removed with it)
  // (a department record's price goes the same way, as category 'dept_record' "Příjmy oddělení")
  async function syncCitizenIncome(env, { recordId, price, patientName, treatedById, treatedByName, treatedOn, label, category = 'treatment' }) {
    const row = await env.DB.prepare('SELECT id FROM expenses WHERE record_id = ?1').bind(String(recordId)).first();
    if (!price?.total) {
      if (row) await env.DB.prepare('DELETE FROM expenses WHERE id = ?1').bind(row.id).run();
      return;
    }
    const day = h.isYmd(String(treatedOn || '')) ? String(treatedOn) : h.pragueDate();
    const note = `${label ? `${label} — ` : ''}${line(patientName, 80) || 'neznámá osoba'}`.slice(0, 300);
    const at = nowIso();
    if (row) {
      await env.DB.prepare('UPDATE expenses SET spent_on = ?2, amount = ?3, note = ?4, updated_at = ?5 WHERE id = ?1').bind(row.id, day, price.total, note, at).run();
      return;
    }
    await env.DB.prepare(`INSERT INTO expenses (id, spent_on, amount, category, recipient_kind, recipient_id, recipient_name, note, created_by_id, created_by_name, created_at, updated_by_name, updated_at, direction, record_id)
      VALUES (?1, ?2, ?3, ?9, 'none', NULL, NULL, ?4, ?5, ?6, ?7, ?6, ?7, 'in', ?8)`)
      .bind(crypto.randomUUID(), day, price.total, note, String(treatedById || ''), (await memberLabel(env, treatedById)) || treatedByName || null, at, String(recordId), category).run();
  }
  // a cancelled / deleted record takes its money along (an agency treatment only until it is claimed)
  const releaseRecord = (env, recordId) => env.DB.batch([
    env.DB.prepare("DELETE FROM agency_treatments WHERE record_id = ?1 AND status = 'recorded'").bind(String(recordId)),
    env.DB.prepare('DELETE FROM expenses WHERE record_id = ?1').bind(String(recordId)),
  ]);

  async function route(request, env, session, url) {
    const p = url.pathname; const m = request.method;
    if (!p.startsWith('/api/agency-treatments') && !p.startsWith('/api/admin/agency-treatments')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const input = m === 'GET' ? {} : await request.json().catch(() => ({}));
    const me = String(session.sub);

    if (p === '/api/agency-treatments' && m === 'GET') {
      const [settings, { results }] = await Promise.all([
        loadSettings(env),
        env.DB.prepare('SELECT * FROM agency_treatments WHERE treated_by_id = ?1 ORDER BY created_at DESC LIMIT 20').bind(me).all(),
      ]);
      const cutoff = new Date(Date.now() - OWN_EDIT_HOURS * 3600e3).toISOString();
      return h.json({ ok: true, percent: settings.percent, agencies: settings.agencies.filter((item) => item.active),
        mine: (results || []).map((row) => ({ ...view(row), canDelete: row.status === 'recorded' && row.created_at >= cutoff })) });
    }
    if (p === '/api/agency-treatments' && m === 'POST') {
      const result = await record(env, { id: me, name: session.displayName }, input, 'web');
      if (result.error) return h.json({ ok: false, error: result.error }, 400);
      await h.logActivity(env, session, 'agency_treatment.record', `${result.agency}: ${result.patientName} — ${result.total} $ (materiál ${result.material} $)`, { id: result.id });
      return h.json(result);
    }
    if (p === '/api/agency-treatments' && m === 'DELETE') {
      const row = await env.DB.prepare('SELECT * FROM agency_treatments WHERE id = ?1').bind(String(input.id || '')).first();
      if (!row) return h.json({ ok: false, error: 'Zápis nenalezen.' }, 404);
      const own = String(row.treated_by_id) === me && row.created_at >= new Date(Date.now() - OWN_EDIT_HOURS * 3600e3).toISOString();
      if (!h.isAdmin(session) && !own) return h.json({ ok: false, error: `Svůj zápis můžeš smazat do ${OWN_EDIT_HOURS} hodin, později jen vedení.` }, 403);
      if (row.status !== 'recorded') return h.json({ ok: false, error: 'Ošetření je už ve vyúčtování pro vládu.' }, 400);
      if (row.record_id) return h.json({ ok: false, error: 'Ošetření je zapsané z ceny v záznamu výjezdu / lékařské zprávě — změň nebo odeber cenu tam.' }, 400);
      await env.DB.prepare('DELETE FROM agency_treatments WHERE id = ?1').bind(row.id).run();
      await h.logActivity(env, session, 'agency_treatment.delete', `${row.agency_label}: ${row.patient_name} — ${row.total} $`, { id: row.id });
      return h.json({ ok: true });
    }

    // ----- leadership -----
    if (!h.isAdmin(session)) return h.json({ ok: false, error: 'Jen pro vedení.' }, 403);
    if (p === '/api/admin/agency-treatments' && m === 'GET') {
      const from = h.isYmd(url.searchParams.get('from') || '') ? url.searchParams.get('from') : h.addDaysYmd(h.pragueDate(), -30);
      const to = h.isYmd(url.searchParams.get('to') || '') ? url.searchParams.get('to') : h.pragueDate();
      const [settings, { results }] = await Promise.all([
        loadSettings(env),
        env.DB.prepare('SELECT * FROM agency_treatments WHERE treated_on >= ?1 AND treated_on <= ?2 ORDER BY treated_on DESC, created_at DESC LIMIT 1000').bind(from, to).all(),
      ]);
      const items = (results || []).map(view);
      const byAgency = new Map();
      for (const item of items) {
        const entry = byAgency.get(item.agency) || { agency: item.agency, label: item.agencyLabel, count: 0, total: 0, material: 0 };
        entry.count += 1; entry.total += item.total; entry.material += item.material;
        byAgency.set(item.agency, entry);
      }
      return h.json({ ok: true, from, to, settings, canEditPercent: h.isSuperAdmin(session), items, byAgency: [...byAgency.values()].sort((a, b) => b.material - a.material),
        totals: { count: items.length, total: items.reduce((sum, item) => sum + item.total, 0), material: items.reduce((sum, item) => sum + item.material, 0) } });
    }
    if (p === '/api/admin/agency-treatments/settings' && m === 'POST') {
      const current = await loadSettings(env);
      const next = { ...current };
      if ('percent' in input) {
        if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Procento materiálu mění super admin.' }, 403);
        const percent = Math.round(Number(input.percent));
        if (!Number.isFinite(percent) || percent < 0 || percent > 100) return h.json({ ok: false, error: 'Procento je 0–100.' }, 400);
        next.percent = percent;
      }
      if (Array.isArray(input.agencies)) {
        const known = new Map(current.agencies.map((item) => [item.key, item]));
        const seen = new Set();
        const agencies = [];
        for (const raw of input.agencies.slice(0, 40)) {
          const label = line(raw?.label, 60);
          if (label.length < 2) return h.json({ ok: false, error: 'Každá složka potřebuje název.' }, 400);
          let key = known.has(String(raw?.key || '')) ? String(raw.key) : '';
          if (!key) {
            const base = label.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) || 'slozka';
            key = base;
            while (known.has(key) || seen.has(key)) key = `${base}-${crypto.randomUUID().slice(0, 4)}`;
          }
          if (seen.has(key)) continue;
          seen.add(key);
          agencies.push({ key, label, active: raw?.active !== false });
        }
        for (const [key, item] of known) if (!seen.has(key)) agencies.push({ ...item, active: false });
        if (!agencies.some((item) => item.active)) return h.json({ ok: false, error: 'Aspoň jedna složka musí zůstat aktivní.' }, 400);
        next.agencies = agencies;
      }
      await storeSettings(env, next, session.displayName);
      await h.logActivity(env, session, 'agency_treatment.settings', `${next.percent} % · ${next.agencies.filter((item) => item.active).map((item) => item.label).join(', ')}`, null);
      return h.json({ ok: true, settings: next });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  // ---------- after the price list changed: reprice what was already written ----------
  // Every priced record (call reports, medical reports, department records) and every agency
  // treatment still waiting for a government settlement gets today's prices; its Finance income
  // row / agency treatment follows. Anything already in a settlement keeps its price.
  // Lines are matched by price-list id, older ones without an id by an unambiguous name; a line
  // whose item is gone from the price list keeps its old price. Few queries on purpose: reads
  // up front, then one batch of writes per chunk (D1 limits queries per request).
  async function repriceRecords(env, { apply = false } = {}) {
    const parseJson = (text, fallback) => { try { return JSON.parse(text || '') ?? fallback; } catch { return fallback; } };
    const { results: priceRows } = await env.DB.prepare('SELECT id, name, price FROM price_items').all();
    const byId = new Map((priceRows || []).map((row) => [row.id, row]));
    const nameCount = new Map();
    for (const row of priceRows || []) { const key = row.name.trim().toLowerCase(); nameCount.set(key, (nameCount.get(key) || 0) + 1); }
    const byName = new Map((priceRows || []).filter((row) => nameCount.get(row.name.trim().toLowerCase()) === 1).map((row) => [row.name.trim().toLowerCase(), row]));
    const current = (item) => byId.get(String(item.id || '')) || byName.get(String(item.name || '').trim().toLowerCase()) || null;
    // the same price with today's numbers, or null when nothing changes
    const repriced = (price) => {
      if (!price || !Array.isArray(price.items) || !price.items.length) return null;
      let changed = false;
      const items = price.items.map((item) => {
        const now = current(item);
        if (!now || Number(now.price) === Number(item.price)) return item;
        changed = true;
        return { ...item, ...(item.id ? { id: now.id } : {}), price: now.price };
      });
      if (!changed) return null;
      const total = items.reduce((sum, item) => sum + Number(item.price) * Number(item.qty || 0), 0);
      const next = { ...price, items, total };
      if (price.agency) next.material = Math.round((total * Number(price.percent || 0)) / 100);
      return next;
    };

    const [calls, medical, dept, treatments] = await Promise.all([
      env.DB.prepare(`SELECT id, number, patient_name, answers_json FROM call_reports WHERE cancelled_at IS NULL AND answers_json LIKE '%"price"%'`).all(),
      env.DB.prepare(`SELECT id, number, patient_name, fields_json FROM medical_records WHERE cancelled_at IS NULL AND fields_json LIKE '%"_price"%'`).all(),
      env.DB.prepare('SELECT id, number, subject_name, price_json FROM dept_records WHERE cancelled_at IS NULL AND price_json IS NOT NULL').all().catch(() => ({ results: [] })),
      env.DB.prepare('SELECT id, record_id, patient_name, agency_label, items, percent, total, status FROM agency_treatments').all(),
    ]);
    const linked = new Map((treatments.results || []).filter((row) => row.record_id).map((row) => [String(row.record_id), row]));
    const changes = [];
    let locked = 0;
    const consider = (kind, row, price, write) => {
      const next = repriced(price);
      if (!next) return;
      const agencyRow = linked.get(String(row.id));
      if (agencyRow && agencyRow.status !== 'recorded') { locked += 1; return; }
      changes.push({ kind, id: row.id, number: row.number, name: row.name, before: Number(price.total) || 0, after: next.total, next, write, agency: !!price.agency });
    };
    for (const row of calls.results || []) {
      const answers = parseJson(row.answers_json, {});
      consider('Výjezd', { id: row.id, number: row.number, name: row.patient_name }, answers.price, (next) => env.DB.prepare('UPDATE call_reports SET answers_json = ?2 WHERE id = ?1').bind(row.id, JSON.stringify({ ...answers, price: next })));
    }
    for (const row of medical.results || []) {
      const fields = parseJson(row.fields_json, {});
      consider('Lékařská zpráva', { id: row.id, number: row.number, name: row.patient_name }, fields._price, (next) => env.DB.prepare('UPDATE medical_records SET fields_json = ?2 WHERE id = ?1').bind(row.id, JSON.stringify({ ...fields, _price: next })));
    }
    for (const row of dept.results || []) {
      consider('Záznam oddělení', { id: row.id, number: row.number, name: row.subject_name }, parseJson(row.price_json, null), (next) => env.DB.prepare('UPDATE dept_records SET price_json = ?2 WHERE id = ?1').bind(row.id, JSON.stringify(next)));
    }
    // treatments recorded straight on the agency page (no record behind them)
    for (const row of treatments.results || []) {
      if (row.record_id || row.status !== 'recorded') continue;
      const price = { items: parseJson(row.items, []), total: row.total, agency: 'x', percent: row.percent };
      const next = repriced(price);
      if (!next) continue;
      changes.push({ kind: 'Ošetření složky', id: row.id, number: row.agency_label, name: row.patient_name, before: Number(row.total) || 0, after: next.total, agency: true, standalone: true,
        write: () => env.DB.prepare('UPDATE agency_treatments SET items = ?2, total = ?3, material = ?4, updated_at = ?5 WHERE id = ?1').bind(row.id, JSON.stringify(next.items), next.total, next.material, nowIso()) });
    }

    if (apply && changes.length) {
      const at = nowIso();
      const statements = changes.flatMap((change) => {
        const list = [change.write(change.next)];
        if (change.standalone) return list;
        if (change.agency) {
          const items = JSON.stringify(change.next.items.map(({ name, price, qty }) => ({ name, price, qty })));
          list.push(env.DB.prepare("UPDATE agency_treatments SET items = ?2, total = ?3, material = ?4, updated_at = ?5 WHERE record_id = ?1 AND status = 'recorded'").bind(String(change.id), items, change.next.total, change.next.material, at));
        } else {
          list.push(env.DB.prepare('UPDATE expenses SET amount = ?2, updated_at = ?3 WHERE record_id = ?1').bind(String(change.id), change.next.total, at));
        }
        return list;
      });
      for (let i = 0; i < statements.length; i += 80) await env.DB.batch(statements.slice(i, i + 80));
    }
    return {
      count: changes.length,
      locked,
      before: changes.reduce((sum, change) => sum + change.before, 0),
      after: changes.reduce((sum, change) => sum + change.after, 0),
      items: changes.slice(0, 200).map(({ kind, number, name, before, after, agency }) => ({ kind, number, name, before, after, agency })),
    };
  }

  return { route, record, loadSettings, priceFor, syncRecordPrice, syncIncome: syncCitizenIncome, releaseRecord, priceSheetHtml, repriceRecords };
}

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
      settlementId: row.settlement_id || null, createdAt: row.created_at,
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

  return { route, record, loadSettings };
}

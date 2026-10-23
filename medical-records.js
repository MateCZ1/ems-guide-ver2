// Lékařské záznamy: documents a doctor issues to a patient — operation report,
// discharge summary, medical report and sick note.
//   • who may issue: leadership, and employees from a minimum rank up (a super
//     admin picks the position, by default the first one called "Intern …");
//     everyone else in the intranet can only search and read them,
//   • the patient opens the record on a link without logging in
//     (/zaznam/<token>), or finds it by its ID on /zaznam,
//   • the issuer (or leadership) can correct it or cancel it; only a super
//     admin deletes. The issuer's name carries their titles (issuerName).

const TOKEN_RE = /^[a-f0-9]{36}$/;
const CODE_RE = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SETTING_KEY = 'medical_records_min_position';

// what each kind of record asks for; `line` and `date` fields become the facts
// block on the sheet, `text` fields their own sections (in this order)
export const MEDICAL_RECORD_KINDS = {
  surgery: {
    label: 'Operační protokol',
    fields: [
      { key: 'date', label: 'Datum výkonu', type: 'date', required: true },
      { key: 'diagnosis', label: 'Diagnóza', type: 'line', required: true },
      { key: 'procedure', label: 'Provedený výkon', type: 'line', required: true },
      { key: 'surgeon', label: 'Operatér', type: 'line', issuer: true },
      { key: 'assistants', label: 'Asistence', type: 'line' },
      { key: 'anesthesia', label: 'Anestezie', type: 'line', placeholder: 'např. celková, anesteziolog Dr. …' },
      { key: 'bloodloss', label: 'Krevní ztráta', type: 'line', placeholder: 'např. 200 ml' },
      { key: 'complications', label: 'Komplikace', type: 'line', placeholder: 'bez komplikací' },
      { key: 'course', label: 'Průběh výkonu', type: 'text', required: true },
      { key: 'findings', label: 'Nález', type: 'text' },
      { key: 'recommendation', label: 'Doporučení a další postup', type: 'text' },
    ],
  },
  discharge: {
    label: 'Propouštěcí zpráva',
    fields: [
      { key: 'admitted', label: 'Datum přijetí', type: 'date', required: true },
      { key: 'discharged', label: 'Datum propuštění', type: 'date', required: true },
      { key: 'diagnosis', label: 'Diagnóza', type: 'line', required: true },
      { key: 'followup', label: 'Kontrola', type: 'line', placeholder: 'např. za 7 dní na chirurgické ambulanci' },
      { key: 'reason', label: 'Důvod přijetí', type: 'text' },
      { key: 'course', label: 'Průběh hospitalizace', type: 'text', required: true },
      { key: 'procedures', label: 'Provedené výkony a vyšetření', type: 'text' },
      { key: 'medication', label: 'Medikace při propuštění', type: 'text' },
      { key: 'recommendation', label: 'Doporučení', type: 'text' },
    ],
  },
  report: {
    label: 'Lékařská zpráva',
    fields: [
      { key: 'date', label: 'Datum vyšetření', type: 'date', required: true },
      { key: 'history', label: 'Anamnéza', type: 'text' },
      { key: 'status', label: 'Objektivní nález', type: 'text' },
      { key: 'tests', label: 'Provedená vyšetření', type: 'text' },
      { key: 'conclusion', label: 'Závěr a diagnóza', type: 'text', required: true },
      { key: 'therapy', label: 'Terapie', type: 'text' },
      { key: 'recommendation', label: 'Doporučení', type: 'text' },
    ],
  },
  sickleave: {
    label: 'Potvrzení o pracovní neschopnosti',
    fields: [
      { key: 'from', label: 'Pracovní neschopnost od', type: 'date', required: true },
      { key: 'to', label: 'Předpokládaně do', type: 'date', hint: 'prázdné = do odvolání' },
      { key: 'diagnosis', label: 'Diagnóza', type: 'line', hint: 'nepovinné — zaměstnavateli se běžně neuvádí' },
      { key: 'followup', label: 'Kontrola', type: 'line' },
      { key: 'regime', label: 'Režim a omezení', type: 'text', placeholder: 'např. klidový režim, bez fyzické zátěže' },
    ],
  },
};

export function createMedicalRecords(h) {
  const esc = h.escapeHtml;
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const text = (value, max) => String(value ?? '').replace(/\r/g, '').trim().slice(0, max);
  const randomHex = (bytes) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const newCode = () => {
    const pick = Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('');
    return `${pick.slice(0, 4)}-${pick.slice(4)}`;
  };
  const siteBase = (env, request) => String(env.SITE_URL || '').trim().replace(/\/+$/, '') || (request ? new URL(request.url).origin : '');
  const publicUrl = (env, token, request) => `${siteBase(env, request)}/zaznam/${token}`;
  const parseFields = (json) => { try { const value = JSON.parse(json || '{}'); return value && typeof value === 'object' ? value : {}; } catch { return {}; } };

  // ---------- who may issue ----------
  async function rankRule(env) {
    const [positions, row] = await Promise.all([
      h.loadRosterPositions(env),
      env.DB.prepare('SELECT value FROM bot_config WHERE key = ?1').bind(SETTING_KEY).first().catch(() => null),
    ]);
    const chosen = positions.find((p) => p.id === row?.value) || positions.find((p) => /intern/i.test(p.name)) || null;
    return { positions, min: chosen };
  }
  async function canIssue(env, session, rule = null) {
    if (h.isAdmin(session)) return true;
    const { positions, min } = rule || await rankRule(env);
    if (!min) return false;
    const member = await env.DB.prepare('SELECT tag FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
    if (!member?.tag) return false;
    // several positions can share a tag; the member ranks as the highest of them
    const orders = positions.filter((p) => p.tag === member.tag).map((p) => Number(p.sort_order));
    return orders.length > 0 && Math.min(...orders) <= Number(min.sort_order);
  }

  // ---------- the sheet (the intranet and the public page show the same) ----------
  const paragraphs = (value) => esc(value).split(/\n{2,}/).map((block) => `<p>${block.replace(/\n/g, '<br>')}</p>`).join('');
  function sheetHtml(r, env, request) {
    const kind = MEDICAL_RECORD_KINDS[r.kind] || MEDICAL_RECORD_KINDS.report;
    const f = r.fields || {};
    const day = (ymd) => (h.isYmd(ymd) ? h.czDateLong(ymd) : '');
    const facts = kind.fields.filter((field) => field.type !== 'text' && f[field.key] && !(r.kind === 'sickleave' && ['from', 'to'].includes(field.key)))
      .map((field) => `<div><dt>${esc(field.label)}</dt><dd>${esc(field.type === 'date' ? day(f[field.key]) : f[field.key])}</dd></div>`).join('');
    const sections = kind.fields.filter((field) => field.type === 'text' && String(f[field.key] || '').trim())
      .map((field) => `<section class="ct-art"><h2>${esc(field.label)}</h2>${paragraphs(f[field.key])}</section>`).join('');
    const lead = r.kind === 'sickleave'
      ? `<p class="mr-lead">Potvrzujeme, že pacient/ka <b>${esc(r.patientName || '…')}</b> je v pracovní neschopnosti od <b>${esc(day(f.from) || '…')}</b> ${f.to ? `předpokládaně do <b>${esc(day(f.to))}</b>` : '<b>do odvolání</b>'}.</p>` : '';
    const cancelled = r.cancelledAt ? `Záznam zrušen dne ${h.czDateLong(h.pragueDate(new Date(r.cancelledAt)))}` : '';
    const issuedOn = h.czDateLong(h.pragueDate(new Date(r.createdAt || Date.now())));
    return `<article class="ct-paper mr-paper${cancelled ? ' void' : ''}" data-doc="Záznam"${r.code ? ` data-code="${esc(r.code)}"` : ''}>
    ${cancelled ? `<div class="ct-void" role="note">${esc(cancelled.toUpperCase())}</div>` : ''}
    <div class="ct-top"><div class="ct-org">SAN ANDREAS MEDICAL SERVICES<small>Pillbox Hill Medical Center · Los Santos · licence HC-96</small></div><div class="ct-num">Záznam č.<b>${esc(r.number || 'SAMS-LZ-…')}</b></div></div>
    <h1 class="ct-title">${esc(kind.label)}</h1>
    <p class="ct-subtitle">${esc(r.departmentName || 'Pillbox Hill Medical Center')}</p>
    <div class="ct-parties"><div class="ct-party"><div class="ct-role">Pacient</div><b>${esc(r.patientName || 'jméno pacienta')}</b>${h.isYmd(r.patientBirth) ? `<br>datum narození: ${esc(day(r.patientBirth))}` : ''}</div></div>
    <div class="ct-body">
      ${lead}
      ${facts ? `<dl class="mr-facts">${facts}</dl>` : ''}
      ${sections}
      ${r.editedAt ? `<p class="mr-edited">Opraveno ${esc(h.czDateTime(r.editedAt))}${r.editedBy ? ` (${esc(r.editedBy)})` : ''}.</p>` : ''}
    </div>
    <div class="ct-signs"><div></div>
      <div class="ct-sign"><div class="ct-place">V Los Santos dne ${esc(issuedOn)}</div>
        <div class="ct-line"><span class="ct-sig">${esc(h.signatureSurname(r.issuedByName))}</span>${h.SAMS_STAMP_SVG}</div>
        <div class="ct-who"><b>${esc(r.issuedByName || '')}</b><span>${esc(r.issuedByRole || '')}${r.issuedByRole ? '<br>' : ''}za SAMS</span></div></div>
    </div>
    <div class="ct-foot"><span>Záznam č. ${esc(r.number || '')}${r.code ? ` · ID ${esc(r.code)}` : ''}</span><span>Pravost ověříte na ${esc(siteBase(env, request).replace(/^https?:\/\//, ''))}/zaznam</span></div>
  </article>`;
  }

  function view(row, env, request) {
    return {
      id: row.id, number: row.number, code: row.code, kind: row.kind, kindLabel: MEDICAL_RECORD_KINDS[row.kind]?.label || row.kind,
      patientName: row.patient_name, patientBirth: row.patient_birth || '', departmentId: row.department_id || '', departmentName: row.department_name || '',
      fields: parseFields(row.fields_json), issuedById: row.issued_by_id, issuedByName: row.issued_by_name, issuedByRole: row.issued_by_role || '',
      createdAt: row.created_at, editedAt: row.edited_at || null, editedBy: row.edited_by_name || '',
      cancelledAt: row.cancelled_at || null, cancelledBy: row.cancelled_by_name || '', cancelReason: row.cancel_reason || '',
      publicUrl: publicUrl(env, row.public_token, request),
    };
  }

  // reads and checks the form; returns { error } or the cleaned record
  async function readDraft(env, session, input, { strict }) {
    const kind = MEDICAL_RECORD_KINDS[input.kind] ? input.kind : null;
    if (!kind) return { error: 'Vyber druh záznamu.' };
    const patientName = line(input.patientName, 80);
    if (strict && patientName.length < 3) return { error: 'Napiš jméno a příjmení pacienta.' };
    const patientBirth = h.isYmd(input.patientBirth) ? input.patientBirth : '';
    const raw = input.fields && typeof input.fields === 'object' ? input.fields : {};
    const fields = {};
    for (const field of MEDICAL_RECORD_KINDS[kind].fields) {
      const value = field.type === 'text' ? text(raw[field.key], 4000) : field.type === 'date' ? (h.isYmd(raw[field.key]) ? raw[field.key] : '') : line(raw[field.key], 200);
      if (strict && field.required && !value) return { error: `Vyplň: ${field.label}.` };
      if (value) fields[field.key] = value;
    }
    if (kind === 'sickleave' && fields.to && fields.from && fields.to < fields.from) return { error: 'Konec pracovní neschopnosti je dřív než začátek.' };
    if (kind === 'discharge' && fields.discharged && fields.admitted && fields.discharged < fields.admitted) return { error: 'Propuštění je dřív než přijetí.' };
    let departmentId = String(input.departmentId || '').trim();
    let departmentName = '';
    if (departmentId) {
      const department = await env.DB.prepare('SELECT id, name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
      if (!department) departmentId = '';
      else {
        const publicName = await env.DB.prepare('SELECT name_cs FROM public_departments WHERE department_id = ?1').bind(department.id).first().catch(() => null);
        departmentName = publicName?.name_cs || department.name;
      }
    }
    return { kind, patientName, patientBirth, fields, departmentId, departmentName, issuedByRole: line(input.issuedByRole, 120) };
  }

  // ---------- intranet API ----------
  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/medical-records')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const method = request.method;
    const input = method === 'GET' ? {} : await request.json().catch(() => ({}));
    const admin = h.isAdmin(session);
    const load = async (id) => env.DB.prepare('SELECT * FROM medical_records WHERE id = ?1').bind(String(id || '')).first();
    const mayChange = (row) => admin || String(row.issued_by_id) === String(session.sub);

    if (path === '/api/medical-records' && method === 'GET') {
      const q = line(url.searchParams.get('q'), 80);
      const kind = MEDICAL_RECORD_KINDS[url.searchParams.get('kind')] ? url.searchParams.get('kind') : '';
      const mine = url.searchParams.get('mine') === '1';
      const where = []; const args = [];
      if (q) { args.push(`%${q}%`, q.toUpperCase()); where.push(`(patient_name LIKE ?${args.length - 1} OR number LIKE ?${args.length - 1} OR code = ?${args.length})`); }
      if (kind) { args.push(kind); where.push(`kind = ?${args.length}`); }
      if (mine) { args.push(String(session.sub)); where.push(`issued_by_id = ?${args.length}`); }
      const rule = await rankRule(env);
      const [{ results }, issuable, departments] = await Promise.all([
        env.DB.prepare(`SELECT * FROM medical_records ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT 200`).bind(...args).all(),
        canIssue(env, session, rule),
        admin
          ? env.DB.prepare('SELECT d.id, COALESCE(p.name_cs, d.name) AS name FROM roster_departments d LEFT JOIN public_departments p ON p.department_id = d.id ORDER BY d.sort_order ASC, d.name ASC').all()
          : env.DB.prepare('SELECT d.id, COALESCE(p.name_cs, d.name) AS name FROM roster_member_departments m JOIN roster_departments d ON d.id = m.department_id LEFT JOIN public_departments p ON p.department_id = d.id WHERE m.discord_id = ?1 ORDER BY d.sort_order ASC').bind(session.sub).all(),
      ]);
      return h.json({
        ok: true, canIssue: issuable, canDelete: h.isSuperAdmin(session), canConfigure: h.isSuperAdmin(session), isAdmin: admin, me: String(session.sub),
        kinds: Object.entries(MEDICAL_RECORD_KINDS).map(([key, value]) => ({ key, label: value.label, fields: value.fields })),
        records: (results || []).map((row) => { const r = view(row, env, request); return { id: r.id, number: r.number, code: r.code, kind: r.kind, kindLabel: r.kindLabel, patientName: r.patientName, departmentName: r.departmentName, issuedByName: r.issuedByName, issuedById: r.issuedById, createdAt: r.createdAt, cancelledAt: r.cancelledAt }; }),
        departments: (departments.results || []).map((row) => ({ id: row.id, name: row.name })),
        issuer: issuable ? { name: await h.issuerName(env, session), role: await h.issuerRole(env, session) } : null,
        rule: { minPositionId: rule.min?.id || '', minPositionName: rule.min?.name || '', positions: h.isSuperAdmin(session) ? rule.positions.map((p) => ({ id: p.id, name: p.name })) : [] },
      });
    }
    if (path === '/api/medical-records/settings' && method === 'POST') {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Nastavuje jen super admin.' }, 403);
      const positions = await h.loadRosterPositions(env);
      const position = positions.find((p) => p.id === String(input.minPositionId || ''));
      if (!position) return h.json({ ok: false, error: 'Vyber hodnost.' }, 400);
      await env.DB.prepare('INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3, updated_by_name = ?4')
        .bind(SETTING_KEY, position.id, nowIso(), session.displayName || null).run();
      await h.logActivity(env, session, 'medical_record.settings', `Lékařské záznamy vystavuje ${position.name} a výš`, {});
      return h.json({ ok: true });
    }
    if (path === '/api/medical-records/detail' && method === 'GET') {
      const row = await load(url.searchParams.get('id'));
      if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
      const record = view(row, env, request);
      return h.json({ ok: true, record, html: sheetHtml(record, env, request), canEdit: mayChange(row) && !row.cancelled_at && await canIssue(env, session), canCancel: mayChange(row) && !row.cancelled_at, canDelete: h.isSuperAdmin(session) });
    }
    if (path === '/api/medical-records/preview' && method === 'POST') {
      if (!(await canIssue(env, session))) return h.json({ ok: false, error: 'Lékařské záznamy vystavují lékaři.' }, 403);
      const draft = await readDraft(env, session, input, { strict: false });
      if (draft.error) return h.json({ ok: false, error: draft.error }, 400);
      const existing = input.id ? await load(input.id) : null;
      return h.json({ ok: true, html: sheetHtml({
        ...draft, number: existing?.number || '', code: existing?.code || '',
        issuedByName: existing?.issued_by_name || await h.issuerName(env, session), issuedByRole: draft.issuedByRole || existing?.issued_by_role || await h.issuerRole(env, session),
        createdAt: existing?.created_at || nowIso(),
      }, env, request) });
    }
    if (path === '/api/medical-records' && method === 'POST') {
      if (!(await canIssue(env, session))) return h.json({ ok: false, error: 'Lékařské záznamy vystavují lékaři (od nastavené hodnosti výš) a vedení.' }, 403);
      const draft = await readDraft(env, session, input, { strict: true });
      if (draft.error) return h.json({ ok: false, error: draft.error }, 400);
      const at = nowIso();
      if (input.id) {
        const row = await load(input.id);
        if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
        if (!mayChange(row)) return h.json({ ok: false, error: 'Opravit záznam může ten, kdo ho vystavil, nebo vedení.' }, 403);
        if (row.cancelled_at) return h.json({ ok: false, error: 'Zrušený záznam už opravit nejde.' }, 400);
        await env.DB.prepare('UPDATE medical_records SET kind = ?2, patient_name = ?3, patient_birth = ?4, department_id = ?5, department_name = ?6, fields_json = ?7, issued_by_role = ?8, updated_at = ?9, edited_at = ?9, edited_by_name = ?10 WHERE id = ?1')
          .bind(row.id, draft.kind, draft.patientName, draft.patientBirth || null, draft.departmentId || null, draft.departmentName || null, JSON.stringify(draft.fields), draft.issuedByRole || row.issued_by_role || null, at, session.displayName || null).run();
        await h.logActivity(env, session, 'medical_record.edit', `${row.number} — ${draft.patientName}`, { id: row.id });
        return h.json({ ok: true, id: row.id, number: row.number, code: row.code, publicUrl: publicUrl(env, row.public_token, request) });
      }
      const year = h.pragueDate().slice(0, 4);
      const id = crypto.randomUUID();
      const token = randomHex(18);
      const name = await h.issuerName(env, session);
      const role = draft.issuedByRole || await h.issuerRole(env, session) || null;
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM medical_records WHERE number LIKE ?1').bind(`SAMS-LZ-${year}-%`).first();
        const number = `SAMS-LZ-${year}-${String((count?.n || 0) + 1 + attempt).padStart(3, '0')}`;
        const code = newCode();
        try {
          await env.DB.prepare(`INSERT INTO medical_records (id, number, code, public_token, kind, patient_name, patient_birth, department_id, department_name, fields_json,
              issued_by_id, issued_by_name, issued_by_role, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?14)`)
            .bind(id, number, code, token, draft.kind, draft.patientName, draft.patientBirth || null, draft.departmentId || null, draft.departmentName || null,
              JSON.stringify(draft.fields), String(session.sub), name, role, at).run();
        } catch (error) {
          if (/UNIQUE/i.test(String(error?.message || error))) continue; // the number or the ID was just taken; try the next one
          throw error;
        }
        await h.logActivity(env, session, 'medical_record.issue', `${number} — ${MEDICAL_RECORD_KINDS[draft.kind].label} (${draft.patientName})`, { id });
        return h.json({ ok: true, id, number, code, publicUrl: publicUrl(env, token, request) });
      }
      return h.json({ ok: false, error: 'Záznam se nepodařilo uložit, zkus to prosím znovu.' }, 500);
    }
    if (path === '/api/medical-records/cancel' && method === 'POST') {
      const row = await load(input.id);
      if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
      if (!mayChange(row)) return h.json({ ok: false, error: 'Zrušit záznam může ten, kdo ho vystavil, nebo vedení.' }, 403);
      if (row.cancelled_at) return h.json({ ok: false, error: 'Záznam už je zrušený.' }, 400);
      await env.DB.prepare('UPDATE medical_records SET cancelled_at = ?2, cancelled_by_name = ?3, cancel_reason = ?4, updated_at = ?2 WHERE id = ?1')
        .bind(row.id, nowIso(), session.displayName || null, line(input.reason, 300) || null).run();
      await h.logActivity(env, session, 'medical_record.cancel', `${row.number} — ${row.patient_name}`, { id: row.id });
      return h.json({ ok: true });
    }
    if (path === '/api/medical-records' && method === 'DELETE') {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Záznam může smazat jen super admin. Můžeš ho zrušit.' }, 403);
      const row = await load(input.id);
      if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
      await env.DB.prepare('DELETE FROM medical_records WHERE id = ?1').bind(row.id).run();
      await h.logActivity(env, session, 'medical_record.delete', `${row.number} — ${row.patient_name}`, { id: row.id });
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  // ---------- public ----------
  const assetHead = (site) => `<link rel="stylesheet" href="/contract.css?v=${site.assetVersion()}"><script src="/contract.js?v=${site.assetVersion()}" defer></script>`;
  async function lookupPage(request, env, url) {
    const site = h.publicSite();
    const code = String(url.searchParams.get('kod') || '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 12);
    let error = '';
    if (code) {
      if (await h.rateLimited(env, 'LOGIN_LIMITER', `public-record:${request.headers.get('CF-Connecting-IP') || 'unknown'}`)) error = 'Hledáte příliš často. Zkuste to prosím za chvíli.';
      else if (!CODE_RE.test(code)) error = 'ID záznamu má tvar ABCD-1234.';
      else {
        const row = env.DB ? await env.DB.prepare('SELECT public_token FROM medical_records WHERE code = ?1').bind(code).first() : null;
        if (row) return new Response(null, { status: 303, headers: { Location: `/zaznam/${row.public_token}`, 'Cache-Control': 'no-store' } });
        error = 'Záznam s tímto ID jsme nenašli. Zkontrolujte prosím, že jste ho opsali správně.';
      }
    }
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Pro pacienty</p><h1>Lékařské záznamy</h1><p class="ph-lead">Operační protokol, propouštěcí zprávu, lékařskou zprávu nebo potvrzení o pracovní neschopnosti otevřete na odkazu, který jste dostali od lékaře — nebo ho najděte podle ID záznamu.</p></div></section>
<section class="ph-section"><div class="ph-wrap ph-narrow">
  <form method="get" action="/zaznam" class="ph-card ph-form ph-inline-form ph-lookup">
    <p><b>Máte ID záznamu?</b> Najdete ho v patičce dokumentu nebo vám ho sdělil lékař.</p>
    <label class="ph-field"><span>ID záznamu</span><input name="kod" required maxlength="12" placeholder="ABCD-1234" autocapitalize="characters" autocomplete="off" value="${esc(code)}"></label>
    <button class="ph-btn" type="submit">Zobrazit záznam</button>
  </form>
  ${error ? `<div class="ph-error" role="alert">${esc(error)}</div>` : ''}
  <p class="ph-small ph-muted">Záznam vidí každý, kdo zná jeho odkaz nebo ID. Nesdílejte je s nikým, komu nechcete svůj záznam ukázat.</p>
</div></section>`;
    return site.shell(env, { title: 'Lékařské záznamy', status: code && error ? 404 : 200, body });
  }

  async function publicPage(request, env, token) {
    const site = h.publicSite();
    const missing = () => site.shell(env, { title: 'Záznam nenalezen', status: 404, body: '<section class="ph-section ph-wrap ph-narrow"><h1>Záznam nenalezen</h1><p>Odkaz je neplatný nebo záznam už neexistuje. Záznam můžete zkusit najít podle jeho ID na stránce <a href="/zaznam">Lékařské záznamy</a>.</p></section>' });
    if (!env.DB || !TOKEN_RE.test(token)) return missing();
    const row = await env.DB.prepare('SELECT * FROM medical_records WHERE public_token = ?1').bind(token).first();
    if (!row) return missing();
    const r = view(row, env, request);
    const state = r.cancelledAt
      ? ['rejected', 'Záznam byl zrušen', `Zrušen ${h.czDateLong(h.pragueDate(new Date(r.cancelledAt)))}${r.cancelReason ? ` — ${r.cancelReason}` : ''}.`]
      : ['accepted', 'Platný záznam', `Vystavil/a ${r.issuedByName} dne ${h.czDateLong(h.pragueDate(new Date(r.createdAt)))}.`];
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Lékařský záznam č. ${esc(r.number)}</p><h1>${esc(r.kindLabel)}</h1><p class="ph-lead">Pacient: ${esc(r.patientName)}${r.departmentName ? ` · ${esc(r.departmentName)}` : ''}</p></div></section>
<section class="ph-section ph-medrec-doc"><div class="ph-wrap">
  <div class="ph-card ph-contract-state"><span class="ph-pill s-${state[0]}">${esc(state[1])}</span><span>${esc(state[2])}</span></div>
  <div class="ct-sheet-wrap">${sheetHtml(r, env, request)}</div>
  <p class="ph-small ph-contract-note">Záznam je veden elektronicky v systému San Andreas Medical Services; tento odkaz slouží i k ověření jeho pravosti. ID záznamu: <b>${esc(r.code)}</b>.</p>
</div></section>`;
    return site.shell(env, { title: `${r.kindLabel} ${r.number}`, body, head: assetHead(site) });
  }

  return { route, publicPage, lookupPage, canIssue };
}

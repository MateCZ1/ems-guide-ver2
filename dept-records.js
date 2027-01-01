// Záznamy oddělení: records that belong to one department (Psychologický
// posudek, …). The Chief (or a deputy with the "records" right) designs the
// kinds of records — their name, number prefix and form — and the members write
// them; each record keeps a copy of the form it was written with.
//   • who writes: every member, or only the ranks the Chief picked,
//   • who reads: the whole department, or only the author and the leaders,
//   • internal by default; the leaders publish one on a link (/dokument/<token>),
//   • a price (optional or required, the Chief decides) goes to Finance as
//     income "Příjmy oddělení",
//   • a super admin may give a kind of record a bonus — $ per record for its
//     author, counted in the bonus calculation like call reports (duty.js).
import { nextDocNumber } from './doc-numbers.js';

const TOKEN_RE = /^[a-f0-9]{36}$/;
const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;
// tiles / multi: options picked by clicking (one / several); heading: splits the form and the sheet into parts
const FIELD_TYPES = { text: 'Krátký text', textarea: 'Delší text', choice: 'Výběr z možností', tiles: 'Dlaždice (jedna možnost)', multi: 'Dlaždice (více možností)', date: 'Datum', yesno: 'Ano / ne', number: 'Číslo', person: 'Zaměstnanec', registry: 'Kartotéka — identifikátor (např. číslo čipu)', validity: 'Platnost (např. 6 měsíců)', heading: 'Nadpis části' };
const OPTION_TYPES = ['choice', 'tiles', 'multi', 'validity'];
// a validity option like "6 měsíců" / "1 rok" / "2 týdny"; anything else ("Do kontroly") has no end date
const VALIDITY_RE = /(\d+)\s*(týd|tyd|den|dn|měs|mes|rok|let)/i;
const VISIBILITY = ['department', 'author'];
const PRICE_MODES = ['off', 'optional', 'required'];
const REGISTRY_RE = /^[A-Z0-9]{3,40}$/;
const registryKey = (value) => String(value ?? '').toUpperCase().replace(/[\s.-]/g, '').slice(0, 60);
const MAX_FIELDS = 60; // checklists (e.g. a K9 intake exam) need more than a plain report
const BONUS_MAX = 1_000_000;

export function createDeptRecords(h) {
  const esc = h.escapeHtml;
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const text = (value, max) => String(value ?? '').replace(/\r/g, '').trim().slice(0, max);
  const randomHex = (bytes) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const siteBase = (env, request) => String(env.SITE_URL || '').trim().replace(/\/+$/, '') || (request ? new URL(request.url).origin : '');
  const publicUrl = (env, token, request) => (token ? `${siteBase(env, request)}/dokument/${token}` : '');
  const parse = (json, fallback) => { try { const value = JSON.parse(json || ''); return value && typeof value === 'object' ? value : fallback; } catch { return fallback; } };
  const notFound = () => h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
  // potvrzení z psychotestů: two fixed kinds, written only by psych-tests.js
  const locked = (typeId) => String(typeId || '').startsWith('psytest-');
  const lockedError = () => h.json({ ok: false, error: 'Potvrzení z psychotestu vzniká jen vyhodnocením testu a nejde upravit. Můžeš ho zrušit.' }, 400);

  // ---------- the form a Chief designs ----------
  function cleanFields(raw) {
    const seen = new Set();
    let registry = false; // one identifier per form — records are grouped by it in the registry
    return (Array.isArray(raw) ? raw : []).slice(0, MAX_FIELDS).map((f) => {
      if (!f || typeof f !== 'object' || !FIELD_TYPES[f.type]) return null;
      const label = line(f.label, 80);
      if (!label) return null;
      if (f.type === 'registry') { if (registry) f = { ...f, type: 'text' }; registry = true; }
      let id = /^[a-z0-9]{4,12}$/.test(String(f.id || '')) ? String(f.id) : randomHex(4);
      while (seen.has(id)) id = randomHex(4);
      seen.add(id);
      const field = { id, type: f.type, label, required: f.type !== 'heading' && f.required === true };
      if (f.type === 'person' && f.onlyDept === true) field.onlyDept = true; // pick only from the department's members
      const help = line(f.help, 160);
      if (help) field.help = help;
      if (OPTION_TYPES.includes(f.type)) {
        field.options = [...new Set((Array.isArray(f.options) ? f.options : String(f.options || '').split('\n')).map((o) => line(o, 60)).filter(Boolean))].slice(0, f.type === 'choice' ? 20 : 30);
        if (!field.options.length) return null;
      }
      return field;
    }).filter(Boolean);
  }
  const typeView = (row, extra = {}) => ({
    id: row.id, departmentId: row.department_id, name: row.name, prefix: row.prefix, subjectLabel: row.subject_label || '',
    fields: parse(row.fields_json, []), writeRanks: row.write_ranks ? parse(row.write_ranks, []) : null, visibility: row.visibility,
    priceMode: row.price_mode, bonusAmount: Number(row.bonus_amount || 0), archived: Boolean(row.archived), updatedAt: row.updated_at, ...extra,
  });

  // ---------- who may do what in a department ----------
  async function access(env, session, departmentId) {
    if (!departmentId || !(await h.canViewDepartment(env, session, departmentId))) return null;
    const [manage, scope, member] = await Promise.all([
      h.canDepartment(env, session, departmentId, 'records'),
      h.rankScope(env, session, departmentId),
      env.DB.prepare('SELECT rm.tag, rm.number FROM roster_member_departments d JOIN roster_members rm ON rm.discord_id = d.discord_id AND rm.active = 1 WHERE d.discord_id = ?1 AND d.department_id = ?2').bind(session.sub, departmentId).first(),
    ]);
    const admin = h.isAdmin(session);
    return {
      manage, admin,
      member: Boolean(member) || admin,
      callsign: member ? `${member.tag}-${member.number}` : '',
      canWrite: (type) => !type.archived && (manage || (Boolean(member) && h.rankAllows(scope, type.write_ranks))),
      canRead: (type, row) => manage || type.visibility === 'department' || String(row.author_id) === String(session.sub),
    };
  }
  const loadType = (env, id) => env.DB.prepare('SELECT * FROM dept_record_types WHERE id = ?1').bind(String(id || '')).first();
  const loadRecord = (env, id) => env.DB.prepare('SELECT * FROM dept_records WHERE id = ?1').bind(String(id || '')).first();

  // ---------- the answers, checked against the form ----------
  async function readValues(env, fields, raw, { strict, departmentId = '', previous = {} }) {
    const input = raw && typeof raw === 'object' ? raw : {};
    const values = {};
    const people = fields.filter((f) => f.type === 'person').map((f) => String(input[f.id]?.id ?? input[f.id] ?? '')).filter(Boolean);
    const byId = new Map();
    const members = new Set();
    if (people.length) {
      const marks = people.map((_, i) => `?${i + 2}`).join(', ');
      const { results } = await env.DB.prepare(`SELECT m.discord_id, m.tag, m.number, m.full_name, d.department_id AS member FROM roster_members m
        LEFT JOIN roster_member_departments d ON d.discord_id = m.discord_id AND d.department_id = ?1 WHERE m.active = 1 AND m.discord_id IN (${marks})`).bind(departmentId, ...people).all();
      for (const row of results || []) {
        byId.set(String(row.discord_id), { id: String(row.discord_id), name: row.full_name, callsign: row.tag ? `${row.tag}-${row.number}` : '' });
        if (row.member) members.add(String(row.discord_id));
      }
    }
    for (const f of fields) {
      const v = input[f.id];
      let value = '';
      if (f.type === 'text') value = line(v, 300);
      else if (f.type === 'textarea') value = text(v, 6000);
      else if (f.type === 'choice' || f.type === 'tiles' || f.type === 'validity') value = f.options.includes(String(v ?? '')) ? String(v) : '';
      else if (f.type === 'multi') { const picked = (Array.isArray(v) ? v : []).map(String).filter((o) => f.options.includes(o)); value = picked.length ? f.options.filter((o) => picked.includes(o)) : ''; }
      else if (f.type === 'heading') continue;
      else if (f.type === 'date') value = YMD_RE.test(String(v || '')) ? String(v) : '';
      else if (f.type === 'yesno') value = ['ano', 'ne'].includes(v) ? v : '';
      else if (f.type === 'number') value = /^-?\d{1,12}([.,]\d{1,4})?$/.test(String(v ?? '').trim()) ? String(v).trim().replace(',', '.') : '';
      else if (f.type === 'person') {
        const id = String(v?.id ?? v ?? '');
        value = byId.get(id) || '';
        // a correction may keep a person who has left the department since
        if (value && f.onlyDept && !members.has(id) && String(previous[f.id]?.id || '') !== id) {
          if (strict) return { error: `Do pole „${f.label}“ jde vybrat jen člen oddělení.` };
          value = '';
        }
      }
      else if (f.type === 'registry') {
        value = registryKey(v);
        if (value && !REGISTRY_RE.test(value)) { if (strict) return { error: `„${f.label}“ může obsahovat jen písmena a číslice (3 až 40 znaků).` }; value = value.slice(0, 40); }
      }
      if (value) values[f.id] = value;
      else if (strict && f.required) return { error: `Vyplň „${f.label}“.` };
    }
    return { values };
  }

  // ---------- the sheet (the intranet and the public page show the same) ----------
  const day = (ymd) => (YMD_RE.test(String(ymd || '')) ? ymd.split('-').map(Number).reverse().map((n, i) => (i < 2 ? String(n).padStart(2, '0') : n)).join('.') : '');
  // until when a record is valid: its validity option counted from the record's first date (or its issue day)
  function validityOf(fields, values, createdAt) {
    const f = fields.find((x) => x.type === 'validity');
    const label = f && values[f.id];
    if (!label) return null;
    const from = fields.filter((x) => x.type === 'date').map((x) => values[x.id]).find((v) => YMD_RE.test(String(v || ''))) || h.pragueDate(new Date(createdAt || Date.now()));
    const m = String(label).match(VALIDITY_RE);
    if (!m) return { label, from, until: null };
    const n = Number(m[1]);
    const unit = m[2].toLowerCase();
    const d = new Date(`${from}T12:00:00Z`);
    if (unit.startsWith('m')) { const dayOfMonth = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); d.setUTCDate(Math.min(dayOfMonth, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); }
    else if (unit.startsWith('r') || unit.startsWith('l')) d.setUTCFullYear(d.getUTCFullYear() + n);
    else d.setUTCDate(d.getUTCDate() + n * (unit.startsWith('t') ? 7 : 1));
    return { label, from, until: d.toISOString().slice(0, 10) };
  }
  const paragraphs = (value) => esc(value).split(/\n{2,}/).map((block) => `<p>${block.replace(/\n/g, '<br>')}</p>`).join('');
  const empty = (label) => `<span class="mr-empty">${esc(label)}</span>`;
  const shown = (f, v) => {
    if (!v) return empty('Neuvedeno');
    if (f.type === 'date') return esc(day(v));
    if (f.type === 'person') return `${v.callsign ? `<b>${esc(v.callsign)}</b> ` : ''}${esc(v.name)}`;
    if (Array.isArray(v)) return esc(v.join(', '));
    if (f.type === 'yesno') return v === 'ano' ? 'Ano' : 'Ne';
    return esc(v);
  };
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];

  function sheetHtml(r, env, request) {
    const form = r.form || {};
    const fields = form.fields || [];
    const values = r.values || {};
    const created = new Date(r.createdAt || Date.now());
    const head = [
      ['Číslo záznamu', esc(r.number || 'přidělí se při uložení')],
      ['Datum vystavení', esc(day(h.pragueDate(created)))],
      ...(form.subjectLabel ? [[form.subjectLabel, r.subjectName ? `<b>${esc(r.subjectName)}</b>` : empty('Neuvedeno')]] : []),
      ['Oddělení', esc(r.departmentName || '')],
    ];
    // short answers go into the header grid; every longer text is its own section
    const parts = [];
    let grid = [];
    const flush = () => { if (grid.length) parts.push(`<dl class="mr-head drec-grid">${grid.join('')}</dl>`); grid = []; };
    let n = 0;
    let inPart = false; // after a heading, long texts belong to that part
    for (const f of fields) {
      if (f.type === 'heading') {
        flush();
        parts.push(`<section class="ct-art"><h2>${ROMAN[n] || n + 1}. ${esc(f.label.toLocaleUpperCase('cs'))}</h2></section>`);
        n += 1;
        inPart = true;
      } else if (f.type === 'textarea' && inPart) {
        flush();
        parts.push(`<div class="mr-item mr-block drec-sub"><h3>${esc(f.label)}</h3>${values[f.id] ? paragraphs(values[f.id]) : `<p>${empty('Neuvedeno')}</p>`}</div>`);
      } else if (f.type === 'textarea') {
        flush();
        parts.push(`<section class="ct-art"><h2>${ROMAN[n] || n + 1}. ${esc(f.label.toLocaleUpperCase('cs'))}</h2><div class="mr-item mr-block">${values[f.id] ? paragraphs(values[f.id]) : `<p>${empty('Neuvedeno')}</p>`}</div></section>`);
        n += 1;
      } else grid.push(`<div><dt>${esc(f.label)}</dt><dd>${shown(f, values[f.id])}</dd></div>`);
    }
    flush();
    if (r.price?.items?.length) parts.push(`<section class="ct-art"><h2>${ROMAN[n] || n + 1}. ÚČTOVANÉ POLOŽKY <span>(CHARGES)</span></h2>${h.agencyTreatments().priceSheetHtml({ ...r.price, agency: '' }).replace('Hradí pacient.', 'Hradí objednatel.')}</section>`);
    const cancelled = r.cancelledAt ? `Záznam zrušen dne ${day(h.pragueDate(new Date(r.cancelledAt)))}` : '';
    const closed = `${day(h.pragueDate(created))} – ${created.toLocaleTimeString('cs-CZ', { timeZone: 'Europe/Prague', hour: '2-digit', minute: '2-digit' })}`;
    return `<article class="ct-paper mr-paper drec-paper${cancelled ? ' void' : ''}" data-doc="${esc(form.name || 'Záznam')}" data-org="SAN ANDREAS MEDICAL SERVICES">
    ${cancelled ? `<div class="ct-void" role="note">${esc(cancelled.toUpperCase())}</div>` : ''}
    <div class="ct-top mr-top"><div class="ct-org">SAN ANDREAS MEDICAL SERVICES<small>Pillbox Hill Medical Center${r.departmentName ? ` · ${esc(r.departmentName)}` : ''} · Los Santos</small></div><div class="ct-num">Číslo záznamu<b>${esc(r.number || `${form.prefix || ''}-…`)}</b></div></div>
    <h1 class="ct-title">${esc(form.name || 'Záznam')}</h1>
    <div class="ct-body">
      <dl class="mr-head">${head.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`).join('')}</dl>
      ${parts.join('')}
      ${r.editedAt ? `<p class="mr-edited">Opraveno ${esc(h.czDateTime(r.editedAt))}${r.editedBy ? ` (${esc(r.editedBy)})` : ''}.</p>` : ''}
    </div>
    <div class="ct-signs mr-signs"><div class="mr-closing">
        <div><span>Vystavil/a:</span> <b>${esc(r.authorName || '')}</b>${r.authorCallsign ? `, ${esc(r.authorCallsign)}` : ''}</div>
        <div><span>Datum a čas vystavení:</span> ${esc(closed)}</div>
        <div><span>Elektronický podpis:</span> podepsáno v systému San Andreas Medical Services</div>
      </div>
      <div class="ct-sign">
        <div class="ct-line"><span class="ct-sig">${esc(h.signatureSurname(r.authorName))}</span>${h.SAMS_STAMP_SVG}</div>
        <div class="ct-who"><b>${esc(r.authorName || '')}</b><span>${esc(r.authorCallsign || r.departmentName || '')}</span></div></div>
    </div>
    <div class="mr-confidential">San Andreas Medical Services – ${esc(r.departmentName || '')}<br>Confidential Record – For Authorized Personnel Only</div>
    <div class="ct-foot"><span>Záznam č. ${esc(r.number || '')}</span><span>${r.publicToken ? `Pravost ověříte na ${esc(publicUrl(env, r.publicToken, request).replace(/^https?:\/\//, ''))}` : 'Interní záznam'}</span></div>
  </article>`;
  }

  function view(row, env, request, departmentName) {
    return {
      id: row.id, typeId: row.type_id, departmentId: row.department_id, departmentName, number: row.number, subjectName: row.subject_name,
      form: parse(row.form_json, {}), values: parse(row.values_json, {}), price: parse(row.price_json, null),
      authorId: String(row.author_id), authorName: row.author_name, authorCallsign: row.author_callsign,
      publicToken: row.public_token || '', publicUrl: publicUrl(env, row.public_token, request), publishedAt: row.published_at || null, publishedBy: row.published_by_name || '',
      createdAt: row.created_at, editedAt: row.edited_at || null, editedBy: row.edited_by_name || '',
      cancelledAt: row.cancelled_at || null, cancelledBy: row.cancelled_by_name || '', cancelReason: row.cancel_reason || '',
      bonusAmount: Number(row.bonus_amount || 0),
    };
  }
  const departmentName = async (env, id) => (await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(id).first())?.name || '';
  const searchText = (subject, values, fields, author) => h.foldText([subject, author.name, author.callsign, ...fields.filter((f) => ['text', 'choice', 'tiles', 'multi', 'registry', 'validity'].includes(f.type)).map((f) => [].concat(values[f.id] || '').join(' ')), ...fields.filter((f) => f.type === 'person').map((f) => values[f.id]?.name || '')].join(' ')).slice(0, 2000);

  // the price from the dialog → priced lines from the price list (server prices); never an agency
  async function readPrice(env, type, raw, strict, previous = null) {
    if (type.price_mode === 'off') return { price: previous }; // switched off later: a record keeps the price it had
    const priced = await h.agencyTreatments().priceFor(env, raw && typeof raw === 'object' ? { items: raw.items } : null);
    if (priced.error) return { error: priced.error };
    if (strict && type.price_mode === 'required' && !priced.price) return { error: 'Zaznamenej cenu (tlačítko „Zaznamenat cenu“ dole ve formuláři).' };
    return { price: priced.price || null };
  }
  const syncPrice = (env, row, price, deptName, typeName) => h.agencyTreatments().syncIncome(env, {
    recordId: row.id, price, patientName: row.subject_name, treatedById: row.author_id, treatedByName: row.author_name,
    treatedOn: h.pragueDate(new Date(row.created_at)), label: `${deptName} · ${typeName} ${row.number}`, category: 'dept_record',
  });

  async function insertRecord(env, session, { type, deptName, subjectName, form, values, price, search, authorName, authorCallsign, at, token = null }) {
    const year = h.pragueDate().slice(0, 4);
    const id = crypto.randomUUID();
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const number = await nextDocNumber(env, 'dept_records', `${type.prefix}-${year}-`);
      try {
        await env.DB.prepare(`INSERT INTO dept_records (id, type_id, department_id, number, subject_name, form_json, values_json, price_json, author_id, author_name, author_callsign, bonus_amount, search_text, created_at, updated_at, public_token, published_at, published_by_name)
          VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?14, ?15, ?16, ?17)`)
          .bind(id, type.id, type.department_id, number, subjectName, JSON.stringify(form), JSON.stringify(values), price ? JSON.stringify(price) : null,
            String(session.sub), authorName, authorCallsign, Number(type.bonus_amount || 0), search, at, token, token ? at : null, token ? authorName : null).run();
      } catch (error) {
        if (/UNIQUE/i.test(String(error?.message || error))) continue; // the number was just taken; try the next one
        throw error;
      }
      await syncPrice(env, { id, number, subject_name: subjectName, author_id: String(session.sub), author_name: authorName, created_at: at }, price, deptName, type.name);
      await h.logActivity(env, session, 'dept_records.create', `${number} — ${subjectName || type.name}`, { id });
      await h.dutyActivity(env, session.sub);
      return { id, number };
    }
    return null;
  }

  // a passed psych test: the certificate is published on its link right away
  async function issuePsychCertificate(env, session, { typeId, subjectName, values, price, callsign }) {
    const type = await loadType(env, typeId);
    if (!type) throw new Error(`Missing certificate type ${typeId}`);
    const fields = parse(type.fields_json, []);
    const authorName = await h.issuerName(env, session);
    const saved = await insertRecord(env, session, {
      type, deptName: await departmentName(env, type.department_id), subjectName, values, price, authorName, authorCallsign: callsign,
      form: { name: type.name, prefix: type.prefix, subjectLabel: type.subject_label, fields },
      search: searchText(subjectName, values, fields, { name: authorName, callsign }), at: nowIso(), token: randomHex(18),
    });
    if (!saved) throw new Error('Certificate number clash');
    return saved;
  }

  // ---------- intranet API ----------
  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/dept-records') && !path.startsWith('/api/admin/dept-records')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const method = request.method;
    const input = method === 'GET' ? {} : await request.json().catch(() => ({}));

    // ----- bonuses (super admin, across departments) -----
    if (path === '/api/admin/dept-records/types' && method === 'GET') {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Prémie za záznamy oddělení nastavuje super admin.' }, 403);
      const { results } = await env.DB.prepare('SELECT t.*, d.name AS department_name FROM dept_record_types t LEFT JOIN roster_departments d ON d.id = t.department_id WHERE t.archived = 0 ORDER BY d.name COLLATE NOCASE, t.sort_order, t.name COLLATE NOCASE').all();
      return h.json({ ok: true, types: (results || []).map((row) => typeView(row, { departmentName: row.department_name || '' })) });
    }
    if (path === '/api/admin/dept-records/bonus' && method === 'POST') {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Prémie za záznamy oddělení nastavuje super admin.' }, 403);
      const type = await loadType(env, input.id);
      if (!type) return h.json({ ok: false, error: 'Druh záznamu nenalezen.' }, 404);
      const amount = Math.round(Number(input.amount));
      if (!Number.isFinite(amount) || amount < 0 || amount > BONUS_MAX) return h.json({ ok: false, error: 'Zadej částku 0 až 1 000 000 $.' }, 400);
      await env.DB.prepare('UPDATE dept_record_types SET bonus_amount = ?2, updated_at = ?3 WHERE id = ?1').bind(type.id, amount, nowIso()).run();
      await h.logActivity(env, session, 'dept_records.bonus', `${type.name} (${type.prefix}): ${amount ? `$${amount} za záznam` : 'bez prémie'}`, { id: type.id });
      return h.json({ ok: true });
    }

    // ----- the list of a department -----
    if (path === '/api/dept-records' && method === 'GET') {
      const departmentId = String(url.searchParams.get('departmentId') || '');
      const can = await access(env, session, departmentId);
      if (!can) return h.json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
      const { results: typeRows } = await env.DB.prepare('SELECT * FROM dept_record_types WHERE department_id = ?1 ORDER BY archived ASC, sort_order ASC, name COLLATE NOCASE').bind(departmentId).all();
      const types = new Map((typeRows || []).map((row) => [row.id, row]));
      const typeId = String(url.searchParams.get('typeId') || '');
      const q = h.foldText(line(url.searchParams.get('q'), 80));
      const where = ['department_id = ?1']; const args = [departmentId];
      if (types.has(typeId)) { args.push(typeId); where.push(`type_id = ?${args.length}`); }
      if (url.searchParams.get('mine') === '1') { args.push(String(session.sub)); where.push(`author_id = ?${args.length}`); }
      if (q) { args.push(`%${q.replace(/[%_]/g, '')}%`, q.toUpperCase()); where.push(`(search_text LIKE ?${args.length - 1} OR UPPER(number) = ?${args.length})`); }
      const { results } = await env.DB.prepare(`SELECT id, type_id, number, subject_name, author_id, author_name, author_callsign, price_json, public_token, created_at, cancelled_at FROM dept_records WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT 300`).bind(...args).all();
      const staff = await env.DB.prepare(`SELECT m.discord_id, m.tag, m.number, m.full_name, d.department_id AS member FROM roster_members m
        LEFT JOIN roster_member_departments d ON d.discord_id = m.discord_id AND d.department_id = ?1 WHERE m.active = 1 ORDER BY m.full_name COLLATE NOCASE`).bind(departmentId).all();
      return h.json({
        ok: true, canManage: can.manage, canDelete: h.isSuperAdmin(session), me: String(session.sub),
        types: (typeRows || []).filter((row) => can.manage || !row.archived).map((row) => typeView(row, { canWrite: !locked(row.id) && can.canWrite({ ...row, archived: Boolean(row.archived) }), locked: locked(row.id), count: 0 })),
        records: (results || []).filter((row) => types.has(row.type_id) && can.canRead(types.get(row.type_id), row)).map((row) => ({
          id: row.id, typeId: row.type_id, typeName: types.get(row.type_id).name, number: row.number, subjectName: row.subject_name,
          authorName: row.author_name, authorCallsign: row.author_callsign, total: parse(row.price_json, null)?.total || 0,
          isPublic: Boolean(row.public_token), createdAt: row.created_at, cancelledAt: row.cancelled_at,
        })),
        staff: (staff.results || []).map((row) => ({ id: String(row.discord_id), name: row.full_name, callsign: row.tag ? `${row.tag}-${row.number}` : '', member: Boolean(row.member) })),
      });
    }

    // ----- the registry: records grouped by their identifier field (e.g. a chip number) -----
    if (path === '/api/dept-records/registry' && method === 'GET') {
      const departmentId = String(url.searchParams.get('departmentId') || '');
      const can = await access(env, session, departmentId);
      if (!can) return h.json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
      const { results: typeRows } = await env.DB.prepare('SELECT * FROM dept_record_types WHERE department_id = ?1').bind(departmentId).all();
      const types = new Map((typeRows || []).map((row) => [row.id, row]));
      const { results } = await env.DB.prepare('SELECT id, type_id, number, subject_name, form_json, values_json, author_id, author_name, author_callsign, created_at FROM dept_records WHERE department_id = ?1 AND cancelled_at IS NULL ORDER BY created_at DESC LIMIT 3000').bind(departmentId).all();
      const plain = (f, v) => (Array.isArray(v) ? v.join(', ') : f.type === 'yesno' ? (v === 'ano' ? 'Ano' : 'Ne') : f.type === 'date' ? day(v) : f.type === 'person' ? v.name : String(v));
      const entries = new Map();
      for (const row of results || []) {
        const type = types.get(row.type_id);
        if (!type || !can.canRead(type, row)) continue;
        const form = parse(row.form_json, {});
        const fields = form.fields || [];
        const values = parse(row.values_json, {});
        const keyField = fields.find((f) => f.type === 'registry');
        const key = keyField && values[keyField.id];
        if (!key) continue;
        let entry = entries.get(key);
        if (!entry) entries.set(key, entry = { key, keyLabel: keyField.label, subjectName: row.subject_name || '', profile: [], records: [], validity: null });
        // the newest record with a validity decides (a new certificate replaces the old one)
        if (!entry.validity) { const validity = validityOf(fields, values, row.created_at); if (validity) entry.validity = { ...validity, number: row.number, typeName: type.name, recordId: row.id }; }
        // the first part of a form (before its second heading) describes who it is about;
        // newer records win, older ones fill what the newer left out
        const firstPart = [];
        let headings = 0;
        for (const f of fields) {
          if (f.type === 'heading') { headings += 1; if (headings > 1) break; continue; }
          if (!['date', 'registry', 'textarea', 'person'].includes(f.type)) firstPart.push(f);
        }
        for (const f of firstPart) {
          if (!values[f.id] || entry.profile.some((p) => p.label === f.label)) continue;
          entry.profile.push({ label: f.label, value: plain(f, values[f.id]) });
        }
        entry.records.push({ id: row.id, number: row.number, typeName: type.name, subjectName: row.subject_name || '', authorName: row.author_name, authorCallsign: row.author_callsign, createdAt: row.created_at });
      }
      const label = [...entries.values()][0]?.keyLabel || (typeRows || []).map((row) => parse(row.fields_json, []).find((f) => f.type === 'registry')?.label).find(Boolean) || '';
      return h.json({ ok: true, keyLabel: label, entries: [...entries.values()] });
    }

    // ----- kinds of records (the Chief / a deputy with the right) -----
    if (path === '/api/dept-records/types' && method === 'POST') {
      if (locked(input.id)) return lockedError();
      const existing = input.id ? await loadType(env, input.id) : null;
      if (input.id && !existing) return h.json({ ok: false, error: 'Druh záznamu nenalezen.' }, 404);
      const departmentId = existing?.department_id || String(input.departmentId || '');
      const can = await access(env, session, departmentId);
      if (!can?.manage) return h.json({ ok: false, error: 'Druhy záznamů spravuje Chief oddělení (nebo zástupce s tímhle oprávněním).' }, 403);
      const name = line(input.name, 80);
      if (name.length < 3) return h.json({ ok: false, error: 'Napiš název záznamu (aspoň 3 znaky).' }, 400);
      const prefix = String(input.prefix || '').trim().toUpperCase();
      if (!/^[A-Z]{2,6}$/.test(prefix)) return h.json({ ok: false, error: 'Zkratka pro číslování musí mít 2–6 písmen bez diakritiky (např. PSY).' }, 400);
      if (['VJ', 'SAMS'].includes(prefix)) return h.json({ ok: false, error: 'Tahle zkratka je vyhrazená, zvol jinou.' }, 400);
      const clash = await env.DB.prepare('SELECT name FROM dept_record_types WHERE prefix = ?1 AND id != ?2').bind(prefix, existing?.id || '').first();
      if (clash) return h.json({ ok: false, error: `Zkratku ${prefix} už má záznam „${clash.name}“.` }, 400);
      if (existing && existing.prefix !== prefix && await env.DB.prepare('SELECT 1 FROM dept_records WHERE type_id = ?1 LIMIT 1').bind(existing.id).first()) {
        return h.json({ ok: false, error: 'Zkratku nejde změnit, když už jsou podle ní očíslované záznamy.' }, 400);
      }
      const fields = cleanFields(input.fields);
      if (!fields.length) return h.json({ ok: false, error: 'Přidej do formuláře aspoň jedno pole.' }, 400);
      const ranks = Array.isArray(input.writeRanks) ? JSON.stringify([...new Set(input.writeRanks.map(String))].slice(0, 50)) : null;
      const visibility = VISIBILITY.includes(input.visibility) ? input.visibility : 'department';
      const priceMode = PRICE_MODES.includes(input.priceMode) ? input.priceMode : 'off';
      const subjectLabel = line(input.subjectLabel, 60);
      const at = nowIso();
      if (existing) {
        await env.DB.prepare('UPDATE dept_record_types SET name = ?2, prefix = ?3, subject_label = ?4, fields_json = ?5, write_ranks = ?6, visibility = ?7, price_mode = ?8, updated_at = ?9 WHERE id = ?1')
          .bind(existing.id, name, prefix, subjectLabel, JSON.stringify(fields), ranks, visibility, priceMode, at).run();
        await h.logActivity(env, session, 'dept_records.type_edit', `${name} (${prefix})`, { id: existing.id });
        return h.json({ ok: true, id: existing.id });
      }
      const id = crypto.randomUUID();
      const order = await env.DB.prepare('SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM dept_record_types WHERE department_id = ?1').bind(departmentId).first();
      await env.DB.prepare(`INSERT INTO dept_record_types (id, department_id, name, prefix, subject_label, fields_json, write_ranks, visibility, price_mode, sort_order, created_by_name, created_at, updated_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?12)`)
        .bind(id, departmentId, name, prefix, subjectLabel, JSON.stringify(fields), ranks, visibility, priceMode, order?.n || 1, session.displayName || null, at).run();
      await h.logActivity(env, session, 'dept_records.type_create', `${name} (${prefix})`, { id });
      return h.json({ ok: true, id });
    }
    if (path === '/api/dept-records/types/archive' && method === 'POST') {
      if (locked(input.id)) return lockedError();
      const type = await loadType(env, input.id);
      if (!type) return h.json({ ok: false, error: 'Druh záznamu nenalezen.' }, 404);
      const can = await access(env, session, type.department_id);
      if (!can?.manage) return h.json({ ok: false, error: 'Druhy záznamů spravuje Chief oddělení.' }, 403);
      const archived = input.archived === true;
      await env.DB.prepare('UPDATE dept_record_types SET archived = ?2, updated_at = ?3 WHERE id = ?1').bind(type.id, archived ? 1 : 0, nowIso()).run();
      await h.logActivity(env, session, archived ? 'dept_records.type_archive' : 'dept_records.type_restore', `${type.name} (${type.prefix})`, { id: type.id });
      return h.json({ ok: true });
    }
    if (path === '/api/dept-records/types' && method === 'DELETE') {
      if (locked(input.id)) return lockedError();
      const type = await loadType(env, input.id);
      if (!type) return h.json({ ok: false, error: 'Druh záznamu nenalezen.' }, 404);
      const can = await access(env, session, type.department_id);
      if (!can?.manage) return h.json({ ok: false, error: 'Druhy záznamů spravuje Chief oddělení.' }, 403);
      if (await env.DB.prepare('SELECT 1 FROM dept_records WHERE type_id = ?1 LIMIT 1').bind(type.id).first()) return h.json({ ok: false, error: 'Podle tohohle druhu už jsou napsané záznamy — můžeš ho jen archivovat.' }, 400);
      await env.DB.prepare('DELETE FROM dept_record_types WHERE id = ?1').bind(type.id).run();
      await h.logActivity(env, session, 'dept_records.type_delete', `${type.name} (${type.prefix})`, { id: type.id });
      return h.json({ ok: true });
    }

    // ----- one record -----
    if (path === '/api/dept-records/detail' && method === 'GET') {
      const row = await loadRecord(env, url.searchParams.get('id'));
      if (!row) return notFound();
      const [type, can] = await Promise.all([loadType(env, row.type_id), access(env, session, row.department_id)]);
      if (!type || !can || !can.canRead(type, row)) return notFound();
      const record = view(row, env, request, await departmentName(env, row.department_id));
      const mine = String(row.author_id) === String(session.sub);
      return h.json({
        ok: true, record, html: sheetHtml(record, env, request),
        canEdit: (mine || can.manage) && !row.cancelled_at && !locked(row.type_id), canCancel: (mine || can.manage) && !row.cancelled_at,
        canPublish: can.manage && !row.cancelled_at, canDelete: h.isSuperAdmin(session),
        // the form to edit with: the current one, keeping what the record already has
        type: typeView(type),
      });
    }
    if ((path === '/api/dept-records' || path === '/api/dept-records/preview') && method === 'POST') {
      const preview = path.endsWith('/preview');
      const existing = input.id ? await loadRecord(env, input.id) : null;
      if (input.id && !existing) return notFound();
      const type = await loadType(env, existing?.type_id || input.typeId);
      if (!type) return h.json({ ok: false, error: 'Druh záznamu nenalezen.' }, 404);
      if (locked(type.id)) return lockedError();
      const can = await access(env, session, type.department_id);
      if (!can) return h.json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
      const mine = existing && String(existing.author_id) === String(session.sub);
      if (existing ? !(mine || can.manage) : !can.canWrite({ ...type, archived: Boolean(type.archived) })) {
        return h.json({ ok: false, error: existing ? 'Opravit záznam může ten, kdo ho napsal, nebo vedení oddělení.' : 'Tenhle záznam nemůžeš psát.' }, 403);
      }
      if (existing?.cancelled_at) return h.json({ ok: false, error: 'Zrušený záznam už opravit nejde.' }, 400);
      // a correction uses today's form, but nothing the record had is lost: fields dropped from
      // the form since stay on the record
      const old = existing ? parse(existing.form_json, {}) : null;
      const current = parse(type.fields_json, []);
      const fields = old ? [...current, ...(old.fields || []).filter((f) => !current.some((c) => c.id === f.id))] : current;
      const subjectLabel = type.subject_label || '';
      const subjectName = subjectLabel ? line(input.subjectName ?? existing?.subject_name, 80) : '';
      if (!preview && subjectLabel && subjectName.length < 3) return h.json({ ok: false, error: `Vyplň „${subjectLabel}“.` }, 400);
      const read = await readValues(env, fields, input.values, { strict: !preview, departmentId: type.department_id, previous: existing ? parse(existing.values_json, {}) : {} });
      if (read.error) return h.json({ ok: false, error: read.error }, 400);
      const priced = await readPrice(env, type, input.price, !preview, existing ? parse(existing.price_json, null) : null);
      if (priced.error) return h.json({ ok: false, error: priced.error }, 400);
      const deptName = await departmentName(env, type.department_id);
      const form = { name: type.name, prefix: type.prefix, subjectLabel, fields };
      const authorName = existing?.author_name || await h.issuerName(env, session);
      const authorCallsign = existing ? existing.author_callsign : can.callsign;
      if (preview) {
        return h.json({ ok: true, html: sheetHtml({ number: existing?.number || '', subjectName, form, values: read.values, price: priced.price, authorName, authorCallsign, departmentName: deptName, createdAt: existing?.created_at || nowIso() }, env, request) });
      }
      const at = nowIso();
      const search = searchText(subjectName, read.values, fields, { name: authorName, callsign: authorCallsign });
      if (existing) {
        await env.DB.prepare('UPDATE dept_records SET subject_name = ?2, form_json = ?3, values_json = ?4, price_json = ?5, search_text = ?6, updated_at = ?7, edited_at = ?7, edited_by_name = ?8 WHERE id = ?1')
          .bind(existing.id, subjectName, JSON.stringify(form), JSON.stringify(read.values), priced.price ? JSON.stringify(priced.price) : null, search, at, session.displayName || null).run();
        await syncPrice(env, { ...existing, subject_name: subjectName }, priced.price, deptName, type.name);
        await h.logActivity(env, session, 'dept_records.edit', `${existing.number} — ${subjectName || type.name}`, { id: existing.id });
        return h.json({ ok: true, id: existing.id, number: existing.number });
      }
      const saved = await insertRecord(env, session, { type, deptName, subjectName, form, values: read.values, price: priced.price, search, authorName, authorCallsign, at });
      if (!saved) return h.json({ ok: false, error: 'Záznam se nepodařilo uložit, zkus to prosím znovu.' }, 500);
      return h.json({ ok: true, id: saved.id, number: saved.number });
    }
    if (path === '/api/dept-records/publish' && method === 'POST') {
      const row = await loadRecord(env, input.id);
      if (!row) return notFound();
      const can = await access(env, session, row.department_id);
      if (!can?.manage) return h.json({ ok: false, error: 'Zveřejnit záznam může jen vedení oddělení.' }, 403);
      const on = input.public === true;
      if (on && row.cancelled_at) return h.json({ ok: false, error: 'Zrušený záznam zveřejnit nejde.' }, 400);
      const token = on ? (row.public_token || randomHex(18)) : null;
      await env.DB.prepare('UPDATE dept_records SET public_token = ?2, published_at = ?3, published_by_name = ?4, updated_at = ?5 WHERE id = ?1')
        .bind(row.id, token, on ? nowIso() : null, on ? session.displayName || null : null, nowIso()).run();
      await h.logActivity(env, session, on ? 'dept_records.publish' : 'dept_records.unpublish', `${row.number} — ${on ? 'zveřejněn odkazem' : 'odkaz zrušen'}`, { id: row.id });
      return h.json({ ok: true, publicUrl: publicUrl(env, token, request) });
    }
    if (path === '/api/dept-records/cancel' && method === 'POST') {
      const row = await loadRecord(env, input.id);
      if (!row) return notFound();
      const can = await access(env, session, row.department_id);
      if (!can || !(can.manage || String(row.author_id) === String(session.sub))) return h.json({ ok: false, error: 'Zrušit záznam může ten, kdo ho napsal, nebo vedení oddělení.' }, 403);
      if (row.cancelled_at) return h.json({ ok: false, error: 'Záznam už je zrušený.' }, 400);
      await env.DB.prepare('UPDATE dept_records SET cancelled_at = ?2, cancelled_by_name = ?3, cancel_reason = ?4, public_token = NULL, updated_at = ?2 WHERE id = ?1')
        .bind(row.id, nowIso(), session.displayName || null, line(input.reason, 300) || null).run();
      await h.agencyTreatments().releaseRecord(env, row.id);
      await h.logActivity(env, session, 'dept_records.cancel', `${row.number} — ${row.subject_name || ''}`, { id: row.id });
      return h.json({ ok: true });
    }
    if (path === '/api/dept-records' && method === 'DELETE') {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Záznam může smazat jen super admin. Můžeš ho zrušit.' }, 403);
      const row = await loadRecord(env, input.id);
      if (!row) return notFound();
      await env.DB.prepare('DELETE FROM dept_records WHERE id = ?1').bind(row.id).run();
      await h.agencyTreatments().releaseRecord(env, row.id);
      await h.logActivity(env, session, 'dept_records.delete', `${row.number} — ${row.subject_name || ''}`, { id: row.id });
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  // ---------- public (only while the leaders have it published) ----------
  // 9:00 Prague: a week before a record's validity ends (and on the day), the department hears about it.
  // Only the newest record of each registry card counts — a new certificate replaces the old one.
  async function remindExpiring(env, now) {
    if (h.pragueHour(now) !== 9) return;
    const today = h.pragueDate(now);
    const soon = h.addDaysYmd(today, 7);
    const { results } = await env.DB.prepare(`SELECT r.id, r.department_id, r.number, r.subject_name, r.form_json, r.values_json, r.created_at, t.name AS type_name
      FROM dept_records r JOIN dept_record_types t ON t.id = r.type_id
      WHERE r.cancelled_at IS NULL AND t.fields_json LIKE '%"validity"%' ORDER BY r.created_at DESC LIMIT 5000`).all();
    const seen = new Set();
    const due = [];
    for (const row of results || []) {
      const fields = parse(row.form_json, {}).fields || [];
      const values = parse(row.values_json, {});
      const keyField = fields.find((f) => f.type === 'registry');
      const key = keyField && values[keyField.id];
      const card = `${row.department_id}:${key || row.id}`;
      if (seen.has(card)) continue;
      const validity = validityOf(fields, values, row.created_at);
      if (!validity) continue;
      seen.add(card);
      if (validity.until === soon || validity.until === today) due.push({ row, validity, key, keyLabel: keyField?.label || '' });
    }
    for (const { row, validity, key, keyLabel } of due) {
      const department = await env.DB.prepare('SELECT name, discord_role_id FROM roster_departments WHERE id = ?1').bind(row.department_id).first();
      const link = `department/${row.department_id}/records/${key ? `kartoteka~${encodeURIComponent(key)}` : row.id}`;
      const when = validity.until === today ? 'končí dnes' : `končí za 7 dní (${h.czDateLong(validity.until)})`;
      const text = `⏳ ${row.type_name} ${row.number} — ${row.subject_name || 'bez jména'}${key ? ` (${keyLabel} ${key})` : ''}: platnost ${when}. Je čas na novou prohlídku.`;
      const leaders = await h.departmentLeaders(env, row.department_id, 'records');
      for (const id of leaders) await h.notify(env, id, 'record_expiring', text, link);
      const role = /^\d{5,25}$/.test(department?.discord_role_id || '') ? String(department.discord_role_id) : null;
      await h.botNotify(env, 'record_expiring', [], `${text}\n${department?.name ? `Oddělení: ${department.name}\n` : ''}${h.siteLink(env, link)}`, null,
        { send: true, roles: role ? [role] : [], users: role ? [] : leaders.slice(0, 20), everyone: null, withDefaultRole: true }, null, row.department_id);
    }
  }

  async function publicPage(request, env, token) {
    const site = h.publicSite();
    const missing = () => site.shell(env, { title: 'Dokument nenalezen', status: 404, body: '<section class="ph-section ph-wrap ph-narrow"><h1>Dokument nenalezen</h1><p>Odkaz je neplatný, nebo dokument už není zveřejněný.</p></section>' });
    if (!env.DB || !TOKEN_RE.test(token)) return missing();
    const row = await env.DB.prepare('SELECT * FROM dept_records WHERE public_token = ?1').bind(token).first();
    if (!row) return missing();
    const r = view(row, env, request, await departmentName(env, row.department_id));
    const title = r.form.name || 'Dokument';
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">${esc(r.departmentName)} · č. ${esc(r.number)}</p><h1>${esc(title)}</h1><p class="ph-lead">${r.subjectName ? `${esc(r.form.subjectLabel || 'Osoba')}: ${esc(r.subjectName)}` : ''}</p></div></section>
<section class="ph-section ph-medrec-doc"><div class="ph-wrap">
  <div class="ph-card ph-contract-state"><span class="ph-pill s-accepted">Platný dokument</span><span>Vystavil/a ${esc(r.authorName)} dne ${esc(h.czDateLong(h.pragueDate(new Date(r.createdAt))))}.</span></div>
  <div class="ct-sheet-wrap">${sheetHtml(r, env, request)}</div>
  <p class="ph-small ph-contract-note">Dokument je veden elektronicky v systému San Andreas Medical Services a byl zpřístupněn na žádost; tento odkaz slouží i k ověření jeho pravosti.</p>
</div></section>`;
    return site.shell(env, { title: `${title} ${r.number}`, body, head: `<link rel="stylesheet" href="/contract.css?v=${site.assetVersion()}"><script src="/contract.js?v=${site.assetVersion()}" defer></script><meta name="robots" content="noindex">` });
  }

  return { route, publicPage, remindExpiring, access, issuePsychCertificate, FIELD_TYPES };
}

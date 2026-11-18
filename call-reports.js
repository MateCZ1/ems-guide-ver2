// Zápisy výjezdů: a quick record of a call, written after it in about two
// minutes — mostly clicks (call-report-builder.js), the description writes itself.
//   • not the XABCDE guide's call records (call_records) — a separate thing,
//   • every EMS member writes them and picks the rest of the crew from the
//     roster; the author and each crew member get the call bonus (duty.js),
//   • the same patient written by someone else within the last 45 minutes is
//     offered as "join their crew" instead, so a call isn't counted twice,
//   • internal by default; leadership can publish one on a link (/vyjezd/<token>)
//     when someone asks for it, and take it back,
//   • the author (or leadership) corrects or cancels it; only a super admin deletes.
import { nextDocNumber } from './doc-numbers.js';
import './call-report-builder.js';

const B = globalThis.EMS_CALL_BUILDER;
const TOKEN_RE = /^[a-f0-9]{36}$/;
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const DUPLICATE_MINUTES = 45;
const JOIN_HOURS = 24;
const SEXES = ['muž', 'žena'];

const pick = (list, key) => list.find((item) => (Array.isArray(item) ? item[0] : item.key) === key);
const keysOf = (list) => list.map((item) => (Array.isArray(item) ? item[0] : item.key));
const CARE_KEYS = B.CARE.flatMap((group) => group.items.map(([key]) => key));

export function createCallReports(h) {
  const esc = h.escapeHtml;
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const text = (value, max) => String(value ?? '').replace(/\r/g, '').trim().slice(0, max);
  const randomHex = (bytes) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const siteBase = (env, request) => String(env.SITE_URL || '').trim().replace(/\/+$/, '') || (request ? new URL(request.url).origin : '');
  const publicUrl = (env, token, request) => (token ? `${siteBase(env, request)}/vyjezd/${token}` : '');
  const parse = (json, fallback) => { try { const value = JSON.parse(json || ''); return value && typeof value === 'object' ? value : fallback; } catch { return fallback; } };

  // ---------- the answers, cleaned to what the form offers ----------
  const TIME_RE = /^\d{2}:\d{2}$/;
  function cleanAnswers(raw) {
    const a = raw && typeof raw === 'object' ? raw : {};
    const out = {};
    if (keysOf(B.REASONS).includes(a.reason)) out.reason = a.reason;
    if (out.reason === 'other') out.reasonOther = line(a.reasonOther, 120);
    out.survey = {};
    for (const q of B.SURVEY) if (keysOf(q.options).includes(a.survey?.[q.key])) out.survey[q.key] = a.survey[q.key];
    out.vitals = {};
    for (const [key] of B.VITALS) { const value = line(a.vitals?.[key], 12); if (value) out.vitals[key] = value; }
    out.times = {};
    for (const key of ['arrived', 'handed']) if (TIME_RE.test(String(a.times?.[key] || ''))) out.times[key] = a.times[key];
    const bleeds = keysOf(B.SURVEY.find((q) => q.key === 'x').options);
    out.injuries = (Array.isArray(a.injuries) ? a.injuries : []).slice(0, 12).filter((i) => B.allowed(i?.type, i?.part)).map((i) => ({
      type: i.type, part: i.part,
      ...(bleeds.includes(i.bleed) ? { bleed: i.bleed } : {}),
      ...(i.type === 'fracture' && i.open === true ? { open: true } : {}),
    }));
    out.care = CARE_KEYS.filter((key) => (Array.isArray(a.care) ? a.care : []).includes(key));
    const given = new Map((Array.isArray(a.meds) ? a.meds : []).filter((m) => m && typeof m === 'object').map((m) => [m.name, m]));
    out.meds = B.MEDS.filter(([name]) => given.has(name)).map(([name, dose, route]) => ({ name, dose: line(given.get(name).dose, 30) || dose, route }));
    out.medsOther = line(a.medsOther, 200);
    if (keysOf(B.OUTCOMES).includes(a.outcome)) out.outcome = a.outcome;
    if (out.outcome === 'transport' && keysOf(B.PRIORITY).includes(a.priority)) out.priority = a.priority;
    if (out.outcome !== 'deceased' && keysOf(B.HANDOVER).includes(a.handover)) out.handover = a.handover;
    return out;
  }

  async function authorOf(env, session) {
    const member = await env.DB.prepare('SELECT tag, number, full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
    if (member) return { name: await h.issuerName(env, session), callsign: member.tag ? `${member.tag}-${member.number}` : '' };
    return h.isAdmin(session) ? { name: await h.issuerName(env, session), callsign: '' } : null;
  }

  // reads and checks the form; returns { error } or the cleaned report
  async function readDraft(env, session, input, { strict }) {
    const unknown = input.patientUnknown === true;
    const patientName = unknown ? '' : line(input.patientName, 80);
    if (strict && !unknown && patientName.length < 3) return { error: 'Napiš jméno pacienta, nebo zaškrtni „neznámá osoba“.' };
    const sex = SEXES.includes(input.patientSex) ? input.patientSex : '';
    const location = line(input.location, 80);
    if (strict && !location) return { error: 'Napiš, kde se zasahovalo.' };
    const occurredAt = DATETIME_RE.test(String(input.occurredAt || '')) ? input.occurredAt : '';
    if (strict && !occurredAt) return { error: 'Vyplň datum a čas výjezdu.' };
    const answers = cleanAnswers(input.answers);
    const prior = input.id ? await env.DB.prepare('SELECT answers_json FROM call_reports WHERE id = ?1').bind(String(input.id)).first() : null;
    const before = parse(prior?.answers_json, {}) || {};
    // drugs are given (and recorded) by Paramedic and above; for EMT / Advanced EMT the
    // record keeps whatever drugs it already had (e.g. a Paramedic wrote them) and adds none
    if (h.canMeds && !(await h.canMeds(env, session))) {
      answers.meds = Array.isArray(before.meds) ? before.meds : [];
      answers.medsOther = typeof before.medsOther === 'string' ? before.medsOther : '';
    }
    // the price of the treatment (Zaznamenat cenu): not when the patient went to hospital —
    // the hospital bills it there in the medical report
    const priced = await h.agencyTreatments().priceFor(env, answers.outcome === 'transport' ? null : input.answers?.price, { recordId: input.id || '', patientName, previous: before.price || null });
    if (priced.error && strict) return { error: priced.error };
    if (priced.price) answers.price = priced.price;
    // the price is required unless the patient went to hospital (billed there in the medical report) or died
    if (strict && answers.outcome && !['transport', 'deceased'].includes(answers.outcome) && !answers.price) return { error: 'Zaznamenej cenu ošetření (tlačítko „Zaznamenat cenu“ dole v záznamu).' };
    if (strict && !answers.reason) return { error: 'Vyber, proč se jelo.' };
    if (strict && !answers.outcome) return { error: 'Vyber, jak výjezd skončil.' };
    const description = text(input.description, 4000) || B.describe({ ...answers, sex, location, occurredAt });
    const ids = [...new Set((Array.isArray(input.team) ? input.team : []).slice(0, 8).map((id) => String(id || '')).filter((id) => id && id !== String(session.sub)))];
    let team = [];
    if (ids.length) {
      const { results } = await env.DB.prepare(`SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 AND discord_id IN (${ids.map((_, i) => `?${i + 1}`).join(', ')})`).bind(...ids).all();
      const byId = new Map((results || []).map((row) => [String(row.discord_id), row]));
      team = ids.filter((id) => byId.has(id)).map((id) => { const row = byId.get(id); return { id, name: row.full_name, callsign: row.tag ? `${row.tag}-${row.number}` : '' }; });
    }
    return { patientName, sex, location, occurredAt, answers, description, note: text(input.note, 2000), team };
  }

  // ---------- the sheet (the intranet and the public page show the same) ----------
  const day = (ymd) => (h.isYmd(ymd) ? ymd.split('-').map(Number).reverse().map((n, i) => (i < 2 ? String(n).padStart(2, '0') : n)).join('.') : '');
  const dateTime = (value) => (DATETIME_RE.test(String(value || '')) ? `${day(value.slice(0, 10))} – ${value.slice(11, 16)}` : '');
  const paragraphs = (value) => esc(value).split(/\n{2,}/).map((block) => `<p>${block.replace(/\n/g, '<br>')}</p>`).join('');
  const empty = (label) => `<span class="mr-empty">${esc(label)}</span>`;
  const row = (label, value) => `<div class="mr-item mr-row"><span class="mr-label">${esc(label)}:</span> <span class="mr-value">${value}</span></div>`;

  const narrativeOf = (r) => {
    const base = { ...(r.answers || {}), sex: r.sex, location: r.location, occurredAt: r.occurredAt };
    const stored = String(r.description || '').trim();
    return !stored || stored === B.describeLegacy(base).trim() ? B.describe(base) : stored;
  };

  function sheetHtml(r, env, request) {
    const a = r.answers || {};
    const sv = a.survey || {};
    const reason = pick(B.REASONS, a.reason);
    const crew = [{ name: r.authorName, callsign: r.authorCallsign }, ...(r.team || [])];
    const triage = B.triage({ ...a, sex: r.sex });
    const times = [['Výzva', DATETIME_RE.test(String(r.occurredAt || '')) ? r.occurredAt.slice(11, 16) : ''], ['Na místě', a.times?.arrived || ''], [a.outcome === 'deceased' ? 'Konstatování smrti' : a.outcome === 'transport' ? 'Předání' : 'Ukončení', a.times?.handed || '']];
    const headerRows = [
      ['Číslo záznamu', esc(r.number || 'přidělí se při uložení')],
      ['Datum výjezdu', esc(DATETIME_RE.test(String(r.occurredAt || '')) ? day(r.occurredAt.slice(0, 10)) : '') || empty('Neuvedeno')],
      ['Časy', times.filter(([, value]) => value).map(([label, value]) => `${esc(label)} <b>${esc(value)}</b>`).join(' · ') || empty('Neuvedeny')],
      ['Místo zásahu', esc(r.location || '') || empty('Neuvedeno')],
      ['Pacient', r.patientName ? `<b>${esc(r.patientName)}</b>` : empty('Neznámá osoba')],
      ['Pohlaví', esc(r.sex || '') || empty('Nezjištěno')],
      ['Důvod výjezdu', esc(a.reason === 'other' && a.reasonOther ? a.reasonOther : reason?.label || '') || empty('Neuvedeno')],
      ['Naléhavost (triáž)', `<span class="cr-triage t-${triage}">${esc(B.TRIAGE[triage])}</span>`],
      ['Posádka', crew.map((m) => `${m.callsign ? `<b>${esc(m.callsign)}</b> ` : ''}${esc(m.name || '')}`).join('<br>')],
    ];
    const finding = (key) => { const q = B.SURVEY.find((x) => x.key === key); const o = q && pick(q.options, sv[key]); return o ? o[2].replace(/\{ý\}/g, r.sex === 'žena' ? 'á' : 'ý') : ''; };
    const injuries = (a.injuries || []).filter((i) => B.allowed(i.type, i.part)).map((i) => B.injuryFull(i));
    const surveyRows = [
      ['X', 'Masivní krvácení', finding('x')],
      ['A', 'Dýchací cesty', finding('a')],
      ['B', 'Dýchání', finding('b')],
      ['C', 'Oběh', [finding('c'), finding('skin')].filter(Boolean).join(', ')],
      ['D', 'Vědomí', finding('d')],
      ['E', 'Vyšetření celého těla', [injuries.length ? `zjištěno: ${injuries.join(', ')}` : '', finding('pain')].filter(Boolean).join('; ')],
    ];
    const survey = `<div class="mr-item mr-block"><table class="mr-table cr-survey"><tbody>${surveyRows.map(([letter, label, value]) => `<tr><th>${letter}</th><td>${esc(label)}</td><td>${value ? esc(value) : '<span class="mr-empty">Nehodnoceno</span>'}</td></tr>`).join('')}</tbody></table></div>`;
    const measured = B.VITALS.filter(([key]) => String(a.vitals?.[key] || '').trim());
    const vitals = measured.length
      ? `<div class="mr-item mr-block"><ul class="mr-vitals">${measured.map(([key, label, unit]) => `<li><span>${esc(label)}</span><b>${esc(a.vitals[key])} ${esc(unit)}</b></li>`).join('')}</ul></div>`
      : `<p>${empty('Nezaznamenány')}</p>`;
    const dx = B.diagnoses({ ...a, sex: r.sex });
    const careLines = B.careLines(a);
    const care = careLines.length ? `<div class="mr-item mr-block"><ul class="mr-dx cr-care-list">${careLines.map((line) => `<li>${esc(line.charAt(0).toUpperCase() + line.slice(1))}</li>`).join('')}</ul></div>` : '';
    const meds = [...(a.meds || []).map((m) => [m.name, m.dose, m.route]), ...String(a.medsOther || '').split(',').map((x) => x.trim()).filter(Boolean).map((name) => [name, '', ''])];
    const outcome = pick(B.OUTCOMES, a.outcome);
    const priority = pick(B.PRIORITY, a.priority);
    const handover = pick(B.HANDOVER, a.handover);
    const sections = [
      ['Primární vyšetření', 'Primary Survey – XABCDE', survey],
      ['Vitální funkce', 'Vital Signs', vitals],
      ['Pracovní diagnóza', 'Working Diagnosis', dx.length ? `<div class="mr-item mr-block"><ul class="mr-dx">${dx.map((d) => `<li><b>${esc(d.code)}</b> ${esc(d.name)}${d.note ? ` <span class="cr-dx-note">(${esc(d.note)})</span>` : ''}</li>`).join('')}</ul></div>` : `<p>${empty('Neurčena')}</p>`],
      ['Ošetření na místě', 'Interventions', `${care || `<p>${empty('Bez výkonů')}</p>`}<div class="mr-item mr-block"><span class="mr-label">Farmakoterapie:</span>${meds.length ? `<table class="mr-table"><thead><tr><th>Léčivý přípravek</th><th>Dávka</th><th>Způsob podání</th></tr></thead><tbody>${meds.map(([name, dose, route]) => `<tr><td>${esc(name)}</td><td>${esc(dose || '—')}</td><td>${esc(route || '—')}</td></tr>`).join('')}</tbody></table>` : ` ${empty('Nepodána')}`}</div>`],
      ['Průběh výjezdu', 'Narrative', `<div class="mr-item mr-block">${narrativeOf(r) ? paragraphs(narrativeOf(r)) : `<p>${empty('Neuvedeno')}</p>`}</div>${r.note ? `<div class="mr-item mr-block"><span class="mr-label">Poznámka:</span>${paragraphs(r.note)}</div>` : ''}`],
      ['Předání pacienta', 'Disposition', `${row('Výsledek výjezdu', outcome ? esc(outcome[1]) : empty('Neuvedeno'))}${a.outcome === 'transport' ? `${row('Cílové zařízení', 'Pillbox Medical Centre – urgentní příjem')}${row('Transport', priority ? esc(priority[1]) : empty('Neuvedeno'))}` : ''}${a.outcome !== 'deceased' ? row(['transport', 'police', 'fire'].includes(a.outcome) ? 'Stav při předání' : 'Stav při ukončení', handover ? esc(handover[1]) : empty('Neuvedeno')) : ''}${row(a.outcome === 'deceased' ? 'Čas konstatování smrti' : ['transport', 'police', 'fire'].includes(a.outcome) ? 'Čas předání' : 'Čas ukončení', esc(a.times?.handed || '') || empty('Neuvedeno'))}`],
      ...(a.price ? [['Účtované položky', 'Charges', h.agencyTreatments().priceSheetHtml(a.price)]] : []),
    ].map(([title, en, html], i) => `<section class="ct-art"><h2>${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i]}. ${esc(title.toLocaleUpperCase('cs'))} <span>(${esc(en.toUpperCase())})</span></h2>${html}</section>`).join('');
    const cancelled = r.cancelledAt ? `Záznam zrušen dne ${day(h.pragueDate(new Date(r.cancelledAt)))}` : '';
    const closedAt = new Date(r.createdAt || Date.now());
    const closed = `${day(h.pragueDate(closedAt))} – ${closedAt.toLocaleTimeString('cs-CZ', { timeZone: 'Europe/Prague', hour: '2-digit', minute: '2-digit' })}`;
    return `<article class="ct-paper mr-paper cr-paper${cancelled ? ' void' : ''}" data-doc="Výjezd" data-org="SAN ANDREAS MEDICAL SERVICES">
    ${cancelled ? `<div class="ct-void" role="note">${esc(cancelled.toUpperCase())}</div>` : ''}
    <div class="ct-top mr-top"><div class="ct-org">SAN ANDREAS MEDICAL SERVICES<small>Pillbox Hill Medical Center · Emergency Medical Services · Los Santos</small></div><div class="ct-num">Číslo výjezdu<b>${esc(r.number || 'SAMS-VJ-…')}</b></div></div>
    <h1 class="ct-title">Záznam o výjezdu</h1>
    <p class="ct-subtitle">Prehospital Patient Care Report</p>
    <div class="ct-body">
      <dl class="mr-head">${headerRows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`).join('')}</dl>
      ${sections}
      ${r.editedAt ? `<p class="mr-edited">Opraveno ${esc(h.czDateTime(r.editedAt))}${r.editedBy ? ` (${esc(r.editedBy)})` : ''}.</p>` : ''}
    </div>
    <div class="ct-signs mr-signs"><div class="mr-closing">
        <div><span>Vedoucí posádky / zapsal/a:</span> <b>${esc(r.authorName || '')}</b>${r.authorCallsign ? `, ${esc(r.authorCallsign)}` : ''}</div>
        <div><span>Datum a čas uzavření záznamu:</span> ${esc(closed)}</div>
        <div><span>Elektronický podpis:</span> podepsáno v systému San Andreas Medical Services</div>
      </div>
      <div class="ct-sign">
        <div class="ct-line"><span class="ct-sig">${esc(h.signatureSurname(r.authorName))}</span>${h.SAMS_STAMP_SVG}</div>
        <div class="ct-who"><b>${esc(r.authorName || '')}</b><span>${esc(r.authorCallsign || 'EMS')}</span></div></div>
    </div>
    <div class="mr-confidential">San Andreas Medical Services – Emergency Medical Services<br>Confidential Prehospital Record – For Authorized Personnel Only</div>
    <div class="ct-foot"><span>Výjezd č. ${esc(r.number || '')}</span><span>${r.publicToken ? `Pravost ověříte na ${esc(publicUrl(env, r.publicToken, request).replace(/^https?:\/\//, ''))}` : 'Interní záznam'}</span></div>
  </article>`;
  }

  // the same record as plain text, to paste into another system (no tables, no numbers or
  // signatures of ours — what the crew would write by hand). Empty parts are left out.
  function sheetText(r) {
    const a = r.answers || {};
    const sv = a.survey || {};
    const reason = pick(B.REASONS, a.reason);
    const lines = ['ZÁZNAM O VÝJEZDU', ''];
    const add = (label, value) => { if (String(value || '').trim()) lines.push(`${label}: ${String(value).trim()}`); };
    const when = DATETIME_RE.test(String(r.occurredAt || '')) ? r.occurredAt : '';
    add('Datum', when ? day(when.slice(0, 10)) : '');
    add('Časy', [when ? `výzva ${when.slice(11, 16)}` : '', a.times?.arrived ? `na místě ${a.times.arrived}` : '', a.times?.handed ? `${a.outcome === 'deceased' ? 'konstatování smrti' : 'předání / ukončení'} ${a.times.handed}` : ''].filter(Boolean).join(', '));
    add('Místo zásahu', r.location);
    add('Pacient', `${r.patientName || 'neznámá osoba'}${r.sex ? ` (${r.sex})` : ''}`);
    add('Důvod výjezdu', a.reason === 'other' && a.reasonOther ? a.reasonOther : reason?.label || '');
    add('Naléhavost', B.TRIAGE[B.triage({ ...a, sex: r.sex })]);
    add('Posádka', [{ name: r.authorName, callsign: r.authorCallsign }, ...(r.team || [])].map((m) => `${m.callsign ? `${m.callsign} ` : ''}${m.name || ''}`.trim()).filter(Boolean).join(', '));
    const finding = (key) => { const q = B.SURVEY.find((x) => x.key === key); const o = q && pick(q.options, sv[key]); return o ? o[2].replace(/\{ý\}/g, r.sex === 'žena' ? 'á' : 'ý') : ''; };
    const injuries = (a.injuries || []).filter((i) => B.allowed(i.type, i.part)).map((i) => B.injuryFull(i));
    const survey = [
      ['X – Masivní krvácení', finding('x')], ['A – Dýchací cesty', finding('a')], ['B – Dýchání', finding('b')],
      ['C – Oběh', [finding('c'), finding('skin')].filter(Boolean).join(', ')], ['D – Vědomí', finding('d')],
      ['E – Vyšetření celého těla', [injuries.length ? `zjištěno: ${injuries.join(', ')}` : '', finding('pain')].filter(Boolean).join('; ')],
    ].filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`);
    if (survey.length) lines.push('', 'PRIMÁRNÍ VYŠETŘENÍ (XABCDE)', ...survey);
    const vitals = B.VITALS.filter(([key]) => a.vitals?.[key]).map(([key, label, unit]) => `${label} ${a.vitals[key]} ${unit}`.replace(' /', '/'));
    if (vitals.length) lines.push('', 'VITÁLNÍ FUNKCE', vitals.join(', '));
    const dx = B.diagnoses({ ...a, sex: r.sex });
    if (dx.length) lines.push('', 'PRACOVNÍ DIAGNÓZA', ...dx.map((d) => `- ${d.name} (${d.code})${d.note ? ` – ${d.note}` : ''}`));
    const care = B.careLines(a).map((line) => `- ${line.charAt(0).toUpperCase()}${line.slice(1)}`);
    const meds = [...(a.meds || []).map((m) => `- ${m.name}${m.dose ? ` ${m.dose}` : ''}${m.route ? ` ${m.route}` : ''}`), ...String(a.medsOther || '').split(',').map((x) => x.trim()).filter(Boolean).map((name) => `- ${name}`)];
    if (care.length || meds.length) lines.push('', 'OŠETŘENÍ NA MÍSTĚ', ...care, ...(meds.length ? ['Léky:', ...meds] : []));
    if (narrativeOf(r) || r.note) lines.push('', 'PRŮBĚH VÝJEZDU', ...(narrativeOf(r) ? [narrativeOf(r)] : []), ...(r.note ? [`Poznámka: ${String(r.note).trim()}`] : []));
    const outcome = pick(B.OUTCOMES, a.outcome);
    const priority = pick(B.PRIORITY, a.priority);
    const handover = pick(B.HANDOVER, a.handover);
    const end = [outcome ? `Výsledek výjezdu: ${outcome[1]}` : '', a.outcome === 'transport' && priority ? `Transport: ${priority[1]}` : '', a.outcome !== 'deceased' && handover ? `Stav při předání: ${handover[1]}` : ''].filter(Boolean);
    if (end.length) lines.push('', 'PŘEDÁNÍ PACIENTA', ...end);
    lines.push('', `Zapsal/a: ${r.authorName || ''}${r.authorCallsign ? `, ${r.authorCallsign}` : ''}`);
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function view(row, env, request) {
    return {
      id: row.id, number: row.number, publicToken: row.public_token || '', publicUrl: publicUrl(env, row.public_token, request),
      patientName: row.patient_name, sex: row.patient_sex, location: row.location, occurredAt: row.occurred_at,
      reason: row.reason, reasonLabel: pick(B.REASONS, row.reason)?.label || '', outcome: row.outcome, outcomeLabel: pick(B.OUTCOMES, row.outcome)?.[1] || '',
      answers: parse(row.answers_json, {}), team: parse(row.team_json, []), description: row.description, note: row.note,
      authorId: row.author_id, authorName: row.author_name, authorCallsign: row.author_callsign,
      createdAt: row.created_at, editedAt: row.edited_at || null, editedBy: row.edited_by_name || '',
      publishedAt: row.published_at || null, publishedBy: row.published_by_name || '',
      cancelledAt: row.cancelled_at || null, cancelledBy: row.cancelled_by_name || '', cancelReason: row.cancel_reason || '',
    };
  }
  const searchText = (d, author) => h.foldText([d.patientName, d.location, author.name, author.callsign, ...d.team.flatMap((m) => [m.name, m.callsign])].join(' '));
  const inCrew = (row, id) => String(row.author_id) === String(id) || parse(row.team_json, []).some((m) => String(m.id) === String(id));

  // ---------- intranet API ----------
  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/call-reports')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const method = request.method;
    const input = method === 'GET' ? {} : await request.json().catch(() => ({}));
    const admin = h.isAdmin(session);
    const load = async (id) => env.DB.prepare('SELECT * FROM call_reports WHERE id = ?1').bind(String(id || '')).first();
    const mayChange = (row) => admin || String(row.author_id) === String(session.sub);

    if (path === '/api/call-reports' && method === 'GET') {
      const q = h.foldText(line(url.searchParams.get('q'), 80));
      const mine = url.searchParams.get('mine') === '1';
      const where = []; const args = [];
      if (q) { args.push(`%${q.replace(/[%_]/g, '')}%`, q.toUpperCase()); where.push(`(search_text LIKE ?${args.length - 1} OR number LIKE ?${args.length - 1} OR UPPER(number) = ?${args.length})`); }
      if (mine) { args.push(String(session.sub), `%"id":"${String(session.sub)}"%`); where.push(`(author_id = ?${args.length - 1} OR team_json LIKE ?${args.length})`); }
      const [{ results }, author, staff, places] = await Promise.all([
        env.DB.prepare(`SELECT * FROM call_reports ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT 200`).bind(...args).all(),
        authorOf(env, session),
        env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY full_name COLLATE NOCASE').all(),
        env.DB.prepare('SELECT location, COUNT(*) AS n FROM call_reports WHERE cancelled_at IS NULL AND location != \'\' GROUP BY location ORDER BY MAX(created_at) DESC LIMIT 30').all(),
      ]);
      return h.json({
        ok: true, canWrite: Boolean(author), isAdmin: admin, canDelete: h.isSuperAdmin(session), me: String(session.sub), author,
        reports: (results || []).map((row) => { const r = view(row, env, request); return { id: r.id, number: r.number, patientName: r.patientName, location: r.location, occurredAt: r.occurredAt, reasonLabel: r.reasonLabel, outcome: r.outcome, outcomeLabel: r.outcomeLabel, authorName: r.authorName, authorCallsign: r.authorCallsign, crew: 1 + r.team.length, isPublic: Boolean(r.publicToken), createdAt: r.createdAt, cancelledAt: r.cancelledAt }; }),
        staff: (staff.results || []).filter((row) => String(row.discord_id) !== String(session.sub)).map((row) => ({ discordId: String(row.discord_id), name: row.full_name, callsign: row.tag ? `${row.tag}-${row.number}` : '' })),
        places: (places.results || []).map((row) => row.location),
      });
    }
    if (path === '/api/call-reports/detail' && method === 'GET') {
      const row = await load(url.searchParams.get('id'));
      if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
      const record = view(row, env, request);
      const { results: reports } = await env.DB.prepare('SELECT id, number, kind, cancelled_at FROM medical_records WHERE call_report_id = ?1 ORDER BY created_at ASC').bind(row.id).all().catch(() => ({ results: [] }));
      return h.json({ ok: true, record, medicalRecords: (reports || []).map((r) => ({ id: r.id, number: r.number, cancelled: Boolean(r.cancelled_at) })), bonusExcluded: Boolean(row.bonus_excluded), html: sheetHtml(record, env, request), text: sheetText(record), canEdit: mayChange(row) && !row.cancelled_at, canCancel: mayChange(row) && !row.cancelled_at, canDelete: h.isSuperAdmin(session), canPublish: admin && !row.cancelled_at });
    }
    if (path === '/api/call-reports/preview' && method === 'POST') {
      const author = await authorOf(env, session);
      if (!author) return h.json({ ok: false, error: 'Výjezd zapisuje člen EMS.' }, 403);
      const draft = await readDraft(env, session, input, { strict: false });
      if (draft.error) return h.json({ ok: false, error: draft.error }, 400);
      const existing = input.id ? await load(input.id) : null;
      const shown = { ...draft, number: existing?.number || '', authorName: existing?.author_name || author.name, authorCallsign: existing ? existing.author_callsign : author.callsign, createdAt: existing?.created_at || nowIso() };
      // text = "Kopírovat jako text" straight from the form, without saving the call
      return h.json({ ok: true, html: sheetHtml(shown, env, request), text: sheetText(shown) });
    }
    if (path === '/api/call-reports' && method === 'POST') {
      const author = await authorOf(env, session);
      if (!author) return h.json({ ok: false, error: 'Výjezd zapisuje člen EMS s volačkou.' }, 403);
      const draft = await readDraft(env, session, input, { strict: true });
      if (draft.error) return h.json({ ok: false, error: draft.error }, 400);
      const at = nowIso();
      if (input.id) {
        const row = await load(input.id);
        if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
        if (!mayChange(row)) return h.json({ ok: false, error: 'Opravit záznam může ten, kdo ho zapsal, nebo vedení.' }, 403);
        if (row.cancelled_at) return h.json({ ok: false, error: 'Zrušený záznam už opravit nejde.' }, 400);
        // leadership correcting someone else's record keeps the author out of the crew list
        const team = draft.team.filter((m) => String(m.id) !== String(row.author_id));
        await env.DB.prepare(`UPDATE call_reports SET patient_name = ?2, patient_sex = ?3, location = ?4, occurred_at = ?5, reason = ?6, outcome = ?7, answers_json = ?8, team_json = ?9,
            description = ?10, note = ?11, search_text = ?12, updated_at = ?13, edited_at = ?13, edited_by_name = ?14 WHERE id = ?1`)
          .bind(row.id, draft.patientName, draft.sex, draft.location, draft.occurredAt, draft.answers.reason, draft.answers.outcome, JSON.stringify(draft.answers), JSON.stringify(team),
            draft.description, draft.note, searchText({ ...draft, team }, { name: row.author_name, callsign: row.author_callsign }), at, session.displayName || null).run();
        await h.agencyTreatments().syncRecordPrice(env, { recordId: row.id, source: 'call', price: draft.answers.price, patientName: draft.patientName, treatedById: row.author_id, treatedByName: row.author_name, treatedOn: draft.occurredAt.slice(0, 10), label: `Výjezd ${row.number}` });
        await h.logActivity(env, session, 'call_report.edit', `${row.number} — ${draft.patientName || 'neznámá osoba'}`, { id: row.id });
        return h.json({ ok: true, id: row.id, number: row.number });
      }
      // someone else may have written this call a moment ago — offer to join their crew instead
      if (draft.patientName && input.force !== true) {
        const since = new Date(Date.now() - DUPLICATE_MINUTES * 60_000).toISOString();
        const { results } = await env.DB.prepare('SELECT * FROM call_reports WHERE cancelled_at IS NULL AND created_at >= ?1 ORDER BY created_at DESC').bind(since).all();
        const same = (results || []).find((row) => h.foldText(row.patient_name) === h.foldText(draft.patientName));
        if (same) return h.json({ ok: false, duplicate: { id: same.id, number: same.number, authorName: same.author_name, authorCallsign: same.author_callsign, createdAt: same.created_at, mine: String(same.author_id) === String(session.sub), inCrew: inCrew(same, session.sub) } }, 409);
      }
      const year = h.pragueDate().slice(0, 4);
      const id = crypto.randomUUID();
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const number = await nextDocNumber(env, 'call_reports', `SAMS-VJ-${year}-`);
        try {
          await env.DB.prepare(`INSERT INTO call_reports (id, number, patient_name, patient_sex, location, occurred_at, reason, outcome, answers_json, team_json, description, note,
              author_id, author_name, author_callsign, search_text, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?17)`)
            .bind(id, number, draft.patientName, draft.sex, draft.location, draft.occurredAt, draft.answers.reason, draft.answers.outcome, JSON.stringify(draft.answers), JSON.stringify(draft.team),
              draft.description, draft.note, String(session.sub), author.name, author.callsign, searchText(draft, author), at).run();
        } catch (error) {
          if (/UNIQUE/i.test(String(error?.message || error))) continue; // the number was just taken; try the next one
          throw error;
        }
        await h.agencyTreatments().syncRecordPrice(env, { recordId: id, source: 'call', price: draft.answers.price, patientName: draft.patientName, treatedById: session.sub, treatedByName: author.name, treatedOn: draft.occurredAt.slice(0, 10), label: `Výjezd ${number}` });
        await h.logActivity(env, session, 'call_report.create', `${number} — ${draft.patientName || 'neznámá osoba'} (${pick(B.REASONS, draft.answers.reason)?.label || ''})`, { id });
        await h.dutyActivity(env, session.sub); // writing a call = still on duty
        return h.json({ ok: true, id, number });
      }
      return h.json({ ok: false, error: 'Záznam se nepodařilo uložit, zkus to prosím znovu.' }, 500);
    }
    if (path === '/api/call-reports/join' && method === 'POST') {
      const row = await load(input.id);
      if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
      if (row.cancelled_at) return h.json({ ok: false, error: 'Záznam je zrušený.' }, 400);
      if (inCrew(row, session.sub)) return h.json({ ok: true, already: true });
      if (Date.now() - Date.parse(row.created_at) > JOIN_HOURS * 3_600_000) return h.json({ ok: false, error: 'K výjezdu staršímu než 24 hodin se přidat nejde — požádej toho, kdo ho zapsal, ať tě doplní.' }, 400);
      const member = await env.DB.prepare('SELECT tag, number, full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
      if (!member) return h.json({ ok: false, error: 'Do posádky se přidá jen člen EMS.' }, 403);
      const team = [...parse(row.team_json, []), { id: String(session.sub), name: member.full_name, callsign: member.tag ? `${member.tag}-${member.number}` : '' }].slice(0, 9);
      await env.DB.prepare('UPDATE call_reports SET team_json = ?2, search_text = ?3, updated_at = ?4 WHERE id = ?1')
        .bind(row.id, JSON.stringify(team), searchText({ patientName: row.patient_name, location: row.location, team }, { name: row.author_name, callsign: row.author_callsign }), nowIso()).run();
      await h.logActivity(env, session, 'call_report.join', `${row.number} — přidal/a se do posádky`, { id: row.id });
      return h.json({ ok: true });
    }
    if (path === '/api/call-reports/publish' && method === 'POST') {
      if (!admin) return h.json({ ok: false, error: 'Zveřejnit záznam může jen vedení.' }, 403);
      const row = await load(input.id);
      if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
      const on = input.public === true;
      if (on && row.cancelled_at) return h.json({ ok: false, error: 'Zrušený záznam zveřejnit nejde.' }, 400);
      // a new token each time — a link handed out before stops working once it's taken back
      const token = on ? (row.public_token || randomHex(18)) : null;
      await env.DB.prepare('UPDATE call_reports SET public_token = ?2, published_at = ?3, published_by_name = ?4, updated_at = ?5 WHERE id = ?1')
        .bind(row.id, token, on ? nowIso() : null, on ? session.displayName || null : null, nowIso()).run();
      await h.logActivity(env, session, on ? 'call_report.publish' : 'call_report.unpublish', `${row.number} — ${on ? 'zveřejněn odkazem' : 'odkaz zrušen'}`, { id: row.id });
      return h.json({ ok: true, publicUrl: publicUrl(env, token, request) });
    }
    if (path === '/api/call-reports/cancel' && method === 'POST') {
      const row = await load(input.id);
      if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
      if (!mayChange(row)) return h.json({ ok: false, error: 'Zrušit záznam může ten, kdo ho zapsal, nebo vedení.' }, 403);
      if (row.cancelled_at) return h.json({ ok: false, error: 'Záznam už je zrušený.' }, 400);
      await env.DB.prepare('UPDATE call_reports SET cancelled_at = ?2, cancelled_by_name = ?3, cancel_reason = ?4, public_token = NULL, updated_at = ?2 WHERE id = ?1')
        .bind(row.id, nowIso(), session.displayName || null, line(input.reason, 300) || null).run();
      await h.agencyTreatments().releaseRecord(env, row.id);
      await h.logActivity(env, session, 'call_report.cancel', `${row.number} — ${row.patient_name || 'neznámá osoba'}`, { id: row.id });
      return h.json({ ok: true });
    }
    if (path === '/api/call-reports' && method === 'DELETE') {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Záznam může smazat jen super admin. Můžeš ho zrušit.' }, 403);
      const row = await load(input.id);
      if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
      await env.DB.prepare('DELETE FROM call_reports WHERE id = ?1').bind(row.id).run();
      await h.agencyTreatments().releaseRecord(env, row.id);
      await h.logActivity(env, session, 'call_report.delete', `${row.number} — ${row.patient_name || 'neznámá osoba'}`, { id: row.id });
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  // ---------- Historie pacienta: calls and medical records by the patient's name ----------
  // Names are compared without case and accents ("John Smith" = "john smith").
  async function patients(request, env, session, url) {
    if (!url.pathname.startsWith('/api/patients')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const json = (text, fallback) => { try { return JSON.parse(text || '') ?? fallback; } catch { return fallback; } };
    if (url.pathname === '/api/patients' && request.method === 'GET') {
      const q = h.foldText(line(url.searchParams.get('q'), 60));
      if (q.length < 2) return h.json({ ok: true, patients: [] });
      const [{ results: calls }, { results: records }] = await Promise.all([
        env.DB.prepare("SELECT patient_name, created_at FROM call_reports WHERE patient_name != '' AND cancelled_at IS NULL ORDER BY created_at DESC LIMIT 3000").all(),
        env.DB.prepare('SELECT patient_name, created_at FROM medical_records WHERE cancelled_at IS NULL ORDER BY created_at DESC LIMIT 3000').all(),
      ]);
      const by = new Map();
      const add = (row, kind) => {
        const key = h.foldText(row.patient_name).trim();
        if (!key.includes(q)) return;
        const entry = by.get(key) || { name: row.patient_name, calls: 0, records: 0, last: row.created_at };
        entry[kind] += 1;
        if (row.created_at > entry.last) entry.last = row.created_at;
        by.set(key, entry);
      };
      for (const row of calls || []) add(row, 'calls');
      for (const row of records || []) add(row, 'records');
      return h.json({ ok: true, patients: [...by.values()].sort((x, y) => String(y.last).localeCompare(String(x.last))).slice(0, 20) });
    }
    if (url.pathname === '/api/patients/history' && request.method === 'GET') {
      const name = line(url.searchParams.get('name'), 80);
      const key = h.foldText(name).trim();
      if (!key) return h.json({ ok: false, error: 'Chybí jméno pacienta.' }, 400);
      // a prefilter in SQL (case-insensitive for ASCII), the exact accent-free match below
      const like = `%${name.split(/\s+/).pop().slice(0, 3).replace(/[%_]/g, '')}%`;
      const [{ results: calls }, { results: records }] = await Promise.all([
        env.DB.prepare('SELECT id, number, patient_name, occurred_at, reason, outcome, answers_json, author_name, created_at, cancelled_at FROM call_reports WHERE patient_name LIKE ?1 ORDER BY created_at DESC LIMIT 500').bind(like).all(),
        env.DB.prepare('SELECT id, number, kind, patient_name, patient_birth, fields_json, issued_by_name, created_at, cancelled_at, call_report_id FROM medical_records WHERE patient_name LIKE ?1 ORDER BY created_at DESC LIMIT 500').bind(like).all(),
      ]);
      const same = (row) => h.foldText(row.patient_name).trim() === key;
      const KIND = { report: 'Lékařská zpráva', surgery: 'Operační protokol', discharge: 'Propouštěcí zpráva', sickleave: 'Pracovní neschopnost' };
      const items = [
        ...(calls || []).filter(same).map((row) => {
          const a = json(row.answers_json, {});
          const dx = B.diagnoses(a)[0];
          return { kind: 'call', id: row.id, number: row.number, at: row.created_at, title: `Výjezd — ${pick(B.REASONS, row.reason)?.label || 'výjezd'}`, detail: [dx ? `${dx.code} ${dx.name}` : '', pick(B.OUTCOMES, row.outcome)?.[1] || ''].filter(Boolean).join(' · '), by: row.author_name, cancelled: Boolean(row.cancelled_at) };
        }),
        ...(records || []).filter(same).map((row) => {
          const f = json(row.fields_json, {});
          const dx = f.mainDx || f.preDx;
          return { kind: 'record', id: row.id, number: row.number, at: row.created_at, title: KIND[row.kind] || 'Lékařský záznam', detail: [dx && (dx.code || dx.name) ? `${dx.code || ''} ${dx.name || ''}`.trim() : '', row.kind === 'report' && f.treatment ? `řešeno ${String(f.treatment).split(' ')[0].toLowerCase()}` : ''].filter(Boolean).join(' · '), by: row.issued_by_name, cancelled: Boolean(row.cancelled_at), callReportId: row.call_report_id || '', birth: row.patient_birth || '' };
        }),
      ].sort((x, y) => String(y.at).localeCompare(String(x.at)));
      if (!items.length) return h.json({ ok: false, error: 'O tomhle pacientovi nic nemáme.' }, 404);
      const birth = items.find((item) => item.birth)?.birth || '';
      return h.json({ ok: true, name: (records || []).find(same)?.patient_name || (calls || []).find(same)?.patient_name || name, birth, items });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  // ---------- public (only while leadership has it published) ----------
  async function publicPage(request, env, token) {
    const site = h.publicSite();
    const missing = () => site.shell(env, { title: 'Záznam nenalezen', status: 404, body: '<section class="ph-section ph-wrap ph-narrow"><h1>Záznam nenalezen</h1><p>Odkaz je neplatný, nebo záznam už není zveřejněný.</p></section>' });
    if (!env.DB || !TOKEN_RE.test(token)) return missing();
    const row = await env.DB.prepare('SELECT * FROM call_reports WHERE public_token = ?1').bind(token).first();
    if (!row) return missing();
    const r = view(row, env, request);
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Záznam o výjezdu č. ${esc(r.number)}</p><h1>Záznam o výjezdu</h1><p class="ph-lead">${r.patientName ? `Pacient: ${esc(r.patientName)} · ` : ''}${esc(dateTime(r.occurredAt))}</p></div></section>
<section class="ph-section ph-medrec-doc"><div class="ph-wrap">
  <div class="ph-card ph-contract-state"><span class="ph-pill s-accepted">Platný záznam</span><span>Zapsal/a ${esc(r.authorName)} dne ${esc(h.czDateLong(h.pragueDate(new Date(r.createdAt))))}.</span></div>
  <div class="ct-sheet-wrap">${sheetHtml(r, env, request)}</div>
  <p class="ph-small ph-contract-note">Záznam je veden elektronicky v systému San Andreas Medical Services a byl zpřístupněn na žádost; tento odkaz slouží i k ověření jeho pravosti.</p>
</div></section>`;
    return site.shell(env, { title: `Záznam o výjezdu ${r.number}`, body, head: `<link rel="stylesheet" href="/contract.css?v=${site.assetVersion()}"><script src="/contract.js?v=${site.assetVersion()}" defer></script><meta name="robots" content="noindex">` });
  }

  return { route, patients, publicPage };
}

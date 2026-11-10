// Vyúčtování pro vládu — vedení jednou za období (1 nebo 2 týdny) vykáže
// vládě, co má proplatit: materiál z ošetření složek a schválené náklady
// (vozidla, licence, ostatní). Funguje jako smlouvy:
//   • koncept: vedení vytvoří vyúčtování za období, natáhnou se nevykázané
//     položky (lze je vyřadit nebo dočíst), nic se zatím neposílá;
//   • vydání: snímek položek = verze, veřejný odkaz /vyuctovani/<token>
//     (číslo SAMS-VY-YYYY-NNN) a „e-mail“ od účetního systému (DM bota)
//     odpovědným osobám za vládu;
//   • vláda se ověří přes online ID a buď potvrdí proplacení (příjem do
//     Financí, náklady zaměstnanců → „k vyplacení“), nebo vrátí
//     s připomínkami — vedení opraví a vydá další verzi na STEJNÉM odkazu.
// Nastavení (odpovědné osoby, interval, upomínka) je v bot_config
// 'gov_settlement_settings' a kopíruje se do každého nového vyúčtování.

import { nextDocNumber } from './doc-numbers.js';

const TOKEN_RE = /^[a-f0-9]{36}$/;
const ONLINE_ID_RE = /^\d{15,21}$/;
const DEFAULT_ANCHOR = '2026-01-05'; // pondělí — období vždy pondělí–neděle, stejně jako týdny Financí a prémií
const REMINDER_HOUR = 8;            // pondělí ráno: chybí vyúčtování za uplynulý týden
export const SETTLEMENT_STATUS = { draft: 'Koncept', sent: 'Čeká na vládu', returned: 'Vráceno k opravě', paid: 'Proplaceno', cancelled: 'Zrušeno' };
const MAIL_KIND = { issued: 'Nové vyúčtování', corrected: 'Opravená verze', reminder: 'Upomínka', paid: 'Potvrzení proplacení' };
const CATEGORY_LABELS = { vehicles: 'Náklady na vozidla (opravy, tankování)', treatments: 'Materiál při ošetření složek', bonuses: 'Prémie zaměstnancům', licences: 'Licence', other: 'Ostatní náklady' };
const LOGGED_LABEL = 'Evidované náklady (neúčtují se)';

import { SYSTEM_KINDS } from './staff-expenses.js';

export function createGovSettlements(h) {
  const esc = h.escapeHtml;
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const money = (amount) => h.formatMoney(amount);
  const czRange = (from, to) => `${h.czDateLong(from)} – ${h.czDateLong(to)}`;
  const daysBetween = (a, b) => Math.round((new Date(`${b}T12:00:00Z`) - new Date(`${a}T12:00:00Z`)) / 86400000);

  // ---------- settings ----------
  // periods always start on a Monday (and so end on a Sunday)
  const mondayOf = (ymd) => h.addDaysYmd(ymd, -((new Date(`${ymd}T12:00:00Z`).getUTCDay() + 6) % 7));
  async function loadSettings(env) {
    const row = await env.DB.prepare("SELECT value FROM bot_config WHERE key = 'gov_settlement_settings'").first().catch(() => null);
    let saved = {};
    try { saved = JSON.parse(row?.value || '{}') || {}; } catch { saved = {}; }
    return {
      responsible: (Array.isArray(saved.responsible) ? saved.responsible : []).filter((item) => item && ONLINE_ID_RE.test(String(item.onlineId || ''))),
      intervalDays: saved.intervalDays === 14 ? 14 : 7,
      startsOn: mondayOf(h.isYmd(String(saved.startsOn || '')) ? saved.startsOn : DEFAULT_ANCHOR),
      reminderDays: Number.isInteger(saved.reminderDays) && saved.reminderDays >= 0 && saved.reminderDays <= 30 ? saved.reminderDays : 3,
    };
  }

  // the period grid: which period has just ended and what the next settlement should cover
  async function dueStatus(env, today = h.pragueDate()) {
    const settings = await loadSettings(env);
    const step = settings.intervalDays;
    const sinceAnchor = daysBetween(settings.startsOn, today);
    const currentStart = h.addDaysYmd(settings.startsOn, Math.floor(sinceAnchor / step) * step);
    const lastEnded = h.addDaysYmd(currentStart, -1);
    const latest = await env.DB.prepare("SELECT period_to FROM gov_settlements WHERE status != 'cancelled' ORDER BY period_to DESC LIMIT 1").first();
    const from = latest ? h.addDaysYmd(latest.period_to, 1) : h.addDaysYmd(currentStart, -step);
    const [cost, treatment] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) AS n FROM staff_expenses WHERE status = 'approved' AND settlement_id IS NULL AND spent_on <= ?1").bind(lastEnded).first(),
      env.DB.prepare("SELECT COUNT(*) AS n FROM agency_treatments WHERE status = 'recorded' AND settlement_id IS NULL AND treated_on <= ?1").bind(lastEnded).first(),
    ]);
    const waiting = (cost?.n || 0) + (treatment?.n || 0);
    const missing = from <= lastEnded && waiting > 0;
    // a new settlement: up to the end of the last finished period, or the running one when nothing has ended yet
    const suggestion = from <= lastEnded ? { from, to: lastEnded } : { from, to: h.addDaysYmd(currentStart, step - 1) };
    return { missing, waiting, from: suggestion.from, to: suggestion.to, intervalDays: step };
  }

  // ---------- items ----------
  async function kindLabels(env) {
    const kinds = await h.staffExpenses().loadKinds(env);
    return new Map([...Object.entries(SYSTEM_KINDS), ...kinds.map((kind) => [kind.key, kind.label])]);
  }
  // 'logged' = only recorded (e.g. a repair at a contracted workshop): listed for checking, never charged
  const costGroup = (row) => (row.billable === 0 ? 'logged' : row.kind === 'bonus' ? 'bonuses' : row.vehicle_label ? 'vehicles' : row.kind === 'license' ? 'licences' : 'other');

  // "Prémie zaměstnancům" is one cost per bonus period (duty.js claimFromGovernment); who gets how much
  // comes from that period's bonuses (same run = same created_at). When only the bonuses for service
  // were claimed, each person's part for service is read from the bonus reason ("služba … ($X)").
  async function bonusPeople(env, items) {
    const claims = items.filter((item) => item.group === 'bonuses' && !Array.isArray(item.people));
    if (!claims.length) return;
    const { results: runs } = await env.DB.prepare(`SELECT period_start, period_end, total, created_at, gov_expense_id FROM duty_bonus_runs
      WHERE gov_expense_id IN (${claims.map((_, i) => `?${i + 1}`).join(', ')})`).bind(...claims.map((item) => item.id)).all();
    for (const run of runs || []) {
      const item = claims.find((claim) => claim.id === run.gov_expense_id);
      const { results: rows } = await env.DB.prepare('SELECT member_name, amount, reason FROM bonuses WHERE awarded_on = ?1 AND created_at = ?2 ORDER BY member_name COLLATE NOCASE')
        .bind(run.period_end, run.created_at).all();
      const onlyService = item.amount < run.total;
      item.people = (rows || []).map((row) => {
        const parts = String(row.reason || '').replace(/^Období [^:]*:\s*/, '').split(' + ');
        if (!onlyService) return { name: row.member_name, detail: parts.join(' + '), amount: row.amount };
        const service = parts.find((part) => part.startsWith('služba')) || '';
        const amount = Number((service.match(/\(\$(\d+)\)\s*$/) || [])[1]) || 0;
        return { name: row.member_name, detail: service, amount };
      }).filter((person) => person.amount > 0);
    }
  }

  async function liveItems(env, settlementId) {
    const [{ results: costs }, { results: treatments }, labels] = await Promise.all([
      env.DB.prepare('SELECT * FROM staff_expenses WHERE settlement_id = ?1 ORDER BY spent_on, created_at').bind(settlementId).all(),
      env.DB.prepare('SELECT * FROM agency_treatments WHERE settlement_id = ?1 ORDER BY treated_on, created_at').bind(settlementId).all(),
      kindLabels(env),
    ]);
    const costItems = (costs || []).map((row) => ({
      id: row.id, group: costGroup(row), date: row.spent_on, kind: row.kind, kindLabel: labels.get(row.kind) || row.kind, vehicle: row.vehicle_label || '',
      note: row.note || '', amount: row.amount, paidBy: row.member_name || '', hospital: !row.discord_id, recordedBy: row.created_by_name || '', workshop: row.workshop || '',
    }));
    await bonusPeople(env, costItems);
    return {
      costs: costItems,
      treatments: (treatments || []).map((row) => {
        let items = [];
        try { items = JSON.parse(row.items || '[]'); } catch { items = []; }
        return { id: row.id, date: row.treated_on, agency: row.agency_label, patient: row.patient_name, badge: row.patient_badge || '', treatedBy: row.treated_by_name || '', items, total: row.total, percent: row.percent, material: row.material };
      }),
    };
  }

  function totalsOf(snapshot) {
    const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);
    const costs = snapshot.costs || [];
    const totals = {
      vehicles: sum(costs.filter((item) => item.group === 'vehicles'), (item) => item.amount),
      treatments: sum(snapshot.treatments || [], (item) => item.material),
      licences: sum(costs.filter((item) => item.group === 'licences'), (item) => item.amount),
      bonuses: sum(costs.filter((item) => item.group === 'bonuses'), (item) => item.amount),
      other: sum(costs.filter((item) => item.group === 'other'), (item) => item.amount),
    };
    totals.total = totals.vehicles + totals.treatments + totals.bonuses + totals.licences + totals.other;
    totals.logged = sum(costs.filter((item) => item.group === 'logged'), (item) => item.amount);
    return totals;
  }

  // pulls every unclaimed item up to the end of the period into the settlement
  async function claimItems(env, settlementId, periodTo) {
    const at = nowIso();
    const [costs, treatments] = await env.DB.batch([
      env.DB.prepare("UPDATE staff_expenses SET status = 'claimed', settlement_id = ?1, updated_at = ?3 WHERE status = 'approved' AND settlement_id IS NULL AND spent_on <= ?2").bind(settlementId, periodTo, at),
      env.DB.prepare("UPDATE agency_treatments SET status = 'claimed', settlement_id = ?1, updated_at = ?3 WHERE status = 'recorded' AND settlement_id IS NULL AND treated_on <= ?2").bind(settlementId, periodTo, at),
    ]);
    return (costs?.meta?.changes || 0) + (treatments?.meta?.changes || 0);
  }
  function releaseStatements(env, settlementId) {
    const at = nowIso();
    return [
      env.DB.prepare("UPDATE staff_expenses SET status = 'approved', settlement_id = NULL, updated_at = ?2 WHERE settlement_id = ?1 AND status = 'claimed'").bind(settlementId, at),
      env.DB.prepare("UPDATE agency_treatments SET status = 'recorded', settlement_id = NULL, updated_at = ?2 WHERE settlement_id = ?1 AND status = 'claimed'").bind(settlementId, at),
    ];
  }

  // ---------- the document (intranet preview + public page) ----------
  const day = (ymd) => esc(String(ymd || '').split('-').map(Number).reverse().join('. '));
  function sheetHtml(doc) {
    const { settlement: s, snapshot, totals } = doc;
    const surname = h.signatureSurname(doc.issuedByName);
    const voidLabel = s.status === 'cancelled' ? 'Vyúčtování zrušeno' : doc.superseded ? `Nahrazeno verzí ${s.version}` : '';
    const costs = snapshot.costs || [];
    const groupBy = (list, key) => list.reduce((map, item) => map.set(item[key], [...(map.get(item[key]) || []), item]), new Map());
    // who recorded it; for a cost leadership recorded on someone's behalf, also who paid
    const who = (item) => (item.hospital ? `${esc(item.recordedBy)}<small>z kasy nemocnice</small>`
      : !item.recordedBy || item.paidBy.includes(item.recordedBy) ? esc(item.paidBy || item.recordedBy) : `${esc(item.recordedBy)}<small>zaplatil/a ${esc(item.paidBy)}</small>`);
    // cls rows (headers, group rows) are kept with what follows; keep = false for ordinary rows that only need a class
    const row = (cells, cls = '', keep = Boolean(cls)) => `<div class="vy-row${cls}${keep ? ' ct-keep' : ''}">${cells.map((cell) => `<span>${cell}</span>`).join('')}</div>`;
    const vehicles = costs.filter((item) => item.group === 'vehicles');
    const licences = costs.filter((item) => item.group === 'licences');
    const others = costs.filter((item) => item.group === 'other');
    const logged = costs.filter((item) => item.group === 'logged');
    const bonuses = costs.filter((item) => item.group === 'bonuses');
    // the item's name, the workshop and the note under it
    const what = (item) => `${esc(item.kindLabel)}${item.workshop || item.note ? `<small>${[item.workshop, item.note].filter(Boolean).map(esc).join(' · ')}</small>` : ''}`;
    const sections = [];
    let numeral = 0;
    const roman = ['I', 'II', 'III', 'IV', 'V'];
    if (vehicles.length) {
      const parts = [...groupBy(vehicles, 'vehicle')].sort((a, b) => a[0].localeCompare(b[0], 'cs')).map(([vehicle, list]) => `
        <div class="vy-group ct-keep">${esc(vehicle)}</div>
        ${row(['Datum', 'Položka', 'Zapsal/a', 'Částka'], ' vy-head')}
        ${list.map((item) => row([day(item.date), what(item), who(item), money(item.amount)])).join('')}
        <div class="vy-sub"><span>Mezisoučet ${esc(vehicle)}</span><b>${money(list.reduce((t, item) => t + item.amount, 0))}</b></div>`).join('');
      sections.push(`<section class="ct-art"><h2>${roman[numeral++]}. ${CATEGORY_LABELS.vehicles}</h2>${parts}<div class="vy-sub vy-cat"><span>Celkem za vozidla</span><b>${money(totals.vehicles)}</b></div></section>`);
    }
    if ((snapshot.treatments || []).length) {
      const percents = [...new Set(snapshot.treatments.map((item) => item.percent))];
      const parts = [...groupBy(snapshot.treatments, 'agency')].sort((a, b) => a[0].localeCompare(b[0], 'cs')).map(([agency, list]) => `
        <div class="vy-group ct-keep">${esc(agency)}</div>
        ${list.map((item) => `<div class="vy-treat">
          <div class="vy-treat-head"><span>${day(item.date)}</span><b>${esc(item.patient)}${item.badge ? ` <small>(${esc(item.badge)})</small>` : ''}</b><span>ošetřil/a ${esc(item.treatedBy)}</span></div>
          ${item.items.map((part) => `<div class="vy-treat-line"><span>${esc(part.name)}${part.qty > 1 ? ` × ${part.qty}` : ''}</span><span>${money(part.price * part.qty)}</span></div>`).join('')}
          <div class="vy-treat-line vy-treat-sum"><span>Plná cena ošetření ${money(item.total)} · materiál ${item.percent} %</span><b>${money(item.material)}</b></div>
        </div>`).join('')}
        <div class="vy-sub"><span>Mezisoučet ${esc(agency)} (${list.length} ošetření)</span><b>${money(list.reduce((t, item) => t + item.material, 0))}</b></div>`).join('');
      sections.push(`<section class="ct-art"><h2>${roman[numeral++]}. ${CATEGORY_LABELS.treatments}</h2>
        <p>Složky mají ošetření zdarma; vláda proplácí spotřebovaný materiál ve výši ${percents.map((p) => `${p} %`).join(' / ')} z ceny ošetření podle ceníku SAMS. Níže je u každého ošetření rozpis úkonů s cenami.</p>
        ${parts}<div class="vy-sub vy-cat"><span>Celkem materiál za ošetření složek</span><b>${money(totals.treatments)}</b></div></section>`);
    }
    if (bonuses.length) {
      sections.push(`<section class="ct-art"><h2>${roman[numeral++]}. ${CATEGORY_LABELS.bonuses}</h2>
        <p>Prémie, které SAMS vyplácí zaměstnancům za odsloužené hodiny, vystavené lékařské zprávy a výjezdy podle schválených sazeb. Pod každým obdobím je rozpis, kolik dostane který zaměstnanec a za co.</p>
        ${bonuses.map((item) => `${row(['Konec období', 'Položka', 'Vykázal/a', 'Částka'], ' vy-head')}
          ${row([day(item.date), what(item), esc(item.recordedBy), money(item.amount)], ' vy-bonus')}
          ${(item.people || []).length ? `${item.people.map((person) => row(['', `${esc(person.name)}${person.detail ? `<small>${esc(person.detail)}</small>` : ''}`, '', money(person.amount)], ' vy-person', false)).join('')}` : ''}`).join('')}
        <div class="vy-sub vy-cat"><span>Celkem prémie zaměstnancům</span><b>${money(totals.bonuses)}</b></div></section>`);
    }
    if (licences.length) {
      sections.push(`<section class="ct-art"><h2>${roman[numeral++]}. ${CATEGORY_LABELS.licences}</h2>
        ${row(['Datum', 'Pro koho', 'Zapsal/a', 'Částka'], ' vy-head')}
        ${licences.map((item) => row([day(item.date), `${esc(item.paidBy || 'nemocnice')}<small>${esc(item.kindLabel)}${item.note ? ` · ${esc(item.note)}` : ''}</small>`, esc(item.recordedBy), money(item.amount)])).join('')}
        <div class="vy-sub vy-cat"><span>Celkem licence</span><b>${money(totals.licences)}</b></div></section>`);
    }
    if (others.length) {
      sections.push(`<section class="ct-art"><h2>${roman[numeral++]}. ${CATEGORY_LABELS.other}</h2>
        ${row(['Datum', 'Položka', 'Zapsal/a', 'Částka'], ' vy-head')}
        ${others.map((item) => row([day(item.date), what(item), who(item), money(item.amount)])).join('')}
        <div class="vy-sub vy-cat"><span>Celkem ostatní náklady</span><b>${money(totals.other)}</b></div></section>`);
    }
    if (logged.length) {
      const parts = [...groupBy(logged, 'vehicle')].sort((a, b) => a[0].localeCompare(b[0], 'cs')).map(([vehicle, list]) => `
        ${vehicle ? `<div class="vy-group ct-keep">${esc(vehicle)}</div>` : ''}
        ${row(['Datum', 'Položka', 'Zapsal/a', 'Částka'], ' vy-head')}
        ${list.map((item) => row([day(item.date), what(item), esc(item.recordedBy || item.paidBy), money(item.amount)])).join('')}`).join('');
      sections.push(`<section class="ct-art"><h2>${roman[numeral++]}. ${LOGGED_LABEL}</h2>
        <p>Tyto náklady SAMS na místě neplatí a nežádá o jejich proplacení. Uvádí je jen pro kontrolu — aby vláda mohla porovnat faktury autoservisů s tím, co bylo skutečně opraveno.</p>
        ${parts}<div class="vy-sub vy-cat"><span>Celkem evidováno (není součástí částky k proplacení)</span><b>${money(totals.logged)}</b></div></section>`);
    }
    const summary = Object.entries(CATEGORY_LABELS).filter(([key]) => totals[key] > 0)
      .map(([key, label]) => `<div class="vy-sum-line"><span>${label}</span><b>${money(totals[key])}</b></div>`).join('');
    const responsible = (s.responsible || []).map((person) => esc(person.name)).join(', ');
    const paid = s.status === 'paid' && !doc.superseded;
    return `<article class="ct-paper vy-paper${voidLabel ? ' void' : ''}" data-doc="Vyúčtování">
    ${voidLabel ? `<div class="ct-void" role="note">${esc(voidLabel.toUpperCase())}</div>` : ''}
    <div class="ct-top"><div class="ct-org">SAN ANDREAS MEDICAL SERVICES<small>Pillbox Hill Medical Center · Los Santos · licence HC-96</small></div><div class="ct-num">Číslo vyúčtování<b>${esc(s.number)}</b></div></div>
    <h1 class="ct-title">Vyúčtování nákladů k proplacení</h1>
    <p class="ct-subtitle">za období ${esc(czRange(s.periodFrom, s.periodTo))}${doc.version ? ` · verze ${doc.version}` : ' · koncept'}</p>
    <div class="ct-parties">
      <div class="ct-party"><div class="ct-role">Vystavuje</div><b>San Andreas Medical Services</b><br>se sídlem Pillbox Hill Medical Center, Los Santos<br>vystavil/a: ${esc(doc.issuedByName || '')}${doc.issuedByRole ? `, ${esc(doc.issuedByRole)}` : ''}<br><i>(dále jen „SAMS“)</i></div>
      <div class="ct-and">pro</div>
      <div class="ct-party"><div class="ct-role">Plátce</div><b>Vláda státu San Andreas</b><br>${responsible ? `odpovědné osoby: ${responsible}` : 'odpovědná osoba za vládu'}<br><i>(dále jen „vláda“)</i></div>
    </div>
    <div class="ct-body">
      <section class="ct-art"><h2>Souhrn</h2>
        <div class="vy-sum">${summary || '<div class="vy-sum-line"><span>Žádné položky</span><b>0 $</b></div>'}<div class="vy-sum-line vy-sum-total"><span>Celkem k proplacení</span><b>${money(totals.total)}</b></div></div>
        <p>SAMS žádá vládu o proplacení výše uvedené částky. Jednotlivé položky jsou rozepsané níže; náklady zaplacené zaměstnanci ze svého SAMS po proplacení vrátí zaměstnancům.</p>
      </section>
      ${sections.join('')}
    </div>
    <div class="ct-signs">
      <div class="ct-sign"><div class="ct-place">V Los Santos dne ${esc(h.czDateLong(doc.issuedOn || h.pragueDate()))}</div>
        <div class="ct-line"><span class="ct-sig">${esc(surname)}</span>${h.SAMS_STAMP_SVG}</div>
        <div class="ct-who"><b>${esc(doc.issuedByName || '')}</b><span>${esc(doc.issuedByRole || '')}<br>za SAMS</span></div></div>
      <div class="ct-sign"><div class="ct-place">${paid ? `V Los Santos dne ${esc(h.czDateLong(h.pragueDate(new Date(s.paidAt))))}` : 'Proplacení potvrzuje vláda'}</div>
        <div class="ct-line">${paid ? `<span class="ct-sig">${esc(String(s.paidName).trim().split(/\s+/).pop())}</span>` : '<span class="ct-unsigned">čeká na potvrzení</span>'}</div>
        <div class="ct-who"><b>${esc(paid ? s.paidName : '')}</b><span>za vládu státu San Andreas</span>${paid ? `<small>Proplacení potvrzeno elektronicky ${esc(h.czDateTime(s.paidAt))} · ověřeno přes online ID</small>` : ''}</div></div>
    </div>
    <div class="ct-foot"><span>Vyúčtování č. ${esc(s.number)}</span><span>Vedeno elektronicky v systému San Andreas Medical Services</span></div>
  </article>`;
  }

  const settlementView = (row) => {
    let responsible = [];
    try { responsible = JSON.parse(row.responsible || '[]'); } catch { responsible = []; }
    return {
      id: row.id, number: row.number, token: row.public_token, periodFrom: row.period_from, periodTo: row.period_to, status: row.status, statusLabel: SETTLEMENT_STATUS[row.status] || row.status,
      version: row.version, responsible, note: row.note || '', createdBy: row.created_by_name || '', createdById: row.created_by_id || '', createdAt: row.created_at,
      paidAt: row.paid_at || null, paidName: row.paid_name || '', cancelledAt: row.cancelled_at || null,
    };
  };
  const versionView = (row) => {
    let snapshot = { costs: [], treatments: [] };
    try { snapshot = JSON.parse(row.snapshot || '{}'); } catch { /* keep empty */ }
    return {
      version: row.version, issuedAt: row.issued_at, issuedById: row.issued_by_id || '', issuedBy: row.issued_by_name || '', issuedByRole: row.issued_by_role || '', total: row.total, snapshot,
      returnedAt: row.returned_at || null, returnedName: row.returned_name || '', returnNote: row.return_note || '',
    };
  };
  async function versionsOf(env, settlementId) {
    const { results } = await env.DB.prepare('SELECT * FROM gov_settlement_versions WHERE settlement_id = ?1 ORDER BY version DESC').bind(settlementId).all();
    return (results || []).map(versionView);
  }
  function publicUrl(env, token, request) {
    const base = String(env.SITE_URL || '').trim().replace(/\/+$/, '') || (request ? new URL(request.url).origin : '');
    return `${base}/vyuctovani/${token}`;
  }

  // ---------- the "e-mail" from the accounting system (a bot DM) ----------
  function mailText(s, kind, version, totals, person) {
    const subject = {
      issued: `Vyúčtování ${s.number} k proplacení`,
      corrected: `Opravené vyúčtování ${s.number} (verze ${version})`,
      reminder: `Upomínka: vyúčtování ${s.number} čeká na proplacení`,
      paid: `Potvrzení proplacení vyúčtování ${s.number}`,
    }[kind];
    const intro = {
      issued: `zasíláme vyúčtování nákladů San Andreas Medical Services za období ${czRange(s.periodFrom, s.periodTo)} k proplacení.`,
      corrected: `podle vašich připomínek jsme vyúčtování ${s.number} opravili. Zasíláme verzi ${version} — původní odkaz platí dál.`,
      reminder: `připomínáme vyúčtování ${s.number} za období ${czRange(s.periodFrom, s.periodTo)}, které stále čeká na proplacení.`,
      paid: `potvrzujeme, že proplacení vyúčtování ${s.number} bylo potvrzeno${s.paidName ? ` (${s.paidName})` : ''}. Děkujeme.`,
    }[kind];
    const lines = Object.entries(CATEGORY_LABELS).filter(([key]) => totals[key] > 0).map(([key, label]) => `> ${label}: **${money(totals[key])}**`);
    return [
      '📧 **Účetní systém SAMS**',
      `> **Od:** Účetní systém San Andreas Medical Services`,
      `> **Komu:** ${person.name || 'odpovědná osoba za vládu'}`,
      `> **Předmět:** ${subject}`,
      '',
      'Dobrý den,',
      intro,
      '',
      ...lines,
      `> **Celkem${kind === 'paid' ? ' proplaceno' : ' k proplacení'}: ${money(totals.total)}**`,
      '',
      kind === 'paid' ? 'Vyúčtování s potvrzením najdete zde.' : 'Jednotlivé položky jsou podrobně rozepsané v plném vyúčtování dostupném zde.',
      '',
      '-# Tato zpráva byla vygenerována automaticky, neodpovídejte na ni.',
    ].join('\n');
  }

  async function sendMails(env, s, kind, version, totals, request = null) {
    const url = publicUrl(env, s.token, request);
    const components = /^https:\/\//.test(url) ? [{ type: 1, components: [{ type: 2, style: 5, label: 'Otevřít vyúčtování', url }] }] : null;
    const results = [];
    for (const person of s.responsible) {
      const text = components ? mailText(s, kind, version, totals, person) : `${mailText(s, kind, version, totals, person)}\n${url}`;
      const sent = await h.sendDiscordDm(env, person.onlineId, text, components);
      results.push({ person, ok: Boolean(sent?.ok), error: sent?.ok ? null : sent?.error || 'Nedoručeno.' });
    }
    const at = nowIso();
    if (results.length) {
      await env.DB.batch(results.map((item) => env.DB.prepare('INSERT INTO gov_settlement_mails (id, settlement_id, version, kind, recipient_id, recipient_name, ok, error, sent_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)')
        .bind(crypto.randomUUID(), s.id, version, kind, item.person.onlineId, item.person.name || null, item.ok ? 1 : 0, item.error, at)));
    }
    const failed = results.filter((item) => !item.ok);
    if (failed.length) {
      const text = `📧 E-mail „${MAIL_KIND[kind]}“ k vyúčtování ${s.number} nedošel: ${failed.map((item) => `${item.person.name || item.person.onlineId} (${item.error})`).join(', ')}. Pošli odkaz ručně: ${url}`;
      await leadershipNotice(env, s, text);
    }
    return { sent: results.length - failed.length, failed: failed.map((item) => ({ name: item.person.name, error: item.error })) };
  }

  // the bell for whoever created / issued it, plus the leadership channel (if set)
  async function leadershipNotice(env, s, text) {
    const versions = await versionsOf(env, s.id);
    const people = new Set([s.createdById, ...versions.map((item) => item.issuedById)].filter(Boolean));
    for (const id of people) await h.notify(env, id, 'gov_settlement', text, 'admin/govsettlements');
    await h.botNotify(env, 'gov_settlement', [], text);
  }

  async function mailsOf(env, settlementId) {
    const { results } = await env.DB.prepare('SELECT * FROM gov_settlement_mails WHERE settlement_id = ?1 ORDER BY sent_at DESC LIMIT 60').bind(settlementId).all();
    return (results || []).map((row) => ({ version: row.version, kind: row.kind, kindLabel: MAIL_KIND[row.kind] || row.kind, name: row.recipient_name || row.recipient_id, ok: Boolean(row.ok), error: row.error || '', sentAt: row.sent_at }));
  }

  // ---------- intranet API ----------
  async function route(request, env, session, url) {
    const p = url.pathname; const m = request.method;
    if (!p.startsWith('/api/admin/gov-settlements')) return null;
    if (!h.isAdmin(session)) return h.json({ ok: false, error: 'Vyúčtování pro vládu spravuje vedení.' }, 403);
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const input = m === 'GET' ? {} : await request.json().catch(() => ({}));

    if (p === '/api/admin/gov-settlements/status' && m === 'GET') return h.json({ ok: true, ...(await dueStatus(env)) });
    if (p === '/api/admin/gov-settlements' && m === 'GET') {
      const [{ results }, settings, due] = await Promise.all([
        env.DB.prepare(`SELECT s.*, (SELECT total FROM gov_settlement_versions v WHERE v.settlement_id = s.id AND v.version = s.version) AS issued_total
          FROM gov_settlements s ORDER BY s.period_to DESC, s.created_at DESC LIMIT 200`).all(),
        loadSettings(env),
        dueStatus(env),
      ]);
      return h.json({ ok: true, settings, due, statuses: SETTLEMENT_STATUS, items: (results || []).map((row) => ({ ...settlementView(row), total: row.issued_total ?? null })) });
    }
    if (p === '/api/admin/gov-settlements/settings' && m === 'POST') {
      const seen = new Set();
      const responsible = [];
      for (const raw of (Array.isArray(input.responsible) ? input.responsible : []).slice(0, 10)) {
        const name = line(raw?.name, 80);
        const onlineId = String(raw?.onlineId || '').trim();
        if (!name && !onlineId) continue;
        if (name.length < 3) return h.json({ ok: false, error: 'U každé odpovědné osoby napiš jméno.' }, 400);
        if (!ONLINE_ID_RE.test(onlineId)) return h.json({ ok: false, error: `Online ID u „${name}“ není platné (15–21 číslic).` }, 400);
        if (seen.has(onlineId)) continue;
        seen.add(onlineId);
        responsible.push({ name, onlineId });
      }
      const intervalDays = Number(input.intervalDays) === 14 ? 14 : 7;
      const startsOn = String(input.startsOn || '');
      if (!h.isYmd(startsOn)) return h.json({ ok: false, error: 'Zadej, od kterého dne se období počítají.' }, 400);
      const reminderDays = Math.round(Number(input.reminderDays));
      if (!Number.isInteger(reminderDays) || reminderDays < 0 || reminderDays > 30) return h.json({ ok: false, error: 'Upomínka: 0–30 dní (0 = vypnuto).' }, 400);
      const settings = { responsible, intervalDays, startsOn: mondayOf(startsOn), reminderDays };
      await env.DB.prepare(`INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('gov_settlement_settings', ?1, ?2, ?3)
        ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`).bind(JSON.stringify(settings), nowIso(), session.displayName || null).run();
      await h.logActivity(env, session, 'gov_settlement.settings', `${responsible.length} odpovědných osob, interval ${intervalDays} dní`, null);
      return h.json({ ok: true, settings });
    }
    if (p === '/api/admin/gov-settlements' && m === 'POST') {
      const from = String(input.from || ''); const to = String(input.to || '');
      if (!h.isYmd(from) || !h.isYmd(to) || from > to) return h.json({ ok: false, error: 'Zadej období (od – do).' }, 400);
      if (to > h.addDaysYmd(h.pragueDate(), 14)) return h.json({ ok: false, error: 'Konec období může být nejvýš 14 dní dopředu.' }, 400);
      const settings = await loadSettings(env);
      const year = h.pragueDate().slice(0, 4);
      const token = Array.from(crypto.getRandomValues(new Uint8Array(18)), (byte) => byte.toString(16).padStart(2, '0')).join('');
      const id = crypto.randomUUID();
      const at = nowIso();
      let number = null;
      for (let attempt = 0; attempt < 4 && !number; attempt += 1) {
        const candidate = await nextDocNumber(env, 'gov_settlements', `SAMS-VY-${year}-`);
        try {
          await env.DB.prepare(`INSERT INTO gov_settlements (id, number, public_token, period_from, period_to, status, version, responsible, created_by_id, created_by_name, created_at, updated_at)
            VALUES (?1, ?2, ?3, ?4, ?5, 'draft', 0, ?6, ?7, ?8, ?9, ?9)`).bind(id, candidate, token, from, to, JSON.stringify(settings.responsible), String(session.sub), session.displayName || null, at).run();
          number = candidate;
        } catch (error) {
          if (!/UNIQUE/i.test(String(error?.message || error))) throw error; // the number was just taken; try again
        }
      }
      if (!number) return h.json({ ok: false, error: 'Vyúčtování se nepodařilo uložit, zkus to prosím znovu.' }, 500);
      const claimed = await claimItems(env, id, to);
      await h.logActivity(env, session, 'gov_settlement.create', `${number} (${czRange(from, to)}), ${claimed} položek`, { id });
      return h.json({ ok: true, id, number, claimed });
    }

    const one = p.match(/^\/api\/admin\/gov-settlements\/([0-9a-f-]{36})(?:\/([a-z]+))?$/);
    if (!one) return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
    const row = await env.DB.prepare('SELECT * FROM gov_settlements WHERE id = ?1').bind(one[1]).first();
    if (!row) return h.json({ ok: false, error: 'Vyúčtování nenalezeno.' }, 404);
    const s = settlementView(row);
    const action = one[2] || '';
    const editable = ['draft', 'returned'].includes(s.status);

    if (!action && m === 'GET') {
      const [versions, mails] = await Promise.all([versionsOf(env, s.id), mailsOf(env, s.id)]);
      const current = versions[0] || null;
      // a draft / returned one shows what would be issued now; otherwise the issued version
      const snapshot = editable || !current ? await liveItems(env, s.id) : current.snapshot;
      if (!editable && current) await bonusPeople(env, snapshot.costs || []);
      const totals = totalsOf(snapshot);
      const issuer = editable || !current ? { name: await h.issuerName(env, session), role: await h.issuerRole(env, session), on: h.pragueDate() }
        : { name: current.issuedBy, role: current.issuedByRole, on: h.pragueDate(new Date(current.issuedAt)) };
      const html = sheetHtml({ settlement: { ...s, version: editable ? s.version + 1 : s.version }, snapshot, totals, version: editable ? (s.version ? s.version + 1 : 0) : s.version, issuedByName: issuer.name, issuedByRole: issuer.role, issuedOn: issuer.on });
      return h.json({ ok: true, settlement: s, editable, snapshot, totals, versions: versions.map(({ snapshot: _drop, ...rest }) => rest), mails, html, publicUrl: s.version ? publicUrl(env, s.token, request) : null });
    }
    if (action === 'exclude' && m === 'POST') {
      if (!editable) return h.json({ ok: false, error: 'Položky jde měnit jen u konceptu nebo vráceného vyúčtování.' }, 400);
      const ids = (Array.isArray(input.ids) ? input.ids : [input.id]).map(String).filter(Boolean).slice(0, 200);
      const at = nowIso();
      const statements = ids.flatMap((itemId) => [
        env.DB.prepare("UPDATE staff_expenses SET status = 'approved', settlement_id = NULL, updated_at = ?3 WHERE id = ?1 AND settlement_id = ?2 AND status = 'claimed'").bind(itemId, s.id, at),
        env.DB.prepare("UPDATE agency_treatments SET status = 'recorded', settlement_id = NULL, updated_at = ?3 WHERE id = ?1 AND settlement_id = ?2 AND status = 'claimed'").bind(itemId, s.id, at),
      ]);
      const results = statements.length ? await env.DB.batch(statements) : [];
      const done = results.reduce((sum, result) => sum + (result?.meta?.changes || 0), 0);
      await h.logActivity(env, session, 'gov_settlement.exclude', `${s.number}: vyřazeno ${done} položek`, { id: s.id, ids });
      return h.json({ ok: true, done });
    }
    if (action === 'refresh' && m === 'POST') {
      if (!editable) return h.json({ ok: false, error: 'Položky jde měnit jen u konceptu nebo vráceného vyúčtování.' }, 400);
      const claimed = await claimItems(env, s.id, s.periodTo);
      return h.json({ ok: true, claimed });
    }
    if (action === 'issue' && m === 'POST') {
      if (!editable) return h.json({ ok: false, error: 'Tohle vyúčtování už je vydané.' }, 400);
      const settings = await loadSettings(env);
      if (!settings.responsible.length) return h.json({ ok: false, error: 'Nejdřív v Nastavení doplň odpovědné osoby za vládu (jméno + online ID).' }, 400);
      const snapshot = await liveItems(env, s.id);
      const totals = totalsOf(snapshot);
      if (!totals.total) return h.json({ ok: false, error: 'Vyúčtování nemá žádné položky — není co vydat.' }, 400);
      const version = s.version + 1;
      const at = nowIso();
      const [name, role] = [await h.issuerName(env, session), await h.issuerRole(env, session)];
      const updated = await env.DB.prepare("UPDATE gov_settlements SET status = 'sent', version = ?2, responsible = ?3, updated_at = ?4 WHERE id = ?1 AND version = ?5 AND status IN ('draft', 'returned')")
        .bind(s.id, version, JSON.stringify(settings.responsible), at, s.version).run();
      if (!updated?.meta?.changes) return h.json({ ok: false, error: 'Vyúčtování mezitím někdo změnil — načti ho znovu.' }, 409);
      await env.DB.prepare('INSERT INTO gov_settlement_versions (id, settlement_id, version, issued_at, issued_by_id, issued_by_name, issued_by_role, total, snapshot) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)')
        .bind(crypto.randomUUID(), s.id, version, at, String(session.sub), name || null, role || null, totals.total, JSON.stringify(snapshot)).run();
      const issued = { ...s, version, status: 'sent', responsible: settings.responsible };
      const mail = await sendMails(env, issued, version > 1 ? 'corrected' : 'issued', version, totals, request);
      await h.logActivity(env, session, 'gov_settlement.issue', `${s.number} v${version}: ${money(totals.total)}`, { id: s.id });
      return h.json({ ok: true, version, mail, publicUrl: publicUrl(env, s.token, request) });
    }
    if (action === 'resend' && m === 'POST') {
      if (s.status !== 'sent') return h.json({ ok: false, error: 'Znovu poslat jde jen vyúčtování, které čeká na vládu.' }, 400);
      const [current] = await versionsOf(env, s.id);
      const mail = await sendMails(env, s, 'reminder', s.version, totalsOf(current.snapshot), request);
      await h.logActivity(env, session, 'gov_settlement.resend', s.number, { id: s.id });
      return h.json({ ok: true, mail });
    }
    if (action === 'cancel' && m === 'POST') {
      if (s.status === 'paid' || s.status === 'cancelled') return h.json({ ok: false, error: 'Proplacené nebo zrušené vyúčtování zrušit nejde.' }, 400);
      const reason = line(input.reason, 200);
      if (s.version && !reason) return h.json({ ok: false, error: 'Napiš důvod zrušení — uvidí ho i vláda na odkazu.' }, 400);
      if (!s.version) {
        // a draft nobody has seen: gone without a trace (its number is reused)
        await env.DB.batch([...releaseStatements(env, s.id), env.DB.prepare('DELETE FROM gov_settlements WHERE id = ?1').bind(s.id)]);
        await h.logActivity(env, session, 'gov_settlement.delete', s.number, { id: s.id });
        return h.json({ ok: true, deleted: true });
      }
      await env.DB.batch([...releaseStatements(env, s.id),
        env.DB.prepare("UPDATE gov_settlements SET status = 'cancelled', cancelled_at = ?2, cancelled_by_name = ?3, note = ?4, updated_at = ?2 WHERE id = ?1").bind(s.id, nowIso(), session.displayName || null, reason)]);
      await h.logActivity(env, session, 'gov_settlement.cancel', `${s.number}: ${reason}`, { id: s.id });
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  // ---------- public page /vyuctovani/<token> ----------
  async function publicPage(request, env, token, signer) {
    const site = h.publicSite();
    const missing = () => site.shell(env, { title: 'Vyúčtování nenalezeno', status: 404, body: '<section class="ph-section ph-wrap ph-narrow"><h1>Vyúčtování nenalezeno</h1><p>Odkaz je neplatný nebo vyúčtování ještě nebylo vydané.</p></section>' });
    if (!env.DB || !TOKEN_RE.test(token)) return missing();
    const row = await env.DB.prepare('SELECT * FROM gov_settlements WHERE public_token = ?1').bind(token).first();
    if (!row || !row.version) return missing();
    const url = new URL(request.url);
    if (request.method === 'POST') return governmentAction(request, env, row, signer);
    return renderPublic(env, row, signer, { wanted: Number(url.searchParams.get('verze')) || 0, message: url.searchParams.get('hotovo') === 'potvrzeno' ? 'Proplacení je potvrzené. Děkujeme.' : url.searchParams.get('hotovo') === 'vraceno' ? 'Vyúčtování je vrácené vedení SAMS s vašimi připomínkami. Opravenou verzi najdete na tomto odkazu.' : '' });
  }

  async function renderPublic(env, row, signer, { wanted = 0, message = '', error = '', status = 200 } = {}) {
    const site = h.publicSite();
    const s = settlementView(row);
    const versions = await versionsOf(env, s.id);
    const shown = versions.find((item) => item.version === wanted) || versions[0];
    await bonusPeople(env, shown.snapshot.costs || []);
    const superseded = shown.version !== s.version;
    const totals = totalsOf(shown.snapshot);
    const sheet = sheetHtml({ settlement: s, snapshot: shown.snapshot, totals, version: shown.version, superseded, issuedByName: shown.issuedBy, issuedByRole: shown.issuedByRole, issuedOn: h.pragueDate(new Date(shown.issuedAt)) });
    const banner = {
      sent: ['interview', 'Čeká na potvrzení vládou', `K proplacení ${money(totals.total)}. Odpovědná osoba za vládu níže potvrdí proplacení, nebo vyúčtování vrátí s připomínkami.`],
      returned: ['pending', 'Vráceno k opravě', 'Vedení SAMS vyúčtování opravuje; opravená verze bude na tomto odkazu.'],
      paid: ['accepted', 'Proplaceno', `Proplacení potvrdil/a ${s.paidName} ${h.czDateTime(s.paidAt)}.`],
      cancelled: ['rejected', 'Zrušeno', `Vyúčtování bylo zrušeno${s.note ? ` — ${s.note}` : ''}.`],
    }[s.status] || ['pending', s.statusLabel, ''];
    const field = (label, control) => `<label class="ph-field"><span>${label}</span>${control}</label>`;
    const responsibleMe = signer && s.responsible.find((person) => person.onlineId === signer.id);
    let actionBox = '';
    if (s.status === 'sent' && !superseded) {
      actionBox = responsibleMe ? `<div class="ph-card ph-contract-sign" id="potvrzeni">
        <h2>Rozhodnutí vlády</h2>
        <p class="ph-visitor"><span class="ph-visitor-dot" aria-hidden="true"></span>Ověřeno přes online ID</p>
        ${error ? `<div class="ph-error" role="alert">${esc(error)}</div>` : ''}
        <form class="ph-form" method="post">
          <input type="hidden" name="action" value="confirm">
          <h3>Potvrdit proplacení</h3>
          <p class="ph-muted">Potvrzujete, že vláda proplatí (nebo už proplatila) SAMS částku <b>${money(totals.total)}</b> podle tohoto vyúčtování.</p>
          ${field('Jméno a příjmení', `<input name="name" required maxlength="80" value="${esc(responsibleMe.name)}" autocomplete="off">`)}
          <label class="ph-contract-agree"><input type="checkbox" name="agree" value="1" required><span>Za vládu státu San Andreas potvrzuji proplacení vyúčtování ${esc(s.number)} ve výši ${money(totals.total)} a uvedl/a jsem své správné jméno.</span></label>
          <button class="ph-btn" type="submit">Potvrdit proplacení</button>
        </form>
        <form class="ph-form vy-return" method="post">
          <input type="hidden" name="action" value="return">
          <h3>Vrátit s připomínkami</h3>
          <p class="ph-muted">Když s něčím nesouhlasíte, napište co — vedení SAMS vyúčtování opraví a pošle novou verzi na tento odkaz.</p>
          ${field('Jméno a příjmení', `<input name="name" required maxlength="80" value="${esc(responsibleMe.name)}" autocomplete="off">`)}
          ${field('Připomínky', '<textarea name="note" required maxlength="2000" rows="4"></textarea>')}
          <button class="ph-btn ghost" type="submit">Vrátit k opravě</button>
        </form>
      </div>` : `<div class="ph-card ph-contract-sign" id="potvrzeni">
        <h2>Rozhodnutí vlády</h2>
        ${signer ? '<div class="ph-error" role="alert">Vyúčtování potvrzuje jen určená odpovědná osoba za vládu. Ověřili jste se jiným online ID.</div>' : '<p class="ph-muted">Proplacení potvrzuje, nebo vyúčtování vrací, určená odpovědná osoba za vládu. Nejdřív je potřeba ověřit online ID — slouží jen k potvrzení totožnosti a nedává přístup do systému SAMS.</p>'}
        ${error && !signer ? `<div class="ph-error" role="alert">${esc(error)}</div>` : ''}
        <a class="ph-btn id" href="/vyuctovani/${esc(s.token)}/overit">${site.idIcon}${signer ? 'Ověřit jiným online ID' : 'Ověřit online ID'}</a>
      </div>`;
    }
    const history = versions.length > 1 || versions.some((item) => item.returnedAt) ? `<div class="ph-card vy-history"><h2>Historie verzí</h2><ol>${versions.map((item) => `<li${item.version === shown.version ? ' class="on"' : ''}>
        <a href="?verze=${item.version}">Verze ${item.version}</a> · vydána ${esc(h.czDateTime(item.issuedAt))} · ${money(item.total)}
        ${item.returnedAt ? `<div class="vy-note"><b>Vráceno ${esc(h.czDateTime(item.returnedAt))} (${esc(item.returnedName)}):</b> ${esc(item.returnNote)}</div>` : ''}
      </li>`).join('')}</ol></div>` : '';
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Vyúčtování č. ${esc(s.number)}</p><h1>Vyúčtování nákladů k proplacení</h1><p class="ph-lead">San Andreas Medical Services · období ${esc(czRange(s.periodFrom, s.periodTo))}</p></div></section>
<section class="ph-section ph-contract-doc"><div class="ph-wrap">
  <div class="ph-card ph-contract-state"><span class="ph-pill s-${banner[0]}">${esc(banner[1])}</span><span>${esc(banner[2])}</span></div>
  ${message ? `<div class="ph-card ph-contract-state ph-contract-done"><span class="ph-pill s-accepted">Hotovo</span><span>${esc(message)}</span></div>` : ''}
  ${superseded ? `<div class="ph-card ph-contract-state"><span class="ph-pill s-pending">Starší verze</span><span>Prohlížíte verzi ${shown.version}. <a href="?">Aktuální verze ${s.version} →</a></span></div>` : ''}
  <div class="ct-sheet-wrap">${sheet}</div>
  ${actionBox}
  ${history}
  <p class="ph-small ph-contract-note">Vyúčtování je vedeno pouze elektronicky v systému SAMS; tento odkaz slouží i k ověření jeho pravosti. Opravené verze se zobrazují na stejném odkazu.</p>
</div></section>`;
    return site.shell(env, { title: `Vyúčtování ${s.number}`, body, status, head: `<link rel="stylesheet" href="/contract.css?v=${site.assetVersion()}"><script src="/contract.js?v=${site.assetVersion()}" defer></script>` });
  }

  async function governmentAction(request, env, row, signer) {
    const fetchSite = request.headers.get('Sec-Fetch-Site');
    if (fetchSite && !['same-origin', 'none'].includes(fetchSite)) return renderPublic(env, row, null, { error: 'Rozhodnutí udělejte přímo na stránce vyúčtování.', status: 403 });
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (await h.rateLimited(env, 'LOGIN_LIMITER', ip)) return renderPublic(env, row, signer, { error: 'Příliš mnoho pokusů, zkuste to za chvíli.', status: 429 });
    const s = settlementView(row);
    if (s.status !== 'sent') return renderPublic(env, row, signer, { error: 'O tomhle vyúčtování už je rozhodnuto.', status: 400 });
    if (!signer) return renderPublic(env, row, null, { error: 'Ověření online ID vypršelo nebo chybí. Ověřte se prosím znovu.', status: 403 });
    if (!s.responsible.some((person) => person.onlineId === signer.id)) return renderPublic(env, row, signer, { status: 403 });
    const form = await request.formData().catch(() => null);
    const name = line(form?.get('name'), 80);
    if (name.length < 3) return renderPublic(env, row, signer, { error: 'Napište své jméno a příjmení.', status: 400 });
    const at = nowIso();
    const [current] = await versionsOf(env, s.id);
    const totals = totalsOf(current.snapshot);
    if (form?.get('action') === 'return') {
      const note = String(form?.get('note') || '').trim().slice(0, 2000);
      if (note.length < 3) return renderPublic(env, row, signer, { error: 'Napište, co je potřeba opravit.', status: 400 });
      const updated = await env.DB.prepare("UPDATE gov_settlements SET status = 'returned', updated_at = ?2 WHERE id = ?1 AND status = 'sent' AND version = ?3").bind(s.id, at, s.version).run();
      if (updated?.meta?.changes) {
        await env.DB.prepare('UPDATE gov_settlement_versions SET returned_at = ?3, returned_name = ?4, returned_online_id = ?5, return_note = ?6 WHERE settlement_id = ?1 AND version = ?2')
          .bind(s.id, s.version, at, name, signer.id, note).run();
        await leadershipNotice(env, s, `↩️ Vláda vrátila vyúčtování ${s.number} k opravě (${name}): ${note.slice(0, 300)}`);
      }
      return redirect(s.token, 'vraceno');
    }
    if (form?.get('agree') !== '1') return renderPublic(env, row, signer, { error: 'Pro potvrzení je potřeba zaškrtnout souhlas.', status: 400 });
    const updated = await env.DB.prepare("UPDATE gov_settlements SET status = 'paid', paid_at = ?2, paid_name = ?3, paid_online_id = ?4, paid_online_name = ?5, updated_at = ?2 WHERE id = ?1 AND status = 'sent' AND version = ?6")
      .bind(s.id, at, name, signer.id, signer.username || null, s.version).run();
    if (updated?.meta?.changes) await markPaid(env, { ...s, status: 'paid', paidAt: at, paidName: name }, totals, signer);
    return redirect(s.token, 'potvrzeno');
  }

  function redirect(token, done) {
    return new Response(null, { status: 303, headers: { Location: `/vyuctovani/${token}?hotovo=${done}`, 'Cache-Control': 'no-store' } });
  }

  // the government confirmed: income into Finance, items reimbursed, everyone told
  async function markPaid(env, s, totals, signer) {
    const at = nowIso();
    const incomeId = crypto.randomUUID();
    const { results: employees } = await env.DB.prepare("SELECT discord_id, SUM(amount) AS total, COUNT(*) AS n FROM staff_expenses WHERE settlement_id = ?1 AND status = 'claimed' AND discord_id IS NOT NULL AND billable = 1 GROUP BY discord_id").bind(s.id).all();
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO expenses (id, spent_on, amount, category, recipient_kind, recipient_id, recipient_name, note, created_by_id, created_by_name, created_at, updated_by_name, updated_at, direction)
        VALUES (?1, ?2, ?3, 'gov_settlement', 'none', NULL, NULL, ?4, ?5, ?6, ?7, ?6, ?7, 'in')`)
        .bind(incomeId, h.pragueDate(), totals.total, `Vyúčtování ${s.number} (verze ${s.version}, ${czRange(s.periodFrom, s.periodTo)}) — proplacení potvrdil/a za vládu ${s.paidName}`, signer.id, `${s.paidName} (vláda)`, at),
      env.DB.prepare('UPDATE gov_settlements SET income_expense_id = ?2 WHERE id = ?1').bind(s.id, incomeId),
      env.DB.prepare("UPDATE staff_expenses SET status = CASE WHEN billable = 1 THEN 'reimbursed' ELSE 'logged' END, reimbursed_at = CASE WHEN billable = 1 THEN ?2 END, updated_at = ?2 WHERE settlement_id = ?1 AND status = 'claimed'").bind(s.id, at),
      env.DB.prepare("UPDATE agency_treatments SET status = 'reimbursed', updated_at = ?2 WHERE settlement_id = ?1 AND status = 'claimed'").bind(s.id, at),
    ]);
    for (const row of (employees || [])) {
      await h.notify(env, row.discord_id, 'staff_expense', `💵 Vláda proplatila tvoje náklady ${money(row.total)} — vedení ti je brzy vyplatí.`, 'costs');
    }
    const owed = (employees || []).reduce((sum, row) => sum + row.total, 0);
    await leadershipNotice(env, s, `✅ Vláda potvrdila proplacení vyúčtování ${s.number}: ${money(totals.total)} (${s.paidName}). Příjem je zapsaný ve Financích${owed ? `; zaměstnancům je k vyplacení ${money(owed)} (Náklady zaměstnanců → K vyplacení)` : ''}.`);
    await sendMails(env, s, 'paid', s.version, totals);
  }

  // ---------- hourly: missing settlement + government reminder ----------
  // a period ends on Sunday, so the "missing" note comes on Monday at REMINDER_HOUR (once per period)
  async function hourly(env, now = new Date()) {
    const hour = h.pragueHour(now);
    if (hour === REMINDER_HOUR) {
      const due = await dueStatus(env, h.pragueDate(now));
      if (due.missing) {
        const flag = await env.DB.prepare("SELECT value FROM bot_config WHERE key = 'gov_settlement_reminded'").first();
        if (flag?.value !== due.to) {
          await env.DB.prepare(`INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('gov_settlement_reminded', ?1, ?2, 'systém')
            ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2`).bind(due.to, nowIso()).run();
          await h.botNotify(env, 'gov_settlement', [], `🧾 **Chybí vyúčtování pro vládu** za období ${czRange(due.from, due.to)} (${due.waiting} nevykázaných položek). Vytvoř ho v administraci: ${h.siteLink(env, 'admin/govsettlements')}`);
        }
      }
    }
    if (hour === 10) {
      const settings = await loadSettings(env);
      if (!settings.reminderDays) return;
      const before = new Date(now.getTime() - settings.reminderDays * 86400000).toISOString();
      const { results } = await env.DB.prepare(`SELECT s.* FROM gov_settlements s JOIN gov_settlement_versions v ON v.settlement_id = s.id AND v.version = s.version
        WHERE s.status = 'sent' AND v.issued_at <= ?1
          AND NOT EXISTS (SELECT 1 FROM gov_settlement_mails m WHERE m.settlement_id = s.id AND m.version = s.version AND m.kind = 'reminder' AND m.sent_at > v.issued_at) LIMIT 5`).bind(before).all();
      for (const row of (results || [])) {
        const s = settlementView(row);
        const [current] = await versionsOf(env, s.id);
        await sendMails(env, s, 'reminder', s.version, totalsOf(current.snapshot));
      }
    }
  }

  return { route, publicPage, hourly, dueStatus, loadSettings, TOKEN_RE };
}

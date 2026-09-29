// Průvodce XABCDE — interaktivní rozhodovací průvodce primárním vyšetřením.
// Převedeno 1:1 z MateCZ1/EMS-full-guide (React: app/page.tsx +
// app/clinical-tools.tsx + app/patient-assessment.ts) do čistého JS a vzhledu
// EMS Internal System. Obsah (strom, léky, kontexty) je v field-guide-data.js.
//
// Rozdíly proti originálu: ošetřující se vyplní z přihlášení (vždy EMS),
// záznam se místo Discordu ukládá do záznamů výjezdů na webu, bez offline
// režimu. Stav výjezdu drží modul, takže přežije přechod na jinou stránku webu.
(() => {
  const DATA = () => window.FIELD_GUIDE_DATA;
  const CALL_KEY = 'field-call-v1';
  const CALL_MAX_AGE_MS = 24 * 3600 * 1000;
  const CONFIRM_MS = 1600;
  const LEAVE_MS = 180;
  const GLOVE_KEY = 'field-glove-mode';

  const esc = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');

  function formatClock(timestamp) {
    return new Intl.DateTimeFormat('cs-CZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(timestamp);
  }
  function formatDuration(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const seconds = safe % 60;
    return hours
      ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  function toLocalDateTime(timestamp) {
    return new Date(timestamp - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  }
  function formatReportDate(timestamp) {
    return new Intl.DateTimeFormat('cs-CZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(timestamp);
  }
  const makeRecordId = (timestamp) => `${timestamp}-${Math.random().toString(36).slice(2, 9)}`;

  // Automatické zhodnocení stavu z kliknutí v průvodci (patient-assessment.ts).
  function buildPatientAssessment(records) {
    const transitions = DATA().assessmentTransitions;
    const state = { isDeceased: false };
    const sorted = [...records].sort((a, b) => a.at - b.at);
    for (const record of sorted) {
      if (record.sourceNodeId && record.targetNodeId) Object.assign(state, transitions[`${record.sourceNodeId}>${record.targetNodeId}`] || {});
      if (record.title === 'Zahájena resuscitace') state.circulation = 'Probíhala resuscitace pro zástavu oběhu.';
      if (record.title === 'Obnoven vlastní krevní oběh') state.circulation = 'Vlastní krevní oběh se po resuscitaci obnovil.';
      if (record.title === 'Osoba zemřela') {
        state.isDeceased = true;
        state.endedAt = record.at;
        state.outcome = 'Osoba zemřela.';
        state.circulation = sorted.some((item) => item.at <= record.at && item.title === 'Resuscitace ukončena')
          ? 'Resuscitace byla ukončena bez obnovení vlastního oběhu.'
          : 'Úmrtí bylo potvrzeno podle platného postupu.';
      }
    }
    const items = [
      state.bleeding && { label: 'Krvácení', value: state.bleeding },
      state.airway && { label: 'Dýchací cesty', value: state.airway },
      state.breathing && { label: 'Dýchání', value: state.breathing },
      state.circulation && { label: 'Krevní oběh', value: state.circulation },
      state.consciousness && { label: 'Vědomí', value: state.consciousness },
      state.neurology && { label: 'Pohyb a nervové funkce', value: state.neurology },
    ].filter(Boolean);
    return {
      outcome: state.outcome || (items.length ? 'Stav byl zhodnocen podle zaznamenaných voleb.' : 'Průvodce zatím neobsahuje dostatek voleb pro zhodnocení.'),
      items,
      isDeceased: state.isDeceased,
      endedAt: state.endedAt,
    };
  }

  // ---------- stav výjezdu (drží se, i když člověk odejde jinam na webu) ----------
  const freshCpr = () => ({ startedAt: null, shocks: 0, counts: {} });
  const freshReport = () => ({ name: '', sex: '', location: '', generatedAt: null, copied: false, saveStatus: 'idle', saveError: '', savedId: null });
  const S = {
    currentId: 'intro',
    history: [],
    records: [],
    riskFlags: [],
    callStartedAt: null,
    leaving: false,
    gloveMode: false,
    recent: null,
    modal: null, // 'tools' | 'cpr' | 'death' | 'newcall' | 'report'
    toolsTab: 'time',
    customEvent: { label: '', at: '' },
    death: null,
    returnToReportAfterNewCall: false,
    cpr: freshCpr(),
    report: freshReport(),
  };
  try { S.gloveMode = localStorage.getItem(GLOVE_KEY) === 'enabled'; } catch { /* volitelné */ }

  // The running call is kept in this browser (per person), so a refresh,
  // a closed tab or a crashed browser mid-call doesn't lose the timeline.
  let restoredFor = null;
  function persistCall() {
    const userId = options.user?.id;
    if (!userId) return;
    try {
      if (!S.callStartedAt) { localStorage.removeItem(CALL_KEY); return; }
      const { currentId, history, records, riskFlags, callStartedAt, cpr, report } = S;
      localStorage.setItem(CALL_KEY, JSON.stringify({ userId, savedAt: Date.now(), currentId, history, records, riskFlags, callStartedAt, cpr, report: { ...report, copied: false } }));
    } catch { /* plný nebo zakázaný storage: výjezd běží dál jen v paměti */ }
  }
  function restoreCall() {
    const userId = options.user?.id;
    if (!userId || restoredFor === userId) return;
    restoredFor = userId;
    if (S.callStartedAt) return; // a call is already open in this page
    try {
      const saved = JSON.parse(localStorage.getItem(CALL_KEY) || 'null');
      if (!saved || saved.userId !== userId || !saved.callStartedAt || Date.now() - saved.savedAt > CALL_MAX_AGE_MS || !DATA().nodes[saved.currentId]) return;
      Object.assign(S, {
        currentId: saved.currentId,
        history: Array.isArray(saved.history) ? saved.history : [],
        records: Array.isArray(saved.records) ? saved.records : [],
        riskFlags: Array.isArray(saved.riskFlags) ? saved.riskFlags : [],
        callStartedAt: saved.callStartedAt,
        cpr: { ...freshCpr(), ...saved.cpr },
        report: { ...freshReport(), ...saved.report, saveStatus: saved.report?.saveStatus === 'saved' ? 'saved' : 'idle', saveError: '' },
        // a running resuscitation stays on screen
        modal: saved.cpr?.startedAt ? 'cpr' : null,
        restored: true,
      });
    } catch { /* poškozený záznam: začne se načisto */ }
  }

  let root = null;
  // Panels and the floating "Osoba se zhoršila" button live directly in
  // <body>: the page content is animated with a transform, which would make
  // it the positioning frame for anything fixed inside it.
  let portal = null;
  let options = { user: null, save: null, recordsHref: null };
  let tickTimer = null;

  const node = () => DATA().nodes[S.currentId];
  // Something worth keeping that hasn't been saved to Záznamy výjezdů yet.
  const hasUnsavedCall = () => Boolean(S.callStartedAt) && S.records.length > 1 && S.report.saveStatus !== 'saved';
  const isDeceased = () => S.currentId === 'deceased';
  const phaseIndex = (phase) => DATA().phases.findIndex((item) => item.id === phase);

  function flashConfirm(key) {
    S.recent = key;
    setTimeout(() => { if (S.recent === key) { S.recent = null; render(); } }, CONFIRM_MS);
  }

  function createRecord(category, title, detail, phase, removable = true, at, metadata) {
    const timestamp = at ?? Date.now();
    const id = makeRecordId(timestamp);
    S.records.push({ id, at: timestamp, category, title, detail, phase, removable, ...metadata });
    return id;
  }
  const addEvent = (label, at) => createRecord('Událost', label, undefined, undefined, true, at);
  const removeRecord = (id) => { S.records = S.records.filter((record) => record.id !== id); };

  function startNewCall() {
    const timestamp = Date.now();
    S.records = [{ id: makeRecordId(timestamp), at: timestamp, category: 'Událost', title: 'Výjezd zahájen', removable: false }];
    S.riskFlags = [];
    S.callStartedAt = timestamp;
    S.history = [];
    S.currentId = 'x_start';
    S.leaving = false;
    S.modal = null;
    S.returnToReportAfterNewCall = false;
    S.death = null;
    S.cpr = freshCpr();
    S.report = freshReport();
    S.restored = false;
    render({ focusCard: true });
  }

  function requestNewCall() {
    if (S.callStartedAt) {
      S.returnToReportAfterNewCall = false;
      S.modal = 'newcall';
      render();
      return;
    }
    startNewCall();
  }

  function endCall() {
    S.records = [];
    S.riskFlags = [];
    S.callStartedAt = null;
    S.history = [];
    S.currentId = 'intro';
    S.modal = null;
    S.returnToReportAfterNewCall = false;
    S.death = null;
    S.leaving = false;
    S.cpr = freshCpr();
    S.report = freshReport();
    S.restored = false;
    render({ focusCard: true });
  }

  // Krátké „odjetí“ karty a pak nový krok (jako v originálu).
  function transition(update) {
    if (S.leaving) return;
    S.leaving = true;
    render();
    setTimeout(() => {
      update();
      S.leaving = false;
      render({ focusCard: true });
    }, LEAVE_MS);
  }

  function navigate(target, choice, remember = true) {
    const nodes = DATA().nodes;
    if (S.leaving || !nodes[target]) return;
    let recordId;
    if (choice) {
      recordId = createRecord('Krok', node().title, choice.label, node().phase, false, undefined, {
        sourceNodeId: S.currentId, targetNodeId: target, choiceTone: choice.tone || 'default',
      });
    }
    if (target === 'c_no_pulse') S.modal = 'cpr';
    const from = S.currentId;
    transition(() => {
      if (remember) S.history.push({ nodeId: from, recordId });
      S.currentId = target;
    });
  }

  function handleChoice(choice) {
    if (S.currentId === 'intro' && choice.target === 'x_start') { startNewCall(); return; }
    if (choice.target === 'deceased') { S.death = { afterResuscitation: true, returnTo: 'guide' }; S.modal = 'death'; render(); return; }
    navigate(choice.target, choice);
  }

  function goBack() {
    if (!S.history.length || S.leaving) return;
    transition(() => {
      const previous = S.history.pop();
      if (previous.recordId) removeRecord(previous.recordId);
      S.currentId = previous.nodeId;
    });
  }

  function jumpToX(reason) {
    if (S.currentId === 'intro' || isDeceased() || S.leaving) return;
    addEvent(reason);
    transition(() => { S.history = []; S.currentId = 'x_start'; });
  }

  function setGloveMode(enabled) {
    S.gloveMode = enabled;
    try { localStorage.setItem(GLOVE_KEY, enabled ? 'enabled' : 'disabled'); } catch { /* volitelné */ }
    render();
  }

  function requestDeath(afterResuscitation, returnTo, elapsedSeconds) {
    S.death = { afterResuscitation, returnTo, elapsedSeconds };
    S.modal = 'death';
    render();
  }

  function closeDeathConfirmation() {
    const returnTo = S.death?.returnTo;
    S.death = null;
    S.modal = returnTo === 'cpr' ? 'cpr' : returnTo === 'tools' ? 'tools' : null;
    render();
  }

  function confirmDeath() {
    if (!S.death) return;
    const timestamp = Date.now();
    if (S.death.afterResuscitation) {
      const duration = typeof S.death.elapsedSeconds === 'number'
        ? `Bez obnovení vlastního oběhu • zaznamenaný čas ${formatDuration(S.death.elapsedSeconds)}`
        : 'Bez obnovení vlastního oběhu';
      createRecord('Úkon', 'Resuscitace ukončena', duration, 'C', false, timestamp);
    }
    createRecord('Událost', 'Osoba zemřela', 'Úmrtí potvrzeno oprávněnou osobou podle platného postupu', undefined, false, timestamp);
    S.death = null;
    S.history = [];
    S.currentId = 'deceased';
    S.cpr = freshCpr();
    S.modal = 'report';
    render({ focusCard: true });
  }

  // ---------- vykreslení ----------
  function render({ focusCard = false } = {}) {
    if (!root || !root.isConnected) { if (portal) portal.innerHTML = ''; return; }
    const data = DATA();
    const current = node();
    const activeIndex = phaseIndex(current.phase);
    const visited = new Set(S.history.map((entry) => data.nodes[entry.nodeId]?.phase));
    visited.add(current.phase);
    const quickActions = data.contextualActions[S.currentId] || [];
    const suggested = data.medications.filter((medication) => medication.relatedNode === S.currentId);
    const tips = S.riskFlags.map((flag) => ({ flag, label: data.riskLabels[flag], tip: data.contextTips[flag]?.[current.phase] })).filter((item) => item.tip);
    const onCall = S.currentId !== 'intro' && !isDeceased();

    root.innerHTML = `
      <div class="fg${S.gloveMode ? ' fg-glove' : ''}">
        <div class="fg-top">
          <div class="fg-brand"><span class="fg-brand-mark" aria-hidden="true"></span><span><b>PRŮVODCE XABCDE</b><small>Jedna osoba · jeden krok</small></span></div>
          <div class="fg-actions">
            ${options.recordsHref ? `<a class="btn ghost small" href="${esc(options.recordsHref)}">Záznamy výjezdů</a>` : ''}
            <button type="button" class="btn ghost small" data-fg="tools">◷ Nástroje</button>
            <button type="button" class="btn ghost small fg-cpr-btn" data-fg="cpr"${!S.callStartedAt || isDeceased() ? ' disabled' : ''} title="${!S.callStartedAt ? 'Nejdříve začněte nový výjezd' : isDeceased() ? 'Výjezd je ukončený' : 'Resuscitace'}">♥ Resuscitace</button>
            <button type="button" class="btn ghost small" data-fg="new-call">＋ Nový výjezd</button>
            <button type="button" class="btn primary small" data-fg="restart"${onCall ? '' : ' disabled'}>↻ Nové XABCDE</button>
          </div>
        </div>

        <nav class="fg-rail" aria-label="Postup XABCDE">
          ${data.phases.map((phase, index) => {
            const active = phase.id === current.phase;
            const passed = index < activeIndex && visited.has(phase.id);
            return `<div class="fg-phase${active ? ' active' : ''}${passed ? ' passed' : ''}"${active ? ' aria-current="step"' : ''}><span class="fg-phase-letter">${passed ? '✓' : phase.id}</span><span class="fg-phase-label">${esc(phase.label)}</span></div>`;
          }).join('')}
        </nav>

        ${S.restored && S.callStartedAt ? `<div class="fg-restored" role="status"><span>↺</span><p>Pokračuješ v rozpracovaném výjezdu z ${esc(formatReportDate(S.callStartedAt))}.</p><button type="button" class="btn ghost small" data-fg="restored-ok">OK</button></div>` : ''}
        ${tips.length ? `<aside class="fg-context" aria-label="Aktivní rizikový kontext">${tips.map((item) => `<div><b>${esc(item.label)}</b><span>${esc(item.tip)}</span></div>`).join('')}</aside>` : ''}

        <article class="fg-card${S.leaving ? ' fg-leaving' : ''}${current.complete ? ' fg-complete' : ''}${isDeceased() ? ' fg-deceased' : ''}" tabindex="-1" aria-live="polite">
          ${current.complete ? `<div class="fg-orbit" aria-hidden="true"><span>${isDeceased() ? '—' : '✓'}</span></div>` : ''}
          <div class="fg-card-head">
            <div class="fg-kicker"><span class="fg-phase-chip">${esc(current.phase)}</span><p>${esc(current.kicker)}</p>${options.chapterLinks?.[current.phase] ? `<a class="fg-chapter" href="${esc(options.chapterLinks[current.phase])}" target="_blank" rel="noopener" title="Otevřít kapitolu v nové záložce">Kapitola ↗</a>` : ''}</div>
            <h1>${esc(current.title)}</h1>
            ${current.description ? `<p class="fg-description">${esc(current.description)}</p>` : ''}
          </div>
          ${current.alert ? `<div class="fg-alert"><span class="fg-alert-pulse" aria-hidden="true"></span><p>${esc(current.alert)}</p></div>` : ''}
          ${current.steps ? `<ol class="fg-steps">${current.steps.map((step, index) => `<li><span>${index + 1}</span><p>${esc(step)}</p></li>`).join('')}</ol>` : ''}
          ${current.note ? `<div class="fg-note"><span aria-hidden="true">+</span><p>${esc(current.note)}</p></div>` : ''}
          ${suggested.length ? `<section class="fg-meds" aria-label="Doporučený lék">
            <header><span>DOPORUČENÝ LÉK</span><b>Co lze při tomto nálezu podat</b></header>
            <div>${suggested.map((medication) => {
              const count = S.records.filter((record) => record.category === 'Lék' && record.title === medication.name).length;
              const confirmed = S.recent === `medication:${medication.id}`;
              return `<article>
                <span class="fg-med-cat">${esc(medication.category)}</span>
                <h3>${esc(medication.name)}</h3>
                <dl><div><dt>Podání</dt><dd>${esc(medication.route)}</dd></div><div><dt>Indikace</dt><dd>${esc(medication.indication)}</dd></div></dl>
                <ul>${medication.safety.slice(0, 2).map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
                <button type="button" class="fg-record-btn${count ? ' has-record' : ''}${confirmed ? ' is-confirmed' : ''}" data-fg-med="${esc(medication.id)}"><span aria-hidden="true">✓</span>${confirmed ? 'Zapsáno ✓' : 'Podáno — zapsat'}${count ? `<small>Celkem: ${count}×</small>` : ''}</button>
              </article>`;
            }).join('')}</div>
            <p>Před podáním ověřte důvod podání, situace, kdy se lék podat nesmí, a správnou dávku podle interního postupu.</p>
          </section>` : ''}
          ${quickActions.length ? `<div class="fg-quick" aria-label="Rychlé záznamy">${quickActions.map((action, index) => {
            const count = S.records.filter((record) => record.title === action.label).length;
            const confirmed = S.recent === `action:${action.label}`;
            return `<button type="button" class="${count ? 'has-record' : ''}${confirmed ? ' is-confirmed' : ''}" data-fg-quick="${index}"><span class="fg-ev-icon" aria-hidden="true">${count ? '✓' : '◷'}</span><span class="fg-ev-text">${confirmed ? 'Zapsáno ✓' : `Zapsat: ${esc(action.label)}`}${count ? `<small>${count}×</small>` : ''}</span></button>`;
          }).join('')}</div>` : ''}
          ${current.complete ? `<button type="button" class="fg-report-open" data-fg="report"><span aria-hidden="true">▤</span><b>Vygenerovat záznam o zraněné osobě</b><small>Doplnit základní údaje, uložit do záznamů výjezdů a zkopírovat celý průběh</small></button>` : ''}
          <div class="fg-choices${current.choices.length === 1 ? ' single' : ''}">
            ${current.choices.map((choice, index) => `<button type="button" class="fg-choice tone-${esc(choice.tone || 'default')}" data-fg-choice="${index}"><span class="fg-choice-copy"><b>${esc(choice.label)}</b>${choice.helper ? `<small>${esc(choice.helper)}</small>` : ''}</span><span class="fg-choice-arrow" aria-hidden="true">→</span></button>`).join('')}
          </div>
          ${current.complete ? `<button type="button" class="fg-new-call" data-fg="new-call"><span aria-hidden="true">＋</span><span><b>Začít nový záznam</b><small>Uzavřít tento výjezd a začít od začátku</small></span><i aria-hidden="true">→</i></button>` : ''}
        </article>

        <div class="fg-below">
          <button type="button" class="btn ghost small" data-fg="back"${S.history.length ? '' : ' disabled'}>← Předchozí krok</button>
          <button type="button" class="btn ghost small" data-fg="tools">${S.records.length ? `${S.records.length} záznamů ve výjezdu` : 'Otevřít časovou osu'}</button>
          <p>Dávkování se řídí platným interním protokolem.</p>
        </div>

      </div>`;
    portal.className = `fg-portal${S.gloveMode ? ' fg-glove' : ''}`;
    portal.innerHTML = `${onCall ? '<button type="button" class="fg-deteriorate" data-fg="deteriorate"><span aria-hidden="true">!</span><b>Osoba se zhoršila</b><small>Okamžitě znovu od X</small></button>' : ''}${renderModal()}`;
    bind();
    persistCall();
    if (focusCard) {
      $one('.fg-card')?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    ensureTicker();
  }

  const $one = (selector) => root.querySelector(selector) || portal?.querySelector(selector);
  const $all = (selector) => [...root.querySelectorAll(selector), ...(portal ? portal.querySelectorAll(selector) : [])];

  // ---------- modální panely ----------
  function modalShell({ kicker, title, className = '', dismissible = true, body }) {
    return `<div class="fg-backdrop" data-fg-backdrop="${dismissible ? '1' : ''}">
      <section class="fg-modal ${className}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        ${dismissible ? '<button type="button" class="fg-modal-close" data-fg="close" aria-label="Zavřít">×</button>' : ''}
        <span class="fg-modal-kicker">${esc(kicker)}</span>
        <h2>${esc(title)}</h2>
        ${body}
      </section>
    </div>`;
  }

  function renderModal() {
    if (S.modal === 'tools') return renderTools();
    if (S.modal === 'cpr') return renderCpr();
    if (S.modal === 'report') return renderReport();
    if (S.modal === 'death') {
      const after = Boolean(S.death?.afterResuscitation);
      return modalShell({ kicker: 'ZÁVAŽNÉ ROZHODNUTÍ', title: 'Potvrdit ukončení péče', className: 'fg-confirm', body: `
        <div class="fg-confirm-body"><span class="fg-confirm-symbol danger" aria-hidden="true">!</span>
          <p>${after ? 'Potvrďte pouze tehdy, pokud byla resuscitace ukončena oprávněnou osobou podle platného postupu.' : 'Potvrďte pouze tehdy, pokud bylo úmrtí potvrzeno oprávněnou osobou podle platného postupu.'}</p>
          <small>Aplikace tím pouze zapíše výsledek a čas. Sama nerozhoduje o ukončení resuscitace ani o potvrzení úmrtí.</small>
          <div class="fg-confirm-actions"><button type="button" class="btn ghost" data-fg="death-cancel">Vrátit se</button><button type="button" class="btn fg-danger-btn" data-fg="death-confirm">Potvrdit — osoba zemřela</button></div>
        </div>` });
    }
    if (S.modal === 'newcall') {
      const unsaved = hasUnsavedCall();
      const readyToSave = unsaved && S.report.generatedAt && S.report.sex && S.report.location && options.save;
      return modalShell({ kicker: 'NOVÝ VÝJEZD', title: 'Začít nový výjezd?', className: 'fg-confirm', body: `
        <div class="fg-confirm-body"><span class="fg-confirm-symbol${unsaved ? ' danger' : ''}" aria-hidden="true">${unsaved ? '!' : '↻'}</span>
          ${unsaved ? '<p class="fg-unsaved"><b>Záznam tohoto výjezdu ještě není uložený.</b></p>' : ''}
          <p>Dosavadní časová osa, provedené kroky a podané léky budou odstraněny.</p>
          ${unsaved ? '' : '<small>Záznam tohoto výjezdu je uložený v Záznamech výjezdů.</small>'}
          <div class="fg-confirm-actions">
            <button type="button" class="btn ghost" data-fg="newcall-cancel">Pokračovat ve výjezdu</button>
            ${unsaved && options.save ? (readyToSave
              ? '<button type="button" class="btn primary" data-fg="newcall-save">Uložit a začít nový</button>'
              : '<button type="button" class="btn primary" data-fg="newcall-fill">Vyplnit a uložit záznam</button>') : ''}
            <button type="button" class="btn ${unsaved ? 'ghost danger' : 'primary'}" data-fg="newcall-confirm">${unsaved ? 'Začít nový bez uložení' : 'Ano, začít nový výjezd'}</button>
          </div>
        </div>` });
    }
    return '';
  }

  function renderTools() {
    const data = DATA();
    const now = Date.now();
    if (!S.customEvent.at) S.customEvent.at = toLocalDateTime(now);
    const timeTab = `
      <div class="fg-tool-section">
        <p class="fg-intro">Kroky vyšetření se zaznamenávají automaticky. Zde lze doplnit další důležitou událost s přesným časem.</p>
        <div class="fg-event-grid">${data.quickEventLabels.map((label, index) => {
          const count = S.records.filter((record) => record.title === label).length;
          const confirmed = S.recent === `event:${label}`;
          return `<button type="button" class="${count ? 'has-record' : ''}${confirmed ? ' is-confirmed' : ''}" data-fg-event="${index}"><span class="fg-ev-icon" aria-hidden="true">${count ? '✓' : '＋'}</span><span class="fg-ev-text">${confirmed ? 'Zapsáno ✓' : esc(label)}${count ? `<small>${count}×</small>` : ''}</span></button>`;
        }).join('')}</div>
        <div class="fg-custom-event">
          <label>Vlastní událost<input type="text" id="fgEventLabel" maxlength="120" value="${esc(S.customEvent.label)}" placeholder="Např. aplikace pánevního pásu"></label>
          <label>Datum a čas<input type="datetime-local" id="fgEventAt" value="${esc(S.customEvent.at)}"></label>
          <button type="button" class="btn primary${S.recent === 'event:custom' ? ' is-confirmed' : ''}" data-fg="custom-event"${S.customEvent.label.trim() && S.customEvent.at ? '' : ' disabled'}>${S.recent === 'event:custom' ? 'Zapsáno ✓' : 'Přidat'}</button>
        </div>
        <div class="fg-timeline">
          ${!S.records.length ? '<p class="fg-intro">Zatím není zaznamenaná žádná událost.</p>' : [...S.records].sort((a, b) => b.at - a.at).map((record) => `
            <div class="fg-timeline-item">
              <time>${formatClock(record.at)}</time>
              <span><b>${record.phase ? `${esc(record.phase)} • ` : ''}</b>${esc(record.title)}${record.detail ? ` — ${esc(record.detail)}` : ''}</span>
              <small data-fg-ago="${record.at}">${formatDuration((now - record.at) / 1000)}</small>
              ${record.removable ? `<button type="button" data-fg-remove="${esc(record.id)}" aria-label="Odstranit ${esc(record.title)}">×</button>` : '<i aria-hidden="true">•</i>'}
            </div>`).join('')}
        </div>
      </div>`;
    const contextTab = `
      <div class="fg-tool-section">
        <p class="fg-intro">Vybraná okolnost přidá ke každému písmenu krátké upozornění pro danou osobu.</p>
        <div class="fg-risk-grid">${data.riskOptions.map((option) => {
          const active = S.riskFlags.includes(option.id);
          return `<button type="button" class="${active ? 'active' : ''}" aria-pressed="${active}" data-fg-risk="${esc(option.id)}"><span>${active ? '✓' : '+'}</span><b>${esc(option.label)}</b><small>${esc(option.helper)}</small></button>`;
        }).join('')}</div>
        <label class="fg-mode-toggle"><span><b>Režim pro rukavice</b><small>Větší ovládací prvky a vyšší kontrast</small></span><input type="checkbox" id="fgGlove"${S.gloveMode ? ' checked' : ''}></label>
        ${S.callStartedAt && !isDeceased() ? '<button type="button" class="fg-declare-death" data-fg="tools-death"><b>Označit osobu jako zemřelou</b><small>Použijte jen po potvrzení oprávněnou osobou podle platného postupu.</small></button>' : ''}
        <button type="button" class="btn ghost danger fg-end-call" data-fg="end-call">Ukončit výjezd a smazat data</button>
      </div>`;
    return modalShell({ kicker: 'NÁSTROJE', title: 'Časová osa a zvláštní okolnosti', className: 'fg-wide', body: `
      <div class="fg-tabs" role="tablist" aria-label="Nástroje">
        <button type="button" role="tab" class="${S.toolsTab === 'time' ? 'active' : ''}" aria-selected="${S.toolsTab === 'time'}" data-fg-tab="time">Časová osa</button>
        <button type="button" role="tab" class="${S.toolsTab === 'context' ? 'active' : ''}" aria-selected="${S.toolsTab === 'context'}" data-fg-tab="context">Zvláštní okolnosti</button>
      </div>
      ${S.toolsTab === 'time' ? timeTab : contextTab}` });
  }

  function cprElapsed() {
    return S.cpr.startedAt ? Math.floor((Date.now() - S.cpr.startedAt) / 1000) : 0;
  }

  function renderCpr() {
    const cpr = S.cpr;
    if (!cpr.startedAt) {
      return modalShell({ kicker: 'DOSPĚLÝ • RESUSCITACE', title: 'Resuscitace', className: 'fg-wide fg-cpr', body: `
        <div class="fg-cpr-start">
          <div class="fg-cpr-priorities">
            <span>1</span><p>Rozpoznat zástavu, přivolat pomoc a začít stlačovat hrudník.</p>
            <span>2</span><p>Připojit defibrilátor a řídit se zobrazeným srdečním rytmem.</p>
            <span>3</span><p>Hledat napravitelné příčiny a co nejméně přerušovat stlačování.</p>
          </div>
          <button type="button" class="btn fg-danger-btn fg-cpr-start-btn" data-fg="cpr-start">Zahájit časovač resuscitace</button>
          <button type="button" class="btn ghost" data-fg="cpr-death-confirmed">Úmrtí již bylo potvrzeno</button>
        </div>` });
    }
    const actionBtn = (key, label, extraClass = '') => {
      const count = key === 'shock' ? cpr.shocks : cpr.counts[key];
      const confirmed = S.recent === `cpr:${key}`;
      return `<button type="button" class="${extraClass}${count ? ' has-record' : ''}${confirmed ? ' is-confirmed' : ''}" data-fg-cpr="${key}">${confirmed ? 'Zapsáno ✓' : label}${count ? `<small>${count}×</small>` : ''}</button>`;
    };
    return modalShell({ kicker: 'DOSPĚLÝ • RESUSCITACE', title: 'Resuscitace', className: 'fg-wide fg-cpr', dismissible: false, body: `
      <p class="fg-cpr-lock" role="status"><span aria-hidden="true">●</span>Resuscitační režim zůstane otevřený, dokud nebude obnoven oběh nebo potvrzeno úmrtí osoby.</p>
      <div class="fg-cpr-dashboard">
        <div><span>CELKOVÝ ČAS</span><b data-fg-cpr-total>${formatDuration(cprElapsed())}</b></div>
        <div class="fg-cycle"><span>DALŠÍ 2MIN KONTROLA</span><b data-fg-cpr-cycle>—</b><div><span data-fg-cpr-bar></span></div></div>
        <div><span>VÝBOJE</span><b>${cpr.shocks}</b></div>
      </div>
      <div class="fg-cpr-actions">
        ${actionBtn('rhythm', 'Kontrola rytmu')}
        ${actionBtn('shock', 'Zapsat výboj', 'fg-shock')}
        ${actionBtn('adrenaline', 'Adrenalin IV/IO')}
        ${actionBtn('amiodarone', 'Amiodaron IV/IO')}
        ${actionBtn('airway', 'Dýchací cesty / CO₂')}
        <button type="button" class="fg-cpr-death" data-fg="cpr-death">Resuscitace ukončena — osoba zemřela</button>
        <button type="button" class="fg-rosc" data-fg="cpr-rosc">Obnoven oběh</button>
      </div>
      <div class="fg-causes">
        <div><b>TĚLO</b><span>Nedostatek kyslíku</span><span>Velká ztráta krve nebo tekutin</span><span>Porucha minerálů nebo látkové přeměny</span><span>Silné prochladnutí</span></div>
        <div><b>PŘEKÁŽKA</b><span>Přetlak vzduchu v hrudníku</span><span>Tlak tekutiny kolem srdce</span><span>Otrava nebo předávkování</span><span>Krevní sraženina v srdci nebo plicích</span></div>
      </div>
      <div class="fg-warning">Načasování léčiv, energie výboje a další postup se řídí platným interním protokolem. Časovač nenahrazuje vedoucího týmu ani defibrilátor.</div>` });
  }

  function updateCprClock() {
    if (S.modal !== 'cpr' || !S.cpr.startedAt) return;
    const elapsed = cprElapsed();
    const cycleElapsed = elapsed % 120;
    const cycleRemaining = cycleElapsed === 0 && elapsed > 0 ? 0 : 120 - cycleElapsed;
    const total = $one('[data-fg-cpr-total]');
    if (total) total.textContent = formatDuration(elapsed);
    const cycle = $one('[data-fg-cpr-cycle]');
    if (cycle) cycle.textContent = formatDuration(cycleRemaining);
    const bar = $one('[data-fg-cpr-bar]');
    if (bar) bar.style.width = `${(cycleElapsed / 120) * 100}%`;
  }

  // ---------- závěrečný záznam ----------
  function responder() {
    const user = options.user || {};
    return [user.callsign, user.name].filter(Boolean).join(' ') || 'Neznámý ošetřující';
  }

  function buildReportText(assessment) {
    const data = DATA();
    const R = S.report;
    const sorted = [...S.records].sort((a, b) => a.at - b.at);
    const line = (record) => `• ${formatClock(record.at)} | ${record.phase ? `[${record.phase}] ` : ''}${record.title}${record.detail ? ` — ${record.detail}` : ''}`;
    const chronology = sorted.length ? sorted.map(line).join('\n') : '• Bez zaznamenaných kroků.';
    const medications = sorted.filter((record) => record.category === 'Lék');
    const medicationList = medications.length ? medications.map((record) => `• ${formatClock(record.at)} | ${record.title}${record.detail ? ` — ${record.detail}` : ''}`).join('\n') : '• Bez zaznamenaného podání.';
    const episodes = [];
    for (const record of sorted) {
      if (record.category === 'Událost' && record.title.startsWith('Zhoršení stavu')) { episodes.push({ at: record.at, records: [] }); continue; }
      const active = episodes[episodes.length - 1];
      if (!active) continue;
      const important = record.category === 'Úkon' || record.category === 'Lék' || record.category === 'Událost'
        || (record.category === 'Krok' && (record.choiceTone === 'danger' || record.choiceTone === 'warning'));
      if (important) active.records.push(record);
    }
    const deterioration = episodes.length
      ? episodes.map((episode, index) => [`**${index + 1}. zhoršení — ${formatClock(episode.at)}**`, ...(episode.records.length ? episode.records.map(line) : ['• Bez dalšího zaznamenaného závažného nálezu nebo úkonu.'])].join('\n')).join('\n\n')
      : '• Zhoršení stavu nebylo zaznamenáno.';
    const recordedEnd = assessment.endedAt ?? R.generatedAt;
    const duration = S.callStartedAt ? formatDuration((recordedEnd - S.callStartedAt) / 1000) : 'Nezjištěna';
    const assessmentLines = assessment.items.length ? assessment.items.map((item) => `• **${item.label}:** ${item.value}`).join('\n') : '• Bez dostatku zaznamenaných voleb.';
    return [
      '**ZÁZNAM O ZRANĚNÉ OSOBĚ**', '',
      '**OŠETŘUJÍCÍ**', `**Jméno:** ${responder()}`, '**Department:** EMS', '',
      '**PACIENT**',
      `**Jméno:** ${R.name.trim() || 'Nezjištěno'}`,
      `**Pohlaví:** ${R.sex}`,
      `**Místo převzetí:** ${R.location}`,
      `**Zahájení výjezdu:** ${S.callStartedAt ? formatReportDate(S.callStartedAt) : 'Nezjištěno'}`,
      `**Doba zaznamenané péče:** ${duration}`,
      `**Zvláštní okolnosti:** ${S.riskFlags.length ? S.riskFlags.map((flag) => data.riskLabels[flag]).join(', ') : 'Bez označených zvláštních okolností'}`, '',
      '**KONEČNÝ STAV OSOBY**',
      `**Výsledek:** ${assessment.outcome}`,
      ...(assessment.endedAt ? [`**Čas zaznamenání úmrtí:** ${formatReportDate(assessment.endedAt)}`] : []),
      assessmentLines, '',
      '**ZHORŠENÍ STAVU**', deterioration, '',
      '**PRŮBĚH VYŠETŘENÍ A OŠETŘENÍ**', chronology, '',
      '**PODANÉ LÉKY**', medicationList, '',
      `**Záznam vytvořen:** ${formatReportDate(R.generatedAt)}`,
    ].join('\n');
  }

  function renderReport() {
    const data = DATA();
    const R = S.report;
    const assessment = buildPatientAssessment(S.records);
    if (!R.generatedAt) {
      const optionButtons = (list, field, extraClass = '') => `<div class="fg-option-grid ${extraClass}">${list.map((option) => `<button type="button" class="${R[field] === option ? 'active' : ''}" aria-pressed="${R[field] === option}" data-fg-report="${field}" data-value="${esc(option)}">${esc(option)}</button>`).join('')}</div>`;
      return modalShell({ kicker: 'ZÁVĚR VÝJEZDU', title: 'Vygenerovat záznam o zraněné osobě', className: 'fg-wide fg-report', body: `
        <div class="fg-report-form">
          <p class="fg-intro">Jméno pacienta je volitelné. Pohlaví a místo převzetí jsou pro vytvoření záznamu povinné.</p>
          <section class="fg-report-section">
            <header><span>01</span><div><b>Ošetřující</b><small>Doplněno z tvého přihlášení</small></div></header>
            <p class="fg-responder">${esc(responder())} · EMS</p>
          </section>
          <section class="fg-report-section">
            <header><span>02</span><div><b>Pacient</b><small>Základní údaje a výsledný stav osoby</small></div></header>
            <label>Jméno pacienta — volitelné<input type="text" id="fgPatientName" maxlength="120" value="${esc(R.name)}" placeholder="Při neznámé totožnosti ponechte prázdné"></label>
            <fieldset><legend>Pohlaví pacienta</legend>${optionButtons(['Muž', 'Žena', 'Nezjištěno'], 'sex')}</fieldset>
            <fieldset><legend>Oblast převzetí pacienta</legend>${optionButtons(data.pickupLocations, 'location', 'locations')}</fieldset>
            <section class="fg-assessment${assessment.isDeceased ? ' is-deceased' : ''}" aria-label="Automatické zhodnocení stavu">
              <div><span>AUTOMATICKÉ ZHODNOCENÍ</span><b>${esc(assessment.outcome)}</b></div>
              ${assessment.items.length ? `<dl>${assessment.items.map((item) => `<div><dt>${esc(item.label)}</dt><dd>${esc(item.value)}</dd></div>`).join('')}</dl>` : '<p>Pro zhodnocení zatím nejsou zaznamenané potřebné volby.</p>'}
              <small>Sestaveno automaticky z kliknutí v průvodci. Nezjištěné údaje se neuvádějí.</small>
            </section>
          </section>
          <button type="button" class="btn primary fg-full" data-fg="report-generate"${R.sex && R.location ? '' : ' disabled'}>Vygenerovat záznam</button>
        </div>` });
    }
    const report = buildReportText(assessment);
    const saved = R.saveStatus === 'saved';
    return modalShell({ kicker: 'ZÁVĚR VÝJEZDU', title: 'Vygenerovat záznam o zraněné osobě', className: 'fg-wide fg-report', body: `
      <div class="fg-generated">
        <header class="fg-ready${saved ? ' is-saved' : ''}"><span aria-hidden="true">${saved ? '✓' : '▤'}</span><div><small>${saved ? 'ZÁZNAM ULOŽEN' : 'ZÁZNAM JE PŘIPRAVEN'}</small><b>${esc(R.name.trim() || 'Neznámá osoba')}</b><p>${esc(R.location)} • ${formatReportDate(R.generatedAt)}</p></div></header>
        <section class="fg-archive">
          <div class="fg-archive-head"><span aria-hidden="true">▣</span><div><b>Záznamy výjezdů</b><small>Uloží kompletní průběh výjezdu do záznamů na webu, kde ho lze dohledat podle pacienta i ošetřujícího.</small></div></div>
          ${options.save ? `<button type="button" class="btn primary" data-fg="report-save"${R.saveStatus === 'saving' || saved ? ' disabled' : ''}>${R.saveStatus === 'saving' ? 'Ukládám…' : saved ? 'Uloženo ✓' : 'Uložit do záznamů výjezdů'}</button>
            ${saved ? `<p class="fg-save-ok" role="status">Záznam byl uložen.${options.recordsHref ? ` <a href="${esc(options.recordsHref)}">Otevřít záznamy výjezdů →</a>` : ''}</p>` : ''}
            ${R.saveStatus === 'error' ? `<p class="fg-save-error" role="alert">${esc(R.saveError)}</p>` : ''}` : '<p class="fg-intro">Ukládání záznamů teď není dostupné. Záznam lze zkopírovat.</p>'}
        </section>
        <button type="button" class="fg-new-call" data-fg="report-new-call"><span aria-hidden="true">＋</span><span><b>Začít nový záznam</b><small>Dosavadní průběh bude odstraněn až po potvrzení</small></span><i aria-hidden="true">→</i></button>
        <details class="fg-preview" open><summary><span>Náhled úplného záznamu</span><small>Zobrazit nebo skrýt celý průběh</small></summary><pre>${esc(report)}</pre></details>
        <div class="fg-report-actions">
          <button type="button" class="btn primary" data-fg="report-copy">${R.copied ? 'Zkopírováno' : 'Zkopírovat záznam'}</button>
          ${saved ? '' : '<button type="button" class="btn ghost" data-fg="report-edit">Upravit údaje</button>'}
        </div>
      </div>` });
  }

  async function saveReport() {
    const R = S.report;
    if (!options.save || R.saveStatus === 'saving' || R.saveStatus === 'saved') return;
    const assessment = buildPatientAssessment(S.records);
    R.saveStatus = 'saving';
    R.saveError = '';
    render();
    try {
      const result = await options.save({
        patientName: R.name.trim(),
        sex: R.sex,
        location: R.location,
        startedAt: S.callStartedAt,
        generatedAt: R.generatedAt,
        riskFlags: S.riskFlags.map((flag) => DATA().riskLabels[flag]),
        outcome: assessment.outcome,
        assessment: assessment.items,
        deceased: assessment.isDeceased,
        records: [...S.records].sort((a, b) => a.at - b.at).map(({ at, category, title, detail, phase }) => ({ at, category, title, detail: detail || '', phase: phase || '' })),
        report: buildReportText(assessment),
      });
      R.saveStatus = 'saved';
      R.savedId = result?.id || null;
    } catch (error) {
      R.saveStatus = 'error';
      R.saveError = error?.message || 'Záznam se nepodařilo uložit. Zkuste to znovu.';
    }
    render();
  }

  // ---------- události ----------
  function bind() {
    const data = DATA();
    const current = node();
    const actions = {
      tools: () => { S.modal = 'tools'; render(); },
      cpr: () => { S.modal = 'cpr'; render(); },
      'new-call': requestNewCall,
      restart: () => jumpToX('Zahájeno kontrolní XABCDE'),
      back: goBack,
      deteriorate: () => jumpToX('Zhoršení stavu — zahájeno nové XABCDE'),
      report: () => { S.modal = 'report'; render(); },
      close: closeModal,
      'death-cancel': closeDeathConfirmation,
      'death-confirm': confirmDeath,
      'newcall-cancel': () => { S.modal = S.returnToReportAfterNewCall ? 'report' : null; S.returnToReportAfterNewCall = false; render(); },
      'newcall-confirm': startNewCall,
      'newcall-fill': () => { S.returnToReportAfterNewCall = false; S.modal = 'report'; render(); },
      'newcall-save': async () => {
        await saveReport();
        if (S.report.saveStatus === 'saved') startNewCall();
        else { S.modal = 'report'; render(); }
      },
      'restored-ok': () => { S.restored = false; render(); },
      'custom-event': () => {
        const label = S.customEvent.label.trim();
        if (!label || !S.customEvent.at) return;
        addEvent(label, new Date(S.customEvent.at).getTime());
        S.customEvent = { label: '', at: toLocalDateTime(Date.now()) };
        flashConfirm('event:custom');
        render();
      },
      'tools-death': () => requestDeath(false, 'tools'),
      'end-call': () => {
        if (!confirm(`${hasUnsavedCall() ? 'Záznam tohoto výjezdu ještě není uložený! ' : ''}Ukončit tento výjezd a odstranit jeho časovou osu a provedené kroky?`)) return;
        endCall();
      },
      'cpr-start': () => {
        S.cpr.startedAt = Date.now();
        createRecord('Úkon', 'Zahájena resuscitace', undefined, undefined, true);
        render();
      },
      'cpr-death-confirmed': () => requestDeath(false, 'cpr'),
      'cpr-death': () => requestDeath(true, 'cpr', cprElapsed()),
      'cpr-rosc': () => {
        createRecord('Úkon', 'Obnoven vlastní krevní oběh', undefined, undefined, true);
        S.cpr = freshCpr();
        S.modal = null;
        S.history = [];
        S.currentId = 'x_start';
        render({ focusCard: true });
      },
      'report-generate': () => { S.report.generatedAt = Date.now(); S.report.saveStatus = 'idle'; S.report.saveError = ''; render(); },
      'report-edit': () => { S.report.generatedAt = null; S.report.saveStatus = 'idle'; S.report.saveError = ''; render(); },
      'report-save': saveReport,
      'report-new-call': () => { S.returnToReportAfterNewCall = true; S.modal = 'newcall'; render(); },
      'report-copy': async () => {
        try {
          await navigator.clipboard.writeText(buildReportText(buildPatientAssessment(S.records)));
          S.report.copied = true;
          render();
          setTimeout(() => { S.report.copied = false; render(); }, 1800);
        } catch {
          prompt('Zkopíruj záznam (Ctrl+C):', buildReportText(buildPatientAssessment(S.records)));
        }
      },
    };
    $all('[data-fg]').forEach((element) => {
      element.onclick = () => actions[element.dataset.fg]?.();
    });
    $all('[data-fg-choice]').forEach((button) => {
      button.onclick = () => handleChoice(current.choices[Number(button.dataset.fgChoice)]);
    });
    $all('[data-fg-med]').forEach((button) => {
      button.onclick = () => {
        const medication = data.medications.find((item) => item.id === button.dataset.fgMed);
        createRecord('Lék', medication.name, medication.route, current.phase, true);
        flashConfirm(`medication:${medication.id}`);
        render();
      };
    });
    $all('[data-fg-quick]').forEach((button) => {
      button.onclick = () => {
        const action = (data.contextualActions[S.currentId] || [])[Number(button.dataset.fgQuick)];
        createRecord(action.category, action.label, action.detail, current.phase, true);
        flashConfirm(`action:${action.label}`);
        render();
      };
    });
    $all('[data-fg-tab]').forEach((button) => { button.onclick = () => { S.toolsTab = button.dataset.fgTab; render(); }; });
    $all('[data-fg-event]').forEach((button) => {
      button.onclick = () => {
        const label = data.quickEventLabels[Number(button.dataset.fgEvent)];
        addEvent(label);
        flashConfirm(`event:${label}`);
        render();
      };
    });
    $all('[data-fg-remove]').forEach((button) => { button.onclick = () => { removeRecord(button.dataset.fgRemove); render(); }; });
    $all('[data-fg-risk]').forEach((button) => {
      button.onclick = () => {
        const flag = button.dataset.fgRisk;
        S.riskFlags = S.riskFlags.includes(flag) ? S.riskFlags.filter((item) => item !== flag) : [...S.riskFlags, flag];
        render();
      };
    });
    $all('[data-fg-cpr]').forEach((button) => {
      button.onclick = () => {
        const key = button.dataset.fgCpr;
        if (key === 'shock') {
          S.cpr.shocks += 1;
          createRecord('Úkon', 'Výboj defibrilátoru', `Pořadí: ${S.cpr.shocks}`, undefined, true);
        } else {
          const [category, title, detail] = {
            rhythm: ['Úkon', 'Zkontrolován srdeční rytmus'],
            adrenaline: ['Lék', 'Adrenalin při resuscitaci', 'Do žíly (IV) nebo do kosti (IO)'],
            amiodarone: ['Lék', 'Amiodaron při resuscitaci', 'Do žíly (IV) nebo do kosti (IO)'],
            airway: ['Úkon', 'Zajištěny dýchací cesty a kontrolován vydechovaný CO₂'],
          }[key];
          createRecord(category, title, detail, undefined, true);
          S.cpr.counts[key] = (S.cpr.counts[key] || 0) + 1;
        }
        flashConfirm(`cpr:${key}`);
        render();
      };
    });
    $all('[data-fg-report]').forEach((button) => { button.onclick = () => { S.report[button.dataset.fgReport] = button.dataset.value; render(); }; });
    const patientName = $one('#fgPatientName');
    if (patientName) patientName.oninput = () => { S.report.name = patientName.value; };
    const eventLabel = $one('#fgEventLabel');
    const eventAt = $one('#fgEventAt');
    const syncCustom = () => {
      S.customEvent = { label: eventLabel.value, at: eventAt.value };
      const add = $one('[data-fg="custom-event"]');
      if (add) add.disabled = !(S.customEvent.label.trim() && S.customEvent.at);
    };
    if (eventLabel) { eventLabel.oninput = syncCustom; eventAt.oninput = syncCustom; }
    const glove = $one('#fgGlove');
    if (glove) glove.onchange = () => setGloveMode(glove.checked);
    const backdrop = $one('.fg-backdrop');
    if (backdrop) backdrop.onmousedown = (event) => { if (event.target === backdrop && backdrop.dataset.fgBackdrop) closeModal(); };
    updateCprClock();
  }

  function closeModal() {
    if (S.modal === 'cpr' && S.cpr.startedAt) return; // během resuscitace nejde zavřít
    if (S.modal === 'death') { closeDeathConfirmation(); return; }
    if (S.modal === 'newcall') { S.modal = S.returnToReportAfterNewCall ? 'report' : null; S.returnToReportAfterNewCall = false; render(); return; }
    S.modal = null;
    render();
  }

  function onKeydown(event) {
    if (event.key !== 'Escape' || !root?.isConnected || !S.modal) return;
    const backdrop = $one('.fg-backdrop');
    if (backdrop?.dataset.fgBackdrop) closeModal();
  }

  // Hodiny v nástrojích a resuscitaci; běží jen, když je průvodce na stránce.
  function ensureTicker() {
    if (tickTimer) return;
    tickTimer = setInterval(() => {
      if (!root?.isConnected) {
        clearInterval(tickTimer);
        tickTimer = null;
        document.removeEventListener('keydown', onKeydown);
        if (portal) portal.innerHTML = '';
        return;
      }
      updateCprClock();
      if (S.modal === 'tools') {
        const now = Date.now();
        $all('[data-fg-ago]').forEach((element) => { element.textContent = formatDuration((now - Number(element.dataset.fgAgo)) / 1000); });
      }
    }, 250);
  }

  window.FieldGuide = {
    mount(container, mountOptions = {}) {
      root = container;
      portal = document.getElementById('fgPortal');
      if (!portal) {
        portal = document.createElement('div');
        portal.id = 'fgPortal';
        document.body.appendChild(portal);
      }
      options = { ...options, ...mountOptions };
      restoreCall();
      document.removeEventListener('keydown', onKeydown);
      document.addEventListener('keydown', onKeydown);
      render();
    },
    // for tests
    buildPatientAssessment,
  };
})();

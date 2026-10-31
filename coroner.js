// Záznamy o úmrtí — soudnělékařská pitevní zpráva, as the coroners write it
// on paper (sections I–XII). Loaded only on a department page that has the
// section switched on; the server decides who may see or change a case.
(() => {
  'use strict';

  const esc = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  const czDate = (iso) => (iso ? new Date(iso).toLocaleDateString('cs-CZ', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
  const czDateTime = (iso) => (iso ? new Date(iso).toLocaleString('cs-CZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
  const localInput = (date = new Date()) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const fromLocal = (value) => (value ? new Date(value).toISOString() : '');

  const YES_NO = [['yes', 'Ano'], ['no', 'Ne']];
  const MANNERS = [['natural', 'Přirozená'], ['accident', 'Nešťastná náhoda'], ['suicide', 'Sebevražda'], ['homicide', 'Vražda (cizí zavinění)'], ['undetermined', 'Neurčeno']];
  const MANNER_LABEL = Object.fromEntries(MANNERS);

  // The report, section by section — keys are what the server stores.
  // type: text | area | date | datetime | radio | checks ; doc: how the paper shows a list
  const SECTIONS = [
    { id: 'I', title: 'Administrativní a identifikační údaje', fields: [
      { key: 'caseNumber', label: 'Case Identification Number', type: 'auto' },
      { key: 'name', label: 'Jméno a příjmení zesnulého', type: 'text', half: true },
      { key: 'dob', label: 'Datum narození (DoB)', type: 'date', half: true },
      { key: 'receivedAt', label: 'Datum a čas přijetí těla', type: 'datetime', half: true },
      { key: 'autopsyAt', label: 'Datum a čas provedení pitvy', type: 'datetime', half: true },
      { key: 'foundPlace', label: 'Místo nálezu těla', type: 'area' },
      { key: 'foundCircumstances', label: 'Okolnosti nálezu', type: 'area' },
    ] },
    { id: 'II', title: 'Identita zesnulé osoby', fields: [
      { key: 'identity', label: 'Jméno a příjmení', type: 'radio', options: [['documents', 'Totožnost potvrzena oficiálními doklady'], ['forensic', 'Totožnost stanovena na základě forenzní identifikace'], ['unknown', 'Totožnost dosud nezjištěna']], column: true },
      { key: 'sex', label: 'Pohlaví', type: 'radio', options: [['male', 'Muž'], ['female', 'Žena'], ['undetermined', 'Nelze s jistotou určit']] },
      { key: 'age', label: 'Odhadovaný věk', type: 'text', half: true },
      { key: 'heightWeight', label: 'Tělesná výška a hmotnost', type: 'text', half: true, placeholder: 'např. 180 cm, 80 kg' },
      { key: 'ethnic', label: 'Etnické znaky (pokud relevantní)', type: 'text' },
    ] },
    { id: 'III', title: 'Odhad času úmrtí (Time of Death Estimation)', fields: [
      { key: 'tod', label: 'Předpokládaný čas úmrtí (TOD)', type: 'text', half: true, placeholder: 'např. 22:35' },
      { key: 'todMethods', label: 'Metody použité ke stanovení', type: 'checks', column: true, options: [['rigor', 'Posmrtná ztuhlost (rigor mortis – rozsah, fáze)'], ['algor', 'Posmrtné ochlazování těla (algor mortis)'], ['livor', 'Posmrtné skvrny (livor mortis – lokalizace, fixace)'], ['decomposition', 'Rozkladné změny (stupeň autolýzy a hniloby)'], ['environment', 'Vliv okolního prostředí (teplota, vlhkost, poloha těla)']] },
      { key: 'todConclusion', label: 'Závěr k času úmrtí', type: 'area' },
    ] },
    { id: 'IV', title: 'Vnější prohlídka těla', fields: [
      { key: 'bodyState', label: 'Celkový stav těla', type: 'area' },
      { key: 'bodyPosition', label: 'Poloha těla při nálezu', type: 'area' },
      { key: 'clothing', label: 'Oděv a osobní věci', type: 'area' },
      { key: 'injLocation', label: 'Viditelná poranění — lokalizace', type: 'area', bullet: 'LOKALIZACE' },
      { key: 'injType', label: 'Viditelná poranění — typ poranění', type: 'area', bullet: 'TYP PORANĚNÍ' },
      { key: 'injSize', label: 'Viditelná poranění — rozměry a hloubka', type: 'area', bullet: 'ROZMĚRY A HLOUBKA' },
      { key: 'injVital', label: 'Viditelná poranění — známky vitální reakce', type: 'area', bullet: 'ZNÁMKY VITÁLNÍ REAKCE' },
      { key: 'defensive', label: 'Známky obranných poranění', type: 'radio', options: YES_NO, half: true },
      { key: 'blood', label: 'Přítomnost krevních stop', type: 'radio', options: YES_NO, half: true },
      { key: 'bloodNote', label: 'Popis krevních stop', type: 'area' },
      { key: 'otherExternal', label: 'Další zevní nálezy', type: 'area' },
    ] },
    { id: 'V', title: 'Vnitřní prohlídka těla', intro: 'Otevření tělních dutin provedeno dle standardního pitevního protokolu.', fields: [
      { key: 'headSkull', label: 'Hlava a krk — stav lebky', type: 'area', group: 'Hlava a krk', bullet: 'STAV LEBKY' },
      { key: 'headBrain', label: 'Hlava a krk — mozková tkáň', type: 'area', group: 'Hlava a krk', bullet: 'MOZKOVÁ TKÁŇ' },
      { key: 'headBleeding', label: 'Hlava a krk — známky krvácení nebo poranění', type: 'area', group: 'Hlava a krk', bullet: 'ZNÁMKY KRVÁCENÍ NEBO PORANĚNÍ' },
      { key: 'chestHeart', label: 'Hrudní dutina — srdce', type: 'area', group: 'Hrudní dutina', bullet: 'SRDCE' },
      { key: 'chestLungs', label: 'Hrudní dutina — plíce', type: 'area', group: 'Hrudní dutina', bullet: 'PLÍCE' },
      { key: 'abdOrgans', label: 'Břišní dutina — játra, slezina, ledviny', type: 'area', group: 'Břišní dutina', bullet: 'JÁTRA, SLEZINA, LEDVINY' },
      { key: 'abdRupture', label: 'Břišní dutina — známky ruptur nebo krvácení', type: 'area', group: 'Břišní dutina', bullet: 'ZNÁMKY RUPTUR NEBO KRVÁCENÍ' },
      { key: 'internalInjuries', label: 'Vnitřní poranění', type: 'area' },
      { key: 'massiveBleeding', label: 'Masivní vnitřní krvácení', type: 'radio', options: YES_NO },
      { key: 'otherPathology', label: 'Další patologické nálezy', type: 'area' },
    ] },
    { id: 'VI', title: 'Toxikologické a laboratorní vyšetření', fields: [
      { key: 'samples', label: 'Odebrané vzorky', type: 'text' },
      { key: 'alcohol', label: 'Alkohol v krvi', type: 'text' },
      { key: 'drugs', label: 'Omamné a psychotropní látky', type: 'radio', options: [['negative', 'Negativní'], ['positive', 'Pozitivní']], column: true, half: true },
      { key: 'drugsNote', label: 'Pozitivní — jaké látky', type: 'text', half: true },
      { key: 'otherToxic', label: 'Další toxické látky', type: 'area' },
    ] },
    { id: 'VII', title: 'Forenzní hodnocení', fields: [
      { key: 'mechanism', label: 'Souvislost zranění s mechanismem smrti', type: 'area' },
      { key: 'course', label: 'Možný průběh události', type: 'area' },
      { key: 'foulPlay', label: 'Známky cizího zavinění', type: 'radio', options: [['yes', 'Ano'], ['no', 'Ne'], ['undetermined', 'Nelze určit']] },
    ] },
    { id: 'VIII', title: 'Příčina smrti (Cause of Death)', fields: [
      { key: 'causeImmediate', label: 'Bezprostřední příčina smrti', type: 'area', required: true },
      { key: 'causeUnderlying', label: 'Základní příčina smrti', type: 'area' },
      { key: 'causeContributing', label: 'Přidružené faktory', type: 'area' },
    ] },
    { id: 'IX', title: 'Způsob smrti (Manner of Death)', fields: [
      { key: 'manner', label: 'Způsob smrti', type: 'radio', options: MANNERS, column: true, required: true },
      { key: 'mannerReason', label: 'Odůvodnění klasifikace', type: 'area' },
    ] },
    { id: 'X', title: 'Důkazní materiál a spolupráce se složkami', fields: [
      { key: 'evidence', label: 'Zajištěné biologické a materiální důkazy', type: 'area' },
      { key: 'handoverSasp', label: 'Důkazy předány SASP', type: 'radio', options: YES_NO, half: true },
      { key: 'handoverProtocol', label: 'Číslo protokolu o předání', type: 'text', half: true, placeholder: 'výchozí = číslo případu' },
    ] },
    { id: 'XI', title: 'Závěrečné stanovisko soudního lékaře', fields: [
      { key: 'conclusion', label: 'Závěrečné stanovisko', type: 'area', required: true, rows: 6 },
    ] },
    { id: 'XII', title: 'Autentizace zprávy', fields: [
      { key: 'rank', label: 'Odborná kvalifikace / hodnost', type: 'text', half: true, placeholder: 'Coroner' },
    ] },
  ];
  const ALL_FIELDS = SECTIONS.flatMap((section) => section.fields);
  const FIELD_LABEL = Object.fromEntries(ALL_FIELDS.map((field) => [field.key, field.label]));
  const HISTORY_LABEL = { create: 'založil/a případ', update: 'upravil/a', close: 'uzavřel/a případ', reopen: 'znovu otevřel/a případ', photo_add: 'přidal/a fotku', photo_delete: 'smazal/a fotku' };

  let root = null;
  let opt = {};
  let view = null; // { list } | { case }
  let listState = { q: '', status: '' };
  let draft = null;
  let dirty = false;
  let tab = 'form';
  let restored = false;

  // Unsaved edits are mirrored to localStorage, so a closed tab or an expired
  // login doesn't lose them. Restored only while the saved case is unchanged.
  const draftKey = (id) => `ems-cr-draft:${id}`;
  const caseStamp = () => JSON.stringify(view.case.data);
  let draftTimer = null;
  function storeDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      if (!view?.case || !dirty) return;
      collect();
      try { localStorage.setItem(draftKey(view.case.id), JSON.stringify({ data: draft, base: caseStamp(), at: Date.now() })); } catch { /* storage full or blocked */ }
    }, 600);
  }
  function dropDraft(id) {
    clearTimeout(draftTimer);
    try { localStorage.removeItem(draftKey(id)); } catch { /* storage blocked */ }
  }
  function loadDraft() {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey(view.case.id)) || 'null');
      if (!saved) return null;
      if (saved.base !== caseStamp() || Date.now() - saved.at > 14 * 864e5) { dropDraft(view.case.id); return null; }
      return saved.data;
    } catch {
      return null;
    }
  }

  async function api(path, init) {
    const response = await fetch(path, { credentials: 'same-origin', cache: 'no-store', ...init });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) throw new Error(result.error || 'Něco se nepovedlo.');
    return result;
  }
  const send = (path, method, body) => api(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  // ---------- seznam případů ----------
  async function showList() {
    root.innerHTML = `<div class="cr-toolbar">
        <input type="search" class="admin-search" id="crSearch" placeholder="Číslo případu, jméno zesnulého nebo koroner…" value="${esc(listState.q)}">
        <select class="roster-filter-select" id="crStatus" aria-label="Stav případu">
          <option value=""${listState.status === '' ? ' selected' : ''}>Všechny případy</option>
          <option value="open"${listState.status === 'open' ? ' selected' : ''}>Otevřené</option>
          <option value="closed"${listState.status === 'closed' ? ' selected' : ''}>Uzavřené</option>
        </select>
        <button type="button" class="btn primary small" id="crNew">＋ Nový případ</button>
      </div>
      <div id="crList"><div class="empty-card">Načítám…</div></div>`;
    let timer = null;
    root.querySelector('#crSearch').oninput = (event) => { listState.q = event.target.value; clearTimeout(timer); timer = setTimeout(loadList, 250); };
    root.querySelector('#crStatus').onchange = (event) => { listState.status = event.target.value; loadList(); };
    root.querySelector('#crNew').onclick = openNewCase;
    loadList();
  }

  async function loadList() {
    const box = root.querySelector('#crList');
    try {
      const params = new URLSearchParams({ departmentId: opt.departmentId });
      if (listState.q.trim()) params.set('q', listState.q.trim());
      if (listState.status) params.set('status', listState.status);
      const result = await api(`/api/coroner/cases?${params}`);
      if (!box.isConnected) return;
      box.innerHTML = result.cases.length ? `<div class="cr-list">${result.cases.map((item) => `
        <a class="cr-row" href="${esc(opt.href(item.id))}">
          <span class="cr-num">${esc(item.caseNumber)}</span>
          <span class="cr-name"><b>${esc(item.deceasedName || 'Neznámá osoba')}</b><small><span class="cr-num-inline">${esc(item.caseNumber)} · ${item.manner ? `${esc(MANNER_LABEL[item.manner])} · ` : ''}</span>založil/a ${esc(item.createdBy)} · ${esc(czDateTime(item.createdAt))}</small></span>
          <span class="cr-manner">${esc(MANNER_LABEL[item.manner] || '—')}</span>
          <span class="cr-chip ${item.status}">${item.status === 'closed' ? 'Uzavřený' : 'Otevřený'}</span>
        </a>`).join('')}</div>`
        : `<div class="empty-card">${listState.q || listState.status ? 'Nic nenalezeno.' : 'Zatím tu není žádný případ. Založ první přes „Nový případ“.'}</div>`;
    } catch (error) {
      if (box.isConnected) box.innerHTML = `<div class="empty-card">${esc(error.message)}</div>`;
    }
  }

  // New case, optionally prefilled from an EMS call record that ended in death.
  function openNewCase() {
    const dialog = document.createElement('div');
    dialog.className = 'cr-dialog-backdrop';
    dialog.innerHTML = `<section class="cr-dialog" role="dialog" aria-modal="true" aria-label="Nový případ">
      <h2>Nový případ</h2>
      <p>Číslo případu se přidělí samo. Můžeš začít s prázdnou zprávou, nebo si údaje předvyplnit ze záznamu výjezdu EMS.</p>
      <input type="search" class="admin-search" id="crCallSearch" placeholder="Hledat záznam výjezdu podle jména…">
      <div class="cr-calls" id="crCalls"><div class="empty-card">Načítám výjezdy…</div></div>
      <div class="cr-dialog-actions"><button type="button" class="btn ghost" data-cr="cancel">Zrušit</button><button type="button" class="btn primary" data-cr="blank">Prázdný případ</button></div>
    </section>`;
    document.body.appendChild(dialog);
    const close = () => dialog.remove();
    dialog.onclick = (event) => { if (event.target === dialog) close(); };
    dialog.querySelector('[data-cr="cancel"]').onclick = close;
    dialog.querySelector('[data-cr="blank"]').onclick = () => { close(); createCase({ receivedAt: new Date().toISOString(), rank: 'Coroner' }); };
    let calls = [];
    const draw = () => {
      const box = dialog.querySelector('#crCalls');
      box.innerHTML = calls.length ? calls.map((record, index) => `<button type="button" class="cr-call" data-call="${index}">
          <b>${esc(record.patientName || 'Neznámá osoba')}</b><small>${esc(czDateTime(record.createdAt))} · ${esc(record.location || '')} · ${esc(record.responder?.name || '')}</small>
          ${record.deceased ? '<span class="cr-chip closed">Úmrtí</span>' : ''}
        </button>`).join('') : '<div class="empty-card">Žádný výjezd nenalezen.</div>';
      box.querySelectorAll('[data-call]').forEach((button) => { button.onclick = () => prefillFromCall(calls[Number(button.dataset.call)], close); });
    };
    const load = async (q = '') => {
      try {
        const result = await api(`/api/call-records?${new URLSearchParams(q ? { q, in: 'patient' } : {})}`);
        // calls that ended in death first
        calls = [...result.records].sort((a, b) => Number(b.deceased) - Number(a.deceased)).slice(0, 12);
      } catch { calls = []; }
      if (dialog.isConnected) draw();
    };
    let timer = null;
    dialog.querySelector('#crCallSearch').oninput = (event) => { clearTimeout(timer); timer = setTimeout(() => load(event.target.value.trim()), 250); };
    load();
  }

  async function prefillFromCall(summary, close) {
    let record = summary;
    try { record = (await api(`/api/call-records/detail?id=${encodeURIComponent(summary.id)}`)).record; } catch { /* the summary is enough */ }
    const death = (record.timeline || []).find((item) => /úmrtí|zemřel|zemřela/i.test(`${item.title} ${item.detail || ''}`));
    const time = death ? new Date(death.at).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }) : '';
    close();
    createCase({
      name: record.patientName || '',
      sex: { 'Muž': 'male', 'Žena': 'female' }[record.sex] || (record.sex ? 'undetermined' : ''),
      foundPlace: record.location || '',
      foundCircumstances: `Osobu ošetřovala posádka EMS (${[record.responder?.callsign, record.responder?.name].filter(Boolean).join(' ')}), výjezd zahájen ${czDateTime(record.startedAt || record.createdAt)}.${record.outcome ? ` Výsledek dle záznamu výjezdu: ${record.outcome}` : ''}`,
      tod: time,
      receivedAt: new Date().toISOString(),
      rank: 'Coroner',
      callRecordId: record.id,
    });
  }

  async function createCase(data) {
    try {
      const result = await send('/api/coroner/case', 'POST', { departmentId: opt.departmentId, data });
      opt.toast?.(`Založen případ ${result.caseNumber}.`);
      location.hash = opt.href(result.id).replace(/^#/, '');
    } catch (error) {
      alert(error.message);
    }
  }

  // ---------- jeden případ ----------
  async function showCase(id) {
    root.innerHTML = '<div class="empty-card">Načítám případ…</div>';
    try {
      view = await api(`/api/coroner/case?id=${encodeURIComponent(id)}`);
    } catch (error) {
      root.innerHTML = `<p><a class="back-link" href="${esc(opt.href(null))}">← Záznamy o úmrtí</a></p><div class="empty-card">${esc(error.message)}</div>`;
      return;
    }
    draft = { ...view.case.data };
    if (!draft.handoverProtocol) draft.handoverProtocol = view.case.caseNumber;
    // cases from before the SASP yes/no: any agency ticked then = handed over
    if (!draft.handoverSasp && Array.isArray(draft.handover) && draft.handover.length) draft.handoverSasp = 'yes';
    dirty = false;
    restored = false;
    const local = view.canEdit ? loadDraft() : null;
    if (local) { draft = { ...draft, ...local }; dirty = true; restored = true; }
    if (tab === 'form' && !view.canEdit) tab = 'doc';
    drawCase();
  }

  function drawCase() {
    const c = view.case;
    root.innerHTML = `
      <a class="back-link" href="${esc(opt.href(null))}">← Záznamy o úmrtí</a>
      <header class="cr-head">
        <div>
          <span class="cr-kicker">PŘÍPAD ${esc(c.caseNumber)}</span>
          <h1>${esc(draft.name || 'Neznámá osoba')}</h1>
          <p><span class="cr-chip ${c.status}">${c.status === 'closed' ? 'Uzavřený' : 'Otevřený'}</span>
            ${c.status === 'closed' ? `uzavřel/a ${esc(c.closedBy)} · ${esc(czDateTime(c.closedAt))}` : `založil/a ${esc(c.createdBy)} · ${esc(czDateTime(c.createdAt))}`}</p>
        </div>
        <div class="cr-head-actions">
          ${view.canClose ? '<button type="button" class="btn primary small" data-cr="close">Uzavřít případ</button>' : ''}
          ${c.status === 'closed' && view.isAdmin ? '<button type="button" class="btn ghost small" data-cr="reopen">Znovu otevřít</button>' : ''}
          ${view.isAdmin ? '<button type="button" class="btn ghost danger small" data-cr="delete">Smazat</button>' : ''}
        </div>
      </header>
      ${c.status === 'closed' && view.isAdmin ? '<p class="cr-note">Případ je uzavřený. Jako admin ho můžeš dál upravovat — každá změna se zapíše do historie.</p>' : ''}
      <nav class="cr-tabs" role="tablist">
        ${[['form', view.canEdit ? 'Formulář' : 'Údaje'], ['doc', 'Dokument / tisk'], ['photos', `Fotky (${view.photos.length})`], ['history', 'Historie']].map(([key, label]) => `<button type="button" role="tab" aria-selected="${tab === key}" class="${tab === key ? 'active' : ''}" data-tab="${key}">${label}</button>`).join('')}
      </nav>
      <div id="crTab"></div>`;
    root.querySelectorAll('[data-tab]').forEach((button) => {
      button.onclick = () => {
        if (tab === 'form') collect();
        tab = button.dataset.tab;
        drawCase();
      };
    });
    const act = (key, fn) => { const button = root.querySelector(`[data-cr="${key}"]`); if (button) button.onclick = fn; };
    act('close', closeCase);
    act('reopen', reopenCase);
    act('delete', deleteCase);
    const box = root.querySelector('#crTab');
    if (tab === 'form') drawForm(box);
    else if (tab === 'doc') box.innerHTML = documentHtml();
    else if (tab === 'photos') drawPhotos(box);
    else drawHistory(box);
    if (tab === 'doc') {
      root.querySelector('[data-cr="print"]').onclick = printDocument;
      paginate();
      fitPaper();
    }
  }

  // ----- formulář -----
  function fieldHtml(field, readonly) {
    const value = draft[field.key];
    const id = `cr-${field.key}`;
    const dis = readonly ? ' disabled' : '';
    const cls = `cr-field${field.half ? ' half' : ''}${field.required ? ' required' : ''}`;
    if (field.type === 'auto') return `<div class="${cls} half"><span class="cr-label">${esc(field.label)}</span><b class="cr-auto">${esc(view.case.caseNumber)}</b></div>`;
    if (field.type === 'radio' || field.type === 'checks') {
      const chosen = field.type === 'checks' ? new Set(Array.isArray(value) ? value : []) : new Set([value]);
      return `<fieldset class="${cls}"><legend class="cr-label">${esc(field.label)}</legend><div class="cr-options${field.column ? ' column' : ''}">
        ${field.options.map(([key, label]) => `<label><input type="${field.type === 'checks' ? 'checkbox' : 'radio'}" name="${id}" value="${esc(key)}"${chosen.has(key) ? ' checked' : ''}${dis}> ${esc(label)}</label>`).join('')}
        ${field.type === 'radio' && !readonly ? `<button type="button" class="cr-clear" data-clear="${esc(field.key)}" title="Zrušit výběr">×</button>` : ''}
      </div></fieldset>`;
    }
    const common = `id="${id}" data-key="${esc(field.key)}"${dis}${field.placeholder ? ` placeholder="${esc(field.placeholder)}"` : ''}`;
    let input;
    if (field.type === 'area') input = `<textarea ${common} rows="${field.rows || 3}">${esc(value || '')}</textarea>`;
    else if (field.type === 'date') input = `<input type="date" ${common} value="${esc(value || '')}">`;
    else if (field.type === 'datetime') input = `<input type="datetime-local" ${common} value="${esc(value ? localInput(new Date(value)) : '')}">`;
    else input = `<input type="text" ${common} value="${esc(value || '')}" autocomplete="off">`;
    return `<label class="${cls}" for="${id}"><span class="cr-label">${esc(field.label)}${field.required ? ' <em>povinné k uzavření</em>' : ''}</span>${input}</label>`;
  }

  function drawForm(box) {
    const readonly = !view.canEdit;
    box.innerHTML = `<form class="cr-form" id="crForm" novalidate>
      ${SECTIONS.map((section) => `<section class="cr-section" id="cr-sec-${section.id}">
        <h2><span>${section.id}.</span> ${esc(section.title)}</h2>
        ${section.intro ? `<p class="cr-intro">${esc(section.intro)}</p>` : ''}
        <div class="cr-grid">${section.fields.map((field) => fieldHtml(field, readonly)).join('')}
          ${section.id === 'XII' ? `<div class="cr-field half"><span class="cr-label">Jméno, datum, podpis a razítko</span><p class="cr-auto-note">${view.case.status === 'closed' ? `${esc(view.case.closedBy)} · ${esc(czDate(view.case.closedAt))}` : 'Doplní se samo podle toho, kdo případ uzavře.'}</p></div>` : ''}
        </div>
      </section>`).join('')}
      ${readonly ? '' : `<div class="cr-savebar"><span id="crDirty" class="${dirty ? 'dirty' : ''}">${restored ? 'Obnoveny neuložené změny z minula' : dirty ? 'Neuložené změny' : 'Vše uloženo'}</span>${restored ? '<button type="button" class="btn ghost small" id="crDiscard">Zahodit</button>' : ''}<button type="submit" class="btn primary">Uložit</button></div>`}
    </form>`;
    const form = box.querySelector('#crForm');
    const markDirty = () => { dirty = true; storeDraft(); const flag = box.querySelector('#crDirty'); if (flag) { flag.textContent = 'Neuložené změny'; flag.classList.add('dirty'); } };
    const discard = box.querySelector('#crDiscard');
    if (discard) discard.onclick = () => {
      if (!confirm('Zahodit obnovené změny a vrátit uloženou verzi?')) return;
      dropDraft(view.case.id);
      showCase(view.case.id);
    };
    form.addEventListener('input', markDirty);
    form.addEventListener('change', markDirty);
    form.querySelectorAll('[data-clear]').forEach((button) => {
      button.onclick = () => { form.querySelectorAll(`[name="cr-${button.dataset.clear}"]`).forEach((input) => { input.checked = false; }); markDirty(); };
    });
    form.onsubmit = (event) => { event.preventDefault(); save(); };
  }

  function collect() {
    const form = root.querySelector('#crForm');
    if (!form || !view.canEdit) return;
    for (const field of ALL_FIELDS) {
      if (field.type === 'auto') continue;
      if (field.type === 'radio') draft[field.key] = form.querySelector(`[name="cr-${field.key}"]:checked`)?.value || '';
      else if (field.type === 'checks') draft[field.key] = [...form.querySelectorAll(`[name="cr-${field.key}"]:checked`)].map((input) => input.value);
      else {
        const input = form.querySelector(`#cr-${field.key}`);
        if (!input) continue;
        draft[field.key] = field.type === 'datetime' ? fromLocal(input.value) : input.value.trim();
      }
    }
  }

  async function save({ quiet = false } = {}) {
    collect();
    const button = root.querySelector('.cr-savebar button');
    if (button) button.disabled = true;
    try {
      await send('/api/coroner/case', 'PUT', { id: view.case.id, data: draft });
      dirty = false;
      restored = false;
      dropDraft(view.case.id);
      root.querySelector('#crDiscard')?.remove();
      view.case.data = { ...draft };
      if (!quiet) opt.toast?.('Uloženo.');
      const flag = root.querySelector('#crDirty');
      if (flag) { flag.textContent = 'Vše uloženo'; flag.classList.remove('dirty'); }
      const title = root.querySelector('.cr-head h1');
      if (title) title.textContent = draft.name || 'Neznámá osoba';
      return true;
    } catch (error) {
      alert(error.message);
      return false;
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function closeCase() {
    if (tab === 'form') collect();
    if (dirty && !(await save({ quiet: true }))) return;
    const missing = ALL_FIELDS.filter((field) => field.required && !(Array.isArray(draft[field.key]) ? draft[field.key].length : String(draft[field.key] || '').trim()));
    if (missing.length) { alert(`Před uzavřením doplň: ${missing.map((field) => field.label).join(', ')}.`); return; }
    if (!confirm('Uzavřít případ? Zpráva se podepíše tvým jménem a dál ji půjde upravit už jen adminem.')) return;
    try {
      await send('/api/coroner/case/close', 'POST', { id: view.case.id });
      opt.toast?.('Případ uzavřen.');
      tab = 'doc';
      showCase(view.case.id);
    } catch (error) {
      alert(error.message);
    }
  }

  async function reopenCase() {
    if (!confirm('Znovu otevřít uzavřený případ? Podpis a datum uzavření se odeberou.')) return;
    try {
      await send('/api/coroner/case/close', 'POST', { id: view.case.id, reopen: true });
      tab = 'form';
      showCase(view.case.id);
    } catch (error) {
      alert(error.message);
    }
  }

  async function deleteCase() {
    if (!confirm(`Smazat případ ${view.case.caseNumber} včetně fotek? Nejde to vzít zpátky.`)) return;
    try {
      await send('/api/coroner/case', 'DELETE', { id: view.case.id });
      opt.toast?.('Případ smazán.');
      dirty = false;
      dropDraft(view.case.id);
      location.hash = opt.href(null).replace(/^#/, '');
    } catch (error) {
      alert(error.message);
    }
  }

  // ----- dokument (jako papírová zpráva) -----
  const box = (checked) => (checked ? '■' : '☐');
  const paras = (text) => esc(text || '').split(/\n{2,}/).map((part) => `<p>${part.replace(/\n/g, '<br>')}</p>`).join('');

  function docField(field) {
    const value = draft[field.key];
    if (field.type === 'auto') return '';
    if (field.type === 'radio' || field.type === 'checks') {
      const chosen = field.type === 'checks' ? new Set(Array.isArray(value) ? value : []) : new Set([value]);
      return `<div class="doc-field"><b>${esc(field.label)}:</b><div class="doc-options${field.column ? ' column' : ''}">${field.options.map(([key, label]) => `<span>${box(chosen.has(key))} ${esc(label)}</span>`).join('')}</div>
        ${field.key === 'drugs' && draft.drugsNote ? '' : ''}</div>`;
    }
    if (field.key === 'drugsNote') return draft.drugs === 'positive' && value ? `<div class="doc-field"><p>Pozitivní: ${esc(value)}</p></div>` : '';
    if (field.bullet) return value ? `<li><b>${esc(field.bullet)}</b> – ${esc(value).replace(/\n/g, '<br>')}</li>` : '';
    if (field.type === 'datetime') return `<div class="doc-field"><b>${esc(field.label)}:</b> ${esc(czDateTime(value) || '—')}</div>`;
    if (field.type === 'date') return `<div class="doc-field"><b>${esc(field.label)}:</b> ${esc(value ? czDate(value) : '—')}</div>`;
    if (field.type === 'text') return `<div class="doc-field"><b>${esc(field.label)}:</b> ${esc(value || '—')}</div>`;
    return `<div class="doc-field"><b>${esc(field.label)}:</b>${value ? paras(value) : '<p>—</p>'}</div>`;
  }

  function docSection(section) {
    const parts = [];
    let bullets = [];
    let group = null;
    const flush = () => { if (bullets.length) parts.push(`${group ? `<div class="doc-group">${esc(group)}:</div>` : '<div class="doc-group">Viditelná poranění:</div>'}<ul class="doc-bullets">${bullets.join('')}</ul>`); bullets = []; };
    for (const field of section.fields) {
      if (field.bullet) {
        if ((field.group || null) !== group) { flush(); group = field.group || null; }
        const item = docField(field);
        if (item) bullets.push(item);
        continue;
      }
      flush();
      group = null;
      if (section.id === 'XII' || field.key === 'name' || field.key === 'dob') continue; // XII and the name/DoB row are drawn separately
      parts.push(docField(field));
    }
    flush();
    return parts.join('');
  }

  function documentHtml() {
    const c = view.case;
    const closed = c.status === 'closed';
    const surname = String(c.closedBy || '').trim().split(/\s+/).pop() || '';
    const photos = view.photos;
    return `<div class="cr-doc-actions"><button type="button" class="btn primary small" data-cr="print">Vytisknout / uložit jako PDF</button>${closed ? '' : '<span>Případ ještě není uzavřený — zpráva zatím není podepsaná.</span>'}${dirty ? '<span class="dirty">Zobrazeny i neuložené změny.</span>' : ''}</div>
      <div class="cr-paper-wrap"><article class="cr-paper" id="crPrint">
        <div class="doc-watermark" aria-hidden="true"></div>
        <header class="doc-office"><div>SAN ANDREAS MEDICAL SERVICES</div><div>SAMS CORONER DIVISION</div></header>
        <hr>
        <h1 class="doc-title">SOUDNĚLÉKAŘSKÁ PITEVNÍ ZPRÁVA</h1>
        <p class="doc-sub">(FORENSIC AUTOPSY REPORT)</p>
        <hr>
        ${SECTIONS.map((section) => `<section class="doc-section">
          <h2>${section.id}. ${esc(section.title.toUpperCase())}</h2>
          ${section.id === 'I' ? `<div class="doc-idrow"><div><b>Case Identification Number: ${esc(c.caseNumber)}</b><br><b>Interní spisová značka: ${esc(c.caseNumber)}</b></div><div><b>${esc(draft.name || 'Neznámá osoba')}</b><br><b>DoB</b> <u>${esc(draft.dob ? draft.dob.split('-').reverse().join('/') : '—')}</u></div></div>` : ''}
          ${section.intro ? `<p>${esc(section.intro)}</p>` : ''}
          ${docSection(section)}
          ${section.id === 'XII' ? `<div class="doc-auth">
            <div class="doc-auth-text">
              <div><b>Jméno soudního lékaře:</b> ${esc(closed ? c.closedBy : '— (doplní se při uzavření)')}</div>
              <div><b>Odborná kvalifikace / hodnost:</b> ${esc(draft.rank || 'Coroner')}</div>
              <div><b>Datum vyhotovení zprávy:</b> ${esc(closed ? czDate(c.closedAt) : '—')}</div>
              <div class="doc-sign"><b>Podpis:</b> <span class="doc-signature">${closed ? esc(surname) : ''}</span></div>
              <div><b>Oficiální razítko úřadu</b></div>
            </div>
            ${closed ? `<figure class="doc-stamp"><img src="/assets/coroner-stamp.webp" alt="Razítko SAMS Coroner Division"><figcaption><b>${esc(c.closedBy)}</b><span>${esc(draft.rank || 'Coroner')}</span></figcaption></figure>` : ''}
          </div>` : ''}
        </section>`).join('')}
        ${photos.length ? `<section class="doc-section doc-photos"><h2>PŘÍLOHA: FOTODOKUMENTACE</h2>
          <div class="doc-photo-grid">${photos.map((photo, index) => `<figure><img src="/api/coroner/photo?id=${encodeURIComponent(photo.id)}" alt=""><figcaption>${index + 1}. ${esc(photo.caption || photo.filename)}</figcaption></figure>`).join('')}</div></section>` : ''}
      </article></div>`;
  }

  // The report is cut into real A4 sheets (each with the watermark, a running
  // header and page numbers), so the screen shows exactly what prints.
  // Blocks are moved one by one onto a page until it overflows; lists, photo
  // grids and long text fields continue on the next page in a copy of their box.
  const SPLIT = (el) => el.matches('ul.doc-bullets, .doc-photo-grid') || (el.matches('.doc-field') && el.querySelector(':scope > p'));
  function paginate() {
    const paper = root.querySelector('article#crPrint');
    if (!paper) return;
    const caseNumber = view.case.caseNumber;
    const name = draft.name || 'Neznámá osoba';
    const watermark = paper.querySelector('.doc-watermark');
    const blocks = [];
    let boxSeq = 0;
    const take = (el, section) => {
      if (SPLIT(el)) {
        const id = ++boxSeq;
        [...el.children].forEach((child) => blocks.push({ el: child, section, box: { id, tag: el.tagName, className: el.className }, keep: child.tagName === 'B' }));
      } else blocks.push({ el, section, keep: el.matches('h2, .doc-group') });
    };
    let sectionSeq = 0;
    const top = [];
    for (const child of [...paper.children]) {
      if (child === watermark) continue;
      if (child.matches('section.doc-section')) {
        const section = { id: ++sectionSeq, className: child.className };
        [...child.children].forEach((part) => take(part, section));
      } else top.push(child);
    }

    const book = document.createElement('div');
    book.className = 'cr-pages';
    book.id = 'crPrint';
    paper.replaceWith(book);
    const pages = [];
    let body = null;
    const newPage = () => {
      const page = document.createElement('article');
      page.className = 'cr-paper cr-page';
      if (watermark) page.append(watermark.cloneNode(true));
      if (pages.length) {
        const run = document.createElement('header');
        run.className = 'cr-run';
        run.innerHTML = `<span>SAMS CORONER DIVISION</span><span>Pitevní zpráva č. ${esc(caseNumber)} · ${esc(name)}</span>`;
        page.append(run);
      }
      body = document.createElement('div');
      body.className = 'cr-page-body';
      if (!pages.length) body.append(...top);
      page.append(body);
      const foot = document.createElement('footer');
      foot.className = 'cr-page-foot';
      foot.innerHTML = `<span>Soudnělékařská pitevní zpráva č. ${esc(caseNumber)} · SAN ANDREAS MEDICAL SERVICES</span><span class="cr-page-no"></span>`;
      page.append(foot);
      book.append(page);
      pages.push(page);
    };
    const containerFor = (block) => {
      let host = body.lastElementChild;
      if (!host || host.dataset.section !== String(block.section.id)) {
        host = document.createElement('section');
        host.className = block.section.className;
        host.dataset.section = String(block.section.id);
        body.append(host);
      }
      if (!block.box) return host;
      let boxEl = host.lastElementChild;
      if (!boxEl || boxEl.dataset.box !== String(block.box.id)) {
        boxEl = document.createElement(block.box.tag);
        boxEl.className = block.box.className;
        boxEl.dataset.box = String(block.box.id);
        host.append(boxEl);
      }
      return boxEl;
    };
    const removeBlock = (block) => {
      let parent = block.el.parentNode;
      block.el.remove();
      while (parent && parent !== body && !parent.children.length) { const up = parent.parentNode; parent.remove(); parent = up; }
    };
    const overflowing = () => body.scrollHeight > body.clientHeight + 1;

    newPage();
    let onPage = [];
    for (const block of blocks) {
      containerFor(block).append(block.el);
      if (!overflowing() || !onPage.length) { onPage.push(block); continue; }
      removeBlock(block);
      // a heading or a label never stays alone at the bottom of a page
      const carry = [];
      while (onPage.length > 1 && onPage[onPage.length - 1].keep) carry.unshift(onPage.pop());
      carry.forEach(removeBlock);
      newPage();
      onPage = [];
      for (const item of [...carry, block]) { containerFor(item).append(item.el); onPage.push(item); }
    }
    pages.forEach((page, index) => { page.querySelector('.cr-page-no').textContent = `Strana ${index + 1} z ${pages.length}`; });
  }

  // An A4 sheet is wider than a phone or a narrow column — shrink it to fit
  // on screen (the print always uses the real size).
  function fitPaper() {
    const wrap = root.querySelector('.cr-paper-wrap');
    const paper = root.querySelector('#crPrint');
    if (!wrap || !paper) return;
    paper.style.zoom = '';
    const available = wrap.clientWidth - 24;
    const width = (paper.firstElementChild || paper).offsetWidth;
    const scale = Math.min(1, available / width);
    if (scale < 1) paper.style.zoom = String(Math.max(0.3, scale));
  }
  window.addEventListener('resize', () => { if (tab === 'doc' && root?.isConnected) fitPaper(); });

  // Only the pages print. A copy goes straight under <body> so nothing of the
  // site's layout (sidebar, scroll boxes, the on-screen zoom) can shift or clip
  // it; the rest of the page is left out of the print entirely. The A4 rule is
  // added only for this print, after every stylesheet, so it always wins.
  async function printDocument() {
    const paper = root.querySelector('#crPrint');
    if (!paper) return;
    const images = [...paper.querySelectorAll('img')];
    await Promise.all(images.map((image) => (image.complete ? null : new Promise((resolve) => { image.onload = image.onerror = resolve; }))));
    document.querySelector('.cr-print-host')?.remove();
    const host = document.createElement('div');
    host.className = 'cr-print-host';
    const copy = paper.cloneNode(true);
    copy.removeAttribute('id');
    copy.style.zoom = '';
    host.append(copy);
    document.body.append(host);
    const pageRule = document.createElement('style');
    pageRule.textContent = '@page { size: 210mm 297mm; margin: 0; }';
    document.head.append(pageRule);
    document.body.classList.add('cr-printing');
    const done = () => { document.body.classList.remove('cr-printing'); host.remove(); pageRule.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    const previous = document.title;
    document.title = `${view.case.caseNumber} ${draft.name || ''}`.trim();
    window.print();
    document.title = previous;
    setTimeout(done, 1000);
  }

  // ----- fotky -----
  function drawPhotos(box) {
    const canEdit = view.canEdit;
    box.innerHTML = `${canEdit ? `<div class="cr-upload">
        <input type="text" class="admin-search" id="crCaption" maxlength="200" placeholder="Popisek (nepovinný), např. „Místo nálezu – celkový pohled“">
        <label class="btn primary small cr-upload-btn">＋ Přidat fotky<input type="file" id="crFiles" accept="image/png,image/jpeg,image/webp" multiple hidden></label>
      </div>` : ''}
      ${view.photos.length ? `<div class="cr-photos">${view.photos.map((photo) => `<figure>
          <a href="/api/coroner/photo?id=${encodeURIComponent(photo.id)}" target="_blank" rel="noopener"><img src="/api/coroner/photo?id=${encodeURIComponent(photo.id)}" alt="${esc(photo.caption || photo.filename)}" loading="lazy"></a>
          <figcaption><b>${esc(photo.caption || photo.filename)}</b><small>${esc(photo.uploadedBy)} · ${esc(czDateTime(photo.uploadedAt))}</small></figcaption>
          ${canEdit ? `<button type="button" class="cr-photo-del" data-photo="${esc(photo.id)}" aria-label="Smazat fotku">×</button>` : ''}
        </figure>`).join('')}</div>` : '<div class="empty-card">Zatím žádné fotky. Fotky se objeví i v příloze vytištěné zprávy.</div>'}`;
    const input = box.querySelector('#crFiles');
    if (input) input.onchange = async () => {
      const files = [...input.files];
      const caption = box.querySelector('#crCaption').value.trim();
      for (const file of files) {
        const form = new FormData();
        form.set('caseId', view.case.id);
        form.set('caption', caption);
        form.set('file', await shrink(file), file.name.replace(/\.\w+$/, '.jpg'));
        try {
          await api('/api/coroner/photo', { method: 'POST', body: form });
        } catch (error) {
          alert(`${file.name}: ${error.message}`);
        }
      }
      opt.toast?.(files.length === 1 ? 'Fotka přidána.' : 'Fotky přidány.');
      if (dirty) collect();
      const keep = draft;
      await showCase(view.case.id);
      if (dirty) draft = keep;
    };
    box.querySelectorAll('[data-photo]').forEach((button) => {
      button.onclick = async () => {
        if (!confirm('Smazat fotku?')) return;
        try {
          await send('/api/coroner/photo', 'DELETE', { id: button.dataset.photo });
          await showCase(view.case.id);
        } catch (error) {
          alert(error.message);
        }
      };
    });
  }

  // Photos from a phone are huge; 1800 px JPEG is plenty for a report.
  async function shrink(file) {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return await new Promise((resolve) => canvas.toBlob((blob) => resolve(blob || file), 'image/jpeg', 0.85));
    } catch {
      return file;
    }
  }

  // ----- historie -----
  function drawHistory(box) {
    box.innerHTML = view.history.length ? `<ul class="cr-history">${view.history.map((item) => `<li>
        <time>${esc(czDateTime(item.at))}</time>
        <span><b>${esc(item.by)}</b> ${esc(HISTORY_LABEL[item.action] || item.action)}${item.fields?.length ? `: ${esc(item.fields.map((key) => FIELD_LABEL[key] || key).join(', '))}` : ''}</span>
      </li>`).join('')}</ul>` : '<div class="empty-card">Zatím žádná historie.</div>';
  }

  // leaving with unsaved edits
  window.addEventListener('beforeunload', (event) => { if (dirty && root?.isConnected) { event.preventDefault(); event.returnValue = ''; } });

  window.CoronerReports = {
    mount(container, options) {
      if (dirty && root?.isConnected && view?.case && options.caseId !== view.case.id) collect();
      root = container;
      opt = options;
      if (!options.caseId) { view = null; draft = null; dirty = false; tab = 'form'; showList(); }
      else if (view?.case?.id !== options.caseId) { tab = 'form'; showCase(options.caseId); }
      else drawCase();
    },
    hasUnsavedChanges: () => dirty,
  };
})();

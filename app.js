(() => {
  'use strict';

  const data = window.EMS_DATA;
  if (!data) throw new Error('Chybí data encyklopedie.');

  const nativeFetch = window.fetch.bind(window);
  let suspendedReload = false;
  window.fetch = async (...args) => {
    const response = await nativeFetch(...args);
    if (response.status === 401 && typeof args[0] === 'string' && args[0].startsWith('/api/') && args[0] !== '/api/session') showSessionExpired();
    // suspended while the page was open: reloading shows the suspension page
    if (response.status === 403 && typeof args[0] === 'string' && args[0].startsWith('/api/') && !suspendedReload) {
      response.clone().json().then((body) => { if (body?.suspended && !suspendedReload) { suspendedReload = true; location.reload(); } }).catch(() => {});
    }
    if (response.ok) clearDraftsAfterSave(args[0], args[1]);
    return response;
  };

  // ---------- Rozepsaný text se neztratí ----------
  // Long text fields keep a copy in localStorage while you type. If the tab
  // closes or the session runs out, the text comes back next time the same
  // form opens — but only if the saved content underneath hasn't changed.
  const DRAFT_TTL = 7 * 864e5;
  const DRAFT_IGNORED_API = /^\/api\/(session|notifications|userdata|highlights|presence)/;
  const draftTimers = new Map();
  let draftSaveScope = null;
  const draftStoreKey = (key) => `ems-draft:${state.userId || 'anon'}:${key}`;

  function readDraft(key) {
    try {
      const draft = JSON.parse(localStorage.getItem(draftStoreKey(key)) || 'null');
      if (!draft || Date.now() - draft.at > DRAFT_TTL) return null;
      return draft;
    } catch {
      return null;
    }
  }

  function clearDraft(key) {
    clearTimeout(draftTimers.get(key));
    try { localStorage.removeItem(draftStoreKey(key)); } catch { /* storage blocked */ }
  }

  function writeDraft(field) {
    const key = field.dataset.draftKey;
    const base = field.dataset.draftBase ?? '';
    try {
      if (field.value === base || !field.value.trim()) localStorage.removeItem(draftStoreKey(key));
      else localStorage.setItem(draftStoreKey(key), JSON.stringify({ value: field.value, base, at: Date.now() }));
    } catch { /* storage full or blocked */ }
  }

  function draftAge(at) {
    const minutes = Math.round((Date.now() - at) / 60000);
    if (minutes < 1) return 'před chvílí';
    if (minutes < 60) return `před ${minutes} min`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `před ${hours} h`;
    return new Date(at).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' });
  }

  function bindDraft(field, key) {
    if (!field || !key || field.dataset.draftKey) return;
    field.dataset.draftKey = key;
    field.dataset.draftBase = field.value;
    const draft = readDraft(key);
    if (!draft) return;
    // the saved text was edited by someone else since — the draft is stale
    if (draft.base !== field.value || draft.value === field.value) { clearDraft(key); return; }
    field.value = draft.value;
    field.richRefresh?.();
    const note = document.createElement('div');
    note.className = 'draft-note';
    note.setAttribute('role', 'status');
    note.innerHTML = `<span>↺ Obnoven rozepsaný text (${escapeHtml(draftAge(draft.at))}).</span><button type="button" class="draft-discard">Zahodit</button>`;
    const anchor = field.dataset.rich && field.previousElementSibling?.classList.contains('rte') ? field.previousElementSibling : field;
    anchor.before(note);
    note.querySelector('button').onclick = () => {
      field.value = field.dataset.draftBase;
      field.richRefresh?.();
      clearDraft(key);
      note.remove();
    };
    field.addEventListener('input', () => note.remove(), { once: true });
  }

  document.addEventListener('input', (event) => {
    const field = event.target;
    if (!(field instanceof HTMLElement) || !field.dataset?.draftKey) return;
    const key = field.dataset.draftKey;
    clearTimeout(draftTimers.get(key));
    draftTimers.set(key, setTimeout(() => writeDraft(field), 400));
  });

  // Remember which drafts a save button belongs to; the next successful
  // write to the API right after it clears them.
  function noteDraftScope(origin) {
    let node = origin;
    for (let depth = 0; node && depth < 8; depth += 1, node = node.parentElement) {
      if (node.matches('body, main, #specialView, #topicView, .special-view')) break;
      const fields = $$('[data-draft-key]', node);
      if (fields.length) {
        draftSaveScope = { keys: fields.map((field) => field.dataset.draftKey), at: Date.now() };
        return;
      }
    }
  }
  document.addEventListener('submit', (event) => noteDraftScope(event.target), true);
  document.addEventListener('click', (event) => {
    const button = event.target.closest?.('button');
    if (button && !button.matches('.draft-discard, [data-rte], .rte-toolbar button')) noteDraftScope(button);
  }, true);

  function clearDraftsAfterSave(resource, init) {
    if (!draftSaveScope || Date.now() - draftSaveScope.at > 20000) return;
    const method = String(init?.method || 'GET').toUpperCase();
    const url = typeof resource === 'string' ? resource : resource?.url || '';
    if (method === 'GET' || !url.startsWith('/api/') || DRAFT_IGNORED_API.test(url)) return;
    draftSaveScope.keys.forEach(clearDraft);
    $$('.draft-note').forEach((note) => note.remove());
    draftSaveScope = null;
  }

  function showSessionExpired() {
    if (document.getElementById('sessionExpiredBar')) return;
    const bar = document.createElement('div');
    bar.id = 'sessionExpiredBar';
    bar.className = 'session-expired-bar';
    bar.setAttribute('role', 'alert');
    bar.innerHTML = `<span>Přihlášení vypršelo, změny se už neukládají.</span><a class="btn primary small" href="/auth/login?next=${encodeURIComponent(location.pathname + location.hash)}">Přihlásit se znovu</a>`;
    document.body.prepend(bar);
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const categories = data.categories;
  const topics = categories.flatMap((category) => category.topics.map((topic) => ({ ...topic, categoryData: category })));
  const topicById = new Map(topics.map((topic) => [topic.id, topic]));
  const categoryByKey = new Map(categories.map((category) => [category.key, category]));
  const state = {
    realm: localStorage.getItem('ems-realm') || 'all',
    medWeight: null,
    bookmarks: new Set(),
    notes: {},
    recent: [],
    read: new Set(),
    completedScenarios: new Set(),
    timeBadges: new Set(),
    dailyBonusStreak: 0,
    dailyBonusBestStreak: 0,
    dailyBonusCount: 0,
    dailyBonusBestCorrectStreak: 0,
    seenSecretBadges: null,
    isChampion: false,
    isTestChampion: false,
    isLegendChampion: false,
    categoryBadges: new Set(),
    myStats: null,
    displayName: null,
    isAdmin: false,
    isSuperAdmin: false,
    myDepartments: [],
    userId: null,
    adminTab: 'overview',
    scenarioRealm: 'all',
    scenariosCache: [],
    myTestsCache: [],
    testLocked: false,
    activeTest: null,
    searchIndex: -1,
    searchResults: [],
    notifications: [],
  };

  const realmColors = {
    field: '#46d7bb',
    hospital: '#68a8ff',
    psychiatry: '#bf8dff',
    training: '#ffbd5b',
  };
  const realmDescriptions = {
    field: 'Výjezdy, vybavení, postupy, úrazy a akutní stavy',
    hospital: 'Příjem, diagnostika, JIP a operační postupy',
    psychiatry: 'Vyšetření, deeskalace a kalifornský právní rámec',
    training: 'Plány výuky pro PD, FD a taktické jednotky',
  };
  const categoryIcons = {
    basics: '◎', equipment: '🚑', medicbag: '🎒', procedures: '＋', trauma: '🩸',
    traumaAdvanced: '🧬', acute: '♥', special: '⚠', hospital: '🏥', surgery: '🔪',
    psychiatry: '🧠', training: '🎓',
  };
  const realmNames = Object.fromEntries(data.realms.map((realm) => [realm.key, realm.title]));
  const specialistRealmOrder = ['field', 'hospital', 'psychiatry', 'training'];
  const realmSpecialistDefs = {
    field: { icon: '🚑', title: 'Specialista terénu' },
    hospital: { icon: '🏥', title: 'Specialista nemocnice' },
    psychiatry: { icon: '🧠', title: 'Specialista psychiatrie' },
    training: { icon: '🎓', title: 'Specialista školení' },
  };

  function normalize(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('cs')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function stripMarkdown(value) {
    return String(value || '')
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/[*_#>`\[\]()|~-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const ICON_PATHS = {"home": "<path d=\"M3 11.5 12 4l9 7.5\"/><path d=\"M5.5 10v9.5h13V10\"/>", "plus": "<path d=\"M12 5v14M5 12h14\"/>", "bolt": "<path d=\"M13 3 5 13.5h6L10 21l8-10.5h-6z\"/>", "award": "<circle cx=\"12\" cy=\"9\" r=\"5\"/><path d=\"M8.5 13.5 7 21l5-3 5 3-1.5-7.5\"/>", "star": "<path d=\"m12 3.5 2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9 6.7 19.6l1-5.8L3.5 9.7l5.9-.9z\"/>", "note": "<path d=\"M4 20h4L19 9l-4-4L4 16z\"/><path d=\"m13.5 6.5 4 4\"/>", "clipboard": "<rect x=\"6\" y=\"4\" width=\"12\" height=\"17\" rx=\"2\"/><path d=\"M9 4h6v3H9z\"/><path d=\"m9.5 13.5 2 2 3.5-4\"/>", "target": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><circle cx=\"12\" cy=\"12\" r=\"4.5\"/><circle cx=\"12\" cy=\"12\" r=\".8\" fill=\"currentColor\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 7.5V12l3 2\"/>", "compass": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"m15.5 8.5-2 5-5 2 2-5z\"/>", "book": "<path d=\"M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z\"/><path d=\"M5 17a3 3 0 0 1 3-3h9\"/>", "help": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M9.6 9.6a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8\"/><circle cx=\"12\" cy=\"16.8\" r=\".7\" fill=\"currentColor\"/>", "sliders": "<path d=\"M5 7h9M18 7h1M5 17h1M10 17h9\"/><circle cx=\"16\" cy=\"7\" r=\"2\"/><circle cx=\"8\" cy=\"17\" r=\"2\"/>", "search": "<circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"m16 16 4 4\"/>", "bell": "<path d=\"M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z\"/><path d=\"M10 20.5a2 2 0 0 0 4 0\"/>", "contrast": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 3.5v17a8.5 8.5 0 0 0 0-17z\" fill=\"currentColor\"/>", "menu": "<path d=\"M4 7h16M4 12h16M4 17h16\"/>", "users": "<circle cx=\"9\" cy=\"8.5\" r=\"3.2\"/><path d=\"M3.5 19.5c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2\"/><path d=\"M15.2 5.6a3.2 3.2 0 0 1 0 6.1\"/><path d=\"M16.5 14.6c2.6.4 4 2.3 4 4.9\"/>", "folder": "<path d=\"M4 7a2 2 0 0 1 2-2h3.5l2 2.5H18a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z\"/>"};
  ICON_PATHS.lock = '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>';
  ICON_PATHS.mail = '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>';
  ICON_PATHS.dollar = '<path d="M12 3.5v17"/><path d="M16.5 7.5c-.8-1.4-2.5-2.2-4.5-2.2-2.6 0-4.3 1.3-4.3 3.2 0 4.5 9 2.6 9 7 0 2-1.9 3.4-4.7 3.4-2.1 0-3.9-.9-4.7-2.4"/>';
  ICON_PATHS.scale = '<path d="M12 4v16M8 20h8M5 7h14"/><path d="m5 7-3 6a3 3 0 0 0 6 0z"/><path d="m19 7-3 6a3 3 0 0 0 6 0z"/>';
  ICON_PATHS.gear = '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5"/><circle cx="12" cy="12" r="6.5"/>';
  ICON_PATHS.gauge = '<path d="M4.5 16.5a7.5 7.5 0 1 1 15 0"/><path d="m12 16.5 3.5-4.5"/><circle cx="12" cy="16.5" r="1" fill="currentColor"/>';
  ICON_PATHS.chevron = '<path d="m9 6 6 6-6 6"/>';
  ICON_PATHS.user = '<circle cx="12" cy="8" r="3.5"/><path d="M5.5 19.5c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/>';
  ICON_PATHS.layers = '<path d="m12 3 8.5 4.5L12 12 3.5 7.5 12 3z"/><path d="m3.5 12 8.5 4.5 8.5-4.5"/><path d="m3.5 16.5 8.5 4.5 8.5-4.5"/>';
  ICON_PATHS.megaphone = '<path d="M3 10v4a1 1 0 0 0 1 1h2l4 4V5L6 9H4a1 1 0 0 0-1 1z"/><path d="M14 8a4 4 0 0 1 0 8"/><path d="M17 5a8 8 0 0 1 0 14"/>';
  ICON_PATHS.grid = '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.5"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.5"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.5"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.5"/>';
  ICON_PATHS.pill = '<path d="M4.5 14.5 14.5 4.5a5 5 0 0 1 7 7l-10 10a5 5 0 0 1-7-7z"/><path d="m8.5 8.5 7 7"/>';
  ICON_PATHS.rankup = '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>';
  ICON_PATHS.phone = '<path d="M6.5 3.5h3l1.5 4-2 1.3a10 10 0 0 0 5.2 5.2l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"/>';
  ICON_PATHS.female = '<circle cx="12" cy="9" r="5"/><path d="M12 14v7M9 18h6"/>';
  ICON_PATHS.male = '<circle cx="10" cy="14" r="5"/><path d="m13.5 10.5 6-6M15 4.5h4.5V9"/>';
  ICON_PATHS.shirt ='<path d="M9 4 4.5 6.5 6 11l2-.8V20h8v-9.8l2 .8 1.5-4.5L15 4c-.4 1.4-1.6 2.3-3 2.3S9.4 5.4 9 4z"/>';
  ICON_PATHS.calendar = '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>';
  ICON_PATHS.car = '<path d="M4 16.5V12l2-5h12l2 5v4.5"/><path d="M3.5 16.5h17"/><circle cx="7.5" cy="17" r="1.8"/><circle cx="16.5" cy="17" r="1.8"/><path d="M6 12h12"/>';
  ICON_PATHS.receipt = '<path d="M6 3.5h12v17l-2.5-1.5-2 1.5-1.5-1.5-1.5 1.5-2-1.5L6 20.5z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>';
  ICON_PATHS.shield = '<path d="M12 3.5 5 6v5.5c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6z"/>';
  ICON_PATHS.checklist = '<path d="M10.5 7H20M10.5 12H20M10.5 17H20"/><path d="m3.5 7 1.5 1.5L7.5 6M3.5 12l1.5 1.5 2.5-2.5M3.5 17l1.5 1.5 2.5-2.5"/>';
  ICON_PATHS.logout = '<path d="M10 5H6a1.5 1.5 0 0 0-1.5 1.5v11A1.5 1.5 0 0 0 6 19h4"/><path d="m14.5 8 4 4-4 4"/><path d="M18.5 12H9.5"/>';
  function icon(name) {
    return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
  }

  function skeletonHtml(rows = 3) {
    return `<div class="skeleton-block">${'<div class="skeleton-line"></div>'.repeat(rows)}</div>`;
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function testChampionNameHtml(name, isTestChampion) {
    const safe = escapeHtml(name);
    return isTestChampion ? `<span class="test-champion-name">🎯 ${safe}</span>` : safe;
  }

  function crownedNameHtml(name, isChampion, isTestChampion, isLegendChampion) {
    const safe = escapeHtml(name);
    const emojis = [isChampion ? '🏆' : '', isTestChampion ? '🎯' : '', isLegendChampion ? '💎' : ''].join('');
    if (!emojis) return safe;
    const cls = isChampion ? 'champion-name' : (isTestChampion ? 'test-champion-name' : 'legend-champion-name');
    return `<span class="${cls}">${emojis} ${safe}</span>`;
  }

  function renderUserPanelName() {
    const el = $('#userName');
    if (!el || !state.displayName) return;
    el.innerHTML = crownedNameHtml(state.displayName, state.isChampion, state.isTestChampion, state.isLegendChampion);
  }

  function inlineMarkdown(value) {
    let output = escapeHtml(value);
    output = output.replace(/\[([^\]]+)]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    output = output.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Discord's underline / strikethrough, so the same text works there too.
    output = output.replace(/__([^_]+)__/g, '<u>$1</u>');
    output = output.replace(/~~([^~]+)~~/g, '<s>$1</s>');
    output = output.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    output = output.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>');
    return output;
  }

  function headingId(value, prefix) {
    const clean = normalize(stripMarkdown(value)).replace(/\s+/g, '-').slice(0, 60) || 'cast';
    return `${prefix}-${clean}`;
  }

  function markdownToHtml(markdown, prefix = 'section') {
    const lines = String(markdown || '').replace(/\r/g, '').split('\n');
    const html = [];
    let list = null;

    const closeList = () => {
      if (list) html.push(`</${list}>`);
      list = null;
    };

    for (let index = 0; index < lines.length; index += 1) {
      const raw = lines[index].trim();
      if (!raw) {
        closeList();
        continue;
      }

      const heading = raw.match(/^(#{1,3})\s+(.+)$/);
      if (heading) {
        closeList();
        const level = heading[1].length;
        const id = headingId(heading[2], `${prefix}-${index}`);
        html.push(`<h${level} id="${id}">${inlineMarkdown(heading[2])}</h${level}>`);
        continue;
      }

      if (raw.startsWith('-# ')) {
        closeList();
        html.push(`<p class="discord-note">${inlineMarkdown(raw.slice(3))}</p>`);
        continue;
      }

      if (raw.startsWith('> ')) {
        closeList();
        const body = [raw.slice(2)];
        while (index + 1 < lines.length && lines[index + 1].trim().startsWith('> ')) {
          body.push(lines[++index].trim().slice(2));
        }
        html.push(`<blockquote><p>${inlineMarkdown(body.join(' '))}</p></blockquote>`);
        continue;
      }

      const unordered = raw.match(/^[-•]\s+(.+)$/);
      const ordered = raw.match(/^(\d+)[.)]\s+(.+)$/);
      if (unordered || ordered) {
        const nextList = unordered ? 'ul' : 'ol';
        if (list !== nextList) {
          closeList();
          list = nextList;
          html.push(ordered ? `<ol start="${ordered[1]}">` : '<ul>');
        }
        // "  - x" under a point is one of its sub-points (indented, lighter marker)
        const sub = /^\s{2,}[-•]\s/.test(lines[index]) ? ' class="md-sub"' : '';
        html.push(ordered
          ? `<li value="${ordered[1]}">${inlineMarkdown(ordered[2])}</li>`
          : `<li${sub}>${inlineMarkdown(unordered[1])}</li>`);
        continue;
      }

      closeList();
      const paragraph = [raw];
      while (index + 1 < lines.length) {
        const next = lines[index + 1].trim();
        if (!next || /^(#{1,3})\s+/.test(next) || /^[-•]\s+/.test(next) || /^\d+[.)]\s+/.test(next) || next.startsWith('> ') || next.startsWith('-# ')) break;
        paragraph.push(next);
        index += 1;
      }
      html.push(`<p>${inlineMarkdown(paragraph.join(' '))}</p>`);
    }
    closeList();
    return html.join('\n');
  }

  // ---------- rich text editor ----------
  // A click-to-format editor laid over the markdown textareas. People see and
  // format the text directly (sizes, bold, underline, lists…); underneath it
  // is still the same small markdown dialect markdownToHtml renders — so
  // storage, rendering and Discord messages don't change. The textarea stays
  // in the DOM (hidden) and is kept in sync, so the forms keep reading
  // textarea.value; it is only rewritten once the person actually edits.
  const RICH_BLOCKS = [
    ['p', 'Normální text'],
    ['h2', 'Velký nadpis'],
    ['h3', 'Menší nadpis'],
    ['note', 'Malá poznámka'],
  ];

  function richInlineToMarkdown(node) {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent.replace(/[\s ]+/g, ' ');
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const tag = node.tagName;
    if (tag === 'BR') return ' ';
    const inner = [...node.childNodes].map(richInlineToMarkdown).join('');
    // Markers go around the text, never around its edge spaces ("**a** b", not "**a **b").
    const wrapIn = (text, marker) => {
      const [, lead, core, trail] = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
      return core ? `${lead}${marker}${core}${marker}${trail}` : text;
    };
    if (tag === 'A') {
      const href = node.getAttribute('href') || '';
      return /^https?:\/\//i.test(href) && inner.trim() ? `[${inner.trim()}](${href})` : inner;
    }
    const style = node.style || {};
    const decoration = `${style.textDecoration || ''} ${style.textDecorationLine || ''}`;
    let out = inner;
    if (tag === 'CODE') out = wrapIn(out, '`');
    if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL' || /line-through/.test(decoration)) out = wrapIn(out, '~~');
    if (tag === 'U' || /underline/.test(decoration)) out = wrapIn(out, '__');
    if (tag === 'I' || tag === 'EM' || style.fontStyle === 'italic') out = wrapIn(out, '*');
    if (tag === 'B' || tag === 'STRONG' || /^(bold|[6-9]00)$/.test(style.fontWeight || '')) out = wrapIn(out, '**');
    return out;
  }

  function richToMarkdown(root) {
    const blocks = [];
    let loose = [];
    const flushLoose = () => {
      const text = loose.map(richInlineToMarkdown).join('').trim();
      if (text) blocks.push(text);
      loose = [];
    };
    // A paragraph-like element: its <br>s split it into separate paragraphs.
    const paragraphs = (element, prefix = '') => {
      const out = [];
      let current = [];
      const flush = () => {
        const text = current.map(richInlineToMarkdown).join('').trim();
        if (text) out.push(`${prefix}${text}`);
        current = [];
      };
      for (const child of element.childNodes) {
        if (child.nodeName === 'BR') flush();
        else if (child.nodeType === Node.ELEMENT_NODE && /^(P|DIV|H[1-6]|UL|OL|BLOCKQUOTE)$/.test(child.tagName)) { flush(); out.push(...blockToMarkdown(child)); }
        else current.push(child);
      }
      flush();
      return out;
    };
    const listItems = (list, depthPrefix = '') => {
      const ordered = list.tagName === 'OL';
      let number = Number(list.getAttribute('start')) || 1;
      const lines = [];
      for (const item of list.children) {
        if (item.tagName !== 'LI') continue;
        const nested = [...item.children].filter((child) => child.tagName === 'UL' || child.tagName === 'OL');
        const text = [...item.childNodes].filter((child) => !nested.includes(child)).map(richInlineToMarkdown).join('').trim();
        if (text) lines.push(`${depthPrefix}${ordered ? `${number}.` : '-'} ${text}`);
        number += 1;
        nested.forEach((sub) => lines.push(...listItems(sub, depthPrefix)));
      }
      return lines;
    };
    const blockToMarkdown = (element) => {
      const tag = element.tagName;
      if (/^H[1-6]$/.test(tag)) {
        const text = richInlineToMarkdown(element).trim();
        return text ? [`${'#'.repeat(Math.min(3, Number(tag[1])))} ${text}`] : [];
      }
      if (tag === 'UL' || tag === 'OL') { const lines = listItems(element); return lines.length ? [lines.join('\n')] : []; }
      if (tag === 'BLOCKQUOTE') {
        const lines = paragraphs(element).map((line) => line.replace(/^(> |-# |#+ )/, ''));
        return lines.length ? [lines.map((line) => `> ${line}`).join('\n')] : [];
      }
      if (tag === 'P' && element.classList.contains('discord-note')) return paragraphs(element, '-# ');
      return paragraphs(element);
    };
    for (const child of root.childNodes) {
      if (child.nodeType === Node.ELEMENT_NODE && /^(P|DIV|H[1-6]|UL|OL|BLOCKQUOTE)$/.test(child.tagName)) {
        flushLoose();
        blocks.push(...blockToMarkdown(child));
      } else if (child.nodeName === 'BR') {
        flushLoose();
      } else {
        loose.push(child);
      }
    }
    flushLoose();
    return blocks.join('\n\n');
  }

  // ---------- AI text check ----------
  // "✓ Zkontrolovat text": the server asks Workers AI for spelling/comma/typo
  // fixes; nothing changes until the person clicks Použít. Works on the
  // markdown in the textarea, so rich editors are refreshed after a change.
  function attachTextCheck(textarea, { toolbar = null, after = null } = {}) {
    if (!textarea || textarea.dataset.textCheck) return;
    textarea.dataset.textCheck = '1';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = toolbar ? 'tc-button tc-in-toolbar' : 'tc-button';
    button.title = 'Zkontrolovat pravopis, čárky a překlepy (AI)';
    button.innerHTML = '<span aria-hidden="true">✓</span> Zkontrolovat text';
    const panel = document.createElement('div');
    panel.className = 'tc-panel';
    panel.hidden = true;
    panel.setAttribute('aria-live', 'polite');
    if (toolbar) {
      const sep = document.createElement('span');
      sep.className = 'rte-sep tc-sep';
      sep.setAttribute('aria-hidden', 'true');
      toolbar.append(sep, button);
      (after || textarea).after(panel);
    } else {
      const bar = document.createElement('div');
      bar.className = 'tc-bar';
      bar.append(button);
      textarea.after(bar);
      bar.after(panel);
    }

    let items = [];
    const setValue = (value) => {
      textarea.value = value;
      textarea.richRefresh?.();
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const context = (text, original) => {
      const at = text.indexOf(original);
      if (at < 0) return null;
      // shown without markdown marks (###, **, …) — only the words around the fix
      const plain = (part) => part.replace(/(^|\n)\s*(#{1,6}|>|[-*]|\d+\.)\s+/g, '$1').replace(/\*\*|__|~~/g, '').replace(/\s+/g, ' ');
      const before = plain(text.slice(Math.max(0, at - 28), at));
      const afterText = plain(text.slice(at + original.length, at + original.length + 28));
      return `${at > 28 ? '…' : ''}${escapeHtml(before)}<mark>${escapeHtml(original)}</mark>${escapeHtml(afterText)}${at + original.length + 28 < text.length ? '…' : ''}`;
    };
    const draw = (remaining) => {
      const open = items.filter((item) => item.state === 'open');
      const value = textarea.value;
      open.forEach((item) => { if (!value.includes(item.original)) item.state = 'stale'; });
      const pending = items.filter((item) => item.state === 'open');
      panel.innerHTML = `
        <div class="tc-head">
          <b>Kontrola textu</b>
          <span>${items.length ? (pending.length ? czechCount(pending.length, 'návrh', 'návrhy', 'návrhů') : 'Hotovo') : 'Bez připomínek 👍'}</span>
          ${pending.length > 1 ? '<button type="button" class="btn ghost small" data-tc-all>Použít vše</button>' : ''}
          <button type="button" class="tc-close" data-tc-close aria-label="Zavřít kontrolu">✕</button>
        </div>
        ${items.length ? `<ul class="tc-list">${items.map((item, index) => `
          <li class="tc-item ${item.state}">
            <div class="tc-where">${item.state === 'open' ? context(value, item.original) || '' : escapeHtml(item.original)}</div>
            <div class="tc-fix"><span class="tc-reason">${escapeHtml(item.reason)}</span><del>${escapeHtml(item.original)}</del><span aria-hidden="true">→</span><ins>${escapeHtml(item.replacement) || '<i>(smazat)</i>'}</ins></div>
            <div class="tc-actions">${item.state === 'open' ? `<button type="button" class="btn primary small" data-tc-apply="${index}">Použít</button><button type="button" class="btn ghost small" data-tc-skip="${index}">Přeskočit</button>`
              : `<small>${item.state === 'applied' ? '✔ Použito' : item.state === 'skipped' ? 'Přeskočeno' : 'Text se mezitím změnil'}</small>`}</div>
          </li>`).join('')}</ul>` : '<p class="tc-empty">AI v textu nenašla chyby v pravopisu ani čárkách. Obsah nekontroluje.</p>'}
        <p class="tc-foot">Návrhy dělá AI a může se splést — použij jen ty, se kterými souhlasíš.${typeof remaining === 'number' ? ` Dnes ti zbývá ${czechCount(remaining, 'kontrola', 'kontroly', 'kontrol')}.` : ''}</p>`;
      panel.dataset.remaining = remaining ?? '';
    };
    const apply = (item) => {
      const value = textarea.value;
      const at = value.indexOf(item.original);
      if (at < 0) { item.state = 'stale'; return; }
      setValue(value.slice(0, at) + item.replacement + value.slice(at + item.original.length));
      item.state = 'applied';
    };
    panel.addEventListener('click', (event) => {
      const remaining = panel.dataset.remaining === '' ? undefined : Number(panel.dataset.remaining);
      if (event.target.closest('[data-tc-close]')) { panel.hidden = true; return; }
      const applyBtn = event.target.closest('[data-tc-apply]');
      const skipBtn = event.target.closest('[data-tc-skip]');
      if (applyBtn) apply(items[Number(applyBtn.dataset.tcApply)]);
      else if (skipBtn) items[Number(skipBtn.dataset.tcSkip)].state = 'skipped';
      else if (event.target.closest('[data-tc-all]')) items.filter((item) => item.state === 'open').forEach(apply);
      else return;
      draw(remaining);
    });
    button.addEventListener('click', async () => {
      const text = textarea.value;
      if (text.trim().length < 3) { showToast('Nejdřív něco napiš.'); return; }
      button.disabled = true;
      panel.hidden = false;
      panel.innerHTML = '<div class="tc-head"><b>Kontrola textu</b><span class="tc-wait">Kontroluji… může to trvat až půl minuty</span></div>';
      try {
        const result = await postJson('/api/text-check', { text });
        items = (result.suggestions || []).map((item) => ({ ...item, state: 'open' }));
        draw(result.remaining);
      } catch (error) {
        panel.innerHTML = `<div class="tc-head"><b>Kontrola textu</b><button type="button" class="tc-close" data-tc-close aria-label="Zavřít">✕</button></div><p class="tc-error">${escapeHtml(error.message || 'Kontrola se nepovedla.')}</p>`;
      } finally {
        button.disabled = false;
      }
    });
  }

  function attachRichEditor(textarea, { compact = false } = {}) {
    if (!textarea || textarea.dataset.rich) return;
    textarea.dataset.rich = '1';
    const wrapper = document.createElement('div');
    wrapper.className = `rte${compact ? ' rte-compact' : ''}`;
    wrapper.innerHTML = `
      <div class="rte-toolbar" role="toolbar" aria-label="Formátování textu">
        <select class="rte-block" aria-label="Velikost a styl textu">${RICH_BLOCKS.map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select>
        <span class="rte-sep" aria-hidden="true"></span>
        <button type="button" data-rte="bold" title="Tučně (Ctrl+B)" aria-label="Tučně"><b>B</b></button>
        <button type="button" data-rte="italic" title="Kurzíva (Ctrl+I)" aria-label="Kurzíva"><i>I</i></button>
        <button type="button" data-rte="underline" title="Podtržení (Ctrl+U)" aria-label="Podtržení"><u>U</u></button>
        <button type="button" data-rte="strikeThrough" title="Přeškrtnutí" aria-label="Přeškrtnutí"><s>S</s></button>
        <span class="rte-sep" aria-hidden="true"></span>
        <button type="button" data-rte="insertUnorderedList" title="Odrážky" aria-label="Odrážky"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="7" r="1.4"/><circle cx="5" cy="12" r="1.4"/><circle cx="5" cy="17" r="1.4"/><path d="M9.5 7H20M9.5 12H20M9.5 17H20"/></svg></button>
        <button type="button" data-rte="insertOrderedList" title="Číslovaný seznam" aria-label="Číslovaný seznam"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 7H20M9.5 12H20M9.5 17H20"/><text x="2.5" y="9">1</text><text x="2.5" y="14.5">2</text><text x="2.5" y="20">3</text></svg></button>
        <button type="button" data-rte="quote" title="Zvýrazněný blok (citace)" aria-label="Citace"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14M9 8h10M9 12h10M9 16h7"/></svg></button>
        <button type="button" data-rte="link" title="Vložit odkaz" aria-label="Odkaz"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/></svg></button>
        <span class="rte-sep" aria-hidden="true"></span>
        <button type="button" data-rte="removeFormat" title="Zrušit formátování vybraného textu" aria-label="Zrušit formátování"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h12M12 5l-3 14M15 14l5 5M20 14l-5 5"/></svg></button>
      </div>
      <div class="rte-area" contenteditable="true" role="textbox" aria-multiline="true" spellcheck="true" lang="cs"></div>`;
    const area = $('.rte-area', wrapper);
    const blockSelect = $('.rte-block', wrapper);
    area.setAttribute('aria-label', textarea.getAttribute('aria-label') || 'Text');
    if (textarea.placeholder) area.dataset.placeholder = textarea.placeholder;
    textarea.before(wrapper);
    textarea.hidden = true;
    attachTextCheck(textarea, { toolbar: $('.rte-toolbar', wrapper), after: wrapper });

    const load = () => {
      area.innerHTML = markdownToHtml(textarea.value, 'rte');
      area.classList.toggle('is-empty', !area.textContent.trim());
    };
    load();
    // Something else put new markdown in (e.g. restoring an older version).
    textarea.richRefresh = load;
    textarea.focus = () => area.focus();

    const sync = () => {
      textarea.value = richToMarkdown(area);
      area.classList.toggle('is-empty', !area.textContent.trim());
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    };
    area.addEventListener('input', sync);
    area.addEventListener('focus', () => {
      try { document.execCommand('defaultParagraphSeparator', false, 'p'); document.execCommand('styleWithCSS', false, false); } catch { /* old browser */ }
    });
    // Pasted text comes in plain — no fonts/colours from Word or other sites.
    area.addEventListener('paste', (event) => {
      event.preventDefault();
      const text = event.clipboardData?.getData('text/plain') || '';
      document.execCommand('insertText', false, text);
    });
    // Ctrl/⌘+S still saves where the form supports it.
    area.addEventListener('keydown', (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        textarea.dispatchEvent(new KeyboardEvent('keydown', { key: event.key, metaKey: event.metaKey, ctrlKey: event.ctrlKey, bubbles: true }));
      }
    });

    let savedRange = null;
    const inArea = (node) => node && area.contains(node.nodeType === Node.ELEMENT_NODE ? node : node.parentNode);
    const currentBlock = () => {
      const selection = getSelection();
      let node = selection && selection.rangeCount ? selection.getRangeAt(0).startContainer : null;
      if (!inArea(node)) return null;
      if (node.nodeType !== Node.ELEMENT_NODE) node = node.parentNode;
      while (node && node !== area && !/^(P|DIV|H[1-6]|LI|BLOCKQUOTE)$/.test(node.tagName)) node = node.parentNode;
      return node && node !== area ? node : null;
    };
    const restore = () => {
      area.focus();
      if (savedRange) { const selection = getSelection(); selection.removeAllRanges(); selection.addRange(savedRange); }
    };
    const refreshToolbar = () => {
      const selection = getSelection();
      if (!selection || !selection.rangeCount || !inArea(selection.anchorNode)) return;
      savedRange = selection.getRangeAt(0).cloneRange();
      $$('[data-rte]', wrapper).forEach((button) => {
        let on = false;
        try { on = ['bold', 'italic', 'underline', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList'].includes(button.dataset.rte) && document.queryCommandState(button.dataset.rte); } catch { on = false; }
        if (button.dataset.rte === 'quote') on = Boolean(currentBlock()?.closest('blockquote'));
        button.classList.toggle('on', on);
        button.setAttribute('aria-pressed', String(on));
      });
      const block = currentBlock();
      const tag = block?.tagName;
      blockSelect.value = tag === 'H1' || tag === 'H2' ? 'h2' : tag === 'H3' ? 'h3' : block?.classList?.contains('discord-note') ? 'note' : 'p';
    };
    const onSelectionChange = () => {
      if (!wrapper.isConnected) { document.removeEventListener('selectionchange', onSelectionChange); return; }
      refreshToolbar();
    };
    document.addEventListener('selectionchange', onSelectionChange);

    const setBlock = (value) => {
      restore();
      const quote = currentBlock()?.closest('blockquote');
      if (quote && value === 'p') {
        // Leaving a quote: its lines become plain paragraphs again.
        const paragraphsFromQuote = [...quote.childNodes];
        quote.replaceWith(...(paragraphsFromQuote.length ? paragraphsFromQuote : [document.createElement('p')]));
      }
      document.execCommand('formatBlock', false, value === 'note' ? 'p' : value);
      const block = currentBlock();
      if (block && block.tagName === 'P') block.classList.toggle('discord-note', value === 'note');
      sync();
      refreshToolbar();
    };
    blockSelect.addEventListener('change', () => setBlock(blockSelect.value));

    $$('[data-rte]', wrapper).forEach((button) => {
      // Keep the text selection when clicking a toolbar button.
      button.addEventListener('mousedown', (event) => event.preventDefault());
      button.addEventListener('click', () => {
        const command = button.dataset.rte;
        restore();
        if (command === 'quote') {
          const quote = currentBlock()?.closest('blockquote');
          if (quote) setBlock('p'); else { document.execCommand('formatBlock', false, 'blockquote'); sync(); }
        } else if (command === 'link') {
          const url = prompt('Adresa odkazu (začíná https://):', 'https://');
          if (!url || !/^https?:\/\/\S+$/i.test(url.trim())) return;
          const selection = getSelection();
          if (selection && !selection.isCollapsed) document.execCommand('createLink', false, url.trim());
          else document.execCommand('insertHTML', false, `<a href="${escapeHtml(url.trim())}">${escapeHtml(url.trim())}</a>`);
          sync();
        } else if (command === 'removeFormat') {
          document.execCommand('removeFormat');
          document.execCommand('unlink');
          sync();
        } else {
          document.execCommand(command);
          sync();
        }
        refreshToolbar();
      });
    });
    return area;
  }

  // Swap every markdown textarea in a freshly opened editor for the rich one
  // and hide the raw-markdown preview, which it makes pointless.
  function enhanceMarkdownEditor(editor, selector = 'textarea.content-editor-text', options) {
    $$(selector, editor).forEach((textarea, index) => {
      const block = textarea.closest('[data-content-index]')?.dataset.contentIndex ?? '';
      const name = textarea.id || textarea.name || textarea.getAttribute('aria-label') || index;
      // restore before the rich editor renders, so it shows the draft right away
      bindDraft(textarea, `${location.hash || '#home'}:${block}:${name}`);
      attachRichEditor(textarea, options);
    });
    $$('[data-ce="preview"], .content-editor-preview, [data-preview]', editor).forEach((element) => { element.hidden = true; element.style.display = 'none'; });
  }

  function topicIcon(topic) {
    const emoji = topic.channel.match(/^([^\w-]+)-/u)?.[1];
    return emoji || categoryIcons[topic.category] || '•';
  }

  function categoryCount(category) {
    return category.topics.filter((topic) => !topic.reference).length;
  }

  function setView(view) {
    const views = { home: '#homeView', library: '#libraryView', category: '#categoryView', topic: '#topicView', special: '#specialView' };
    for (const [key, selector] of Object.entries(views)) {
      $(selector).hidden = view !== key;
    }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && !document.startViewTransition) {
      const el = $(views[view]);
      el.classList.remove('view-enter');
      void el.offsetWidth;
      el.classList.add('view-enter');
    }
  }

  // Areas + chapters only matter while reading materials; elsewhere they just
  // made the sidebar twice the height of the screen.
  const MATERIALS_ROUTE = /^#\/?(library|category\/|topic\/)/;
  function syncMaterialsNav() {
    const box = $('#materialsNav');
    if (box) box.hidden = !MATERIALS_ROUTE.test(location.hash);
  }

  window.addEventListener('hashchange', syncMaterialsNav);

  function setActiveNav(type, key = '') {
    syncMaterialsNav();
    $$('.main-nav .nav-link, .category-nav .nav-link').forEach((link) => link.classList.remove('active'));
    if (type === 'home') $('[data-home].nav-link')?.classList.add('active');
    if (type === 'special') $(`[data-special="${MY_SUBPAGES.has(key) ? 'me' : key}"]`)?.classList.add('active');
    if (type === 'category' || type === 'topic') $(`[data-category-link="${key}"]`)?.classList.add('active');
    if (type === 'department') $(`[data-department-link="${key}"]`)?.classList.add('active');
  }

  function closeSidebar() {
    $('#sidebar').classList.remove('open');
    $('#mobileOverlay').hidden = true;
    $('#menuBtn').setAttribute('aria-expanded', 'false');
  }

  function renderNavigation() {
    $('#sideStats').textContent = `${data.stats.topics} témat · ${data.stats.images} obrázků`;
    renderSidebarNavigation();
  }

  function renderSidebarNavigation() {
    const selectedRealm = state.realm !== 'all'
      ? data.realms.find((realm) => realm.key === state.realm)
      : null;
    const visibleCategories = selectedRealm
      ? categories.filter((category) => category.realm === selectedRealm.key)
      : [];

    $('#mainNav').innerHTML = `
      <a class="nav-link${location.hash === '#home' || !location.hash ? ' active' : ''}" href="#home" data-home><span>${icon('home')}</span>Přehled</a>
      ${myNavHtml()}
      <div class="nav-heading">Služba</div>
      <a class="nav-link" href="#calendar" data-special="calendar"><span>${icon('calendar')}</span>Kalendář</a>
      <a class="nav-link" href="#vehicles" data-special="vehicles"><span>${icon('car')}</span>Vozidla<em class="nav-badge" data-nav-badge="vehicles" hidden></em></a>
      <a class="nav-link" href="#msu" data-special="msu"><span>${icon('gauge')}</span>MSU certifikace</a>
      <a class="nav-link" href="#uniforms" data-special="uniforms"><span>${icon('shirt')}</span>Oblečení</a>
      <a class="nav-link" href="#pricing" data-special="pricing"><span>${icon('receipt')}</span>Ceník a faktura</a>
      <a class="nav-link" href="#calls" data-special="calls"><span>${icon('clipboard')}</span>Záznamy výjezdů</a>
      <a class="nav-link" href="#board" data-special="board"><span>${icon('megaphone')}</span>Nábory</a>
      <div class="nav-heading">Tým</div>
      <a class="nav-link" href="#staff" data-special="staff"><span>${icon('users')}</span>Zaměstnanci</a>
      <a class="nav-link" href="#rules" data-special="rules"><span>${icon('scale')}</span>Interní předpisy</a>
      <a class="nav-link" href="#promotions" data-special="promotions"><span>${icon('rankup')}</span>Povýšení<em class="nav-badge" data-nav-badge="promotions" hidden></em></a>
      <a class="nav-link" href="#inbox" data-special="inbox"><span>${icon('mail')}</span>Zpráva vedení<em class="nav-badge" data-nav-badge="inbox" hidden></em></a>
      ${state.myDepartments.length ? departmentsNavHtml() : ''}
      <div class="nav-heading">Znalosti a výcvik</div>
      <a class="nav-link" href="#library" data-special="library"><span>${icon('grid')}</span>Materiály</a>
      <a class="nav-link" href="#meds" data-special="meds"><span>${icon('pill')}</span>Dávkování léků</a>
      ${selectedRealm?.key === 'field' ? fieldToolsNavHtml() : ''}
      <a class="nav-link" href="#practice" data-special="practice"><span>${icon('target')}</span>Procvičování</a>
      <a class="nav-link" href="#scenarios" data-special="scenarios"><span>${icon('compass')}</span>Modelové situace</a>
      <a class="nav-link" href="#badges" data-special="badges"><span>${icon('award')}</span>Odznaky</a>
      <div class="nav-heading">Ostatní</div>
      <a class="nav-link" href="#changelog" data-special="changelog"><span>${icon('star')}</span>Co je nového</a>
      <a class="nav-link" href="#help" data-special="help"><span>${icon('help')}</span>Nápověda</a>
      <a class="nav-link" href="/" target="_blank" rel="noopener"><span>${icon('home')}</span>Web nemocnice ↗</a>
      ${state.isAdmin ? adminNavHtml() : ''}
    `;
    loadNavBadges();
    [['admin', 'adminNavOpen'], ['settings', 'settingsNavOpen']].forEach(([id, stateKey]) => {
      $(`#${id}NavToggle`)?.addEventListener('click', () => {
        const group = $(`#${id}NavGroup`);
        const open = !group.classList.contains('open');
        group.classList.toggle('open', open);
        $(`#${id}NavToggle`).setAttribute('aria-expanded', String(open));
        state[stateKey] = open;
      });
    });
    const bindNavGroupToggle = (idPrefix, stateKey) => {
      const toggleFn = (event) => {
        event.preventDefault();
        const group = $(`#${idPrefix}NavGroup`);
        if (!group) return;
        const open = !group.classList.contains('open');
        group.classList.toggle('open', open);
        $(`#${idPrefix}NavChevron`)?.setAttribute('aria-expanded', String(open));
        state[stateKey] = open;
      };
      $(`#${idPrefix}NavToggle`)?.addEventListener('click', toggleFn);
      $(`#${idPrefix}NavChevron`)?.addEventListener('click', toggleFn);
    };
    bindNavGroupToggle('departments', 'departmentsNavOpen');
    bindNavGroupToggle('fieldTools', 'fieldToolsNavOpen');

    $('#realmNav').innerHTML = selectedRealm
      ? `<a class="nav-link active" href="#library" data-realm-link="${selectedRealm.key}">
          <span>${selectedRealm.icon}</span>${escapeHtml(selectedRealm.title)}
        </a>
        <a class="nav-link realm-reset" href="#library" data-reset-realm>
          <span>↶</span>Změnit oblast
        </a>`
      : `<div class="nav-group${state.realmNavOpen ? ' open' : ''}" id="realmNavGroup">
          <div class="nav-group-head">
            <a class="nav-link" href="#" id="realmNavToggle"><span>${icon('layers')}</span>Vybrat oblast</a>
            <button class="nav-chevron" type="button" id="realmNavChevron" aria-label="Rozbalit nebo sbalit oblasti" aria-expanded="${state.realmNavOpen ? 'true' : 'false'}">${icon('chevron')}</button>
          </div>
          <div class="nav-sub">${data.realms.filter((realm) => realm.key !== 'all').map((realm) => `
            <a class="nav-sublink" href="#library" data-realm-link="${realm.key}">${realm.icon} ${escapeHtml(realm.title)}</a>
          `).join('')}</div>
        </div>`;
    bindNavGroupToggle('realm', 'realmNavOpen');

    $('#categoryNav').innerHTML = visibleCategories.length
      ? visibleCategories.map((category) => `
          <a class="nav-link" href="#category/${category.key}" data-category-link="${category.key}">
            <span>${categoryIcons[category.key]}</span>${escapeHtml(category.title)}
          </a>
        `).join('')
      : '<span class="nav-empty">Nejdřív vyber oblast materiálů.</span>';

    // Picking a realm always lands on the library page. If we're already
    // there, the hash doesn't change so no hashchange fires — re-render by
    // hand; otherwise the <a href="#library"> navigation triggers route().
    $$('[data-realm-link]').forEach((link) => link.addEventListener('click', () => {
      state.realm = link.dataset.realmLink;
      localStorage.setItem('ems-realm', state.realm);
      closeSidebar();
      if (location.hash.replace(/^#\/?/, '') === 'library') renderLibrary();
    }));
    $('[data-reset-realm]')?.addEventListener('click', () => {
      state.realm = 'all';
      localStorage.setItem('ems-realm', state.realm);
      closeSidebar();
      if (location.hash.replace(/^#\/?/, '') === 'library') renderLibrary();
    });
    $$('[data-home]', $('#mainNav')).forEach((link) => link.addEventListener('click', closeSidebar));
  }

  function renderHome() {
    renderHomeToday();
    $('#disclaimerText').textContent = data.disclaimer;
    loadDutyStrip();
    renderDailyQuestion();
    renderTopStreaks();
    renderRecent();
    renderRecommendedPath();
    applyDashboardLayout();
  }

  // Ambulance emergency lights on the home monitor: off by default, and the
  // choice is remembered in this browser.
  const AMBULANCE_LIGHTS_KEY = 'ems-ambulance-lights';
  function ambulanceLightsOn() {
    try { return localStorage.getItem(AMBULANCE_LIGHTS_KEY) === 'on'; } catch { return false; }
  }
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-amb-toggle]');
    if (!button) return;
    const on = !ambulanceLightsOn();
    try { localStorage.setItem(AMBULANCE_LIGHTS_KEY, on ? 'on' : 'off'); } catch { /* private mode: just this page view */ }
    button.closest('.today-monitor')?.querySelector('.ambulance-stage')?.classList.toggle('lights-off', !on);
    button.setAttribute('aria-pressed', String(on));
    button.title = on ? 'Vypnout majáky' : 'Zapnout majáky';
  });

  async function renderHomeToday() {
    const box = $('#homeTodayBody');
    if (!box) return;
    const hour = new Date().getHours();
    const hello = hour < 10 ? 'Dobré ráno' : hour < 18 ? 'Dobré odpoledne' : 'Dobrý večer';
    try {
      const get = (path) => fetch(path, { credentials: 'same-origin' }).then((r) => r.json()).catch(() => ({}));
      const [me, promotions, vehicles, calendar, leaves, roster, cash] = await Promise.all([get('/api/me'), get('/api/promotions'), get('/api/vehicles'), get('/api/calendar'), state.isAdmin ? get('/api/leave') : {}, get('/api/roster'), state.isAdmin ? get('/api/admin/cash/status') : {}]);
      const firstName = (me.profile?.fullName || state.displayName || '').split(' ')[0];
      const todo = [];
      if (cash?.due) todo.push({ icon: 'dollar', text: `Zapiš nedělní stav kasy EMS (k ${czDay(cash.sunday)})`, action: 'Zapsat', href: '#admin/finance/cash', urgent: true });
      for (const request of (promotions.pendingRequests || []).filter((item) => item.canVote && !item.myVote)) {
        todo.push({ icon: 'rankup', text: `Hlasování o povýšení: ${request.applicantName} → ${request.desiredPosition}`, action: 'Hlasovat', href: '#promotions', urgent: true });
      }
      for (const request of (promotions.awaitingExecution || []).filter((item) => !item.isOwn)) {
        todo.push({ icon: 'rankup', text: `Povýšení k provedení: ${request.applicantName} → ${request.desiredPosition}`, action: 'Provést', href: '#promotions' });
      }
      for (const vehicle of (vehicles.vehicles || []).filter((item) => item.myRole && item.openDefects?.length)) {
        todo.push({ icon: 'car', text: `${vehicle.callsign} má nahlášenou závadu: ${vehicle.openDefects[0].description}`, action: 'Otevřít', href: '#vehicles', urgent: vehicle.myRole === 'lead' });
      }
      if (leaves?.overview?.unacknowledged) todo.push({ icon: 'clock', text: `Omluvenky čekající na přijetí: ${leaves.overview.unacknowledged}`, action: 'Přijmout', href: '#admin/leaves' });
      if (state.activeTest) todo.push({ icon: 'clipboard', text: 'Máš rozpracovaný test', action: 'Pokračovat', href: '#mytests', urgent: true });
      const nextEvent = (calendar.upcoming || []).find((event) => event.signedUp);
      if (nextEvent) todo.push({ icon: 'calendar', text: `${nextEvent.title} · ${eventWhen(nextEvent.startsAt)}`, action: 'Kalendář', href: `#calendar/${nextEvent.id}` });
      // Operations "monitor": the old patient-monitor look, with live EMS numbers.
      const today = localYmd();
      const weekAhead = Date.now() + 7 * 86400e3;
      const staffCount = (roster.members || []).length;
      const absentToday = leaves?.overview ? leaves.overview.current.filter((leave) => leave.state === 'active').length : null;
      const eventsThisWeek = (calendar.upcoming || []).filter((event) => new Date(event.startsAt).getTime() <= weekAhead).length;
      const monitorHtml = `<div class="pulse-card today-monitor" aria-label="Přehled provozu">
          <div class="monitor-top"><span>EMS · PROVOZ LIVE</span><span class="monitor-top-right"><button type="button" class="amb-switch" data-amb-toggle role="switch" aria-pressed="${ambulanceLightsOn()}" aria-label="Majáky sanitky" title="${ambulanceLightsOn() ? 'Vypnout majáky' : 'Zapnout majáky'}"><span class="amb-switch-icon" aria-hidden="true">🚨</span><span class="amb-switch-track" aria-hidden="true"><span class="amb-switch-knob"></span></span></button><i></i></span></div>
          <div class="today-ambulance" aria-hidden="true">
            <div class="ambulance-stage code3${ambulanceLightsOn() ? '' : ' lights-off'}">
              <span class="spill blue qa"></span><span class="spill red qb"></span>
              <img src="assets/ambulance-off.webp" alt="" width="960" height="639">
              <span class="lamp white w2" style="left:3.44%;top:27.86%;width:1.25%;height:2.19%"></span>
              <span class="lamp white w1" style="left:48.65%;top:24.26%;width:1.35%;height:2.35%"></span>
              <span class="lamp red qb" style="left:3.23%;top:20.50%;width:2.50%;height:5.63%"></span>
              <span class="lamp blue qa" style="left:7.40%;top:19.56%;width:2.92%;height:5.48%"></span>
              <span class="lamp white w1" style="left:18.85%;top:17.37%;width:2.50%;height:5.01%"></span>
              <span class="lamp red qb" style="left:31.56%;top:14.08%;width:3.44%;height:6.89%"></span>
              <span class="lamp white w2" style="left:32.40%;top:21.91%;width:1.88%;height:2.97%"></span>
              <span class="lamp red qb" style="left:38.65%;top:13.62%;width:5.83%;height:6.10%"></span>
              <span class="lamp blue qa" style="left:45.94%;top:14.40%;width:5.42%;height:5.95%"></span>
              <span class="lamp white w1" style="left:52.19%;top:15.34%;width:3.23%;height:5.01%"></span>
              <span class="lamp white w2" style="left:60.00%;top:16.12%;width:3.33%;height:5.32%"></span>
              <span class="lamp blue qa2" style="left:63.96%;top:16.43%;width:5.10%;height:5.79%"></span>
              <span class="lamp red qb2" style="left:70.31%;top:17.06%;width:5.21%;height:5.95%"></span>
              <span class="lamp blue qa" style="left:50.00%;top:23.94%;width:5.10%;height:4.54%"></span>
              <span class="lamp blue qa2" style="left:55.21%;top:23.94%;width:5.10%;height:4.69%"></span>
              <span class="lamp white w1" style="left:60.42%;top:24.26%;width:3.02%;height:4.54%"></span>
              <span class="lamp red qb" style="left:63.54%;top:24.57%;width:4.79%;height:4.38%"></span>
              <span class="lamp red qb2" style="left:68.44%;top:24.73%;width:4.79%;height:4.38%"></span>
              <span class="lamp blue fa" style="left:74.48%;top:64.01%;width:3.33%;height:1.56%"></span>
              <span class="lamp red fb" style="left:90.62%;top:64.01%;width:2.08%;height:1.56%"></span>
              <span class="lamp head h1" style="left:65.62%;top:54.77%;width:3.12%;height:4.69%"></span>
              <span class="lamp head h2" style="left:95.52%;top:55.09%;width:1.56%;height:4.38%"></span>
            </div>
          </div>
          <div class="vitals">
            <a href="#staff"><small>ZAMĚSTNANCI</small><b>${staffCount}</b><span>celkem</span></a>
            <a href="${state.isAdmin ? '#admin/leaves' : '#staff'}"><small>NEPŘÍTOMNÍ</small><b>${absentToday ?? '—'}</b><span>dnes</span></a>
            <a href="#calendar"><small>AKCE</small><b>${eventsThisWeek}</b><span>tento týden</span></a>
          </div>
          <div class="monitor-status"><span>● EMS V PROVOZU</span><span>${new Date().toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
        </div>`;
      // Faint ECG trace behind the greeting: a normal sinus beat repeated across the width.
      const beat = (x) => [[x, 70], [x + 60, 70], [x + 72, 64], [x + 84, 70], [x + 104, 70], [x + 112, 76], [x + 122, 18], [x + 132, 96], [x + 140, 70], [x + 170, 70], [x + 186, 60], [x + 202, 70], [x + 240, 70]];
      const ecgPoints = Array.from({ length: 6 }, (_, i) => beat(i * 240)).flat().map(([x, y]) => `${x},${y}`).join(' ');
      box.innerHTML = `
        <div class="today-ecg" aria-hidden="true"><svg viewBox="0 0 1440 120" preserveAspectRatio="none"><polyline class="today-ecg-base" points="${ecgPoints}"/><polyline class="today-ecg-trace" points="${ecgPoints}"/></svg></div>
        <div class="today-hello">
          <h1>${hello}${firstName ? `, ${escapeHtml(firstName)}` : ''}</h1>
          <p>${[me.profile?.callsign, me.profile?.positionName, me.leave?.active ? `omluvenka do ${czDay(me.leave.active.endsOn)}` : 'k dispozici'].filter(Boolean).map(escapeHtml).join(' · ')}</p>
        </div>
        <div class="today-grid">
        <div class="today-card">
          <b>Co na tebe čeká</b>
          ${todo.length ? todo.map((item) => `<a class="today-row${item.urgent ? ' urgent' : ''}" href="${item.href}"><span class="today-icon">${icon(item.icon)}</span><span class="today-text">${escapeHtml(item.text)}</span><span class="today-action">${item.action} →</span></a>`).join('') : '<p class="today-empty">Nic nečeká — máš hotovo. 👌</p>'}
        </div>
        ${monitorHtml}
        </div></div>`;
    } catch { box.innerHTML = ''; }
  }

  // ---------- customizable dashboard (order + show/hide, per-browser via localStorage) ----------
  const HOME_SECTIONS = [
    { key: 'duty', label: 'Omluvenka a nejbližší akce', selector: '#dutyStrip' },
    { key: 'engagement', label: 'Otázka dne a žebříček', selector: '.engagement-row' },
    { key: 'recent', label: 'Pokračovat ve čtení', selector: '#recentSection' },
    { key: 'recommended', label: 'Doporučená trasa', selector: '#recommendedPathSection' },
  ];

  function loadDashboardPrefs() {
    const fallback = { order: HOME_SECTIONS.map((section) => section.key), hidden: [] };
    try {
      const raw = localStorage.getItem('ems-dashboard-prefs');
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const validKeys = new Set(HOME_SECTIONS.map((section) => section.key));
      const order = Array.isArray(parsed.order) ? parsed.order.filter((key) => validKeys.has(key)) : [];
      for (const section of HOME_SECTIONS) if (!order.includes(section.key)) order.push(section.key);
      const hidden = Array.isArray(parsed.hidden) ? parsed.hidden.filter((key) => validKeys.has(key)) : [];
      return { order, hidden };
    } catch {
      return fallback;
    }
  }

  function saveDashboardPrefs(prefs) {
    try { localStorage.setItem('ems-dashboard-prefs', JSON.stringify(prefs)); } catch { /* private mode etc. — just don't persist */ }
  }

  // Physically reorders the section elements in the DOM (not just a CSS
  // order trick) so keyboard/reader navigation follows the same order as
  // the visuals. Runs after each renderHome() so a saved preference stays
  // applied across re-renders (realm switches, coming back from a topic…).
  function applyDashboardLayout() {
    const container = $('#homeView');
    const anchor = $('.disclaimer-note', container);
    if (!container || !anchor) return;
    const prefs = loadDashboardPrefs();
    prefs.order.forEach((key) => {
      const section = HOME_SECTIONS.find((item) => item.key === key);
      const el = section && $(section.selector, container);
      if (!el) return;
      el.classList.toggle('user-hidden', prefs.hidden.includes(key));
      container.insertBefore(el, anchor);
    });
  }

  function openDashboardSettings() {
    const prefs = loadDashboardPrefs();
    const list = $('#dashboardSettingsList');
    const renderList = () => {
      list.innerHTML = prefs.order.map((key, index) => {
        const section = HOME_SECTIONS.find((item) => item.key === key);
        if (!section) return '';
        return `<div class="dashboard-settings-row">
          <label><input type="checkbox" data-toggle-key="${key}"${prefs.hidden.includes(key) ? '' : ' checked'}> ${escapeHtml(section.label)}</label>
          <div class="dashboard-settings-move">
            <button type="button" data-move-key="${key}" data-dir="up" ${index === 0 ? 'disabled' : ''} aria-label="Posunout nahoru">↑</button>
            <button type="button" data-move-key="${key}" data-dir="down" ${index === prefs.order.length - 1 ? 'disabled' : ''} aria-label="Posunout dolů">↓</button>
          </div>
        </div>`;
      }).join('');
      $$('[data-toggle-key]', list).forEach((checkbox) => checkbox.onchange = () => {
        const key = checkbox.dataset.toggleKey;
        prefs.hidden = checkbox.checked ? prefs.hidden.filter((item) => item !== key) : [...prefs.hidden, key];
      });
      $$('[data-move-key]', list).forEach((button) => button.onclick = () => {
        const key = button.dataset.moveKey;
        const index = prefs.order.indexOf(key);
        const swapWith = button.dataset.dir === 'up' ? index - 1 : index + 1;
        if (swapWith < 0 || swapWith >= prefs.order.length) return;
        [prefs.order[index], prefs.order[swapWith]] = [prefs.order[swapWith], prefs.order[index]];
        renderList();
      });
    };
    renderList();
    $('#dashboardSettingsDialog').showModal();
    $('#dashboardSettingsSave').onclick = () => {
      saveDashboardPrefs(prefs);
      $('#dashboardSettingsDialog').close();
      applyDashboardLayout();
      if (!prefs.hidden.includes('duty') && $('#dutyStrip')?.hidden) loadDutyStrip();
    };
    $('#dashboardSettingsCancel').onclick = () => $('#dashboardSettingsDialog').close();
  }

  // "Pokračovat ve čtení" merges what used to be two separate sections: a
  // big "continue" banner (just state.recent[0]) and a full "Naposledy
  // navštívené" list below it — the banner was always a strict subset of
  // the list, so showing both was pure duplication. The most recent topic
  // now gets the featured continue-card; the rest render as a plain list
  // underneath it, under one shared section/heading.
  function renderRecent() {
    const recentTopics = state.recent.map((id) => topicById.get(id)).filter(Boolean);
    $('#recentSection').hidden = recentTopics.length === 0;
    if (recentTopics.length === 0) return;
    const [first, ...rest] = recentTopics;
    $('#continueTitle').textContent = first.title;
    $('#continueMeta').textContent = first.categoryData.title;
    $('#continueCard').onclick = () => { location.hash = `topic/${first.id}`; };
    $('#recentList').innerHTML = rest.map((topic) => `
      <button class="topic-row tilt-card" data-tilt-strength="9" data-tilt-lift="10" data-tilt-scale="1.02" data-topic-id="${topic.id}">
        <span class="topic-row-icon">${topicIcon(topic)}</span>
        <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b><span>${escapeHtml(topic.categoryData.title)}</span></span>
        <span class="level-pill">Otevřít</span>
      </button>`).join('');
    $$('[data-topic-id]', $('#recentList')).forEach((button) => button.onclick = () => { location.hash = `topic/${button.dataset.topicId}`; });
  }

  // Progress bars/rings render at 0 and get their real width/offset applied
  // a couple frames later, so the fill visibly animates in instead of
  // snapping straight to its final value. Double rAF makes sure the 0-state
  // actually paints once before we change it (a single rAF can still land
  // before that first paint).
  function animateFills(root = document) {
    const bars = $$('.progress-bar > span[data-target]', root);
    const rings = $$('circle[data-target]', root);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      bars.forEach((el) => {
        el.style.width = el.dataset.target;
        el.classList.remove('shine');
        void el.offsetWidth;
        el.classList.add('shine');
      });
      rings.forEach((el) => { el.style.strokeDashoffset = el.dataset.target; });
    }));
  }

  // ---------- confetti burst (badge unlocks) ----------
  const CONFETTI_COLORS = ['var(--accent)', 'var(--amber)', 'var(--pink)', 'var(--cyan)', 'var(--blue)', 'var(--purple)'];
  function spawnConfetti(layer, count = 26) {
    if (!layer) return;
    layer.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece' + (Math.random() < 0.4 ? ' round' : '');
      const dir = Math.random() < 0.5 ? -1 : 1;
      const spread = 28 + Math.random() * 78;
      const startX = dir * Math.random() * 6;
      const midX = dir * spread;
      const endX = dir * (spread + 18 + Math.random() * 42);
      const peakY = -(52 + Math.random() * 48);
      const fallY = 92 + Math.random() * 68;
      piece.style.setProperty('--startX', startX.toFixed(1) + 'px');
      piece.style.setProperty('--midX', midX.toFixed(1) + 'px');
      piece.style.setProperty('--endX', endX.toFixed(1) + 'px');
      piece.style.setProperty('--peakY', peakY.toFixed(1) + 'px');
      piece.style.setProperty('--fallY', fallY.toFixed(1) + 'px');
      piece.style.setProperty('--rot', (Math.random() * 620 - 310).toFixed(0) + 'deg');
      piece.style.setProperty('--delay', (Math.random() * 0.12).toFixed(2) + 's');
      piece.style.setProperty('--c', CONFETTI_COLORS[i % CONFETTI_COLORS.length]);
      layer.appendChild(piece);
    }
    setTimeout(() => { layer.innerHTML = ''; }, 1500);
  }

  // ---------- iOS-picker-style rolling digit reel ----------
  function buildReel(container, value) {
    if (!container) return;
    const digits = String(value).split('');
    container.innerHTML = digits.map(() => {
      let cells = '';
      for (let d = 0; d <= 9; d++) cells += `<span>${d}</span>`;
      return `<span class="reel-digit"><span class="reel-strip">${cells}</span></span>`;
    }).join('');
    setReel(container, value, false);
  }
  function setReel(container, value, animate) {
    if (!container) return;
    const digits = String(value).split('');
    const reels = container.querySelectorAll('.reel-digit');
    if (reels.length !== digits.length) { buildReel(container, value); return; }
    reels.forEach((reel, i) => {
      const strip = reel.querySelector('.reel-strip');
      const d = Number(digits[i]);
      if (!animate) strip.style.transition = 'none';
      strip.style.transform = `translateY(-${d * 15}px)`;
      if (!animate) requestAnimationFrame(() => { strip.style.transition = ''; });
    });
  }

  // ---------- 3D tilt toward the cursor, sitewide ----------
  // Any element marked with the `tilt-card` class gets this, automatically,
  // wherever and whenever it's rendered — one delegated listener instead of
  // wiring every render site individually (this site has ~6+ different card
  // grids created in different functions at different times; delegation
  // means a template just needs the class, nothing else, and it keeps
  // working across re-renders without re-binding anything). Each card's own
  // CSS sets the resting `transform: perspective(...) rotateX(0) rotateY(0)
  // translateZ(0)` + `transform-style: preserve-3d`; override strength/lift
  // per card type via `data-tilt-strength` / `data-tilt-lift` attributes.
  let tiltedEl = null;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  function resetTilt(el) {
    el.classList.remove('tilting');
    el.style.transform = '';
  }
  document.addEventListener('mousemove', (event) => {
    if (reducedMotionQuery.matches || !finePointerQuery.matches) return;
    const card = event.target.closest ? event.target.closest('.tilt-card') : null;
    if (card !== tiltedEl) {
      if (tiltedEl) resetTilt(tiltedEl);
      tiltedEl = card;
    }
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const strength = Number(card.dataset.tiltStrength) || 13;
    const lift = Number(card.dataset.tiltLift) || 16;
    const scale = Number(card.dataset.tiltScale) || 1.035;
    const perspective = Number(card.dataset.tiltPerspective) || 800;
    const rotY = (px - 0.5) * strength;
    const rotX = (0.5 - py) * strength;
    card.classList.add('tilting');
    card.style.transform = `perspective(${perspective}px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(${lift}px) scale(${scale})`;
    let sheen = card.querySelector('.card-sheen');
    if (!sheen) {
      sheen = document.createElement('span');
      sheen.className = 'card-sheen';
      card.appendChild(sheen);
    }
    sheen.style.setProperty('--mx', (px * 100) + '%');
    sheen.style.setProperty('--my', (py * 100) + '%');
  });
  document.addEventListener('mouseleave', () => {
    if (tiltedEl) { resetTilt(tiltedEl); tiltedEl = null; }
  }, true);

  function renderHomeProgress() {
    const realTopics = topics.filter((topic) => !topic.reference);
    if (!state.userId || !realTopics.length) { $('#homeProgress').hidden = true; $('#homeRealmRings').hidden = true; return; }
    const readCount = realTopics.filter((topic) => state.read.has(topic.id)).length;
    const percent = Math.round((readCount / realTopics.length) * 100);
    $('#homeProgressBar').style.width = '0%';
    $('#homeProgressBar').dataset.target = `${percent}%`;
    $('#homeProgressLabel').textContent = `${readCount}/${realTopics.length} přečteno napříč tvými oblastmi (${percent} %)`;
    $('#homeProgress').hidden = false;
    renderRealmRings();
    animateFills();
  }

  function renderRealmRings() {
    const container = $('#homeRealmRings');
    if (!container) return;
    const realmList = data.realms.filter((realm) => realm.key !== 'all');
    const radius = 24;
    const circumference = 2 * Math.PI * radius;
    const ringsHtml = realmList.map((realm) => {
      const realmTopics = topics.filter((topic) => !topic.reference && topic.categoryData.realm === realm.key);
      if (!realmTopics.length) return '';
      const readCount = realmTopics.filter((topic) => state.read.has(topic.id)).length;
      const percent = Math.round((readCount / realmTopics.length) * 100);
      const offset = circumference * (1 - percent / 100);
      const color = realmColors[realm.key] || 'var(--accent)';
      return `
        <div class="realm-ring" title="${escapeHtml(realm.title)}: ${readCount}/${realmTopics.length}">
          <svg viewBox="0 0 56 56" width="56" height="56">
            <circle cx="28" cy="28" r="${radius}" fill="none" stroke="var(--line)" stroke-width="5"></circle>
            <circle cx="28" cy="28" r="${radius}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${circumference}" data-target="${offset}" transform="rotate(-90 28 28)"></circle>
          </svg>
          <span class="realm-ring-percent">${percent}%</span>
          <span class="realm-ring-label">${realm.icon}</span>
        </div>`;
    }).join('');
    container.innerHTML = ringsHtml;
    container.hidden = !ringsHtml;
  }

  function renderRecommendedPath() {
    const section = $('#recommendedPathSection');
    if (!section) return;
    if (!state.userId) { section.hidden = true; return; }
    const nextTopics = topics.filter((topic) => !topic.reference && !state.read.has(topic.id)).slice(0, 5);
    if (!nextTopics.length) { section.hidden = true; return; }
    $('#recommendedPathList').innerHTML = nextTopics.map((topic) => `
      <button class="topic-row tilt-card" data-tilt-strength="9" data-tilt-lift="10" data-tilt-scale="1.02" data-topic-id="${topic.id}">
        <span class="topic-row-icon">${topicIcon(topic)}</span>
        <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b><span>${escapeHtml(topic.categoryData.title)}</span></span>
        <span class="level-pill">Otevřít</span>
      </button>`).join('');
    $$('[data-topic-id]', $('#recommendedPathList')).forEach((button) => button.onclick = () => { location.hash = `topic/${button.dataset.topicId}`; });
    section.hidden = false;
  }

  function dailyQuestionOptionsHtml(options, opts) {
    const { disabled, selectedIndex, correctIndex, justAnswered } = opts;
    return `<div class="daily-question-options">${options.map((text, index) => {
      let cls = 'daily-question-option';
      if (correctIndex !== null && correctIndex !== undefined) {
        // The ring/shake feedback animations key off these classes directly,
        // so they must only land here right after answering — not on every
        // page load that happens to show an already-answered question.
        if (index === correctIndex) cls += justAnswered ? ' correct' : ' correct no-anim';
        else if (index === selectedIndex) cls += ' incorrect';
      }
      return `<button type="button" class="${cls}" data-option-index="${index}" ${disabled ? 'disabled' : ''}>
        <span class="daily-question-option-marker"></span>
        <span class="daily-question-option-text">${escapeHtml(text)}</span>
      </button>`;
    }).join('')}</div>`;
  }

  function streakUnitText(streak, bestStreak) {
    const unit = streak === 1 ? 'den' : (streak >= 2 && streak <= 4 ? 'dny' : 'dní');
    return `${unit} v řadě${bestStreak > streak ? ` · rekord ${bestStreak}` : ''}`;
  }

  async function renderDailyQuestion() {
    const section = $('#dailyQuestionSection');
    const card = $('#dailyQuestionCard');
    if (!section || !card) return;
    if (!state.userId) { section.hidden = true; return; }
    if (!card.innerHTML.trim()) {
      card.innerHTML = `<div class="daily-question-box" style="min-height:190px">${skeletonHtml(4)}</div>`;
      section.hidden = false;
    }
    try {
      const response = await fetch('/api/daily-question', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok || !result.question) { section.hidden = true; return; }
      const { question, answeredToday, lastAnswerCorrect, lastAnswerCorrectIndex, streak, bestStreak } = result;
      section.hidden = false;
      card.innerHTML = `
        <div class="daily-question-box">
          <div class="daily-question-head">
            <span class="eyebrow"><span></span>OTÁZKA DNE</span>
            <span class="daily-question-streak">🔥 <span class="reel-num"></span> <span class="streak-unit">${streakUnitText(streak, bestStreak)}</span></span>
          </div>
          ${!answeredToday && streak > 0 ? `<p class="daily-question-streak-warning">🔥 Dnes ještě neztrácej svou sérii (${streak} ${streak === 1 ? 'den' : streak >= 2 && streak <= 4 ? 'dny' : 'dní'}) — zodpověz otázku níž.</p>` : ''}
          <p class="daily-question-topic">${escapeHtml(question.topicTitle)}</p>
          <p class="daily-question-text">${escapeHtml(question.question)}</p>
          <div id="dailyQuestionOptionsWrap">${dailyQuestionOptionsHtml(question.options, {
            disabled: answeredToday,
            selectedIndex: null,
            correctIndex: answeredToday ? lastAnswerCorrectIndex : null,
          })}</div>
          <p class="daily-question-done" id="dailyQuestionFeedback" ${answeredToday ? '' : 'hidden'}>${answeredToday ? (lastAnswerCorrect ? '✅ Dnes jsi odpověděl/a správně. Zítra je tu další otázka!' : '❌ Dnešní odpověď nebyla správná — správnou možnost vidíš zeleně. Zítra zkus další.') : ''}</p>
        </div>`;
      const streakReel = $('.reel-num', card);
      streakReel.dataset.value = String(streak);
      buildReel(streakReel, streak);
      if (!answeredToday) {
        $$('.daily-question-option', card).forEach((button) => {
          button.onclick = async () => {
            const selectedIndex = Number(button.dataset.optionIndex);
            $$('.daily-question-option', card).forEach((b) => { b.disabled = true; });
            try {
              const res = await fetch('/api/daily-question/answer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ dateKey: question.dateKey, questionId: question.id, selectedIndex }),
              });
              const answerResult = await res.json();
              if (res.ok && answerResult.ok) {
                state.dailyBonusStreak = answerResult.streak;
                state.dailyBonusBestStreak = answerResult.bestStreak;
                state.dailyBonusCount = answerResult.totalAnswered;
                state.dailyBonusBestCorrectStreak = answerResult.bestCorrectStreak || 0;
                $('#dailyQuestionOptionsWrap').innerHTML = dailyQuestionOptionsHtml(question.options, {
                  disabled: true,
                  selectedIndex,
                  correctIndex: answerResult.correctIndex,
                  justAnswered: true,
                });
                const feedback = $('#dailyQuestionFeedback');
                feedback.hidden = false;
                feedback.textContent = answerResult.correct
                  ? '✅ Správně! Série roste. Zítra je tu další otázka.'
                  : '❌ Tentokrát to nevyšlo — správnou možnost vidíš zeleně. Série se nezvýší, ale zůstává, protože jsi dnes odpověděl/a. Zítra zkus další.';
                const answerStreakReel = $('.reel-num', card);
                if (answerStreakReel) {
                  setReel(answerStreakReel, answerResult.streak, Number(answerStreakReel.dataset.value) !== answerResult.streak);
                  answerStreakReel.dataset.value = String(answerResult.streak);
                }
                $('.streak-unit', card).textContent = streakUnitText(answerResult.streak, answerResult.bestStreak);
                renderTopStreaks();
                if (checkAndNotifySecretBadges()) persistUserData();
              } else {
                $$('.daily-question-option', card).forEach((b) => { b.disabled = false; });
              }
            } catch {
              $$('.daily-question-option', card).forEach((b) => { b.disabled = false; });
            }
          };
        });
      }
    } catch {
      section.hidden = true;
    }
  }

  async function renderTopStreaks() {
    const section = $('#topStreaksSection');
    const card = $('#topStreaksCard');
    if (!section || !card) return;
    if (!state.userId) { section.hidden = true; return; }
    try {
      const response = await fetch('/api/daily-streak-leaderboard', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok || !result.leaderboard.length) { section.hidden = true; return; }
      section.hidden = false;
      card.innerHTML = `
        <h2 class="badge-section-title top-streaks-title">🔥 Nejdelší série tento měsíc</h2>
        <div class="leaderboard-list top-streaks-list">${result.leaderboard.map((entry, index) => `
          <div class="leaderboard-row${entry.discordId === state.userId ? ' me' : ''}">
            <span class="leaderboard-rank">${index + 1}.</span>
            <span class="leaderboard-name">${crownedNameHtml(entry.displayName, entry.isChampion, false, entry.isLegendChampion)}</span>
            <span class="leaderboard-total">${entry.streak} 🔥</span>
          </div>`).join('')}</div>`;
    } catch {
      section.hidden = true;
    }
  }

  async function renderSpecialists() {
    const section = $('#specialistsSection');
    const card = $('#specialistsCard');
    if (!section || !card) return;
    if (!state.userId) { section.hidden = true; return; }
    try {
      const response = await fetch('/api/specialists', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) { section.hidden = true; return; }
      section.hidden = false;
      card.innerHTML = `
        <h2 class="badge-section-title specialists-title">🩺 Specialisté oborů</h2>
        <div class="specialists-grid">${specialistRealmOrder.map((realm) => {
          const def = realmSpecialistDefs[realm];
          const holder = result.specialists?.[realm];
          return `
            <div class="specialist-row">
              <span class="specialist-icon">${def.icon}</span>
              <span class="specialist-copy">
                <b>${escapeHtml(def.title)}</b>
                <span>${holder ? `${escapeHtml(holder.displayName)} · ${Math.round(holder.accuracy * 100)} %` : 'Zatím nikdo nesplnil podmínku'}</span>
              </span>
            </div>`;
        }).join('')}</div>`;
    } catch {
      section.hidden = true;
    }
  }

  function categoryCompletion(category) {
    const realTopics = category.topics.filter((topic) => !topic.reference);
    const readCount = realTopics.filter((topic) => state.read.has(topic.id)).length;
    const percent = realTopics.length ? Math.round((readCount / realTopics.length) * 100) : 0;
    return { readCount, total: realTopics.length, percent };
  }

  // Standalone "Materiály" page (#library) — used to live glued to the
  // bottom of the home page; split out because it's a distinct task
  // ("go pick a chapter and read it") from the personal dashboard above.
  function renderLibraryPage() {
    setView('library');
    document.title = 'Materiály · EMS Internal System';
    scrollTo({ top: 0, behavior: 'smooth' });
    closeSidebar();
    // renderLibrary() rebuilds the sidebar nav itself (to sync the realm/
    // chapter sub-nav to state.realm), so mark "Materiály" active only
    // after that rebuild — otherwise it gets wiped out immediately.
    renderLibrary();
    // Reading progress and the field specialists live here, next to the
    // material they're about.
    renderHomeProgress();
    renderSpecialists();
    renderLibrarySources();
    setActiveNav('special', 'library');
    if (scrollToSourcesPending) {
      // After this page's own scroll to the top has finished (and survives the
      // page being rendered again once the session loads).
      clearTimeout(renderLibraryPage.sourcesTimer);
      renderLibraryPage.sourcesTimer = setTimeout(() => {
        scrollToSourcesPending = false;
        const sources = $('#librarySources');
        if (sources && !$('#libraryView').hidden) scrollTo({ top: sources.getBoundingClientRect().top + scrollY - 80, behavior: 'smooth' });
      }, 700);
    }
  }

  function renderLibrary() {
    $('#realmCards').innerHTML = data.realms.filter((realm) => realm.key !== 'all').map((realm) => {
      const count = categories.filter((category) => category.realm === realm.key).reduce((sum, category) => sum + categoryCount(category), 0);
      return `<button class="realm-card tilt-card${state.realm === realm.key ? ' active' : ''}" data-realm="${realm.key}" data-icon="${realm.icon}" data-tilt-strength="11" data-tilt-lift="14" data-tilt-scale="1.03" style="--realm-color:${realmColors[realm.key]}">
        <small>${count} TÉMAT</small><b>${escapeHtml(realm.title)}</b><span>${escapeHtml(realmDescriptions[realm.key])}</span>
      </button>`;
    }).join('');
    $$('.realm-card').forEach((button) => {
      button.addEventListener('click', () => {
        state.realm = button.dataset.realm;
        localStorage.setItem('ems-realm', state.realm);
        renderLibrary();
      });
    });

    const selected = data.realms.find((realm) => realm.key === state.realm) || data.realms[0];
    const visible = state.realm === 'all' ? [] : categories.filter((category) => category.realm === state.realm);
    $('#libraryTitle').textContent = state.realm === 'all' ? 'Nejdřív vyber oblast' : selected.title;
    $('#libraryDescription').textContent = state.realm === 'all'
      ? 'Zvol terénní péči, nemocniční péči, psychiatrii nebo školení. Potom uvidíš pouze kapitoly patřící do vybrané oblasti.'
      : realmDescriptions[state.realm];
    renderSidebarNavigation();
    $$('[data-realm-link]').forEach((link) => link.classList.toggle('active', link.dataset.realmLink === state.realm));
    $$('.realm-card').forEach((button) => button.classList.toggle('active', button.dataset.realm === state.realm));
    $('#categoryGrid').innerHTML = visible.length ? visible.map((category) => {
      const completion = categoryCompletion(category);
      return `
      <article class="category-card tilt-card" data-open-category="${category.key}" tabindex="0" role="link">
        <div class="category-image">
          <img src="${category.image.file}" alt="${escapeHtml(category.image.alt)}" loading="lazy">
          <span class="category-tag">${escapeHtml(realmNames[category.realm])}</span>
          ${completion.total && completion.percent === 100 ? '<span class="category-done-badge">✓ Hotovo</span>' : ''}
        </div>
        <div class="category-body">
          <h3>${categoryIcons[category.key]} ${escapeHtml(category.title)}</h3>
          <p>${escapeHtml(category.description)}</p>
          <div class="category-meta"><span>${categoryCount(category)} témat + slovník</span><i>Otevřít →</i></div>
        </div>
      </article>
    `;
    }).join('') : '<div class="empty-card">Vyber nahoře oblast, kterou chceš otevřít. Ostatní materiály se potom skryjí.</div>';
    $$('[data-open-category]').forEach((card) => {
      const open = () => { location.hash = `category/${card.dataset.openCategory}`; };
      card.addEventListener('click', open);
      card.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') open(); });
    });
  }

  function renderCategory(key) {
    const category = categoryByKey.get(key);
    if (!category) return routeHome();
    state.realm = category.realm;
    localStorage.setItem('ems-realm', state.realm);
    renderSidebarNavigation();
    setView('category');
    setActiveNav('category', key);
    document.title = `${category.title} · EMS Internal System`;
    const completion = categoryCompletion(category);
    $('#categoryHero').innerHTML = `
      <img src="${category.image.file}" alt="${escapeHtml(category.image.alt)}">
      <div class="category-hero-copy">
        <span class="access-pill">${escapeHtml(category.accessLabel)}</span>
        <h1>${categoryIcons[key]} ${escapeHtml(category.title)}${completion.total && completion.percent === 100 ? ' <span class="category-done-badge inline">✓ Hotovo</span>' : ''}</h1>
        <p>${escapeHtml(category.description)}</p>
        ${completion.total ? `<div class="category-progress">
          <div class="progress-bar"><span data-target="${completion.percent}%"></span></div>
          <small>${completion.readCount}/${completion.total} přečteno</small>
        </div>` : ''}
      </div>`;
    animateFills($('#categoryHero'));
    $('#categoryFilter').value = '';
    renderTopicList(category, '');
    $('#categoryFilter').oninput = (event) => renderTopicList(category, event.target.value);
    scrollTo({ top: 0, behavior: 'smooth' });
    closeSidebar();
  }

  function renderTopicList(category, query) {
    const needle = normalize(query);
    const visible = category.topics.filter((topic) => !needle || normalize(`${topic.title} ${topic.simple}`).includes(needle));
    $('#topicCount').textContent = `${visible.length} položek`;
    $('#topicList').innerHTML = visible.length ? visible.map((topic) => {
      const levelClass = topic.level === 'Pokročilé' ? 'advanced' : topic.level === 'Reference' ? 'reference' : '';
      return `<button class="topic-row tilt-card" data-tilt-strength="9" data-tilt-lift="10" data-tilt-scale="1.02" data-topic-id="${topic.id}">
        <span class="topic-row-icon">${topicIcon(topic)}</span>
        <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b><span>${escapeHtml(topic.simple)}</span></span>
        <span class="level-pill ${levelClass}">${escapeHtml(topic.level)}</span>
      </button>`;
    }).join('') : '<div class="empty-card">V této kapitole jsem takový výraz nenašel.</div>';
    $$('[data-topic-id]', $('#topicList')).forEach((button) => button.addEventListener('click', () => {
      location.hash = `topic/${button.dataset.topicId}`;
    }));
  }

  let currentTopicId = null;

  function renderTopic(id) {
    const topic = topicById.get(id);
    if (!topic) return routeHome();
    currentTopicId = id;
    const category = topic.categoryData;
    state.realm = category.realm;
    localStorage.setItem('ems-realm', state.realm);
    trackRecent(topic.id);
    renderSidebarNavigation();
    setView('topic');
    setActiveNav('topic', topic.category);
    document.title = `${topic.title} · EMS Internal System`;
    $('#breadcrumbs').innerHTML = `
      <button data-crumb-home>Materiály</button><span>›</span>
      <button data-crumb-category="${category.key}">${escapeHtml(category.title)}</button><span>›</span>
      <span>${escapeHtml(topic.title)}</span>`;
    $('[data-crumb-home]').onclick = () => { location.hash = 'library'; };
    $('[data-crumb-category]').onclick = () => { location.hash = `category/${category.key}`; };
    const saved = state.bookmarks.has(topic.id);
    $('#topicHeader').dataset.icon = topicIcon(topic);
    $('#topicHeader').innerHTML = `
      <div class="topic-title-row">
        <div><div class="eyebrow"><span></span>${escapeHtml(category.title.toLocaleUpperCase('cs'))}</div><h1>${escapeHtml(topic.title)}</h1></div>
        <div class="topic-actions">
          <button class="bookmark-btn${saved ? ' saved' : ''}" data-bookmark="${topic.id}">${saved ? '★ Uloženo' : '☆ Uložit'}</button>
          <button class="bookmark-btn" data-report="${topic.id}">🚩 Nahlásit</button>
        </div>
      </div>
      <p>${escapeHtml(topic.simple)}</p>`;
    $('[data-bookmark]').onclick = () => toggleBookmark(topic.id, true);
    $('[data-report]').onclick = () => openReportDialog(topic);
    bindNoteEditor(topic);
    $('.read-card').hidden = Boolean(topic.reference);
    if (!topic.reference) {
      bindReadToggle(topic);
      $('#flashcardBtn').onclick = () => openFlashcards(topic);
    }

    $('#articleContent').innerHTML = topic.messages.map((message, index) => renderMessage(message, topic, index)).join('');
    bindArticleImages();
    if (topic.id === 'surgery/jak-cist-operacni-postupy') bindHiddenEasterEgg();
    resetPageFind();
    buildToc();
    renderPager(topic);
    renderRelatedTopics(topic);
    decorateEditControls();
    applyHighlights(topic.id);
    scrollTo({ top: 0, behavior: 'smooth' });
    closeSidebar();
  }

  // ---------- Zvýrazňovač v materiálech ----------
  // Select text in a topic → "Zvýraznit". Stored per user as the text, its
  // content block and which occurrence of that text in the block it is.
  let highlightTool = null;
  let highlightSelection = null;

  function blockTextNodes(block) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }

  function nthIndexOf(haystack, needle, occurrence) {
    let index = -1;
    for (let i = 0; i <= occurrence; i += 1) {
      index = haystack.indexOf(needle, index + 1);
      if (index < 0) return -1;
    }
    return index;
  }

  function wrapHighlight(block, start, end, id) {
    let offset = 0;
    for (const node of blockTextNodes(block)) {
      const nodeStart = offset;
      offset += node.data.length;
      if (offset <= start || nodeStart >= end || node.parentElement?.closest('button, .block-edit-btn')) continue;
      let target = node;
      if (start > nodeStart) target = target.splitText(start - nodeStart);
      if (end < offset) target.splitText(end - Math.max(start, nodeStart));
      if (!target.data.trim()) continue;
      const mark = document.createElement('mark');
      mark.className = 'hl-mark';
      mark.dataset.hl = id;
      target.replaceWith(mark);
      mark.append(target);
    }
  }

  function unwrapHighlight(id) {
    $$(`mark.hl-mark[data-hl="${CSS.escape(id)}"]`).forEach((mark) => {
      const parent = mark.parentNode;
      mark.replaceWith(...mark.childNodes);
      parent.normalize();
    });
  }

  function placeHighlight(highlight) {
    const block = $(`#articleContent .content-block[data-content-index="${Number(highlight.block)}"]`);
    if (!block || $(`mark.hl-mark[data-hl="${CSS.escape(highlight.id)}"]`, block)) return;
    const start = nthIndexOf(block.textContent, highlight.text, highlight.occurrence);
    if (start >= 0) wrapHighlight(block, start, start + highlight.text.length, highlight.id);
  }

  async function applyHighlights(topicId) {
    hideHighlightTool();
    if (!state.userId) return;
    try {
      const response = await fetch(`/api/highlights?topic=${encodeURIComponent(topicId)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok || currentTopicId !== topicId) return;
      result.highlights.forEach(placeHighlight);
    } catch { /* highlights are a nice-to-have */ }
  }

  function hideHighlightTool() {
    if (highlightTool) highlightTool.hidden = true;
    highlightSelection = null;
  }

  function showHighlightTool(rect, html) {
    if (!highlightTool) {
      highlightTool = document.createElement('div');
      highlightTool.className = 'hl-tool';
      highlightTool.setAttribute('role', 'toolbar');
      // keep the text selection when the button is pressed
      highlightTool.addEventListener('mousedown', (event) => event.preventDefault());
      document.body.append(highlightTool);
    }
    highlightTool.innerHTML = html;
    highlightTool.hidden = false;
    const width = highlightTool.offsetWidth;
    const left = Math.min(window.innerWidth - width - 8, Math.max(8, rect.left + rect.width / 2 - width / 2));
    const top = rect.top > 56 ? rect.top - highlightTool.offsetHeight - 8 : rect.bottom + 8;
    highlightTool.style.left = `${left}px`;
    highlightTool.style.top = `${top}px`;
  }

  function readHighlightSelection() {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.rangeCount) return null;
    const range = selection.getRangeAt(0);
    const startBlock = (range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement)?.closest('.content-block[data-content-index]');
    const endBlock = (range.endContainer.nodeType === 1 ? range.endContainer : range.endContainer.parentElement)?.closest('.content-block[data-content-index]');
    if (!startBlock || startBlock !== endBlock || !startBlock.closest('#articleContent') || startBlock.closest('.content-editor, [contenteditable]')) return null;
    const raw = range.toString();
    const text = raw.trim();
    if (text.length < 2) return null;
    const before = document.createRange();
    before.setStart(startBlock, 0);
    before.setEnd(range.startContainer, range.startOffset);
    const start = before.toString().length + (raw.length - raw.trimStart().length);
    const full = startBlock.textContent;
    let occurrence = 0;
    for (let index = full.indexOf(text); index >= 0 && index < start; index = full.indexOf(text, index + 1)) occurrence += 1;
    if (nthIndexOf(full, text, occurrence) !== start) return null;
    return { block: Number(startBlock.dataset.contentIndex), blockEl: startBlock, text, occurrence, start, rect: range.getBoundingClientRect() };
  }

  function onHighlightSelect() {
    if (!state.userId || $('#topicView').hidden) return;
    setTimeout(() => {
      const picked = readHighlightSelection();
      if (!picked) { if (!highlightTool?.matches(':hover')) hideHighlightTool(); return; }
      if (picked.text.length > 1000) { hideHighlightTool(); return; }
      highlightSelection = picked;
      showHighlightTool(picked.rect, `<button type="button" data-hl-add><span aria-hidden="true">🖍</span> Zvýraznit</button>`);
    }, 0);
  }

  // a plain click on an existing highlight opens its own popup instead
  const highlightClickOnMark = (event) => event.target.closest?.('mark.hl-mark') && window.getSelection()?.isCollapsed;
  document.addEventListener('mouseup', (event) => { if (!event.target.closest?.('.hl-tool') && !highlightClickOnMark(event)) onHighlightSelect(); });
  document.addEventListener('touchend', (event) => { if (!event.target.closest?.('.hl-tool') && !highlightClickOnMark(event)) setTimeout(onHighlightSelect, 250); });
  document.addEventListener('scroll', () => { if (highlightTool && !highlightTool.hidden) hideHighlightTool(); }, true);
  document.addEventListener('click', async (event) => {
    const add = event.target.closest?.('[data-hl-add]');
    const remove = event.target.closest?.('[data-hl-remove]');
    const mark = event.target.closest?.('mark.hl-mark');
    if (add && highlightSelection) {
      const picked = highlightSelection;
      const topicId = currentTopicId;
      hideHighlightTool();
      window.getSelection()?.removeAllRanges();
      try {
        const result = await postJson('/api/highlights', { topicId, block: picked.block, text: picked.text, occurrence: picked.occurrence });
        if (currentTopicId === topicId && picked.blockEl.isConnected) wrapHighlight(picked.blockEl, picked.start, picked.start + picked.text.length, result.id);
      } catch (error) {
        showToast(error.message);
      }
    } else if (remove) {
      const id = remove.dataset.hlRemove;
      hideHighlightTool();
      try {
        await postJson('/api/highlights', { id }, 'DELETE');
        unwrapHighlight(id);
      } catch (error) {
        showToast(error.message);
      }
    } else if (mark && window.getSelection()?.isCollapsed) {
      showHighlightTool(mark.getBoundingClientRect(), `<button type="button" data-hl-remove="${escapeHtml(mark.dataset.hl)}">Odebrat zvýraznění</button>`);
    } else if (!event.target.closest?.('.hl-tool') && window.getSelection()?.isCollapsed) {
      hideHighlightTool();
    }
  });

  function renderMessage(message, topic, index) {
    if (message.kind === 'image' && message.image) {
      const image = message.image;
      const caption = markdownToHtml(image.caption, `media-${index}`);
      const picture = `<img src="${image.file}" alt="${escapeHtml(image.alt)}" loading="lazy" data-lightbox>`;
      return `<section class="content-block media-block" data-content-index="${index}">
        <div class="media-frame">
          ${image.spoiler
            ? `<div class="spoiler-wrap">${picture}<button class="spoiler-button" type="button">⚠️ Zobrazit explicitní výukový obrázek</button></div>`
            : picture}
        </div>
        <div class="media-caption">${caption}</div>
      </section>`;
    }
    let content = message.content || '';
    if (message.kind === 'intro') content = content.replace(new RegExp(`^#\\s+${escapeRegExp(topic.title)}\\s*`), '');
    return `<section class="content-block ${escapeHtml(message.kind || 'detail')}" data-content-index="${index}">${markdownToHtml(content, `block-${index}`)}</section>`;
  }

  // ---------- super admin: inline editing of materials ----------
  async function contentRequest(method, body, path = '/api/admin/content') {
    const response = await fetch(path, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) throw new Error(result.error || 'Uložení se nepovedlo.');
    return result;
  }

  function setLocalContent(topicId, target, value, edited) {
    const topic = topicById.get(topicId);
    if (!topic) return;
    if (target === 'field:simple') {
      const source = categories.flatMap((category) => category.topics).find((item) => item.id === topicId);
      [topic, source].forEach((item) => { if (item) { item.simple = value; item.simpleEdited = edited; } });
    } else {
      const message = topic.messages[Number(target.slice(4))];
      if (message) { message.content = value; message.edited = edited; }
    }
    abbrevIndex = null;
  }

  function decorateEditControls() {
    if (!state.isSuperAdmin || !currentTopicId || !location.hash.startsWith('#topic/')) return;
    const topic = topicById.get(currentTopicId);
    const article = $('#articleContent');
    if (!topic || !article) return;
    $$('.content-block[data-content-index]', article).forEach((section) => {
      const message = topic.messages[Number(section.dataset.contentIndex)];
      if (!message || message.kind === 'image') return;
      section.classList.add('editable');
      section.classList.toggle('is-edited', Boolean(message.edited));
      const button = section.querySelector('.block-edit-btn');
      if (button) {
        button.title = message.edited ? 'Upraveno na webu — upravit znovu' : 'Upravit tento blok';
      } else {
        section.insertAdjacentHTML('beforeend', `<button class="block-edit-btn" type="button" data-edit-block="${section.dataset.contentIndex}" aria-label="Upravit tento blok" title="${message.edited ? 'Upraveno na webu — upravit znovu' : 'Upravit tento blok'}">${icon('note')}</button>`);
      }
    });
    const actions = $('#topicHeader .topic-actions');
    if (actions && !actions.querySelector('[data-edit-simple]')) {
      actions.insertAdjacentHTML('beforeend', '<button class="bookmark-btn" type="button" data-edit-simple title="Upravit krátký popis pod nadpisem">✏️ Popis</button>');
    }
  }

  function formatEditDate(iso) {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function openContentEditor(kind, index) {
    const topic = topicById.get(currentTopicId);
    if (!topic || $('.content-editor')) return;
    const simple = kind === 'simple';
    const target = simple ? 'field:simple' : `msg:${index}`;
    const message = simple ? null : topic.messages[index];
    const initial = simple ? topic.simple : message.content;
    const wasEdited = simple ? Boolean(topic.simpleEdited) : Boolean(message.edited);
    const anchor = simple ? $('#topicHeader > p') : $(`.content-block[data-content-index="${index}"]`, $('#articleContent'));
    if (!anchor) return;

    const editor = document.createElement('div');
    editor.className = `content-editor${simple ? ' simple' : ' content-block'}`;
    editor.innerHTML = `
      <div class="content-editor-head">
        <b>${simple ? 'Úprava krátkého popisu' : 'Úprava textu bloku'}</b>
      </div>
      <textarea class="content-editor-text" spellcheck="true" lang="cs" aria-label="Text k úpravě"></textarea>
      <div class="content-editor-preview" hidden></div>
      <p class="content-editor-error" role="alert" hidden></p>
      <div class="content-editor-actions">
        <button class="btn primary small" type="button" data-ce="save">Uložit</button>
        ${simple ? '' : '<button class="btn ghost small" type="button" data-ce="preview">Náhled</button>'}
        <button class="btn ghost small" type="button" data-ce="cancel">Zrušit</button>
        <span class="content-editor-spacer"></span>
        <button class="btn ghost small" type="button" data-ce="history">Historie</button>
        ${wasEdited ? '<button class="btn ghost small danger" type="button" data-ce="revert">Obnovit původní</button>' : ''}
      </div>
      <div class="content-editor-history" hidden></div>`;
    anchor.classList.add('editing-hidden');
    anchor.after(editor);

    const textarea = $('.content-editor-text', editor);
    const preview = $('.content-editor-preview', editor);
    const errorBox = $('.content-editor-error', editor);
    const historyBox = $('.content-editor-history', editor);
    const buttons = $$('[data-ce]', editor);
    textarea.value = initial;
    if (!simple) enhanceMarkdownEditor(editor);
    const autosize = () => {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight + 4, Math.round(window.innerHeight * 0.7))}px`;
    };
    autosize();
    textarea.focus();
    textarea.addEventListener('input', autosize);

    const setBusy = (busy) => buttons.forEach((button) => { button.disabled = busy; });
    const showError = (text) => { errorBox.textContent = text; errorBox.hidden = !text; };
    const close = () => {
      editor.remove();
      anchor.classList.remove('editing-hidden');
    };
    const refresh = () => {
      const fresh = topicById.get(currentTopicId);
      if (simple) {
        anchor.textContent = fresh.simple;
        const editBtn = $('[data-edit-simple]');
        if (editBtn) editBtn.classList.toggle('is-edited', Boolean(fresh.simpleEdited));
        return;
      }
      anchor.outerHTML = renderMessage(fresh.messages[index], fresh, index);
      decorateEditControls();
      applyHighlights(currentTopicId);
      buildToc();
      resetPageFind();
    };

    const save = async () => {
      showError('');
      const value = textarea.value.trim();
      if (!value) { showError('Text nesmí být prázdný.'); return; }
      if (value === initial.trim()) { close(); return; }
      setBusy(true);
      try {
        const result = await contentRequest('POST', { topicId: topic.id, target, value });
        setLocalContent(topic.id, target, result.reverted ? result.original : result.value, !result.reverted);
        close();
        refresh();
      } catch (error) {
        showError(error.message);
        setBusy(false);
      }
    };

    const revert = async () => {
      if (!confirm('Vrátit původní text? Tvoje úprava zůstane v historii, takže se dá později obnovit.')) return;
      showError('');
      setBusy(true);
      try {
        const result = await contentRequest('DELETE', { topicId: topic.id, target });
        setLocalContent(topic.id, target, result.original, false);
        close();
        refresh();
      } catch (error) {
        showError(error.message);
        setBusy(false);
      }
    };

    const toggleHistory = async () => {
      if (!historyBox.hidden) { historyBox.hidden = true; return; }
      historyBox.hidden = false;
      historyBox.innerHTML = skeletonHtml(2);
      try {
        const result = await contentRequest('GET', null, `/api/admin/content/history?topicId=${encodeURIComponent(topic.id)}&target=${encodeURIComponent(target)}`);
        const rows = result.entries.map((entry, i) => `
          <li>
            <div><b>${entry.action === 'revert' ? 'Návrat na původní text' : 'Uložená verze'}</b><small>${escapeHtml(formatEditDate(entry.at))}${entry.by ? ` · ${escapeHtml(entry.by)}` : ''}</small>
              ${entry.action === 'save' ? `<p>${escapeHtml(entry.value.slice(0, 140))}${entry.value.length > 140 ? '…' : ''}</p>` : ''}</div>
            ${entry.action === 'save' ? `<button class="btn ghost small" type="button" data-ce-load="h${i}">Načíst do editoru</button>` : ''}
          </li>`).join('');
        historyBox.innerHTML = `<ul>${rows}
          <li><div><b>Původní text</b><small>ze zdrojového obsahu webu</small></div><button class="btn ghost small" type="button" data-ce-load="orig">Načíst do editoru</button></li></ul>`;
        $$('[data-ce-load]', historyBox).forEach((button) => button.onclick = () => {
          const key = button.dataset.ceLoad;
          textarea.value = key === 'orig' ? result.original : result.entries[Number(key.slice(1))].value;
          textarea.richRefresh?.();
          autosize();
          textarea.focus();
        });
      } catch (error) {
        historyBox.innerHTML = `<p class="content-editor-error">${escapeHtml(error.message)}</p>`;
      }
    };

    $('[data-ce="save"]', editor).onclick = save;
    $('[data-ce="cancel"]', editor).onclick = () => {
      if (textarea.value !== initial && !confirm('Zahodit neuložené změny?')) return;
      close();
    };
    $('[data-ce="history"]', editor).onclick = toggleHistory;
    const revertBtn = $('[data-ce="revert"]', editor);
    if (revertBtn) revertBtn.onclick = revert;
    const previewBtn = $('[data-ce="preview"]', editor);
    if (previewBtn) {
      previewBtn.onclick = () => {
        preview.hidden = !preview.hidden;
        if (!preview.hidden) preview.innerHTML = markdownToHtml(textarea.value, 'preview');
        previewBtn.textContent = preview.hidden ? 'Náhled' : 'Skrýt náhled';
      };
      textarea.addEventListener('input', () => { if (!preview.hidden) preview.innerHTML = markdownToHtml(textarea.value, 'preview'); });
    }
    textarea.addEventListener('keydown', (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') { event.preventDefault(); save(); }
    });
  }

  document.addEventListener('click', (event) => {
    if (!state.isSuperAdmin) return;
    const block = event.target.closest('[data-edit-block]');
    if (block) { openContentEditor('block', Number(block.dataset.editBlock)); return; }
    if (event.target.closest('[data-edit-simple]')) openContentEditor('simple');
  });

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function bindHiddenEasterEgg() {
    const container = $('#articleContent');
    if (!container || $('#hiddenEasterEggBtn')) return;
    const wrap = document.createElement('div');
    wrap.className = 'hidden-easter-egg';
    const alreadyDone = state.timeBadges.has('benge-easter-egg');
    wrap.innerHTML = `<button type="button" id="hiddenEasterEggBtn" ${alreadyDone ? 'disabled' : ''}>${alreadyDone ? '😈 Hotovo' : 'Najebat Javierovi'}</button>`;
    container.appendChild(wrap);
    const btn = $('#hiddenEasterEggBtn');
    btn.onclick = () => {
      if (!state.timeBadges.has('benge-easter-egg')) {
        state.timeBadges.add('benge-easter-egg');
        checkAndNotifySecretBadges();
        persistUserData();
      }
      btn.textContent = '😈 Hotovo';
      btn.disabled = true;
    };
  }

  function bindArticleImages() {
    $$('.spoiler-button', $('#articleContent')).forEach((button) => button.addEventListener('click', () => {
      button.closest('.spoiler-wrap').classList.add('revealed');
    }));
    $$('[data-lightbox]', $('#articleContent')).forEach((image) => image.addEventListener('click', () => {
      if (image.closest('.spoiler-wrap') && !image.closest('.spoiler-wrap').classList.contains('revealed')) return;
      $('#lightboxImage').src = image.src;
      $('#lightboxImage').alt = image.alt;
      $('#lightboxCaption').textContent = image.alt;
      $('#imageDialog').showModal();
    }));
  }

  function buildToc() {
    const headings = $$('h2', $('#articleContent'));
    $('#topicToc').innerHTML = headings.slice(0, 18).map((heading) => `<a href="#${heading.id}" data-toc-link="${heading.id}">${escapeHtml(heading.textContent)}</a>`).join('');
    $$('[data-toc-link]').forEach((link) => link.addEventListener('click', (event) => {
      event.preventDefault();
      document.getElementById(link.dataset.tocLink)?.scrollIntoView({ behavior: 'smooth' });
    }));
    $('.toc-card').hidden = headings.length === 0;
  }

  let abbrevIndex = null;

  function buildAbbrevIndex() {
    if (abbrevIndex) return abbrevIndex;
    const map = new Map();
    const entryRe = /^## (.+)\n(?:\*\*Celý název:\*\* (.+)\n)?\*\*Jednoduše:\*\* (.+)$/gm;
    topics.forEach((topic) => {
      (topic.messages || []).forEach((message) => {
        if (message.kind !== 'abbreviations') return;
        entryRe.lastIndex = 0;
        let match;
        while ((match = entryRe.exec(message.content || ''))) {
          const abbr = match[1].trim();
          if (abbr.length >= 2 && !map.has(abbr)) map.set(abbr, { full: (match[2] || '').trim(), simple: match[3].trim() });
        }
      });
    });
    const normalizedMap = new Map();
    map.forEach((info, abbr) => {
      const words = normalize(`${info.full} ${info.simple}`).split(' ').filter((w) => w.length >= 4);
      normalizedMap.set(normalize(abbr), words);
    });
    abbrevIndex = { map, normalizedMap };
    return abbrevIndex;
  }

  function renderPager(topic) {
    const categoryTopics = topic.categoryData.topics;
    const index = categoryTopics.findIndex((item) => item.id === topic.id);
    const previous = categoryTopics[index - 1];
    const next = categoryTopics[index + 1];
    $('#topicFooter').innerHTML = `
      ${previous ? `<a class="pager" href="#topic/${previous.id}"><small>← Předchozí</small><b>${escapeHtml(previous.title)}</b></a>` : '<span></span>'}
      ${next ? `<a class="pager next" href="#topic/${next.id}"><small>Další →</small><b>${escapeHtml(next.title)}</b></a>` : ''}`;
  }

  function renderRelatedTopics(topic) {
    const section = $('#relatedTopics');
    if (topic.reference) { section.hidden = true; return; }
    const categoryTopics = topic.categoryData.topics;
    const siblings = categoryTopics.filter((item) => !item.reference && item.id !== topic.id);
    if (!siblings.length) { section.hidden = true; return; }
    const selfIndex = categoryTopics.findIndex((item) => item.id === topic.id);
    const total = categoryTopics.length;
    const ordered = [...siblings].sort((a, b) => {
      const distance = (item) => (categoryTopics.indexOf(item) - selfIndex + total) % total;
      return distance(a) - distance(b);
    });
    const picks = ordered.slice(0, 4);
    $('#relatedTopicsGrid').innerHTML = picks.map((item) => `
      <button class="related-topic-card tilt-card" data-tilt-strength="9" data-tilt-lift="10" data-tilt-scale="1.02" type="button" data-topic-id="${item.id}">
        <span class="related-topic-icon">${topicIcon(item)}</span>
        <span class="related-topic-copy"><b>${escapeHtml(item.title)}</b><span>${escapeHtml(item.simple)}</span></span>
      </button>`).join('');
    $$('[data-topic-id]', $('#relatedTopicsGrid')).forEach((button) => button.onclick = () => { location.hash = `topic/${button.dataset.topicId}`; });
    section.hidden = false;
  }

  let pageFindMatches = [];
  let pageFindCurrent = -1;

  function resetPageFind() {
    $('#pageFindInput').value = '';
    $('#pageFindNav').hidden = true;
    pageFindMatches = [];
    pageFindCurrent = -1;
  }

  function collectPageFindTextNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        let parent = node.parentElement;
        while (parent && parent !== root) {
          if (parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE') return NodeFilter.FILTER_REJECT;
          parent = parent.parentElement;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    return nodes;
  }

  function clearPageFindMarks() {
    const root = $('#articleContent');
    $$('mark.search-hit', root).forEach((mark) => {
      const parent = mark.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(mark.textContent), mark);
      parent.normalize();
    });
  }

  function runPageFind(query) {
    clearPageFindMarks();
    const nav = $('#pageFindNav');
    const countEl = $('#pageFindCount');
    const needle = query.trim();
    if (!needle) {
      nav.hidden = true;
      pageFindMatches = [];
      pageFindCurrent = -1;
      return;
    }
    const root = $('#articleContent');
    const lowerNeedle = needle.toLocaleLowerCase('cs');
    collectPageFindTextNodes(root).forEach((textNode) => {
      if (!textNode.parentNode) return;
      const text = textNode.nodeValue;
      const lowerText = text.toLocaleLowerCase('cs');
      let searchFrom = 0;
      let idx;
      let lastIndex = 0;
      let found = false;
      const frags = [];
      while ((idx = lowerText.indexOf(lowerNeedle, searchFrom)) !== -1) {
        found = true;
        if (idx > lastIndex) frags.push(document.createTextNode(text.slice(lastIndex, idx)));
        const mark = document.createElement('mark');
        mark.className = 'search-hit';
        mark.textContent = text.slice(idx, idx + needle.length);
        frags.push(mark);
        lastIndex = idx + needle.length;
        searchFrom = lastIndex;
      }
      if (!found) return;
      if (lastIndex < text.length) frags.push(document.createTextNode(text.slice(lastIndex)));
      const parent = textNode.parentNode;
      frags.forEach((frag) => parent.insertBefore(frag, textNode));
      parent.removeChild(textNode);
    });
    pageFindMatches = $$('mark.search-hit', root);
    nav.hidden = false;
    if (!pageFindMatches.length) {
      countEl.textContent = '0/0';
      pageFindCurrent = -1;
      return;
    }
    gotoPageFindMatch(0);
  }

  function gotoPageFindMatch(index) {
    if (!pageFindMatches.length) return;
    if (pageFindCurrent >= 0 && pageFindMatches[pageFindCurrent]) pageFindMatches[pageFindCurrent].classList.remove('search-hit-current');
    pageFindCurrent = (index + pageFindMatches.length) % pageFindMatches.length;
    const mark = pageFindMatches[pageFindCurrent];
    mark.classList.add('search-hit-current');
    mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('#pageFindCount').textContent = `${pageFindCurrent + 1}/${pageFindMatches.length}`;
  }

  function toggleBookmark(id, rerender = false) {
    if (state.bookmarks.has(id)) state.bookmarks.delete(id);
    else state.bookmarks.add(id);
    persistUserData();
    if (rerender) renderTopic(id);
  }

  async function loadUserData() {
    try {
      const response = await fetch('/api/userdata', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) return;
      const result = await response.json();
      state.bookmarks = new Set(result.favorites || []);
      state.notes = result.notes || {};
      state.recent = Array.isArray(result.recent) ? result.recent : [];
      state.read = new Set(result.read || []);
      state.completedScenarios = new Set(result.completedScenarios || []);
      state.timeBadges = new Set(result.timeBadges || []);
      state.dailyBonusStreak = result.dailyBonusStreak || 0;
      state.dailyBonusBestStreak = result.dailyBonusBestStreak || 0;
      state.dailyBonusCount = result.dailyBonusCount || 0;
      state.dailyBonusBestCorrectStreak = result.dailyBonusBestCorrectStreak || 0;
      state.seenSecretBadges = Array.isArray(result.seenSecretBadges) ? new Set(result.seenSecretBadges) : null;
      state.isTestChampion = Boolean(result.isTestChampion);
      renderUserPanelName();
      if (state.testLocked) return;
      renderSidebarNavigation();
      if (checkAndNotifySecretBadges()) persistUserData();
      if (location.hash === '#home' || !location.hash) renderHome();
      if (location.hash.startsWith('#topic/')) renderTopic(location.hash.slice('#topic/'.length));
      if (location.hash.startsWith('#category/')) renderCategory(location.hash.slice('#category/'.length));
      if (location.hash === '#bookmarks' || location.hash === '#notes') renderSpecial(location.hash.slice(1));
    } catch {
      // Lokální verze bez Cloudflare Workeru poznámky ani oblíbené nenačte.
    }
  }

  function trackRecent(id) {
    state.recent = [id, ...state.recent.filter((existing) => existing !== id)].slice(0, 10);
    persistUserData();
  }

  function toggleRead(id, rerender = false) {
    if (state.read.has(id)) state.read.delete(id);
    else state.read.add(id);
    checkTimeBadges();
    checkAndNotifySecretBadges();
    persistUserData();
    if (rerender) renderTopic(id);
  }

  function markScenarioCompleted(id) {
    if (state.completedScenarios.has(id)) return;
    state.completedScenarios.add(id);
    checkTimeBadges();
    checkAndNotifySecretBadges();
    persistUserData();
  }

  const TIME_BADGE_DEFS = [
    { id: 'night-owl', check: (d) => d.getHours() >= 0 && d.getHours() < 4 },
    { id: 'early-bird', check: (d) => d.getHours() >= 5 && d.getHours() < 7 },
    { id: 'halloween', check: (d) => d.getMonth() === 9 && d.getDate() === 31 },
    { id: 'christmas', check: (d) => d.getMonth() === 11 && d.getDate() >= 24 && d.getDate() <= 26 },
    { id: 'new-year', check: (d) => d.getMonth() === 0 && d.getDate() === 1 },
    { id: 'weekend', check: (d) => d.getDay() === 0 || d.getDay() === 6 },
  ];

  function checkTimeBadges() {
    const now = new Date();
    let changed = false;
    for (const def of TIME_BADGE_DEFS) {
      if (!state.timeBadges.has(def.id) && def.check(now)) {
        state.timeBadges.add(def.id);
        changed = true;
      }
    }
    return changed;
  }

  async function persistUserData() {
    try {
      const payload = {
        favorites: [...state.bookmarks],
        notes: state.notes,
        recent: state.recent,
        read: [...state.read],
        completedScenarios: [...state.completedScenarios],
        timeBadges: [...state.timeBadges],
      };
      if (state.seenSecretBadges !== null) payload.seenSecretBadges = [...state.seenSecretBadges];
      await fetch('/api/userdata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
    } catch {
      // Best effort — offline nebo lokální vývoj bez Workeru.
    }
  }

  let noteSaveTimer = null;

  function bindReadToggle(topic) {
    const button = $('#readToggleBtn');
    const applyState = () => {
      const isRead = state.read.has(topic.id);
      button.classList.toggle('read-done', isRead);
      button.textContent = isRead ? '✅ Přečteno' : '✅ Označit jako přečtené';
      $('#readSub').textContent = isRead ? 'Skvělé, tohle téma máš za sebou.' : 'Přehled si pamatuje, co sis už prošel/a.';
    };
    applyState();
    button.onclick = () => {
      toggleRead(topic.id);
      applyState();
    };
  }

  let flashcardState = null;

  async function openFlashcards(topic) {
    $('#flashcardTopicTitle').textContent = topic.title;
    $('#flashcardCount').textContent = '';
    $('#flashcardFront').textContent = 'Načítám…';
    $('#flashcardBack').textContent = '';
    $('#flashcardFlipper').classList.remove('flipped');
    $('#flashcardPrevBtn').hidden = true;
    $('#flashcardNextBtn').hidden = true;
    $('#flashcardFlipBtn').hidden = true;
    $('#flashcardDialog').showModal();
    try {
      const response = await fetch(`/api/questions?topicId=${encodeURIComponent(topic.id)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst otázky.');
      if (!result.questions.length) {
        flashcardState = null;
        $('#flashcardFront').textContent = 'Pro toto téma zatím nejsou k dispozici žádné procvičovací otázky.';
        $('#flashcardCount').textContent = '';
        return;
      }
      flashcardState = { questions: result.questions, index: 0, flipped: false };
      $('#flashcardPrevBtn').hidden = false;
      $('#flashcardNextBtn').hidden = false;
      renderFlashcard();
    } catch (error) {
      flashcardState = null;
      $('#flashcardFront').textContent = error.message || 'Nepodařilo se načíst otázky.';
    }
  }

  function renderFlashcard() {
    if (!flashcardState) return;
    const { questions, index, flipped } = flashcardState;
    const question = questions[index];
    $('#flashcardCount').textContent = `Otázka ${index + 1}/${questions.length}`;
    $('#flashcardFlipBtn').hidden = false;
    $('#flashcardFront').textContent = question.text;
    $('#flashcardBack').textContent = question.answer || 'Pro tuto otázku není uložená odpověď.';
    $('#flashcardFlipper').classList.toggle('flipped', flipped);
    $('#flashcardFlipBtn').textContent = flipped ? '↺ Zpět na otázku' : '🔄 Zobrazit odpověď';
  }

  function stepFlashcard(delta) {
    if (!flashcardState) return;
    const total = flashcardState.questions.length;
    flashcardState.index = (flashcardState.index + delta + total) % total;
    flashcardState.flipped = false;
    renderFlashcard();
  }

  function toggleFlashcardFlip() {
    if (!flashcardState) return;
    flashcardState.flipped = !flashcardState.flipped;
    renderFlashcard();
  }

  function bindNoteEditor(topic) {
    const textarea = $('#noteText');
    const status = $('#noteStatus');
    textarea.value = state.notes[topic.id] || '';
    status.textContent = '';
    textarea.oninput = () => {
      clearTimeout(noteSaveTimer);
      status.textContent = 'Píšu…';
      noteSaveTimer = setTimeout(() => saveNote(topic.id, textarea.value, status), 700);
    };
    textarea.onblur = () => {
      clearTimeout(noteSaveTimer);
      saveNote(topic.id, textarea.value, status);
    };
  }

  async function saveNote(topicId, value, status) {
    const trimmed = value.trim();
    if (trimmed) state.notes[topicId] = trimmed;
    else delete state.notes[topicId];
    await persistUserData();
    status.textContent = 'Uloženo';
    setTimeout(() => { if (status.textContent === 'Uloženo') status.textContent = ''; }, 1500);
  }

  let reportTopic = null;

  function openReportDialog(topic) {
    reportTopic = topic;
    $('#reportTopicLabel').textContent = topic.title;
    $('#reportNote').value = '';
    $('#reportStatus').textContent = '';
    $('#reportSubmit').disabled = false;
    $('#reportDialog').showModal();
  }

  async function submitReport(event) {
    event.preventDefault();
    if (!reportTopic) return;
    $('#reportSubmit').disabled = true;
    $('#reportStatus').textContent = 'Odesílám…';
    try {
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          topicId: reportTopic.id,
          topicTitle: reportTopic.title,
          note: $('#reportNote').value.trim(),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.error || 'Odeslání selhalo.');
      $('#reportStatus').textContent = 'Díky, nahlášeno správcům!';
      setTimeout(() => $('#reportDialog').close(), 1000);
    } catch (error) {
      $('#reportStatus').textContent = error.message || 'Odeslání selhalo, zkus to znovu.';
      $('#reportSubmit').disabled = false;
    }
  }

  function renderSpecial(type, arg = null) {
    const crumb = $('#specialCrumb');
    if (crumb) crumb.hidden = !MY_SUBPAGES.has(type);
    state.realm = (type === 'xabcde' || type === 'als') ? 'field' : 'all';
    localStorage.setItem('ems-realm', state.realm);
    renderSidebarNavigation();
    setView('special');
    setActiveNav('special', type);
    scrollTo({ top: 0, behavior: 'smooth' });
    closeSidebar();
    if (type === 'xabcde') renderXabcde();
    else if (type === 'als') renderAls();
    else if (type === 'badges') renderBadges();
    else if (type === 'halloffame') renderHallOfFame();
    else if (type === 'bookmarks') renderBookmarks();
    else if (type === 'notes') renderNotes();
    else if (type === 'admin') renderAdmin();
    else if (type === 'staff') renderStaffRoster();
    else if (type === 'mytests') renderMyTests();
    else if (type === 'practice') renderPracticeMenu();
    else if (type === 'myactivity') renderMyActivity();
    else if (type === 'mybonuses') renderMyBonuses();
    else if (type === 'scenarios') renderScenariosList();
    else if (type === 'board') renderDepartmentBoard();
    else if (type === 'meds') renderMedications();
    else if (type === 'promotions') renderPromotions();
    else if (type === 'changelog') renderChangelog();
    else if (type === 'rules') renderRules();
    else if (type === 'uniforms') renderUniforms();
    else if (type === 'pricing') renderPricing();
    else if (type === 'calls') renderCalls(arg);
    else if (type === 'inbox') renderInbox(arg);
    else if (type === 'msu') renderMsu();
    else if (type === 'leave') renderLeave();
    else if (type === 'vehicles') renderVehicles();
    else if (type === 'me') renderMe();
    else if (type === 'calendar') renderCalendar(arg);
    else if (type === 'help') renderHelp();
    else renderSources();
  }

  async function loadActiveTest() {
    try {
      const response = await fetch('/api/test', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (response.ok && result.ok) state.activeTest = result.test;
    } catch {
      // Best effort.
    }
  }

  let testScenarioState = {};

  function renderTestView() {
    setView('special');
    const crumb = $('#specialCrumb');
    if (crumb) crumb.hidden = true;
    setActiveNav('special', 'test');
    document.title = 'Test znalostí · EMS Internal System';
    closeSidebar();
    const test = state.activeTest;
    if (!test) {
      $('#specialView').innerHTML = `<div class="empty-card">${skeletonHtml()}</div>`;
      return;
    }
    testScenarioState = {};
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>OVĚŘENÍ ZNALOSTÍ</div><h1>Test znalostí</h1><p>Odpověz vlastními slovy na všechny otázky a dokonči případnou modelovou situaci. Dokud test neodešleš, nejde procházet materiály.</p></header>
      <form class="test-form" id="testForm">
        ${test.questions.map((item, index) => renderTestItem(item, index)).join('')}
        <button type="submit" class="btn primary">Odeslat test</button>
        <small id="testStatusMsg" role="status"></small>
      </form>`;
    test.questions.forEach((item) => {
      if (item.type === 'scenario' && item.scenario) {
        testScenarioState[item.id] = { scenario: item.scenario, nodeId: item.scenario.startNode, path: [], done: false, outcome: null };
        renderTestScenarioNode(item.id);
      }
    });
    $('#testForm').addEventListener('submit', submitTest);
  }

  function renderTestItem(item, index) {
    if (item.type === 'scenario') {
      if (!item.scenario) {
        return `<div class="test-question test-scenario-item">
          <b>${index + 1}. Modelová situace</b>
          <p class="empty-card">Tato modelová situace už není dostupná. Napiš správci.</p>
        </div>`;
      }
      return `<div class="test-question test-scenario-item">
        <b>${index + 1}. Modelová situace: ${escapeHtml(item.scenario.title)}</b>
        <p class="test-scenario-intro">${escapeHtml(item.scenario.intro || '')}</p>
        <div class="test-scenario-stage" id="testScenarioStage-${item.id}"></div>
      </div>`;
    }
    return `<div class="test-question">
      <b>${index + 1}. ${escapeHtml(item.text)}</b>
      <textarea data-question-id="${item.id}" rows="3" placeholder="Tvoje odpověď…" required></textarea>
    </div>`;
  }

  function renderTestScenarioNode(itemId) {
    const st = testScenarioState[itemId];
    const stage = $(`#testScenarioStage-${itemId}`);
    if (!st || !stage) return;
    const node = st.scenario.nodes[st.nodeId];
    if (!node) {
      stage.innerHTML = '<div class="empty-card">Tato situace má poškozená data. Nahlas to prosím správci.</div>';
      return;
    }
    if (node.terminal) {
      st.done = true;
      st.outcome = node.outcome;
      const outcome = scenarioOutcomeCopy[node.outcome] || scenarioOutcomeCopy.neutral;
      stage.innerHTML = `
        <div class="scenario-node-prompt-box terminal ${outcome.className}">
          <span class="scenario-outcome-badge ${outcome.className}">${outcome.label}</span>
          <p>${escapeHtml(node.prompt)}</p>
          <p class="scenario-debrief">${escapeHtml(node.debrief)}</p>
        </div>
        <p class="test-scenario-done">✅ Situace dokončena, pokračuj na další otázky testu.</p>`;
    } else {
      stage.innerHTML = `
        <div class="scenario-node-prompt-box"><p>${escapeHtml(node.prompt)}</p></div>
        <div class="scenario-choice-buttons">
          ${node.choices.map((choice, i) => `
            <button type="button" class="btn ghost scenario-choice-pick" data-choice-index="${i}">
              <span class="scenario-choice-letter">${CHOICE_LETTERS[i] || i + 1}</span>
              <span class="scenario-choice-text">${escapeHtml(choice.label)}</span>
            </button>`).join('')}
        </div>`;
      $$('.scenario-choice-pick', stage).forEach((button) => {
        button.onclick = () => {
          const choice = node.choices[Number(button.dataset.choiceIndex)];
          if (!choice) return;
          st.path.push(choice.label);
          st.nodeId = choice.next;
          renderTestScenarioNode(itemId);
        };
      });
    }
  }

  async function submitTest(event) {
    event.preventDefault();
    const answers = {};
    let allValid = true;
    $$('[data-question-id]', $('#testForm')).forEach((textarea) => {
      const value = textarea.value.trim();
      if (!value) allValid = false;
      answers[textarea.dataset.questionId] = value;
    });
    for (const [itemId, st] of Object.entries(testScenarioState)) {
      if (!st.done) { allValid = false; continue; }
      answers[itemId] = { outcome: st.outcome, path: st.path };
    }
    if (!allValid) {
      $('#testStatusMsg').textContent = 'Vyplň prosím všechny otázky a dokonči všechny modelové situace.';
      return;
    }
    if (!confirm('Opravdu odeslat test? Po odeslání se odpovědi už nedají změnit.')) return;
    $('#testStatusMsg').textContent = 'Odesílám…';
    try {
      const response = await fetch('/api/test/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ answers }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Odeslání selhalo.');
      location.reload();
    } catch (error) {
      $('#testStatusMsg').textContent = error.message || 'Odeslání selhalo, zkus to znovu.';
    }
  }

  // ---------- záznamy výjezdů ----------
  // Final reports saved from the XABCDE guide. Everyone can browse and search
  // them (patient, responder or both, without accents), filter by date and
  // "jen moje"; admins can delete one. A record opens at #calls/<id>.
  const callsFilter = { q: '', in: 'all', from: '', to: '', mine: false };
  let callsList = [];
  let callsNextBefore = null;
  let callsCanDelete = false;

  const callDateTime = (iso) => (iso ? new Date(iso).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

  function renderCalls(recordId) {
    if (recordId) { renderCallDetail(recordId); return; }
    document.title = 'Záznamy výjezdů · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>SLUŽBA</div><h1>Záznamy výjezdů</h1><p>Uložené závěrečné záznamy z průvodce XABCDE. Hledej podle pacienta i ošetřujícího.</p></header>
      <div class="calls-toolbar">
        <div class="calls-toolbar-main">
          <input type="search" class="admin-search" id="callsSearch" placeholder="Jméno pacienta nebo ošetřujícího, volačka…" value="${escapeHtml(callsFilter.q)}">
          <a class="btn primary small" href="#xabcde">+ Nový výjezd</a>
        </div>
        <div class="calls-filters">
        <select class="roster-filter-select" id="callsIn" aria-label="Hledat v">
          <option value="all"${callsFilter.in === 'all' ? ' selected' : ''}>Pacient i ošetřující</option>
          <option value="patient"${callsFilter.in === 'patient' ? ' selected' : ''}>Jen pacient</option>
          <option value="responder"${callsFilter.in === 'responder' ? ' selected' : ''}>Jen ošetřující</option>
        </select>
        <label class="calls-date">Od<input type="date" id="callsFrom" value="${escapeHtml(callsFilter.from)}"></label>
        <label class="calls-date">Do<input type="date" id="callsTo" value="${escapeHtml(callsFilter.to)}"></label>
        <label class="calls-mine"><input type="checkbox" id="callsMine"${callsFilter.mine ? ' checked' : ''}> Jen moje</label>
        </div>
      </div>
      <div id="callsBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    let timer = null;
    const reload = () => { clearTimeout(timer); timer = setTimeout(() => loadCalls(), 250); };
    $('#callsSearch').oninput = (event) => { callsFilter.q = event.target.value; reload(); };
    $('#callsIn').onchange = (event) => { callsFilter.in = event.target.value; loadCalls(); };
    $('#callsFrom').onchange = (event) => { callsFilter.from = event.target.value; loadCalls(); };
    $('#callsTo').onchange = (event) => { callsFilter.to = event.target.value; loadCalls(); };
    $('#callsMine').onchange = (event) => { callsFilter.mine = event.target.checked; loadCalls(); };
    loadCalls();
  }

  async function loadCalls(more = false) {
    const params = new URLSearchParams();
    if (callsFilter.q.trim()) { params.set('q', callsFilter.q.trim()); params.set('in', callsFilter.in); }
    if (callsFilter.from) params.set('from', callsFilter.from);
    if (callsFilter.to) params.set('to', callsFilter.to);
    if (callsFilter.mine) params.set('mine', '1');
    if (more && callsNextBefore) params.set('before', callsNextBefore);
    const requested = params.toString();
    try {
      const response = await fetch(`/api/call-records?${requested}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Záznamy se nepodařilo načíst.');
      callsList = more ? [...callsList, ...result.records] : result.records;
      callsNextBefore = result.nextBefore;
      callsCanDelete = result.canDelete;
      renderCallsList();
    } catch (error) {
      const body = $('#callsBody');
      if (body) body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
    }
  }

  function renderCallsList() {
    const body = $('#callsBody');
    if (!body) return;
    const filtered = callsFilter.q.trim() || callsFilter.from || callsFilter.to || callsFilter.mine;
    body.innerHTML = callsList.length ? `
      <div class="calls-list">${callsList.map((record) => `
        <a class="call-row" href="#calls/${encodeURIComponent(record.id)}">
          <span class="call-when">${escapeHtml(callDateTime(record.createdAt))}</span>
          <span class="call-patient"><b>${escapeHtml(record.patientName || 'Neznámá osoba')}</b><small>${escapeHtml([record.sex, record.location].filter(Boolean).join(' · '))}</small></span>
          <span class="call-outcome${record.deceased ? ' deceased' : ''}">${escapeHtml(record.outcome || '—')}</span>
          <span class="call-responder"><em>${escapeHtml(record.responder.callsign)}</em>${escapeHtml(record.responder.name)}</span>
        </a>`).join('')}</div>
      ${callsNextBefore ? '<button type="button" class="btn ghost calls-more" id="callsMore">Načíst starší</button>' : ''}`
      : `<div class="empty-card">${filtered ? 'Hledání nic nenašlo.' : 'Zatím tu není žádný záznam. Uloží se z průvodce XABCDE po dokončení výjezdu.'}</div>`;
    const more = $('#callsMore');
    if (more) more.onclick = () => { more.disabled = true; loadCalls(true); };
  }

  async function renderCallDetail(recordId) {
    document.title = 'Záznam výjezdu · EMS Internal System';
    $('#specialView').innerHTML = `<div id="callDetail"><div class="empty-card">${skeletonHtml()}</div></div>`;
    let result;
    try {
      const response = await fetch(`/api/call-records/detail?id=${encodeURIComponent(recordId)}`, { credentials: 'same-origin', cache: 'no-store' });
      result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Záznam se nepodařilo načíst.');
    } catch (error) {
      const box = $('#callDetail');
      if (box) box.innerHTML = `<p><a class="back-link" href="#calls">← Záznamy výjezdů</a></p><div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const box = $('#callDetail');
    if (!box) return;
    const record = result.record;
    const clock = (at) => new Date(at).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const medications = record.timeline.filter((item) => item.category === 'Lék');
    document.title = `${record.patientName || 'Neznámá osoba'} · Záznam výjezdu · EMS Internal System`;
    box.innerHTML = `
      <a class="back-link" href="#calls">← Záznamy výjezdů</a>
      <header class="special-head call-head">
        <div class="eyebrow"><span></span>ZÁZNAM VÝJEZDU · ${escapeHtml(callDateTime(record.createdAt))}</div>
        <h1>${escapeHtml(record.patientName || 'Neznámá osoba')}</h1>
        <p>${escapeHtml([record.sex, record.location].filter(Boolean).join(' · '))}${record.startedAt ? ` · výjezd zahájen ${escapeHtml(callDateTime(record.startedAt))}` : ''}</p>
      </header>
      <div class="call-meta">
        <div><span>Ošetřující</span><b><em class="callsign">${escapeHtml(record.responder.callsign)}</em> ${escapeHtml(record.responder.name)} · EMS</b></div>
        <div><span>Výsledek</span><b class="${record.deceased ? 'call-deceased' : ''}">${escapeHtml(record.outcome || '—')}</b></div>
        ${record.riskFlags.length ? `<div><span>Zvláštní okolnosti</span><b>${record.riskFlags.map((flag) => `<span class="call-flag">${escapeHtml(flag)}</span>`).join('')}</b></div>` : ''}
      </div>
      ${record.assessment.length ? `<section class="call-section"><h2>Konečný stav osoby</h2><dl class="call-assessment">${record.assessment.map((item) => `<div><dt>${escapeHtml(item.label)}</dt><dd>${escapeHtml(item.value)}</dd></div>`).join('')}</dl></section>` : ''}
      ${medications.length ? `<section class="call-section"><h2>Podané léky</h2><ul class="call-timeline">${medications.map((item) => `<li><time>${clock(item.at)}</time><span><b>${escapeHtml(item.title)}</b>${item.detail ? ` — ${escapeHtml(item.detail)}` : ''}</span></li>`).join('')}</ul></section>` : ''}
      <section class="call-section"><h2>Průběh vyšetření a ošetření</h2>
        <ul class="call-timeline">${record.timeline.map((item) => `<li class="cat-${escapeHtml(normalize(item.category))}"><time>${clock(item.at)}</time><span>${item.phase ? `<em class="call-phase">${escapeHtml(item.phase)}</em>` : ''}<b>${escapeHtml(item.title)}</b>${item.detail ? ` — ${escapeHtml(item.detail)}` : ''}</span><small>${escapeHtml(item.category)}</small></li>`).join('')}</ul>
      </section>
      <details class="call-section call-report"><summary>Úplný textový záznam</summary><pre>${escapeHtml(record.report)}</pre></details>
      <div class="call-actions">
        <button type="button" class="btn primary" id="callCopy">Zkopírovat záznam</button>
        ${result.canDelete ? '<button type="button" class="btn ghost danger" id="callDelete">Smazat záznam</button>' : ''}
      </div>`;
    $('#callCopy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(record.report);
        showToast('Záznam zkopírován.');
      } catch {
        prompt('Zkopíruj záznam (Ctrl+C):', record.report);
      }
    };
    const remove = $('#callDelete');
    if (remove) remove.onclick = async () => {
      if (!confirm(`Smazat záznam výjezdu „${record.patientName || 'Neznámá osoba'}“ (${callDateTime(record.createdAt)})? Nejde to vzít zpátky.`)) return;
      try {
        await postJson('/api/call-records', { id: record.id }, 'DELETE');
        showToast('Záznam smazán.');
        location.hash = 'calls';
      } catch (error) {
        alert(error.message);
      }
    };
  }

  // XABCDE: the interactive field guide (field-guide.js + field-guide-data.js,
  // loaded only when this page opens).
  let fieldGuideLoading = null;
  const XABCDE_CHAPTERS = {
    X: 'procedures/x-masivni-krvaceni',
    A: 'procedures/a-dychaci-cesty',
    B: 'procedures/b-dychani',
    C: 'procedures/c-krevni-obeh',
    D: 'procedures/d-neurologicky-stav',
    E: 'procedures/e-celkove-vysetreni',
  };
  function loadFieldGuide() {
    if (window.FieldGuide && window.FIELD_GUIDE_DATA) return Promise.resolve();
    fieldGuideLoading = fieldGuideLoading || Promise.all(['/field-guide-data.js', '/field-guide.js'].map((src) => new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Průvodce XABCDE se nepodařilo načíst. Zkus stránku obnovit.'));
      document.head.appendChild(script);
    }))).catch((error) => { fieldGuideLoading = null; throw error; });
    return fieldGuideLoading;
  }

  async function renderXabcde() {
    document.title = 'XABCDE · EMS Internal System';
    $('#specialView').innerHTML = `<div id="fieldGuideHost"><div class="empty-card">${skeletonHtml()}</div></div>`;
    let me = null;
    try {
      [me] = await Promise.all([
        fetch('/api/me', { credentials: 'same-origin', cache: 'no-store' }).then((response) => response.json()).catch(() => null),
        loadFieldGuide(),
      ]);
    } catch (error) {
      const host = $('#fieldGuideHost');
      if (host) host.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const host = $('#fieldGuideHost');
    if (!host) return; // someone navigated away meanwhile
    window.FieldGuide.mount(host, {
      user: { id: state.userId, callsign: me?.profile?.callsign || '', name: me?.profile?.fullName || state.displayName || '' },
      save: (record) => postJson('/api/call-records', record),
      recordsHref: '#calls',
      // the chapter behind each letter, opened in a new tab so the call stays put
      chapterLinks: Object.fromEntries(Object.entries(XABCDE_CHAPTERS).filter(([, id]) => topicById.has(id)).map(([phase, id]) => [phase, `${location.pathname}#topic/${id}`])),
    });
  }

  function renderAls() {
    document.title = 'ALS tahák · EMS Internal System';
    const steps = [
      ['🌬️', 'Pokročilé zajištění cest', 'Když základní opatření nestačí — zvaž pokročilé zajištění dýchacích cest v rozsahu kompetencí.', 'procedures/a-dychaci-cesty'],
      ['💉', 'Žilní / kostní vstup', 'Zajisti vstup pro tekutiny a léky — periferní žíla jako první volba, intraoseální jako záloha.', 'medicbag/kapsa-c-obeh-a-zilni-vstup'],
      ['📈', 'Monitorace a defibrilace', 'Napoj monitor, sleduj rytmus a buď připraven/a k časné defibrilaci u šokovatelných rytmů.', 'acute/resuscitace'],
      ['💊', 'Léky — dávky', 'Rychlá dávkovací karta nejpoužívanějších léků při resuscitaci a akutních stavech.', 'acute/leky-rychla-reference'],
      ['🫁', 'ETCO2 a kvalita KPR', 'Kapnografie potvrzuje polohu pomůcky a ukazuje kvalitu komprese i případný ROSC.', 'acute/resuscitace'],
    ];
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>POMŮCKY V TERÉNU</div><h1>ALS tahák</h1><p>Rychlá připomínka pokročilých zákroků — používej vedle XABCDE, ne místo něj. XABCDE zůstává hlavním postupem prvotního vyšetření.</p></header>
      <div class="xabcde-grid">${steps.map(([icon, title, text, id]) => `
        <a class="xabcde-step" href="#topic/${id}"><strong>${icon}</strong><div><h2>${title}</h2><p>${text}</p></div></a>
      `).join('')}</div>`;
  }

  // Reuses the dosing figures already published in the "acute/leky-rychla-reference"
  // topic, just reorganized by clinical indication instead of one flat table, and
  // with per-kg entries computed live against an entered patient weight and capped
  // at the per-dose maximum common in US EMS protocols (`cap`). Hypotension/
  // hypertension deliberately have no drug where the site's own content doesn't
  // document a field-scope one — a guidance note instead of inventing a dose.
  const MEDICATION_CATEGORIES = [
    {
      key: 'arrest', icon: '💔', title: 'Zástava srdce',
      drugs: [
        { name: 'Adrenalin (ředěný 1:10 000)', dose: '1 mg IV/IO každé 3–5 min', indication: 'Zástava srdce (všechny rytmy)' },
        { name: 'Amiodaron', dose: '300 mg IV bolus (+ záloha 150 mg)', indication: 'Fibrilace komor / bezpulzová KT po 3. výboji', caution: 'Prodloužené QT, bradykardie' },
      ],
    },
    {
      key: 'bradycardia', icon: '🐢', title: 'Pomalý tep (bradykardie)',
      drugs: [
        { name: 'Atropin', dose: '0,5 mg IV; maximum 3 mg', indication: 'Symptomatická bradykardie' },
      ],
    },
    {
      key: 'hypotension', icon: '📉', title: 'Nízký tlak / šok',
      drugs: [
        { name: 'Tekutinový bolus (krystaloidy)', dose: '250–500 ml IV, dle odpovědi', indication: 'Hypotenze, hypovolemický šok', caution: 'Opatrně u srdečního selhání a plicního edému' },
      ],
      note: 'Vazopresory (např. noradrenalin) patří do kompetencí ALS/nemocnice, ne do běžné terénní výbavy.',
    },
    {
      key: 'hypertension', icon: '📈', title: 'Vysoký tlak',
      drugs: [],
      note: 'V terénu se hypertenze obvykle farmakologicky neřeší — sleduj, zajisti klid a transportuj. Léčba patří na urgentní příjem.',
    },
    {
      key: 'anaphylaxis', icon: '🤧', title: 'Těžká alergická reakce',
      drugs: [
        { name: 'Adrenalin (silný 1:1 000)', dose: '0,3–0,5 mg IM na stehno', indication: 'Anafylaxe' },
      ],
    },
    {
      key: 'pain', icon: '🩹', title: 'Tlumení bolesti',
      drugs: [
        { name: 'Morfin', dose: '2–5 mg IV titrací', indication: 'Silná bolest', caution: 'TK pod 90; útlum dýchání' },
        { name: 'Fentanyl (IV)', dose: '25–100 mcg IV', indication: 'Silná bolest; příprava před intubací', caution: 'Útlum dýchání — mít BVM připravený' },
        { name: 'Fentanyl (nosem)', dose: '2 mcg/kg IN; max 100 mcg na dávku', weightBased: { min: 2, max: 2, unit: 'mcg', cap: 100 }, indication: 'Silná bolest bez žilního vstupu', caution: 'Útlum dýchání — mít BVM připravený' },
        { name: 'Ketamin (analgetická dávka)', dose: '0,1–0,3 mg/kg IV; max 30 mg na dávku', weightBased: { min: 0.1, max: 0.3, unit: 'mg', cap: 30 }, indication: 'Analgezie', caution: 'Výrazná hypertenze' },
      ],
    },
    {
      key: 'sedation', icon: '😴', title: 'Sedace / uspání',
      drugs: [
        { name: 'Midazolam (Versed)', dose: '2–10 mg IV/IM; 10 mg nosem', indication: 'Sedace; záchvaty', caution: 'Těžká porucha dýchání' },
        { name: 'Ketamin (sedační / intubační dávka)', dose: '1–2 mg/kg IV; max 200 mg', weightBased: { min: 1, max: 2, unit: 'mg', cap: 200 }, indication: 'Sedace, intubace', caution: 'Výrazná hypertenze' },
      ],
    },
    {
      key: 'seizure', icon: '⚡', title: 'Křeče',
      drugs: [
        { name: 'Midazolam (Versed)', dose: '2–10 mg IV/IM; 10 mg nosem', indication: 'Aktivní záchvat', caution: 'Těžká porucha dýchání' },
      ],
    },
    {
      key: 'opioid', icon: '🚫', title: 'Opioidní předávkování',
      drugs: [
        { name: 'Naloxon (Narcan)', dose: '0,4–2 mg IV/IM/IN; opakovat dle odpovědi', indication: 'Opioidní předávkování', caution: 'Opatrně u závislých — může vyvolat abstinenční syndrom' },
      ],
    },
    {
      key: 'hypoglycemia', icon: '🍬', title: 'Hypoglykémie',
      drugs: [
        { name: 'Dextróza 50 %', dose: '25 g IV (50 ml 50% roztoku)', indication: 'Glykémie pod 60 mg/dL, porucha vědomí', caution: 'Ověř funkční žilní vstup — mimo žílu poškozuje tkáň' },
      ],
    },
    {
      key: 'fever', icon: '🌡️', title: 'Horečka',
      drugs: [
        { name: 'Paracetamol', dose: '1 g IV nebo PO', indication: 'Horečka nad 38,5 °C', caution: 'Jaterní poškození' },
      ],
    },
  ];

  function renderMedications() {
    document.title = 'Dávkování léků · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>ZNALOSTI A VÝCVIK</div><h1>Dávkování léků</h1><p>Základní dávkovací karty podle indikace. Zadej váhu pacienta a dávky počítané na kilogram se dopočítají samy.</p></header>
      <div class="med-weight-card">
        <label for="medWeightInput">Váha pacienta (kg)</label>
        <input type="number" id="medWeightInput" min="1" max="300" inputmode="numeric" placeholder="např. 80" value="${state.medWeight || ''}">
        <p class="med-weight-error" id="medWeightError" hidden>Zadej váhu mezi 1 a 300 kg.</p>
      </div>
      <div id="medCategories">${MEDICATION_CATEGORIES.map(medCategoryHtml).join('')}</div>
      <p class="disclaimer-note"><span aria-hidden="true">🎭</span> <b>Materiál pro roleplay</b> — ${escapeHtml(data.disclaimer)}</p>`;
    $('#medWeightInput').oninput = (event) => {
      const raw = event.target.value;
      const value = Number(raw);
      const valid = value >= 1 && value <= 300;
      state.medWeight = valid ? value : null;
      $('#medWeightError').hidden = raw === '' || valid;
      $('#medCategories').innerHTML = MEDICATION_CATEGORIES.map(medCategoryHtml).join('');
    };
  }

  function medCategoryHtml(category) {
    return `<section class="med-category">
      <h2>${category.icon} ${escapeHtml(category.title)}</h2>
      ${category.note ? `<p class="med-category-note">${escapeHtml(category.note)}</p>` : ''}
      ${category.drugs.length ? `<div class="med-card-grid">${category.drugs.map(medCardHtml).join('')}</div>` : ''}
    </section>`;
  }

  function medCardHtml(drug) {
    let computed = '';
    if (drug.weightBased && state.medWeight) {
      const { min, max, unit, cap } = drug.weightBased;
      const limit = (dose) => (cap ? Math.min(dose, cap) : dose);
      const lo = Math.round(limit(min * state.medWeight) * 10) / 10;
      const hi = Math.round(limit(max * state.medWeight) * 10) / 10;
      const capped = cap && max * state.medWeight > cap;
      computed = `<span class="med-computed">pro ${state.medWeight} kg → <b>${lo === hi ? lo : `${lo}–${hi}`} ${unit}</b>${capped ? ` <span class="med-cap">(omezeno na max. ${cap} ${unit})</span>` : ''}</span>`;
    }
    return `<article class="med-card">
      <b class="med-name">${escapeHtml(drug.name)}</b>
      <p class="med-dose">${escapeHtml(drug.dose)}${computed}</p>
      <p class="med-indication"><b>Indikace:</b> ${escapeHtml(drug.indication)}</p>
      ${drug.caution ? `<p class="med-caution">⚠️ ${escapeHtml(drug.caution)}</p>` : ''}
    </article>`;
  }

  // ---------- promotion requests (hospital-wide) ----------
  let promotionsCache = null;

  function formatTenure(iso) {
    if (!iso) return null;
    const start = new Date(iso);
    if (Number.isNaN(start.getTime())) return null;
    const now = new Date();
    let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    if (now.getDate() < start.getDate()) months -= 1;
    months = Math.max(0, months);
    const years = Math.floor(months / 12);
    const remMonths = months % 12;
    const yearWord = years === 1 ? 'rok' : (years >= 2 && years <= 4 ? 'roky' : 'let');
    const monthWord = remMonths === 1 ? 'měsíc' : (remMonths >= 2 && remMonths <= 4 ? 'měsíce' : 'měsíců');
    const parts = [];
    if (years > 0) parts.push(`${years} ${yearWord}`);
    if (remMonths > 0 || parts.length === 0) parts.push(`${remMonths} ${monthWord}`);
    return parts.join(' a ');
  }

  async function renderPromotions() {
    document.title = 'Povýšení · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>TÝM</div><h1>Povýšení</h1><p>Formální žádost o povýšení v rámci celé nemocnice. O každé žádosti hlasují všichni správci a rozhodne většina.</p></header>
      <div id="promotionsBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const response = await fetch('/api/promotions', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst žádosti o povýšení.');
      promotionsCache = result;
      renderPromotionsBody();
    } catch (error) {
      $('#promotionsBody').innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst žádosti o povýšení.')}</div>`;
    }
  }

  function promotionStatusLabel(status, executedAt) {
    if (status === 'approved' && executedAt) return { text: 'Provedeno', cls: 'approved' };
    if (status === 'approved') return { text: 'Schváleno — čeká na provedení', cls: 'approved' };
    if (status === 'rejected') return { text: 'Zamítnuto', cls: 'rejected' };
    return { text: 'Probíhá hlasování', cls: 'pending' };
  }

  function promotionVoteBarHtml({ total, voted, for: forVotes, against }, showSplit) {
    if (!total) return '';
    const pct = (n) => `${Math.round((n / total) * 100)}%`;
    return `<div class="promo-vote-bar" aria-hidden="true">${showSplit
      ? `<span class="for" style="width:${pct(forVotes)}"></span><span class="against" style="width:${pct(against)}"></span>`
      : `<span class="progress" style="width:${pct(voted)}"></span>`}</div>`;
  }

  // The applicant sees only how many admins have voted; the for/against split
  // appears once the vote has closed — never who voted how.
  function promotionMyRequestHtml(request) {
    const status = promotionStatusLabel(request.status, request.executedAt);
    const voting = request.voting || { total: 0, voted: 0 };
    const closed = request.status !== 'pending';
    return `<div class="promo-my-request">
      <div class="promo-my-request-head"><span class="promo-status ${status.cls}">${status.text}</span></div>
      <p>${escapeHtml(request.currentPosition)} → <b>${escapeHtml(request.desiredPosition)}</b></p>
      ${request.message ? `<p class="promo-message">${escapeHtml(request.message)}</p>` : ''}
      ${voting.total ? `${promotionVoteBarHtml(voting, closed)}
        <p class="promo-vote-summary">${closed
          ? `Výsledek hlasování: <b>${voting.for} pro</b> · <b>${voting.against} proti</b>`
          : `Hlasovali ${voting.voted} z ${voting.total} správců`}</p>` : ''}
      ${!closed && request.deadlineAt ? `<p class="promo-deadline">${icon('clock')}Hlasování skončí nejpozději ${escapeHtml(timeLeftText(request.deadlineAt))}</p>` : ''}
      ${request.executedCallsign ? `<p class="promo-vote-summary">Nová volačka: <b>${escapeHtml(request.executedCallsign)}</b></p>` : ''}
      <small>Odesláno ${escapeHtml(formatEditDate(request.createdAt))}${request.decidedAt ? ` · Vyřízeno ${escapeHtml(formatEditDate(request.decidedAt))}` : ''}${request.executedAt ? ` · Provedeno ${escapeHtml(formatEditDate(request.executedAt))}` : ''}</small>
    </div>`;
  }

  function promotionExecuteRowHtml(request) {
    return `<article class="promo-vote-card promo-execute-card" data-request-id="${escapeHtml(request.id)}">
      <div class="promo-vote-head">
        <div><b>${escapeHtml(request.applicantName)}</b><small>schváleno ${request.voting.for} : ${request.voting.against}</small></div>
        <small>${escapeHtml(formatEditDate(request.decidedAt))}</small>
      </div>
      <p class="promo-vote-change">${escapeHtml(request.currentPosition)} → <b>${escapeHtml(request.desiredPosition)}</b></p>
      ${request.isOwn
        ? '<p class="edit-note promo-vote-note">Tohle je tvoje povýšení — potvrdit ho musí jiný správce.</p>'
        : `<div class="promo-vote-actions">
            <button type="button" class="btn primary small" data-promo-execute="${escapeHtml(request.id)}">Potvrdit provedení</button>
            <small>Změní hodnost a volačku v tabulce a prefix přezdívky na Discordu.</small>
          </div>`}
      ${state.isSuperAdmin ? `<div class="promo-admin-row"><button type="button" class="btn ghost small danger" data-promo-delete="${escapeHtml(request.id)}">Zrušit a smazat</button></div>` : ''}
    </article>`;
  }

  function promotionVoterHtml(voter, isMe) {
    const state = voter.vote === 'for' ? { cls: 'for', label: 'pro' } : voter.vote === 'against' ? { cls: 'against', label: 'proti' } : { cls: 'waiting', label: 'čeká' };
    return `<li class="promo-voter ${state.cls}"><span class="promo-voter-dot" aria-hidden="true"></span>${escapeHtml(voter.name)}${isMe ? ' <small>(ty)</small>' : ''}<span class="sr-only"> — ${state.label}</span></li>`;
  }

  function promotionRequestRowHtml(request) {
    const tenure = formatTenure(request.tenureSince);
    const voting = request.voting;
    const me = state.userId;
    return `<article class="promo-vote-card${request.canVote && !request.myVote ? ' awaiting' : ''}" data-request-id="${escapeHtml(request.id)}">
      <div class="promo-vote-head">
        <div><b>${escapeHtml(request.applicantName || request.discordId)}</b>${tenure ? `<small>u EMS ${escapeHtml(tenure)}</small>` : ''}</div>
        <small>podáno ${escapeHtml(formatEditDate(request.createdAt))}</small>
      </div>
      <p class="promo-vote-change">${escapeHtml(request.currentPosition)} → <b>${escapeHtml(request.desiredPosition)}</b></p>
      ${request.message ? `<p class="promo-message">„${escapeHtml(request.message)}“</p>` : ''}
      ${request.discipline && (disciplineSummary(request.discipline) || commendationSummary(request.discipline)) ? `<div class="promo-records">
        ${commendationSummary(request.discipline) ? `<p class="promo-record good">${icon('star')}${escapeHtml(commendationSummary(request.discipline))}</p>` : ''}
        ${disciplineSummary(request.discipline) ? `<p class="promo-record bad">${icon('shield')}${escapeHtml(disciplineSummary(request.discipline))}</p>` : ''}
      </div>` : ''}
      ${promotionVoteBarHtml(voting, true)}
      <p class="promo-vote-summary">Hlasovali ${voting.voted} z ${voting.total} · ${voting.for} pro · ${voting.against} proti</p>
      ${request.deadlineAt ? `<p class="promo-deadline">${icon('clock')}Končí ${escapeHtml(timeLeftText(request.deadlineAt))} <small>(${escapeHtml(eventWhen(request.deadlineAt, false))})</small></p>` : ''}
      <ul class="promo-voters">${voting.voters.map((voter) => promotionVoterHtml(voter, voter.id === me)).join('')}</ul>
      ${request.canVote ? `<div class="promo-vote-actions">
        <button type="button" class="btn small promo-vote-btn for${request.myVote === 'for' ? ' chosen' : ''}" data-promo-vote="${escapeHtml(request.id)}" data-vote="for" aria-pressed="${request.myVote === 'for'}">Pro</button>
        <button type="button" class="btn small promo-vote-btn against${request.myVote === 'against' ? ' chosen' : ''}" data-promo-vote="${escapeHtml(request.id)}" data-vote="against" aria-pressed="${request.myVote === 'against'}">Proti</button>
        ${request.myVote ? '<small>Hlas můžeš změnit, dokud hlasování běží.</small>' : ''}
      </div>` : `<p class="edit-note promo-vote-note">${request.isOwn ? 'Tohle je tvoje žádost — o ní nehlasuješ.' : 'Nejsi mezi hlasujícími — seznam se určil při podání žádosti.'}</p>`}
      ${state.isSuperAdmin ? `<div class="promo-admin-row"><button type="button" class="btn ghost small danger" data-promo-delete="${escapeHtml(request.id)}">Zrušit a smazat</button></div>` : ''}
    </article>`;
  }

  function renderPromotionsBody() {
    const container = $('#promotionsBody');
    if (!container || !promotionsCache) return;
    const { positions, currentCallsign, currentPositionName, joinedAt, myRequests, hasPendingRequest, pendingRequests, awaitingMyVote, awaitingExecution = [] } = promotionsCache;
    const tenureText = formatTenure(joinedAt);
    const positionOptionsHtml = `<option value="">— vyber —</option>${positions.map((p) => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`).join('')}`;
    const canSubmit = currentCallsign && !hasPendingRequest;

    container.innerHTML = `
      ${pendingRequests.length ? `<section class="promo-votes">
        <div class="promo-votes-head">
          <b>Probíhající hlasování</b>
          ${awaitingMyVote ? `<span class="promo-status pending">Čeká na tvůj hlas: ${awaitingMyVote}</span>` : ''}
        </div>
        <ul class="edit-note-list">
          <li><b>Rozhoduje většina</b>, jakmile hlasují všichni správci ze seznamu — nejpozději po 4 dnech, pak rozhodnou odevzdané hlasy.</li>
          <li><b>Remíza</b> znamená zamítnutí.</li>
          <li><b>Připomínka</b> přijde tomu, kdo nehlasoval, po 2 dnech a 12 hodin před koncem.</li>
        </ul>
        ${pendingRequests.map(promotionRequestRowHtml).join('')}
      </section>` : ''}
      ${awaitingExecution.length ? `<section class="promo-votes">
        <div class="promo-votes-head"><b>Čeká na provedení</b><span class="promo-status approved">${awaitingExecution.length}</span></div>
        <p class="edit-note">Hlasování tyhle žádosti schválilo. Povýšení se projeví až po potvrzení správcem.</p>
        ${awaitingExecution.map(promotionExecuteRowHtml).join('')}
      </section>` : ''}
      ${canSubmit ? `
        <div class="promo-form-card">
          <h2>Nová žádost</h2>
          <div class="promo-field"><label>Aktuální pozice</label><input type="text" value="${escapeHtml(currentPositionName || currentCallsign)}" disabled></div>
          <div class="promo-field"><label for="promoDesiredPosition">Požadovaná pozice</label><select id="promoDesiredPosition">${positionOptionsHtml}</select></div>
          <div class="promo-field"><label>Doba u EMS</label><input type="text" value="${tenureText ? `${tenureText} (volačka ${escapeHtml(currentCallsign)})` : 'Neznámá'}" disabled></div>
          <div class="promo-field"><label for="promoMessage">Zdůvodnění</label><textarea id="promoMessage" maxlength="1500" placeholder="Proč by sis povýšení zasloužil/a?"></textarea></div>
          <p class="promo-error" id="promoError" hidden></p>
          <button type="button" class="btn primary" id="promoSubmitBtn">Odeslat žádost</button>
        </div>` : ''}
      ${!currentCallsign ? '<div class="empty-card">Nejdřív potřebuješ mít v systému volačku.</div>' : ''}
      ${hasPendingRequest ? `<p class="edit-note">${myRequests.some((r) => r.status === 'approved' && !r.executedAt)
        ? 'Tvoje povýšení bylo schváleno a čeká, až ho správce provede — novou žádost pošleš potom.'
        : 'Čekáš na vyřízení předchozí žádosti — novou budeš moct poslat, jakmile se tahle vyřídí.'}</p>` : ''}
      ${myRequests.length ? `<div class="promo-history">
        <b>Tvoje žádosti</b>
        ${myRequests.map(promotionMyRequestHtml).join('')}
      </div>` : ''}`;

    $$('[data-promo-vote]', container).forEach((button) => button.onclick = () => votePromotion(button));
    $$('[data-promo-execute]', container).forEach((button) => button.onclick = () => executePromotion(button));
    $$('[data-promo-delete]', container).forEach((button) => button.onclick = () => deletePromotion(button));
    if (canSubmit) $('#promoSubmitBtn').onclick = submitPromotionRequest;
    attachTextCheck($('#promoMessage'));
  }

  async function submitPromotionRequest() {
    const errorBox = $('#promoError');
    errorBox.hidden = true;
    const desiredPosition = $('#promoDesiredPosition').value;
    const message = $('#promoMessage').value.trim();
    if (!desiredPosition) {
      errorBox.textContent = 'Vyber požadovanou pozici.';
      errorBox.hidden = false;
      return;
    }
    const btn = $('#promoSubmitBtn');
    btn.disabled = true;
    try {
      const response = await fetch('/api/promotions', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ desiredPosition, message }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Odeslání se nepovedlo.');
      await renderPromotions();
    } catch (error) {
      errorBox.textContent = error.message || 'Odeslání se nepovedlo.';
      errorBox.hidden = false;
      btn.disabled = false;
    }
  }

  async function executePromotion(button) {
    const request = promotionsCache.awaitingExecution.find((item) => item.id === button.dataset.promoExecute);
    if (!request || !confirm(`Provést povýšení: ${request.applicantName} → ${request.desiredPosition}?\n\nZmění se hodnost a volačka v tabulce zaměstnanců a bot přepíše prefix přezdívky na Discordu.`)) return;
    const send = async (skipDiscord) => {
      const response = await fetch('/api/promotions/execute', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: request.id, skipDiscord }),
      });
      return { response, result: await response.json() };
    };
    button.disabled = true;
    try {
      let { response, result } = await send(false);
      if (!response.ok && result.discordFailed) {
        const proceed = confirm(`Přezdívku na Discordu se nepodařilo změnit:\n${result.error}\n\nProvést povýšení i tak? Přezdívku pak musíš přepsat ručně, jinak ji noční synchronizace vrátí na původní hodnost.`);
        if (!proceed) { button.disabled = false; return; }
        ({ response, result } = await send(true));
      }
      if (!response.ok || !result.ok) throw new Error(result.error || 'Povýšení se nepodařilo provést.');
      alert(result.discordUpdated
        ? `Hotovo. Nová volačka: ${result.callsign}, přezdívka na Discordu: ${result.nick}`
        : `Hotovo. Nová volačka: ${result.callsign}. Nezapomeň přepsat přezdívku na Discordu.`);
      await renderPromotions();
    } catch (error) {
      alert(error.message || 'Povýšení se nepodařilo provést.');
      button.disabled = false;
    }
  }

  async function deletePromotion(button) {
    const id = button.dataset.promoDelete;
    const request = [...promotionsCache.pendingRequests, ...(promotionsCache.awaitingExecution || [])].find((item) => item.id === id);
    if (!request) return;
    const what = promotionsCache.pendingRequests.some((item) => item.id === id) ? 'Zrušit hlasování a smazat žádost' : 'Smazat schválenou, ale neprovedenou žádost';
    if (!confirm(`${what}: ${request.applicantName || request.discordId} → ${request.desiredPosition}?\n\nSmažou se i všechny hlasy a nejde to vrátit. Žadatel dostane upozornění a může poslat novou žádost.`)) return;
    button.disabled = true;
    try {
      const response = await fetch('/api/promotions/delete', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Žádost se nepodařilo smazat.');
      await renderPromotions();
    } catch (error) {
      alert(error.message || 'Žádost se nepodařilo smazat.');
      button.disabled = false;
    }
  }

  async function votePromotion(button) {
    const id = button.dataset.promoVote;
    const vote = button.dataset.vote;
    const card = button.closest('.promo-vote-card');
    const buttons = $$('[data-promo-vote]', card);
    buttons.forEach((b) => { b.disabled = true; });
    try {
      const response = await fetch('/api/promotions/vote', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, vote }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Hlas se nepodařilo uložit.');
      await renderPromotions();
    } catch (error) {
      alert(error.message || 'Hlas se nepodařilo uložit.');
      buttons.forEach((b) => { b.disabled = false; });
    }
  }

  function showToast(message) {
    const stack = $('#badgeToastStack');
    if (!stack) return;
    const toast = document.createElement('div');
    toast.className = 'badge-toast info-toast';
    toast.innerHTML = `<span class="badge-toast-copy"><span class="badge-toast-title">${escapeHtml(message)}</span></span>`;
    stack.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  // ---------- shared date helpers (omluvenky + kalendář) ----------
  function localYmd(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function shiftYmd(ymd, days) {
    const date = new Date(`${ymd}T12:00:00`);
    date.setDate(date.getDate() + days);
    return localYmd(date);
  }

  function czDay(ymd) {
    const [, month, day] = String(ymd).split('-').map(Number);
    return `${day}. ${month}.`;
  }

  function leaveRangeText(leave) {
    return leave.startsOn === leave.endsOn ? czDay(leave.startsOn) : `${czDay(leave.startsOn)} – ${czDay(leave.endsOn)}`;
  }

  function leaveDays(leave) {
    const days = Math.round((new Date(`${leave.endsOn}T12:00:00`) - new Date(`${leave.startsOn}T12:00:00`)) / 86400000) + 1;
    return czechCount(days, 'den', 'dny', 'dní');
  }

  function eventWhen(iso, withWeekday = true) {
    return new Date(iso).toLocaleString('cs-CZ', { ...(withWeekday ? { weekday: 'short' } : {}), day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function eventClock(iso) {
    return new Date(iso).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
  }

  function timeLeftText(iso) {
    const ms = new Date(iso) - Date.now();
    if (ms <= 0) return 'čas vypršel';
    const minutes = Math.floor(ms / 60000);
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    if (days) return `za ${days} d ${hours} h`;
    if (hours) return `za ${hours} h ${minutes % 60} min`;
    return `za ${Math.max(1, minutes)} min`;
  }

  async function postJson(path, payload, method = 'POST') {
    const response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'Něco se nepovedlo.');
    return result;
  }

  // ---------- zpráva vedení ----------
  // A member writes to leadership, admins answer. Nobody else ever sees the
  // conversation; the server enforces it, this page just shows what it gets.
  let inboxFilter = 'waiting';

  const inboxStatus = (status) => ({ open: ['Čeká na vedení', 'waiting'], answered: ['Odpovězeno', 'answered'], closed: ['Uzavřeno', 'closed'] }[status] || ['', '']);
  const inboxWhen = (iso) => new Date(iso).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

  async function renderInbox(threadId) {
    if (threadId) { renderInboxThread(threadId); return; }
    document.title = 'Zpráva vedení · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>TÝM</div><h1>Zpráva vedení</h1><p>Napiš vedení soukromou zprávu — dotaz, problém nebo návrh. Uvidíš ji jen ty a vedení, odpověď ti přijde do zvonečku i na Discord.</p><p class="special-note">Stížnost nebo citlivou věc můžeš poslat i anonymně — vedení pak neuvidí, kdo ji psal.</p></header>
      <div id="inboxBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    let data;
    try {
      const response = await fetch('/api/leadership', { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Zprávy se nepodařilo načíst.');
    } catch (error) {
      const body = $('#inboxBody');
      if (body) body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const body = $('#inboxBody');
    if (!body) return;
    const row = (thread, showAuthor) => {
      const [label, cls] = inboxStatus(thread.status);
      const fresh = showAuthor ? thread.status === 'open' : thread.authorUnread;
      return `<a class="inbox-row${fresh ? ' fresh' : ''}" href="#inbox/${encodeURIComponent(thread.id)}">
        <span class="inbox-row-main"><b>${thread.anonymous ? '<span class="inbox-anon-tag" title="Anonymní zpráva">🕶</span> ' : ''}${escapeHtml(thread.subject)}</b><small>${showAuthor ? `${escapeHtml(thread.author.name)} · ` : ''}${thread.lastMessage ? `${thread.lastMessage.fromLeadership ? 'Vedení: ' : ''}${escapeHtml(thread.lastMessage.body)}` : ''}</small></span>
        <span class="inbox-chip ${cls}">${!showAuthor && thread.authorUnread ? 'Nová odpověď' : label}</span>
        <time>${escapeHtml(inboxWhen(thread.updatedAt))}</time>
      </a>`;
    };
    const leadershipList = () => {
      const list = (data.all || []).filter((thread) => inboxFilter === 'all' || (inboxFilter === 'waiting' ? thread.status === 'open' : thread.status !== 'closed'));
      return `<section class="inbox-section">
        <div class="inbox-section-head"><h2>Zprávy od členů</h2>
          <div class="inbox-filter" role="tablist">${[['waiting', `Čeká na odpověď${data.waiting ? ` (${data.waiting})` : ''}`], ['active', 'Otevřené'], ['all', 'Vše']].map(([key, label]) => `<button type="button" role="tab" aria-selected="${inboxFilter === key}" class="${inboxFilter === key ? 'active' : ''}" data-inbox-filter="${key}">${label}</button>`).join('')}</div>
        </div>
        ${list.length ? `<div class="inbox-list">${list.map((thread) => row(thread, true)).join('')}</div>` : `<div class="empty-card">${inboxFilter === 'waiting' ? 'Nic nečeká na odpověď.' : 'Žádné zprávy.'}</div>`}
      </section>`;
    };
    const draw = () => {
      body.innerHTML = `
        ${data.isLeadership ? leadershipList() : ''}
        <section class="inbox-section">
          <div class="inbox-section-head"><h2>${data.isLeadership ? 'Moje zprávy vedení' : 'Moje zprávy'}</h2><button type="button" class="btn primary small" id="inboxNewBtn">＋ Nová zpráva</button></div>
          <form class="inbox-compose" id="inboxCompose" hidden>
            <label>Předmět<input id="inboxSubject" maxlength="120" required placeholder="např. Žádost o volno, problém ve službě…" autocomplete="off"></label>
            <label>Zpráva<textarea id="inboxText" rows="6" maxlength="4000" required placeholder="Napiš, co potřebuješ. Vidí to jen vedení."></textarea></label>
            <label class="inbox-anon"><input type="checkbox" id="inboxAnon"> <span><b>🕶 Poslat anonymně</b><small>Vedení neuvidí tvé jméno a web si ho nikam neuloží. Odpověď uvidíš jen tady (tečka u Zprávy vedení), nepřijde ti do zvonečku ani na Discord. Nepiš do zprávy nic, podle čeho by šlo poznat, kdo jsi.</small></span></label>
            <div class="inbox-compose-actions"><button type="button" class="btn ghost" id="inboxCancel">Zrušit</button><button type="submit" class="btn primary">Odeslat vedení</button></div>
          </form>
          ${data.mine.length ? `<div class="inbox-list">${data.mine.map((thread) => row(thread, false)).join('')}</div>` : '<div class="empty-card">Zatím jsi vedení nic nepsal/a.</div>'}
        </section>`;
      $$('[data-inbox-filter]').forEach((button) => { button.onclick = () => { inboxFilter = button.dataset.inboxFilter; draw(); }; });
      const form = $('#inboxCompose');
      bindDraft($('#inboxSubject'), 'inbox:new:subject');
      bindDraft($('#inboxText'), 'inbox:new:body');
      attachTextCheck($('#inboxText'));
      if ($('#inboxText').value || $('#inboxSubject').value) form.hidden = false;
      $('#inboxNewBtn').onclick = () => { form.hidden = false; $('#inboxSubject').focus(); };
      $('#inboxCancel').onclick = () => { form.hidden = true; };
      form.onsubmit = async (event) => {
        event.preventDefault();
        const submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        try {
          const anonymous = $('#inboxAnon').checked;
          const result = await postJson('/api/leadership', { subject: $('#inboxSubject').value, body: $('#inboxText').value, anonymous });
          showToast(anonymous ? 'Anonymní zpráva odeslána vedení.' : 'Zpráva odeslána vedení.');
          navBadgesCache = null;
          location.hash = `inbox/${result.id}`;
        } catch (error) {
          alert(error.message);
          submit.disabled = false;
        }
      };
    };
    draw();
  }

  // ctx (department "Zprávy"): { host, backHref, backLabel, leaderLabel } — the
  // same conversation view inside a department page.
  async function renderInboxThread(threadId, ctx = null) {
    const backHref = ctx?.backHref || '#inbox';
    const backLabel = ctx?.backLabel || 'Zpráva vedení';
    const leaderLabel = ctx?.leaderLabel || 'Vedení';
    document.title = `${backLabel} · EMS Internal System`;
    (ctx?.host || $('#specialView')).innerHTML = `<div id="inboxThread"><div class="empty-card">${skeletonHtml()}</div></div>`;
    let data;
    try {
      const response = await fetch(`/api/leadership/thread?id=${encodeURIComponent(threadId)}`, { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Zprávu se nepodařilo načíst.');
    } catch (error) {
      const box = $('#inboxThread');
      if (box) box.innerHTML = `<p><a class="back-link" href="${backHref}">← ${escapeHtml(backLabel)}</a></p><div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const box = $('#inboxThread');
    if (!box) return;
    navBadgesCache = null; // opening it may have cleared "new reply"
    loadNavBadges();
    const { thread, messages } = data;
    const [label, cls] = inboxStatus(thread.status);
    document.title = `${thread.subject} · ${backLabel} · EMS Internal System`;
    box.innerHTML = `
      <a class="back-link" href="${backHref}">← ${escapeHtml(backLabel)}</a>
      <header class="special-head inbox-head">
        <div class="eyebrow"><span></span>${escapeHtml(backLabel.toUpperCase())}${data.isAuthor ? '' : ` · OD ${escapeHtml(thread.author.name.toUpperCase())}`}</div>
        <h1>${escapeHtml(thread.subject)}</h1>
        <p><span class="inbox-chip ${cls}">${label}</span> Založeno ${escapeHtml(inboxWhen(thread.createdAt))}${thread.anonymous ? ` · <span class="inbox-anon-note">🕶 ${data.isAuthor ? 'Posláno anonymně — vedení nevidí, kdo jsi. Odpověď se ukáže jen tady.' : 'Anonymní zpráva — autor není známý ani webu. Odpověď uvidí jen tady.'}</span>` : ''}</p>
      </header>
      <div class="inbox-messages">${messages.map((message) => {
        const mine = data.isAuthor ? !message.fromLeadership : message.fromLeadership;
        return `<article class="inbox-msg${message.fromLeadership ? ' leadership' : ''}${mine ? ' mine' : ''}">
          <header><b>${message.fromLeadership ? `${escapeHtml(leaderLabel)} · ${escapeHtml(message.sender)}` : escapeHtml(message.sender)}</b><time>${escapeHtml(inboxWhen(message.createdAt))}</time></header>
          <p>${escapeHtml(message.body).replace(/\n/g, '<br>')}</p>
        </article>`;
      }).join('')}</div>
      ${data.canReply ? `<form class="inbox-reply" id="inboxReply">
        <label for="inboxReplyText">${data.isAuthor ? 'Doplnit zprávu' : `Odpověď (${escapeHtml(leaderLabel.toLowerCase())})`}</label>
        <textarea id="inboxReplyText" rows="4" maxlength="4000" required placeholder="${data.isAuthor ? 'Doplň, co potřebuješ…' : 'Odpověď uvidí jen autor zprávy.'}"></textarea>
        <div class="inbox-compose-actions">
          ${data.canClose ? '<button type="button" class="btn ghost" id="inboxClose">Uzavřít konverzaci</button>' : ''}
          <button type="submit" class="btn primary">${data.isAuthor ? 'Odeslat' : 'Odpovědět'}</button>
        </div>
      </form>` : `<div class="empty-card inbox-closed">Konverzace je uzavřená.${data.canClose ? ' <button type="button" class="btn ghost small" id="inboxReopen">Znovu otevřít</button>' : ''}</div>`}`;
    const form = $('#inboxReply');
    bindDraft($('#inboxReplyText'), `inbox:reply:${thread.id}`);
    attachTextCheck($('#inboxReplyText'));
    if (form) form.onsubmit = async (event) => {
      event.preventDefault();
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      try {
        await postJson('/api/leadership/reply', { id: thread.id, body: $('#inboxReplyText').value });
        showToast(data.isAuthor ? 'Doplněno.' : 'Odpověď odeslána.');
        renderInboxThread(thread.id, ctx);
      } catch (error) {
        alert(error.message);
        submit.disabled = false;
      }
    };
    const setStatus = async (close) => {
      try {
        await postJson('/api/leadership/status', { id: thread.id, close });
        showToast(close ? 'Konverzace uzavřena.' : 'Konverzace znovu otevřena.');
        navBadgesCache = null;
        renderInboxThread(thread.id, ctx);
      } catch (error) {
        alert(error.message);
      }
    };
    const closeBtn = $('#inboxClose');
    if (closeBtn) closeBtn.onclick = () => { if (confirm('Uzavřít konverzaci? Autor už do ní nebude moct psát.')) setStatus(true); };
    const reopen = $('#inboxReopen');
    if (reopen) reopen.onclick = () => setStatus(false);
    $('#inboxReplyText')?.focus({ preventScroll: true });
  }

  // ---------- omluvenky ----------
  const LEAVE_STATES = {
    active: { label: 'Probíhá', cls: 'pending' },
    upcoming: { label: 'Naplánovaná', cls: 'upcoming' },
    ended: { label: 'Skončila', cls: 'muted' },
    cancelled: { label: 'Zrušená', cls: 'muted' },
  };
  let leaveCache = null;

  async function fetchLeaves() {
    const response = await fetch('/api/leave', { credentials: 'same-origin', cache: 'no-store' });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst omluvenky.');
    leaveCache = result;
    return result;
  }

  async function renderLeave() {
    document.title = 'Omluvenky · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>MOJE</div><h1>Omluvenky</h1><p>Když nebudeš nějakou dobu k dispozici, dej vedení vědět.</p><p class="special-note">Omluvenka platí hned po odeslání, správce ji jen vezme na vědomí. Důvod vidí jen vedení — ostatní v Zaměstnancích uvidí jen „nepřítomen do“.</p></header>
      <div id="leaveBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    try {
      await fetchLeaves();
      renderLeaveBody();
    } catch (error) {
      $('#leaveBody').innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
    }
  }

  function leaveItemHtml(leave, { admin = false } = {}) {
    const stateInfo = LEAVE_STATES[leave.state] || LEAVE_STATES.ended;
    const open = leave.state === 'active' || leave.state === 'upcoming';
    return `<article class="leave-item ${leave.state}" data-leave-id="${escapeHtml(leave.id)}">
      <div class="leave-item-head">
        <div>
          ${admin ? `<b class="leave-who">${leave.callsign ? `<span class="callsign">${escapeHtml(leave.callsign)}</span>` : ''}${escapeHtml(leave.memberName)}</b>` : ''}
          <b class="leave-range">${escapeHtml(leaveRangeText(leave))}</b><small>${escapeHtml(leaveDays(leave))}</small>
        </div>
        <span class="promo-status ${stateInfo.cls}">${stateInfo.label}</span>
      </div>
      ${leave.reason ? `<p class="leave-reason">${escapeHtml(leave.reason)}</p>` : ''}
      <div class="leave-item-foot">
        ${leave.acknowledgedAt
          ? `<small class="leave-ack">✓ Přijal/a ${escapeHtml(leave.acknowledgedByName || 'správce')}</small>`
          : (open ? '<small class="leave-ack waiting">Čeká, až ji správce přijme</small>' : '<small class="leave-ack waiting">Nikdo ji nepřijal</small>')}
        ${admin && open && !leave.acknowledgedAt ? `<button type="button" class="btn primary small" data-leave-ack="${escapeHtml(leave.id)}">Přijímám</button>` : ''}
        ${!admin && leave.state === 'active' ? `<button type="button" class="btn ghost small" data-leave-end="${escapeHtml(leave.id)}">Jsem zpět</button>` : ''}
        ${!admin && leave.state === 'upcoming' ? `<button type="button" class="btn ghost small danger" data-leave-end="${escapeHtml(leave.id)}">Zrušit</button>` : ''}
      </div>
    </article>`;
  }

  function renderLeaveBody() {
    const container = $('#leaveBody');
    if (!container || !leaveCache) return;
    const { today, myLeaves, activeLeave, maxDays } = leaveCache;
    container.innerHTML = `
      ${activeLeave ? `<div class="leave-banner"><b>Teď máš omluvenku do ${escapeHtml(czDay(activeLeave.endsOn))}</b><span>Až se vrátíš dřív, klikni u ní na „Jsem zpět“.</span></div>` : ''}
      <div class="promo-form-card leave-form">
        <h2>Nahlásit nepřítomnost</h2>
        <div class="leave-dates">
          <div class="promo-field"><label for="leaveStart">Od</label><input type="date" id="leaveStart" value="${today}" min="${shiftYmd(today, -7)}"></div>
          <div class="promo-field"><label for="leaveEnd">Do (včetně)</label><input type="date" id="leaveEnd" value="${shiftYmd(today, 2)}" min="${today}"></div>
        </div>
        <div class="leave-presets" role="group" aria-label="Rychlá délka">
          ${[[1, '1 den'], [3, '3 dny'], [7, 'Týden'], [14, '2 týdny']].map(([days, label]) => `<button type="button" class="chip-btn" data-leave-days="${days}">${label}</button>`).join('')}
        </div>
        <div class="promo-field"><label for="leaveReason">Důvod <span class="optional">(nepovinné, vidí jen vedení)</span></label><textarea id="leaveReason" maxlength="500" placeholder="Např. dovolená, škola, osobní důvody…"></textarea></div>
        <p class="promo-error" id="leaveError" hidden></p>
        <div class="leave-form-actions"><button type="button" class="btn primary" id="leaveSubmitBtn">Odeslat omluvenku</button><small>Nejdéle ${maxDays} dní, zpětně nejvýš týden.</small></div>
      </div>
      <div class="promo-history leave-history">
        <b>Tvoje omluvenky</b>
        ${myLeaves.length ? myLeaves.map((leave) => leaveItemHtml(leave)).join('') : '<p class="edit-note">Zatím žádné.</p>'}
      </div>`;

    $$('[data-leave-days]', container).forEach((button) => button.onclick = () => {
      const start = $('#leaveStart').value || today;
      $('#leaveEnd').value = shiftYmd(start, Number(button.dataset.leaveDays) - 1);
    });
    $('#leaveStart').onchange = () => {
      if ($('#leaveEnd').value < $('#leaveStart').value) $('#leaveEnd').value = $('#leaveStart').value;
    };
    bindDraft($('#leaveReason'), 'leave:reason');
    attachTextCheck($('#leaveReason'));
    $('#leaveSubmitBtn').onclick = submitLeave;
    $$('[data-leave-end]', container).forEach((button) => button.onclick = () => endLeave(button));
  }

  async function submitLeave() {
    const errorBox = $('#leaveError');
    errorBox.hidden = true;
    const button = $('#leaveSubmitBtn');
    button.disabled = true;
    try {
      await postJson('/api/leave', { startsOn: $('#leaveStart').value, endsOn: $('#leaveEnd').value, reason: $('#leaveReason').value.trim() });
      await fetchLeaves();
      renderLeaveBody();
      showToast('Omluvenka odeslaná. Vedení dostalo upozornění.');
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.hidden = false;
      button.disabled = false;
    }
  }

  async function endLeave(button) {
    const leave = leaveCache?.myLeaves.find((item) => item.id === button.dataset.leaveEnd);
    if (!leave) return;
    const question = leave.state === 'upcoming' ? `Zrušit omluvenku ${leaveRangeText(leave)}?` : 'Ukončit omluvenku? Od dneška budeš veden/a jako přítomný/á.';
    if (!confirm(question)) return;
    button.disabled = true;
    try {
      await postJson('/api/leave/end', { id: leave.id });
      await fetchLeaves();
      if ($('#leaveBody')) renderLeaveBody();
      if ($('#dutyStrip')) loadDutyStrip();
    } catch (error) {
      alert(error.message);
      button.disabled = false;
    }
  }

  // Quick "Zapsat disciplinární záznam" from absences / activity checks —
  // prefilled reason, the admin picks the type and can edit the text.
  function openDisciplineDialog({ discordId, label, reason }) {
    return new Promise((resolve) => {
      const dialog = document.createElement('dialog');
      dialog.className = 'discipline-dialog';
      dialog.innerHTML = `<form method="dialog" class="discipline-dialog-body">
        <h3>Disciplinární záznam</h3>
        <p class="exp-muted">${escapeHtml(label)}</p>
        <label>Typ<select data-dd-kind>${Object.entries(DISCIPLINE_LABELS).map(([key, text]) => `<option value="${key}"${key === 'reprimand' ? ' selected' : ''}>${text}</option>`).join('')}</select></label>
        <label>Důvod<textarea data-dd-reason rows="4" maxlength="1500">${escapeHtml(reason)}</textarea></label>
        <p class="content-editor-error" role="alert" hidden></p>
        <div class="cal-inline-actions"><button type="button" class="btn primary small" data-dd-save>Zapsat záznam</button><button type="button" class="btn ghost small" data-dd-cancel>Zrušit</button></div>
      </form>`;
      document.body.appendChild(dialog);
      const finish = (saved) => { dialog.close(); dialog.remove(); resolve(saved); };
      $('[data-dd-cancel]', dialog).onclick = () => finish(false);
      dialog.addEventListener('cancel', () => finish(false));
      $('[data-dd-save]', dialog).onclick = async (event) => {
        event.currentTarget.disabled = true;
        try {
          await postJson('/api/admin/discipline', { discordId, kind: $('[data-dd-kind]', dialog).value, reason: $('[data-dd-reason]', dialog).value });
          showToast('Disciplinární záznam zapsán.');
          finish(true);
        } catch (error) {
          const box = $('.content-editor-error', dialog);
          box.textContent = error.message;
          box.hidden = false;
          event.currentTarget.disabled = false;
        }
      };
      dialog.showModal();
      $('[data-dd-reason]', dialog).focus();
    });
  }

  // Omluvenky (admin) → unexcused absences from mandatory events, 60 days.
  async function loadUnexcusedAbsences(list) {
    const box = document.createElement('div');
    box.className = 'promo-votes leave-admin';
    box.innerHTML = `<div class="promo-votes-head"><b>Neomluvené absence na povinných akcích (60 dní)</b></div><div class="empty-card">${skeletonHtml(1)}</div>`;
    list.appendChild(box);
    try {
      const response = await fetch('/api/admin/absences', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Absence se nepodařilo načíst.');
      const when = (iso) => new Date(iso).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' });
      box.innerHTML = `<div class="promo-votes-head"><b>Neomluvené absence na povinných akcích (60 dní)</b></div>
        <p class="edit-note">Zapisuje je organizátor akce v kalendáři. Disciplinární záznam vzniká jen ručně.</p>
        ${result.absences.length ? `<div class="absence-list">${result.absences.map((item) => `
          <div class="absence-row">
            <span><b>${escapeHtml(item.name)}</b><small>${escapeHtml(item.eventTitle)} · ${escapeHtml(when(item.startsAt))}${item.recordedBy ? ` · zapsal/a ${escapeHtml(item.recordedBy)}` : ''}</small></span>
            <button type="button" class="btn ghost small" data-absence-discipline="${escapeHtml(item.discordId)}" data-name="${escapeHtml(item.name)}" data-reason="${escapeHtml(`Neomluvená absence na povinné akci „${item.eventTitle}“ (${when(item.startsAt)}).`)}">Disciplinární záznam</button>
          </div>`).join('')}</div>` : '<div class="empty-card">Žádné neomluvené absence. 👌</div>'}`;
      $$('[data-absence-discipline]', box).forEach((button) => button.onclick = () => openDisciplineDialog({ discordId: button.dataset.absenceDiscipline, label: button.dataset.name, reason: button.dataset.reason }));
    } catch (error) {
      box.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
    }
  }

  // ---------- Administrace → Kontrola aktivity ----------
  // Administrace → Přehled oddělení
  async function renderDepartmentsOverview() {
    const container = $('#adminList');
    let data;
    try {
      data = await fetchJson('/api/admin/departments/overview');
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const daysAgo = (iso) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400e3) : null);
    const card = (department) => {
      const warnings = [];
      if (!department.chiefs.length) warnings.push('nemá chiefa');
      const oldest = daysAgo(department.oldestOpenMessage);
      if (department.openMessages && oldest >= 3) warnings.push(`zpráva čeká ${oldest} dní`);
      const check = department.lastCheck;
      const progress = department.progress;
      return `<article class="do-card${warnings.length ? ' warn' : ''}">
        <div class="do-head">
          <a href="#department/${encodeURIComponent(department.id)}"><b>${escapeHtml(department.name)}</b></a>
          <span>${czechCount(department.members, 'člen', 'členové', 'členů')}</span>
        </div>
        <p class="do-chief">${department.chiefs.length ? `👑 ${department.chiefs.map(escapeHtml).join(', ')}` : '<span class="do-bad">Bez chiefa</span>'}</p>
        <dl class="do-stats">
          <div><dt>Zprávy čekající na chiefa</dt><dd class="${department.openMessages ? 'do-attn' : ''}">${department.openMessages}</dd></div>
          <div><dt>Žádosti o akreditaci</dt><dd class="${department.pendingAccreditations ? 'do-attn' : ''}">${department.pendingAccreditations}</dd></div>
          <div><dt>Formuláře ke kontrole</dt><dd class="${department.formsWaiting ? 'do-attn' : ''}">${department.formsWaiting}</dd></div>
          <div><dt>Postup — vše splněno</dt><dd>${progress ? `${progress.finished} z ${department.members}` : '—'}</dd></div>
          <div><dt>Poslední kontrola aktivity</dt><dd>${check ? `${check.acked} z ${department.members}${check.open ? ' (běží)' : ''}` : '—'}</dd></div>
          <div><dt>Poslední oznámení</dt><dd>${department.lastAnnouncement ? escapeHtml(formatEditDate(department.lastAnnouncement)) : '—'}</dd></div>
        </dl>
        ${warnings.length ? `<p class="do-warn">⚠️ ${warnings.map(escapeHtml).join(' · ')}</p>` : ''}
      </article>`;
    };
    container.innerHTML = data.departments.length ? `<div class="do-grid">${data.departments.map(card).join('')}</div>` : '<div class="empty-card">Zatím žádná oddělení.</div>';
  }

  async function renderActivityCheckAdmin() {
    const list = $('#adminList');
    let data;
    try {
      const response = await fetch('/api/admin/activity-checks', { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Kontroly se nepodařilo načíst.');
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const day = (iso) => new Date(iso).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Europe/Prague' });
    const running = data.checks.find((check) => check.open);
    const RESOLUTION = { resolved: '✓ Vyřešeno', discipline: '⚖ Disciplinární záznam', offboarded: '🚪 Ukončen/a' };
    const checkHtml = (check) => `
      <section class="activity-check${check.open ? ' open' : ''}">
        <div class="activity-check-head">
          <div><b>${check.open ? '🟢 Probíhá' : '⚪ Skončila'} · do ${escapeHtml(day(check.deadline))}</b><small>vyhlásil/a ${escapeHtml(check.createdBy || '?')} ${escapeHtml(day(check.createdAt))}${check.message ? ` · ${escapeHtml(check.message)}` : ''}</small></div>
          <span class="activity-check-count">Potvrdilo <b>${check.confirmed} z ${check.total}</b>${check.onLeave ? ` · ${check.onLeave} na omluvence` : ''}</span>
        </div>
        ${check.missing.length ? `<div class="activity-missing">
          <div class="activity-missing-title">${check.open ? 'Zatím nepotvrdili' : 'Nepotvrdili — k řešení'} (${check.missing.length})</div>
          ${check.missing.map((person) => `<div class="absence-row">
            <span><b>${escapeHtml(person.label)}</b>${person.resolution ? `<small>${RESOLUTION[person.resolution]}${person.resolvedBy ? ` · ${escapeHtml(person.resolvedBy)}` : ''}</small>` : ''}</span>
            ${check.open || person.resolution ? '' : `<span class="activity-actions">
              <button type="button" class="btn ghost small" data-ac-resolve="${escapeHtml(person.id)}" data-check="${escapeHtml(check.id)}">Vyřešeno</button>
              <button type="button" class="btn ghost small" data-ac-discipline="${escapeHtml(person.id)}" data-check="${escapeHtml(check.id)}" data-name="${escapeHtml(person.label)}" data-deadline="${escapeHtml(day(check.deadline))}">Disciplinární záznam</button>
              <button type="button" class="btn ghost small danger" data-ac-offboard="${escapeHtml(person.id)}" data-check="${escapeHtml(check.id)}" data-name="${escapeHtml(person.label)}">Ukončit v EMS</button>
            </span>`}
          </div>`).join('')}
        </div>` : '<p class="exp-muted">Všichni potvrdili. 👌</p>'}
      </section>`;
    list.innerHTML = `
      ${running ? '' : `<form class="exp-form" id="activityCheckForm">
        <h3>Vyhlásit kontrolu aktivity</h3>
        <p class="exp-muted">Každému aktivnímu členovi bude nahoře na webu svítit pruh s tlačítkem „Jsem aktivní“. Přijde mu upozornění do zvonečku a bot to oznámí na Discordu. Kdo má během kontroly omluvenku, nepotvrzuje. Samotné otevření webu nestačí, musí kliknout.</p>
        <div class="exp-form-grid">
          <label>Termín<select id="activityDays">${[3, 5, 7, 10, 14].map((days) => `<option value="${days}"${days === 7 ? ' selected' : ''}>${days} dní</option>`).join('')}</select></label>
          <label class="wider"><span>Zpráva <span class="optional">(nepovinné)</span></span><input type="text" id="activityMessage" maxlength="500" placeholder="např. Měsíční kontrola — kdo nepotvrdí, ozveme se mu."></label>
        </div>
        <div class="exp-form-actions"><button type="submit" class="btn primary small">Vyhlásit kontrolu</button></div>
      </form>`}
      ${data.checks.length ? data.checks.map(checkHtml).join('') : '<div class="empty-card">Zatím neproběhla žádná kontrola aktivity.</div>'}`;

    const form = $('#activityCheckForm');
    if (form) form.onsubmit = async (event) => {
      event.preventDefault();
      if (!confirm('Vyhlásit kontrolu aktivity pro všechny aktivní členy?')) return;
      const submit = $('[type="submit"]', form);
      submit.disabled = true;
      try {
        await postJson('/api/admin/activity-checks', { days: Number($('#activityDays').value), message: $('#activityMessage').value });
        showToast('Kontrola aktivity vyhlášena.');
        renderActivityCheckAdmin();
        loadPendingAcks();
      } catch (error) {
        alert(error.message);
        submit.disabled = false;
      }
    };
    const resolve = (checkId, discordId, resolution) => postJson('/api/admin/activity-checks/resolve', { checkId, discordId, resolution });
    $$('[data-ac-resolve]', list).forEach((button) => button.onclick = async () => {
      try {
        await resolve(button.dataset.check, button.dataset.acResolve, 'resolved');
        renderActivityCheckAdmin();
      } catch (error) {
        alert(error.message);
      }
    });
    $$('[data-ac-discipline]', list).forEach((button) => button.onclick = async () => {
      const saved = await openDisciplineDialog({ discordId: button.dataset.acDiscipline, label: button.dataset.name, reason: `Nepotvrdil/a kontrolu aktivity (termín ${button.dataset.deadline}).` });
      if (!saved) return;
      try {
        await resolve(button.dataset.check, button.dataset.acDiscipline, 'discipline');
        renderActivityCheckAdmin();
      } catch (error) {
        alert(error.message);
      }
    });
    $$('[data-ac-offboard]', list).forEach((button) => button.onclick = async () => {
      if (!confirm(`Opravdu ukončit ${button.dataset.name} u EMS? Přijde o přístup na web i o role na Discordu.`)) return;
      button.disabled = true;
      try {
        const result = await postJson('/api/admin/roster/offboard', { discordId: button.dataset.acOffboard, reason: 'Nepotvrdil/a kontrolu aktivity.' });
        await resolve(button.dataset.check, button.dataset.acOffboard, 'offboarded');
        const problems = [result.discord?.access && !result.discord.access.ok ? 'Roli pro přístup na Discordu se nepodařilo odebrat — odeber ji ručně.' : ''].filter(Boolean);
        showToast(problems.length ? problems[0] : 'Člověk ukončen.');
        renderActivityCheckAdmin();
      } catch (error) {
        alert(error.message);
        button.disabled = false;
      }
    });
  }

  async function renderLeavesAdmin() {
    const list = $('#adminList');
    try {
      await fetchLeaves();
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const { current, recent, unacknowledged } = leaveCache.overview;
    list.innerHTML = `
      <div class="promo-votes leave-admin">
        <div class="promo-votes-head"><b>Aktuální a nadcházející</b>${unacknowledged ? `<span class="promo-status pending">Čeká na přijetí: ${unacknowledged}</span>` : ''}</div>
        <p class="edit-note">Omluvenky platí hned. „Přijímám“ jen potvrdí, že o nich vedení ví — dotyčný dostane upozornění.</p>
        ${current.length ? current.map((leave) => leaveItemHtml(leave, { admin: true })).join('') : '<div class="empty-card">Nikdo teď není omluvený.</div>'}
      </div>
      ${recent.length ? `<div class="promo-votes leave-admin">
        <div class="promo-votes-head"><b>Skončené za posledních 14 dní</b></div>
        ${recent.map((leave) => leaveItemHtml(leave, { admin: true })).join('')}
      </div>` : ''}`;
    $$('[data-leave-ack]', list).forEach((button) => button.onclick = async () => {
      button.disabled = true;
      try {
        await postJson('/api/leave/acknowledge', { id: button.dataset.leaveAck });
        await renderLeavesAdmin();
      } catch (error) {
        alert(error.message);
        button.disabled = false;
      }
    });
    loadUnexcusedAbsences(list);
  }

  // ---------- přehled: omluvenka + nejbližší akce ----------
  async function loadDutyStrip() {
    const strip = $('#dutyStrip');
    if (!strip) return;
    // Hidden via "Přizpůsobit stránku" — no need to load anything.
    if (loadDashboardPrefs().hidden.includes('duty')) return;
    let leaves = null;
    let calendar = null;
    try {
      [leaves, calendar] = await Promise.all([
        fetchLeaves(),
        fetch('/api/calendar', { credentials: 'same-origin', cache: 'no-store' }).then((response) => response.json()),
      ]);
    } catch {
      strip.hidden = true;
      return;
    }
    const upcoming = (calendar?.ok ? calendar.upcoming : []).slice(0, 3);
    const leaveHtml = leaves.activeLeave
      ? `<div class="duty-card away">
          <span class="duty-label">${icon('clock')}Omluvenka</span>
          <b>Máš omluvenku do ${escapeHtml(czDay(leaves.activeLeave.endsOn))}</b>
          <div class="duty-actions"><button type="button" class="btn ghost small" data-leave-end="${escapeHtml(leaves.activeLeave.id)}">Jsem zpět</button><a class="text-link" href="#leave">Omluvenky →</a></div>
        </div>`
      : `<div class="duty-card">
          <span class="duty-label">${icon('clock')}Docházka</span>
          <b>${leaves.nextLeave ? `Omluvenka ${escapeHtml(leaveRangeText(leaves.nextLeave))}` : 'Jsi k dispozici'}</b>
          <div class="duty-actions"><a class="btn ghost small" href="#leave">${leaves.nextLeave ? 'Upravit omluvenky' : 'Nahlásit nepřítomnost'}</a></div>
        </div>`;
    const eventsHtml = `<div class="duty-card duty-events">
        <span class="duty-label">${icon('calendar')}Nejbližší akce</span>
        ${upcoming.length ? `<ul>${upcoming.map((event) => `<li><a href="#calendar/${escapeHtml(event.id)}"><time>${escapeHtml(eventWhen(event.startsAt))}</time><span>${escapeHtml(event.title)}</span>${event.signedUp ? '<em>přihlášen/a</em>' : ''}</a></li>`).join('')}</ul>` : '<p>Žádné naplánované akce.</p>'}
        <a class="text-link" href="#calendar">Kalendář →</a>
      </div>`;
    strip.innerHTML = leaveHtml + eventsHtml;
    strip.hidden = false;
    $$('[data-leave-end]', strip).forEach((button) => button.onclick = () => endLeave(button));
  }

  // ---------- kalendář akcí ----------
  const CZ_MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
  const CZ_WEEKDAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
  let calendarMonth = null; // Date: first day of the shown month (local time)
  let calendarCache = null;
  let calendarFocusId = null;

  function calendarGridStart(month) {
    const start = new Date(month);
    start.setDate(1 - ((start.getDay() + 6) % 7));
    start.setHours(0, 0, 0, 0);
    return start;
  }

  async function renderCalendar(focusId = null) {
    document.title = 'Kalendář · EMS Internal System';
    calendarFocusId = focusId;
    if (!calendarMonth) {
      const now = new Date();
      calendarMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    }
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>SLUŽBA</div><h1>Kalendář</h1><p>Školení, porady a akce celé nemocnice i jednotlivých oddělení.</p><p class="special-note">Zhruba hodinu před začátkem pošle bot připomínku — u akce pro celé EMS všem (u akce jen pro vybrané role jen jim), u akce oddělení přihlášeným. Akci jen pro vybrané role nebo lidi ostatní v kalendáři nevidí.</p></header>
      <div id="calendarBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    await loadCalendar();
  }

  async function loadCalendar() {
    const body = $('#calendarBody');
    const from = calendarGridStart(calendarMonth);
    const to = new Date(from);
    to.setDate(to.getDate() + 42);
    try {
      const response = await fetch(`/api/calendar?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst kalendář.');
      calendarCache = result;
      if (calendarFocusId && !result.events.some((event) => event.id === calendarFocusId)) {
        const focused = result.upcoming.find((event) => event.id === calendarFocusId);
        if (focused) {
          const start = new Date(focused.startsAt);
          const target = new Date(start.getFullYear(), start.getMonth(), 1);
          if (target.getTime() !== calendarMonth.getTime()) {
            calendarMonth = target;
            await loadCalendar();
            return;
          }
        }
      }
      renderCalendarBody();
    } catch (error) {
      if (body) body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
    }
  }

  function calendarEventCardHtml(event) {
    const start = new Date(event.startsAt);
    const count = event.capacity ? `${event.signups.length} / ${event.capacity}` : `${event.signups.length}`;
    return `<article class="cal-event${event.past ? ' past' : ''}${event.id === calendarFocusId ? ' focused' : ''}" id="cal-ev-${escapeHtml(event.id)}">
      <div class="cal-event-date" aria-hidden="true"><b>${start.getDate()}</b><span>${CZ_WEEKDAYS[(start.getDay() + 6) % 7]}</span><small>${CZ_MONTHS[start.getMonth()].slice(0, 3)}</small></div>
      <div class="cal-event-main">
        <div class="cal-event-head">
          <h3>${escapeHtml(event.title)}</h3>
          <span class="cal-scope${event.departmentId ? '' : ' hospital'}">${escapeHtml(event.departmentName || 'Celá nemocnice')}</span>
          ${event.audienceLabel ? `<span class="cal-scope limited" title="Akci vidí a přihlásit se můžou jen označení">🔒 Jen pro ${escapeHtml(event.audienceLabel)}</span>` : ''}
          ${event.mandatory ? '<span class="cal-scope mandatory" title="Pozvaní se musí zúčastnit nebo se omluvit nejpozději den předem">❗ Povinná účast</span>' : ''}
        </div>
        <p class="cal-event-meta">${icon('clock')}<span>${escapeHtml(eventWhen(event.startsAt))}${event.endsAt ? ` – ${escapeHtml(new Date(event.endsAt).toDateString() === start.toDateString() ? eventClock(event.endsAt) : eventWhen(event.endsAt))}` : ''}</span>${event.location ? `<span class="cal-dot">·</span><span>${escapeHtml(event.location)}</span>` : ''}</p>
        ${event.description ? `<p class="cal-event-desc">${escapeHtml(event.description).replace(/\n/g, '<br>')}</p>` : ''}
        <div class="cal-event-foot">
          <span class="cal-count${event.capacity && event.signups.length >= event.capacity ? ' full' : ''}">${icon('users')}Přihlášeno ${count}</span>
          ${event.signups.length ? `<span class="cal-names">${event.signups.map((signup) => escapeHtml(signup.name)).join(', ')}</span>` : ''}
        </div>
        <div class="cal-event-actions">
          ${event.signedUp && !event.past ? `<button type="button" class="btn ghost small" data-cal-signup="${escapeHtml(event.id)}" data-join="0">Odhlásit se</button>` : ''}
          ${!event.signedUp && event.canSignUp ? `<button type="button" class="btn primary small" data-cal-signup="${escapeHtml(event.id)}" data-join="1">Přihlásit se</button>` : ''}
          ${!event.signedUp && !event.canSignUp && !event.past ? `<small class="cal-closed">${event.invited === false ? 'Nejsi mezi označenými — přihlásit se nemůžeš.' : event.capacity && event.signups.length >= event.capacity ? 'Akce je plná.' : 'Jen pro členy oddělení.'}</small>` : ''}
          ${event.mustAttend && !event.past ? (event.myExcuse
            ? `<small class="cal-excused">🟡 Omluven/a: ${escapeHtml(event.myExcuse.reason)}${event.myExcuse.late ? ' <em>(pozdě — omluva má být nejpozději den předem)</em>' : ''}</small><button type="button" class="btn ghost small" data-cal-unexcuse="${escapeHtml(event.id)}">Zrušit omluvu</button>`
            : `<button type="button" class="btn ghost small" data-cal-excuse="${escapeHtml(event.id)}">Omluvit se</button>`) : ''}
          ${event.canTakeAttendance ? `<button type="button" class="btn ghost small" data-cal-attendance="${escapeHtml(event.id)}">${event.attendanceTaken ? '✓ Upravit docházku' : 'Zapsat docházku'}</button>` : ''}
          ${event.canEdit ? `<button type="button" class="btn ghost small" data-cal-edit="${escapeHtml(event.id)}">Upravit</button><button type="button" class="btn ghost small danger" data-cal-delete="${escapeHtml(event.id)}">Smazat</button>` : ''}
        </div>
        <div class="cal-inline" data-cal-inline="${escapeHtml(event.id)}"></div>
      </div>
    </article>`;
  }

  function renderCalendarBody() {
    const body = $('#calendarBody');
    if (!body || !calendarCache) return;
    const { events, canCreate } = calendarCache;
    const gridStart = calendarGridStart(calendarMonth);
    const todayYmd = localYmd();
    const byDay = new Map();
    for (const event of events) {
      const key = localYmd(new Date(event.startsAt));
      if (!byDay.has(key)) byDay.set(key, []);
      byDay.get(key).push(event);
    }
    const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
    const cellCount = Math.ceil((((calendarMonth.getDay() + 6) % 7) + daysInMonth) / 7) * 7;
    const cells = [];
    for (let i = 0; i < cellCount; i += 1) {
      const day = new Date(gridStart);
      day.setDate(gridStart.getDate() + i);
      const key = localYmd(day);
      const dayEvents = byDay.get(key) || [];
      const inMonth = day.getMonth() === calendarMonth.getMonth();
      cells.push(`<div class="cal-cell${inMonth ? '' : ' outside'}${key === todayYmd ? ' today' : ''}${dayEvents.length ? ' has-events' : ''}">
        <span class="cal-daynum">${day.getDate()}</span>
        ${dayEvents.slice(0, 3).map((event) => `<button type="button" class="cal-chip${event.departmentId ? '' : ' hospital'}${event.signedUp ? ' mine' : ''}" data-cal-jump="${escapeHtml(event.id)}" title="${escapeHtml(event.title)}"><span class="cal-chip-time">${escapeHtml(eventClock(event.startsAt))}</span> ${escapeHtml(event.title)}</button>`).join('')}
        ${dayEvents.length > 3 ? `<button type="button" class="cal-more" data-cal-jump="${escapeHtml(dayEvents[3].id)}">+${dayEvents.length - 3} další</button>` : ''}
      </div>`);
    }
    const monthEvents = events.filter((event) => new Date(event.startsAt).getMonth() === calendarMonth.getMonth());
    body.innerHTML = `
      <div class="cal-toolbar">
        <div class="cal-nav">
          <button type="button" class="btn ghost small" id="calPrev" aria-label="Předchozí měsíc">‹</button>
          <h2 id="calTitle">${CZ_MONTHS[calendarMonth.getMonth()]} ${calendarMonth.getFullYear()}</h2>
          <button type="button" class="btn ghost small" id="calNext" aria-label="Další měsíc">›</button>
          <button type="button" class="btn ghost small" id="calToday">Dnes</button>
        </div>
        ${canCreate ? '<button type="button" class="btn primary" id="calAddBtn">+ Nová akce</button>' : ''}
      </div>
      <div id="calEditorPanel"></div>
      <div class="cal-grid" role="grid" aria-labelledby="calTitle">
        ${CZ_WEEKDAYS.map((name) => `<div class="cal-weekday" role="columnheader">${name}</div>`).join('')}
        ${cells.join('')}
      </div>
      <div class="cal-legend"><span class="cal-chip hospital">Celá nemocnice</span><span class="cal-chip">Oddělení</span><span class="cal-chip mine">Přihlášen/a</span></div>
      <section class="cal-list">
        <h2>Akce v měsíci ${CZ_MONTHS[calendarMonth.getMonth()]}</h2>
        ${monthEvents.length ? monthEvents.map(calendarEventCardHtml).join('') : '<p class="edit-note">V tomhle měsíci zatím nic není.</p>'}
      </section>`;

    const shiftMonth = (delta) => {
      calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + delta, 1);
      calendarFocusId = null;
      loadCalendar();
    };
    $('#calPrev').onclick = () => shiftMonth(-1);
    $('#calNext').onclick = () => shiftMonth(1);
    $('#calToday').onclick = () => {
      const now = new Date();
      calendarMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      loadCalendar();
    };
    if (canCreate) $('#calAddBtn').onclick = () => openCalendarEditor(null);
    $$('[data-cal-jump]', body).forEach((button) => button.onclick = () => focusCalendarEvent(button.dataset.calJump));
    $$('[data-cal-signup]', body).forEach((button) => button.onclick = () => calendarSignup(button));
    $$('[data-cal-edit]', body).forEach((button) => button.onclick = () => openCalendarEditor(calendarCache.events.find((event) => event.id === button.dataset.calEdit)));
    $$('[data-cal-delete]', body).forEach((button) => button.onclick = () => deleteCalendarEvent(button));
    $$('[data-cal-excuse]', body).forEach((button) => button.onclick = () => openCalendarExcuse(button.dataset.calExcuse));
    $$('[data-cal-unexcuse]', body).forEach((button) => button.onclick = async () => {
      if (!confirm('Zrušit omluvu? Budeš se pak počítat jako účastník.')) return;
      try {
        await postJson('/api/calendar/excuse', { id: button.dataset.calUnexcuse, withdraw: true });
        loadCalendar();
      } catch (error) {
        alert(error.message);
      }
    });
    $$('[data-cal-attendance]', body).forEach((button) => button.onclick = () => openCalendarAttendance(button.dataset.calAttendance));
    if (calendarFocusId) focusCalendarEvent(calendarFocusId);
  }

  // Mandatory event: excuse yourself (by the day before, otherwise "late").
  function openCalendarExcuse(eventId) {
    const host = $(`[data-cal-inline="${CSS.escape(eventId)}"]`);
    if (!host || host.innerHTML) return;
    host.innerHTML = `<div class="cal-excuse-form">
      <label for="calExcuse-${escapeHtml(eventId)}">Důvod omluvy</label>
      <textarea id="calExcuse-${escapeHtml(eventId)}" rows="2" maxlength="500" placeholder="např. jsem v práci, nemoc…"></textarea>
      <div class="cal-inline-actions"><button type="button" class="btn primary small" data-excuse-send>Omluvit se</button><button type="button" class="btn ghost small" data-excuse-cancel>Zrušit</button></div>
    </div>`;
    const textarea = $('textarea', host);
    textarea.focus();
    $('[data-excuse-cancel]', host).onclick = () => { host.innerHTML = ''; };
    $('[data-excuse-send]', host).onclick = async (event) => {
      event.currentTarget.disabled = true;
      try {
        const result = await postJson('/api/calendar/excuse', { id: eventId, reason: textarea.value });
        showToast(result.late ? 'Omluva uložena — ale pozdě (má být nejpozději den předem).' : 'Omluva uložena.');
        loadCalendar();
      } catch (error) {
        alert(error.message);
        event.currentTarget.disabled = false;
      }
    };
  }

  // The organiser marks who came: present / excused / absent (prefilled).
  async function openCalendarAttendance(eventId) {
    const host = $(`[data-cal-inline="${CSS.escape(eventId)}"]`);
    if (!host) return;
    if (host.innerHTML) { host.innerHTML = ''; return; }
    host.innerHTML = `<div class="empty-card">${skeletonHtml(2)}</div>`;
    let data;
    try {
      const response = await fetch(`/api/calendar/attendance?id=${encodeURIComponent(eventId)}`, { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Docházku se nepodařilo načíst.');
    } catch (error) {
      host.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const STATUSES = [['present', '✅ Přítomen'], ['excused', '🟡 Omluven'], ['absent', '❌ Neomluven']];
    host.innerHTML = `<div class="cal-attendance">
      <div class="cal-attendance-head"><b>Docházka · ${escapeHtml(czechCount(data.people.length, 'pozvaný', 'pozvaní', 'pozvaných'))}</b><small>Předvyplněno: omluvení podle omluv a omluvenek, ostatní jako přítomní. Oprav, kdo nepřišel.</small></div>
      <div class="cal-attendance-list">${data.people.map((person) => `
        <div class="cal-att-row" data-att-person="${escapeHtml(person.id)}">
          <span class="cal-att-name"><b>${escapeHtml(person.label)}</b>${person.excuse ? `<small>Omluva: ${escapeHtml(person.excuse.reason)}${person.excuse.late ? ' <em>(pozdě)</em>' : ''}</small>` : person.signedUp ? '<small>přihlášen/a</small>' : ''}</span>
          <span class="cal-att-choice" role="radiogroup" aria-label="Docházka ${escapeHtml(person.label)}">${STATUSES.map(([value, label]) => `<label class="${value}"><input type="radio" name="att-${escapeHtml(person.id)}" value="${value}"${person.status === value ? ' checked' : ''}><span>${label}</span></label>`).join('')}</span>
        </div>`).join('') || '<div class="empty-card">Akce nemá žádné pozvané.</div>'}</div>
      ${data.started ? '<div class="cal-inline-actions"><button type="button" class="btn primary small" data-att-save>Uložit docházku</button><button type="button" class="btn ghost small" data-att-cancel>Zavřít</button></div>' : '<p class="exp-muted">Docházku uložíš po začátku akce.</p>'}
    </div>`;
    $('[data-att-cancel]', host)?.addEventListener('click', () => { host.innerHTML = ''; });
    $('[data-att-save]', host)?.addEventListener('click', async (event) => {
      const entries = $$('[data-att-person]', host).map((row) => ({ discordId: row.dataset.attPerson, status: $('input:checked', row)?.value || 'present' }));
      event.currentTarget.disabled = true;
      try {
        await postJson('/api/calendar/attendance', { id: eventId, entries });
        const absent = entries.filter((entry) => entry.status === 'absent').length;
        showToast(absent ? `Docházka uložena — ${czechCount(absent, 'neomluvená absence', 'neomluvené absence', 'neomluvených absencí')}.` : 'Docházka uložena.');
        loadCalendar();
      } catch (error) {
        alert(error.message);
        event.currentTarget.disabled = false;
      }
    });
  }

  function focusCalendarEvent(id) {
    calendarFocusId = id;
    $$('.cal-event.focused').forEach((el) => el.classList.remove('focused'));
    const card = document.getElementById(`cal-ev-${id}`);
    if (!card) {
      // A chip from the neighbouring month shown in the grid: switch to that month.
      const event = calendarCache?.events.find((item) => item.id === id);
      if (event) {
        const start = new Date(event.startsAt);
        calendarMonth = new Date(start.getFullYear(), start.getMonth(), 1);
        loadCalendar();
      }
      return;
    }
    card.classList.add('focused');
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function toLocalInput(iso) {
    if (!iso) return '';
    const date = new Date(iso);
    return `${localYmd(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  function openCalendarEditor(event) {
    const panel = $('#calEditorPanel');
    const { createDepartments, canCreateHospitalWide } = calendarCache;
    const defaultStart = new Date();
    defaultStart.setDate(defaultStart.getDate() + 1);
    defaultStart.setHours(19, 0, 0, 0);
    const deptOptions = [
      ...(canCreateHospitalWide ? [{ id: '', name: 'Celá nemocnice' }] : []),
      ...createDepartments,
    ];
    if (event?.departmentId && !deptOptions.some((dept) => dept.id === event.departmentId)) deptOptions.push({ id: event.departmentId, name: event.departmentName });
    panel.innerHTML = `
      <div class="promo-form-card cal-editor">
        <h2>${event ? 'Upravit akci' : 'Nová akce'}</h2>
        <div class="promo-field"><label for="calTitleInput">Název</label><input type="text" id="calTitleInput" maxlength="120" value="${escapeHtml(event?.title || '')}" placeholder="Např. Školení KPR"></div>
        <div class="leave-dates">
          <div class="promo-field"><label for="calStartInput">Začátek</label><input type="datetime-local" id="calStartInput" value="${toLocalInput(event?.startsAt || defaultStart.toISOString())}"></div>
          <div class="promo-field"><label for="calEndInput">Konec <span class="optional">(nepovinné)</span></label><input type="datetime-local" id="calEndInput" value="${toLocalInput(event?.endsAt)}"></div>
        </div>
        <div class="leave-dates">
          <div class="promo-field"><label for="calLocationInput">Místo</label><input type="text" id="calLocationInput" maxlength="120" value="${escapeHtml(event?.location || '')}" placeholder="Např. Pillbox, 2. patro"></div>
          <div class="promo-field"><label for="calCapacityInput">Kapacita <span class="optional">(nepovinné)</span></label><input type="number" id="calCapacityInput" min="1" max="500" value="${event?.capacity || ''}" placeholder="bez omezení"></div>
        </div>
        <label class="cal-mandatory"><input type="checkbox" id="calMandatoryInput"${event?.mandatory ? ' checked' : ''}> <span><b>Povinná účast</b><small>Porada nebo školení. Pozvaní (podle oddělení / vybraných rolí níž) se musí omluvit nejpozději den předem a po začátku akce zapíšeš docházku.</small></span></label>
        <div class="promo-field"><label for="calDeptInput">Čí je akce <span class="optional">(kdo se může přihlásit)</span></label><select id="calDeptInput">${deptOptions.map((dept) => `<option value="${escapeHtml(dept.id)}"${(event?.departmentId || '') === dept.id ? ' selected' : ''}>${escapeHtml(dept.name)}</option>`).join('')}</select></div>
        <div class="promo-field"><label for="calDescInput">Popis</label><textarea id="calDescInput" maxlength="3000" placeholder="Co si vzít, co se bude probírat…">${escapeHtml(event?.description || '')}</textarea></div>
        <div data-ping-host></div>
        <p class="promo-error" id="calError" hidden></p>
        <div class="leave-form-actions">
          <button type="button" class="btn primary" id="calSaveBtn">${event ? 'Uložit změny' : 'Vytvořit akci'}</button>
          <button type="button" class="btn ghost" id="calCancelBtn">Zrušit</button>
        </div>
      </div>`;
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('#calTitleInput').focus();
    // The picked roles/people also decide who sees the event and may sign up.
    const discordPing = mountDiscordPing($('[data-ping-host]', panel), 'event_created', {
      isEdit: Boolean(event),
      departmentId: $('#calDeptInput').value || null,
      audience: true,
      canHide: false,
      departmentDefault: !event,
      initial: event?.audiencePick || null,
      audienceText: {
        hint: (posting) => `Akci v kalendáři uvidí a přihlásit se na ni můžou jen vybraní${posting ? ' (bot je při oznámení na Discordu označí)' : ''}. Ostatní ji neuvidí. Nikdo vybraný = akce pro všechny.`,
        summary: 'Akci uvidí a přihlásit se můžou:',
      },
      preview: () => `${event ? 'Změna akce' : 'Nová akce'}: ${$('#calTitleInput').value.trim() || 'název akce'}`,
    });
    $('#calDeptInput').onchange = () => discordPing.setDepartment($('#calDeptInput').value || null);
    $('#calTitleInput').addEventListener('input', () => discordPing.refresh());
    bindDraft($('#calDescInput'), `calendar:${event?.id || 'new'}:desc`);
    $('#calCancelBtn').onclick = () => { panel.innerHTML = ''; };
    $('#calSaveBtn').onclick = async () => {
      const errorBox = $('#calError');
      errorBox.hidden = true;
      const startValue = $('#calStartInput').value;
      const endValue = $('#calEndInput').value;
      const payload = {
        id: event?.id || undefined,
        title: $('#calTitleInput').value.trim(),
        startsAt: startValue ? new Date(startValue).toISOString() : '',
        endsAt: endValue ? new Date(endValue).toISOString() : null,
        location: $('#calLocationInput').value.trim(),
        capacity: $('#calCapacityInput').value ? Number($('#calCapacityInput').value) : null,
        mandatory: $('#calMandatoryInput').checked,
        departmentId: $('#calDeptInput').value,
        description: $('#calDescInput').value.trim(),
        discordPing: discordPing.value(),
      };
      const button = $('#calSaveBtn');
      button.disabled = true;
      try {
        const result = await postJson('/api/calendar', payload);
        const start = new Date(payload.startsAt);
        calendarMonth = new Date(start.getFullYear(), start.getMonth(), 1);
        calendarFocusId = result.id;
        await loadCalendar();
        showToast(event ? 'Akce upravená.' : 'Akce vytvořená.');
      } catch (error) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
        button.disabled = false;
      }
    };
  }

  async function calendarSignup(button) {
    button.disabled = true;
    try {
      await postJson('/api/calendar/signup', { id: button.dataset.calSignup, join: button.dataset.join === '1' });
      calendarFocusId = button.dataset.calSignup;
      await loadCalendar();
    } catch (error) {
      alert(error.message);
      button.disabled = false;
    }
  }

  async function deleteCalendarEvent(button) {
    const event = calendarCache.events.find((item) => item.id === button.dataset.calDelete);
    if (!event || !confirm(`Smazat akci „${event.title}“?${event.signups.length ? `\n\nPřihlášeným (${event.signups.length}) přijde upozornění, že se ruší.` : ''}`)) return;
    button.disabled = true;
    try {
      await postJson('/api/calendar', { id: event.id }, 'DELETE');
      calendarFocusId = null;
      await loadCalendar();
    } catch (error) {
      alert(error.message);
      button.disabled = false;
    }
  }

  // ---------- "Oznámit na Discordu" block (calendar, board, changelog, announcements) ----------
  // Mounts into `host`, loads which roles/people this person may ping for
  // `eventKey` and returns { value(), setDepartment(id), refresh() }. value() is
  // the discordPing payload for the API (undefined until options load).
  // With `audience: true` (announcements) the picks also decide who sees it on
  // the web, so they stay available even when nothing is posted to Discord.
  // `initial` prefills picks (editing), `audienceText` rewords the "who sees it"
  // hint and `canHide` offers the "don't post the text" option (announcements).
  function mountDiscordPing(host, eventKey, { isEdit = false, departmentId = null, preview = () => '', audience = false, lockDefault = false, initial = null, audienceText = null, canHide = true, departmentDefault = false } = {}) {
    let options = null;
    let selected = new Set();
    let people = [];
    let everyone = null;
    let hideText = false;
    host.className = 'ping-block';
    host.hidden = true;

    const defaultSelection = (deptId) => {
      const byDepartment = deptId && options.departmentRoles[deptId];
      if (byDepartment) return new Set([byDepartment]);
      return options.defaultRoleId ? new Set([options.defaultRoleId]) : new Set();
    };
    const offNote = () => (options.reason === 'no_bot'
      ? 'Na Discord se teď nic neposílá — bot není na serveru nastavený.'
      : `Posílání „${escapeHtml(options.eventLabel || '')}“ na Discord je vypnuté.${options.canConfigure ? ' <a href="#admin/notifications">Zapnout a vybrat kanál →</a>' : ' Zapnout ho může super admin v Administraci → Discord oznámení.'}`);
    // Who will see an announcement on the web, as the server will decide it.
    const audienceSummary = () => {
      const pickedRoles = options.roles.filter((role) => selected.has(role.id));
      if (everyone || (!pickedRoles.length && !people.length)) return { text: 'všichni', warn: '' };
      const unlinked = pickedRoles.filter((role) => !options.roleAudience?.[role.id]);
      if (unlinked.length) return { text: 'všichni', warn: `@${unlinked.map((role) => role.name).join(', @')} není propojená s webem (hodnost, oddělení ani Chief), proto to uvidí všichni.` };
      const names = people.map((id) => options.people.find((person) => person.id === id)?.name).filter(Boolean);
      return { text: [...pickedRoles.map((role) => options.roleAudience[role.id]), ...names].join(', '), warn: '' };
    };
    // a recruitment notice always goes out and always pings its role
    const locked = () => (lockDefault && options.defaultRoleId ? options.defaultRoleId : null);
    const render = () => {
      const posting = options.available;
      const send = posting && (lockDefault || ($('[data-ping-send]', host)?.checked ?? !isEdit));
      const showPicks = audience || send;
      const chips = [
        ...options.roles.map((role) => (role.id === locked()
          ? `<span class="ping-chip on locked" title="U náboru se tahle role označí vždy">🔒 @${escapeHtml(role.name)}</span>`
          : `<button type="button" class="ping-chip${selected.has(role.id) ? ' on' : ''}" data-ping-role="${escapeHtml(role.id)}" aria-pressed="${selected.has(role.id)}">@${escapeHtml(role.name)}</button>`)),
        ...(options.canEveryone && (send || audience) ? ['everyone', 'here'].map((kind) => `<button type="button" class="ping-chip warn${everyone === kind ? ' on' : ''}" data-ping-everyone="${kind}" aria-pressed="${everyone === kind}">@${kind}</button>`) : []),
      ];
      const pickedPeople = people.map((id) => options.people.find((person) => person.id === id)).filter(Boolean);
      const tags = [everyone ? `@${everyone}` : '', ...options.roles.filter((role) => selected.has(role.id)).map((role) => `@${role.name}`), ...pickedPeople.map((person) => `@${person.name}`)].filter(Boolean);
      const summary = audience ? audienceSummary() : null;
      host.classList.toggle('off', !posting && !audience);
      host.innerHTML = `
        ${posting
          ? (lockDefault
            ? `<p class="ping-send">${icon('megaphone')} Oznámí se na Discordu${options.channelName ? ` <span>→ #${escapeHtml(options.channelName)}</span>` : ''}</p>`
            : `<label class="ping-send"><input type="checkbox" data-ping-send${send ? ' checked' : ''}> ${isEdit ? 'Poslat na Discord aktualizaci' : 'Oznámit na Discordu'}${options.channelName ? ` <span>→ #${escapeHtml(options.channelName)}</span>` : ''}</label>`)
          : `<p class="ping-off">${icon('megaphone')}<span>${offNote()}</span></p>`}
        ${showPicks ? `<div class="ping-body">
          ${audience ? `<div class="ping-label">Pro koho</div><p class="ping-hint">${audienceText ? escapeHtml(audienceText.hint(posting)) : `Kdo je vybraný, ten oznámení uvidí ve zvonečku${posting ? ' a bot ho na Discordu označí' : ''}. Nikdo vybraný = všichni.`}</p>` : ''}
          ${chips.length ? `<div class="ping-label">${audience ? 'Role' : 'Koho upozornit na Discordu'}</div><div class="ping-chips">${chips.join('')}</div>` : (audience ? '' : '<p class="ping-empty">Nemáš žádnou roli, kterou bys mohl/a označit.</p>')}
          ${options.people?.length ? `<div class="ping-label">${audience ? 'Lidé' : 'Označit lidi'}</div>
          <div class="ping-chips">
            ${pickedPeople.map((person) => `<button type="button" class="ping-chip on person" data-ping-person-remove="${escapeHtml(person.id)}" aria-label="Odebrat ${escapeHtml(person.name)}">@${escapeHtml(person.name)} ×</button>`).join('')}
            <select class="ping-person-select" data-ping-person-add aria-label="Přidat člověka">
              <option value="">+ přidat člověka…</option>
              ${options.people.filter((person) => !people.includes(person.id)).map((person) => `<option value="${escapeHtml(person.id)}">${escapeHtml(person.callsign)} · ${escapeHtml(person.name)}</option>`).join('')}
            </select>
          </div>` : ''}
          ${summary ? `<p class="ping-audience">${icon('users')}<span>${audienceText ? escapeHtml(audienceText.summary) : 'Na webu uvidí:'} <b>${escapeHtml(summary.text)}</b>${summary.warn ? `<small>${escapeHtml(summary.warn)}</small>` : ''}</span></p>` : ''}
          ${send && audience && canHide ? `<label class="ping-hide"><input type="checkbox" data-ping-hide${hideText ? ' checked' : ''}> Na Discordu nepsat text — jen upozornit, že je na webu nové oznámení</label>` : ''}
          ${send ? `<div class="ping-preview">${tags.map((tag) => `<span class="ping-tag">${escapeHtml(tag)}</span>`).join(' ')} ${hideText && audience ? 'Na webu je nové oznámení — přečti si ho ve zvonečku.' : escapeHtml(preview() || '')}</div>` : ''}
        </div>` : ''}`;
      $('[data-ping-send]', host)?.addEventListener('change', render);
      $('[data-ping-hide]', host)?.addEventListener('change', (event) => { hideText = event.target.checked; render(); });
      $('a', host)?.addEventListener('click', () => $('#announceDialog')?.open && $('#announceDialog').close());
      $$('[data-ping-role]', host).forEach((chip) => chip.onclick = () => {
        const id = chip.dataset.pingRole;
        if (selected.has(id)) selected.delete(id); else selected.add(id);
        render();
      });
      $$('[data-ping-person-remove]', host).forEach((chip) => chip.onclick = () => {
        people = people.filter((id) => id !== chip.dataset.pingPersonRemove);
        render();
      });
      const personSelect = $('[data-ping-person-add]', host);
      if (personSelect) personSelect.onchange = () => {
        if (personSelect.value && !people.includes(personSelect.value)) people.push(personSelect.value);
        render();
        $('[data-ping-person-add]', host)?.focus();
      };
      $$('[data-ping-everyone]', host).forEach((chip) => chip.onclick = () => {
        everyone = everyone === chip.dataset.pingEveryone ? null : chip.dataset.pingEveryone;
        render();
      });
    };

    fetch(`/api/discord/ping-options?event=${encodeURIComponent(eventKey)}`, { credentials: 'same-origin', cache: 'no-store' })
      .then((response) => response.json())
      .then((result) => {
        if (!result.ok) return;
        options = { roles: [], people: [], departmentRoles: {}, roleAudience: {}, ...result };
        // An announcement is for everyone unless someone is picked on purpose.
        selected = audience && !departmentDefault ? new Set() : (audience ? new Set(departmentId && options.departmentRoles[departmentId] ? [options.departmentRoles[departmentId]] : []) : defaultSelection(departmentId));
        if (initial) {
          // only roles this author may pick (others would be refused on save)
          selected = new Set((initial.roles || []).filter((id) => options.roles.some((role) => role.id === id)));
          people = [...(initial.users || [])];
          everyone = initial.everyone || null;
        }
        host.hidden = false;
        render();
      })
      .catch(() => {});

    return {
      value() {
        if (!options) return undefined;
        const send = options.available && (lockDefault || Boolean($('[data-ping-send]', host)?.checked));
        if (!send && !audience) return { send: false };
        return { send, roles: [...new Set([...selected, ...(locked() ? [locked()] : [])])], users: [...people], everyone, hideText };
      },
      setDepartment(deptId) {
        if (!options || (audience && !departmentDefault)) return;
        // audience mode: swap only the department role, keep other picks
        if (audience) {
          Object.values(options.departmentRoles).forEach((roleId) => selected.delete(roleId));
          if (deptId && options.departmentRoles[deptId]) selected.add(options.departmentRoles[deptId]);
        } else selected = defaultSelection(deptId);
        render();
      },
      refresh() { if (options) render(); },
    };
  }

  // ---------- Administrace → Discord oznámení ----------
  let botSettingsCache = null;

  async function renderBotSettings() {
    const list = $('#adminList');
    try {
      const response = await fetch('/api/admin/bot-settings', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst nastavení.');
      botSettingsCache = result;
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const { events, channels, channelsError, botConfigured, roles = [], guilds = [], notifyGuildId, accessGuildId, pingableRoles = [], departments = [], ranks = [], roleSync = false, nickSync = false, roleSyncError = null, departmentDividerRole = '', chiefDividerRole = '', employeeRole = '', suspendedRole = '', botCanMentionAll = null } = botSettingsCache;
    // A role the bot may not ping shows up in Discord as plain "@Role" text.
    const pingWarning = (roleId) => {
      const role = roles.find((item) => item.id === roleId);
      if (!role || role.mentionable || botCanMentionAll !== false) return '';
      return `Bot roli @${role.name} neoznačí — zpráva ji ukáže jen jako text a nikoho neupozorní. Na Discordu buď u role zapni „Povolit komukoli @zmínit tuto roli“, nebo dej botovi oprávnění „Zmínit @everyone, @here a všechny role“.`;
    };
    const roleOptions = (selected) => `<option value="">Bez pingu role</option>${roles.map((role) => `<option value="${escapeHtml(role.id)}"${role.id === selected ? ' selected' : ''}>@${escapeHtml(role.name)}</option>`).join('')}${selected && !roles.some((role) => role.id === selected) ? `<option value="${escapeHtml(selected)}" selected>@neznámá role (${escapeHtml(selected)})</option>` : ''}`;
    const channelOptions = (selected) => {
      const known = channels.some((channel) => channel.id === selected);
      let lastCategory = null;
      let html = '';
      for (const channel of channels) {
        if (channel.category !== lastCategory) {
          if (lastCategory !== null) html += '</optgroup>';
          html += `<optgroup label="${escapeHtml(channel.category || 'Bez kategorie')}">`;
          lastCategory = channel.category;
        }
        html += `<option value="${escapeHtml(channel.id)}"${channel.id === selected ? ' selected' : ''}>#${escapeHtml(channel.name)}</option>`;
      }
      if (lastCategory !== null) html += '</optgroup>';
      if (selected && selected !== 'dm' && !known) html += `<option value="${escapeHtml(selected)}" selected>#neznámý kanál (${escapeHtml(selected)})</option>`;
      return html;
    };
    const rowHtml = (event) => `
      <div class="bot-setting-row${event.enabled ? '' : ' off'}" data-bot-key="${escapeHtml(event.key)}">
        <label class="bot-setting-toggle"><input type="checkbox" data-bot-enabled${event.enabled ? ' checked' : ''}><span class="sr-only">Zapnuto</span></label>
        <div class="bot-setting-text"><b>${escapeHtml(event.label)}</b><small>${escapeHtml(event.who)}${event.authorPicks && event.key !== 'posting_created' ? ' Koho označit, vybírá autor ve formuláři — role tady je jen předvybraná.' : ''}</small></div>
        <select class="bot-setting-target" data-bot-target aria-label="Kam posílat: ${escapeHtml(event.label)}">
          ${event.audience === 'person' ? `<option value="dm"${event.target === 'dm' ? ' selected' : ''}>Soukromá zpráva (DM)</option>` : `<option value=""${event.target ? '' : ' selected'}>— vyber kanál —</option>`}
          ${channelOptions(event.target)}
        </select>
        <select class="bot-setting-target bot-setting-role" data-bot-role aria-label="Ping role: ${escapeHtml(event.label)}"${event.target === 'dm' ? ' disabled' : ''}>${roleOptions(event.mentionRole || '')}</select>
        <button type="button" class="btn ghost small" data-bot-test>Vyzkoušet</button>
        <p class="bot-setting-warn" data-bot-warn${pingWarning(event.mentionRole) ? '' : ' hidden'}>${escapeHtml(pingWarning(event.mentionRole))}</p>
      </div>`;
    list.innerHTML = `
      <div class="bot-settings">
        ${!botConfigured ? '<div class="leave-banner warn"><b>Discord bot není na serveru nastavený.</b><span>Bez tokenu bota chodí upozornění jen do zvonku na webu.</span></div>' : ''}
        ${channelsError ? `<div class="leave-banner warn"><b>${escapeHtml(channelsError)}</b><span>Zkontroluj, že bot je na serveru a vidí kanály.</span></div>` : ''}
        <p class="edit-note">Upozornění do zvonečku na webu chodí vždycky. Tady nastavíš, co bot navíc pošle na Discord a kam.</p>
        <ul class="edit-note-list">
          <li><b>Zprávy konkrétním lidem</b> jdou do soukromé zprávy (DM). Místo toho můžeš vybrat kanál — bot v něm dotyčné označí. Kdo má vypnuté DM od členů serveru, soukromou zprávu nedostane.</li>
          <li><b>Kanál</b> — bot v něm potřebuje práva „Zobrazit kanál“ a „Odesílat zprávy“.</li>
          <li><b>Ping role</b> u zpráv do kanálu funguje, jen když má role zapnuté „Povolit komukoli @zmínit tuto roli“, nebo když má bot oprávnění „Zmínit @everyone, @here a všechny role“.</li>
        </ul>
        <section class="bot-settings-group">
          <h2>Oznamovací server</h2>
          <div class="bot-server-row">
            <select id="botNotifyGuild" class="bot-setting-target" aria-label="Oznamovací server">
              ${guilds.map((guild) => `<option value="${escapeHtml(guild.id)}"${guild.id === notifyGuildId ? ' selected' : ''}>${escapeHtml(guild.name)}${guild.id === accessGuildId ? ' (přístup na web)' : ''}</option>`).join('')}
              ${guilds.some((guild) => guild.id === notifyGuildId) ? '' : `<option value="${escapeHtml(notifyGuildId)}" selected>neznámý server (${escapeHtml(notifyGuildId)})</option>`}
            </select>
            <small>Kanály a role níže jsou z tohohle serveru. Přístup na web, role a přezdívky dál běží přes tvůj server. Na seznamu jsou servery, kam je bot pozvaný.</small>
          </div>
        </section>
        <section class="bot-settings-group">
          <h2>Zprávy konkrétním lidem</h2>
          ${events.filter((event) => event.audience === 'person').map(rowHtml).join('')}
        </section>
        <section class="bot-settings-group">
          <h2>Příspěvky do kanálu</h2>
          ${events.filter((event) => event.audience === 'channel').map(rowHtml).join('')}
        </section>
        <section class="bot-settings-group">
          <h2>Role, které se smí označit</h2>
          <p class="bot-group-note">Jen tyhle role se nabídnou ve formulářích. Chief z nich uvidí jen roli svého oddělení, @everyone a @here může použít jen super admin.</p>
          <div class="bot-role-grid">
            ${roles.map((role) => `<label class="bot-role-check"><input type="checkbox" data-pingable-role="${escapeHtml(role.id)}"${pingableRoles.includes(role.id) ? ' checked' : ''}> @${escapeHtml(role.name)}</label>`).join('') || '<p class="bot-group-note">Na serveru nejsou žádné role.</p>'}
          </div>
        </section>
        <section class="bot-settings-group">
          <h2>Role oddělení</h2>
          <p class="bot-group-note">Kterou roli na oznamovacím serveru má které oddělení a jeho Chief. Roli oddělení může Chief označit a ve formuláři je předvybraná; používá se i u oznámení k vozidlům. Když v oznámení označíš roli oddělení nebo Chiefa, uvidí ho na webu jen oni.</p>
          <div class="bot-dept-row bot-dept-head"><span></span><small>Role oddělení</small><small>Role Chiefa</small></div>
          ${departments.map((department) => `
            <div class="bot-dept-row" data-dept-role="${escapeHtml(department.id)}">
              <span>${escapeHtml(department.name)}</span>
              <select class="bot-setting-target" data-dept-member-role aria-label="Role oddělení ${escapeHtml(department.name)}">${roleOptions(department.discordRoleId).replace('Bez pingu role', '— bez role —')}</select>
              <select class="bot-setting-target" data-dept-chief-role aria-label="Role Chiefa ${escapeHtml(department.name)}">${roleOptions(department.discordChiefRoleId).replace('Bez pingu role', '— bez role —')}</select>
            </div>`).join('')}
          <div class="bot-dept-row bot-divider-row">
            <span>Oddělovací linka <small class="bot-rank-names">dostane každý s rolí oddělení / Chiefa (při synchronizaci rolí)</small></span>
            <select class="bot-setting-target" id="deptDividerRole" aria-label="Oddělovací linka pro členy oddělení">${roleOptions(departmentDividerRole).replace('Bez pingu role', '— bez role —')}</select>
            <select class="bot-setting-target" id="chiefDividerRole" aria-label="Oddělovací linka pro Chiefy">${roleOptions(chiefDividerRole).replace('Bez pingu role', '— bez role —')}</select>
          </div>
        </section>
        <section class="bot-settings-group">
          <h2>Role hodností</h2>
          <p class="bot-group-note">Kterou roli na oznamovacím serveru má která hodnost. Když je vozidlo přiřazené celé hodnosti nebo oddělení, oznámení k vozidlu v kanálu označí jejich roli místo jednotlivých lidí.</p>
          <div class="bot-dept-row bot-divider-row bot-employee-row">
            <span>Všichni zaměstnanci <small class="bot-rank-names">obecná role EMS — dostane každý s volačkou (při synchronizaci rolí)</small></span>
            <select class="bot-setting-target" id="employeeRole" aria-label="Role pro všechny zaměstnance">${roleOptions(employeeRole).replace('Bez pingu role', '— bez role —')}</select>
          </div>
          <div class="bot-dept-row bot-divider-row bot-employee-row">
            <span>Suspendovaní <small class="bot-rank-names">bot ji přidá při suspendaci a po jejím konci nebo zrušení zase odebere</small></span>
            <select class="bot-setting-target" id="suspendedRole" aria-label="Role pro suspendované">${roleOptions(suspendedRole).replace('Bez pingu role', '— bez role —')}</select>
          </div>
          ${ranks.map((rank) => `
            <div class="bot-dept-row" data-rank-role="${escapeHtml(rank.tag)}">
              <span>${escapeHtml(rank.tag)} <small class="bot-rank-names">${escapeHtml(rank.names)}</small></span>
              <select class="bot-setting-target" aria-label="Role hodnosti ${escapeHtml(rank.tag)}">${roleOptions(rank.discordRoleId).replace('Bez pingu role', '— bez role —')}</select>
            </div>`).join('')}
        </section>
        <section class="bot-settings-group">
          <h2>Synchronizace rolí a přezdívek</h2>
          <p class="bot-group-note">Bot na oznamovacím serveru sám přidá a odebere role hodností, oddělení, Chiefů a oddělovací linky přiřazené výše a nastaví přezdívku s volačkou, např. „[EMT-5] Jan Novák“. Stane se to hned při změně na webu (nová volačka, oddělení, akreditace, Chief, povýšení, úprava jména) a navíc každou noc v 6:00 se srovná, co se mezitím rozjelo — třeba když se někdo na server připojí až po tom, co dostal volačku.</p>
          <p class="bot-group-note">Role, které výše přiřazené nejsou, bot nikdy nemění, a lidí bez volačky na webu se nedotkne. Potřebuje oprávnění „Spravovat role“ a „Spravovat přezdívky“ a jeho vlastní role musí být v seznamu rolí výš než role, které přiděluje, i než role lidí, které přejmenovává. Majiteli serveru přezdívku změnit nejde.</p>
          <label class="bot-role-check role-sync-toggle"><input type="checkbox" id="roleSyncEnabled"${roleSync ? ' checked' : ''}> Automaticky upravovat role na Discordu</label>
          <label class="bot-role-check role-sync-toggle"><input type="checkbox" id="nickSyncEnabled"${nickSync ? ' checked' : ''}> Nastavovat přezdívku s volačkou</label>
          ${roleSyncError ? `<div class="leave-banner warn role-sync-error"><b>Poslední změna na Discordu se nepovedla (${escapeHtml(formatEditDate(roleSyncError.at))})</b><span>${escapeHtml(roleSyncError.message)}</span></div>` : ''}
          <div class="role-sync-actions">
            <button type="button" class="btn ghost small" id="roleSyncCheck">Zkontrolovat role</button>
            <small>Porovná role (a zapnuté přezdívky) všech lidí na serveru s webem a ukáže rozdíly — hodí se po prvním zapnutí a po změně přiřazení rolí výše (nejdřív ulož).</small>
          </div>
          <div class="role-sync-plan" id="roleSyncPlan" hidden></div>
        </section>
        <div class="bot-settings-save">
          <button type="button" class="btn primary" id="botSettingsSave">Uložit nastavení</button>
          <small id="botSettingsStatus" role="status"></small>
        </div>
      </div>`;
    const status = $('#botSettingsStatus');
    $$('[data-pingable-role], [data-dept-role] select, [data-rank-role] select, #roleSyncEnabled, #nickSyncEnabled, #deptDividerRole, #chiefDividerRole, #employeeRole, #suspendedRole', list).forEach((input) => { input.onchange = () => { status.textContent = 'Neuložené změny'; }; });
    $('#roleSyncCheck').onclick = () => checkRoleSync();
    $('#botNotifyGuild').onchange = async (changeEvent) => {
      const select = changeEvent.currentTarget;
      const name = select.selectedOptions[0]?.textContent || '';
      if (!confirm(`Posílat oznámení na server „${name}“?\n\nKanály, role k označení a role oddělení patří ke konkrétnímu serveru, takže se vymažou a nastavíš je znovu. Soukromé zprávy (DM) zůstanou, jak jsou.`)) {
        select.value = notifyGuildId;
        return;
      }
      select.disabled = true;
      try {
        await postJson('/api/admin/bot-settings', { notifyGuildId: select.value });
        showToast(`Oznámení teď půjdou na „${name}“. Nastav kanály a role.`);
        await renderBotSettings();
      } catch (error) {
        alert(error.message);
        select.value = notifyGuildId;
        select.disabled = false;
      }
    };
    $$('.bot-setting-row', list).forEach((row) => {
      const toggle = $('[data-bot-enabled]', row);
      toggle.onchange = () => { row.classList.toggle('off', !toggle.checked); status.textContent = 'Neuložené změny'; };
      $('[data-bot-target]', row).onchange = () => {
        const roleSelect = $('[data-bot-role]', row);
        roleSelect.disabled = $('[data-bot-target]', row).value === 'dm';
        if (roleSelect.disabled) roleSelect.value = '';
        status.textContent = 'Neuložené změny';
      };
      $('[data-bot-role]', row).onchange = () => {
        status.textContent = 'Neuložené změny';
        const warn = $('[data-bot-warn]', row);
        warn.textContent = pingWarning($('[data-bot-role]', row).value);
        warn.hidden = !warn.textContent;
      };
      $('[data-bot-test]', row).onclick = async (clickEvent) => {
        const button = clickEvent.currentTarget;
        const target = $('[data-bot-target]', row).value;
        button.disabled = true;
        try {
          const result = await postJson('/api/admin/bot-settings/test', { key: row.dataset.botKey, target, mentionRole: $('[data-bot-role]', row).value });
          showToast(result.where === 'dm' ? 'Zkušební zpráva ti přišla do DM.' : 'Zkušební zpráva odeslaná do kanálu.');
        } catch (error) {
          alert(error.message);
        } finally {
          button.disabled = false;
        }
      };
    });
    $('#botSettingsSave').onclick = async () => {
      const settings = $$('.bot-setting-row', list).map((row) => ({
        key: row.dataset.botKey,
        enabled: $('[data-bot-enabled]', row).checked,
        target: $('[data-bot-target]', row).value,
        mentionRole: $('[data-bot-role]', row).value,
      }));
      const button = $('#botSettingsSave');
      button.disabled = true;
      try {
        const pingable = $$('[data-pingable-role]', list).filter((box) => box.checked).map((box) => box.dataset.pingableRole);
        const departmentRoles = Object.fromEntries($$('[data-dept-role]', list).map((row) => [row.dataset.deptRole, $('[data-dept-member-role]', row).value]));
        const departmentChiefRoles = Object.fromEntries($$('[data-dept-role]', list).map((row) => [row.dataset.deptRole, $('[data-dept-chief-role]', row).value]));
        const rankRoles = Object.fromEntries($$('[data-rank-role]', list).map((row) => [row.dataset.rankRole, $('select', row).value]));
        await postJson('/api/admin/bot-settings', { settings, pingableRoles: pingable, departmentRoles, departmentChiefRoles, rankRoles, roleSync: $('#roleSyncEnabled').checked, nickSync: $('#nickSyncEnabled').checked, departmentDividerRole: $('#deptDividerRole').value, chiefDividerRole: $('#chiefDividerRole').value, employeeRole: $('#employeeRole').value, suspendedRole: $('#suspendedRole').value });
        status.textContent = 'Uloženo';
        showToast('Nastavení oznámení uloženo.');
      } catch (error) {
        status.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    };
  }

  // Preview of what "Synchronizace rolí" would change, then carry it out.
  async function checkRoleSync() {
    const box = $('#roleSyncPlan');
    const button = $('#roleSyncCheck');
    button.disabled = true;
    box.hidden = false;
    box.innerHTML = '<p class="bot-group-note">Načítám role ze serveru…</p>';
    let plan;
    try {
      const response = await fetch('/api/admin/role-sync', { credentials: 'same-origin', cache: 'no-store' });
      plan = await response.json();
      if (!response.ok || !plan.ok) throw new Error(plan.error || 'Role se nepodařilo načíst.');
    } catch (error) {
      box.innerHTML = `<div class="leave-banner warn"><b>${escapeHtml(error.message)}</b></div>`;
      button.disabled = false;
      return;
    }
    button.disabled = false;
    const count = plan.changes.reduce((sum, change) => sum + change.add.length + change.remove.length + (change.nick ? 1 : 0), 0);
    const chip = (role, add) => `<span class="role-sync-chip ${add ? 'add' : 'remove'}">${add ? '+' : '−'} @${escapeHtml(role.name)}</span>`;
    box.innerHTML = `
      ${!plan.mappedRoles && !plan.nickSync ? '<p class="bot-group-note">Výše zatím není přiřazená žádná role a přezdívky jsou vypnuté, takže není co synchronizovat.</p>' : ''}
      ${(plan.mappedRoles || plan.nickSync) && !plan.changes.length ? '<p class="role-sync-ok">Všechno sedí — Discord odpovídá webu.</p>' : ''}
      ${plan.changes.length ? `<ul class="role-sync-list">${plan.changes.map((change) => `
        <li><span><b>${escapeHtml(change.callsign)}</b> ${escapeHtml(change.name)}</span><span class="role-sync-chips">${change.add.map((role) => chip(role, true)).join('')}${change.remove.map((role) => chip(role, false)).join('')}${change.nick ? `<span class="role-sync-chip nick" title="Teď: ${escapeHtml(change.currentNick || 'bez přezdívky')}">přezdívka → ${escapeHtml(change.nick)}</span>` : ''}</span></li>`).join('')}</ul>
        <div class="role-sync-actions"><button type="button" class="btn primary small" id="roleSyncApply">Provést ${czechCount(count, 'změnu', 'změny', 'změn')}</button><small id="roleSyncProgress" role="status"></small></div>` : ''}
      ${plan.notOnServer.length ? `<p class="bot-group-note">Nejsou na oznamovacím serveru, takže role ani přezdívku nedostanou: ${escapeHtml(plan.notOnServer.join(', '))}.</p>` : ''}`;
    const apply = $('#roleSyncApply');
    if (!apply) return;
    apply.onclick = async () => {
      if (!confirm(`Provést ${czechCount(count, 'změnu', 'změny', 'změn')} na Discordu?`)) return;
      apply.disabled = true;
      button.disabled = true;
      const progress = $('#roleSyncProgress');
      let done = 0;
      try {
        for (;;) {
          const result = await postJson('/api/admin/role-sync', {});
          done += result.applied;
          progress.textContent = `Hotovo ${done} z ${count}…`;
          if (!result.remaining) break;
          if (result.retryAfter) await new Promise((resolve) => setTimeout(resolve, result.retryAfter * 1000));
          else if (!result.applied) break;
        }
        showToast(`Discord upravený (${czechCount(done, 'změna', 'změny', 'změn')}).`);
        $('.role-sync-error')?.remove();
        await checkRoleSync();
      } catch (error) {
        progress.textContent = error.message;
        apply.disabled = false;
        button.disabled = false;
      }
    };
  }

  // ---------- disciplinární záznamy (Zaměstnanci, jen správci) ----------
  const DISCIPLINE_LABELS = { commendation: 'Pochvala', note: 'Poznámka', reprimand: 'Napomenutí', warning: 'Písemné varování' };
  const SUSPENSION_LENGTHS = [[1, '1 den'], [3, '3 dny'], [7, '7 dní'], [14, '14 dní'], [30, '30 dní'], ['', 'Dokud ji vedení nezruší']];
  const suspensionUntilText = (endsAt, short = false) => (endsAt && endsAt !== 'indefinite'
    ? `do ${short ? new Date(endsAt).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', timeZone: 'Europe/Prague' }) : formatEditDate(endsAt)}`
    : 'do odvolání');

  function commendationSummary(counts) {
    return counts?.commendation ? czechCount(counts.commendation, 'pochvala', 'pochvaly', 'pochval') : '';
  }

  function disciplineSummary(counts) {
    if (!counts) return '';
    return [
      counts.suspension ? czechCount(counts.suspension, 'suspendace', 'suspendace', 'suspendací') : '',
      counts.warning ? czechCount(counts.warning, 'varování', 'varování', 'varování') : '',
      counts.reprimand ? czechCount(counts.reprimand, 'napomenutí', 'napomenutí', 'napomenutí') : '',
      counts.note ? czechCount(counts.note, 'poznámka', 'poznámky', 'poznámek') : '',
    ].filter(Boolean).join(' · ');
  }

  async function loadDisciplinePanel(row) {
    const panel = $('.roster-discipline-edit', row);
    const discordId = row.dataset.discordId;
    panel.innerHTML = `<div class="edit-note">${skeletonHtml(2)}</div>`;
    try {
      const response = await fetch(`/api/admin/discipline?discordId=${encodeURIComponent(discordId)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst záznamy.');
      const active = (result.suspensions || []).find((item) => item.active);
      const past = (result.suspensions || []).filter((item) => !item.active);
      panel.innerHTML = `
        <section class="suspension-box${active ? ' active' : ''}">
          <h4>${icon('lock')}Suspendace</h4>
          ${active ? `
            <p class="suspension-state"><b>Suspendován/a ${escapeHtml(suspensionUntilText(active.endsAt))}</b> · udělil/a ${escapeHtml(active.createdByName || 'správce')} ${escapeHtml(formatEditDate(active.createdAt))}${active.appealed ? ' · <span class="suspension-appealed">poslal/a odvolání (Zprávy vedení)</span>' : ''}</p>
            <p>${escapeHtml(active.reason)}</p>
            <div class="suspension-lift">
              <input type="text" maxlength="500" data-suspension-note placeholder="Poznámka pro něj/ni (nepovinné)" aria-label="Poznámka ke zrušení">
              <button type="button" class="btn ghost small" data-suspension-lift="${escapeHtml(active.id)}">Zrušit suspendaci</button>
            </div>` : `
            <p class="edit-note">Suspendovaný se nedostane na web — po přihlášení uvidí jen důvod, konec suspendace a může jednou poslat odvolání do Zpráv vedení. Nepočítá se s ním v docházce, kontrolách aktivity ani v hlasování o povýšení. Do disciplinárky se zapíše záznam a bot mu pošle zprávu.</p>
            <div class="suspension-form">
              <textarea data-suspension-reason maxlength="1500" placeholder="Důvod suspendace — uvidí ho" aria-label="Důvod suspendace"></textarea>
              <div class="suspension-row">
                <select data-suspension-days aria-label="Délka suspendace">${SUSPENSION_LENGTHS.map(([value, label]) => `<option value="${value}"${value === 7 ? ' selected' : ''}>${label}</option>`).join('')}</select>
                <button type="button" class="btn danger small" data-suspension-add>Suspendovat</button>
              </div>
            </div>`}
          ${past.length ? `<details class="suspension-history"><summary>Dřívější suspendace (${past.length})</summary><ul>${past.map((item) => `<li><b>${escapeHtml(formatEditDate(item.createdAt))}</b> — ${escapeHtml(item.reason)} <small>${item.liftedAt ? `zrušil/a ${escapeHtml(item.liftedByName || 'správce')} ${escapeHtml(formatEditDate(item.liftedAt))}` : `skončila ${escapeHtml(item.endsAt ? formatEditDate(item.endsAt) : '')}`}</small></li>`).join('')}</ul></details>` : ''}
        </section>
        <div class="discipline-list">
          ${result.records.length ? result.records.map((record) => `
            <div class="discipline-item ${record.kind}${record.revokedAt ? ' revoked' : ''}">
              <span class="discipline-kind">${escapeHtml(record.kindLabel)}</span>
              <p>${escapeHtml(record.reason)}</p>
              <small>Zapsal/a ${escapeHtml(record.createdByName || 'správce')} · ${escapeHtml(formatEditDate(record.createdAt))}${record.revokedAt ? ` · <b>neplatí</b> od ${escapeHtml(formatEditDate(record.revokedAt))} (${escapeHtml(record.revokedByName || 'správce')})` : ''}</small>
              ${record.revokedAt ? '' : `<button type="button" class="btn ghost small" data-discipline-revoke="${escapeHtml(record.id)}">Zrušit platnost</button>`}
            </div>`).join('') : '<p class="edit-note">Žádné záznamy.</p>'}
        </div>
        <div class="discipline-form">
          <select data-discipline-kind aria-label="Typ záznamu">${Object.entries(DISCIPLINE_LABELS).map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}</select>
          <textarea data-discipline-reason maxlength="1500" placeholder="Co se stalo…" aria-label="Důvod"></textarea>
          <button type="button" class="btn-save" data-discipline-add>Přidat záznam</button>
        </div>
        <p class="edit-note">Záznamy i pochvaly vidí jen správci. Dotyčný je nevidí a nedostane o nich upozornění. Platí, dokud je správce ručně nezruší.</p>`;
      const liftButton = $('[data-suspension-lift]', panel);
      if (liftButton) liftButton.onclick = async () => {
        if (!confirm('Zrušit suspendaci? Na web se dostane hned (nejpozději do půl minuty).')) return;
        liftButton.disabled = true;
        try {
          await postJson('/api/admin/suspensions/lift', { id: liftButton.dataset.suspensionLift, note: $('[data-suspension-note]', panel).value.trim() });
          showToast('Suspendace zrušena.');
          await refreshDisciplineRow(row);
        } catch (error) {
          alert(error.message);
          liftButton.disabled = false;
        }
      };
      const addSuspension = $('[data-suspension-add]', panel);
      if (addSuspension) addSuspension.onclick = async () => {
        const reason = $('[data-suspension-reason]', panel).value.trim();
        if (reason.length < 3) { $('[data-suspension-reason]', panel).focus(); return; }
        const select = $('[data-suspension-days]', panel);
        const name = rosterCache?.members?.find((member) => member.discordId === discordId)?.fullName || 'tohoto člověka';
        if (!confirm(`Suspendovat ${name} — ${select.selectedOptions[0].textContent.toLowerCase()}? Okamžitě přijde o přístup na web.`)) return;
        addSuspension.disabled = true;
        try {
          await postJson('/api/admin/suspensions', { discordId, reason, days: select.value ? Number(select.value) : null });
          showToast('Suspendace udělena.');
          await refreshDisciplineRow(row);
        } catch (error) {
          alert(error.message);
          addSuspension.disabled = false;
        }
      };
      $$('[data-discipline-revoke]', panel).forEach((button) => button.onclick = async () => {
        if (!confirm('Zrušit platnost záznamu? V historii zůstane jako neplatný.')) return;
        button.disabled = true;
        try {
          await postJson('/api/admin/discipline/revoke', { id: button.dataset.disciplineRevoke });
          await refreshDisciplineRow(row);
        } catch (error) {
          alert(error.message);
          button.disabled = false;
        }
      });
      $('[data-discipline-add]', panel).onclick = async (event) => {
        const button = event.currentTarget;
        const reason = $('[data-discipline-reason]', panel).value.trim();
        if (!reason) { $('[data-discipline-reason]', panel).focus(); return; }
        button.disabled = true;
        try {
          await postJson('/api/admin/discipline', { discordId, kind: $('[data-discipline-kind]', panel).value, reason });
          await refreshDisciplineRow(row);
        } catch (error) {
          alert(error.message);
          button.disabled = false;
        }
      };
    } catch (error) {
      panel.innerHTML = `<p class="edit-note">${escapeHtml(error.message)}</p>`;
    }
  }

  // Re-reads the roster counts so the badge on the row stays right, then reopens the panel.
  async function refreshDisciplineRow(row) {
    const discordId = row.dataset.discordId;
    try {
      const response = await fetch('/api/roster', { credentials: 'same-origin', cache: 'no-store' });
      const roster = await response.json();
      const fresh = roster.ok && roster.members.find((member) => member.discordId === discordId);
      const cached = rosterCache.members.find((member) => member.discordId === discordId);
      if (fresh && cached) { cached.discipline = fresh.discipline; cached.suspendedUntil = fresh.suspendedUntil; }
    } catch { /* keep the old badge */ }
    renderRosterGroups();
    const newRow = $(`#rosterGroups .roster-row[data-discord-id="${CSS.escape(discordId)}"]`);
    if (newRow) {
      newRow.classList.add('discipline-open');
      await loadDisciplinePanel(newRow);
    }
  }

  // ---------- vozidla ----------
  let vehiclesCache = null;
  let vehicleFilter = { query: '', kind: '' };
  let vehicleFocusId = null;
  const VEHICLE_KIND_TOPICS = { ambulance: 'equipment/vybaveni-sanitky', qrv: 'equipment/qrv-a-vrtulnik', helicopter: 'equipment/qrv-a-vrtulnik' };
  const VEHICLE_STATUS_CLASS = { active: 'approved', service: 'pending', retired: 'muted' };
  const VEHICLE_SCOPE_LABEL = { person: 'Člověk', department: 'Oddělení', tag: 'Hodnost' };

  async function renderVehicles() {
    document.title = 'Vozidla · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>SLUŽBA</div><h1>Vozidla</h1><p id="vehiclesIntro">Auta, se kterými jezdíš, a kdo za ně odpovídá.</p></header>
      <div id="vehiclesBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    await loadVehicles();
  }

  async function loadVehicles() {
    try {
      const response = await fetch('/api/vehicles', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst vozidla.');
      vehiclesCache = result;
      renderVehiclesBody();
    } catch (error) {
      const body = $('#vehiclesBody');
      if (body) body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
    }
  }

  // the vehicle's own photo, else the shared photo of its type, else none
  function vehicleImageUrl(vehicle) {
    if (vehicle.image) return `/api/vehicles/image?id=${encodeURIComponent(vehicle.id)}&v=${encodeURIComponent(vehicle.image.version)}`;
    const shared = vehiclesCache?.kindImages?.[vehicle.kind];
    return shared ? vehicleKindImageUrl(vehicle.kind, shared) : null;
  }
  const vehicleKindImageUrl = (kind, version) => `/api/vehicles/kind-image?kind=${encodeURIComponent(kind)}&v=${encodeURIComponent(version)}`;

  // One photo per vehicle type (all ambulances…), used where a vehicle has none of its own.
  function openVehicleKindPhotos() {
    const panel = $('#vehicleEditorPanel');
    const { kinds, kindImages = {} } = vehiclesCache;
    const ownCount = (kind) => vehiclesCache.vehicles.filter((vehicle) => vehicle.kind === kind && vehicle.image).length;
    panel.innerHTML = `<section class="vehicle-editor kind-photos">
      <h3>Fotky typů vozidel</h3>
      <p class="edit-note">Jedna fotka pro všechna auta daného typu. Auto s vlastní fotkou si ji nechá — zaškrtni „smazat vlastní fotky“, pokud mají všechna používat tuhle.</p>
      <div class="kind-photo-grid">${Object.entries(kinds).map(([kind, label]) => `
        <div class="kind-photo" data-kind="${escapeHtml(kind)}">
          <div class="vehicle-photo">${kindImages[kind] ? `<img src="${vehicleKindImageUrl(kind, kindImages[kind])}" alt="${escapeHtml(label)}">` : `<span class="vehicle-photo-empty">${icon('car')}<small>Bez fotky</small></span>`}</div>
          <b>${escapeHtml(label)}</b>
          ${ownCount(kind) ? `<label class="kind-photo-clear"><input type="checkbox" data-kind-clear> Smazat vlastní fotky u ${czechCount(ownCount(kind), 'auta', 'aut', 'aut')} tohoto typu</label>` : ''}
          <label class="btn ghost small kind-photo-upload">${kindImages[kind] ? 'Vyměnit fotku' : 'Nahrát fotku'}<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-kind-file></label>
          ${kindImages[kind] ? '<button type="button" class="btn ghost small danger" data-kind-delete>Odebrat</button>' : ''}
        </div>`).join('')}</div>
      <div class="leave-form-actions"><button type="button" class="btn ghost small" id="kindPhotosClose">Zavřít</button></div>
    </section>`;
    $('#kindPhotosClose').onclick = () => { panel.innerHTML = ''; };
    $$('.kind-photo', panel).forEach((box) => {
      const kind = box.dataset.kind;
      $('[data-kind-file]', box).onchange = async (event) => {
        const file = event.target.files[0];
        if (!file) return;
        const form = new FormData();
        form.set('kind', kind);
        form.set('file', file);
        if ($('[data-kind-clear]', box)?.checked) form.set('clearOwn', '1');
        try {
          const response = await fetch('/api/vehicles/kind-image', { method: 'POST', credentials: 'same-origin', body: form });
          const result = await response.json();
          if (!response.ok || !result.ok) throw new Error(result.error || 'Nahrání se nepovedlo.');
          showToast(result.cleared ? `Fotka nahraná, ${czechCount(result.cleared, 'vlastní fotka smazána', 'vlastní fotky smazány', 'vlastních fotek smazáno')}.` : 'Fotka typu nahraná.');
          await loadVehicles();
          openVehicleKindPhotos();
        } catch (error) {
          alert(error.message);
        }
      };
      const remove = $('[data-kind-delete]', box);
      if (remove) remove.onclick = async () => {
        if (!confirm(`Odebrat společnou fotku pro „${kinds[kind]}“? Auta bez vlastní fotky pak budou bez obrázku.`)) return;
        try {
          await postJson('/api/vehicles/kind-image', { kind }, 'DELETE');
          await loadVehicles();
          openVehicleKindPhotos();
        } catch (error) {
          alert(error.message);
        }
      };
    });
  }

  function vehicleCardHtml(vehicle) {
    const { kinds, statuses, canManage } = vehiclesCache;
    const topic = vehicle.topicId ? topicById.get(vehicle.topicId) : null;
    const canNotify = canManage || vehicle.myRole === 'lead';
    return `<article class="vehicle-card ${vehicle.status}" data-vehicle-id="${escapeHtml(vehicle.id)}">
      <div class="vehicle-photo">${vehicleImageUrl(vehicle)
        ? `<img src="${vehicleImageUrl(vehicle)}" alt="${escapeHtml(vehicle.callsign)}${vehicle.model ? ` — ${escapeHtml(vehicle.model)}` : ''}" loading="lazy">`
        : `<span class="vehicle-photo-empty">${icon('car')}<small>${escapeHtml(kinds[vehicle.kind] || '')}</small></span>`}</div>
      <div class="vehicle-body">
        <div class="vehicle-head">
          <span class="callsign">${escapeHtml(vehicle.callsign)}</span>
          <span class="promo-status ${VEHICLE_STATUS_CLASS[vehicle.status] || 'muted'}">${escapeHtml(statuses[vehicle.status] || vehicle.status)}</span>
        </div>
        <h3>${escapeHtml(vehicle.model || kinds[vehicle.kind] || 'Vozidlo')}</h3>
        <p class="vehicle-meta">${[vehicle.plate ? `SPZ <b>${escapeHtml(vehicle.plate)}</b>` : '', escapeHtml(kinds[vehicle.kind] || '')].filter(Boolean).join(' · ')}</p>
        ${vehicle.topicId ? (topic
          ? `<a class="vehicle-topic" href="#topic/${escapeHtml(vehicle.topicId)}">${icon('book')}${escapeHtml(topic.title)} →</a>`
          : `<span class="vehicle-topic muted">${icon('book')}${escapeHtml(vehicle.topicTitle || 'Materiál')}</span>`) : ''}
        <p class="vehicle-leads">${vehicle.leads.length ? `Odpovídá: ${vehicle.leads.map((lead) => escapeHtml(lead.name)).join(', ')}` : '<span class="muted">Nikdo za něj zatím neodpovídá.</span>'}</p>
        ${vehicle.usedBy?.length ? `<div class="vehicle-users"><span>Používají:</span>${vehicle.usedBy.map((item) => `<span class="vehicle-user-chip ${escapeHtml(item.scope)}"${item.title ? ` title="${escapeHtml(item.title)}"` : ''}>${escapeHtml(item.label)}</span>`).join('')}</div>` : ''}
        ${vehicle.note ? `<p class="vehicle-note">${escapeHtml(vehicle.note).replace(/\n/g, '<br>')}</p>` : ''}
        ${vehicle.openDefects?.length ? `<div class="vehicle-defects">
          <b>${icon('bolt')}${vehicle.openDefects.length === 1 ? 'Nahlášená závada' : `Nahlášené závady (${vehicle.openDefects.length})`}</b>
          ${vehicle.openDefects.map((defect) => `<div class="vehicle-defect" data-defect-id="${escapeHtml(defect.id)}">
            <p>${escapeHtml(defect.description)}</p>
            <small>${escapeHtml(defect.reportedBy || 'někdo z posádky')} · ${escapeHtml(formatEditDate(defect.reportedAt))}</small>
            <button type="button" class="btn ghost small" data-defect-fix>Opraveno</button>
          </div>`).join('')}
        </div>` : ''}
        ${vehicle.myRole ? `<p class="vehicle-my-role ${vehicle.myRole}">${vehicle.myRole === 'lead' ? `${icon('star')}Máš ho na starost` : `${icon('clipboard')}Můžeš ho používat`}</p>` : ''}
        <div class="vehicle-actions">
          ${vehicle.myRole || canManage ? '<button type="button" class="btn ghost small" data-vehicle-defect>Nahlásit závadu</button>' : ''}
          ${canNotify ? '<button type="button" class="btn ghost small" data-vehicle-notice>Poslat oznámení</button>' : ''}
          ${vehicle.defectHistory?.length ? `<button type="button" class="btn ghost small" data-vehicle-history>Historie oprav (${vehicle.defectHistory.length})</button>` : ''}
          ${canManage ? `<button type="button" class="btn ghost small" data-vehicle-people>Lidé (${vehicle.assignments.length})</button><button type="button" class="btn ghost small" data-vehicle-edit>Upravit</button><button type="button" class="btn ghost small danger" data-vehicle-delete>Smazat</button>` : ''}
        </div>
        <div class="vehicle-panel" data-vehicle-panel hidden></div>
      </div>
    </article>`;
  }

  function renderVehiclesBody() {
    const body = $('#vehiclesBody');
    if (!body || !vehiclesCache) return;
    const { vehicles, canManage, unassigned, kinds } = vehiclesCache;
    if (canManage) $('#vehiclesIntro').textContent = 'Seznam vozidel EMS a kdo je smí používat. Každý vidí jen auta, ke kterým je přiřazený — osobně, přes oddělení nebo hodnost.';
    const query = vehicleFilter.query.toLocaleLowerCase('cs');
    const shown = vehicles.filter((vehicle) => (!vehicleFilter.kind || vehicle.kind === vehicleFilter.kind)
      && (!query || `${vehicle.callsign} ${vehicle.model} ${vehicle.plate}`.toLocaleLowerCase('cs').includes(query)));
    body.innerHTML = `
      ${canManage && unassigned.length ? `<div class="leave-banner vehicle-unassigned">
        <b>Bez přiděleného auta: ${czechCount(unassigned.length, 'člověk', 'lidé', 'lidí')}</b>
        <div class="vehicle-unassigned-list">${unassigned.map((member) => `<span><em>${escapeHtml(member.callsign)}</em> ${escapeHtml(member.name)}</span>`).join('')}</div>
      </div>` : ''}
      ${canManage ? `<div class="roster-toolbar vehicle-toolbar">
        <label class="roster-search-box"><input type="search" id="vehicleSearch" placeholder="Hledat označení, model nebo SPZ…" value="${escapeHtml(vehicleFilter.query)}"></label>
        <select class="roster-filter-select" id="vehicleKindFilter"><option value="">Všechny typy</option>${Object.entries(kinds).map(([key, label]) => `<option value="${key}"${vehicleFilter.kind === key ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select>
        <button type="button" class="btn ghost" id="vehicleKindPhotosBtn">Fotky typů</button>
        <button type="button" class="btn primary" id="vehicleAddBtn">+ Přidat vozidlo</button>
      </div>
      <div id="vehicleEditorPanel"></div>` : ''}
      ${shown.length
        ? `<div class="vehicle-grid">${shown.map(vehicleCardHtml).join('')}</div>`
        : `<div class="empty-card">${vehicles.length ? 'Nic tomu neodpovídá.' : (canManage ? 'Zatím tu nejsou žádná vozidla — přidej první.' : 'Zatím ti není přiřazené žádné vozidlo. Když ti ho správce přidělí, objeví se tady.')}</div>`}`;

    if (canManage) {
      $('#vehicleSearch').oninput = (event) => { vehicleFilter.query = event.target.value; renderVehicleGridOnly(); };
      $('#vehicleKindFilter').onchange = (event) => { vehicleFilter.kind = event.target.value; renderVehiclesBody(); };
      $('#vehicleAddBtn').onclick = () => openVehicleEditor(null);
      $('#vehicleKindPhotosBtn').onclick = openVehicleKindPhotos;
    }
    bindVehicleCards(body);
    if (vehicleFocusId) {
      const card = $(`.vehicle-card[data-vehicle-id="${CSS.escape(vehicleFocusId)}"]`);
      vehicleFocusId = null;
      if (card) { card.classList.add('focused'); card.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }
  }

  // Re-filter without rebuilding the toolbar, so the search box keeps focus.
  function renderVehicleGridOnly() {
    const query = vehicleFilter.query.toLocaleLowerCase('cs');
    $$('.vehicle-card').forEach((card) => {
      const vehicle = vehiclesCache.vehicles.find((item) => item.id === card.dataset.vehicleId);
      card.hidden = Boolean(query) && !`${vehicle.callsign} ${vehicle.model} ${vehicle.plate}`.toLocaleLowerCase('cs').includes(query);
    });
  }

  function bindVehicleCards(root) {
    $$('.vehicle-card', root).forEach((card) => {
      const vehicle = vehiclesCache.vehicles.find((item) => item.id === card.dataset.vehicleId);
      const panel = $('[data-vehicle-panel]', card);
      const toggle = (kind, render) => {
        if (!panel.hidden && panel.dataset.kind === kind) { panel.hidden = true; return; }
        panel.dataset.kind = kind;
        panel.hidden = false;
        render(panel, vehicle);
      };
      $('[data-vehicle-notice]', card)?.addEventListener('click', () => toggle('notice', renderVehicleNotice));
      $('[data-vehicle-defect]', card)?.addEventListener('click', () => toggle('defect', renderVehicleDefectForm));
      $('[data-vehicle-history]', card)?.addEventListener('click', () => toggle('history', renderVehicleDefectHistory));
      $$('[data-defect-fix]', card).forEach((button) => button.addEventListener('click', () => {
        const row = button.closest('.vehicle-defect');
        if ($('.vehicle-fix-form', row)) return;
        button.hidden = true;
        row.insertAdjacentHTML('beforeend', `<div class="vehicle-fix-form"><input type="text" maxlength="500" placeholder="Co se opravilo (nepovinné)" aria-label="Poznámka k opravě"><button type="button" class="btn primary small" data-fix-confirm>Potvrdit opravu</button></div>`);
        const input = $('input', row);
        input.focus();
        $('[data-fix-confirm]', row).onclick = async (event) => {
          event.currentTarget.disabled = true;
          try {
            const result = await postJson('/api/vehicles/defects/fix', { id: row.dataset.defectId, note: input.value.trim() });
            showToast(result.backInService ? 'Opraveno — vozidlo je zpět v provozu.' : 'Závada označená jako opravená.');
            await loadVehicles();
          } catch (error) {
            alert(error.message);
            event.currentTarget.disabled = false;
          }
        };
      }));
      $('[data-vehicle-people]', card)?.addEventListener('click', () => toggle('people', renderVehiclePeople));
      $('[data-vehicle-edit]', card)?.addEventListener('click', () => openVehicleEditor(vehicle));
      $('[data-vehicle-delete]', card)?.addEventListener('click', async (event) => {
        if (!confirm(`Smazat vozidlo ${vehicle.callsign}? Zmizí i jeho fotka a všechna přiřazení.`)) return;
        event.currentTarget.disabled = true;
        try {
          await postJson('/api/vehicles', { id: vehicle.id }, 'DELETE');
          await loadVehicles();
        } catch (error) {
          alert(error.message);
          event.currentTarget.disabled = false;
        }
      });
    });
  }

  function renderVehicleDefectForm(panel, vehicle) {
    panel.innerHTML = `
      <div class="vehicle-notice">
        <label class="ping-label" for="vehicleDefect-${escapeHtml(vehicle.id)}">Co je s ${escapeHtml(vehicle.callsign)} špatně?</label>
        <textarea id="vehicleDefect-${escapeHtml(vehicle.id)}" maxlength="800" placeholder="Např. nefunguje maják, prázdná kyslíková lahev…"></textarea>
        <div class="vehicle-notice-row"><button type="button" class="btn primary small" data-defect-send>Nahlásit závadu</button></div>
        <small class="edit-note">Vozidlo se přepne na „V servisu“, přiřazení to uvidí na webu a na Discordu se označí údržba. Kdo ho opraví, klikne u závady na „Opraveno“.</small>
      </div>`;
    const textarea = $('textarea', panel);
    textarea.focus();
    $('[data-defect-send]', panel).onclick = async (event) => {
      const button = event.currentTarget;
      const description = textarea.value.trim();
      if (!description) { textarea.focus(); return; }
      button.disabled = true;
      try {
        await postJson('/api/vehicles/defects', { vehicleId: vehicle.id, description });
        showToast('Závada nahlášená.');
        await loadVehicles();
      } catch (error) {
        alert(error.message);
        button.disabled = false;
      }
    };
  }

  function renderVehicleDefectHistory(panel, vehicle) {
    panel.innerHTML = `<div class="vehicle-history">${vehicle.defectHistory.map((defect) => `
      <div class="vehicle-history-item">
        <p>${escapeHtml(defect.description)}</p>
        <small>Nahlásil/a ${escapeHtml(defect.reportedBy || '—')} ${escapeHtml(formatEditDate(defect.reportedAt))} · opravil/a ${escapeHtml(defect.fixedBy || '—')} ${escapeHtml(formatEditDate(defect.fixedAt))}</small>
        ${defect.fixNote ? `<small class="vehicle-fix-note">„${escapeHtml(defect.fixNote)}“</small>` : ''}
      </div>`).join('')}</div>`;
  }

  function renderVehicleNotice(panel, vehicle) {
    const { statuses } = vehiclesCache;
    panel.innerHTML = `
      <div class="vehicle-notice">
        <label class="ping-label" for="vehicleNotice-${escapeHtml(vehicle.id)}">Oznámení všem, kdo mají ${escapeHtml(vehicle.callsign)} přidělené</label>
        <textarea id="vehicleNotice-${escapeHtml(vehicle.id)}" maxlength="500" placeholder="Např. stojí rozbité v garáži, prosím opravte ho."></textarea>
        <div class="vehicle-notice-row">
          <select data-notice-status aria-label="Změnit stav vozidla"><option value="">Stav nechat (${escapeHtml(statuses[vehicle.status])})</option>${Object.entries(statuses).filter(([key]) => key !== vehicle.status).map(([key, label]) => `<option value="${key}">Změnit na: ${escapeHtml(label)}</option>`).join('')}</select>
          <button type="button" class="btn primary small" data-notice-send>Poslat</button>
        </div>
        <small class="edit-note">Přijde jim do zvonku na webu a podle nastavení i na Discord.</small>
      </div>`;
    const textarea = $('textarea', panel);
    textarea.focus();
    $('[data-notice-send]', panel).onclick = async (event) => {
      const button = event.currentTarget;
      const message = textarea.value.trim();
      if (!message) { textarea.focus(); return; }
      button.disabled = true;
      try {
        const result = await postJson('/api/vehicles/notice', { vehicleId: vehicle.id, message, status: $('[data-notice-status]', panel).value });
        showToast(result.recipients ? `Oznámení posláno ${czechCount(result.recipients, 'člověku', 'lidem', 'lidem')}.` : 'Oznámení uloženo — k autu ale zatím nikdo jiný přiřazený není.');
        await loadVehicles();
      } catch (error) {
        alert(error.message);
        button.disabled = false;
      }
    };
  }

  function renderVehiclePeople(panel, vehicle) {
    const { options } = vehiclesCache;
    const refOptions = (scope) => {
      if (scope === 'person') {
        const needsMsu = vehicle.kind === 'qrv';
        return options.members.map((member) => `<option value="${escapeHtml(member.discordId)}"${needsMsu && !member.msu ? ' disabled' : ''}>${escapeHtml(member.callsign)} · ${escapeHtml(member.name)}${needsMsu && !member.msu ? ' — bez MSU' : ''}</option>`).join('');
      }
      if (scope === 'department') return options.departments.map((department) => `<option value="${escapeHtml(department.id)}">${escapeHtml(department.name)}</option>`).join('');
      return options.ranks.map((rank) => `<option value="${escapeHtml(rank.tag)}">${escapeHtml(rank.tag)} — ${escapeHtml(rank.names)}</option>`).join('');
    };
    const sorted = [...vehicle.assignments].sort((a, b) => (b.role === 'lead') - (a.role === 'lead') || a.scope.localeCompare(b.scope) || a.name.localeCompare(b.name, 'cs'));
    panel.innerHTML = `
      <div class="vehicle-people">
        ${sorted.length ? sorted.map((assignment) => `
          <div class="vehicle-person" data-scope="${escapeHtml(assignment.scope)}" data-ref="${escapeHtml(assignment.ref)}">
            <span class="vehicle-scope">${VEHICLE_SCOPE_LABEL[assignment.scope]}</span>
            <span class="vehicle-person-name">${(assignment.scope === 'person' || assignment.scope === 'tag') && assignment.callsign && assignment.callsign !== assignment.name ? `<em>${escapeHtml(assignment.callsign)}</em> ` : ''}${escapeHtml(assignment.name)}</span>
            <span class="vehicle-role ${assignment.role}">${assignment.role === 'lead' ? 'Odpovídá za vůz' : 'Může používat'}</span>
            <button type="button" class="btn ghost small danger" data-unassign>Odebrat</button>
          </div>`).join('') : '<p class="edit-note">Zatím nikdo. Přiřaď lidi jednotlivě, nebo rovnou celé oddělení či hodnost.</p>'}
        <div class="vehicle-assign-form">
          <select data-assign-scope aria-label="Komu přiřadit"><option value="person">Člověk</option><option value="department">Oddělení</option><option value="tag">Hodnost</option></select>
          <select data-assign-ref aria-label="Kdo">${refOptions('person')}</select>
          <select data-assign-role aria-label="Role"><option value="user">Může používat</option><option value="lead">Odpovídá za vůz</option></select>
          <button type="button" class="btn primary small" data-assign-add>Přidat</button>
        </div>
        <small class="edit-note">Oddělení a hodnost platí i pro lidi, kteří do nich přibudou později. Za vůz může odpovídat jen konkrétní člověk.</small>
      </div>`;
    const scopeSelect = $('[data-assign-scope]', panel);
    const roleSelect = $('[data-assign-role]', panel);
    scopeSelect.onchange = () => {
      $('[data-assign-ref]', panel).innerHTML = refOptions(scopeSelect.value);
      roleSelect.hidden = scopeSelect.value !== 'person';
      roleSelect.value = 'user';
    };
    const refresh = async () => {
      await loadVehicles();
      const card = $(`.vehicle-card[data-vehicle-id="${CSS.escape(vehicle.id)}"]`);
      const fresh = vehiclesCache.vehicles.find((item) => item.id === vehicle.id);
      const newPanel = card && $('[data-vehicle-panel]', card);
      if (newPanel && fresh) { newPanel.dataset.kind = 'people'; newPanel.hidden = false; renderVehiclePeople(newPanel, fresh); }
    };
    $('[data-assign-add]', panel).onclick = async (event) => {
      event.currentTarget.disabled = true;
      try {
        await postJson('/api/vehicles/assign', { vehicleId: vehicle.id, scope: scopeSelect.value, ref: $('[data-assign-ref]', panel).value, role: roleSelect.value });
        await refresh();
      } catch (error) {
        alert(error.message);
        event.currentTarget.disabled = false;
      }
    };
    $$('[data-unassign]', panel).forEach((button) => button.onclick = async () => {
      const row = button.closest('.vehicle-person');
      button.disabled = true;
      try {
        await postJson('/api/vehicles/assign', { vehicleId: vehicle.id, scope: row.dataset.scope, ref: row.dataset.ref }, 'DELETE');
        await refresh();
      } catch (error) {
        alert(error.message);
        button.disabled = false;
      }
    });
  }

  function openVehicleEditor(vehicle) {
    const panel = $('#vehicleEditorPanel');
    const { kinds, statuses } = vehiclesCache;
    const topicOptions = categories.map((category) => `<optgroup label="${escapeHtml(category.title)}">${category.topics.map((topic) => `<option value="${escapeHtml(topic.id)}"${vehicle?.topicId === topic.id ? ' selected' : ''}>${escapeHtml(topic.title)}</option>`).join('')}</optgroup>`).join('');
    const initialKind = vehicle?.kind || 'ambulance';
    panel.innerHTML = `
      <div class="promo-form-card vehicle-editor">
        <h2>${vehicle ? `Upravit ${escapeHtml(vehicle.callsign)}` : 'Nové vozidlo'}</h2>
        <div class="vehicle-editor-grid">
          <div class="promo-field"><label for="vehCallsign">Označení</label><input type="text" id="vehCallsign" maxlength="24" placeholder="MED-12" value="${escapeHtml(vehicle?.callsign || '')}"></div>
          <div class="promo-field"><label for="vehModel">Model</label><input type="text" id="vehModel" maxlength="80" placeholder="Ford F-450 Ambulance" value="${escapeHtml(vehicle?.model || '')}"></div>
          <div class="promo-field"><label for="vehPlate">SPZ</label><input type="text" id="vehPlate" maxlength="16" placeholder="5EMS123" value="${escapeHtml(vehicle?.plate || '')}"></div>
          <div class="promo-field"><label for="vehKind">Typ</label><select id="vehKind">${Object.entries(kinds).map(([key, label]) => `<option value="${key}"${initialKind === key ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select></div>
          <div class="promo-field"><label for="vehStatus">Stav</label><select id="vehStatus">${Object.entries(statuses).map(([key, label]) => `<option value="${key}"${(vehicle?.status || 'active') === key ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select></div>
          <div class="promo-field"><label for="vehTopic">Materiál k vozidlu</label><select id="vehTopic"><option value="">— bez odkazu —</option>${topicOptions}</select></div>
        </div>
        <div class="promo-field"><label for="vehNote">Poznámka <span class="optional">(nepovinné)</span></label><textarea id="vehNote" maxlength="2000" placeholder="Např. kde parkuje, na co si dát pozor…">${escapeHtml(vehicle?.note || '')}</textarea></div>
        <div class="promo-field">
          <label for="vehPhoto">Fotka <span class="optional">(PNG/JPEG/WEBP, max 5 MB)</span></label>
          <div class="vehicle-photo-field">
            ${vehicle && vehicleImageUrl(vehicle) ? `<img src="${vehicleImageUrl(vehicle)}" alt="">` : ''}
            <input type="file" id="vehPhoto" accept="image/png,image/jpeg,image/webp">
            ${vehicle?.image ? `<label class="vehicle-photo-remove"><input type="checkbox" id="vehPhotoRemove"> Odebrat vlastní fotku${vehiclesCache.kindImages?.[vehicle.kind] ? ' (použije se fotka typu)' : ''}</label>` : ''}
            ${vehicle && !vehicle.image && vehiclesCache.kindImages?.[vehicle.kind] ? `<small class="edit-note">Teď se používá společná fotka typu „${escapeHtml(vehiclesCache.kinds[vehicle.kind])}“. Vlastní fotku nahraj, jen když má tohle auto vypadat jinak.</small>` : ''}
          </div>
        </div>
        <p class="promo-error" id="vehError" hidden></p>
        <div class="leave-form-actions">
          <button type="button" class="btn primary" id="vehSave">${vehicle ? 'Uložit změny' : 'Přidat vozidlo'}</button>
          <button type="button" class="btn ghost" id="vehCancel">Zrušit</button>
        </div>
      </div>`;
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('#vehCallsign').focus();
    if (!vehicle) $('#vehTopic').value = VEHICLE_KIND_TOPICS[initialKind] && topicById.has(VEHICLE_KIND_TOPICS[initialKind]) ? VEHICLE_KIND_TOPICS[initialKind] : '';
    let topicTouched = Boolean(vehicle?.topicId);
    $('#vehTopic').onchange = () => { topicTouched = true; };
    $('#vehKind').onchange = () => {
      const suggested = VEHICLE_KIND_TOPICS[$('#vehKind').value];
      if (!topicTouched) $('#vehTopic').value = suggested && topicById.has(suggested) ? suggested : '';
    };
    $('#vehCancel').onclick = () => { panel.innerHTML = ''; };
    $('#vehSave').onclick = async () => {
      const errorBox = $('#vehError');
      errorBox.hidden = true;
      const button = $('#vehSave');
      button.disabled = true;
      const topicId = $('#vehTopic').value;
      try {
        const result = await postJson('/api/vehicles', {
          id: vehicle?.id,
          callsign: $('#vehCallsign').value.trim(),
          model: $('#vehModel').value.trim(),
          plate: $('#vehPlate').value.trim(),
          kind: $('#vehKind').value,
          status: $('#vehStatus').value,
          topicId,
          topicTitle: topicId ? topicById.get(topicId)?.title || '' : '',
          note: $('#vehNote').value.trim(),
        });
        const file = $('#vehPhoto').files[0];
        if (file) {
          const form = new FormData();
          form.set('vehicleId', result.id);
          form.set('file', file);
          const response = await fetch('/api/vehicles/image', { method: 'POST', credentials: 'same-origin', body: form });
          const uploaded = await response.json();
          if (!response.ok || !uploaded.ok) throw new Error(`Vozidlo je uložené, ale fotka ne: ${uploaded.error || 'nahrání selhalo.'}`);
        } else if ($('#vehPhotoRemove')?.checked) {
          await postJson('/api/vehicles/image', { vehicleId: result.id }, 'DELETE');
        }
        panel.innerHTML = '';
        await loadVehicles();
        showToast(vehicle ? 'Vozidlo upravené.' : 'Vozidlo přidané. Teď mu přiřaď lidi tlačítkem „Lidé“.');
      } catch (error) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
        button.disabled = false;
      }
    };
  }

  // ---------- Moje: one page that branches into the personal sub-pages ----------
  const MY_SUBPAGES = new Set(['bookmarks', 'notes', 'mytests', 'myactivity', 'leave', 'mybonuses']);

  async function renderMe() {
    document.title = 'Moje · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>MOJE</div><h1>Můj profil</h1><p>Všechno o tobě na jednom místě — a odkazy dál na uložené, poznámky, testy a omluvenky.</p></header>
      <div id="meBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    let me;
    try {
      const response = await fetch('/api/me', { credentials: 'same-origin', cache: 'no-store' });
      me = await response.json();
      if (!response.ok || !me.ok) throw new Error(me.error || 'Nepodařilo se načíst profil.');
    } catch (error) {
      $('#meBody').innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const body = $('#meBody');
    if (!body) return;
    const profile = me.profile;
    const initials = (profile?.fullName || state.displayName || '?').split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
    const tenure = formatTenure(profile?.joinedAt);
    const readCount = topics.filter((topic) => !topic.reference && state.read.has(topic.id)).length;
    const noteCount = Object.keys(state.notes || {}).length;
    const promotionText = !me.promotion ? 'Zatím žádná žádost'
      : me.promotion.status === 'pending' ? `Probíhá hlasování → ${me.promotion.desiredPosition}`
        : me.promotion.status === 'approved' && !me.promotion.executedAt ? `Schváleno, čeká na provedení → ${me.promotion.desiredPosition}`
          : me.promotion.status === 'approved' ? `Naposledy povýšen/a na ${me.promotion.desiredPosition}`
            : `Poslední žádost zamítnuta (${me.promotion.desiredPosition})`;
    const tiles = [
      { href: '#vehicles', icon: 'car', title: 'Moje vozidla', text: me.vehicles.length ? me.vehicles.map((vehicle) => `${vehicle.callsign}${vehicle.myRole === 'lead' ? ' ★' : ''}${vehicle.openDefects ? ' ⚠' : ''}`).join(', ') : 'Žádné přidělené', alert: me.vehicles.some((vehicle) => vehicle.openDefects) },
      { href: '#leave', icon: 'clock', title: 'Omluvenky', text: me.leave.active ? `Omluvenka do ${czDay(me.leave.active.endsOn)}` : me.leave.next ? `Naplánovaná od ${czDay(me.leave.next.startsOn)}` : 'Nic naplánovaného' },
      { href: me.events[0] ? `#calendar/${me.events[0].id}` : '#calendar', icon: 'calendar', title: 'Moje akce', text: me.events[0] ? `${eventWhen(me.events[0].startsAt)} · ${me.events[0].title}` : 'Nikam nejsi přihlášený/á' },
      { href: '#promotions', icon: 'rankup', title: 'Povýšení', text: promotionText },
      { href: '#msu', icon: 'gauge', title: 'MSU certifikace', text: me.msu?.certified ? `Certifikace od ${czDay(me.msu.certifiedAt.slice(0, 10))} — smíš řídit QRV` : me.msu?.pending ? 'Žádost o zkoušku čeká na termín' : me.msu?.revoked ? 'Certifikace odebrána' : 'Nemáš — QRV zatím řídit nesmíš' },
      { href: '#inbox', icon: 'mail', title: 'Zpráva vedení', alert: Boolean(me.inbox?.unread), text: me.inbox?.unread ? `Vedení ti odpovědělo (${me.inbox.unread})` : me.inbox?.open ? czechCount(me.inbox.open, 'otevřená konverzace', 'otevřené konverzace', 'otevřených konverzací') : 'Žádná otevřená konverzace' },
      { href: '#mytests', icon: 'clipboard', title: 'Moje testy', text: me.tests.inProgress ? 'Máš rozpracovaný test' : me.tests.total ? `${czechCount(me.tests.total, 'test', 'testy', 'testů')}${me.tests.lastGrade ? ` · poslední známka ${me.tests.lastGrade}` : ''}` : 'Zatím žádné', alert: me.tests.inProgress },
      { href: '#bookmarks', icon: 'star', title: 'Uložené', text: state.bookmarks.size ? czechCount(state.bookmarks.size, 'uložené téma', 'uložená témata', 'uložených témat') : 'Nic uloženého' },
      { href: '#notes', icon: 'note', title: 'Poznámky a zvýraznění', text: noteCount ? czechCount(noteCount, 'poznámka', 'poznámky', 'poznámek') : 'Žádné poznámky' },
      { href: '#mybonuses', icon: 'dollar', title: 'Moje prémie', text: !me.bonuses?.total ? 'Zatím žádná prémie' : me.bonuses.unpaid ? `Čeká na vyplacení ${formatDollars(me.bonuses.unpaid)}` : `${czechCount(me.bonuses.total, 'prémie', 'prémie', 'prémií')}, vše vyplacené` },
      { href: '#badges', icon: 'award', title: 'Odznaky', text: 'Tvoje odznaky a série' },
      { href: '#myactivity', icon: 'book', title: 'Moje historie', text: `Přečteno ${czechCount(readCount, 'téma', 'témata', 'témat')}` },
    ];
    body.innerHTML = `
      <section class="me-card">
        <div class="me-avatar" aria-hidden="true">${state.avatarUrl ? `<img src="${escapeHtml(state.avatarUrl)}" alt="">` : escapeHtml(initials)}</div>
        <div class="me-main">
          <div class="me-name-row">
            <h2>${escapeHtml(profile?.fullName || state.displayName || '')}</h2>
            ${profile ? `<span class="callsign">${escapeHtml(profile.callsign)}</span>` : ''}
            ${me.leave.active ? `<span class="absent-pill">Omluvenka do ${escapeHtml(czDay(me.leave.active.endsOn))}</span>` : '<span class="me-available">K dispozici</span>'}
          </div>
          <p class="me-meta">${[profile?.positionName, tenure ? `u EMS ${tenure}` : '', profile?.phone ? `tel. ${profile.phone}` : ''].filter(Boolean).map(escapeHtml).join(' · ')}</p>
          ${me.attendance && (me.attendance.present + me.attendance.excused + me.attendance.absent) ? `<p class="me-attendance">Povinné akce (90 dní): <b>${me.attendance.present}× přítomen/a</b>${me.attendance.excused ? ` · ${me.attendance.excused}× omluven/a` : ''}${me.attendance.absent ? ` · <span class="bad">${me.attendance.absent}× neomluveně</span>` : ''}</p>` : ''}
          ${me.departments.length ? `<div class="dept-tags">${me.departments.map((department) => `<a class="dept-tag${department.isChief ? ' is-chief' : ''}" href="#department/${escapeHtml(department.id)}">${department.isChief ? `👑 Chief of ${escapeHtml(department.name)}` : escapeHtml(department.name)}</a>`).join('')}</div>` : ''}
        </div>
      </section>
      <div class="me-tiles">
        ${tiles.map((tile) => `<a class="me-tile${tile.alert ? ' alert' : ''}" href="${tile.href}">
          <span class="me-tile-icon">${icon(tile.icon)}</span>
          <span class="me-tile-text"><b>${escapeHtml(tile.title)}</b><small>${escapeHtml(tile.text)}</small></span>
          <span class="me-tile-arrow" aria-hidden="true">→</span>
        </a>`).join('')}
      </div>`;
  }

  // ---------- Administrace → Přihlášení ----------
  function renderSessionsAdmin() {
    $('#adminList').innerHTML = `
      <div class="sessions-admin">
        <ul class="edit-note-list">
          <li><b>Přihlášení vydrží 7 dní</b> od poslední návštěvy. Kdo web týden neotevře, přihlásí se znovu přes Discord.</li>
          <li><b>Role se kontrolují každé 2 hodiny.</b> Když někomu na Discordu seberete roli pro přístup, web ho nejpozději do 2 hodin pustí ven.</li>
          <li><b>Odhlásit všechny</b> použij, když máš podezření, že se někdo dostal k cizímu účtu. Každý (kromě tebe) se pak musí znovu přihlásit přes Discord. Nic se tím nesmaže.</li>
        </ul>
        <div class="sessions-danger">
          <div><b>Odhlásit všechny</b><span>Platí okamžitě pro všechna zařízení. Rozepsaný text v prohlížečích lidem zůstane.</span></div>
          <button type="button" class="btn danger" id="logoutAllBtn">Odhlásit všechny</button>
        </div>
      </div>`;
    $('#logoutAllBtn').onclick = async (event) => {
      if (!confirm('Opravdu odhlásit všechny? Každý se bude muset znovu přihlásit přes Discord.')) return;
      const button = event.currentTarget;
      button.disabled = true;
      try {
        await postJson('/api/admin/sessions/logout-all', {});
        showToast('Všichni jsou odhlášení. Ty zůstáváš přihlášený/á.');
      } catch (error) {
        alert(error.message);
      } finally {
        button.disabled = false;
      }
    };
  }

  // ---------- Administrace → Zálohy ----------
  async function renderBackupsAdmin() {
    const list = $('#adminList');
    let result;
    try {
      const response = await fetch('/api/admin/backups', { credentials: 'same-origin', cache: 'no-store' });
      result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst zálohy.');
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const sizeText = (bytes) => (bytes === null ? '—' : bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} kB`);
    const latest = result.backups[0];
    list.innerHTML = `
      <div class="backups">
        ${!latest ? '<div class="leave-banner"><b>Zatím tu žádná záloha není.</b><span>První se udělá dnes v noci (mezi 2:00 a 5:00).</span></div>'
          : latest.complete ? `<div class="leave-banner ok"><b>Poslední záloha: ${escapeHtml(czDay(latest.date))} — v pořádku.</b><span>${latest.tables} tabulek, ${sizeText(latest.bytes)}.</span></div>`
            : `<div class="leave-banner warn"><b>Poslední záloha (${escapeHtml(czDay(latest.date))}) není kompletní.</b><span>${latest.missing ? `Chybí: ${escapeHtml(latest.missing.join(', '))}` : 'Ještě neproběhla celá.'}</span></div>`}
        <ul class="edit-note-list">
          <li><b>Každou noc mezi 2:00 a 5:00</b> se celá databáze uloží do úložiště souborů. Drží se posledních ${result.keepDays} dní, starší se mažou samy.</li>
          <li><b>Cloudflare</b> má navíc vlastní historii databáze za posledních 7 dní.</li>
          <li><b>Fotky a přílohy</b> leží v úložišti souborů trvale, zálohovat je není potřeba.</li>
        </ul>
        <div class="backup-list">
          ${result.backups.map((backup) => `
            <div class="backup-row">
              <span class="backup-date">${escapeHtml(czDay(backup.date))} ${escapeHtml(backup.date.slice(0, 4))}</span>
              <span class="promo-status ${backup.complete ? 'approved' : 'pending'}">${backup.complete ? 'Kompletní' : 'Neúplná'}</span>
              <span class="backup-size">${backup.tables ?? '—'} tabulek · ${sizeText(backup.bytes)}</span>
              <a class="btn ghost small" href="/api/admin/backups/download?date=${encodeURIComponent(backup.date)}" download>Stáhnout</a>
            </div>`).join('')}
        </div>
        <p class="edit-note">Obnovu ze zálohy dělá správce webu: stažený soubor se převede skriptem <code>scripts/restore-backup.mjs</code> na SQL a nahraje do databáze — jde obnovit i jen vybrané tabulky.</p>
      </div>`;
  }

  // ---------- changelog ("Co je nového") ----------
  // ---------- Interní předpisy ----------
  // Chapters of the SAMS internal rules. Super admins write and reorder them
  // right here; everyone else reads. Text is markdown via the rich editor.
  let rulesCache = null;
  let rulesEditing = null; // chapter id, 'new' or null
  // site-wide rules, or a department's own rules (Předpisy oddělení) drawn into its page
  let rulesScope = { departmentId: null, reload: () => renderRules() };
  const rulesUrl = (path = '') => `/api/rules${path}${rulesScope.departmentId ? `?departmentId=${encodeURIComponent(rulesScope.departmentId)}` : ''}`;
  const rulesPayload = (payload) => (rulesScope.departmentId ? { ...payload, departmentId: rulesScope.departmentId } : payload);

  async function renderRules() {
    rulesScope = { departmentId: null, reload: () => renderRules() };
    document.title = 'Interní předpisy · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>TÝM</div><h1>Interní předpisy</h1><p>Pravidla, povinnosti a práva zaměstnanců San Andreas Medical Services.</p><p class="special-note">Předpisy vydává vedení nemocnice. Platí vždy v souladu se zákoníkem státu San Andreas.</p></header>
      <div id="rulesBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    scrollTo({ top: 0, behavior: 'smooth' });
    try {
      await loadRulesInto();
      drawRules();
    } catch (error) {
      $('#rulesBody').innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
    }
  }

  async function loadRulesInto() {
    const response = await fetch(rulesUrl(), { credentials: 'same-origin', cache: 'no-store' });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'Předpisy se nepodařilo načíst.');
    rulesCache = result;
  }

  function rulesEditorHtml(section) {
    return `<div class="content-editor rules-editor" data-rules-editor="${escapeHtml(section?.id || 'new')}">
      <div class="content-editor-head"><b>${section ? 'Upravit kapitolu' : 'Nová kapitola'}</b></div>
      <input type="text" class="content-editor-title" id="rulesTitle" maxlength="160" placeholder="Název kapitoly, např. Povinnosti zaměstnance" value="${escapeHtml(section?.title || '')}">
      <textarea class="content-editor-text" id="rulesText" spellcheck="true" lang="cs" aria-label="Text kapitoly">${escapeHtml(section?.content || '')}</textarea>
      ${rulesScope.departmentId && departmentPageCache?.id === rulesScope.departmentId ? deptVisibilityHtml(section ? section.visibleRanks : null) : ''}
      <p class="content-editor-error" role="alert" hidden></p>
      <div class="content-editor-actions">
        <button class="btn primary small" type="button" data-rules-save>${section ? 'Uložit změny' : 'Přidat kapitolu'}</button>
        <button class="btn ghost small" type="button" data-rules-cancel>Zrušit</button>
      </div>
    </div>`;
  }

  function drawRules() {
    const body = $('#rulesBody');
    if (!body || !rulesCache) return;
    const { sections, canEdit, latest: revision, unpublishedChanges, myAck, acks } = rulesCache;
    const dept = Boolean(rulesScope.departmentId);
    const last = sections.reduce((latest, section) => (!latest || section.updatedAt > latest.updatedAt ? section : latest), null);
    const versionHtml = `
      ${revision ? `<div class="rules-version">
        <div><b>Platná verze z ${escapeHtml(formatEditDate(revision.publishedAt))}</b>${revision.publishedBy ? ` <small>· zveřejnil/a ${escapeHtml(revision.publishedBy)}</small>` : ''}<p>${escapeHtml(revision.summary)}</p></div>
        ${myAck ? `<span class="rules-acked">✓ Potvrzeno ${escapeHtml(formatEditDate(myAck))}</span>` : dept ? '<button type="button" class="btn primary small" data-rules-ack>Přečetl/a jsem a potvrzuji</button>' : ''}
      </div>` : ''}
      ${canEdit && acks ? `<details class="rules-acks"><summary>Potvrdilo <b>${acks.confirmed} z ${acks.total}</b> ${dept ? 'členů oddělení' : 'aktivních členů'}${acks.pending.length ? ` · čeká ${acks.pending.length}` : ' · všichni ✓'}</summary>${acks.pending.length ? `<ul>${acks.pending.map((name) => `<li>${escapeHtml(name)}</li>`).join('')}</ul>` : ''}</details>` : ''}
      ${canEdit && sections.length && (unpublishedChanges || !revision) ? `<div class="rules-publish">
        <div><b>${revision ? 'V předpisech jsou změny, které ještě nejsou zveřejněné.' : 'Předpisy zatím nejsou zveřejněné.'}</b><span>Úpravy vidí všichni hned, ale potvrdit je musí až po zveřejnění nové verze. ${dept ? 'Po zveřejnění se členům oddělení ukáže lišta, dokud předpisy nepotvrdí, a přijde jim zpráva na Discord.' : 'Zveřejnění web všem zamkne, dokud si předpisy nepřečtou a nepotvrdí.'} Drobné opravy (překlepy) zveřejňovat nemusíš.</span></div>
        <button type="button" class="btn primary small" data-rules-publish>Zveřejnit novou verzi</button>
      </div>` : ''}
      <div id="rulesPublishPanel"></div>`;
    body.innerHTML = `${versionHtml}
      ${canEdit ? `<div class="rules-toolbar">${rulesEditing === 'new' ? '' : '<button type="button" class="btn ghost" data-rules-new>+ Nová kapitola</button>'}<small>${dept ? 'Předpisy oddělení upravuje jeho Chief.' : 'Předpisy upravují správci.'} Každá změna se zapíše do logu aktivity.</small></div>` : ''}
      ${rulesEditing === 'new' ? rulesEditorHtml(null) : ''}
      ${sections.length ? `
        ${sections.length > 1 ? `<nav class="rules-toc" aria-label="Obsah předpisů"><b>Obsah</b><ol>${sections.map((section) => `<li><a href="#rules" data-rules-jump="${escapeHtml(section.id)}">${escapeHtml(section.title)}</a></li>`).join('')}</ol></nav>` : ''}
        <div class="rules-list">${sections.map((section, index) => (rulesEditing === section.id ? rulesEditorHtml(section) : `
          <article class="rules-section" id="rules-${escapeHtml(section.id)}">
            <div class="rules-section-head">
              <h2><span>${index + 1}.</span> ${escapeHtml(section.title)}${dept && canEdit && departmentPageCache?.id === rulesScope.departmentId ? ` ${deptLimitedChip(section.visibleRanks)}` : ''}</h2>
              ${canEdit ? `<div class="rules-tools">
                <button type="button" class="btn ghost small" data-rules-move="${escapeHtml(section.id)}" data-dir="-1"${index === 0 ? ' disabled' : ''} aria-label="Posunout výš">↑</button>
                <button type="button" class="btn ghost small" data-rules-move="${escapeHtml(section.id)}" data-dir="1"${index === sections.length - 1 ? ' disabled' : ''} aria-label="Posunout níž">↓</button>
                <button type="button" class="btn ghost small" data-rules-edit="${escapeHtml(section.id)}">Upravit</button>
                <button type="button" class="btn ghost small danger" data-rules-delete="${escapeHtml(section.id)}">Smazat</button>
              </div>` : ''}
            </div>
            <div class="rules-text">${section.content ? markdownToHtml(section.content, `rules-${section.id}`) : '<p class="exp-muted">Kapitola je zatím prázdná.</p>'}</div>
          </article>`)).join('')}</div>
        ${last ? `<p class="rules-updated">Naposledy upraveno ${escapeHtml(formatEditDate(last.updatedAt))}${last.updatedBy ? ` · ${escapeHtml(last.updatedBy)}` : ''}</p>` : ''}`
        : (rulesEditing === 'new' ? '' : `<div class="empty-card">${canEdit ? 'Zatím tu není žádná kapitola. Přidej první tlačítkem „+ Nová kapitola“.' : dept ? 'Oddělení zatím nemá vlastní předpisy.' : 'Interní předpisy se připravují. Jakmile je vedení zveřejní, najdeš je tady.'}</div>`)}`;

    const editor = $('[data-rules-editor]', body);
    if (editor) {
      enhanceMarkdownEditor(editor);
      bindDeptVisibility(editor);
      $('#rulesTitle').focus();
      $('[data-rules-cancel]', editor).onclick = () => { rulesEditing = null; drawRules(); };
      $('[data-rules-save]', editor).onclick = async (event) => {
        const button = event.currentTarget;
        const errorBox = $('.content-editor-error', editor);
        errorBox.hidden = true;
        button.disabled = true;
        try {
          const id = editor.dataset.rulesEditor === 'new' ? undefined : editor.dataset.rulesEditor;
          const visibleRanks = readDeptVisibility(editor);
          await postJson('/api/rules', rulesPayload({ id, title: $('#rulesTitle').value, content: $('#rulesText').value, ...(visibleRanks ? { visibleRanks } : {}) }));
          showToast(id ? 'Kapitola uložena.' : 'Kapitola přidána.');
          rulesEditing = null;
          rulesScope.reload();
        } catch (error) {
          errorBox.textContent = error.message;
          errorBox.hidden = false;
          button.disabled = false;
        }
      };
    }
    $('[data-rules-new]', body)?.addEventListener('click', () => { rulesEditing = 'new'; drawRules(); });
    $('[data-rules-publish]', body)?.addEventListener('click', () => {
      const panel = $('#rulesPublishPanel');
      if (panel.innerHTML) return;
      panel.innerHTML = `<div class="content-editor rules-publish-form">
        <div class="content-editor-head"><b>Zveřejnit novou verzi předpisů</b></div>
        <label class="rules-publish-label" for="rulesSummary">Co se změnilo (${dept ? 'uvidí to členové oddělení v liště a na Discordu' : 'uvidí to každý na zamykací obrazovce'})</label>
        <textarea id="rulesSummary" rows="3" maxlength="1000" placeholder="např. Doplněna povinnost vypínat GPS při přestávce; upraven dress code na sále."></textarea>
        <p class="content-editor-error" role="alert" hidden></p>
        <div class="content-editor-actions">
          <button type="button" class="btn primary small" data-publish-confirm>Zveřejnit a vyžádat potvrzení</button>
          <button type="button" class="btn ghost small" data-publish-cancel>Zrušit</button>
        </div>
      </div>`;
      bindDraft($('#rulesSummary'), `rules:publish-summary${dept ? `:${rulesScope.departmentId}` : ''}`);
      $('#rulesSummary').focus();
      $('[data-publish-cancel]', panel).onclick = () => { panel.innerHTML = ''; };
      $('[data-publish-confirm]', panel).onclick = async (event) => {
        const button = event.currentTarget;
        const errorBox = $('.content-editor-error', panel);
        if (!confirm(dept ? 'Zveřejnit novou verzi? Členové oddělení ji budou muset potvrdit.' : 'Zveřejnit novou verzi? Všem členům se web zamkne, dokud předpisy nepotvrdí.')) return;
        button.disabled = true;
        try {
          await postJson('/api/rules/publish', rulesPayload({ summary: $('#rulesSummary').value }));
          showToast('Nová verze zveřejněna. Členové ji musí potvrdit.');
          rulesScope.reload();
        } catch (error) {
          errorBox.textContent = error.message;
          errorBox.hidden = false;
          button.disabled = false;
        }
      };
    });
    $$('[data-rules-edit]', body).forEach((button) => button.onclick = () => {
      rulesEditing = button.dataset.rulesEdit;
      drawRules();
      $('[data-rules-editor]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $$('[data-rules-move]', body).forEach((button) => button.onclick = async () => {
      try {
        await postJson('/api/rules/move', rulesPayload({ id: button.dataset.rulesMove, direction: Number(button.dataset.dir) }));
        rulesScope.reload();
      } catch (error) {
        alert(error.message);
      }
    });
    $$('[data-rules-delete]', body).forEach((button) => button.onclick = async () => {
      const section = rulesCache.sections.find((item) => item.id === button.dataset.rulesDelete);
      if (!confirm(`Smazat kapitolu „${section.title}“ i s jejím textem? Nejde to vzít zpátky.`)) return;
      try {
        await postJson('/api/rules', rulesPayload({ id: section.id }), 'DELETE');
        showToast('Kapitola smazána.');
        rulesScope.reload();
      } catch (error) {
        alert(error.message);
      }
    });
    $('[data-rules-ack]', body)?.addEventListener('click', async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        await postJson('/api/rules/ack', rulesPayload({ revisionId: revision.id }));
        showToast('Předpisy potvrzeny.');
        loadPendingAcks();
        rulesScope.reload();
      } catch (error) { alert(error.message); button.disabled = false; }
    });
    $$('[data-rules-jump]', body).forEach((link) => link.onclick = (event) => {
      event.preventDefault();
      $(`#rules-${CSS.escape(link.dataset.rulesJump)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  let changelogCache = null;

  async function renderChangelog() {
    document.title = 'Co je nového · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>OSTATNÍ</div><h1>Co je nového</h1><p>Přehled nových materiálů a funkcí na webu.</p></header>
      <div id="changelogBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const response = await fetch('/api/changelog', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst novinky.');
      changelogCache = result;
      renderChangelogBody();
    } catch (error) {
      $('#changelogBody').innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst novinky.')}</div>`;
    }
  }

  function changelogEntryHtml(entry, canManage) {
    return `<article class="changelog-entry" data-entry-id="${escapeHtml(entry.id)}">
      <div class="changelog-entry-head">
        <div><h2>${escapeHtml(entry.title)}</h2><small>${escapeHtml(formatEditDate(entry.at))}${entry.by ? ` · ${escapeHtml(entry.by)}` : ''}</small></div>
        ${canManage ? `<button type="button" class="btn ghost small danger" data-changelog-delete="${escapeHtml(entry.id)}">Smazat</button>` : ''}
      </div>
      <div class="changelog-entry-body">${markdownToHtml(entry.body, `changelog-${entry.id}`)}</div>
    </article>`;
  }

  function renderChangelogBody() {
    const container = $('#changelogBody');
    if (!container || !changelogCache) return;
    const { entries, canManage } = changelogCache;
    container.innerHTML = `
      ${canManage ? '<button type="button" class="btn ghost" id="changelogAddBtn">+ Nový záznam</button>' : ''}
      <div id="changelogAddPanel"></div>
      <div class="changelog-list">
        ${entries.map((entry) => changelogEntryHtml(entry, canManage)).join('') || '<div class="empty-card">Zatím tu nic není.</div>'}
      </div>`;
    $$('[data-changelog-delete]', container).forEach((button) => button.onclick = () => deleteChangelogEntryFor(button.dataset.changelogDelete));
    if (canManage) $('#changelogAddBtn').onclick = openChangelogEditor;
  }

  function openChangelogEditor() {
    if ($('.content-editor')) return;
    const anchor = $('#changelogAddPanel');
    if (!anchor) return;
    const editor = document.createElement('div');
    editor.className = 'content-editor changelog-editor';
    editor.innerHTML = `
      <div class="content-editor-head">
        <b>Nový záznam</b>
      </div>
      <input type="text" class="content-editor-title" placeholder="Nadpis" maxlength="140">
      <textarea class="content-editor-text" spellcheck="true" lang="cs" aria-label="Text záznamu"></textarea>
      <div class="content-editor-preview" hidden></div>
      <div data-ping-host></div>
      <p class="content-editor-error" role="alert" hidden></p>
      <div class="content-editor-actions">
        <button class="btn primary small" type="button" data-ce="save">Zveřejnit</button>
        <button class="btn ghost small" type="button" data-ce="preview">Náhled</button>
        <button class="btn ghost small" type="button" data-ce="cancel">Zrušit</button>
      </div>`;
    anchor.appendChild(editor);
    enhanceMarkdownEditor(editor);

    const titleInput = $('.content-editor-title', editor);
    const textarea = $('.content-editor-text', editor);
    const discordPing = mountDiscordPing($('[data-ping-host]', editor), 'changelog_created', {
      preview: () => `Co je nového: ${titleInput.value.trim() || 'nadpis'}`,
    });
    titleInput.addEventListener('input', () => discordPing.refresh());
    const preview = $('.content-editor-preview', editor);
    const errorBox = $('.content-editor-error', editor);
    const buttons = $$('[data-ce]', editor);
    const autosize = () => { textarea.style.height = 'auto'; textarea.style.height = `${Math.min(textarea.scrollHeight + 4, Math.round(window.innerHeight * 0.7))}px`; };
    autosize();
    textarea.addEventListener('input', autosize);
    titleInput.focus();

    const setBusy = (busy) => buttons.forEach((button) => { button.disabled = busy; });
    const showError = (text) => { errorBox.textContent = text; errorBox.hidden = !text; };
    const close = () => editor.remove();

    $('[data-ce="save"]', editor).onclick = async () => {
      showError('');
      const title = titleInput.value.trim();
      const body = textarea.value.trim();
      if (!title || !body) { showError('Vyplň nadpis i text.'); return; }
      setBusy(true);
      try {
        const response = await fetch('/api/changelog', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, body, discordPing: discordPing.value() }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Zveřejnění se nepovedlo.');
        close();
        await renderChangelog();
      } catch (error) {
        showError(error.message);
        setBusy(false);
      }
    };
    $('[data-ce="cancel"]', editor).onclick = () => {
      if ((titleInput.value.trim() || textarea.value.trim()) && !confirm('Zahodit rozepsaný záznam?')) return;
      close();
    };
    $('[data-ce="preview"]', editor).onclick = () => {
      preview.hidden = !preview.hidden;
      if (!preview.hidden) preview.innerHTML = markdownToHtml(textarea.value, 'changelog-preview');
    };
    textarea.addEventListener('input', () => { if (!preview.hidden) preview.innerHTML = markdownToHtml(textarea.value, 'changelog-preview'); });
  }

  async function deleteChangelogEntryFor(id) {
    if (!confirm('Smazat tenhle záznam? Nejde to vzít zpátky.')) return;
    try {
      const response = await fetch('/api/changelog', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Smazání se nepovedlo.');
      await renderChangelog();
    } catch (error) {
      alert(error.message || 'Smazání se nepovedlo.');
    }
  }

  // ---------- ceník a kalkulačka faktury ----------
  // The price list (sections → items at a fixed price in whole dollars) is
  // edited in Administrace → Ceník; everyone uses it here to add up an
  // invoice: quantities, a % discount, and a copy-as-text button.
  const formatDollars = (value) => `$${Math.round(value).toLocaleString('cs-CZ')}`;
  let pricingCache = null;
  // Kept while moving around the site, so a half-made invoice isn't lost.
  const invoiceDraft = { qty: new Map(), discount: 0, patient: '', search: '' };

  async function loadPricing() {
    const response = await fetch('/api/pricing', { credentials: 'same-origin', cache: 'no-store' });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst ceník.');
    pricingCache = result;
    return result;
  }

  async function renderPricing() {
    document.title = 'Ceník a faktura · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>SLUŽBA</div><h1>Ceník a faktura</h1><p>Vyber úkony, které jsi pacientovi poskytl/a, a kalkulačka spočítá, kolik zaplatí.</p></header>
      <div id="pricingBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    try {
      await loadPricing();
    } catch (error) {
      $('#pricingBody').innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    renderPricingBody();
  }

  function renderPricingBody() {
    const body = $('#pricingBody');
    if (!body || !pricingCache) return;
    const { sections, canManage } = pricingCache;
    const known = new Set(sections.flatMap((section) => section.items.map((item) => item.id)));
    [...invoiceDraft.qty.keys()].forEach((id) => { if (!known.has(id)) invoiceDraft.qty.delete(id); });
    if (!sections.some((section) => section.items.length)) {
      body.innerHTML = `<div class="empty-card">Ceník je zatím prázdný.${canManage ? ' Úkony a jejich ceny přidáš v <a href="#admin/pricing">Administrace → Ceník</a>.' : ''}</div>`;
      return;
    }
    body.innerHTML = `
      <div class="pricing-layout">
        <div class="pricing-list">
          <div class="pricing-toolbar">
            <input type="search" class="admin-search" id="pricingSearch" placeholder="Hledat úkon…" value="${escapeHtml(invoiceDraft.search)}">
            ${canManage ? '<a class="btn ghost small" href="#admin/pricing">Upravit ceník</a>' : ''}
          </div>
          ${sections.filter((section) => section.items.length).map((section) => `
            <section class="pricing-section" data-price-section>
              <h2>${escapeHtml(section.name)}</h2>
              ${section.items.map((item) => `
                <div class="pricing-item" data-price-item="${escapeHtml(item.id)}" data-search="${escapeHtml(normalize(`${section.name} ${item.name} ${item.note}`))}">
                  <div class="pricing-item-copy"><b>${escapeHtml(item.name)}</b>${item.note ? `<small>${escapeHtml(item.note)}</small>` : ''}</div>
                  <span class="pricing-item-price">${formatDollars(item.price)}</span>
                  <div class="qty-stepper" role="group" aria-label="Počet: ${escapeHtml(item.name)}">
                    <button type="button" data-qty="-1" aria-label="Ubrat">−</button>
                    <input type="text" inputmode="numeric" maxlength="3" value="${invoiceDraft.qty.get(item.id) || 0}" data-qty-input aria-label="Počet">
                    <button type="button" data-qty="1" aria-label="Přidat">+</button>
                  </div>
                </div>`).join('')}
            </section>`).join('')}
          <p class="edit-note pricing-empty-search" hidden>Nic neodpovídá hledání.</p>
        </div>
        <aside class="invoice-card" aria-label="Faktura">
          <h2>Faktura</h2>
          <label class="invoice-field"><span>Pacient (nepovinné)</span><input type="text" id="invoicePatient" maxlength="80" value="${escapeHtml(invoiceDraft.patient)}" placeholder="Jméno pacienta"></label>
          <div id="invoiceLines"></div>
          <div class="invoice-totals" id="invoiceTotals"></div>
          <div class="invoice-actions">
            <button type="button" class="btn primary" id="invoiceCopy">Kopírovat fakturu</button>
            <button type="button" class="btn ghost" id="invoiceClear">Vymazat</button>
          </div>
          <small class="invoice-copied" id="invoiceCopied" role="status"></small>
        </aside>
        <button type="button" class="invoice-jump" id="invoiceJump" hidden></button>
      </div>`;

    const items = new Map(sections.flatMap((section) => section.items.map((item) => [item.id, item])));
    const setQty = (id, qty) => {
      const value = Math.max(0, Math.min(999, Number.isFinite(qty) ? Math.round(qty) : 0));
      if (value) invoiceDraft.qty.set(id, value); else invoiceDraft.qty.delete(id);
      const row = $(`[data-price-item="${CSS.escape(id)}"]`, body);
      if (row) {
        const input = $('[data-qty-input]', row);
        if (document.activeElement !== input) input.value = value;
        row.classList.toggle('picked', value > 0);
      }
      renderInvoice();
    };
    const renderInvoice = () => {
      const lines = [...invoiceDraft.qty].map(([id, qty]) => ({ item: items.get(id), qty })).filter((line) => line.item);
      const subtotal = lines.reduce((sum, line) => sum + line.item.price * line.qty, 0);
      const discount = Math.round(subtotal * invoiceDraft.discount / 100);
      $('#invoiceLines').innerHTML = lines.length
        ? `<ul class="invoice-lines">${lines.map(({ item, qty }) => `
            <li><span>${escapeHtml(item.name)}<small>${qty}× ${formatDollars(item.price)}</small></span><b>${formatDollars(item.price * qty)}</b><button type="button" data-invoice-remove="${escapeHtml(item.id)}" aria-label="Odebrat ${escapeHtml(item.name)}">×</button></li>`).join('')}</ul>`
        : '<p class="edit-note">Zatím nic — přidej úkony tlačítkem + v ceníku.</p>';
      $('#invoiceTotals').innerHTML = `
        <div><span>Mezisoučet</span><b>${formatDollars(subtotal)}</b></div>
        <div class="invoice-discount"><label for="invoiceDiscount">Sleva</label><span><input type="text" inputmode="numeric" maxlength="3" id="invoiceDiscount" value="${invoiceDraft.discount}"> %</span><b>${discount ? `−${formatDollars(discount)}` : '—'}</b></div>
        <div class="invoice-total"><span>Celkem</span><b>${formatDollars(subtotal - discount)}</b></div>`;
      $$('[data-invoice-remove]', body).forEach((button) => button.onclick = () => setQty(button.dataset.invoiceRemove, 0));
      const discountInput = $('#invoiceDiscount');
      discountInput.onchange = () => {
        invoiceDraft.discount = Math.max(0, Math.min(100, Number(discountInput.value.replace(/[^0-9]/g, '')) || 0));
        renderInvoice();
      };
      $('#invoiceCopy').disabled = !lines.length;
      // On a phone the invoice sits under the whole list: keep the total in reach.
      const jump = $('#invoiceJump');
      jump.hidden = !lines.length;
      jump.innerHTML = `<span>${czechCount(lines.reduce((sum, line) => sum + line.qty, 0), 'úkon', 'úkony', 'úkonů')}</span><b>${formatDollars(subtotal - discount)}</b><span>Faktura ↓</span>`;
      return { lines, subtotal, discount };
    };

    $$('[data-price-item]', body).forEach((row) => {
      const id = row.dataset.priceItem;
      row.classList.toggle('picked', invoiceDraft.qty.has(id));
      $$('[data-qty]', row).forEach((button) => button.onclick = () => setQty(id, (invoiceDraft.qty.get(id) || 0) + Number(button.dataset.qty)));
      const input = $('[data-qty-input]', row);
      input.oninput = () => { input.value = input.value.replace(/[^0-9]/g, ''); };
      input.onchange = () => setQty(id, Number(input.value) || 0);
    });
    $('#pricingSearch').oninput = (event) => {
      invoiceDraft.search = event.target.value;
      const query = normalize(invoiceDraft.search);
      let any = false;
      $$('[data-price-section]', body).forEach((section) => {
        let shown = 0;
        $$('[data-price-item]', section).forEach((row) => { const match = !query || row.dataset.search.includes(query); row.hidden = !match; if (match) shown += 1; });
        section.hidden = !shown;
        any = any || shown > 0;
      });
      $('.pricing-empty-search', body).hidden = any;
    };
    if (invoiceDraft.search) $('#pricingSearch').oninput({ target: $('#pricingSearch') });
    $('#invoicePatient').oninput = (event) => { invoiceDraft.patient = event.target.value; };
    $('#invoiceJump').onclick = () => scrollTo({ top: $('.invoice-card', body).getBoundingClientRect().top + scrollY - 80, behavior: 'smooth' });
    $('#invoiceClear').onclick = () => {
      if (invoiceDraft.qty.size && !confirm('Vymazat celou fakturu?')) return;
      invoiceDraft.qty.clear();
      invoiceDraft.discount = 0;
      invoiceDraft.patient = '';
      renderPricingBody();
    };
    $('#invoiceCopy').onclick = async () => {
      const { lines, subtotal, discount } = renderInvoice();
      const out = ['🧾 Faktura — EMS'];
      if (invoiceDraft.patient.trim()) out.push(`Pacient: ${invoiceDraft.patient.trim()}`);
      out.push('', ...lines.map(({ item, qty }) => `• ${item.name} — ${qty}× ${formatDollars(item.price)} = ${formatDollars(item.price * qty)}`), '');
      if (discount) out.push(`Mezisoučet: ${formatDollars(subtotal)}`, `Sleva ${invoiceDraft.discount} %: −${formatDollars(discount)}`);
      out.push(`Celkem k úhradě: ${formatDollars(subtotal - discount)}`, `Vystavil/a: ${state.displayName || ''} · ${new Date().toLocaleDateString('cs-CZ')}`);
      // Plain spaces, so the thousands separator survives Discord and the game chat.
      const text = out.join('\n').replace(/[\u00a0\u202f]/g, ' ');
      try {
        await navigator.clipboard.writeText(text);
        $('#invoiceCopied').textContent = 'Zkopírováno — můžeš vložit na Discord nebo do hry.';
      } catch {
        prompt('Zkopíruj fakturu (Ctrl+C):', text);
      }
    };
    renderInvoice();
  }

  // Administrace → Ceník: sections and items edited in place; every field
  // saves itself when you leave it.
  // ---------- MSU certifikace ----------
  // Permission to drive QRV/SUV vehicles: a timed track run without a crash.
  // Members ask for the exam here; admins record runs in Administrace → MSU zkoušky.
  const raceTime = (ms) => `${Math.floor(ms / 60000)}:${((ms % 60000) / 1000).toFixed(3).padStart(6, '0').replace('.', ',')}`;
  const parseRace = (value) => {
    const match = String(value || '').trim().replace(',', '.').match(/^(?:(\d{1,2}):)?(\d{1,3})(?:\.(\d{1,3}))?$/);
    if (!match || (match[1] && Number(match[2]) >= 60)) return null;
    const total = Number(match[1] || 0) * 60000 + Number(match[2]) * 1000 + Number((match[3] || '').padEnd(3, '0') || 0);
    return total > 0 ? total : null;
  };
  const msuWhen = (iso) => new Date(iso).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' });

  function msuLeaderboardHtml(rows) {
    return rows.length ? `<ol class="msu-board">${rows.map((row, index) => `<li><span class="msu-rank">${index + 1}.</span><span class="msu-who"><em>${escapeHtml(row.callsign)}</em> ${escapeHtml(row.name)}${row.certified ? ' <span class="msu-chip ok">MSU</span>' : ''}</span><b>${raceTime(row.bestMs)}</b><small>${czechCount(row.runs, 'jízda', 'jízdy', 'jízd')}</small></li>`).join('')}</ol>` : '<div class="empty-card">Zatím nikdo trať nezajel.</div>';
  }

  async function renderMsu() {
    document.title = 'MSU certifikace · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>SLUŽBA</div><h1>MSU certifikace</h1><p>Oprávnění řídit QRV a SUV (Medical Support Unit).</p><p class="special-note">Získáš ho zkouškou na čas: zajeď trať pod časový limit a auto nevybourej. Bez certifikace ti QRV nejde přidělit. Žádost můžeš mít podanou jen jednu; po jejím vyhodnocení můžeš podat další až za 24 hodin.</p></header>
      <div id="msuBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    let data;
    try {
      const response = await fetch('/api/msu', { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Nepodařilo se načíst.');
    } catch (error) {
      const body = $('#msuBody');
      if (body) body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const body = $('#msuBody');
    if (!body) return;
    const { me } = data;
    body.innerHTML = `
      <section class="msu-status ${me.certified ? 'ok' : ''}">
        <span class="msu-status-icon" aria-hidden="true">${me.certified ? '✓' : '🚙'}</span>
        <div>
          <b>${me.certified ? 'Certifikaci MSU máš' : 'Certifikaci MSU zatím nemáš'}</b>
          <p>${me.certified ? `Od ${escapeHtml(msuWhen(me.certifiedAt))}. Smíš řídit QRV.` : me.revoked ? `Odebráno ${escapeHtml(msuWhen(me.revoked.at))}: ${escapeHtml(me.revoked.reason)}` : `Limit na trati: <b>${raceTime(data.limitMs)}</b>, bez nehody.`}</p>
        </div>
        ${me.certified ? '' : me.pendingRequest
          ? `<div class="msu-status-actions"><span class="msu-chip">Žádost podána ${escapeHtml(msuWhen(me.pendingRequest.createdAt))} — čeká na vedení</span><button type="button" class="btn ghost small" id="msuCancel">Zrušit žádost</button></div>`
          : me.nextRequestAt
            ? `<div class="msu-status-actions"><span class="msu-chip">Další žádost od ${escapeHtml(new Date(me.nextRequestAt).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }))}</span></div>`
            : '<div class="msu-status-actions"><button type="button" class="btn primary" id="msuRequest">Zažádat o zkoušku</button></div>'}
      </section>
      ${me.attempts.length ? `<section class="msu-section"><h2>Moje jízdy</h2><ul class="msu-runs">${me.attempts.map((run) => `<li><time>${escapeHtml(msuWhen(run.at))}</time><b>${run.timeMs ? raceTime(run.timeMs) : '—'}</b><span class="msu-chip ${run.passed ? 'ok' : 'bad'}">${run.passed ? 'uspěl' : 'neuspěl'}</span></li>`).join('')}</ul></section>` : ''}
      <section class="msu-section"><h2>Žebříček časů</h2><p class="exp-muted">Nejlepší jízda bez nehody od každého.</p>${msuLeaderboardHtml(data.leaderboard)}</section>`;
    const requestButton = $('#msuRequest');
    if (requestButton) requestButton.onclick = async () => {
      const note = prompt('Poznámka pro vedení (nepovinné) — např. kdy se ti zkouška hodí:', '');
      if (note === null) return;
      try {
        await postJson('/api/msu/request', { note });
        showToast('Žádost o zkoušku odeslána vedení.');
        renderMsu();
      } catch (error) {
        alert(error.message);
      }
    };
    const cancel = $('#msuCancel');
    if (cancel) cancel.onclick = async () => {
      if (!confirm('Zrušit žádost o zkoušku MSU?')) return;
      try {
        await postJson('/api/msu/request', { id: me.pendingRequest.id }, 'DELETE');
        renderMsu();
      } catch (error) {
        alert(error.message);
      }
    };
  }

  let msuPrefill = null;
  async function renderMsuAdmin() {
    const list = $('#adminList');
    let data;
    try {
      const response = await fetch('/api/msu', { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Nepodařilo se načíst.');
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const activeCerts = data.certs.filter((cert) => !cert.revokedAt);
    list.innerHTML = `
      <section class="exp-card msu-requests">
        <h3>Žádosti o zkoušku${data.requests.length ? ` (${data.requests.length})` : ''}</h3>
        ${data.requests.length ? `<ul class="msu-req-list">${data.requests.map((req) => `<li>
          <span><b><em>${escapeHtml(req.callsign)}</em> ${escapeHtml(req.name)}</b><small>${escapeHtml(msuWhen(req.createdAt))}${req.note ? ` · ${escapeHtml(req.note)}` : ''}</small></span>
          <span class="msu-req-tools"><button type="button" class="btn primary small" data-msu-run="${escapeHtml(req.discordId)}">Zapsat jízdu</button><button type="button" class="btn ghost small danger" data-msu-cancel="${escapeHtml(req.id)}">Zamítnout</button></span>
        </li>`).join('')}</ul>` : '<p class="exp-muted">Nikdo zrovna nečeká na zkoušku.</p>'}
      </section>
      <form class="exp-form" id="msuForm">
        <h3>Zapsat jízdu</h3>
        <div class="exp-form-grid">
          <label class="wide">Kdo jel<select id="msuWho" required><option value="">— vyber —</option>${data.members.map((member) => `<option value="${escapeHtml(member.id)}"${msuPrefill === member.id ? ' selected' : ''}>${escapeHtml(member.callsign)} · ${escapeHtml(member.name)}${member.certified ? ' (už má MSU)' : ''}</option>`).join('')}</select></label>
          <fieldset class="msu-result"><legend>Výsledek</legend>
            <label><input type="radio" name="msuResult" value="pass"> Uspěl</label>
            <label><input type="radio" name="msuResult" value="fail"> Neuspěl</label>
          </fieldset>
          <label id="msuTimeField">Čas<input type="text" id="msuTime" placeholder="3:58,200" autocomplete="off"></label>
          <label class="wider">Poznámka<input type="text" id="msuNote" maxlength="300" placeholder="např. vyboural v zatáčce u přístavu"></label>
        </div>
        <p class="msu-preview" id="msuPreview"></p>
        <div class="exp-form-actions"><button type="submit" class="btn primary small">Zapsat jízdu</button></div>
      </form>
      <div class="exp-summary msu-admin-grid">
        <section class="exp-card"><h3>Mají certifikaci (${activeCerts.length})</h3>
          ${activeCerts.length ? `<ul class="msu-cert-list">${activeCerts.map((cert) => `<li><span><b><em>${escapeHtml(cert.callsign)}</em> ${escapeHtml(cert.name || cert.discordId)}</b><small>od ${escapeHtml(msuWhen(cert.certifiedAt))}${cert.grantedBy ? ` · zapsal/a ${escapeHtml(cert.grantedBy)}` : ''}</small></span><button type="button" class="btn ghost small danger" data-msu-revoke="${escapeHtml(cert.discordId)}">Odebrat</button></li>`).join('')}</ul>` : '<p class="exp-muted">Zatím nikdo.</p>'}
        </section>
        <section class="exp-card"><h3>Žebříček časů</h3>${msuLeaderboardHtml(data.leaderboard)}</section>
      </div>
      <section class="exp-list-wrap"><h3>Poslední jízdy</h3>
        ${data.attempts.length ? `<div class="exp-list">${data.attempts.map((run) => `<div class="exp-row">
          <span class="exp-date">${escapeHtml(msuWhen(run.at))}</span>
          <span class="exp-main"><b><em class="msu-cs">${escapeHtml(run.callsign)}</em> ${escapeHtml(run.name)}</b><small>${escapeHtml(run.note)}</small><small class="exp-by">zapsal/a ${escapeHtml(run.by)}</small></span>
          <b class="exp-amount">${run.timeMs ? raceTime(run.timeMs) : '—'}</b>
          <span class="msu-chip ${run.passed ? 'ok' : 'bad'}">${run.passed ? 'uspěl' : 'neuspěl'}</span>
        </div>`).join('')}</div>` : '<div class="empty-card">Zatím žádná jízda.</div>'}
      </section>
      <p class="exp-muted msu-settings-link">Časový limit a roli MSU na Discordu nastavíš v <a href="#settings/provoz">Nastavení → Provoz</a>.${data.roleId ? '' : ' <b>Role zatím není vybraná.</b>'}</p>`;

    // time is only needed for a pass; warn (not block) when it's over the limit
    const result = () => $('input[name="msuResult"]:checked')?.value || '';
    const preview = () => {
      const passed = result() === 'pass';
      $('#msuTimeField').hidden = result() !== 'pass';
      $('#msuTime').required = passed;
      const box = $('#msuPreview');
      const ms = parseRace($('#msuTime').value);
      box.className = `msu-preview ${passed && ms > data.limitMs ? 'bad' : ''}`;
      box.textContent = passed && ms > data.limitMs ? `Pozor: ${raceTime(ms)} je o ${raceTime(ms - data.limitMs)} nad limitem ${raceTime(data.limitMs)}.` : '';
    };
    $$('input[name="msuResult"]').forEach((input) => { input.onchange = preview; });
    $('#msuTime').addEventListener('input', preview);
    preview();
    $('#msuForm').onsubmit = async (event) => {
      event.preventDefault();
      const submit = $('#msuForm [type="submit"]');
      submit.disabled = true;
      try {
        if (!result()) { alert('Vyber, jestli uspěl, nebo neuspěl.'); submit.disabled = false; return; }
        const outcome = await postJson('/api/admin/msu/attempt', { discordId: $('#msuWho').value, result: result(), time: result() === 'pass' ? $('#msuTime').value : '', note: $('#msuNote').value });
        showToast(outcome.passed ? (outcome.newlyCertified ? 'Uspěl — certifikace MSU udělena.' : 'Zapsáno jako úspěšná jízda.') : 'Zapsáno jako neúspěšná jízda.');
        if (outcome.roleError) alert(`Certifikace je udělená, ale roli na Discordu se nepodařilo přidat: ${outcome.roleError}`);
        msuPrefill = null;
        renderMsuAdmin();
      } catch (error) {
        alert(error.message);
        submit.disabled = false;
      }
    };
    $$('[data-msu-run]', list).forEach((button) => { button.onclick = () => { msuPrefill = button.dataset.msuRun; $('#msuWho').value = msuPrefill; $('#msuTime').focus(); $('#msuForm').scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });
    $$('[data-msu-cancel]', list).forEach((button) => {
      button.onclick = async () => {
        const reason = prompt('Zamítnout žádost o zkoušku? Důvod (nepovinný) uvidí žadatel. Novou žádost pak může podat až za 24 hodin.', '');
        if (reason === null) return;
        try { await postJson('/api/msu/request', { id: button.dataset.msuCancel, reason }, 'DELETE'); showToast('Žádost zamítnuta.'); renderMsuAdmin(); } catch (error) { alert(error.message); }
      };
    });
    $$('[data-msu-revoke]', list).forEach((button) => {
      button.onclick = async () => {
        const reason = prompt('Důvod odebrání certifikace MSU (uvidí ho dotyčný):', '');
        if (!reason) return;
        try {
          const result = await postJson('/api/admin/msu/revoke', { discordId: button.dataset.msuRevoke, reason });
          showToast('Certifikace odebrána.');
          if (result.roleError) alert(`Roli na Discordu se nepodařilo odebrat: ${result.roleError}`);
          renderMsuAdmin();
        } catch (error) {
          alert(error.message);
        }
      };
    });

  }

  // ---------- Administrace → Smlouvy ----------
  // Leadership issues contracts from templates (editable here), sends the
  // other party a public link to read and sign, and sees what ends soon.
  let contractsCache = null;
  let contractOpenId = null;
  let contractFilter = 'all';
  let contractDraft = null; // { templateId, ... } while filling a new contract
  let contractTemplateEditing = null; // template id, 'new' or null

  const CONTRACT_STATES = {
    awaiting: ['Čeká na podpis', 'pending'], upcoming: ['Podepsaná · začne později', 'approved'], active: ['Platná', 'approved'],
    expired: ['Pozbyla platnosti', 'rejected'], cancelled: ['Zrušená', 'rejected'],
  };
  const EMPLOYMENT_END_KINDS = [
    ['vypoved', 'Výpověď zaměstnance', 'výpovědí zaměstnance'],
    ['dohoda', 'Dohoda stran', 'dohodou stran'],
    ['zkusebni', 'Ve zkušební době', 've zkušební době'],
    ['propusteni', 'Propuštění', 'propuštěním'],
    ['rejstrik', 'Ztráta čistého rejstříku', 'pro ztrátu čistého trestního rejstříku'],
  ];
  const contractStateLabel = (c) => (c.ended || c.endKind) && c.state === 'expired' ? ['Poměr skončil', 'rejected']
    : (c.ended || c.endKind) && ['active', 'upcoming'].includes(c.state) ? ['Poměr končí', 'pending'] : CONTRACT_STATES[c.state];
  const ctDay = (ymd) => (ymd ? ymd.split('-').map(Number).reverse().join('. ') : '');
  const addMonthsYmd = (ymd, months) => { const date = new Date(`${ymd}T12:00:00Z`); date.setUTCMonth(date.getUTCMonth() + months); date.setUTCDate(date.getUTCDate() - 1); return date.toISOString().slice(0, 10); };

  // Splits the sheet into A4 pages (contract.js) and scales it to the box.
  function fitContractPaper(wrap) {
    if (window.SamsContract) window.SamsContract.render(wrap);
  }

  async function loadContracts() {
    const response = await fetch('/api/contracts', { credentials: 'same-origin', cache: 'no-store' });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'Smlouvy se nepodařilo načíst.');
    contractsCache = result;
    return result;
  }

  async function renderContractsAdmin(section) {
    const list = $('#adminList');
    try {
      await loadContracts();
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const tab = adminSubTab(section);
    if (tab === 'new') return drawContractForm(list);
    if (tab === 'templates') return drawContractTemplates(list);
    if (contractOpenId) return drawContractDetail(list, contractOpenId);
    drawContractList(list);
  }

  function drawContractList(list) {
    const { contracts } = contractsCache;
    const FILTERS = [
      ['all', 'Vše', () => true],
      ['awaiting', 'Čekají na podpis', (c) => c.state === 'awaiting'],
      ['active', 'Platné', (c) => c.state === 'active' || c.state === 'upcoming'],
      ['soon', 'Končí do 7 dní', (c) => ['active', 'upcoming', 'awaiting'].includes(c.state) && c.daysLeft !== null && c.daysLeft <= 7],
      ['ended', 'Skončené a zrušené', (c) => c.state === 'expired' || c.state === 'cancelled'],
    ];
    const filter = FILTERS.find(([key]) => key === contractFilter) || FILTERS[0];
    const rows = contracts.filter(filter[2]);
    list.innerHTML = `
      <div class="ct-toolbar">
        <div class="admin-subtabs" role="tablist">${FILTERS.map(([key, label, test]) => `<button type="button" class="admin-subtab${key === filter[0] ? ' active' : ''}" data-ct-filter="${key}">${escapeHtml(label)} (${contracts.filter(test).length})</button>`).join('')}</div>
      </div>
      ${rows.length ? `<div class="ct-list">${rows.map((c) => {
        const [label, cls] = contractStateLabel(c);
        const soon = ['active', 'upcoming', 'awaiting'].includes(c.state) && c.daysLeft !== null && c.daysLeft <= 7;
        return `<button type="button" class="ct-row" data-ct-open="${escapeHtml(c.id)}">
          <span class="ct-row-main"><b>${escapeHtml(c.title)}</b><small>${escapeHtml(c.number)} · ${escapeHtml(c.partyName)}</small></span>
          <span class="ct-row-date">${escapeHtml(ctDay(c.validFrom))} – ${c.validTo ? escapeHtml(ctDay(c.validTo)) : 'neurčito'}${soon ? `<em>končí ${c.daysLeft <= 0 ? 'dnes' : `za ${c.daysLeft} d`}</em>` : ''}</span>
          <span class="promo-status ${cls}">${escapeHtml(label)}</span>
        </button>`;
      }).join('')}</div>` : `<div class="empty-card">${contracts.length ? 'V tomhle filtru nic není.' : 'Zatím žádná smlouva. Vystav první v záložce „Nová smlouva“.'}</div>`}`;
    $$('[data-ct-filter]', list).forEach((button) => button.onclick = () => { contractFilter = button.dataset.ctFilter; drawContractList(list); });
    $$('[data-ct-open]', list).forEach((button) => button.onclick = () => { contractOpenId = button.dataset.ctOpen; drawContractDetail(list, contractOpenId); });
  }

  async function drawContractDetail(list, id) {
    list.innerHTML = `<div class="empty-card">${skeletonHtml(3)}</div>`;
    let data;
    try {
      const response = await fetch(`/api/contracts/detail?id=${encodeURIComponent(id)}`, { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Smlouvu se nepodařilo načíst.');
    } catch (error) {
      contractOpenId = null;
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const c = data.contract;
    const [label, cls] = contractStateLabel(c);
    const endLabel = EMPLOYMENT_END_KINDS.find(([key]) => key === c.endKind)?.[2] || '';
    const canEnd = c.isEmployment && c.signedAt && !c.cancelledAt && !c.endKind && ['active', 'upcoming'].includes(c.state);
    list.innerHTML = `
      <p><button type="button" class="back-link ct-back" data-ct-back>← Přehled smluv</button></p>
      <div class="ct-detail-head">
        <div><h2>${escapeHtml(c.title)}</h2><small>${escapeHtml(c.number)} · ${escapeHtml(c.partyName)} · vystavil/a ${escapeHtml(c.issuedByName)} ${escapeHtml(formatEditDate(c.createdAt))}</small></div>
        <span class="promo-status ${cls}">${escapeHtml(label)}</span>
      </div>
      <div class="ct-link-box">
        <div><b>Odkaz pro druhou stranu</b><small>Otevře se bez přihlášení, ve stejné podobě jako tady.${c.state === 'awaiting' ? ' Druhá strana na něm smlouvu podepíše po ověření online ID a napíše své IC jméno.' : ''} Stáhnout ani vytisknout ji tam nejde.</small></div>
        <input type="text" readonly value="${escapeHtml(data.publicUrl)}" aria-label="Odkaz na smlouvu">
        <div class="ct-actions">
          <button type="button" class="btn primary small" data-ct-copy>Kopírovat odkaz</button>
          <a class="btn ghost small" href="${escapeHtml(data.publicUrl)}" target="_blank" rel="noopener">Otevřít jako druhá strana</a>
        </div>
      </div>
      ${c.signedAt ? `<p class="ct-signed-note">✍️ Podepsala druhá strana (${escapeHtml(c.partyShort)}): <b>${escapeHtml(c.signedName)}</b>${c.signedRole ? `, ${escapeHtml(c.signedRole)}` : ''} · ${escapeHtml(formatEditDate(c.signedAt))}${c.signedOnlineId ? `<small>Ověřeno online ID: ${escapeHtml(c.signedOnlineName ? `@${c.signedOnlineName}` : '')} (${escapeHtml(c.signedOnlineId)})</small>` : ''}</p>` : c.signerOnlineId && !c.cancelledAt ? `<p class="ct-signed-note wait">🔐 Podepsat smí jen online ID ${escapeHtml(c.signerOnlineId)}.</p>` : ''}
      ${c.endKind && !c.cancelledAt ? `<p class="ct-signed-note bad">📤 Pracovní poměr ${c.state === 'expired' ? 'skončil' : 'skončí'} ${escapeHtml(endLabel)} · poslední den ${escapeHtml(ctDay(c.validTo))}${c.endReason ? ` — ${escapeHtml(c.endReason)}` : ''}<small>Zapsal/a ${escapeHtml(c.endedByName)} ${escapeHtml(formatEditDate(c.endRecordedAt))}. Přístup na web a role odeber zvlášť (offboarding).${state.isSuperAdmin ? ' <button type="button" class="link-button" data-ct-end-undo>Vzít ukončení zpět</button>' : ''}</small></p>` : ''}
      ${c.cancelledAt ? `<p class="ct-signed-note bad">⛔ Zrušeno ${escapeHtml(formatEditDate(c.cancelledAt))}${c.cancelledBy ? ` (${escapeHtml(c.cancelledBy)})` : ''}${c.cancelReason ? ` — ${escapeHtml(c.cancelReason)}` : ''}</p>` : ''}
      <div class="ct-actions ct-detail-actions">
        ${canEnd ? '<button type="button" class="btn primary small" data-ct-end>Ukončit pracovní poměr</button>' : ''}
        ${c.isEmployment && !['expired', 'cancelled'].includes(c.state) ? '' : `<button type="button" class="btn ghost small" data-ct-renew>${c.state === 'expired' || c.state === 'cancelled' ? 'Vystavit znovu' : 'Prodloužit (nová smlouva)'}</button>`}
        <button type="button" class="btn ghost small" data-ct-print>Vytisknout (pro SAMS)</button>
        ${c.cancelledAt ? '' : '<button type="button" class="btn ghost small" data-ct-cancel>Zrušit smlouvu</button>'}
        ${!c.signedAt || state.isSuperAdmin ? '<button type="button" class="btn ghost small danger" data-ct-delete>Smazat</button>' : ''}
      </div>
      ${canEnd ? `<form class="ct-end-form" id="ctEndForm" hidden onsubmit="return false">
        <b>Ukončení pracovního poměru</b>
        <small>Podle článku IX smlouvy. Smlouva po posledním dni dostane razítko a zaměstnanec uvidí způsob i důvod na svém odkazu.</small>
        <div class="ct-two">
          <label>Způsob<select id="ctEndKind">${EMPLOYMENT_END_KINDS.map(([key, text]) => `<option value="${key}">${escapeHtml(text)}</option>`).join('')}</select></label>
          <label>Poslední den služby<input type="date" id="ctEndDate" value="${escapeHtml(todayYmd())}" min="${escapeHtml(c.validFrom)}"${c.validTo ? ` max="${escapeHtml(c.validTo)}"` : ''}></label>
        </div>
        <label>Důvod <span class="optional" id="ctEndReasonHint">(nepovinné)</span><textarea id="ctEndReason" rows="2" maxlength="500"></textarea></label>
        <p class="content-editor-error" id="ctEndError" role="alert" hidden></p>
        <div class="ct-actions"><button type="button" class="btn primary small" id="ctEndSave">Zapsat ukončení</button><button type="button" class="btn ghost small" data-ct-end-close>Zrušit</button></div>
      </form>` : ''}
      <div class="ct-sheet-wrap" id="ctSheet">${data.html}</div>`;
    const sheet = $('#ctSheet');
    const endForm = $('#ctEndForm');
    if (endForm) {
      $('[data-ct-end]', list).onclick = () => { endForm.hidden = false; $('#ctEndKind').focus(); };
      $('[data-ct-end-close]', list).onclick = () => { endForm.hidden = true; };
      const syncHint = () => { $('#ctEndReasonHint').textContent = $('#ctEndKind').value === 'propusteni' ? '(povinné — zaměstnanec ho uvidí)' : '(nepovinné)'; };
      $('#ctEndKind').onchange = syncHint;
      $('#ctEndSave').onclick = async () => {
        const error = $('#ctEndError');
        error.hidden = true;
        const kind = $('#ctEndKind').value;
        const date = $('#ctEndDate').value;
        const kindText = EMPLOYMENT_END_KINDS.find(([key]) => key === kind)?.[2] || '';
        if (!confirm(`Zapsat, že pracovní poměr ${c.partyName} skončí ${kindText}, posledním dnem ${ctDay(date)}?`)) return;
        try {
          await postJson('/api/contracts/end', { id: c.id, kind, date, reason: $('#ctEndReason').value });
          showToast('Ukončení pracovního poměru zapsáno.');
          drawContractDetail(list, c.id);
        } catch (err) { error.textContent = err.message; error.hidden = false; }
      };
    }
    $('[data-ct-end-undo]', list)?.addEventListener('click', async () => {
      if (!confirm('Vzít zapsané ukončení zpět? Smlouva bude znovu platit jako dřív.')) return;
      try {
        await postJson('/api/contracts/end', { id: c.id }, 'DELETE');
        showToast('Ukončení vzato zpět.');
        drawContractDetail(list, c.id);
      } catch (err) { alert(err.message); }
    });
    fitContractPaper(sheet);
    $('[data-ct-back]', list).onclick = () => { contractOpenId = null; drawContractList(list); };
    $('[data-ct-copy]', list).onclick = async () => {
      try { await navigator.clipboard.writeText(data.publicUrl); showToast('Odkaz zkopírován.'); } catch { prompt('Zkopíruj odkaz:', data.publicUrl); }
    };
    $('[data-ct-print]', list).onclick = () => {
      const win = window.open('', '_blank');
      if (!win) return;
      win.document.write(`<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>${escapeHtml(c.number)}</title><link rel="stylesheet" href="${location.origin}/contract.css"><script src="${location.origin}/contract.js"><\/script><style>body{margin:0;background:#fff}.ct-paper{box-shadow:none;margin:0}.ct-pages{gap:0}@page{size:A4;margin:0}</style></head><body class="ct-final"><div id="ctPrint">${data.html}</div><script>window.SamsContract.render(document.getElementById('ctPrint'));setTimeout(function(){print()},400)<\/script></body></html>`);
      win.document.close();
    };
    $('[data-ct-renew]', list)?.addEventListener('click', () => {
      const from = c.validTo && c.state !== 'expired' && c.state !== 'cancelled' ? shiftYmd(c.validTo, 1) : todayYmd();
      const months = c.validTo ? Math.max(1, Math.round((new Date(`${c.validTo}T12:00:00Z`) - new Date(`${c.validFrom}T12:00:00Z`)) / 86400e3 / 30.44)) : 0;
      contractDraft = { templateId: c.templateId, partyKind: c.partyKind, partyName: c.partyName, partyAddress: c.partyAddress, partyRep: c.partyRep, partyRepRole: c.partyRepRole, signerOnlineId: c.signedOnlineId || c.signerOnlineId || '', values: { ...c.values }, validFrom: from, validTo: months ? addMonthsYmd(from, months) : '', indefinite: !months };
      location.hash = 'admin/contracts/new';
    });
    $('[data-ct-cancel]', list)?.addEventListener('click', async () => {
      const reason = prompt('Důvod zrušení (uvidí ho i druhá strana):', '');
      if (reason === null) return;
      try {
        await postJson('/api/contracts/cancel', { id: c.id, reason });
        showToast('Smlouva zrušena.');
        drawContractDetail(list, c.id);
      } catch (error) { alert(error.message); }
    });
    $('[data-ct-delete]', list)?.addEventListener('click', async () => {
      if (!confirm(`Smazat smlouvu ${c.number}? Odkaz pro druhou stranu přestane fungovat. Nejde to vzít zpátky.`)) return;
      try {
        await postJson('/api/contracts', { id: c.id }, 'DELETE');
        showToast('Smlouva smazána.');
        contractOpenId = null;
        renderContractsAdmin(ADMIN_SECTIONS.find((item) => item.key === 'contracts'));
      } catch (error) { alert(error.message); }
    });
  }

  function contractFieldInput(field, value) {
    const id = `ctf-${field.key}`;
    const val = value ?? field.default ?? '';
    let input;
    if (field.type === 'textarea' || field.type === 'list') input = `<textarea id="${id}" data-ct-field="${escapeHtml(field.key)}" rows="${field.type === 'list' ? 4 : 3}">${escapeHtml(val)}</textarea>`;
    else if (field.type === 'select') input = `<select id="${id}" data-ct-field="${escapeHtml(field.key)}">${(field.options || []).map((option) => `<option${option === val ? ' selected' : ''}>${escapeHtml(option)}</option>`).join('')}</select>`;
    else input = `<input id="${id}" data-ct-field="${escapeHtml(field.key)}" type="${field.type === 'date' ? 'date' : field.type === 'number' || field.type === 'money' ? 'number' : 'text'}" value="${escapeHtml(val)}"${field.type === 'money' ? ' min="0" step="1"' : ''}>`;
    return `<label for="${id}">${escapeHtml(field.label)}${field.type === 'money' ? ' ($)' : ''}${field.type === 'list' ? ' <span class="optional">(každá položka na nový řádek)</span>' : ''}${input}</label>`;
  }

  // Person contracts (e.g. the employment contract) can pick a member from the
  // roster: fills the IC name, the online ID that may sign, and the
  // funkce/oddeleni fields when the template has them.
  let contractRoster = null;
  async function fillContractMemberPicker(form) {
    const select = $('#ctMember', form);
    if (!select) return;
    try {
      if (!contractRoster) {
        const response = await fetch('/api/roster', { credentials: 'same-origin', cache: 'no-store' });
        const data = await response.json();
        if (!data.ok) return;
        const rankName = new Map();
        (data.positions || []).forEach((position) => { if (!rankName.has(position.tag)) rankName.set(position.tag, position.name); });
        contractRoster = (data.members || []).map((member) => ({
          id: member.discordId, name: member.fullName || member.discordUsername || member.callsign, callsign: member.callsign,
          rank: rankName.get(member.tag) || member.tag || '', department: (member.departments || []).map((department) => department.name).join(', '),
        })).sort((a, b) => a.name.localeCompare(b.name, 'cs'));
      }
    } catch { return; }
    if (!select.isConnected) return;
    select.insertAdjacentHTML('beforeend', contractRoster.map((member) => `<option value="${escapeHtml(member.id)}">${escapeHtml(member.name)} · ${escapeHtml(member.callsign)}${member.rank ? ` · ${escapeHtml(member.rank)}` : ''}</option>`).join(''));
    const current = $('#ctSignerId', form).value.trim();
    if (contractRoster.some((member) => member.id === current)) select.value = current;
    select.onchange = () => {
      const member = contractRoster.find((item) => item.id === select.value);
      if (!member) return;
      $('#ctPartyName', form).value = member.name;
      $('#ctSignerId', form).value = member.id;
      const funkce = form.querySelector('[data-ct-field="funkce"]');
      if (funkce && member.rank) funkce.value = member.rank;
      const oddeleni = form.querySelector('[data-ct-field="oddeleni"]');
      if (oddeleni) oddeleni.value = member.department || 'bez zařazení do oddělení';
      form.dispatchEvent(new Event('input'));
    };
  }

  function drawContractForm(list) {
    const { templates, me } = contractsCache;
    if (!contractDraft?.templateId || !templates.some((t) => t.id === contractDraft.templateId)) {
      list.innerHTML = `<p class="exp-muted">Vyber předlohu.${state.isSuperAdmin ? ' Texty předloh upravíš v záložce Předlohy.' : ''}</p>
        <div class="ct-template-grid">${templates.map((t) => `<button type="button" class="ct-template-card" data-ct-pick="${escapeHtml(t.id)}"><b>${escapeHtml(t.title)}</b><small>${escapeHtml(t.description || t.subtitle || '')}</small></button>`).join('') || '<div class="empty-card">Žádná aktivní předloha.</div>'}</div>`;
      $$('[data-ct-pick]', list).forEach((button) => button.onclick = () => {
        const tpl = templates.find((t) => t.id === button.dataset.ctPick);
        const from = todayYmd();
        contractDraft = { templateId: tpl.id, partyKind: tpl.partyLabel === 'Zaměstnanec' ? 'person' : 'org', values: {}, validFrom: from, validTo: tpl.defaultMonths ? addMonthsYmd(from, tpl.defaultMonths) : '', indefinite: !tpl.defaultMonths };
        drawContractForm(list);
      });
      return;
    }
    const tpl = templates.find((t) => t.id === contractDraft.templateId);
    const d = contractDraft;
    list.innerHTML = `
      <div class="ct-layout">
        <form class="ct-form" id="ctForm" onsubmit="return false">
          <div class="ct-form-head"><b>${escapeHtml(tpl.title)}</b><button type="button" class="btn ghost small" data-ct-change>Jiná předloha</button></div>
          <div class="ct-auto"><span>Za SAMS jedná: <b>${escapeHtml(me.name)}</b> <small>(doplněno podle přihlášeného)</small></span><label>Funkce<input id="ctSamsRole" value="${escapeHtml(d.samsRole ?? me.role ?? '')}" placeholder="např. ředitel SAMS"></label></div>
          <fieldset><legend>${escapeHtml(tpl.partyLabel)}</legend>
            <label>Typ<select id="ctPartyKind"><option value="org"${d.partyKind !== 'person' ? ' selected' : ''}>Organizace / složka</option><option value="person"${d.partyKind === 'person' ? ' selected' : ''}>Fyzická osoba</option></select></label>
            <label class="ct-person-only"${d.partyKind === 'person' ? '' : ' hidden'}>Člen EMS <span class="optional">(nepovinné — doplní jméno, online ID a funkci)</span><select id="ctMember"><option value="">— vybrat ze seznamu zaměstnanců —</option></select></label>
            <label>Název / jméno<input id="ctPartyName" value="${escapeHtml(d.partyName || '')}" placeholder="např. San Andreas State Police"></label>
            <div class="ct-two ct-org-only"><label>Zastoupen(a)<input id="ctPartyRep" value="${escapeHtml(d.partyRep || '')}"></label><label>Funkce<input id="ctPartyRepRole" value="${escapeHtml(d.partyRepRole || '')}"></label></div>
            <label><span id="ctPartyAddressLabel">Sídlo / adresa</span><input id="ctPartyAddress" value="${escapeHtml(d.partyAddress || '')}" placeholder="např. Mission Row, Los Santos"></label>
            <label>Online ID toho, kdo podepisuje <span class="optional">(nepovinné — Discord ID)</span><input id="ctSignerId" inputmode="numeric" value="${escapeHtml(d.signerOnlineId || '')}" placeholder="např. 123456789012345678"></label>
            <small class="ct-hint">Podepsat pak půjde jen tímto účtem. Bez vyplnění podepíše kdokoli s odkazem, ale vždy po ověření online ID. ID zjistíš na Discordu: Nastavení → Pokročilé → Režim vývojáře, pak pravým na člověka → Kopírovat ID uživatele.</small>
          </fieldset>
          ${tpl.fields.length ? `<fieldset><legend>Údaje smlouvy</legend>${tpl.fields.map((field) => contractFieldInput(field, d.values?.[field.key])).join('')}</fieldset>` : ''}
          <fieldset><legend>Platnost</legend>
            <div class="ct-two"><label>Od<input type="date" id="ctFrom" value="${escapeHtml(d.validFrom || todayYmd())}"></label><label>Do<input type="date" id="ctTo" value="${escapeHtml(d.validTo || '')}"${d.indefinite ? ' disabled' : ''}></label></div>
            <div class="ct-quick">${[1, 3, 6, 12].map((months) => `<button type="button" class="btn ghost small" data-ct-months="${months}">${months} ${months === 1 ? 'měsíc' : months < 5 ? 'měsíce' : 'měsíců'}</button>`).join('')}</div>
            <label class="ct-checkline"><input type="checkbox" id="ctIndefinite"${d.indefinite ? ' checked' : ''}> Na dobu neurčitou</label>
          </fieldset>
          <p class="content-editor-error" id="ctError" role="alert" hidden></p>
          <div class="ct-actions"><button type="button" class="btn primary" id="ctIssue">Vystavit smlouvu</button><button type="button" class="btn ghost small" data-ct-reset>Zrušit</button></div>
        </form>
        <div class="ct-sheet-wrap ct-preview" id="ctPreview"><div class="empty-card">${skeletonHtml(3)}</div></div>
      </div>`;
    const form = $('#ctForm');
    const read = () => {
      contractDraft = {
        templateId: tpl.id, samsRole: $('#ctSamsRole').value, partyKind: $('#ctPartyKind').value, partyName: $('#ctPartyName').value, partyAddress: $('#ctPartyAddress').value,
        partyRep: $('#ctPartyRep').value, partyRepRole: $('#ctPartyRepRole').value, validFrom: $('#ctFrom').value, validTo: $('#ctTo').value, indefinite: $('#ctIndefinite').checked,
        signerOnlineId: $('#ctSignerId').value.trim(),
        values: Object.fromEntries($$('[data-ct-field]', form).map((input) => [input.dataset.ctField, input.value])),
      };
      // an employment contract names the employee by date of birth instead of an address
      const birth = contractDraft.partyKind === 'person' && tpl.fields.some((field) => field.key === 'funkce');
      const addressInput = $('#ctPartyAddress');
      if (birth !== (addressInput.type === 'date')) {
        addressInput.type = birth ? 'date' : 'text';
        addressInput.placeholder = birth ? '' : 'např. Mission Row, Los Santos';
        if (birth && !/^\d{4}-\d{2}-\d{2}$/.test(addressInput.value)) addressInput.value = '';
        addressInput.max = birth ? todayYmd() : '';
        $('#ctPartyAddressLabel').textContent = birth ? 'Datum narození' : 'Sídlo / adresa';
        contractDraft.partyAddress = addressInput.value;
      }
      $$('.ct-org-only', form).forEach((row) => { row.hidden = contractDraft.partyKind === 'person'; });
      $$('.ct-person-only', form).forEach((row) => { row.hidden = contractDraft.partyKind !== 'person'; });
      return contractDraft;
    };
    fillContractMemberPicker(form);
    let timer = null;
    const preview = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const result = await postJson('/api/contracts/preview', read());
          const box = $('#ctPreview');
          if (!box) return;
          box.innerHTML = result.html;
          fitContractPaper(box);
        } catch { /* keep the last preview */ }
      }, 300);
    };
    form.addEventListener('input', preview);
    form.addEventListener('change', preview);
    $('#ctIndefinite').onchange = () => { $('#ctTo').disabled = $('#ctIndefinite').checked; preview(); };
    $$('[data-ct-months]', form).forEach((button) => button.onclick = () => {
      $('#ctIndefinite').checked = false;
      $('#ctTo').disabled = false;
      $('#ctTo').value = addMonthsYmd($('#ctFrom').value || todayYmd(), Number(button.dataset.ctMonths));
      preview();
    });
    $('[data-ct-change]', form).onclick = () => { contractDraft = null; drawContractForm(list); };
    $('[data-ct-reset]', form).onclick = () => { contractDraft = null; location.hash = 'admin/contracts'; };
    $('#ctIssue').onclick = async (event) => {
      const errorBox = $('#ctError');
      errorBox.hidden = true;
      if (!confirm('Vystavit smlouvu? Dostane číslo a odkaz pro druhou stranu. Text už pak nepůjde upravit (jen zrušit a vystavit novou).')) return;
      event.currentTarget.disabled = true;
      try {
        const result = await postJson('/api/contracts', read());
        contractDraft = null;
        contractOpenId = result.id;
        showToast(`Smlouva ${result.number} vystavena.`);
        location.hash = 'admin/contracts';
      } catch (error) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
        event.currentTarget.disabled = false;
      }
    };
    read();
    preview();
  }

  async function drawContractTemplates(list) {
    let templates;
    try {
      const response = await fetch('/api/contract-templates', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Předlohy se nepodařilo načíst.');
      templates = result.templates;
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    if (contractTemplateEditing) return drawContractTemplateEditor(list, contractTemplateEditing === 'new' ? null : templates.find((t) => t.id === contractTemplateEditing));
    list.innerHTML = `
      <div class="ct-toolbar"><p class="exp-muted">Úprava předlohy změní jen smlouvy vystavené potom. Už vystavené smlouvy si drží znění, se kterým vznikly.</p><button type="button" class="btn primary small" data-tpl-new>+ Nová předloha</button></div>
      <div class="ct-list">${templates.map((t) => `<div class="ct-row static${t.active ? '' : ' archived'}">
        <span class="ct-row-main"><b>${escapeHtml(t.title)}</b><small>${escapeHtml(t.description || t.subtitle || '')}${t.updatedBy ? ` · upravil/a ${escapeHtml(t.updatedBy)}` : ''}</small></span>
        <span class="ct-actions"><button type="button" class="btn ghost small" data-tpl-edit="${escapeHtml(t.id)}">${t.active ? 'Upravit' : 'Obnovit a upravit'}</button>${t.active ? `<button type="button" class="btn ghost small danger" data-tpl-archive="${escapeHtml(t.id)}">Vyřadit</button>` : ''}</span>
      </div>`).join('')}</div>`;
    $('[data-tpl-new]', list).onclick = () => { contractTemplateEditing = 'new'; drawContractTemplates(list); };
    $$('[data-tpl-edit]', list).forEach((button) => button.onclick = () => { contractTemplateEditing = button.dataset.tplEdit; drawContractTemplates(list); });
    $$('[data-tpl-archive]', list).forEach((button) => button.onclick = async () => {
      if (!confirm('Vyřadit předlohu? Přestane se nabízet u nových smluv, vystavené smlouvy zůstanou.')) return;
      try { await postJson('/api/contract-templates', { id: button.dataset.tplArchive }, 'DELETE'); drawContractTemplates(list); } catch (error) { alert(error.message); }
    });
  }

  function drawContractTemplateEditor(list, tpl) {
    const t = tpl || { title: '', subtitle: '', description: '', samsLabel: 'SAMS', partyLabel: 'Druhá strana', partyShort: 'druhá strana', defaultMonths: 1, fields: [], body: 'Smluvní strany uzavírají níže uvedeného dne, měsíce a roku tuto smlouvu:\n\n## Článek I | Předmět smlouvy\n1. …\n\n## Článek II | Závěrečná ustanovení\n1. Smlouva nabývá platnosti dnem podpisu oběma stranami, nejdříve však dnem {{od}}.' };
    let fields = t.fields.map((field) => ({ ...field }));
    const TYPES = [['text', 'Text'], ['textarea', 'Delší text'], ['number', 'Číslo'], ['money', 'Částka ($)'], ['date', 'Datum'], ['select', 'Výběr z možností'], ['list', 'Seznam (bod pod bodem)']];
    const BUILTINS = [['cislo', 'číslo smlouvy'], ['sams_zastupce', 'kdo za SAMS'], ['sams_funkce', 'jeho funkce'], ['strana', 'druhá strana'], ['strana_zastupce', 'její zástupce'], ['od', 'platnost od'], ['do', 'platnost do'], ['doba', '„na dobu (ne)určitou…“'], ['mesice', 'počet měsíců'], ['dnes', 'dnešní datum']];
    list.innerHTML = `
      <p><button type="button" class="back-link ct-back" data-tpl-back>← Předlohy</button></p>
      <div class="ct-layout">
        <form class="ct-form" id="tplForm" onsubmit="return false">
          <div class="ct-form-head"><b>${tpl ? 'Upravit předlohu' : 'Nová předloha'}</b></div>
          <label>Název smlouvy<input id="tplTitle" value="${escapeHtml(t.title)}"></label>
          <label>Podtitul <span class="optional">(např. „uzavřená podle §11…“)</span><input id="tplSubtitle" value="${escapeHtml(t.subtitle)}"></label>
          <label>Popis pro výběr předlohy<input id="tplDescription" value="${escapeHtml(t.description)}"></label>
          <div class="ct-two"><label>Označení SAMS<input id="tplSamsLabel" value="${escapeHtml(t.samsLabel)}" placeholder="Pojistitel"></label><label>Označení druhé strany<input id="tplPartyLabel" value="${escapeHtml(t.partyLabel)}" placeholder="Pojistník"></label></div>
          <div class="ct-two"><label>„dále jen …“<input id="tplPartyShort" value="${escapeHtml(t.partyShort)}" placeholder="pojistník"></label><label>Výchozí doba<select id="tplMonths">${[[0, 'na dobu neurčitou'], [1, '1 měsíc'], [3, '3 měsíce'], [6, '6 měsíců'], [12, '12 měsíců']].map(([value, label]) => `<option value="${value}"${Number(t.defaultMonths) === value ? ' selected' : ''}>${label}</option>`).join('')}</select></label></div>
          <fieldset><legend>Pole formuláře</legend><div id="tplFields"></div><button type="button" class="btn ghost small" data-tpl-addfield>+ Přidat pole</button></fieldset>
          <fieldset><legend>Text smlouvy</legend>
            <div class="ct-help">
              <b>Jak psát:</b> <code>## Článek I | Nadpis</code> nový článek · <code>1.</code> číslovaný bod · <code>&nbsp;&nbsp;&nbsp;- </code> podbod a), b)… · <code>**tučně**</code><br>
              <b>Doplňování:</b> klikni na pole a vloží se do textu. <code>{{pole|seznam}}</code> na samostatném řádku udělá z pole „Seznam“ podbody. Výpočet: <code>{{= pocet * cena * mesice | $}}</code>.
              <div class="ct-chips" id="tplChips"></div>
            </div>
            <textarea id="tplBody" class="ct-body-editor" spellcheck="true" lang="cs">${escapeHtml(t.body)}</textarea>
          </fieldset>
          <p class="content-editor-error" id="tplError" role="alert" hidden></p>
          <div class="ct-actions"><button type="button" class="btn primary" id="tplSave">Uložit předlohu</button><button type="button" class="btn ghost small" data-tpl-back>Zrušit</button></div>
        </form>
        <div class="ct-sheet-wrap ct-preview" id="tplPreview"><div class="empty-card">${skeletonHtml(3)}</div></div>
      </div>`;
    const drawFields = () => {
      $('#tplFields').innerHTML = fields.map((field, index) => `<div class="ct-field-row" data-index="${index}">
        <input data-f="label" value="${escapeHtml(field.label)}" placeholder="Popisek, např. Počet osob" aria-label="Popisek">
        <input data-f="key" value="${escapeHtml(field.key)}" placeholder="klic" aria-label="Klíč do textu" class="ct-key">
        <select data-f="type" aria-label="Typ">${TYPES.map(([value, label]) => `<option value="${value}"${field.type === value ? ' selected' : ''}>${label}</option>`).join('')}</select>
        <button type="button" class="btn ghost small danger" data-f-remove aria-label="Odebrat pole">✕</button>
        <textarea data-f="default" rows="${field.type === 'list' || field.type === 'textarea' ? 3 : 1}" placeholder="${field.type === 'list' ? 'Výchozí položky, každá na řádek' : 'Výchozí hodnota (nepovinné)'}" aria-label="Výchozí hodnota">${escapeHtml(field.default || '')}</textarea>
        ${field.type === 'select' ? `<textarea data-f="options" rows="2" placeholder="Možnosti, každá na řádek" aria-label="Možnosti">${escapeHtml((field.options || []).join('\n'))}</textarea>` : ''}
      </div>`).join('') || '<p class="exp-muted">Žádná vlastní pole. Strany a platnost má každá smlouva automaticky.</p>';
      $('#tplChips').innerHTML = [...BUILTINS.map(([key, label]) => `<button type="button" class="ct-chip" data-insert="{{${key}}}" title="${escapeHtml(label)}">${escapeHtml(label)}</button>`),
        ...fields.filter((field) => field.key).map((field) => `<button type="button" class="ct-chip own" data-insert="${field.type === 'list' ? `\n   {{${field.key}|seznam}}\n` : `{{${field.key}}}`}">${escapeHtml(field.label || field.key)}</button>`)].join('');
      $$('#tplChips [data-insert]').forEach((chip) => chip.onclick = () => {
        const area = $('#tplBody');
        const start = area.selectionStart ?? area.value.length;
        area.value = area.value.slice(0, start) + chip.dataset.insert + area.value.slice(area.selectionEnd ?? start);
        area.focus();
        area.selectionStart = area.selectionEnd = start + chip.dataset.insert.length;
        preview();
      });
      $$('.ct-field-row').forEach((row) => {
        const field = fields[Number(row.dataset.index)];
        $$('[data-f]', row).forEach((input) => input.oninput = () => {
          const key = input.dataset.f;
          if (key === 'options') field.options = input.value.split('\n');
          else field[key] = key === 'key' ? input.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') : input.value;
          if (key === 'type') drawFields();
          if (key === 'label' && !field.keyTouched && !tpl) { field.key = input.value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30); $('.ct-key', row).value = field.key; }
          if (key === 'key') field.keyTouched = true;
          preview();
        });
        $('[data-f="type"]', row).onchange = () => { field.type = $('[data-f="type"]', row).value; drawFields(); preview(); };
        $('[data-f-remove]', row).onclick = () => { fields.splice(Number(row.dataset.index), 1); drawFields(); preview(); };
      });
    };
    const collect = () => ({
      id: tpl?.id, title: $('#tplTitle').value, subtitle: $('#tplSubtitle').value, description: $('#tplDescription').value,
      samsLabel: $('#tplSamsLabel').value, partyLabel: $('#tplPartyLabel').value, partyShort: $('#tplPartyShort').value, defaultMonths: Number($('#tplMonths').value),
      fields: fields.map(({ keyTouched, ...field }) => ({ ...field, options: field.type === 'select' ? (field.options || []).map((option) => option.trim()).filter(Boolean) : undefined })),
      body: $('#tplBody').value,
    });
    let timer = null;
    const preview = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const data = collect();
        try {
          const from = todayYmd();
          const result = await postJson('/api/contracts/preview', {
            template: data, values: Object.fromEntries(data.fields.map((field) => [field.key, field.default || ''])),
            partyName: 'Ukázková strana', partyAddress: 'Los Santos', partyRep: 'Jan Ukázka', partyRepRole: 'zástupce',
            validFrom: from, validTo: data.defaultMonths ? addMonthsYmd(from, data.defaultMonths) : '', indefinite: !data.defaultMonths,
          });
          const box = $('#tplPreview');
          if (!box) return;
          box.innerHTML = result.html;
          fitContractPaper(box);
        } catch { /* keep the last preview */ }
      }, 350);
    };
    drawFields();
    $('#tplForm').addEventListener('input', (event) => { if (!event.target.closest('.ct-field-row')) preview(); });
    $('[data-tpl-addfield]').onclick = () => { fields.push({ key: '', label: '', type: 'text', default: '' }); drawFields(); $('.ct-field-row:last-child [data-f="label"]')?.focus(); };
    $$('[data-tpl-back]').forEach((button) => button.onclick = () => { contractTemplateEditing = null; drawContractTemplates(list); });
    $('#tplSave').onclick = async (event) => {
      const errorBox = $('#tplError');
      errorBox.hidden = true;
      event.currentTarget.disabled = true;
      try {
        await postJson('/api/contract-templates', collect());
        showToast('Předloha uložena.');
        contractTemplateEditing = null;
        drawContractTemplates(list);
      } catch (error) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
        event.currentTarget.disabled = false;
      }
    };
    preview();
  }

  // ---------- Administrace → Stav kasy ----------
  // Every Sunday an admin writes down the EMS cash balance. The report below
  // compares Sundays: change in the box, expenses recorded in between and
  // the income that explains the rest.
  let cashEditing = null; // Sunday being edited
  const cashDay = (ymd, withYear = true) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' });
  const signedDollars = (value) => (value > 0 ? `+${formatDollars(value)}` : value < 0 ? `−${formatDollars(-value)}` : formatDollars(0));

  function cashReportText(entry) {
    const lines = [
      `💰 Týdenní report EMS — ${entry.previousSunday ? `${cashDay(shiftYmd(entry.previousSunday, 1), false)} – ` : ''}${cashDay(entry.sunday)}`,
      `Stav kasy k neděli ${cashDay(entry.sunday)}: ${formatDollars(entry.amount)}`,
    ];
    if (entry.change !== null) {
      lines.push(`Příjmy: ${formatDollars(entry.income)}`);
      lines.push(`Výdaje: ${formatDollars(entry.expenses)}${entry.bonuses ? ` (z toho prémie ${formatDollars(entry.bonuses)})` : ''}`);
      lines.push(`Změna kasy: ${signedDollars(entry.change)}${entry.difference ? ` (nezapsáno ${signedDollars(entry.difference)})` : ''}`);
    }
    if (entry.note) lines.push(`Poznámka: ${entry.note}`);
    return lines.join('\n');
  }

  // Finance charts: cash balance by Sunday and weekly income vs expenses.
  // Plain SVG (no chart library); one y-scale per chart, ticks at round values.
  function niceTicks(min, max, count = 4) {
    if (min === max) { min -= Math.max(1, Math.abs(min) * 0.1); max += Math.max(1, Math.abs(max) * 0.1); }
    const raw = (max - min) / count;
    const magnitude = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((value) => value >= raw);
    const low = Math.floor(min / step) * step;
    const high = Math.ceil(max / step) * step;
    const ticks = [];
    for (let value = low; value <= high + step / 2; value += step) ticks.push(Math.round(value));
    return ticks;
  }
  const compactDollars = (value) => {
    const abs = Math.abs(value);
    const sign = value < 0 ? '−' : '';
    if (abs >= 1e6) return `${sign}$${(abs / 1e6).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} mil.`;
    if (abs >= 1e3) return `${sign}$${(abs / 1e3).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })}k`;
    return `${sign}$${abs}`;
  };

  function financeChartsHtml(entries) {
    const weeks = entries.slice(0, 26).reverse(); // oldest → newest, last ~half year
    if (weeks.length < 2) return '<div class="empty-card fin-chart-empty">Grafy se ukážou od druhé zapsané neděle — zatím není co porovnat.</div>';
    const W = 720; const H = 220; const left = 62; const right = 14; const top = 14; const bottom = 30;
    const plotW = W - left - right; const plotH = H - top - bottom;
    const labelEvery = Math.ceil(weeks.length / 8);
    const xLabel = (entry, index, x) => (index % labelEvery === 0 || index === weeks.length - 1
      ? `<text class="fin-chart-x" x="${x}" y="${H - 9}" text-anchor="middle">${escapeHtml(cashDay(entry.sunday, false))}</text>` : '');
    const grid = (ticks, y) => ticks.map((tick) => `<line class="fin-chart-grid${tick === 0 ? ' zero' : ''}" x1="${left}" x2="${W - right}" y1="${y(tick)}" y2="${y(tick)}"/><text class="fin-chart-y" x="${left - 8}" y="${y(tick) + 4}" text-anchor="end">${escapeHtml(compactDollars(tick))}</text>`).join('');

    // 1) cash balance
    const amounts = weeks.map((entry) => entry.amount);
    const balanceTicks = niceTicks(Math.min(...amounts), Math.max(...amounts));
    const bMin = balanceTicks[0]; const bMax = balanceTicks[balanceTicks.length - 1];
    const bx = (index) => left + (weeks.length === 1 ? plotW / 2 : (index / (weeks.length - 1)) * plotW);
    const by = (value) => top + plotH - ((value - bMin) / (bMax - bMin || 1)) * plotH;
    const points = weeks.map((entry, index) => [bx(index), by(entry.amount)]);
    const line = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const area = `M${points[0][0].toFixed(1)},${(top + plotH).toFixed(1)} L${line.replaceAll(' ', ' L')} L${points[points.length - 1][0].toFixed(1)},${(top + plotH).toFixed(1)} Z`;
    const first = weeks[0].amount; const last = weeks[weeks.length - 1].amount;
    const balanceSvg = `<svg class="fin-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Vývoj stavu kasy od ${escapeHtml(cashDay(weeks[0].sunday))} do ${escapeHtml(cashDay(weeks[weeks.length - 1].sunday))}: z ${escapeHtml(formatDollars(first))} na ${escapeHtml(formatDollars(last))}">
      <defs><linearGradient id="finArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="fin-area-top"/><stop offset="1" class="fin-area-bottom"/></linearGradient></defs>
      ${grid(balanceTicks, by)}
      <path class="fin-chart-area" d="${area}"/>
      <polyline class="fin-chart-line" points="${line}"/>
      ${weeks.map((entry, index) => `<g class="fin-chart-point"><circle cx="${points[index][0].toFixed(1)}" cy="${points[index][1].toFixed(1)}" r="4"/><circle class="hit" cx="${points[index][0].toFixed(1)}" cy="${points[index][1].toFixed(1)}" r="12"/><title>${escapeHtml(cashDay(entry.sunday))}: ${escapeHtml(formatDollars(entry.amount))}${entry.change !== null ? ` (${escapeHtml(signedDollars(entry.change))})` : ''}</title></g>`).join('')}
      ${weeks.map((entry, index) => xLabel(entry, index, bx(index))).join('')}
    </svg>`;

    // 2) income vs expenses per week (weeks that have a previous Sunday to compare with)
    const flows = weeks.filter((entry) => entry.income !== null);
    let flowSvg = '<p class="exp-muted">Příjmy a výdaje se ukážou od druhé zapsané neděle.</p>';
    if (flows.length) {
      const fTicks = niceTicks(0, Math.max(1, ...flows.map((entry) => Math.max(entry.income, entry.expenses))));
      const fMax = fTicks[fTicks.length - 1];
      const slot = plotW / flows.length;
      const barW = Math.max(4, Math.min(22, slot * 0.32));
      const fy = (value) => top + plotH - (value / (fMax || 1)) * plotH;
      const fx = (index) => left + slot * index + slot / 2;
      const flowLabelEvery = Math.ceil(flows.length / 8);
      flowSvg = `<svg class="fin-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Příjmy a výdaje po týdnech">
        ${grid(fTicks, fy)}
        ${flows.map((entry, index) => {
          const x = fx(index);
          return `<g class="fin-chart-week">
            <rect class="fin-bar in" x="${(x - barW - 1).toFixed(1)}" y="${fy(entry.income).toFixed(1)}" width="${barW.toFixed(1)}" height="${(top + plotH - fy(entry.income)).toFixed(1)}" rx="3"/>
            <rect class="fin-bar out" x="${(x + 1).toFixed(1)}" y="${fy(entry.expenses).toFixed(1)}" width="${barW.toFixed(1)}" height="${(top + plotH - fy(entry.expenses)).toFixed(1)}" rx="3"/>
            <rect class="hit" x="${(x - slot / 2).toFixed(1)}" y="${top}" width="${slot.toFixed(1)}" height="${plotH}"/>
            <title>Týden do ${escapeHtml(cashDay(entry.sunday))}: příjmy ${escapeHtml(formatDollars(entry.income))}, výdaje ${escapeHtml(formatDollars(entry.expenses))}${entry.difference ? `, nezapsáno ${escapeHtml(signedDollars(entry.difference))}` : ''}</title>
          </g>${index % flowLabelEvery === 0 || index === flows.length - 1 ? `<text class="fin-chart-x" x="${x}" y="${H - 9}" text-anchor="middle">${escapeHtml(cashDay(entry.sunday, false))}</text>` : ''}`;
        }).join('')}
      </svg>`;
    }
    const totalIn = flows.reduce((sum, entry) => sum + entry.income, 0);
    const totalOut = flows.reduce((sum, entry) => sum + entry.expenses, 0);
    return `<div class="fin-charts">
      <section class="exp-card fin-chart-card">
        <div class="fin-chart-head"><h3>Stav kasy</h3><span class="${last >= first ? 'up' : 'down'}">${escapeHtml(signedDollars(last - first))} za ${czechCount(weeks.length - 1, 'týden', 'týdny', 'týdnů')}</span></div>
        ${balanceSvg}
      </section>
      <section class="exp-card fin-chart-card">
        <div class="fin-chart-head"><h3>Příjmy a výdaje po týdnech</h3><span class="fin-legend"><i class="in"></i>Příjmy ${escapeHtml(compactDollars(totalIn))}<i class="out"></i>Výdaje ${escapeHtml(compactDollars(totalOut))}</span></div>
        ${flowSvg}
      </section>
    </div>`;
  }

  async function renderCashAdmin() {
    const list = $('#adminList');
    let data;
    try {
      const response = await fetch('/api/admin/cash', { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Stav kasy se nepodařilo načíst.');
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const editing = cashEditing ? data.entries.find((entry) => entry.sunday === cashEditing) : null;
    const sunday = editing?.sunday || data.sunday;
    // last 8 Sundays to pick from (backfilling a missed week)
    const sundays = Array.from({ length: 8 }, (_, index) => shiftYmd(data.sunday, -7 * index));
    if (!sundays.includes(sunday)) sundays.push(sunday);
    const recorded = new Set(data.entries.map((entry) => entry.sunday));
    const latest = data.entries[0];
    list.innerHTML = `
      ${data.due ? `<div class="leave-banner warn" role="alert"><b>⚠ Chybí stav kasy k neděli ${escapeHtml(cashDay(data.sunday))}.</b><span>Zapiš, kolik je teď v kase EMS — bez toho nejde udělat týdenní report.</span></div>`
        : `<div class="leave-banner ok"><b>Stav kasy k neděli ${escapeHtml(cashDay(data.sunday))} je zapsaný.</b><span>Další se zapisuje v neděli ${escapeHtml(cashDay(shiftYmd(data.sunday, 7)))}.</span></div>`}
      <form class="exp-form" id="cashForm">
        <h3>${editing ? `Upravit stav kasy k ${escapeHtml(cashDay(editing.sunday))}` : 'Zapsat stav kasy'}</h3>
        <div class="exp-form-grid">
          <label>Neděle<select id="cashSunday">${sundays.map((day) => `<option value="${day}"${day === sunday ? ' selected' : ''}>${escapeHtml(cashDay(day))}${recorded.has(day) ? ' · zapsáno' : ''}</option>`).join('')}</select></label>
          <label>Stav kasy<span class="price-input"><span>$</span><input type="text" id="cashAmount" inputmode="numeric" maxlength="12" value="${editing ? escapeHtml(String(editing.amount)) : ''}" placeholder="0" required></span></label>
          <label class="wide"><span>Poznámka <span class="optional">(nepovinné)</span></span><input type="text" id="cashNote" maxlength="300" value="${escapeHtml(editing?.note || '')}" placeholder="např. počítáno po výplatách"></label>
        </div>
        <p class="exp-warn" id="cashOverwrite" hidden></p>
        <div class="exp-form-actions">
          ${editing ? '<button type="button" class="btn ghost small" id="cashCancel">Zrušit úpravu</button>' : ''}
          <button type="submit" class="btn primary small">${editing ? 'Uložit změnu' : 'Zapsat stav kasy'}</button>
        </div>
      </form>
      ${financeChartsHtml(data.entries)}
      <section class="exp-list-wrap">
        <div class="cash-head">
          <h3>Týdenní report</h3>
          ${latest ? '<button type="button" class="btn ghost small" id="cashCopy">Kopírovat poslední report</button>' : ''}
        </div>
        <p class="exp-muted">Týden = pondělí až neděle. Pod změnou kasy je, o kolik se měla změnit <b>podle zápisů</b> (příjmy − výdaje ze záložky Příjmy a výdaje). <b>Nezapsáno</b> = o kolik se skutečnost liší od zápisů — peníze, které nikdo nezapsal (nebo chyba v počítání).</p>
        ${data.entries.length ? `<div class="cash-table-wrap"><table class="cash-table">
          <thead><tr><th scope="col">Neděle</th><th scope="col">Stav kasy</th><th scope="col">Příjmy</th><th scope="col">Výdaje</th><th scope="col">Změna kasy</th><th scope="col">Nezapsáno</th><th scope="col"><span class="sr-only">Akce</span></th></tr></thead>
          <tbody>${data.entries.map((entry) => `<tr>
            <th scope="row">${escapeHtml(cashDay(entry.sunday))}<small>${escapeHtml(entry.recordedBy)}${entry.updatedAt !== entry.recordedAt ? ` · upravil/a ${escapeHtml(entry.updatedBy)}` : ''}</small>${entry.note ? `<small class="cash-note">${escapeHtml(entry.note)}</small>` : ''}</th>
            <td><b>${formatDollars(entry.amount)}</b></td>
            <td class="${entry.income ? 'up' : ''}">${entry.income === null ? '—' : formatDollars(entry.income)}</td>
            <td class="${entry.expenses ? 'down' : ''}">${entry.expenses === null ? '—' : `${formatDollars(entry.expenses)}${entry.bonuses ? `<small>prémie <span class="nw">${formatDollars(entry.bonuses)}</span></small>` : ''}`}</td>
            <td class="${entry.change > 0 ? 'up' : entry.change < 0 ? 'down' : ''}">${entry.change === null ? '—' : `${signedDollars(entry.change)}<small>podle zápisů <span class="nw">${signedDollars(entry.expected)}</span></small>`}</td>
            <td class="${entry.difference ? 'diff' : 'ok'}">${entry.difference === null ? '—' : entry.difference ? signedDollars(entry.difference) : 'sedí ✓'}</td>
            <td class="cash-tools"><button type="button" class="btn ghost small" data-cash-edit="${entry.sunday}">Upravit</button>${data.canDelete ? `<button type="button" class="btn ghost small danger" data-cash-delete="${entry.sunday}">Smazat</button>` : ''}</td>
          </tr>`).join('')}</tbody>
        </table></div>` : '<div class="empty-card">Zatím žádný zápis. Report se ukáže od druhé zapsané neděle (je potřeba s čím srovnávat).</div>'}
      </section>`;

    const overwrite = () => {
      const day = $('#cashSunday').value;
      const box = $('#cashOverwrite');
      const existing = data.entries.find((entry) => entry.sunday === day);
      box.hidden = !existing || editing?.sunday === day;
      box.textContent = existing ? `K téhle neděli už je zapsáno ${formatDollars(existing.amount)} (${existing.recordedBy}). Uložením ho přepíšeš.` : '';
    };
    $('#cashSunday').addEventListener('change', overwrite);
    overwrite();
    $('#cashForm').onsubmit = async (event) => {
      event.preventDefault();
      const amount = Number(String($('#cashAmount').value).replace(/[\s$]/g, ''));
      const submit = $('#cashForm [type="submit"]');
      submit.disabled = true;
      try {
        await postJson('/api/admin/cash', { sunday: $('#cashSunday').value, amount, note: $('#cashNote').value });
        showToast('Stav kasy zapsán.');
        cashEditing = null;
        navBadgesCache = null;
        loadNavBadges();
        renderCashAdmin();
      } catch (error) {
        alert(error.message);
        submit.disabled = false;
      }
    };
    const cancel = $('#cashCancel');
    if (cancel) cancel.onclick = () => { cashEditing = null; renderCashAdmin(); };
    $$('[data-cash-edit]', list).forEach((button) => {
      button.onclick = () => { cashEditing = button.dataset.cashEdit; renderCashAdmin().then(() => $('#cashForm')?.scrollIntoView({ behavior: 'smooth', block: 'center' })); };
    });
    $$('[data-cash-delete]', list).forEach((button) => {
      button.onclick = async () => {
        if (!confirm(`Smazat stav kasy k neděli ${cashDay(button.dataset.cashDelete)}?`)) return;
        try {
          await postJson('/api/admin/cash', { sunday: button.dataset.cashDelete }, 'DELETE');
          showToast('Zápis smazán.');
          navBadgesCache = null;
          renderCashAdmin();
        } catch (error) {
          alert(error.message);
        }
      };
    });
    const copy = $('#cashCopy');
    if (copy) copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(cashReportText(latest));
        showToast('Report zkopírován — vlož ho třeba na Discord.');
      } catch {
        prompt('Zkopíruj report:', cashReportText(latest));
      }
    };
  }

  // Week ranges (bonuses, finance) start on a day the super admin picks.
  const WEEKDAY_NAMES = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
  const WEEKDAY_FROM = ['neděle', 'pondělí', 'úterý', 'středy', 'čtvrtka', 'pátku', 'soboty'];
  const WEEKDAY_TO = ['neděle', 'pondělí', 'úterý', 'středu', 'čtvrtek', 'pátek', 'sobotu'];
  const WEEKDAY_ON = ['v neděli', 'v pondělí', 'v úterý', 've středu', 've čtvrtek', 'v pátek', 'v sobotu'];
  const weekRuleText = (startDay) => `Týden od ${WEEKDAY_FROM[startDay]} do ${WEEKDAY_TO[(startDay + 6) % 7]}`;
  function weekStartControlHtml(id, label, startDay, canConfigure, onSettingsPage = false) {
    if (!canConfigure || !onSettingsPage) return `<span class="bonus-week-rule">${escapeHtml(weekRuleText(startDay))}${canConfigure ? ' · <a href="#settings/provoz">změnit v Nastavení</a>' : ''}</span>`;
    return `<label class="bonus-week-setting">${escapeHtml(label)}
      <select id="${id}">${[1, 2, 3, 4, 5, 6, 0].map((day) => `<option value="${day}"${day === startDay ? ' selected' : ''}>${WEEKDAY_NAMES[day]}</option>`).join('')}</select>
      <small>končí ${WEEKDAY_ON[(startDay + 6) % 7]}</small>
    </label>`;
  }
  function bindWeekStartControl(id, startDay, endpoint, what, onSaved) {
    const select = $(`#${id}`);
    if (!select) return;
    select.onchange = async () => {
      const day = Number(select.value);
      if (!confirm(`Změnit začátek týdne ${what} na ${WEEKDAY_NAMES[day]}? Položky se podle toho jinak rozdělí do týdnů (žádná se nesmaže ani nezmění).`)) { select.value = String(startDay); return; }
      try {
        await postJson(endpoint, { weekStartDay: day });
        showToast(`Týden ${what} teď začíná: ${WEEKDAY_NAMES[day]}.`);
        onSaved();
      } catch (error) {
        alert(error.message);
        select.value = String(startDay);
      }
    };
  }

  // ---------- Nastavení → Provoz ----------
  // Settings that used to hide inside their pages: week start for bonuses and
  // finance, the MSU exam, and from when the Sunday cash count is required.
  async function renderOperationsSettings() {
    const list = $('#adminList');
    const get = (path) => fetch(path, { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()).catch(() => ({}));
    const [bonuses, finance, msu, cash] = await Promise.all([get('/api/admin/bonuses'), get('/api/admin/expenses'), get('/api/msu'), get('/api/admin/cash/settings')]);
    const bonusDay = bonuses.weekStartDay ?? 1;
    const financeDay = finance.weekStartDay ?? 1;
    list.innerHTML = `
      <section class="settings-card">
        <h2>Týdny</h2>
        <p class="exp-muted">Podle čeho se dělí prémie a pohyby ve Financích do týdnů. Změna nic nesmaže, položky se jen jinak seskupí.${state.isSuperAdmin ? '' : ' Měnit je může super admin.'}</p>
        <div class="settings-row"><b>Prémie</b>${weekStartControlHtml('setBonusWeek', 'Týden začíná', bonusDay, state.isSuperAdmin, true)}</div>
        <div class="settings-row"><b>Finance nemocnice</b>${weekStartControlHtml('setFinanceWeek', 'Týden začíná', financeDay, state.isSuperAdmin, true)}</div>
      </section>
      <section class="settings-card">
        <h2>Zkouška MSU</h2>
        ${msu.ok && msu.roles ? `<form class="exp-form-grid msu-settings" id="msuSettings">
          <label>Časový limit<input type="text" id="msuLimit" value="${escapeHtml(raceTime(msu.limitMs).replace(/,000$/, ''))}" placeholder="4:05" required></label>
          <label class="wide">Role MSU na Discordu<select id="msuRole"><option value="">— bez role —</option>${msu.roles.map((role) => `<option value="${escapeHtml(role.id)}"${role.id === msu.roleId ? ' selected' : ''}>@${escapeHtml(role.name)}</option>`).join('')}</select></label>
          <div class="exp-form-actions"><button type="submit" class="btn primary small">Uložit</button></div>
        </form>
        <p class="exp-muted">Role se přidělí při splnění zkoušky a odebere při odebrání certifikace. Bot musí mít právo „Spravovat role“ a jeho role musí být v seznamu rolí nad rolí MSU.</p>` : '<p class="exp-muted">Nastavení MSU se nepodařilo načíst.</p>'}
      </section>
      <section class="settings-card">
        <h2>Nedělní stav kasy</h2>
        <form class="exp-form-grid" id="cashSettings">
          <label>Povinné zapisovat od neděle<input type="date" id="cashRequiredFrom" value="${escapeHtml(cash.requiredFrom || '')}"></label>
          <div class="exp-form-actions"><button type="submit" class="btn primary small">Uložit</button></div>
        </form>
        <p class="exp-muted">Starší neděle se jako chybějící nehlásí (žádný úkol, tečka ani připomínka na Discordu). Prázdné = vyžaduje se vždy.${cash.updatedBy ? ` Naposledy změnil/a ${escapeHtml(cash.updatedBy)}.` : ''}</p>
      </section>`;
    bindWeekStartControl('setBonusWeek', bonusDay, '/api/admin/bonuses/settings', 'prémií', renderOperationsSettings);
    bindWeekStartControl('setFinanceWeek', financeDay, '/api/admin/expenses/settings', 'financí', renderOperationsSettings);
    $('#msuSettings')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        await postJson('/api/admin/msu/settings', { limit: $('#msuLimit').value, roleId: $('#msuRole').value });
        showToast('Nastavení MSU uloženo.');
        renderOperationsSettings();
      } catch (error) { alert(error.message); }
    });
    $('#cashSettings').onsubmit = async (event) => {
      event.preventDefault();
      try {
        await postJson('/api/admin/cash/settings', { requiredFrom: $('#cashRequiredFrom').value });
        showToast('Uloženo.');
        navBadgesCache = null;
        loadNavBadges();
        renderOperationsSettings();
      } catch (error) { alert(error.message); }
    };
  }

  // ---------- Administrace → Prémie ----------
  // Who was awarded which bonus and why, week by week (Wednesday → Tuesday,
  // bonuses are paid weekly). Ticking "Vyplaceno" writes the bonus into
  // Finance nemocnice; only a super admin can undo that or delete a bonus.
  let bonusWeek = null; // any day of the shown week; null = this week
  let bonusEditing = null;

  async function renderBonusesAdmin() {
    const list = $('#adminList');
    let data;
    try {
      const response = await fetch(`/api/admin/bonuses${bonusWeek ? `?week=${bonusWeek}` : ''}`, { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Prémie se nepodařilo načíst.');
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const { week, overdue } = data;
    const startDay = data.weekStartDay ?? 1;
    const weekRule = weekRuleText(startDay);
    const editing = bonusEditing ? data.bonuses.find((item) => item.id === bonusEditing) : null;
    const form = editing || { discordId: '', amount: '', reason: '', awardedOn: week.current ? todayYmd() : week.start };
    const paidCount = data.bonuses.length - data.unpaidCount;
    list.innerHTML = `
      ${overdue.count ? `<div class="leave-banner warn bonus-overdue" role="alert">
        <b>⚠ Z minulých týdnů ${overdue.count === 1 ? 'visí 1 nevyplacená prémie' : `visí ${czechCount(overdue.count, 'nevyplacená prémie', 'nevyplacené prémie', 'nevyplacených prémií')}`} za ${formatDollars(overdue.total)}.</b>
        <span>${overdue.weeks.map((start) => `<button type="button" class="btn ghost small" data-bonus-goto="${escapeHtml(start)}"${start === week.start ? ' disabled' : ''}>Týden od ${escapeHtml(expenseDay(start))}</button>`).join('')}</span>
      </div>` : ''}
      <div class="exp-week">
        <button type="button" class="btn ghost small" data-bonus-week="-7" aria-label="Předchozí týden">←</button>
        <div class="exp-week-label"><b>${escapeHtml(expenseDay(week.start))} – ${escapeHtml(expenseDay(week.end, true))}</b><small>${week.current ? 'Tento týden' : escapeHtml(weekRule)}</small></div>
        <button type="button" class="btn ghost small" data-bonus-week="7" aria-label="Další týden"${week.current ? ' disabled' : ''}>→</button>
        ${week.current ? '' : '<button type="button" class="btn ghost small" data-bonus-week="now">Tento týden</button>'}
        ${weekStartControlHtml('bonusWeekStart', 'Týden prémií začíná', startDay, data.canConfigure)}
      </div>
      <div class="exp-summary bonus-summary">
        <section class="exp-total">
          <span>Prémie za týden</span>
          <b>${formatDollars(data.total)}</b>
          <small>${data.unpaidCount ? `Čeká na vyplacení ${formatDollars(data.unpaidTotal)} (${czechCount(data.unpaidCount, 'prémie', 'prémie', 'prémií')})` : data.bonuses.length ? 'Všechno vyplacené 👌' : 'Zatím nic'}${paidCount ? ` · vyplaceno: ${paidCount}` : ''}</small>
        </section>
      </div>
      <form class="exp-form" id="bonusForm">
        <h3>${editing ? 'Upravit prémii' : 'Zapsat prémii'}</h3>
        <div class="exp-form-grid">
          <label class="wide">Komu<select id="bonusMember" required>
            <option value="">— vyber —</option>
            ${data.members.map((member) => `<option value="${escapeHtml(member.id)}"${form.discordId === member.id ? ' selected' : ''}>${escapeHtml(member.callsign)} · ${escapeHtml(member.name)}</option>`).join('')}
          </select></label>
          <label>Částka<span class="price-input"><span>$</span><input type="text" id="bonusAmount" inputmode="numeric" maxlength="9" value="${escapeHtml(String(form.amount))}" placeholder="0" required></span></label>
          <label>Udělena<input type="date" id="bonusDate" value="${escapeHtml(form.awardedOn)}" max="${todayYmd()}" required></label>
          <label class="full"><span>Za co <span class="optional">(nepovinné)</span></span><input type="text" id="bonusReason" maxlength="300" value="${escapeHtml(form.reason)}" placeholder="např. vedení školení PD, 50 hodin ve službě"></label>
        </div>
        ${editing?.paidOn ? '<p class="exp-muted">Prémie už je vyplacená — změna částky nebo příjemce se upraví i ve Financích nemocnice.</p>' : ''}
        <div class="exp-form-actions">
          ${editing ? '<button type="button" class="btn ghost small" id="bonusCancel">Zrušit úpravu</button>' : ''}
          <button type="submit" class="btn primary small">${editing ? 'Uložit změny' : 'Zapsat prémii'}</button>
        </div>
      </form>
      <section class="exp-list-wrap">
        <h3>Prémie v tomto týdnu</h3>
        ${data.bonuses.length ? `<div class="exp-list">${data.bonuses.map((item) => {
          const locked = item.paidOn && !data.canUndo;
          return `<div class="bonus-row${item.paidOn ? ' paid' : ''}${item.id === bonusEditing ? ' editing' : ''}">
            <label class="bonus-paid${locked ? ' locked' : ''}" title="${locked ? 'Vyplacení může zrušit jen super admin' : item.paidOn ? 'Zrušit vyplacení' : 'Označit jako vyplacené'}">
              <input type="checkbox" data-bonus-paid="${escapeHtml(item.id)}"${item.paidOn ? ' checked' : ''}${locked ? ' disabled' : ''}>
              <span>Vyplaceno</span>
            </label>
            <span class="bonus-main">
              <b>${escapeHtml(item.memberName)}</b>
              ${item.reason ? `<small>${escapeHtml(item.reason)}</small>` : ''}
              <small class="exp-by">udělena ${escapeHtml(expenseDay(item.awardedOn, true))}${item.createdBy ? ` · zapsal/a ${escapeHtml(item.createdBy)}` : ''}${item.paidOn ? ` · <span class="bonus-paid-note">vyplaceno ${escapeHtml(expenseDay(item.paidOn, true))}${item.paidBy ? ` (${escapeHtml(item.paidBy)})` : ''}</span>` : ''}</small>
            </span>
            <b class="exp-amount">${formatDollars(item.amount)}</b>
            <span class="exp-tools"><button type="button" class="btn ghost small" data-bonus-edit="${escapeHtml(item.id)}">Upravit</button>${data.canUndo ? `<button type="button" class="btn ghost small danger" data-bonus-delete="${escapeHtml(item.id)}">Smazat</button>` : ''}</span>
          </div>`;
        }).join('')}</div>` : '<div class="empty-card">V tomhle týdnu zatím není zapsaná žádná prémie.</div>'}
        ${data.canUndo ? '' : '<p class="exp-muted bonus-perm-note">Smazat prémii nebo zrušit „Vyplaceno“ může jen super admin.</p>'}
      </section>`;

    $$('[data-bonus-week]', list).forEach((button) => {
      button.onclick = () => {
        const step = button.dataset.bonusWeek;
        bonusWeek = step === 'now' ? null : shiftYmd(week.start, Number(step));
        bonusEditing = null;
        renderBonusesAdmin();
      };
    });
    bindWeekStartControl('bonusWeekStart', startDay, '/api/admin/bonuses/settings', 'prémií', () => { bonusWeek = null; renderBonusesAdmin(); });
    $$('[data-bonus-goto]', list).forEach((button) => {
      button.onclick = () => { bonusWeek = button.dataset.bonusGoto; bonusEditing = null; renderBonusesAdmin(); };
    });
    $$('[data-bonus-paid]', list).forEach((box) => {
      box.onchange = async () => {
        const item = data.bonuses.find((row) => row.id === box.dataset.bonusPaid);
        if (!box.checked && !confirm(`Zrušit vyplacení prémie ${formatDollars(item.amount)} — ${item.memberName}?\nVýdaj ve Financích nemocnice se smaže.`)) { box.checked = true; return; }
        box.disabled = true;
        try {
          await postJson('/api/admin/bonuses/paid', { id: item.id, paid: box.checked });
          showToast(box.checked ? 'Vyplaceno — zapsáno do Financí nemocnice.' : 'Vyplacení zrušeno, výdaj smazán.');
          renderBonusesAdmin();
        } catch (error) {
          alert(error.message);
          box.checked = !box.checked;
          box.disabled = false;
        }
      };
    });
    $$('[data-bonus-edit]', list).forEach((button) => {
      button.onclick = () => { bonusEditing = button.dataset.bonusEdit; renderBonusesAdmin().then(() => $('#bonusForm')?.scrollIntoView({ behavior: 'smooth', block: 'center' })); };
    });
    $$('[data-bonus-delete]', list).forEach((button) => {
      button.onclick = async () => {
        const item = data.bonuses.find((row) => row.id === button.dataset.bonusDelete);
        if (!confirm(`Smazat prémii ${formatDollars(item.amount)} — ${item.memberName}?${item.paidOn ? '\nJe vyplacená, takže se smaže i výdaj ve Financích nemocnice.' : ''}`)) return;
        try {
          await postJson('/api/admin/bonuses', { id: item.id }, 'DELETE');
          showToast('Prémie smazána.');
          if (bonusEditing === item.id) bonusEditing = null;
          renderBonusesAdmin();
        } catch (error) {
          alert(error.message);
        }
      };
    });
    $('#bonusForm').onsubmit = async (event) => {
      event.preventDefault();
      const amount = Number(String($('#bonusAmount').value).replace(/[\s$]/g, ''));
      const submit = $('#bonusForm [type="submit"]');
      submit.disabled = true;
      try {
        await postJson('/api/admin/bonuses', { id: editing?.id, discordId: $('#bonusMember').value, amount, reason: $('#bonusReason').value, awardedOn: $('#bonusDate').value });
        showToast(editing ? 'Prémie upravena.' : 'Prémie zapsána.');
        bonusEditing = null;
        const awarded = $('#bonusDate').value;
        if (awarded < week.start || awarded > week.end) bonusWeek = awarded; // jump to the week it landed in
        renderBonusesAdmin();
      } catch (error) {
        alert(error.message);
        submit.disabled = false;
      }
    };
    const cancel = $('#bonusCancel');
    if (cancel) cancel.onclick = () => { bonusEditing = null; renderBonusesAdmin(); };
  }

  // ---------- Administrace → Výdaje nemocnice ----------
  // What the hospital paid on top of the in-game salary, week by week
  // (Wednesday → Tuesday). Recipients: roster members or "other payees"
  // such as the mechanic, who isn't on the roster.
  let expensesWeek = null; // any day of the shown week (YYYY-MM-DD); null = this week
  let expenseEditing = null;
  let expenseDirection = 'out'; // which side the empty form starts on
  let cashStatusCache = null;

  const expenseDay = (ymd, withYear = false) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' });
  const todayYmd = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date());

  async function renderExpensesAdmin() {
    const list = $('#adminList');
    let data;
    try {
      const [response, cash] = await Promise.all([
        fetch(`/api/admin/expenses${expensesWeek ? `?week=${expensesWeek}` : ''}`, { credentials: 'same-origin', cache: 'no-store' }),
        fetch('/api/admin/cash/status', { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()).catch(() => null),
      ]);
      cashStatusCache = cash;
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Výdaje se nepodařilo načíst.');
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const { week, categories, incomeCategories, recipients } = data;
    const allCategories = { ...categories, ...incomeCategories };
    const editing = expenseEditing ? data.expenses.find((item) => item.id === expenseEditing) : null;
    const form = editing || { direction: expenseDirection, spentOn: week.current ? todayYmd() : week.start, amount: '', category: expenseDirection === 'in' ? 'subsidy' : 'bonus', recipient: { kind: expenseDirection === 'in' ? 'none' : 'member', id: '' }, note: '' };
    const direction = form.direction || 'out';
    const recipientValue = form.recipient.kind === 'none' ? 'none:' : `${form.recipient.kind}:${form.recipient.id}`;
    const activePayees = recipients.payees.filter((payee) => payee.active || (form.recipient.kind === 'payee' && payee.id === form.recipient.id));
    const balance = data.income - data.total;
    const previousBalance = data.previousIncome - data.previousTotal;
    const versus = (now, before) => (now || before ? ` · minulý týden ${formatDollars(before)}` : '');
    const breakdown = (rows) => rows.length
      ? `<ul class="exp-breakdown">${rows.map((row) => `<li><span>${escapeHtml(row.label)}<small>${czechCount(row.count, 'položka', 'položky', 'položek')}</small></span><b>${formatDollars(row.total)}</b></li>`).join('')}</ul>`
      : '<p class="exp-muted">Nic.</p>';
    const categoryOptions = (dir, selected) => Object.entries(dir === 'in' ? incomeCategories : categories).map(([key, label]) => `<option value="${key}"${selected === key ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('');
    list.innerHTML = `
      ${cashStatusCache?.due ? `<a class="leave-banner warn cash-due-banner" href="#admin/finance/cash"><b>⚠ Chybí nedělní stav kasy (k ${escapeHtml(czDay(cashStatusCache.sunday))}).</b><span>Zapiš ho v záložce Kasa a týdenní report →</span></a>` : ''}
      <div class="exp-week">
        <button type="button" class="btn ghost small" data-exp-week="-7" aria-label="Předchozí týden">←</button>
        <div class="exp-week-label"><b>${escapeHtml(expenseDay(week.start))} – ${escapeHtml(expenseDay(week.end, true))}</b><small>${week.current ? 'Tento týden' : escapeHtml(weekRuleText(data.weekStartDay ?? 1))}</small></div>
        <button type="button" class="btn ghost small" data-exp-week="7" aria-label="Další týden"${week.current ? ' disabled' : ''}>→</button>
        ${week.current ? '' : '<button type="button" class="btn ghost small" data-exp-week="now">Tento týden</button>'}
        ${weekStartControlHtml('financeWeekStart', 'Týden financí začíná', data.weekStartDay ?? 1, data.canConfigure)}
      </div>
      <div class="fin-totals">
        <section class="fin-total in"><span>Příjmy</span><b>+${formatDollars(data.income)}</b><small>${versus(data.income, data.previousIncome).replace(/^ · /, '') || 'Zatím nic'}</small></section>
        <section class="fin-total out"><span>Výdaje</span><b>−${formatDollars(data.total)}</b><small>${versus(data.total, data.previousTotal).replace(/^ · /, '') || 'Zatím nic'}</small></section>
        <section class="fin-total ${balance > 0 ? 'in' : balance < 0 ? 'out' : ''}"><span>Bilance týdne</span><b>${signedDollars(balance)}</b><small>minulý týden ${signedDollars(previousBalance)}</small></section>
      </div>
      <div class="exp-summary fin-breakdowns">
        <section class="exp-card"><h3>Příjmy podle druhu</h3>${breakdown(data.incomeByCategory)}</section>
        <section class="exp-card"><h3>Výdaje podle druhu</h3>${breakdown(data.byCategory)}</section>
        <section class="exp-card"><h3>Výdaje podle lidí</h3>${breakdown(data.byRecipient)}</section>
      </div>
      <form class="exp-form" id="expForm">
        <div class="fin-form-head">
          <h3>${editing ? 'Upravit položku' : 'Zapsat pohyb'}</h3>
          <div class="fin-dir" role="radiogroup" aria-label="Příjem nebo výdaj">
            <label class="out"><input type="radio" name="expDir" value="out"${direction === 'out' ? ' checked' : ''}${editing?.fromBonus ? ' disabled' : ''}><span>− Výdaj</span></label>
            <label class="in"><input type="radio" name="expDir" value="in"${direction === 'in' ? ' checked' : ''}${editing?.fromBonus ? ' disabled' : ''}><span>+ Příjem</span></label>
          </div>
        </div>
        <div class="exp-form-grid">
          <label>Datum<input type="date" id="expDate" value="${escapeHtml(form.spentOn)}" max="${todayYmd()}" required></label>
          <label><span id="expCategoryLabel">${direction === 'in' ? 'Druh příjmu' : 'Za co'}</span><select id="expCategory">${categoryOptions(direction, form.category)}</select></label>
          <label class="wide"><span id="expRecipientLabel">${direction === 'in' ? 'Od koho' : 'Komu'}</span><select id="expRecipient" required>
            <option value="">— vyber —</option>
            <option value="none:"${recipientValue === 'none:' ? ' selected' : ''}>Nikdo konkrétní (stát, firma, faktura…)</option>
            <optgroup label="Zaměstnanci">${recipients.members.map((member) => `<option value="member:${escapeHtml(member.id)}"${recipientValue === `member:${member.id}` ? ' selected' : ''}>${escapeHtml(member.callsign)} · ${escapeHtml(member.name)}</option>`).join('')}</optgroup>
            ${activePayees.length ? `<optgroup label="Další osoby a firmy">${activePayees.map((payee) => `<option value="payee:${escapeHtml(payee.id)}"${recipientValue === `payee:${payee.id}` ? ' selected' : ''}>${escapeHtml(payee.name)}${payee.label ? ` (${escapeHtml(payee.label)})` : ''}</option>`).join('')}</optgroup>` : ''}
          </select></label>
          <label>Částka<span class="price-input"><span>$</span><input type="text" id="expAmount" inputmode="numeric" maxlength="9" value="${escapeHtml(String(form.amount))}" placeholder="0" required></span></label>
          <label class="wider"><span>Poznámka <span class="optional" id="expNoteHint">(nepovinné)</span></span><input type="text" id="expNote" maxlength="300" value="${escapeHtml(form.note)}" placeholder="${direction === 'in' ? 'např. dotace od města na vybavení' : 'např. prémie za školení PD, letecký průkaz — kurz 12. 9.'}"></label>
        </div>
        <p class="exp-warn" id="expLicenseWarn" role="status" hidden></p>
        <div class="exp-form-actions">
          ${editing ? '<button type="button" class="btn ghost small" id="expCancel">Zrušit úpravu</button>' : ''}
          <button type="submit" class="btn primary small" id="expSubmit">${editing ? 'Uložit změny' : direction === 'in' ? 'Zapsat příjem' : 'Zapsat výdaj'}</button>
        </div>
      </form>
      <section class="exp-list-wrap">
        <h3>Pohyby v tomto týdnu</h3>
        ${data.expenses.length ? `<div class="exp-list">${data.expenses.map((item) => `
          <div class="exp-row ${item.direction}${item.id === expenseEditing ? ' editing' : ''}">
            <span class="exp-date">${escapeHtml(expenseDay(item.spentOn))}</span>
            <span class="exp-main"><b>${escapeHtml(item.recipient.name || allCategories[item.category] || (item.direction === 'in' ? 'Příjem' : 'Výdaj'))}</b><small><span class="exp-chip ${item.direction}">${escapeHtml(allCategories[item.category] || item.category)}</span>${item.fromBonus ? '<a class="exp-chip exp-chip-link" href="#admin/bonuses">ze seznamu prémií</a>' : ''}${item.note ? ` ${escapeHtml(item.note)}` : ''}</small><small class="exp-by">zapsal/a ${escapeHtml(item.createdBy)}${item.updatedAt !== item.createdAt ? ` · upravil/a ${escapeHtml(item.updatedBy)}` : ''}</small></span>
            <b class="exp-amount ${item.direction}">${item.direction === 'in' ? '+' : '−'}${formatDollars(item.amount)}</b>
            <span class="exp-tools">${item.fromBonus ? '<a class="btn ghost small" href="#admin/bonuses" title="Částku a příjemce uprav v Prémiích">Upravit v Prémiích</a>' : `<button type="button" class="btn ghost small" data-exp-edit="${escapeHtml(item.id)}">Upravit</button>`}${item.fromBonus && !state.isSuperAdmin ? '' : `<button type="button" class="btn ghost small danger" data-exp-delete="${escapeHtml(item.id)}">Smazat</button>`}</span>
          </div>`).join('')}</div>` : '<div class="empty-card">V tomhle týdnu zatím není zapsaný žádný příjem ani výdaj.</div>'}
      </section>
      <details class="exp-payees"${recipients.payees.length ? '' : ' open'}>
        <summary>Další osoby a firmy mimo Zaměstnance (${recipients.payees.filter((payee) => payee.active).length})</summary>
        <p class="exp-muted">Komu nemocnice platí nebo kdo platí jí, ale není v Zaměstnancích — třeba údržbář nebo firma. Vyřazený zmizí z výběru, jeho staré položky zůstanou.</p>
        ${recipients.payees.length ? `<ul class="exp-payee-list">${recipients.payees.map((payee) => `<li class="${payee.active ? '' : 'archived'}"><span><b>${escapeHtml(payee.name)}</b>${payee.label ? ` <small>${escapeHtml(payee.label)}</small>` : ''}</span><button type="button" class="btn ghost small" data-payee-toggle="${escapeHtml(payee.id)}" data-active="${payee.active ? '1' : '0'}">${payee.active ? 'Vyřadit' : 'Vrátit'}</button></li>`).join('')}</ul>` : ''}
        <form class="exp-payee-form" id="payeeForm">
          <input type="text" id="payeeName" maxlength="80" placeholder="Jméno, např. Joe Wrench" required>
          <input type="text" id="payeeLabel" maxlength="60" placeholder="Označení, např. Údržbář">
          <button type="submit" class="btn ghost small">Přidat</button>
        </form>
      </details>`;

    bindWeekStartControl('financeWeekStart', data.weekStartDay ?? 1, '/api/admin/expenses/settings', 'financí', () => { expensesWeek = null; renderExpensesAdmin(); });
    // switching income ↔ expense swaps the category list and wording
    const syncDirection = () => {
      const dir = $('input[name="expDir"]:checked')?.value || 'out';
      const current = $('#expCategory').value;
      $('#expCategory').innerHTML = categoryOptions(dir, current);
      $('#expCategoryLabel').textContent = dir === 'in' ? 'Druh příjmu' : 'Za co';
      $('#expRecipientLabel').textContent = dir === 'in' ? 'Od koho' : 'Komu';
      $('#expNote').placeholder = dir === 'in' ? 'např. dotace od města na vybavení' : 'např. prémie za školení PD, letecký průkaz — kurz 12. 9.';
      if (!editing) $('#expSubmit').textContent = dir === 'in' ? 'Zapsat příjem' : 'Zapsat výdaj';
      updateNoteHint();
      updateLicenseWarning();
    };
    const updateNoteHint = () => { $('#expNoteHint').textContent = ['other', 'income_other'].includes($('#expCategory').value) ? '(povinné u „Jiné“)' : '(nepovinné)'; };
    $$('input[name="expDir"]', list).forEach((radio) => radio.addEventListener('change', () => { expenseDirection = radio.value; syncDirection(); }));
    $('#expCategory').addEventListener('change', updateNoteHint);
    updateNoteHint();
    $$('[data-exp-week]', list).forEach((button) => {
      button.onclick = () => {
        const step = button.dataset.expWeek;
        expensesWeek = step === 'now' ? null : shiftYmd(week.start, Number(step));
        expenseEditing = null;
        renderExpensesAdmin();
      };
    });
    // A pilot licence is normally paid once — say so before paying it again.
    const earlierLicenses = () => {
      if ($('#expCategory').value !== 'license') return [];
      return (data.licensesPaid?.[$('#expRecipient').value] || []).filter((item) => item.id !== editing?.id);
    };
    const updateLicenseWarning = () => {
      const earlier = earlierLicenses();
      const box = $('#expLicenseWarn');
      box.hidden = !earlier.length;
      box.textContent = earlier.length
        ? `⚠ ${$('#expRecipient').selectedOptions[0]?.textContent.trim()} už letecký průkaz proplacený má: ${earlier.map((item) => `${expenseDay(item.spentOn, true)} (${formatDollars(item.amount)}${item.by ? `, zapsal/a ${item.by}` : ''})`).join('; ')}.`
        : '';
    };
    $('#expCategory').addEventListener('change', updateLicenseWarning);
    $('#expRecipient').addEventListener('change', updateLicenseWarning);
    updateLicenseWarning();
    $('#expForm').onsubmit = async (event) => {
      event.preventDefault();
      const [kind, id] = $('#expRecipient').value.split(':');
      if (!kind) { alert($('input[name="expDir"]:checked')?.value === 'in' ? 'Vyber, od koho peníze jsou (nebo „Nikdo konkrétní“).' : 'Vyber, komu se platí (nebo „Nikdo konkrétní“).'); return; }
      if (earlierLicenses().length && !confirm(`${$('#expLicenseWarn').textContent.replace(/^⚠ /, '')}\n\nOpravdu ho proplatit znovu?`)) return;
      const amount = Number(String($('#expAmount').value).replace(/[\s$]/g, ''));
      const submit = $('#expForm [type="submit"]');
      submit.disabled = true;
      try {
        await postJson('/api/admin/expenses', { id: editing?.id, spentOn: $('#expDate').value, amount, category: $('#expCategory').value, recipient: { kind, id }, note: $('#expNote').value });
        showToast(editing ? 'Položka upravena.' : $('input[name="expDir"]:checked')?.value === 'in' ? 'Příjem zapsán.' : 'Výdaj zapsán.');
        expenseEditing = null;
        const spent = $('#expDate').value;
        if (spent < week.start || spent > week.end) expensesWeek = spent; // jump to the week it landed in
        renderExpensesAdmin();
      } catch (error) {
        alert(error.message);
        submit.disabled = false;
      }
    };
    const cancel = $('#expCancel');
    if (cancel) cancel.onclick = () => { expenseEditing = null; renderExpensesAdmin(); };
    $$('[data-exp-edit]', list).forEach((button) => {
      button.onclick = () => { expenseEditing = button.dataset.expEdit; renderExpensesAdmin().then(() => $('#expForm')?.scrollIntoView({ behavior: 'smooth', block: 'center' })); };
    });
    $$('[data-exp-delete]', list).forEach((button) => {
      button.onclick = async () => {
        const item = data.expenses.find((row) => row.id === button.dataset.expDelete);
        if (!confirm(`Smazat ${item.direction === 'in' ? 'příjem' : 'výdaj'} ${formatDollars(item.amount)} — ${item.recipient.name || 'bez jména'}?${item.fromBonus ? '\nPrémie v seznamu prémií se vrátí mezi nevyplacené.' : ''}`)) return;
        try {
          await postJson('/api/admin/expenses', { id: item.id }, 'DELETE');
          showToast('Smazáno.');
          if (expenseEditing === item.id) expenseEditing = null;
          renderExpensesAdmin();
        } catch (error) {
          alert(error.message);
        }
      };
    });
    $('#payeeForm').onsubmit = async (event) => {
      event.preventDefault();
      try {
        await postJson('/api/admin/expenses/payees', { name: $('#payeeName').value, label: $('#payeeLabel').value });
        showToast('Přidáno.');
        renderExpensesAdmin().then(() => { const details = $('.exp-payees'); if (details) details.open = true; });
      } catch (error) {
        alert(error.message);
      }
    };
    $$('[data-payee-toggle]', list).forEach((button) => {
      button.onclick = async () => {
        try {
          await postJson('/api/admin/expenses/payees', { id: button.dataset.payeeToggle, active: button.dataset.active !== '1' });
          renderExpensesAdmin().then(() => { const details = $('.exp-payees'); if (details) details.open = true; });
        } catch (error) {
          alert(error.message);
        }
      };
    });
  }

  async function renderPricingAdmin() {
    const list = $('#adminList');
    try {
      await loadPricing();
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const { sections } = pricingCache;
    const itemRow = (item) => `
      <div class="price-edit-row" data-item-id="${escapeHtml(item.id)}">
        <input type="text" data-field="name" maxlength="120" value="${escapeHtml(item.name)}" aria-label="Název úkonu">
        <label class="price-input"><span>$</span><input type="text" inputmode="numeric" data-field="price" maxlength="8" value="${item.price}" aria-label="Cena v dolarech"></label>
        <input type="text" data-field="note" maxlength="200" value="${escapeHtml(item.note)}" placeholder="Poznámka (nepovinné)" aria-label="Poznámka">
        <span class="price-row-tools">
          <button type="button" class="btn ghost small" data-move-item="-1" aria-label="Posunout výš">↑</button>
          <button type="button" class="btn ghost small" data-move-item="1" aria-label="Posunout níž">↓</button>
          <button type="button" class="btn ghost small danger" data-delete-item aria-label="Smazat úkon">×</button>
        </span>
      </div>`;
    list.innerHTML = `
      <p class="edit-note pricing-admin-note">Úpravy se ukládají samy, jakmile opustíš pole. Ceny jsou celé dolary. Kalkulačku faktury najdou všichni v menu <a href="#pricing">Ceník a faktura</a>.</p>
      <div class="pricing-admin">
        ${sections.map((section) => `
          <section class="price-edit-section" data-section-id="${escapeHtml(section.id)}">
            <div class="price-edit-head">
              <input type="text" class="price-section-name" maxlength="80" value="${escapeHtml(section.name)}" aria-label="Název sekce">
              <span class="price-row-tools">
                <button type="button" class="btn ghost small" data-move-section="-1" aria-label="Posunout sekci výš">↑</button>
                <button type="button" class="btn ghost small" data-move-section="1" aria-label="Posunout sekci níž">↓</button>
                <button type="button" class="btn ghost small danger" data-delete-section>Smazat sekci</button>
              </span>
            </div>
            <div class="price-edit-rows">${section.items.map(itemRow).join('') || '<p class="edit-note">Sekce zatím nemá žádný úkon.</p>'}</div>
            <form class="price-edit-row price-add-row" data-add-item>
              <input type="text" name="name" maxlength="120" placeholder="Nový úkon, např. Dlaha na zlomeninu" aria-label="Název nového úkonu" required>
              <label class="price-input"><span>$</span><input type="text" inputmode="numeric" name="price" maxlength="8" placeholder="0" aria-label="Cena v dolarech" required></label>
              <input type="text" name="note" maxlength="200" placeholder="Poznámka (nepovinné)" aria-label="Poznámka">
              <button type="submit" class="btn primary small">+ Přidat</button>
            </form>
          </section>`).join('')}
        <form class="price-new-section" id="priceNewSection">
          <input type="text" name="name" maxlength="80" placeholder="Nová sekce, např. Zlomeniny, Střelné rány…" aria-label="Název nové sekce" required>
          <button type="submit" class="btn primary">+ Přidat sekci</button>
        </form>
      </div>`;

    const reload = () => renderPricingAdmin();
    const fail = (error) => alert(error.message || 'Uložení se nepovedlo.');
    const digits = (input) => input.addEventListener('input', () => { input.value = input.value.replace(/[^0-9]/g, ''); });
    $$('input[data-field="price"], input[name="price"]', list).forEach(digits);

    $$('.price-edit-section', list).forEach((sectionEl) => {
      const sectionId = sectionEl.dataset.sectionId;
      const nameInput = $('.price-section-name', sectionEl);
      nameInput.onchange = () => postJson('/api/admin/pricing/section', { id: sectionId, name: nameInput.value }).then(() => showToast('Sekce uložena.')).catch(fail);
      $$('[data-move-section]', sectionEl).forEach((button) => button.onclick = () => postJson('/api/admin/pricing/move', { kind: 'section', id: sectionId, dir: Number(button.dataset.moveSection) }).then(reload).catch(fail));
      $('[data-delete-section]', sectionEl).onclick = () => {
        const count = $$('.price-edit-row[data-item-id]', sectionEl).length;
        if (!confirm(`Smazat sekci „${nameInput.value}“${count ? ` i s ${czechCount(count, 'úkonem', 'úkony', 'úkony')}` : ''}?`)) return;
        postJson('/api/admin/pricing/section', { id: sectionId }, 'DELETE').then(reload).catch(fail);
      };
      $$('.price-edit-row[data-item-id]', sectionEl).forEach((row) => {
        const save = () => {
          const value = (field) => $(`[data-field="${field}"]`, row).value;
          postJson('/api/admin/pricing/item', { id: row.dataset.itemId, sectionId, name: value('name'), price: Number(value('price')), note: value('note') })
            .then(() => showToast('Úkon uložen.'))
            .catch(fail);
        };
        $$('[data-field]', row).forEach((input) => { input.onchange = save; });
        $$('[data-move-item]', row).forEach((button) => button.onclick = () => postJson('/api/admin/pricing/move', { kind: 'item', id: row.dataset.itemId, dir: Number(button.dataset.moveItem) }).then(reload).catch(fail));
        $('[data-delete-item]', row).onclick = () => {
          if (!confirm(`Smazat úkon „${$('[data-field="name"]', row).value}“?`)) return;
          postJson('/api/admin/pricing/item', { id: row.dataset.itemId }, 'DELETE').then(reload).catch(fail);
        };
      });
      $('[data-add-item]', sectionEl).onsubmit = (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const field = (name) => form.elements.namedItem(name).value;
        postJson('/api/admin/pricing/item', { sectionId, name: field('name'), price: Number(field('price')), note: field('note') })
          .then(async () => { await reload(); $(`.price-edit-section[data-section-id="${CSS.escape(sectionId)}"] [data-add-item] input[name="name"]`)?.focus(); })
          .catch(fail);
      };
    });
    $('#priceNewSection').onsubmit = (event) => {
      event.preventDefault();
      postJson('/api/admin/pricing/section', { name: event.currentTarget.elements.namedItem('name').value })
        .then(async () => { await reload(); $$('[data-add-item] input[name="name"]', list).pop()?.focus(); })
        .catch(fail);
    };
  }

  // ---------- uniforms ("Oblečení") ----------
  // Members get only their own rank's uniforms from the server; admins get all
  // of them plus the rank list, and can filter/edit here.
  let uniformsCache = null;
  let uniformsFilter = 'all';
  // null = the rank-based "Oblečení" page; a department id = that
  // department's own uniforms (its optional "Oblečení" section).
  let uniformsDepartmentId = null;

  async function renderUniforms() {
    uniformsDepartmentId = null;
    document.title = 'Oblečení · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>SLUŽBA</div><h1>Oblečení</h1><p id="uniformsIntro">Předepsané oblečení pro tvou hodnost.</p></header>
      <div id="uniformsBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    await loadUniforms();
  }

  async function loadUniforms() {
    const departmentId = uniformsDepartmentId;
    try {
      const response = await fetch(`/api/uniforms${departmentId ? `?department=${encodeURIComponent(departmentId)}` : ''}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst oblečení.');
      // Switched between a department's uniforms and the rank page meanwhile.
      if (departmentId !== uniformsDepartmentId) return;
      uniformsCache = result;
      renderUniformsBody();
    } catch (error) {
      const container = $('#uniformsBody');
      if (container) container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst oblečení.')}</div>`;
    }
  }

  function uniformImageHtml(image, canManage) {
    const url = `/api/uniforms/images?id=${encodeURIComponent(image.id)}`;
    return `<div class="uniform-photo">
      <a href="${url}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(image.filename)}"><img src="${url}" alt="${escapeHtml(image.filename)}" loading="lazy"></a>
      ${canManage ? `<button type="button" class="dept-attachment-remove" data-uniform-image-delete="${escapeHtml(image.id)}" aria-label="Smazat obrázek ${escapeHtml(image.filename)}">×</button>` : ''}
    </div>`;
  }

  const UNIFORM_SIDES = [
    { key: 'female', label: 'Ženy', icon: 'female' },
    { key: 'male', label: 'Muži', icon: 'male' },
  ];

  // FiveM clothing parts every new uniform starts with (order matters); an
  // admin can drop any of them or add others.
  const UNIFORM_PART_TEMPLATE = ['Scarf and chains', 'Jackets', 'Shirt', 'Body Armor', 'Bags and Parachute', 'Hands', 'Legs', 'Shoes', 'Decals', 'Masks'];

  function uniformPartsTableHtml(parts) {
    const filled = (parts || []).filter((part) => part.model || part.textures.length);
    if (!filled.length) return '';
    return `<table class="uniform-parts">
      <thead><tr><th scope="col">Část</th><th scope="col">Model</th><th scope="col">Textura</th></tr></thead>
      <tbody>${filled.map((part) => `<tr>
        <th scope="row">${escapeHtml(part.label)}</th>
        <td class="uniform-num">${escapeHtml(part.model) || '–'}</td>
        <td>${part.textures.length ? part.textures.map((texture) => `<span class="uniform-texture">${escapeHtml(texture)}</span>`).join('<span class="uniform-texture-or">nebo</span>') : '–'}</td>
      </tr>`).join('')}</tbody>
    </table>`;
  }

  function uniformSideHtml(uniform, side, canManage) {
    const { body, images, parts = [] } = uniform[side.key] || { body: '', images: [] };
    const partsHtml = uniformPartsTableHtml(parts);
    const isEmpty = !body && !images.length && !partsHtml;
    const hasGallery = images.length || canManage;
    return `<section class="uniform-side" aria-label="${side.label}">
      <h3 class="uniform-side-head">${icon(side.icon)}${side.label}</h3>
      <div class="uniform-side-content${hasGallery ? ' has-gallery' : ''}">
      ${hasGallery ? `<div class="uniform-gallery">
        ${images.map((image) => uniformImageHtml(image, canManage)).join('')}
        ${canManage && !images.length ? `<label class="uniform-photo-add">
          <input type="file" data-uniform-image-upload="${escapeHtml(uniform.id)}" data-gender="${side.key}" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
          <span>+ Obrázek</span>
        </label>` : ''}
      </div>` : ''}
      ${partsHtml}
      ${body ? `<div class="uniform-body">${markdownToHtml(body, `uniform-${uniform.id}-${side.key}`)}</div>` : ''}
      ${isEmpty && !canManage ? '<p class="uniform-side-empty">Zatím nezadáno.</p>' : ''}
      </div>
    </section>`;
  }

  function uniformCardHtml(uniform, canManage) {
    return `<article class="uniform-card" data-uniform-id="${escapeHtml(uniform.id)}">
      <div class="uniform-card-head">
        <div>
          <h2>${escapeHtml(uniform.title)}${uniform.variant ? ` <span class="uniform-variant">${escapeHtml(uniform.variant)}</span>` : ''}</h2>
          ${canManage ? `<div class="uniform-ranks">${(uniform.tags || []).map((tag) => `<span class="uniform-rank-chip">${escapeHtml(tag)}</span>`).join('')}</div>` : ''}
        </div>
        ${canManage ? `<div class="dept-section-actions">
          <button type="button" class="edit-btn" data-uniform-edit="${escapeHtml(uniform.id)}">${icon('note')}Upravit</button>
          <button type="button" class="btn ghost small danger" data-uniform-delete="${escapeHtml(uniform.id)}">Smazat</button>
        </div>` : ''}
      </div>
      <div class="uniform-sides">${UNIFORM_SIDES.map((side) => uniformSideHtml(uniform, side, canManage)).join('')}</div>
      ${canManage && uniform.updatedAt ? `<small class="uniform-meta">Upraveno ${escapeHtml(formatEditDate(uniform.updatedAt))}${uniform.updatedBy ? ` · ${escapeHtml(uniform.updatedBy)}` : ''}</small>` : ''}
    </article>`;
  }

  function renderUniformsBody() {
    const container = $('#uniformsBody');
    if (!container || !uniformsCache) return;
    const { canManage, myTag, ranks, uniforms } = uniformsCache;
    const intro = $('#uniformsIntro');

    if (uniformsDepartmentId) {
      container.innerHTML = `
        ${canManage ? '<div class="uniform-toolbar"><button type="button" class="btn primary" id="uniformAddBtn">+ Přidat oblečení</button></div>' : ''}
        <div id="uniformEditorPanel"></div>
        <div class="uniform-list">
          ${uniforms.map((uniform) => uniformCardHtml(uniform, canManage)).join('') || `<div class="empty-card">${canManage ? 'Oddělení zatím nemá žádné oblečení — přidej první.' : 'Oddělení zatím nemá žádné oblečení zadané.'}</div>`}
        </div>`;
      if (canManage) bindUniformActions(container, uniforms);
      return;
    }

    if (!canManage && !myTag) {
      if (intro) intro.textContent = 'Oblečení se zobrazuje podle hodnosti z tvé volačky.';
      container.innerHTML = '<div class="empty-card">Zatím nemáš v systému volačku, takže nevíme, jakou máš hodnost. Přihlas se znovu s přezdívkou ve tvaru „[Hodnost] Jméno“ na Discordu.</div>';
      return;
    }
    if (intro) {
      intro.innerHTML = canManage
        ? `Jako správce vidíš oblečení všech hodností a můžeš ho přidávat a upravovat.${myTag ? ` Tvoje hodnost: <b>${escapeHtml(myTag)}</b>.` : ''}`
        : `Předepsané oblečení pro tvou hodnost <b>${escapeHtml(myTag)}</b>.`;
    }

    if (canManage && uniformsFilter !== 'all' && !ranks.some((rank) => rank.tag === uniformsFilter)) uniformsFilter = 'all';
    const visible = canManage && uniformsFilter !== 'all'
      ? uniforms.filter((uniform) => (uniform.tags || []).includes(uniformsFilter))
      : uniforms;
    const countFor = (tag) => uniforms.filter((uniform) => (uniform.tags || []).includes(tag)).length;
    const emptyText = canManage
      ? (uniformsFilter === 'all' ? 'Zatím tu žádné oblečení není — přidej první.' : `Pro hodnost ${uniformsFilter} zatím žádné oblečení není.`)
      : `Pro hodnost ${myTag} zatím není žádné oblečení zadané.`;

    container.innerHTML = `
      ${canManage ? `<div class="uniform-toolbar">
        <select class="roster-filter-select" id="uniformRankFilter" aria-label="Filtrovat podle hodnosti">
          <option value="all">Všechny hodnosti (${uniforms.length})</option>
          ${ranks.map((rank) => `<option value="${escapeHtml(rank.tag)}"${uniformsFilter === rank.tag ? ' selected' : ''}>${escapeHtml(rank.tag)} — ${escapeHtml(rank.names.join(', '))} (${countFor(rank.tag)})</option>`).join('')}
        </select>
        <button type="button" class="btn primary" id="uniformAddBtn">+ Přidat oblečení</button>
      </div>` : ''}
      <div id="uniformEditorPanel"></div>
      <div class="uniform-list">
        ${visible.map((uniform) => uniformCardHtml(uniform, canManage)).join('') || `<div class="empty-card">${escapeHtml(emptyText)}</div>`}
      </div>`;

    if (!canManage) return;
    $('#uniformRankFilter').onchange = (event) => { uniformsFilter = event.target.value; renderUniformsBody(); };
    bindUniformActions(container, uniforms);
  }

  function bindUniformActions(container, uniforms) {
    $('#uniformAddBtn').onclick = () => openUniformEditor(null);
    $$('[data-uniform-edit]', container).forEach((button) => button.onclick = () => openUniformEditor(uniforms.find((u) => u.id === button.dataset.uniformEdit)));
    $$('[data-uniform-delete]', container).forEach((button) => button.onclick = () => deleteUniformFor(button.dataset.uniformDelete));
    $$('[data-uniform-image-upload]', container).forEach((input) => input.onchange = () => uploadUniformImage(input));
    $$('[data-uniform-image-delete]', container).forEach((button) => button.onclick = () => deleteUniformImageFor(button.dataset.uniformImageDelete));
  }

  function openUniformEditor(uniform) {
    if ($('.content-editor')) return;
    const { ranks } = uniformsCache;
    const card = uniform ? $(`.uniform-card[data-uniform-id="${CSS.escape(uniform.id)}"]`) : null;
    const selectedTags = new Set(uniform ? (uniform.tags || []) : (uniformsFilter !== 'all' ? [uniformsFilter] : []));
    const editor = document.createElement('div');
    editor.className = 'content-editor uniform-editor';
    editor.innerHTML = `
      <div class="content-editor-head">
        <b>${uniform ? 'Upravit oblečení' : 'Nové oblečení'}</b>
      </div>
      <input type="text" class="content-editor-title" id="uniformTitleInput" placeholder="Název, např. Služební uniforma" maxlength="120" value="${escapeHtml(uniform?.title || '')}">
      <input type="text" class="content-editor-title uniform-variant-input" id="uniformVariantInput" placeholder="Varianta (nepovinné), např. Letní / Zimní" maxlength="60" value="${escapeHtml(uniform?.variant || '')}">
      ${uniformsDepartmentId ? '' : `<fieldset class="uniform-rank-picker">
        <legend>Pro které hodnosti platí</legend>
        ${ranks.map((rank) => `<label><input type="checkbox" value="${escapeHtml(rank.tag)}"${selectedTags.has(rank.tag) ? ' checked' : ''}> <b>${escapeHtml(rank.tag)}</b> <small>${escapeHtml(rank.names.join(', '))}</small></label>`).join('')}
      </fieldset>`}
      <div class="uniform-sides">
        ${UNIFORM_SIDES.map((side) => `<div class="uniform-side">
          <h3 class="uniform-side-head">${icon(side.icon)}${side.label}</h3>
          <div class="uniform-parts-editor" data-parts="${side.key}">
            <div class="uniform-part-row uniform-part-head" aria-hidden="true"><span>Část</span><span>Model</span><span>Textura <small>(víc = kterákoli z nich)</small></span><span></span></div>
            <div data-part-rows></div>
            <div class="uniform-part-add">
              <input type="text" data-part-new maxlength="40" placeholder="Další část, např. Hats" list="uniformPartNames" aria-label="Název další části (${side.label})">
              <button type="button" class="btn ghost small" data-part-add>+ Přidat část</button>
            </div>
          </div>
          <label class="uniform-notes-label" for="uniformBody-${side.key}">Poznámky (nepovinné)</label>
          <textarea class="content-editor-text" id="uniformBody-${side.key}" data-side="${side.key}" spellcheck="true" lang="cs" placeholder="Např. doplňky, kdy se nosí, na co si dát pozor…">${escapeHtml(uniform?.[side.key]?.body || '')}</textarea>
          <div class="content-editor-preview" data-preview="${side.key}" hidden></div>
        </div>`).join('')}
      </div>
      <datalist id="uniformPartNames">${UNIFORM_PART_TEMPLATE.map((name) => `<option value="${escapeHtml(name)}"></option>`).join('')}</datalist>
      <p class="content-editor-error" role="alert" hidden></p>
      <div class="content-editor-actions">
        <button class="btn primary small" type="button" data-ce="save">${uniform ? 'Uložit' : 'Přidat'}</button>
        <button class="btn ghost small" type="button" data-ce="preview">Náhled</button>
        <button class="btn ghost small" type="button" data-ce="cancel">Zrušit</button>
      </div>
      ${uniform ? '' : '<p class="edit-note">Obrázky přidáš po uložení přímo na kartě oblečení.</p>'}`;
    if (card) { card.hidden = true; card.after(editor); } else { $('#uniformEditorPanel').appendChild(editor); }
    enhanceMarkdownEditor(editor, 'textarea[data-side]', { compact: true });

    // Clothing parts: the uniform's own list, or the default template for a
    // new uniform (and for older ones saved before parts existed).
    const digitsOnly = (input) => input.addEventListener('input', () => { input.value = input.value.replace(/[^0-9]/g, ''); });
    const textureInput = (value = '') => {
      const wrap = document.createElement('span');
      wrap.className = 'uniform-texture-input';
      wrap.innerHTML = `<input type="text" inputmode="numeric" maxlength="5" data-texture value="${escapeHtml(value)}" aria-label="Textura"><button type="button" data-texture-remove aria-label="Odebrat texturu">×</button>`;
      digitsOnly($('input', wrap));
      $('[data-texture-remove]', wrap).onclick = () => {
        const list = wrap.parentElement;
        if ($$('[data-texture]', list).length > 1) wrap.remove(); else $('input', wrap).value = '';
      };
      return wrap;
    };
    const partRow = (part) => {
      const row = document.createElement('div');
      row.className = 'uniform-part-row';
      row.dataset.partRow = '';
      row.innerHTML = `
        <span class="uniform-part-label" data-label>${escapeHtml(part.label)}</span>
        <input type="text" inputmode="numeric" maxlength="5" class="uniform-num-input" data-model value="${escapeHtml(part.model || '')}" aria-label="Model: ${escapeHtml(part.label)}">
        <div class="uniform-textures"><button type="button" class="uniform-texture-add" data-texture-add title="Přidat další texturu" aria-label="Přidat texturu">+</button></div>
        <button type="button" class="uniform-part-remove" data-part-remove aria-label="Odebrat část ${escapeHtml(part.label)}">×</button>`;
      digitsOnly($('[data-model]', row));
      const textures = $('.uniform-textures', row);
      const addButton = $('[data-texture-add]', row);
      (part.textures?.length ? part.textures : ['']).forEach((value) => textures.insertBefore(textureInput(value), addButton));
      addButton.onclick = () => { const input = textureInput(); textures.insertBefore(input, addButton); $('input', input).focus(); };
      $('[data-part-remove]', row).onclick = () => row.remove();
      return row;
    };
    $$('[data-parts]', editor).forEach((box) => {
      const saved = uniform?.[box.dataset.parts]?.parts || [];
      const rows = $('[data-part-rows]', box);
      (saved.length ? saved : UNIFORM_PART_TEMPLATE.map((label) => ({ label, model: '', textures: [] }))).forEach((part) => rows.appendChild(partRow(part)));
      const nameInput = $('[data-part-new]', box);
      const addPart = () => {
        const label = nameInput.value.replace(/\s+/g, ' ').trim();
        if (!label) { nameInput.focus(); return; }
        const row = partRow({ label, model: '', textures: [] });
        rows.appendChild(row);
        nameInput.value = '';
        $('[data-model]', row).focus();
      };
      $('[data-part-add]', box).onclick = addPart;
      nameInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); addPart(); } });
    });
    const readParts = (key) => $$(`[data-parts="${key}"] [data-part-row]`, editor).map((row) => ({
      label: $('[data-label]', row).textContent,
      model: $('[data-model]', row).value.trim(),
      textures: $$('[data-texture]', row).map((input) => input.value.trim()).filter(Boolean),
    }));

    const textareas = $$('textarea[data-side]', editor);
    const previews = $$('[data-preview]', editor);
    const refreshPreviews = () => previews.forEach((box) => {
      box.innerHTML = markdownToHtml($(`#uniformBody-${box.dataset.preview}`, editor).value, `uniform-preview-${box.dataset.preview}`);
    });
    const errorBox = $('.content-editor-error', editor);
    const buttons = $$('[data-ce]', editor);
    const showError = (text) => { errorBox.textContent = text; errorBox.hidden = !text; };
    const close = () => { editor.remove(); if (card) card.hidden = false; };
    $('#uniformTitleInput', editor).focus();

    $('[data-ce="save"]', editor).onclick = async () => {
      showError('');
      const title = $('#uniformTitleInput', editor).value.trim();
      const tags = $$('.uniform-rank-picker input:checked', editor).map((input) => input.value);
      if (!title) { showError('Vyplň název oblečení.'); return; }
      if (!tags.length && !uniformsDepartmentId) { showError('Vyber aspoň jednu hodnost.'); return; }
      buttons.forEach((button) => { button.disabled = true; });
      try {
        const response = await fetch('/api/uniforms', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: uniform?.id,
            departmentId: uniformsDepartmentId || undefined,
            title,
            variant: $('#uniformVariantInput', editor).value.trim(),
            bodyFemale: $('#uniformBody-female', editor).value.trim(),
            bodyMale: $('#uniformBody-male', editor).value.trim(),
            partsFemale: readParts('female'),
            partsMale: readParts('male'),
            tags,
          }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Uložení se nepovedlo.');
        editor.remove();
        await loadUniforms();
      } catch (error) {
        showError(error.message);
        buttons.forEach((button) => { button.disabled = false; });
      }
    };
    $('[data-ce="cancel"]', editor).onclick = close;
    $('[data-ce="preview"]', editor).onclick = () => {
      const show = previews[0].hidden;
      previews.forEach((box) => { box.hidden = !show; });
      if (show) refreshPreviews();
    };
    textareas.forEach((area) => area.addEventListener('input', () => { if (!previews[0].hidden) refreshPreviews(); }));
  }

  async function deleteUniformFor(id) {
    if (!confirm('Smazat tohle oblečení i s obrázky? Nejde to vzít zpátky.')) return;
    try {
      const response = await fetch('/api/uniforms', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Smazání se nepovedlo.');
      await loadUniforms();
    } catch (error) {
      alert(error.message || 'Smazání se nepovedlo.');
    }
  }

  async function uploadUniformImage(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert('Obrázek je moc velký (max 5 MB).'); input.value = ''; return; }
    const formData = new FormData();
    formData.append('uniformId', input.dataset.uniformImageUpload);
    formData.append('gender', input.dataset.gender);
    formData.append('file', file);
    input.disabled = true;
    try {
      const response = await fetch('/api/uniforms/images', { method: 'POST', credentials: 'same-origin', body: formData });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nahrání se nepovedlo.');
      await loadUniforms();
    } catch (error) {
      alert(error.message || 'Nahrání se nepovedlo.');
      input.disabled = false;
      input.value = '';
    }
  }

  async function deleteUniformImageFor(id) {
    if (!confirm('Smazat tenhle obrázek?')) return;
    try {
      const response = await fetch('/api/uniforms/images', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Smazání se nepovedlo.');
      await loadUniforms();
    } catch (error) {
      alert(error.message || 'Smazání se nepovedlo.');
    }
  }

  async function renderScenariosList() {
    document.title = 'Modelové situace · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>ZNALOSTI A VÝCVIK</div><h1>Modelové situace</h1><p>Projdi si simulovaný zásah krok za krokem a uvidíš, kam tě jednotlivé volby zavedou.</p>
      <button type="button" class="btn primary" id="scenarioRandomBtn" style="display:none">🎲 Náhodná situace</button></header>
      <div id="scenarioRealmFilter"></div>
      <div id="scenarioListBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    const container = $('#scenarioListBody');
    try {
      const response = await fetch('/api/scenarios', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst situace.');
      state.scenariosCache = result.scenarios;
      if (!result.scenarios.length) {
        container.innerHTML = '<div class="empty-card">Zatím tu nejsou žádné modelové situace pro tvé oblasti.</div>';
        return;
      }
      const presentRealms = [...new Set(result.scenarios.map((scenario) => scenario.realm))];
      if (!presentRealms.includes(state.scenarioRealm)) state.scenarioRealm = 'all';
      renderScenarioRealmFilter(presentRealms);
      renderScenarioListBody();
      const randomBtn = $('#scenarioRandomBtn');
      if (randomBtn) {
        randomBtn.style.display = '';
        randomBtn.onclick = () => {
          const pool = (state.scenariosCache || []).filter((scenario) => state.scenarioRealm === 'all' || scenario.realm === state.scenarioRealm);
          if (!pool.length) return;
          const pick = pool[Math.floor(Math.random() * pool.length)];
          location.hash = `scenario/${pick.id}`;
        };
      }
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst situace.')}</div>`;
    }
  }

  function renderScenarioRealmFilter(presentRealms) {
    const filterBox = $('#scenarioRealmFilter');
    if (!filterBox) return;
    if (presentRealms.length < 2) {
      filterBox.innerHTML = '';
      return;
    }
    const tabs = [{ key: 'all', label: 'Vše' }, ...presentRealms.map((key) => {
      const realm = data.realms.find((r) => r.key === key);
      return { key, label: `${realm?.icon || ''} ${realmNames[key] || key}` };
    })];
    filterBox.innerHTML = `<div class="scenario-realm-tabs">${tabs.map((tab) => `
      <button type="button" class="admin-tab${state.scenarioRealm === tab.key ? ' active' : ''}" data-scenario-realm="${tab.key}">${escapeHtml(tab.label)}</button>
    `).join('')}</div>`;
    $$('[data-scenario-realm]', filterBox).forEach((button) => button.onclick = () => {
      state.scenarioRealm = button.dataset.scenarioRealm;
      renderScenarioRealmFilter(presentRealms);
      renderScenarioListBody();
    });
  }

  function renderScenarioListBody() {
    const container = $('#scenarioListBody');
    if (!container) return;
    const scenarios = (state.scenariosCache || []).filter((scenario) => state.scenarioRealm === 'all' || scenario.realm === state.scenarioRealm);
    if (!scenarios.length) {
      container.innerHTML = '<div class="empty-card">V této oblasti zatím nejsou žádné modelové situace.</div>';
      return;
    }
    container.innerHTML = `<div class="bookmark-grid">${scenarios.map((scenario) => `
      <button class="topic-row tilt-card" data-tilt-strength="9" data-tilt-lift="10" data-tilt-scale="1.02" data-scenario-id="${escapeHtml(scenario.id)}">
        <span class="topic-row-icon">🧭</span>
        <span class="topic-row-copy"><b>${escapeHtml(scenario.title)}${state.completedScenarios.has(scenario.id) ? ' <span class="mark-badge mark-correct">✅ Dokončeno</span>' : ''}</b><span>${escapeHtml(scenario.intro || realmNames[scenario.realm] || '')}</span></span>
        <span class="level-pill">Spustit</span>
      </button>`).join('')}</div>`;
    $$('[data-scenario-id]', container).forEach((button) => button.onclick = () => { location.hash = `scenario/${button.dataset.scenarioId}`; });
  }

  let scenarioPlayState = null;

  const scenarioOutcomeCopy = {
    good: { label: '✅ Dobrý konec', className: 'good' },
    neutral: { label: '➖ Neutrální konec', className: 'neutral' },
    bad: { label: '❌ Špatný konec', className: 'bad' },
  };

  async function renderScenarioPlayer(id) {
    setView('special');
    const crumb = $('#specialCrumb');
    if (crumb) crumb.hidden = true;
    setActiveNav('special', 'scenarios');
    closeSidebar();
    document.title = 'Modelová situace · EMS Internal System';
    $('#specialView').innerHTML = `<div class="empty-card">${skeletonHtml()}</div>`;
    try {
      const response = await fetch(`/api/scenarios?id=${encodeURIComponent(id)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst situaci.');
      scenarioPlayState = { scenario: result.scenario, nodeId: result.scenario.startNode, feedback: null, step: 1 };
      renderScenarioShell();
      renderScenarioNode(false);
    } catch (error) {
      $('#specialView').innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst situaci.')}</div>`;
    }
  }

  function renderScenarioShell() {
    const { scenario } = scenarioPlayState;
    $('#specialView').innerHTML = `
      <header class="special-head">
        <div class="eyebrow"><span></span>MODELOVÁ SITUACE · <span id="scenarioStepLabel">KROK 1</span></div>
        <h1>${escapeHtml(scenario.title)}</h1>
        <p>${escapeHtml(scenario.intro || '')}</p>
      </header>
      <div class="scenario-stage" id="scenarioStage"></div>`;
  }

  const CHOICE_LETTERS = ['A', 'B', 'C', 'D'];

  function scenarioStageHtml(node, feedback, relatedTopicId) {
    const outcome = scenarioOutcomeCopy[node.outcome] || scenarioOutcomeCopy.neutral;
    const relatedTopic = relatedTopicId ? topics.find((t) => t.id === relatedTopicId) : null;
    return `
      ${feedback ? `<p class="scenario-feedback">💬 ${escapeHtml(feedback)}</p>` : ''}
      <div class="scenario-node-prompt-box${node.terminal ? ' terminal ' + outcome.className : ''}">
        ${node.terminal ? `<span class="scenario-outcome-badge ${outcome.className}">${outcome.label}</span>` : ''}
        <p>${escapeHtml(node.prompt)}</p>
        ${node.terminal ? `<p class="scenario-debrief">${escapeHtml(node.debrief)}</p>` : ''}
        ${node.terminal && relatedTopic ? `<a class="scenario-related-topic" href="#topic/${relatedTopic.id}">📖 Související materiál: ${escapeHtml(relatedTopic.title)}</a>` : ''}
      </div>
      ${node.terminal ? `
        <div class="report-actions">
          <button type="button" class="btn ghost" id="scenarioBackBtn">← Zpět na seznam</button>
          <button type="button" class="btn primary" id="scenarioRestartBtn">🔁 Zkusit znovu</button>
        </div>` : `
        <div class="scenario-choice-buttons">
          ${node.choices.map((choice, index) => `
            <button type="button" class="btn ghost scenario-choice-pick" data-choice-index="${index}">
              <span class="scenario-choice-letter">${CHOICE_LETTERS[index] || index + 1}</span>
              <span class="scenario-choice-text">${escapeHtml(choice.label)}</span>
            </button>`).join('')}
        </div>`}
    `;
  }

  function bindScenarioStageEvents(node) {
    if (node.terminal) {
      $('#scenarioBackBtn').onclick = () => { location.hash = 'scenarios'; };
      $('#scenarioRestartBtn').onclick = () => {
        scenarioPlayState.nodeId = scenarioPlayState.scenario.startNode;
        scenarioPlayState.feedback = null;
        scenarioPlayState.step = 1;
        renderScenarioNode(false);
      };
    } else {
      $$('.scenario-choice-pick', $('#scenarioStage')).forEach((button) => {
        button.onclick = () => {
          const choice = node.choices[Number(button.dataset.choiceIndex)];
          if (!choice) return;
          scenarioPlayState.nodeId = choice.next;
          scenarioPlayState.feedback = choice.feedback || null;
          scenarioPlayState.step += 1;
          renderScenarioNode(true);
        };
      });
    }
  }

  function renderScenarioNode(animate) {
    if (!scenarioPlayState) return;
    const { scenario, nodeId, feedback, step } = scenarioPlayState;
    const node = scenario.nodes[nodeId];
    const stage = $('#scenarioStage');
    if (!stage) return;
    if (!node) {
      stage.innerHTML = '<div class="empty-card">Tato situace má poškozená data. Nahlas to prosím správci.</div>';
      return;
    }
    if (node.terminal && !state.completedScenarios.has(scenario.id)) markScenarioCompleted(scenario.id);

    const stepLabel = $('#scenarioStepLabel');
    if (stepLabel) stepLabel.textContent = node.terminal ? 'KONEC' : `KROK ${step}`;

    const html = scenarioStageHtml(node, feedback, scenario.relatedTopicId);
    if (!animate) {
      stage.innerHTML = html;
      bindScenarioStageEvents(node);
      return;
    }
    stage.classList.add('scenario-stage-leaving');
    setTimeout(() => {
      stage.innerHTML = html;
      bindScenarioStageEvents(node);
      stage.classList.remove('scenario-stage-leaving');
      stage.classList.add('scenario-stage-entering');
      void stage.offsetWidth;
      stage.classList.remove('scenario-stage-entering');
    }, 220);
  }

  function difficultyFromTitle(title) {
    if (title.startsWith('🔴')) return { label: 'Těžká', className: 'bad' };
    if (title.startsWith('🟡')) return { label: 'Střední', className: 'neutral' };
    if (title.startsWith('🟢')) return { label: 'Lehká', className: 'good' };
    return { label: '', className: '' };
  }

  const SECRET_BADGE_DEFS = [
    { id: 'night-owl', icon: '🦉', title: 'Noční sova', desc: 'Přečti si téma mezi půlnocí a 4:00.', check: () => state.timeBadges.has('night-owl') },
    { id: 'early-bird', icon: '🐓', title: 'Ranní ptáče', desc: 'Přečti si téma mezi 5:00 a 7:00.', check: () => state.timeBadges.has('early-bird') },
    { id: 'halloween', icon: '🎃', title: 'Halloweenský záchranář', desc: 'Přečti si téma 31. října.', check: () => state.timeBadges.has('halloween') },
    { id: 'christmas', icon: '🎄', title: 'Vánoční služba', desc: 'Přečti si téma 24.–26. prosince.', check: () => state.timeBadges.has('christmas') },
    { id: 'new-year', icon: '🎆', title: 'Novoroční výjezd', desc: 'Přečti si téma 1. ledna.', check: () => state.timeBadges.has('new-year') },
    { id: 'weekend', icon: '🛌', title: 'Víkendový dobrovolník', desc: 'Přečti si téma o víkendu.', check: () => state.timeBadges.has('weekend') },
    { id: 'reader-25', icon: '📖', title: 'Nadšenec', desc: 'Přečti 25 témat celkem.', check: (ctx) => ctx.readCount >= 25 },
    { id: 'reader-75', icon: '📚', title: 'Studijní typ', desc: 'Přečti 75 témat celkem.', check: (ctx) => ctx.readCount >= 75 },
    { id: 'reader-all', icon: '🏛️', title: 'Encyklopedista', desc: 'Přečti úplně všechna témata na stránce.', check: (ctx) => ctx.totalReal > 0 && ctx.readCount >= ctx.totalReal },
    { id: 'bookmarks-10', icon: '⭐', title: 'Sběratel', desc: 'Ulož si 10 oblíbených témat.', check: () => state.bookmarks.size >= 10 },
    { id: 'notes-5', icon: '📝', title: 'Písmák', desc: 'Napiš si poznámku aspoň k 5 tématům.', check: () => Object.keys(state.notes || {}).length >= 5 },
    { id: 'scenarios-10', icon: '🧭', title: 'Průzkumník situací', desc: 'Dohraj 10 modelových situací.', check: () => state.completedScenarios.size >= 10 },
    { id: 'scenarios-40', icon: '🎖️', title: 'Veterán situací', desc: 'Dohraj 40 modelových situací.', check: () => state.completedScenarios.size >= 40 },
    { id: 'scenarios-all', icon: '👑', title: 'Mistr situací', desc: 'Dohraj úplně všechny modelové situace.', check: (ctx) => ctx.totalScenarios > 0 && state.completedScenarios.size >= ctx.totalScenarios },
    { id: 'hard-5', icon: '🔴', title: 'Adrenalinový typ', desc: 'Dohraj 5 situací s obtížností Těžká.', check: (ctx) => ctx.hardDone >= 5 },
    { id: 'easy-all', icon: '🟢', title: 'Opatrný začátek', desc: 'Dohraj všechny situace s obtížností Lehká.', check: (ctx) => ctx.easyTotal > 0 && ctx.easyDone >= ctx.easyTotal },
    { id: 'perfect-test', icon: '💯', title: 'Perfekcionista', desc: 'Dostaň 100 % správně na kompletně ohodnoceném testu.', check: (ctx) => Boolean(ctx.myStats?.hadPerfectTest) },
    { id: 'sharpshooter', icon: '🏹', title: 'Přesná muška', desc: 'Dosáhni 90%+ přesnosti přes 20+ ohodnocených otázek.', check: (ctx) => Boolean(ctx.myStats && ctx.myStats.testMarked >= 20 && ctx.myStats.testAccuracy >= 90) },
    { id: 'first-test', icon: '🎯', title: 'Zkušební králík', desc: 'Dokonči svůj úplně první test.', check: (ctx) => Boolean(ctx.myStats && ctx.myStats.testsCompleted >= 1) },
    { id: 'week-streak', icon: '🔥', title: 'Týdenní série', desc: 'Odpověz na denní otázku 7 dní po sobě.', check: () => state.dailyBonusBestStreak >= 7 },
    { id: 'month-streak', icon: '💪', title: 'Měsíční série', desc: 'Odpověz na denní otázku 30 dní po sobě.', check: () => state.dailyBonusBestStreak >= 30 },
    { id: 'first-daily', icon: '🌱', title: 'První krok', desc: 'Odpověz na svoji první otázku dne.', check: () => state.dailyBonusCount >= 1 },
    { id: 'contributor', icon: '🛠️', title: 'Přispěvatel', desc: 'Měj alespoň 1 přijaté nahlášení opravy.', check: (ctx) => Boolean(ctx.myStats && ctx.myStats.acceptedReports >= 1) },
    { id: 'quality', icon: '🔧', title: 'Kvalitář', desc: 'Měj alespoň 5 přijatých nahlášení oprav.', check: (ctx) => Boolean(ctx.myStats && ctx.myStats.acceptedReports >= 5) },
    { id: 'all-realms', icon: '🌐', title: 'Všestranný', desc: 'Přečti aspoň 1 téma v každé ze 4 oblastí.', check: (ctx) => ctx.realmsWithRead >= 4 },
    { id: 'reader-first', icon: '🎉', title: 'První čtení', desc: 'Přečti si svoje úplně první téma.', check: (ctx) => ctx.readCount >= 1 },
    { id: 'scenario-first', icon: '🎬', title: 'První situace', desc: 'Dohraj svou první modelovou situaci.', check: () => state.completedScenarios.size >= 1 },
    { id: 'medium-5', icon: '⚖️', title: 'Vyrovnaný přístup', desc: 'Dohraj 5 situací se střední obtížností.', check: (ctx) => ctx.mediumDone >= 5 },
    { id: 'all-difficulties', icon: '🏅', title: 'Kompletní paleta', desc: 'Získej odznak za Lehkou i Těžkou obtížnost zároveň.', check: (ctx) => ctx.hardDone >= 5 && ctx.easyTotal > 0 && ctx.easyDone >= ctx.easyTotal },
    { id: 'half-chapters', icon: '📗', title: 'Poloviční cesta', desc: 'Dokonči alespoň polovinu kapitol.', check: (ctx) => ctx.totalChapters > 0 && ctx.unlockedChapterCount >= Math.ceil(ctx.totalChapters / 2) },
    { id: 'tests-5', icon: '🧪', title: 'Testovací matador', desc: 'Dokonči celkem 5 testů.', check: (ctx) => Boolean(ctx.myStats && ctx.myStats.testsCompleted >= 5) },
    { id: 'notes-15', icon: '🗂️', title: 'Kronikář', desc: 'Napiš si poznámku aspoň k 15 tématům.', check: () => Object.keys(state.notes || {}).length >= 15 },
    { id: 'bookmarks-25', icon: '🌟', title: 'Velký sběratel', desc: 'Ulož si 25 oblíbených témat.', check: () => state.bookmarks.size >= 25 },
    { id: 'daily-total-30', icon: '🕰️', title: 'Stálice', desc: 'Odpověz na otázku dne celkem 30krát, i s pauzami.', check: () => state.dailyBonusCount >= 30 },
    { id: 'quiz-streak-5', icon: '🎯', title: 'Perfektní série', desc: 'Odpověz správně na otázku dne 5krát v řadě.', check: () => state.dailyBonusBestCorrectStreak >= 5 },
    { id: 'day-and-night', icon: '🌗', title: 'Denní i noční', desc: 'Získej odznak Noční sova i Ranní ptáče zároveň.', check: () => state.timeBadges.has('night-owl') && state.timeBadges.has('early-bird') },
    { id: 'holiday-trio', icon: '🎊', title: 'Sváteční trio', desc: 'Získej odznaky Halloween, Vánoce i Nový rok zároveň.', check: () => state.timeBadges.has('halloween') && state.timeBadges.has('christmas') && state.timeBadges.has('new-year') },
    { id: 'streak-50', icon: '👑', title: 'Pán majetku, stylu a hodnot', desc: 'Dosáhni streaku 50 dní u otázky dne.', check: () => state.dailyBonusBestStreak >= 50 },
    { id: 'benge-easter-egg', icon: '😈', title: 'Udělej Bengemu radost', desc: 'Výborně, najebal jsi Javierovi', check: () => state.timeBadges.has('benge-easter-egg') },
  ];

  function buildQuickSecretCtx() {
    const totalReal = topics.filter((topic) => !topic.reference).length;
    const readCount = topics.filter((topic) => !topic.reference && state.read.has(topic.id)).length;
    const realmList = data.realms.filter((realm) => realm.key !== 'all');
    const realmsWithRead = realmList.filter((realm) => topics.some((topic) => !topic.reference && topic.categoryData.realm === realm.key && state.read.has(topic.id))).length;
    const unlockedChapterCount = categories.filter((category) => {
      const completion = categoryCompletion(category);
      return completion.total > 0 && completion.percent === 100;
    }).length;
    const scenarios = state.scenariosCache || [];
    const hardDone = scenarios.filter((s) => state.completedScenarios.has(s.id) && difficultyFromTitle(s.title).label === 'Těžká').length;
    const easyScenarios = scenarios.filter((s) => difficultyFromTitle(s.title).label === 'Lehká');
    const easyDone = easyScenarios.filter((s) => state.completedScenarios.has(s.id)).length;
    const mediumDone = scenarios.filter((s) => state.completedScenarios.has(s.id) && difficultyFromTitle(s.title).label === 'Střední').length;

    return {
      readCount,
      totalReal,
      totalScenarios: scenarios.length,
      hardDone,
      easyTotal: easyScenarios.length,
      easyDone,
      mediumDone,
      realmsWithRead,
      unlockedChapterCount,
      totalChapters: categories.length,
      myStats: state.myStats,
    };
  }

  function showBadgeToast(def) {
    const stack = $('#badgeToastStack');
    if (!stack) return;
    const toast = document.createElement('div');
    toast.className = 'badge-toast';
    toast.innerHTML = `
      <span class="badge-toast-icon">${def.icon}</span>
      <span class="badge-toast-copy">
        <span class="badge-toast-label">Nový odznak!</span>
        <span class="badge-toast-title">${escapeHtml(def.title)}</span>
      </span>
      <span class="confetti-layer"></span>`;
    stack.appendChild(toast);
    requestAnimationFrame(() => {
      toast.classList.add('show');
      spawnConfetti(toast.querySelector('.confetti-layer'));
    });
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 5000);
  }

  function checkAndNotifySecretBadges() {
    if (!state.userId) return false;
    const ctx = buildQuickSecretCtx();
    const results = SECRET_BADGE_DEFS.map((def) => ({ def, unlocked: Boolean(def.check(ctx)) }));
    const unlockedIds = results.filter((r) => r.unlocked).map((r) => r.def.id);

    if (state.seenSecretBadges === null) {
      state.seenSecretBadges = new Set(unlockedIds);
      return true;
    }

    const newlyUnlocked = results.filter((r) => r.unlocked && !state.seenSecretBadges.has(r.def.id));
    if (!newlyUnlocked.length) return false;
    newlyUnlocked.forEach((r) => state.seenSecretBadges.add(r.def.id));
    newlyUnlocked.forEach((r) => showBadgeToast(r.def));
    return true;
  }

  function downloadBadgeCard(stats) {
    const width = 900;
    const height = 500;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#0b1830');
    bg.addColorStop(1, '#132846');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#46d7bb';
    ctx.font = '700 20px sans-serif';
    ctx.fillText('EMS INTERNAL SYSTEM', 48, 56);

    const titleDefs = [
      { flag: stats.isChampion, text: '🏆 Šampion série', color: '#ffbd5b' },
      { flag: stats.isTestChampion, text: '🎯 Šampion testů', color: '#ff6e72' },
      { flag: stats.isLegendChampion, text: '💎 Legenda série', color: '#bf8dff' },
    ];
    const heldTitles = titleDefs.filter((t) => t.flag);

    const nameText = stats.displayName || 'Záchranář';
    ctx.font = '800 42px sans-serif';
    if (heldTitles.length >= 2) {
      const nameWidth = ctx.measureText(nameText).width;
      const nameGradient = ctx.createLinearGradient(48, 0, 48 + nameWidth, 0);
      heldTitles.forEach((t, i) => nameGradient.addColorStop(i / (heldTitles.length - 1), t.color));
      ctx.fillStyle = nameGradient;
    } else if (heldTitles.length === 1) {
      ctx.fillStyle = heldTitles[0].color;
    } else {
      ctx.fillStyle = '#ffffff';
    }
    ctx.fillText(nameText, 48, 116);

    ctx.fillStyle = '#aebdd0';
    ctx.font = '400 17px sans-serif';
    ctx.fillText(`Vizitka odznaků · ${new Date().toLocaleDateString('cs-CZ')}`, 48, 146);

    if (heldTitles.length) {
      ctx.font = '800 16px sans-serif';
      let titleX = 48;
      const titleY = 174;
      heldTitles.forEach((t, i) => {
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, titleX, titleY);
        titleX += ctx.measureText(t.text).width + 14;
        if (i < heldTitles.length - 1) {
          ctx.fillStyle = '#5b6b80';
          ctx.fillText('·', titleX, titleY);
          titleX += ctx.measureText('·').width + 14;
        }
      });
    }

    const items = [
      ['📚 Kapitoly', `${stats.chapterBadges}/${stats.chapterTotal}`],
      ['🏅 Oblasti', `${stats.realmBadges}/${stats.realmTotal}`],
      ['🧭 Situace', `${stats.scenarioBadges}/${stats.scenarioTotal}`],
      ['🎁 Tajné', `${stats.secretBadges}/${stats.secretTotal}`],
      ['🔥 Série', `${stats.dailyStreak} ${stats.dailyStreak === 1 ? 'den' : stats.dailyStreak >= 2 && stats.dailyStreak <= 4 ? 'dny' : 'dní'}`],
    ];
    const colWidth = (width - 96) / items.length;
    items.forEach(([label, value], index) => {
      const x = 48 + index * colWidth;
      const y = 200;
      ctx.strokeStyle = '#ffffff22';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, colWidth - 16, 140);
      ctx.fillStyle = '#68a8ff';
      ctx.font = '700 14px sans-serif';
      ctx.fillText(label, x + 14, y + 34);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 30px sans-serif';
      ctx.fillText(value, x + 14, y + 92);
    });

    const total = stats.chapterBadges + stats.realmBadges + stats.scenarioBadges + stats.secretBadges;
    ctx.fillStyle = '#46d7bb';
    ctx.font = '800 28px sans-serif';
    ctx.fillText(`Celkem ${total} odznaků`, 48, 400);

    ctx.fillStyle = '#5b6b80';
    ctx.font = '400 13px sans-serif';
    ctx.fillText('FiveM roleplay EMS Internal System', 48, 440);

    const link = document.createElement('a');
    const safeName = (stats.displayName || 'zachranar').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'zachranar';
    link.download = `ems-internal-system-odznaky-${safeName}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  async function renderMyBonuses() {
    document.title = 'Moje prémie · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>MOJE</div><h1>Moje prémie</h1><p>Prémie, které ti vedení udělilo, a jestli už jsou vyplacené. Prémie se vyplácejí jednou týdně.</p></header>
      <div id="myBonusList"><div class="empty-card">${skeletonHtml()}</div></div>`;
    const box = $('#myBonusList');
    try {
      const response = await fetch('/api/bonuses/mine', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst prémie.');
      if (!box?.isConnected) return;
      const day = (ymd) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
      box.innerHTML = result.bonuses.length ? `
        <div class="exp-summary bonus-summary">
          <section class="exp-total">
            <span>Celkem jsi dostal/a</span>
            <b>${formatDollars(result.total)}</b>
            <small>${result.unpaidTotal ? `Z toho čeká na vyplacení ${formatDollars(result.unpaidTotal)}` : 'Všechno máš vyplacené'} · ${czechCount(result.bonuses.length, 'prémie', 'prémie', 'prémií')}</small>
          </section>
        </div>
        <div class="exp-list">${result.bonuses.map((item) => `
          <div class="bonus-row member${item.paidOn ? ' paid' : ''}">
            <span class="bonus-state">${item.paidOn ? 'Vyplaceno' : 'Čeká'}</span>
            <span class="bonus-main"><b>${escapeHtml(item.reason || 'Prémie')}</b><small class="exp-by">udělena ${escapeHtml(day(item.awardedOn))}${item.paidOn ? ` · vyplaceno ${escapeHtml(day(item.paidOn))}` : ' · vyplatí se při nejbližší týdenní výplatě'}</small></span>
            <b class="exp-amount">${formatDollars(item.amount)}</b>
          </div>`).join('')}</div>`
        : '<div class="empty-card">Zatím jsi žádnou prémii nedostal/a.</div>';
    } catch (error) {
      if (box) box.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
    }
  }

  async function renderMyActivity() {
    document.title = 'Moje historie · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>MOJE</div><h1>Moje historie</h1><p>Přehled toho, co jsi četl/a a jaké testy jsi dostal/a, v čase.</p></header>
      <div id="myActivityList"><div class="empty-card">${skeletonHtml()}</div></div>`;
    const list = $('#myActivityList');
    try {
      const response = await fetch('/api/my-activity', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst historii.');
      if (!result.entries.length) {
        list.innerHTML = '<div class="empty-card">Zatím tu nic není — jakmile si něco přečteš nebo dostaneš test, objeví se to tady.</div>';
        return;
      }
      const ACTIVITY_LABELS = {
        read: (entry) => { const topic = topicById.get(entry.topicId); return { icon: '✅', text: `Přečteno: ${topic ? escapeHtml(topic.title) : escapeHtml(entry.topicId)}` }; },
        test_assigned: () => ({ icon: '🧾', text: 'Byl ti zadán test' }),
        test_submitted: (entry) => ({ icon: entry.grade === 'passed' ? '✅' : entry.grade === 'failed' ? '❌' : '📤', text: entry.grade === 'passed' ? 'Test odevzdán — prošel/a jsi' : entry.grade === 'failed' ? 'Test odevzdán — neprošel/a jsi' : 'Test odevzdán' }),
      };
      list.innerHTML = `<div class="admin-list">${result.entries.map((entry) => {
        const info = (ACTIVITY_LABELS[entry.kind] || (() => ({ icon: '•', text: entry.kind })))(entry);
        return `
        <div class="admin-row">
          <div class="admin-row-info">
            <b>${info.icon} ${info.text}</b>
            <small>${new Date(entry.at).toLocaleString('cs')}</small>
          </div>
        </div>`;
      }).join('')}</div>`;
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst historii.')}</div>`;
    }
  }

  function showMissingTopicsForCategory(categoryKey) {
    const category = categories.find((c) => c.key === categoryKey);
    const container = $('#chapterMissingTopics');
    if (!category || !container) return;
    const missing = category.topics.filter((topic) => !topic.reference && !state.read.has(topic.id));
    if (!missing.length) { container.innerHTML = ''; return; }
    container.innerHTML = `
      <div class="empty-card" style="text-align:left">
        <b>Do odznaku „${escapeHtml(category.title)}“ zbývá ${missing.length} ${missing.length === 1 ? 'téma' : missing.length < 5 ? 'témata' : 'témat'}:</b>
        <div class="admin-list" style="margin-top:10px">${missing.map((topic) => `
          <button class="topic-row tilt-card" data-tilt-strength="9" data-tilt-lift="10" data-tilt-scale="1.02" data-topic-id="${topic.id}">
            <span class="topic-row-icon">${topicIcon(topic)}</span>
            <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b></span>
            <span class="level-pill">Otevřít</span>
          </button>`).join('')}</div>
      </div>`;
    $$('[data-topic-id]', container).forEach((button) => button.onclick = () => { location.hash = `topic/${button.dataset.topicId}`; });
    container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function renderBadges() {
    document.title = 'Odznaky · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head">
        <div class="eyebrow"><span></span>ZNALOSTI A VÝCVIK</div><h1>Odznaky</h1>
        <p>Sbírej odznaky za to, co na webu projdeš.</p>
        <ul class="special-points"><li><b>Kapitola</b> — dočti všechna její témata.</li><li><b>Modelová situace</b> — dohraj ji do konce.</li><li><b>Tajné odznaky</b> — odemykají se za neobvyklé věci.</li></ul>
        <button type="button" class="btn ghost" id="badgesShareBtn" style="margin-top:14px"><span aria-hidden="true">📤</span> Sdílet vizitku</button>
      </header>
      <div id="seasonBanner"></div>
      <div id="seasonTrophies"></div>
      <div id="badgesSummary" class="empty-card">${skeletonHtml(1)}</div>
      <h2 class="badge-section-title">🏅 Odznaky za oblasti</h2>
      <div id="badgesRealms"></div>
      <h2 class="badge-section-title">📚 Odznaky za kapitoly</h2>
      <div id="badgesChapters"></div>
      <h2 class="badge-section-title">🩺 Odznaky za specializace</h2>
      <p class="badge-section-hint">Za vlastní úspěšnost testů v dané kategorii — bez soutěže s ostatními. Potřeba alespoň 80 % správně z minimálně 10 ohodnocených otázek.</p>
      <div id="badgesSpecialists" class="empty-card">${skeletonHtml()}</div>
      <h2 class="badge-section-title">🎁 Tajné odznaky</h2>
      <p class="badge-section-hint">Skryté odznaky za neobvyklé věci — dokud je neodemkneš, uvidíš jen otazník.</p>
      <div id="badgesSecret"></div>
      <h2 class="badge-section-title">🧭 Modelové situace</h2>
      <div id="badgesScenarios" class="empty-card">${skeletonHtml()}</div>
      <h2 class="badge-section-title">🏆 Žebříček podle odznaků</h2>
      <div id="badgesLeaderboard" class="empty-card">${skeletonHtml()}</div>
      <h2 class="badge-section-title">🎯 Žebříček podle úspěšnosti testů</h2>
      <p class="badge-section-hint">Počítá se z otázek, které ti admin v testu označil jako správně nebo špatně zodpovězené. Zobrazují se jen čtenáři s alespoň 5 ohodnocenými otázkami.</p>
      <div id="testLeaderboard" class="empty-card">${skeletonHtml()}</div>
    `;

    const chapterBadges = categories.map((category) => {
      const completion = categoryCompletion(category);
      return { category, unlocked: completion.total > 0 && completion.percent === 100 };
    });
    const unlockedChapterCount = chapterBadges.filter((b) => b.unlocked).length;

    $('#badgesChapters').innerHTML = `<div class="badge-grid">${chapterBadges.map(({ category, unlocked }) => `
      <div class="badge-card tilt-card${unlocked ? ' unlocked' : ' locked'}" ${unlocked ? '' : `data-category-key="${escapeHtml(category.key)}"`} style="--badge-color:${realmColors[category.realm] || 'var(--accent)'}${unlocked ? '' : ';cursor:pointer'}">
        <span class="badge-icon">${categoryIcons[category.key] || '•'}</span>
        <span class="badge-name">${escapeHtml(category.title)}</span>
        <span class="badge-state">${unlocked ? '✅ Získáno' : '🔒 Zamčeno'}</span>
      </div>`).join('')}</div>
      <div id="chapterMissingTopics"></div>`;
    $$('.badge-card[data-category-key]', $('#badgesChapters')).forEach((card) => {
      card.onclick = () => showMissingTopicsForCategory(card.dataset.categoryKey);
    });

    const realmList = data.realms.filter((realm) => realm.key !== 'all');
    const realmBadgeList = realmList.map((realm) => {
      const realmCategories = categories.filter((category) => category.realm === realm.key);
      const unlocked = realmCategories.length > 0 && realmCategories.every((category) => {
        const completion = categoryCompletion(category);
        return completion.total > 0 && completion.percent === 100;
      });
      return { realm, unlocked };
    });
    const unlockedRealmCount = realmBadgeList.filter((b) => b.unlocked).length;

    $('#badgesRealms').innerHTML = `<div class="badge-grid realm-badge-grid">${realmBadgeList.map(({ realm, unlocked }) => `
      <div class="badge-card tilt-card realm-badge${unlocked ? ' unlocked' : ' locked'}" style="--badge-color:${realmColors[realm.key] || 'var(--accent)'}">
        <span class="badge-icon">${realm.icon}</span>
        <span class="badge-name">${escapeHtml(realm.title)}</span>
        <span class="badge-state">${unlocked ? '✅ Kompletní oblast' : '🔒 Zamčeno'}</span>
      </div>`).join('')}</div>`;

    try {
      const response = await fetch('/api/my-category-badges', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (response.ok && result.ok) state.categoryBadges = new Set(result.badges);
    } catch (error) {
      // keep whatever was already loaded
    }
    const specialistBadgeList = categories.map((category) => ({ category, unlocked: state.categoryBadges.has(category.key) }));
    const unlockedSpecialistCount = specialistBadgeList.filter((b) => b.unlocked).length;
    $('#badgesSpecialists').innerHTML = `<div class="badge-grid">${specialistBadgeList.map(({ category, unlocked }) => `
      <div class="badge-card tilt-card${unlocked ? ' unlocked' : ' locked'}" style="--badge-color:${realmColors[category.realm] || 'var(--accent)'}">
        <span class="badge-icon">${categoryIcons[category.key] || '•'}</span>
        <span class="badge-name">Specialista: ${escapeHtml(category.title)}</span>
        <span class="badge-state">${unlocked ? '✅ Získáno' : '🔒 Zamčeno'}</span>
      </div>`).join('')}</div>`;

    let scenarios = state.scenariosCache;
    if (!scenarios || !scenarios.length) {
      try {
        const response = await fetch('/api/scenarios', { credentials: 'same-origin', cache: 'no-store' });
        const result = await response.json();
        if (response.ok && result.ok) {
          scenarios = result.scenarios;
          state.scenariosCache = result.scenarios;
        }
      } catch (error) {
        scenarios = [];
      }
    }
    scenarios = scenarios || [];
    const unlockedScenarioCount = scenarios.filter((s) => state.completedScenarios.has(s.id)).length;

    if (!state.myStats) {
      try {
        const response = await fetch('/api/my-stats', { credentials: 'same-origin', cache: 'no-store' });
        const result = await response.json();
        if (response.ok && result.ok) state.myStats = result;
      } catch (error) {
        state.myStats = null;
      }
    }

    try {
      const response = await fetch('/api/my-season-badges', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      const trophyBox = $('#seasonTrophies');
      if (response.ok && result.ok && result.achievements.length) {
        const medal = (rank) => (rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉');
        const categoryLabel = (category) => (category === 'tests' ? 'testy' : 'odznaky');
        trophyBox.innerHTML = `
          <h2 class="badge-section-title">🏆 Sezónní trofeje</h2>
          <div class="badge-grid season-trophy-grid">${result.achievements.map((entry) => `
            <div class="badge-card tilt-card unlocked season-trophy" style="--badge-color:#ffbd5b">
              <span class="badge-icon">${medal(entry.rank)}</span>
              <span class="badge-name">Sezóna ${entry.season} — ${categoryLabel(entry.category)}</span>
              <span class="badge-state">${entry.rank}. místo</span>
            </div>`).join('')}</div>`;
      } else {
        trophyBox.innerHTML = '';
      }
    } catch (error) {
      const trophyBox = $('#seasonTrophies');
      if (trophyBox) trophyBox.innerHTML = '';
    }

    const totalReal = topics.filter((topic) => !topic.reference).length;
    const readCount = topics.filter((topic) => !topic.reference && state.read.has(topic.id)).length;
    const hardDone = scenarios.filter((s) => state.completedScenarios.has(s.id) && difficultyFromTitle(s.title).label === 'Těžká').length;
    const easyScenarios = scenarios.filter((s) => difficultyFromTitle(s.title).label === 'Lehká');
    const easyDone = easyScenarios.filter((s) => state.completedScenarios.has(s.id)).length;
    const mediumDone = scenarios.filter((s) => state.completedScenarios.has(s.id) && difficultyFromTitle(s.title).label === 'Střední').length;
    const realmsWithRead = realmList.filter((realm) => topics.some((topic) => !topic.reference && topic.categoryData.realm === realm.key && state.read.has(topic.id))).length;

    const secretCtx = {
      readCount,
      totalReal,
      totalScenarios: scenarios.length,
      hardDone,
      easyTotal: easyScenarios.length,
      easyDone,
      mediumDone,
      realmsWithRead,
      unlockedChapterCount,
      totalChapters: chapterBadges.length,
      myStats: state.myStats,
    };
    const secretResults = SECRET_BADGE_DEFS.map((def) => ({ def, unlocked: Boolean(def.check(secretCtx)) }));
    const unlockedSecretCount = secretResults.filter((r) => r.unlocked).length;
    if (checkAndNotifySecretBadges()) persistUserData();

    $('#badgesSecret').innerHTML = `<div class="badge-grid secret-badge-grid">${secretResults.map(({ def, unlocked }) => `
      <div class="badge-card tilt-card secret-badge${unlocked ? ' unlocked' : ' locked'}" title="${unlocked ? escapeHtml(def.desc) : 'Zatím skryto'}">
        <span class="badge-icon">${unlocked ? def.icon : '❔'}</span>
        <span class="badge-name">${unlocked ? escapeHtml(def.title) : '???'}</span>
        <span class="badge-state">${unlocked ? escapeHtml(def.desc) : 'Nesplněno'}</span>
      </div>`).join('')}</div>`;

    $('#badgesSummary').innerHTML = `
      <div class="badges-summary-grid">
        <div class="badges-summary-stat"><b>${unlockedChapterCount}/${chapterBadges.length}</b><span>Kapitoly</span></div>
        <div class="badges-summary-stat"><b>${unlockedRealmCount}/${realmBadgeList.length}</b><span>Oblasti</span></div>
        <div class="badges-summary-stat"><b>${unlockedScenarioCount}/${scenarios.length}</b><span>Situace</span></div>
        <div class="badges-summary-stat"><b>${unlockedSpecialistCount}/${specialistBadgeList.length}</b><span>Specializace</span></div>
        <div class="badges-summary-stat"><b>${unlockedSecretCount}/${SECRET_BADGE_DEFS.length}</b><span>Tajné odznaky</span></div>
        <div class="badges-summary-stat"><b>${unlockedChapterCount + unlockedRealmCount + unlockedScenarioCount + unlockedSpecialistCount + unlockedSecretCount}</b><span>Celkem odznaků</span></div>
      </div>`;

    $('#badgesShareBtn').onclick = () => downloadBadgeCard({
      displayName: state.displayName,
      chapterBadges: unlockedChapterCount,
      chapterTotal: chapterBadges.length,
      realmBadges: unlockedRealmCount,
      realmTotal: realmBadgeList.length,
      scenarioBadges: unlockedScenarioCount,
      scenarioTotal: scenarios.length,
      secretBadges: unlockedSecretCount,
      secretTotal: SECRET_BADGE_DEFS.length,
      dailyStreak: state.dailyBonusStreak,
      isChampion: state.isChampion,
      isTestChampion: state.isTestChampion,
      isLegendChampion: state.isLegendChampion,
    });

    if (!scenarios.length) {
      $('#badgesScenarios').innerHTML = '<div class="empty-card">Zatím tu nejsou žádné modelové situace pro tvé oblasti.</div>';
    } else {
      const scenarioRealmList = data.realms.filter((realm) => realm.key !== 'all' && scenarios.some((s) => s.realm === realm.key));
      $('#badgesScenarios').innerHTML = scenarioRealmList.map((realm) => {
        const realmScenarios = scenarios.filter((s) => s.realm === realm.key);
        const unlockedInRealm = realmScenarios.filter((s) => state.completedScenarios.has(s.id)).length;
        return `
          <details class="question-realm-group" open>
            <summary><b>${realm.icon} ${escapeHtml(realm.title)}</b><small>${unlockedInRealm}/${realmScenarios.length}</small></summary>
            <div class="badge-scenario-grid">${realmScenarios.map((scenario) => {
              const unlocked = state.completedScenarios.has(scenario.id);
              const diff = difficultyFromTitle(scenario.title);
              const cleanTitle = scenario.title.replace(/^[🔴🟡🟢]\s*·?\s*/u, '').replace(/^(Těžká|Střední|Lehká)\s*·\s*/u, '');
              return `<button type="button" class="badge-scenario-chip${unlocked ? ' unlocked ' + diff.className : ' locked'}" data-scenario-id="${escapeHtml(scenario.id)}" title="${escapeHtml(scenario.title)}">
                <span class="badge-scenario-chip-icon">${unlocked ? '🏅' : '🔒'}</span>
                <span class="badge-scenario-chip-name">${escapeHtml(cleanTitle)}</span>
              </button>`;
            }).join('')}</div>
          </details>`;
      }).join('');
      $$('[data-scenario-id]', $('#badgesScenarios')).forEach((button) => button.onclick = () => { location.hash = `scenario/${button.dataset.scenarioId}`; });
    }

    try {
      const response = await fetch('/api/leaderboard', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst žebříček.');
      if (!result.leaderboard.length) {
        $('#badgesLeaderboard').innerHTML = '<div class="empty-card">Zatím tu nikdo nemá žádný odznak. Buď první!</div>';
      } else {
        $('#badgesLeaderboard').innerHTML = `<div class="leaderboard-list">${result.leaderboard.map((entry, index) => `
          <div class="leaderboard-row${entry.discordId === state.userId ? ' me' : ''}">
            <span class="leaderboard-rank">${index + 1}.</span>
            <span class="leaderboard-name">${crownedNameHtml(entry.displayName, entry.isChampion, false, entry.isLegendChampion)}</span>
            <span class="leaderboard-counts">📚 ${entry.chapterBadges} · 🏅 ${entry.realmBadges} · 🧭 ${entry.scenarioBadges}</span>
            <span class="leaderboard-total">${entry.totalBadges}</span>
          </div>`).join('')}</div>`;
      }
    } catch (error) {
      $('#badgesLeaderboard').innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst žebříček.')}</div>`;
    }

    try {
      const response = await fetch('/api/test-leaderboard', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst žebříček.');
      if (!result.leaderboard.length) {
        $('#testLeaderboard').innerHTML = '<div class="empty-card">Zatím tu nikdo nemá dost ohodnocených otázek.</div>';
      } else {
        $('#testLeaderboard').innerHTML = `<div class="leaderboard-list">${result.leaderboard.map((entry, index) => `
          <div class="leaderboard-row${entry.discordId === state.userId ? ' me' : ''}">
            <span class="leaderboard-rank">${index + 1}.</span>
            <span class="leaderboard-name">${testChampionNameHtml(entry.displayName, entry.isTestChampion)}</span>
            <span class="leaderboard-counts">${entry.correct}/${entry.marked} otázek</span>
            <span class="leaderboard-total">${entry.accuracy} %</span>
          </div>`).join('')}</div>`;
      }
    } catch (error) {
      $('#testLeaderboard').innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst žebříček.')}</div>`;
    }

    try {
      const response = await fetch('/api/season', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (response.ok && result.ok) {
        const banner = $('#seasonBanner');
        if (result.season) {
          const started = new Date(result.season.startedAt).toLocaleDateString('cs-CZ');
          banner.innerHTML = `<p class="season-banner">📅 Sezóna č. ${result.season.number} běží od ${started} · <a href="#halloffame">📜 Síň slávy</a>${result.canReset ? ' <button type="button" class="btn ghost small" id="seasonResetBtn">🔄 Nová sezóna</button>' : ''}</p>`;
        } else if (result.canReset) {
          banner.innerHTML = '<p class="season-banner">📅 Zatím žádná sezóna nebyla spuštěna. <button type="button" class="btn ghost small" id="seasonResetBtn">🔄 Spustit první sezónu</button></p>';
        } else {
          banner.innerHTML = '<p class="season-banner"><a href="#halloffame">📜 Síň slávy</a></p>';
        }
        const resetBtn = $('#seasonResetBtn');
        if (resetBtn) {
          resetBtn.onclick = async () => {
            if (!confirm('Opravdu spustit novou sezónu? Aktuální žebříčky se archivují a začnou počítat od nuly.')) return;
            resetBtn.disabled = true;
            resetBtn.textContent = 'Spouštím…';
            try {
              const res = await fetch('/api/admin/season/reset', { method: 'POST', credentials: 'same-origin' });
              const resetResult = await res.json();
              if (res.ok && resetResult.ok) {
                renderBadges();
              } else {
                alert(resetResult.error || 'Nepodařilo se spustit novou sezónu.');
                resetBtn.disabled = false;
                resetBtn.textContent = '🔄 Nová sezóna';
              }
            } catch (error) {
              alert('Nepodařilo se spustit novou sezónu.');
              resetBtn.disabled = false;
              resetBtn.textContent = '🔄 Nová sezóna';
            }
          };
        }
      }
    } catch (error) {
      // Best effort — sezóny nejsou kritická funkce.
    }
  }

  async function renderHallOfFame() {
    document.title = 'Síň slávy · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head">
        <div class="eyebrow"><span></span>ZNALOSTI A VÝCVIK</div><h1>Síň slávy</h1>
        <p>Přehled vítězů každé skončené sezóny — žebříček odznaků i žebříček přesnosti testů.</p>
      </header>
      <div id="hallOfFameBody" class="empty-card">${skeletonHtml()}</div>
    `;
    const body = $('#hallOfFameBody');
    try {
      const response = await fetch('/api/season/archives', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst síň slávy.');
      if (!result.archives.length) {
        body.innerHTML = '<div class="empty-card">Zatím neskončila žádná sezóna. Jakmile ano, vítězové se objeví tady.</div>';
        return;
      }
      const medal = (index) => ['🥇', '🥈', '🥉'][index] || `${index + 1}.`;
      body.innerHTML = result.archives.map((season) => `
        <details class="question-realm-group hall-of-fame-season" open>
          <summary><b>📅 Sezóna ${season.number}</b><small>${new Date(season.startedAt).toLocaleDateString('cs-CZ')} – ${new Date(season.endedAt).toLocaleDateString('cs-CZ')}</small></summary>
          <div class="hall-of-fame-columns">
            <div class="hall-of-fame-column">
              <h3>🏅 Odznaky</h3>
              ${(season.topBadges || []).slice(0, 3).length
                ? (season.topBadges || []).slice(0, 3).map((entry, index) => `
                  <div class="hall-of-fame-row"><span>${medal(index)}</span><span class="hall-of-fame-name">${escapeHtml(entry.displayName)}</span><span class="hall-of-fame-value">${entry.totalBadges}</span></div>`).join('')
                : '<p class="hall-of-fame-empty">Nikdo se nekvalifikoval.</p>'}
            </div>
            <div class="hall-of-fame-column">
              <h3>🎯 Přesnost testů</h3>
              ${(season.topTests || []).slice(0, 3).length
                ? (season.topTests || []).slice(0, 3).map((entry, index) => `
                  <div class="hall-of-fame-row"><span>${medal(index)}</span><span class="hall-of-fame-name">${escapeHtml(entry.displayName)}</span><span class="hall-of-fame-value">${entry.accuracy} %</span></div>`).join('')
                : '<p class="hall-of-fame-empty">Nikdo se nekvalifikoval.</p>'}
            </div>
          </div>
        </details>`).join('');
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst síň slávy.')}</div>`;
    }
  }

  function groupedTopicsHtml(topicList, rowHtml) {
    const realmList = data.realms.filter((realm) => realm.key !== 'all');
    return realmList.map((realm) => {
      const realmTopics = topicList.filter((topic) => topic.categoryData.realm === realm.key);
      if (!realmTopics.length) return '';
      const byCategory = new Map();
      realmTopics.forEach((topic) => {
        const key = topic.categoryData.key;
        if (!byCategory.has(key)) byCategory.set(key, []);
        byCategory.get(key).push(topic);
      });
      return `
        <details class="question-realm-group" open>
          <summary><b>${realm.icon} ${escapeHtml(realm.title)}</b><small>${realmTopics.length}</small></summary>
          <div class="question-category-list">
            ${[...byCategory.values()].map((catTopics) => `
              <details class="question-category-group" open>
                <summary><b>${escapeHtml(catTopics[0].categoryData.title)}</b><small>${catTopics.length}</small></summary>
                <div class="question-topic-list">${catTopics.map(rowHtml).join('')}</div>
              </details>`).join('')}
          </div>
        </details>`;
    }).join('');
  }

  function renderBookmarks() {
    document.title = 'Uložené materiály · EMS Internal System';
    const saved = topics.filter((topic) => state.bookmarks.has(topic.id));
    const rowHtml = (topic) => `
      <button class="topic-row tilt-card" data-tilt-strength="9" data-tilt-lift="10" data-tilt-scale="1.02" data-topic-id="${topic.id}">
        <span class="topic-row-icon">${topicIcon(topic)}</span>
        <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b><span>${escapeHtml(topic.categoryData.title)}</span></span>
        <span class="level-pill">Otevřít</span>
      </button>`;
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>MOJE</div><h1>Uložené materiály</h1><p>Oblíbená témata jsou uložená u tvého účtu.</p></header>
      <div class="admin-list">${saved.length ? groupedTopicsHtml(saved, rowHtml) : '<div class="empty-card">Zatím tu nic není. U tématu klikni na „☆ Uložit“.</div>'}</div>`;
    $$('[data-topic-id]', $('#specialView')).forEach((button) => button.onclick = () => { location.hash = `topic/${button.dataset.topicId}`; });
  }

  function renderNotes() {
    document.title = 'Moje poznámky · EMS Internal System';
    const noted = topics.filter((topic) => state.notes[topic.id]);
    const rowHtml = (topic) => `
      <button class="topic-row tilt-card" data-tilt-strength="9" data-tilt-lift="10" data-tilt-scale="1.02" data-topic-id="${topic.id}">
        <span class="topic-row-icon">${topicIcon(topic)}</span>
        <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b><span>${escapeHtml(state.notes[topic.id])}</span></span>
        <span class="level-pill">Otevřít</span>
      </button>`;
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>MOJE</div><h1>Moje poznámky</h1><p>Poznámky a zvýraznění vidíš jen ty, jsou vázané na tvůj Discord účet.</p></header>
      <div class="admin-list">${noted.length ? groupedTopicsHtml(noted, rowHtml) : '<div class="empty-card">Zatím žádné poznámky. U tématu napiš text do „📝 Moje poznámka“, uloží se automaticky.</div>'}</div>
      <section class="hl-saved" id="hlSaved" hidden></section>`;
    $$('[data-topic-id]', $('#specialView')).forEach((button) => button.onclick = () => { location.hash = `topic/${button.dataset.topicId}`; });
    loadSavedHighlights();
  }

  async function loadSavedHighlights() {
    const box = $('#hlSaved');
    let result;
    try {
      const response = await fetch('/api/highlights', { credentials: 'same-origin', cache: 'no-store' });
      result = await response.json();
      if (!response.ok || !result.ok) return;
    } catch {
      return;
    }
    if (!box?.isConnected) return;
    const byTopic = new Map();
    result.highlights.forEach((item) => {
      if (!topicById.has(item.topicId)) return;
      if (!byTopic.has(item.topicId)) byTopic.set(item.topicId, []);
      byTopic.get(item.topicId).push(item);
    });
    box.hidden = false;
    box.innerHTML = `<h2>🖍 Zvýraznění</h2>
      ${byTopic.size ? [...byTopic].map(([topicId, items]) => {
        const topic = topicById.get(topicId);
        return `<article class="hl-saved-topic">
          <a href="#topic/${escapeHtml(topicId)}"><span>${topicIcon(topic)}</span>${escapeHtml(topic.title)}</a>
          <ul>${items.map((item) => `<li><mark class="hl-mark">${escapeHtml(item.text.length > 280 ? `${item.text.slice(0, 280)}…` : item.text)}</mark><button type="button" class="hl-saved-remove" data-hl-forget="${escapeHtml(item.id)}" aria-label="Odebrat zvýraznění" title="Odebrat">✕</button></li>`).join('')}</ul>
        </article>`;
      }).join('') : '<div class="empty-card">Zatím nic. V materiálech označ myší (na mobilu podržením) kus textu a klikni na „🖍 Zvýraznit“.</div>'}`;
    $$('[data-hl-forget]', box).forEach((button) => button.onclick = async () => {
      try {
        await postJson('/api/highlights', { id: button.dataset.hlForget }, 'DELETE');
        loadSavedHighlights();
      } catch (error) {
        showToast(error.message);
      }
    });
  }

  // Contracts stay hidden from plain admins until officially released
  // (keep in step with CONTRACTS_RELEASED in _worker.js).
  // Smlouvy: admins get the released templates (so far the employment contract); the Předlohy tab is super-admin only.
  // area 'settings' = shown under Nastavení instead of Administrace.
  const ADMIN_SECTIONS = [
    { key: 'overview', label: 'Co čeká na vyřízení', desc: 'Co právě čeká na vyřízení.' },
    { key: 'leaves', label: 'Omluvenky', desc: 'Kdo je nepřítomný, omluvenky, které ještě nikdo nepřijal, a neomluvené absence na povinných akcích.' },
    { key: 'departments', label: 'Přehled oddělení', desc: 'Všechna oddělení na jednom místě — chiefové, nevyřízené zprávy a žádosti, kontroly aktivity a postup členů.' },
    { key: 'activitycheck', label: 'Kontrola aktivity', desc: 'Vyhlaš kontrolu, kdo je v EMS aktivní, a podívej se, kdo se dlouho neukázal.', tabs: [['checks', 'Kontroly aktivity'], ['inactive', 'Neaktivní']] },
    { key: 'msu', label: 'MSU zkoušky', desc: 'Žádosti o zkoušku MSU, zápis časů z trati a kdo má certifikaci (oprávnění řídit QRV).' },
    { key: 'bonuses', label: 'Prémie', desc: 'Kdo kdy dostal jakou prémii a za co. Zaškrtnutím „Vyplaceno“ se prémie sama zapíše do Financí nemocnice jako výdaj.' },
    { key: 'finance', label: 'Finance nemocnice', desc: 'Příjmy (dotace, platby, dary) i výdaje (prémie, průkazy, faktury) mimo automatickou výplatu. Každou neděli se zapisuje stav kasy.', tabs: [['moves', 'Příjmy a výdaje'], ['cash', 'Kasa a týdenní report']] },
    { key: 'contracts', label: 'Smlouvy', desc: 'Smlouvy z jednotných předloh. Druhá strana je čte a podepisuje online přes odkaz bez přihlášení; 7 dní před koncem přijde upozornění na Discord.', tabs: [['list', 'Přehled smluv'], ['new', 'Nová smlouva'], ['templates', 'Předlohy', 'super']] },
    { key: 'web', label: 'Veřejný web', desc: 'Veřejné stránky nemocnice (bez přihlášení): přihlášky, stížnosti a zprávy od lidí zvenku, aktuality, vedení, oddělení a texty.', tabs: [['applications', 'Přihlášky'], ['complaints', 'Stížnosti a pochvaly'], ['messages', 'Zprávy'], ['news', 'Aktuality'], ['people', 'Vedení a oddělení'], ['positions', 'Volná místa'], ['texts', 'Texty a kontakty']] },
    { key: 'tests', label: 'Testy', desc: 'Zadání testu, opravování a přehled výsledků.' },
    { key: 'questions', label: 'Otázky do testů', desc: 'Otázky ke kapitolám, ze kterých se skládají testy a procvičování.' },
    { key: 'scenarios', label: 'Modelové situace', desc: 'Rozvětvené scénáře, které si čtenáři procházejí.' },
    { key: 'reports', label: 'Nahlášené nepřesnosti', desc: 'Hlášení od čtenářů k chybám v materiálech.' },
    { key: 'stats', label: 'Statistiky výuky', desc: 'Kdo co v materiálech přečetl a uložil, přečtenost témat a ve kterých tématech v testech nejvíc chybují.', tabs: [['readers', 'Čtenáři'], ['progress', 'Přečtenost'], ['accuracy', 'Přesnost v testech']] },
    // --- Nastavení ---
    { key: 'provoz', area: 'settings', label: 'Provoz', desc: 'Začátek týdne pro prémie a finance, nastavení zkoušky MSU a od kdy se vyžaduje nedělní stav kasy.' },
    { key: 'pricing', area: 'settings', label: 'Ceník', desc: 'Sekce a úkony s cenami, ze kterých počítá kalkulačka faktury.' },
    { key: 'notifications', area: 'settings', label: 'Discord', desc: 'Co bot posílá na Discord a kam, role, synchronizace a test bota.', superOnly: true },
    { key: 'security', area: 'settings', label: 'Přihlášení a bezpečnost', desc: 'Jak dlouho přihlášení vydrží, nouzové odhlášení všech a záznam toho, kdo z adminů co na webu udělal.', tabs: [['sessions', 'Přihlášení'], ['log', 'Log aktivity']], superOnly: true },
    { key: 'backups', area: 'settings', label: 'Zálohy', desc: 'Noční zálohy databáze a jejich stažení.', superOnly: true },
    { key: 'guide', area: 'settings', label: 'Příručka a oprávnění', desc: 'Co může uživatel, admin a super admin a jak se s administrací pracuje.' },
  ];
  // a tab marked 'super' shows only to super admins
  const sectionTabs = (section) => (section.tabs || []).filter((tab) => tab[2] !== 'super' || state.isSuperAdmin);
  const adminSectionHref = (section, sub = '') => `#${section.area === 'settings' ? 'settings' : 'admin'}/${section.key}${sub ? `/${sub}` : ''}`;

  // Small counters next to menu items where something waits for you.
  let navBadgesLoadedAt = 0;
  let navBadgesCache = null;

  async function loadNavBadges() {
    // A pulsing yellow dot means "something here needs you"; the reason is in the tooltip.
    const setBadge = (key, text) => {
      $$(`[data-nav-badge="${key}"]`).forEach((badge) => {
        badge.textContent = '';
        badge.hidden = !text;
        badge.title = text || '';
        badge.setAttribute('aria-label', text || '');
      });
    };
    try {
      // The sidebar re-renders on every page change; don't refetch every time.
      if (!navBadgesCache || Date.now() - navBadgesLoadedAt > 60e3) {
        navBadgesLoadedAt = Date.now();
        navBadgesCache = await Promise.all([
          fetch('/api/promotions', { credentials: 'same-origin' }).then((r) => r.json()),
          fetch('/api/vehicles', { credentials: 'same-origin' }).then((r) => r.json()),
          state.isAdmin ? fetch('/api/leave', { credentials: 'same-origin' }).then((r) => r.json()) : null,
          fetch('/api/leadership', { credentials: 'same-origin' }).then((r) => r.json()).catch(() => null),
          state.isAdmin ? fetch('/api/admin/cash/status', { credentials: 'same-origin' }).then((r) => r.json()).catch(() => null) : null,
        ]);
      }
      const [promotions, vehicles, leaves, inbox, cash] = navBadgesCache;
      setBadge('inbox', inbox?.waiting ? 'Zprávy čekají na odpověď vedení' : inbox?.unread ? 'Vedení ti odpovědělo' : '');
      const votes = promotions.awaitingMyVote || 0;
      const toExecute = (promotions.awaitingExecution || []).filter((request) => !request.isOwn).length;
      setBadge('promotions', votes ? 'Čeká na tvůj hlas' : toExecute ? 'Povýšení čeká na provedení' : '');
      const defects = (vehicles.vehicles || []).filter((vehicle) => vehicle.myRole || vehicles.canManage).reduce((sum, vehicle) => sum + (vehicle.openDefects?.length || 0), 0);
      setBadge('vehicles', defects ? 'Nahlášená závada na tvém vozidle' : '');
      setBadge('leaves', leaves?.overview?.unacknowledged ? 'Omluvenky čekají na přijetí' : '');
      setBadge('admin', cash?.due ? 'Chybí nedělní stav kasy' : leaves?.overview?.unacknowledged || toExecute ? 'V administraci něco čeká' : '');
    } catch { /* badges are a nicety */ }
  }

  // Admin menu split into three blocks instead of 15 items in a row.
  const ADMIN_NAV_BLOCKS = [
    ['', ['overview']],
    ['Lidé', ['leaves', 'activitycheck', 'departments']],
    ['Služba', ['msu', 'bonuses', 'finance', 'contracts']],
    ['Veřejnost', ['web']],
    ['Výuka', ['tests', 'questions', 'scenarios', 'reports', 'stats']],
  ];
  const SETTINGS_NAV_BLOCKS = [
    ['', ['provoz', 'pricing']],
    ['Systém', ['notifications', 'security', 'backups']],
    ['', ['guide']],
  ];

  function adminNavHtml() {
    const onAdmin = /^#\/?admin(\/|$)/.test(location.hash);
    const onSettings = /^#\/?settings(\/|$)/.test(location.hash);
    const items = ADMIN_SECTIONS.filter((section) => !section.superOnly || state.isSuperAdmin);
    const group = (id, label, iconName, href, blocks, open, active, badge) => `<div class="nav-group${open ? ' open' : ''}" id="${id}NavGroup">
      <div class="nav-group-head">
        <a class="nav-link" href="${href}" data-special="${id}"><span>${icon(iconName)}</span>${label}${badge}</a>
        <button class="nav-chevron" type="button" id="${id}NavToggle" aria-label="Rozbalit nebo sbalit: ${label}" aria-expanded="${open}">${icon('chevron')}</button>
      </div>
      <div class="nav-sub">${blocks.map(([title, keys]) => { const inBlock = items.filter((section) => keys.includes(section.key)); return inBlock.length ? `${title ? `<small class="nav-sub-heading">${title}</small>` : ''}${inBlock.map((section) => `<a class="nav-sublink${active && state.adminTab === section.key ? ' active' : ''}" href="${adminSectionHref(section)}" data-admin-link="${section.key}">${escapeHtml(section.label)}${section.key === 'leaves' ? '<em class="nav-badge" data-nav-badge="leaves" hidden></em>' : ''}</a>`).join('')}` : ''; }).join('')}</div>
    </div>`;
    return group('admin', 'Administrace', 'sliders', '#admin', ADMIN_NAV_BLOCKS, onAdmin || Boolean(state.adminNavOpen), onAdmin, '<em class="nav-badge" data-nav-badge="admin" hidden></em>')
      + group('settings', 'Nastavení', 'gear', '#settings/provoz', SETTINGS_NAV_BLOCKS, onSettings || Boolean(state.settingsNavOpen), onSettings, '');
  }

  function departmentsNavHtml() {
    const onDepartments = /^#\/?department\//.test(location.hash);
    const open = onDepartments || Boolean(state.departmentsNavOpen);
    return `<div class="nav-group${open ? ' open' : ''}" id="departmentsNavGroup">
      <div class="nav-group-head">
        <a class="nav-link" href="#" id="departmentsNavToggle"><span>${icon('folder')}</span>Oddělení</a>
        <button class="nav-chevron" type="button" id="departmentsNavChevron" aria-label="Rozbalit nebo sbalit oddělení" aria-expanded="${open}">${icon('chevron')}</button>
      </div>
      <div class="nav-sub">${state.myDepartments.map((department) => `<a class="nav-sublink${location.hash === `#department/${department.id}` || location.hash.startsWith(`#department/${department.id}/`) ? ' active' : ''}" href="#department/${department.id}" data-department-link="${department.id}">${escapeHtml(department.name)}</a>`).join('')}</div>
    </div>`;
  }

  function myNavHtml() {
    const onMe = /^#\/?(me|bookmarks|notes|mytests|myactivity|leave|mybonuses)(\/|$)/.test(location.hash);
    return `<a class="nav-link${onMe ? ' active' : ''}" href="#me" data-special="me"><span>${icon('user')}</span>Moje</a>`;
  }

  function fieldToolsNavHtml() {
    const onFieldTools = /^#\/?(xabcde|als)(\/|$)/.test(location.hash);
    const open = onFieldTools || Boolean(state.fieldToolsNavOpen);
    return `<div class="nav-group${open ? ' open' : ''}" id="fieldToolsNavGroup">
      <div class="nav-group-head">
        <a class="nav-link" href="#" id="fieldToolsNavToggle"><span>${icon('bolt')}</span>Pomůcky v terénu</a>
        <button class="nav-chevron" type="button" id="fieldToolsNavChevron" aria-label="Rozbalit nebo sbalit pomůcky v terénu" aria-expanded="${open}">${icon('chevron')}</button>
      </div>
      <div class="nav-sub">
        <a class="nav-sublink${location.hash === '#xabcde' ? ' active' : ''}" href="#xabcde" data-special="xabcde">XABCDE</a>
        <a class="nav-sublink${location.hash === '#als' ? ' active' : ''}" href="#als" data-special="als">ALS tahák</a>
      </div>
    </div>`;
  }



  // ---------- Veřejný web (Administrace) ----------
  // Content of the public hospital site (/) and what visitors send through it.
  const PW_STATUS_CLASS = { new: 'new', review: 'work', interview: 'work', investigating: 'work', accepted: 'ok', resolved: 'ok', rejected: 'bad', done: 'ok' };
  const pwDate = (iso) => (iso ? formatEditDate(iso) : '');

  async function renderPublicWebAdmin(section) {
    const tab = adminSubTab(section);
    const list = $('#adminList');
    try {
      if (['applications', 'complaints', 'messages'].includes(tab)) return await renderPublicInbox(list, tab);
      const response = await fetch('/api/admin/public', { credentials: 'same-origin', cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Nepodařilo se načíst veřejný web.');
      if (tab === 'news') renderPublicNews(list, data);
      else if (tab === 'people') renderPublicPeople(list, data);
      else if (tab === 'positions') renderPublicPositions(list, data);
      else renderPublicTexts(list, data);
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
    }
  }
  const pwReload = () => renderAdmin();
  const pwFail = (error) => alert(error.message);
  const pwOpenLink = (href, label = 'Otevřít na webu') => `<a class="btn ghost small" href="${escapeHtml(href)}" target="_blank" rel="noopener">${label} ↗</a>`;

  async function pwUpload(target, id, file) {
    const form = new FormData();
    form.append('target', target); form.append('id', id || ''); form.append('file', file);
    const response = await fetch('/api/admin/public/image', { method: 'POST', credentials: 'same-origin', body: form });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'Fotku se nepodařilo nahrát.');
    return result;
  }
  const pwPhotoInput = (target, id, label = 'Nahrát fotku') => `<label class="btn ghost small pw-upload">${label}<input type="file" accept="image/png,image/jpeg,image/webp" data-pw-upload="${target}" data-id="${escapeHtml(id || '')}" hidden></label>`;
  function pwBindUploads(root) {
    $$('[data-pw-upload]', root).forEach((input) => input.onchange = async () => {
      const file = input.files[0]; if (!file) return;
      try { await pwUpload(input.dataset.pwUpload, input.dataset.id, file); showToast('Fotka nahraná.'); pwReload(); } catch (error) { pwFail(error); }
    });
  }

  // --- přihlášky, stížnosti, zprávy ---
  async function renderPublicInbox(list, kind) {
    const response = await fetch(`/api/admin/public/${kind}`, { credentials: 'same-origin', cache: 'no-store' });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.error || 'Nepodařilo se načíst.');
    let roster = [];
    if (kind === 'complaints') {
      try { roster = (await (await fetch('/api/roster', { credentials: 'same-origin', cache: 'no-store' })).json()).members || []; } catch { roster = []; }
    }
    const statuses = data.statuses || { new: 'Nová', done: 'Vyřízená' };
    const intro = {
      applications: 'Přihlášky ze stránky <b>Kariéra</b>. Uchazeč se přihlašuje přes Discord, takže víš, komu psát. Stav a odpověď uvidí na webu; pozvánku na pohovor mu pošle bot do soukromé zprávy a uchazeč termín potvrdí nebo si řekne o jiný. Interní poznámka zůstává jen tady.',
      complaints: 'Stížnosti a pochvaly z veřejného webu. Stav a odpověď uvidí autor pod svým kódem. Stížnost na konkrétního zaměstnance jde jedním klikem zapsat do disciplinárky.',
      messages: 'Zprávy pro vedení z kontaktního formuláře. Odpovídá se mimo web — na kontakt, který autor uvedl.',
    }[kind];
    const item = (row) => {
      const head = kind === 'applications'
        ? `<b>${escapeHtml(row.name)}</b><span>${escapeHtml(row.position || 'Obecná přihláška')} · ${row.age} let · Discord ${row.discordId ? `@${escapeHtml(row.discord)} <em class="pw-verified">ověřeno</em>` : escapeHtml(row.discord)}${row.interviewResponse === 'confirmed' ? ' · ✅ pohovor potvrzen' : row.interviewResponse === 'reschedule' ? ' · 🔄 chce jiný termín' : ''}</span>`
        : kind === 'complaints'
          ? `<b>${row.kind === 'praise' ? 'Pochvala' : 'Stížnost'}${row.about ? ` — ${escapeHtml(row.about)}` : ''}</b><span>${escapeHtml(row.author || 'anonymně')}${row.contact ? ` · ${escapeHtml(row.contact)}` : ''}${row.happenedOn ? ` · stalo se ${escapeHtml(czDay(row.happenedOn))}` : ''}</span>`
          : `<b>${escapeHtml(row.subject)}</b><span>${escapeHtml(row.name)} · ${escapeHtml(row.contact)}</span>`;
      const text = kind === 'applications'
        ? `${row.experience ? `<h4>Zkušenosti</h4><p>${escapeHtml(row.experience)}</p>` : ''}<h4>Motivace</h4><p>${escapeHtml(row.motivation)}</p>${row.availability ? `<h4>Čas na službu</h4><p>${escapeHtml(row.availability)}</p>` : ''}${row.phone ? `<h4>Telefon</h4><p>${escapeHtml(row.phone)}</p>` : ''}`
        : `<p>${escapeHtml(row.body)}</p>`;
      const controls = kind === 'messages'
        ? `<div class="pw-controls"><button type="button" class="btn ${row.status === 'done' ? 'ghost' : 'primary'} small" data-pw-done="${escapeHtml(row.id)}" data-status="${row.status === 'done' ? 'new' : 'done'}">${row.status === 'done' ? 'Vrátit mezi nevyřízené' : 'Označit jako vyřízené'}</button>${row.handledBy ? `<small>Vyřídil/a ${escapeHtml(row.handledBy)} ${escapeHtml(pwDate(row.handledAt))}</small>` : ''}</div>`
        : `<form class="pw-controls pw-form" data-pw-item="${escapeHtml(row.id)}">
            <label>Stav<select name="status">${Object.entries(statuses).map(([key, label]) => `<option value="${key}"${row.status === key ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select></label>
            ${kind === 'applications' ? `<label>Termín pohovoru<input type="datetime-local" name="interviewAt" value="${escapeHtml(row.interviewAt)}"></label>
            <label>Místo <small>nepovinné</small><input name="interviewPlace" maxlength="200" value="${escapeHtml(row.interviewPlace)}" placeholder="např. recepce Pillbox Hill"></label>
            ${row.interviewResponse ? `<p class="wide pw-linked">${row.interviewResponse === 'confirmed' ? '✅ Uchazeč termín potvrdil' : `🔄 Uchazeč potřebuje jiný termín: „${escapeHtml(row.interviewResponseNote)}“`} (${escapeHtml(pwDate(row.interviewResponseAt))})</p>` : ''}` : ''}
            <label class="wide">${kind === 'applications' ? 'Zpráva uchazeči' : 'Odpověď na webu'} <small>${kind === 'applications' ? `uvidí ji na webu (kód ${escapeHtml(row.code)}) a v soukromé zprávě, pokud ji pošleš` : `uvidí ji autor pod kódem ${escapeHtml(row.code)}`}</small><textarea name="reply" maxlength="2000" rows="3">${escapeHtml(row.reply)}</textarea></label>
            <label class="wide">Interní poznámka <small>jen pro vedení</small><textarea name="note" maxlength="2000" rows="2">${escapeHtml(row.note)}</textarea></label>
            ${kind === 'complaints' && row.kind === 'complaint' ? (row.disciplineId
              ? `<p class="wide pw-linked">Zapsáno do disciplinárky${row.aboutMember ? ` u ${escapeHtml(row.aboutMember)}` : ''}.</p>`
              : `<div class="wide pw-discipline"><span>Zapsat do disciplinárky:</span>
                  <select name="discordId" aria-label="Zaměstnanec"><option value="">— vyber zaměstnance —</option>${roster.map((m) => `<option value="${escapeHtml(m.discordId)}"${m.discordId === row.aboutDiscordId ? ' selected' : ''}>${escapeHtml(m.callsign)} ${escapeHtml(m.fullName)}</option>`).join('')}</select>
                  <select name="toDiscipline" aria-label="Typ záznamu"><option value="">nezapisovat</option><option value="note">jako poznámku</option><option value="reprimand">jako napomenutí</option><option value="warning">jako písemné varování</option></select></div>`) : ''}
            ${kind === 'applications' ? `<label class="wide pw-check"><input type="checkbox" name="sendDm"${row.discordId ? '' : ' disabled'}> Poslat uchazeči soukromou zprávu na Discord <small>${row.discordId ? 'u stavu „Pozvánka na pohovor“ s termínem a tlačítky pro potvrzení, jinak se stavem a zprávou' : 'přihláška nemá ověřený Discord'}${row.dmStatus ? ` · poslední zpráva: ${row.dmStatus === 'sent' ? 'doručena' : `<b class="pw-dm-fail">nedoručena — ${escapeHtml(row.dmStatus)}</b>`}` : ''}</small></label>` : ''}
            <div class="wide pw-save"><button type="submit" class="btn primary small">Uložit</button>${row.updatedBy ? `<small>Naposledy upravil/a ${escapeHtml(row.updatedBy)} ${escapeHtml(pwDate(row.updatedAt))}</small>` : ''}</div>
          </form>`;
      return `<details class="pw-item"${row.status === 'new' ? ' open' : ''}>
        <summary><span class="pw-status ${PW_STATUS_CLASS[row.status] || ''}">${escapeHtml(statuses[row.status] || row.status)}</span><span class="pw-head">${head}</span><time>${escapeHtml(pwDate(row.createdAt))}</time>${row.code ? `<code>${escapeHtml(row.code)}</code>` : ''}</summary>
        <div class="pw-body">${text}${controls}</div>
      </details>`;
    };
    const recruit = kind === 'applications' ? `<form class="pw-card pw-form pw-recruit" id="pwRecruit">
        <label class="wide">Náborový Discord server <small>Při přihlášení na Kariéře bot uchazeče na tenhle server přidá, aby mu mohl poslat soukromou zprávu. Bot tam potřebuje oprávnění „Vytvořit pozvánku“. Bez serveru zprávy dojdou jen lidem, kteří už s botem nějaký server sdílí.</small>
          <select name="recruit_guild_id"><option value="">— nepřidávat na žádný server —</option>${(data.guilds || []).map((g) => `<option value="${escapeHtml(g.id)}"${g.id === data.recruitGuildId ? ' selected' : ''}>${escapeHtml(g.name)}</option>`).join('')}</select></label>
        <div class="wide pw-save"><button type="submit" class="btn ghost small">Uložit server</button></div>
      </form>` : '';
    list.innerHTML = `<p class="edit-note">${intro}</p>${recruit}${data.items.length ? `<div class="pw-list">${data.items.map(item).join('')}</div>` : '<div class="empty-card">Zatím tu nic není.</div>'}`;
    $$('[data-pw-item]', list).forEach((form) => form.onsubmit = async (event) => {
      event.preventDefault();
      const f = event.currentTarget.elements;
      const payload = { id: form.dataset.pwItem, status: f.status.value, reply: f.reply.value, note: f.note.value };
      if (kind === 'applications') Object.assign(payload, { interviewAt: f.interviewAt.value, interviewPlace: f.interviewPlace.value, sendDm: f.sendDm.checked });
      if (f.toDiscipline?.value) {
        if (!f.discordId.value) { alert('Vyber zaměstnance, kterého se stížnost týká.'); return; }
        if (!confirm('Zapsat stížnost do disciplinárky vybraného zaměstnance?')) return;
        payload.toDiscipline = f.toDiscipline.value; payload.discordId = f.discordId.value;
      }
      try {
        const result = await postJson(`/api/admin/public/${kind}`, payload);
        if (result?.dm && !result.dm.ok) alert(`Uloženo, ale zprávu na Discord se nepodařilo doručit: ${result.dm.error}`);
        else showToast(result?.dm ? 'Uloženo a zpráva odeslána na Discord.' : 'Uloženo.');
        pwReload();
      } catch (error) { pwFail(error); }
    });
    if ($('#pwRecruit')) $('#pwRecruit').onsubmit = (event) => {
      event.preventDefault();
      postJson('/api/admin/public/settings', { recruit_guild_id: event.currentTarget.elements.recruit_guild_id.value }).then(() => showToast('Náborový server uložen.')).catch(pwFail);
    };
    $$('[data-pw-done]', list).forEach((button) => button.onclick = () => postJson('/api/admin/public/messages', { id: button.dataset.pwDone, status: button.dataset.status }).then(pwReload).catch(pwFail));
  }

  // --- aktuality ---
  let pwEditing = null;
  function renderPublicNews(list, data) {
    const editing = pwEditing ? data.news.find((n) => n.id === pwEditing) : null;
    const formHtml = `<form class="pw-card pw-form pw-news-form" id="pwNewsForm">
        <h3>${editing ? 'Upravit článek' : 'Nový článek'}</h3>
        <label class="wide">Nadpis<input name="title" required maxlength="160" value="${escapeHtml(editing?.title || '')}"></label>
        <label>Rubrika <small>např. Záchranná služba, Akce, Pro pacienty</small><input name="category" maxlength="40" value="${escapeHtml(editing?.category || '')}"></label>
        <label class="wide">Perex <small>krátké shrnutí pod nadpisem a v náhledu</small><textarea name="perex" maxlength="300" rows="2">${escapeHtml(editing?.perex || '')}</textarea></label>
        <label class="wide">Text článku<textarea name="body" class="pw-news-body" maxlength="30000" rows="12" required>${escapeHtml(editing?.body || '')}</textarea></label>
        <label class="pw-check"><input type="checkbox" name="published"${editing?.published ? ' checked' : ''}> Zveřejnit na webu</label>
        <div class="wide pw-save">
          <button type="submit" class="btn primary small">${editing ? 'Uložit změny' : 'Uložit článek'}</button>
          ${editing ? `<button type="button" class="btn ghost small" id="pwNewsCancel">Zrušit úpravy</button>${pwPhotoInput('news', editing.id, editing.coverUrl ? 'Vyměnit titulní fotku' : 'Nahrát titulní fotku')}` : '<small>Titulní fotku nahraješ po uložení.</small>'}
        </div>
        ${editing?.coverUrl ? `<img class="pw-cover" src="${escapeHtml(editing.coverUrl)}" alt="">` : ''}
      </form>`;
    list.innerHTML = `
      <div class="pw-toolbar">${pwOpenLink('/aktuality', 'Aktuality na webu')}</div>
      ${formHtml}
      <div class="pw-list">${data.news.length ? data.news.map((n) => `
        <div class="pw-row">
          ${n.coverUrl ? `<img src="${escapeHtml(n.coverUrl)}" alt="">` : '<span class="pw-thumb"></span>'}
          <div><b>${escapeHtml(n.title)}</b><small>${n.published ? `Zveřejněno ${escapeHtml(pwDate(n.publishedAt))}` : 'Koncept — na webu není'}${n.category ? ` · ${escapeHtml(n.category)}` : ''} · ${escapeHtml(n.createdByName)}</small></div>
          <div class="pw-row-actions">
            ${n.published ? pwOpenLink(`/aktuality/${n.slug}`, 'Zobrazit') : ''}
            <button type="button" class="btn ghost small" data-pw-edit="${escapeHtml(n.id)}">Upravit</button>
            <button type="button" class="btn ghost small danger" data-pw-delete="${escapeHtml(n.id)}">Smazat</button>
          </div>
        </div>`).join('') : '<div class="empty-card">Zatím žádné články.</div>'}</div>`;
    const form = $('#pwNewsForm');
    enhanceMarkdownEditor(form, 'textarea.pw-news-body');
    form.onsubmit = async (event) => {
      event.preventDefault();
      const f = form.elements;
      try {
        await postJson('/api/admin/public/news', { id: editing?.id, title: f.title.value, category: f.category.value, perex: f.perex.value, body: f.body.value, published: f.published.checked });
        showToast(f.published.checked ? 'Článek je na webu.' : 'Koncept uložen.');
        pwEditing = null; pwReload();
      } catch (error) { pwFail(error); }
    };
    $('#pwNewsCancel') && ($('#pwNewsCancel').onclick = () => { pwEditing = null; pwReload(); });
    $$('[data-pw-edit]', list).forEach((button) => button.onclick = () => { pwEditing = button.dataset.pwEdit; pwReload(); });
    $$('[data-pw-delete]', list).forEach((button) => button.onclick = () => { if (confirm('Smazat článek? Nejde to vrátit.')) postJson('/api/admin/public/news', { id: button.dataset.pwDelete }, 'DELETE').then(pwReload).catch(pwFail); });
    pwBindUploads(list);
  }

  // --- vedení a oddělení ---
  async function renderPublicPeople(list, data) {
    let roster = [];
    try { roster = (await (await fetch('/api/roster', { credentials: 'same-origin', cache: 'no-store' })).json()).members || []; } catch { roster = []; }
    list.innerHTML = `
      <section class="pw-card">
        <div class="pw-card-head"><h3>Vedení nemocnice</h3>${pwOpenLink('/vedeni')}</div>
        <p class="edit-note">Kdo se ukazuje na stránce Vedení, v jakém pořadí a s jakou funkcí. Bez fotky se zobrazí iniciály.</p>
        <div class="pw-list">${data.leaders.map((l, i) => `
          <form class="pw-leader" data-pw-leader="${escapeHtml(l.id)}">
            <span class="pw-avatar">${l.photoUrl ? `<img src="${escapeHtml(l.photoUrl)}" alt="">` : escapeHtml(l.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2))}</span>
            <div class="pw-leader-fields"><input name="name" maxlength="80" value="${escapeHtml(l.name)}" aria-label="Jméno"><input name="title" maxlength="80" value="${escapeHtml(l.title)}" aria-label="Funkce"><textarea name="bio" maxlength="600" rows="2" aria-label="Krátký popis" placeholder="Krátký popis (nepovinné)">${escapeHtml(l.bio)}</textarea></div>
            <div class="pw-row-actions">
              <button type="submit" class="btn primary small">Uložit</button>
              ${pwPhotoInput('leader', l.id, l.photoUrl ? 'Vyměnit fotku' : 'Nahrát fotku')}
              <button type="button" class="btn ghost small" data-pw-move="-1"${i === 0 ? ' disabled' : ''} aria-label="Výš">↑</button>
              <button type="button" class="btn ghost small" data-pw-move="1"${i === data.leaders.length - 1 ? ' disabled' : ''} aria-label="Níž">↓</button>
              <button type="button" class="btn ghost small danger" data-pw-remove>Odebrat</button>
            </div>
          </form>`).join('') || '<div class="empty-card">Zatím nikdo.</div>'}</div>
        <form class="pw-form pw-add" id="pwLeaderAdd">
          <label>Zaměstnanec <small>vyplní jméno</small><select name="pick"><option value="">— vybrat ze seznamu —</option>${roster.map((m) => `<option value="${escapeHtml(m.discordId)}" data-name="${escapeHtml(m.fullName)}">${escapeHtml(m.callsign)} ${escapeHtml(m.fullName)}</option>`).join('')}</select></label>
          <label>Jméno<input name="name" maxlength="80" required></label>
          <label>Funkce<input name="title" maxlength="80" required placeholder="např. Ředitel nemocnice"></label>
          <div class="pw-save"><button type="submit" class="btn primary small">Přidat do vedení</button></div>
        </form>
      </section>
      <section class="pw-card">
        <div class="pw-card-head"><h3>Oddělení na webu</h3>${pwOpenLink('/oddeleni')}</div>
        <p class="edit-note">Oddělení se berou z intranetu. Tady nastavíš, která se na webu ukážou a jaký popis u nich bude. Vedoucí oddělení se doplní sám podle Chiefa.</p>
        <div class="pw-list">${data.departments.map((d) => `
          <form class="pw-dept" data-pw-dept="${escapeHtml(d.id)}">
            <div class="pw-dept-head"><b>${escapeHtml(d.name)}</b><small>${d.chief ? `Chief: ${escapeHtml(d.chief)}` : 'bez Chiefa'}</small><label class="pw-check"><input type="checkbox" name="visible"${d.visible ? ' checked' : ''}> Ukázat na webu</label></div>
            <textarea name="description" maxlength="1500" rows="2" placeholder="Popis pro veřejnost — čím se oddělení zabývá">${escapeHtml(d.description)}</textarea>
            <div class="pw-save"><button type="submit" class="btn ghost small">Uložit</button></div>
          </form>`).join('')}</div>
      </section>`;
    const add = $('#pwLeaderAdd');
    add.elements.pick.onchange = () => { const o = add.elements.pick.selectedOptions[0]; if (o?.dataset.name) add.elements.name.value = o.dataset.name; };
    add.onsubmit = (event) => { event.preventDefault(); const f = add.elements; postJson('/api/admin/public/leaders', { discordId: f.pick.value, name: f.name.value, title: f.title.value }).then(() => { showToast('Přidáno.'); pwReload(); }).catch(pwFail); };
    $$('[data-pw-leader]', list).forEach((form) => {
      const id = form.dataset.pwLeader;
      form.onsubmit = (event) => { event.preventDefault(); const f = form.elements; postJson('/api/admin/public/leaders', { id, name: f.name.value, title: f.title.value, bio: f.bio.value }).then(() => showToast('Uloženo.')).catch(pwFail); };
      $$('[data-pw-move]', form).forEach((b) => b.onclick = () => postJson('/api/admin/public/leaders', { id, move: Number(b.dataset.pwMove) }).then(pwReload).catch(pwFail));
      $('[data-pw-remove]', form).onclick = () => { if (confirm('Odebrat z vedení na webu?')) postJson('/api/admin/public/leaders', { id }, 'DELETE').then(pwReload).catch(pwFail); };
    });
    $$('[data-pw-dept]', list).forEach((form) => form.onsubmit = (event) => {
      event.preventDefault();
      postJson('/api/admin/public/departments', { id: form.dataset.pwDept, visible: form.elements.visible.checked, description: form.elements.description.value }).then(() => showToast('Uloženo.')).catch(pwFail);
    });
    pwBindUploads(list);
  }

  // --- volná místa ---
  function renderPublicPositions(list, data) {
    list.innerHTML = `
      <div class="pw-toolbar">${pwOpenLink('/kariera', 'Kariéra na webu')}</div>
      <p class="edit-note">Pozice, které se ukazují na stránce Kariéra a dají se vybrat v přihlášce. Bez otevřených pozic jde poslat obecná přihláška.</p>
      <div class="pw-list">${data.positions.map((p) => `
        <form class="pw-card pw-form" data-pw-position="${escapeHtml(p.id)}">
          <label class="wide">Název<input name="title" maxlength="100" value="${escapeHtml(p.title)}" required></label>
          <label class="wide">Popis<textarea name="description" maxlength="1500" rows="3">${escapeHtml(p.description)}</textarea></label>
          <label class="pw-check"><input type="checkbox" name="open"${p.open ? ' checked' : ''}> Otevřená (ukázat na webu)</label>
          <div class="wide pw-save"><button type="submit" class="btn primary small">Uložit</button><button type="button" class="btn ghost small danger" data-pw-remove>Smazat</button></div>
        </form>`).join('')}</div>
      <form class="pw-card pw-form" id="pwPositionAdd">
        <h3>Nová pozice</h3>
        <label class="wide">Název<input name="title" maxlength="100" required placeholder="např. Zdravotní sestra / bratr"></label>
        <label class="wide">Popis<textarea name="description" maxlength="1500" rows="3"></textarea></label>
        <div class="wide pw-save"><button type="submit" class="btn primary small">Přidat pozici</button></div>
      </form>`;
    $('#pwPositionAdd').onsubmit = (event) => { event.preventDefault(); const f = event.currentTarget.elements; postJson('/api/admin/public/positions', { title: f.title.value, description: f.description.value }).then(pwReload).catch(pwFail); };
    $$('[data-pw-position]', list).forEach((form) => {
      const id = form.dataset.pwPosition;
      form.onsubmit = (event) => { event.preventDefault(); const f = form.elements; postJson('/api/admin/public/positions', { id, title: f.title.value, description: f.description.value, open: f.open.checked }).then(() => showToast('Uloženo.')).catch(pwFail); };
      $('[data-pw-remove]', form).onclick = () => { if (confirm('Smazat pozici?')) postJson('/api/admin/public/positions', { id }, 'DELETE').then(pwReload).catch(pwFail); };
    });
  }

  // --- texty a kontakty ---
  function renderPublicTexts(list, data) {
    const s = data.settings;
    const field = (key, label, rows = 0, hint = '') => `<label class="${rows ? 'wide' : ''}">${label}${hint ? ` <small>${hint}</small>` : ''}${rows ? `<textarea name="${key}" rows="${rows}" maxlength="2000">${escapeHtml(s[key])}</textarea>` : `<input name="${key}" maxlength="200" value="${escapeHtml(s[key])}">`}</label>`;
    list.innerHTML = `
      <div class="pw-toolbar">${pwOpenLink('/', 'Úvodní stránka')}</div>
      <section class="pw-card pw-hero-admin">
        <div>${data.heroUrl ? `<img src="${escapeHtml(data.heroUrl)}" alt="">` : '<span class="pw-thumb wide"></span>'}</div>
        <div><h3>Fotka na úvodní stránce</h3><p class="edit-note">Velká fotka za nadpisem, nejlépe na šířku (např. budova nemocnice nebo posádka u sanitky). Bez fotky je tam modrý přechod.</p>${pwPhotoInput('hero', '', data.heroUrl ? 'Vyměnit fotku' : 'Nahrát fotku')}</div>
      </section>
      <form class="pw-card pw-form" id="pwTexts">
        <h3>Úvodní stránka</h3>
        ${field('hero_title', 'Hlavní nadpis', 2)}
        ${field('hero_text', 'Text pod nadpisem', 3)}
        ${field('about', 'O nemocnici', 4, 'úvodní stránka a Oddělení')}
        ${field('careers_text', 'Text u Kariéry', 3)}
        <h3 class="wide">Kontakty</h3>
        ${field('emergency', 'Tísňová linka')}
        ${field('phone', 'Telefon na recepci')}
        ${field('email', 'E-mail')}
        ${field('address', 'Adresa', 2)}
        ${field('visiting_hours', 'Návštěvní hodiny', 2)}
        <div class="wide pw-save"><button type="submit" class="btn primary small">Uložit texty</button>${data.turnstile ? '<small>Formuláře chrání Cloudflare Turnstile.</small>' : '<small>Formuláře chrání skryté pole, časová kontrola a limit odeslání. Cloudflare Turnstile zatím není nastavený.</small>'}</div>
      </form>`;
    $('#pwTexts').onsubmit = (event) => {
      event.preventDefault();
      const payload = Object.fromEntries([...new FormData(event.currentTarget).entries()]);
      postJson('/api/admin/public/settings', payload).then(() => showToast('Texty uložené — na webu jsou hned.')).catch(pwFail);
    };
    pwBindUploads(list);
  }

  async function renderAdmin() {
    const section = ADMIN_SECTIONS.find((item) => item.key === state.adminTab) || ADMIN_SECTIONS[0];
    document.title = `${section.label} · ${section.area === 'settings' ? 'Nastavení' : 'Administrace'} · EMS Internal System`;
    $$('[data-special="admin"], [data-special="settings"]').forEach((link) => link.classList.toggle('active', link.dataset.special === (section.area === 'settings' ? 'settings' : 'admin')));
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>${section.area === 'settings' ? 'NASTAVENÍ' : 'ADMINISTRACE'}</div><h1>${escapeHtml(section.label)}</h1><p>${escapeHtml(section.desc)}</p></header>
      ${section.tabs ? `<div class="admin-subtabs" role="tablist">${sectionTabs(section).map(([key, label]) => `<a role="tab" class="admin-subtab${adminSubTab(section) === key ? ' active' : ''}" aria-selected="${adminSubTab(section) === key}" href="${adminSectionHref(section, key)}">${escapeHtml(label)}</a>`).join('')}</div>` : ''}
      <div id="adminList"><div class="empty-card">${skeletonHtml()}</div></div>`;
    if (state.adminTab === 'guide') { renderAdminGuide(); return; }
    if (state.adminTab === 'reports') await loadAdminReports();
    else if (state.adminTab === 'questions') await loadAdminQuestions();
    else if (state.adminTab === 'tests') await loadAdminTests();
    else if (state.adminTab === 'scenarios') await loadAdminScenarios();
    else if (state.adminTab === 'stats') {
      const tab = adminSubTab(section);
      await (tab === 'accuracy' ? loadTopicAccuracy() : tab === 'progress' ? loadAdminProgress() : loadAdminUsers());
    }
    else if (state.adminTab === 'security') { if (adminSubTab(section) === 'log') await loadActivityLog(); else renderSessionsAdmin(); }
    else if (state.adminTab === 'backups') await renderBackupsAdmin();
    else if (state.adminTab === 'provoz') await renderOperationsSettings();
    else if (state.adminTab === 'leaves') await renderLeavesAdmin();
    else if (state.adminTab === 'departments') await renderDepartmentsOverview();
    else if (state.adminTab === 'activitycheck') await (adminSubTab(section) === 'inactive' ? loadInactiveUsers() : renderActivityCheckAdmin());
    else if (state.adminTab === 'contracts') await renderContractsAdmin(section);
    else if (state.adminTab === 'pricing') await renderPricingAdmin();
    else if (state.adminTab === 'web') await renderPublicWebAdmin(section);
    else if (state.adminTab === 'finance') await (adminSubTab(section) === 'cash' ? renderCashAdmin() : renderExpensesAdmin());
    else if (state.adminTab === 'bonuses') await renderBonusesAdmin();
    else if (state.adminTab === 'msu') await renderMsuAdmin();
    else if (state.adminTab === 'notifications') {
      await renderBotSettings();
      // The bot test sits at the bottom of the same page.
      const testBox = document.createElement('section');
      testBox.className = 'bot-settings-group bot-test-group';
      testBox.innerHTML = '<h2>Test bota</h2><div class="bot-test-body"></div>';
      ($('.bot-settings') || $('#adminList')).appendChild(testBox);
      await renderBotTest($('.bot-test-body', testBox));
    }
    else await loadAdminOverview();
  }

  function adminSubTab(section) {
    const tabs = sectionTabs(section);
    return tabs.some(([key]) => key === state.adminSub) ? state.adminSub : tabs[0]?.[0];
  }

  async function renderBotTest(list = $('#adminList')) {
    let members = [];
    try {
      const response = await fetch('/api/roster', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst zaměstnance.');
      members = result.members.filter((member) => !member.isYou);
    } catch (error) {
      list.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    list.innerHTML = `
      <div class="bot-test-card">
        <p>Test ověří, že bot umí načíst členy serveru (potřebné pro hlasování o povýšení a noční synchronizaci) a měnit přezdívky (potřebné pro provedení povýšení a formulář při prvním přihlášení). Vybranému člověku na okamžik nastaví přezdívku s „ (test)“ a hned ji vrátí zpátky.</p>
        <label class="profile-gate-label" for="botTestMember">Na kom to vyzkoušet</label>
        <select id="botTestMember" class="profile-gate-input">
          <option value="">— vyber člověka —</option>
          ${members.map((member) => `<option value="${escapeHtml(member.discordId)}">${escapeHtml(member.callsign)} · ${escapeHtml(member.fullName)}</option>`).join('')}
        </select>
        <button type="button" class="btn primary" id="botTestRun">Spustit test</button>
        <ul class="bot-test-steps" id="botTestSteps" hidden></ul>
      </div>`;
    $('#botTestRun').onclick = async () => {
      const discordId = $('#botTestMember').value;
      const steps = $('#botTestSteps');
      if (!discordId) { steps.hidden = false; steps.innerHTML = '<li class="fail"><b>Vyber člověka ze seznamu.</b></li>'; return; }
      const button = $('#botTestRun');
      button.disabled = true;
      steps.hidden = false;
      steps.innerHTML = '<li><b>Probíhá…</b></li>';
      try {
        const response = await fetch('/api/admin/bot-test', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ discordId }),
        });
        const result = await response.json();
        if (!result.steps) throw new Error(result.error || 'Test se nepodařilo spustit.');
        steps.innerHTML = result.steps.map((step) => `<li class="${step.ok ? 'ok' : 'fail'}"><b>${step.ok ? '✓' : '✗'} ${escapeHtml(step.label)}</b><small>${escapeHtml(step.detail || '')}</small></li>`).join('')
          + `<li class="${result.ok ? 'ok' : 'fail'} summary"><b>${result.ok ? 'Bot funguje, jak má.' : 'Něco nefunguje — viz kroky výše.'}</b></li>`;
      } catch (error) {
        steps.innerHTML = `<li class="fail"><b>${escapeHtml(error.message)}</b></li>`;
      } finally {
        button.disabled = false;
      }
    };
  }

  const PERMISSION_GROUPS = [
    { title: 'Čtení a učení', rows: [
      ['Číst materiály ve svých oblastech', 1, 1, 1],
      ['Záložky, poznámky a značení přečtených témat', 1, 1, 1],
      ['Procvičování, denní otázka a odznaky', 1, 1, 1],
      ['Hrát modelové situace', 1, 1, 1],
      ['Absolvovat test, který mu někdo zadal', 1, 1, 1],
      ['Nahlásit nepřesnost v materiálu', 1, 1, 1],
      ['Vidět seznam zaměstnanců a upravit svůj vlastní řádek', 1, 1, 1, 'Volačka, jméno a e-mail (Discord) se doplní samy; telefon si vyplňuje každý sám.'],
      ['Podat omluvenku (Moje → Omluvenky)', 1, 1, 1, 'Platí hned; ostatní vidí jen „nepřítomen do“, důvod jen vedení.'],
      ['Přihlásit se na akci v kalendáři', 1, 1, 1, 'Na akci oddělení jen jeho členové.'],
      ['Vidět vozidla, ke kterým je přiřazený', 1, 1, 1, 'Kdo za vůz odpovídá, může přiřazeným poslat oznámení (např. že je rozbitý).'],
    ] },
    { title: 'Správa webu', rows: [
      ['Vidět sekci Administrace', 0, 1, 1],
      ['Přehled, Čtenáři (i neaktivní) a Statistiky materiálů', 0, 1, 1],
      ['Zobrazit data uživatelů a smazat je', 0, 1, 1, 'Smazání je nevratné.'],
      ['Vyřizovat hlášení nepřesností', 0, 1, 1, 'Přiřadit, změnit stav, dopsat poznámku, i hromadně.'],
      ['Zadat test (i více lidem), zrušit ho a obodovat', 0, 1, 1, 'Zadaný test přepne uživatele do testovacího režimu.'],
      ['Upravit otázky ke kapitolám', 0, 1, 1],
      ['Vytvořit, upravit a smazat modelové situace', 0, 1, 1],
      ['Poslat oznámení všem do zvonečku (a na Discord)', 0, 1, 1],
      ['Ručně opravit volačku komukoli', 0, 1, 1, 'Pojistka pro případ, že se přezdívka nesynchronizuje správně.'],
      ['Přiřadit oddělení a nastavit Chiefa oddělení', 0, 1, 1, 'V oddělení může být Chief jen jeden — nastavením se odebere předchozímu.'],
      ['Přijímat omluvenky', 0, 1, 1, 'Omluvenka platí i bez toho — „Přijímám“ jen potvrdí, že o ní vedení ví.'],
      ['Záznamy a pochvaly (Zaměstnanci → Záznamy)', 0, 1, 1, 'Dotyčný je nevidí; platí, dokud je správce ručně nezruší. U hlasování o povýšení je vidíte v zeleném a červeném poli.'],
      ['Ukončit člověka u EMS (Zaměstnanci → Ukončit)', 0, 1, 1, 'Bot mu na tvém serveru sebere roli pro přístup, na EMS serveru role a přezdívku, které spravuje web, a web ho odebere z oddělení, vozidel a akcí. Správce nebo super admina může ukončit jen super admin.'],
      ['Hlasovat o povýšení a provést schválené', 0, 1, 1, 'Vlastní povýšení provést nejde. Provedení změní volačku v tabulce i na Discordu.'],
      ['Vytvářet akce v kalendáři pro celou nemocnici', 0, 1, 1, 'Chief oddělení může vytvářet akce svého oddělení.'],
      ['Spravovat vozidla a přiřazovat k nim lidi', 0, 1, 1, 'Jednotlivě, celé oddělení nebo hodnost; vidí i kdo žádné auto nemá.'],
    ] },
    { title: 'Jen super admin', rows: [
      ['Upravit text materiálů přímo na webu', 0, 0, 1, 'Tužka u každého bloku textu, s historií a návratem na původní znění.'],
      ['Smazat hlášení nepřesnosti', 0, 0, 1],
      ['Smazat test nebo testové záznamy (i hromadně)', 0, 0, 1],
      ['Vynulovat série všem, resetovat sezónu, nastavit testovacího šampiona', 0, 0, 1],
      ['Prohlížet Log aktivity', 0, 0, 1, 'Kdo z adminů co udělal.'],
      ['Přidávat, upravovat a mazat hodnosti/volačky v seznamu zaměstnanců', 0, 0, 1, 'Nová hodnost se tím propíše i do filtru bez zásahu do kódu.'],
      ['Přidávat, upravovat a mazat oddělení v seznamu zaměstnanců', 0, 0, 1],
      ['Ručně spustit synchronizaci seznamu zaměstnanců s Discordem', 0, 0, 1, 'Jinak běží sama každou noc. Vyžaduje nastaveného Discord bota.'],
      ['Nastavit, co Discord bot posílá a kam', 0, 0, 1, 'Administrace → Discord oznámení: DM, nebo vybraný kanál.'],
      ['Zálohy databáze — přehled a stažení', 0, 0, 1, 'Záloha se dělá sama každou noc, drží se 14 dní.'],
      ['Zrušit a smazat hlasování o povýšení', 0, 0, 1],
    ] },
  ];

  const ADMIN_HOWTO = [
    ['overview', 'Karty ukazují nevyřešená hlášení, běžící testy, testy k obodování a počty uživatelů a situací.', 'Začni den tady. Kliknutím na kartu skočíš rovnou do příslušné sekce.'],
    ['activitycheck', 'Vyhlášení kontroly aktivity a seznam, kdo se nejdéle neukázal (záložka Neaktivní).', 'Kontrolu vyhlásíš s termínem; po jeho konci vyřešíš ty, kdo nepotvrdili. V Neaktivních je seřazeno od nejdéle neaktivních.'],
    ['reports', 'Hlášení, která čtenáři posílají tlačítkem „Nahlásit“.', 'Stavy jsou Nové, Probíhá a Zpracováno. Přiřaď hlášení sobě, dopiš poznámku a po vyřízení ho označ jako Zpracováno (jde i u více hlášení najednou). Text materiálu opraví super admin, proto do poznámky napiš, co přesně a kde změnit.'],
    ['questions', 'Otázky ke kapitolám, ze kterých se skládají testy a procvičování.', 'Najdi téma, uprav nebo přidej otázky s odpověďmi a ulož. Změna se použije při dalším zadání testu.'],
    ['tests', 'Zadání testu a přehled všech testů: čeká na vyplnění, čeká na opravu, hotové.', '„+ Zadat test“: vyber lidi (filtr podle oddělení a hodnosti, i celé oddělení najednou) a pak témata. Kdo test dostane, přepne se do testovacího režimu, dokud ho neodešle. U odevzdaného testu projdi odpovědi, označ správné a uděl známku. Rozpracovaný test můžeš zrušit, mazat může jen super admin.'],
    ['scenarios', 'Modelové situace, které si čtenáři procházejí krok za krokem.', 'Vytvoř novou nebo uprav existující situaci pro danou oblast a ulož. Smazání je nevratné.'],
    ['stats', 'Kdo co přečetl a uložil (Čtenáři), přečtenost témat a přesnost v testech, každé na své záložce.', 'Přečtenost: rozbal oblast a kapitolu — najdeš témata, která nikdo nečte. Přesnost: seřazeno od nejnižší úspěšnosti; slabé téma je kandidát na srozumitelnější text.'],
    ['pricing', 'Ceník ošetření a úkonů, ze kterého počítá kalkulačka faktury (menu Ceník a faktura).', 'Přidej sekci (např. Zlomeniny, Střelné rány) a do ní úkony s cenou v celých dolarech a případnou poznámkou. Každé pole se uloží samo, jakmile ho opustíš; šipkami měníš pořadí. Smazání sekce smaže i její úkony.'],
    ['leaves', 'Aktuální a nadcházející omluvenky a ty, které skončily za posledních 14 dní.', 'Omluvenka platí hned; tlačítkem „Přijímám“ jen potvrdíš, že o ní vedení ví — dotyčnému přijde upozornění.'],
    ['notifications', 'Co bot posílá na Discord a kam, role, synchronizace a test bota.', 'U každé události zapni/vypni, vyber DM nebo kanál a případně roli k pingu. Nahoře nastavíš oznamovací server, dole povolené role a role oddělení, Chiefů a hodností — podle nich se řídí i to, kdo oznámení uvidí ve zvonečku. „Synchronizace rolí a přezdívek“ dole nechá bota tyhle role lidem na serveru přidávat a odebírat podle webu a nastavovat přezdívku s volačkou (hned při změně i každou noc v 6:00); „Zkontrolovat role“ ukáže rozdíly a srovná je. Úplně dole je test bota: vyber člověka a ověř, že bot vidí členy serveru a umí měnit přezdívky.'],
    ['provoz', 'Začátek týdne pro prémie a finance, nastavení zkoušky MSU a od kdy se vyžaduje stav kasy.', 'Týdny mění super admin, ostatní admin. Změna týdnů nic nesmaže, jen jinak seskupí položky.'],
    ['security', 'Přihlášení drží 7 dní od poslední návštěvy, role z Discordu se ověřují každé 2 hodiny.', '„Odhlásit všechny“ je nouzová brzda, třeba při podezření na zneužitý účet. Všichni kromě tebe se musí znovu přihlásit, data zůstanou.'],
    ['backups', 'Noční zálohy databáze za posledních 14 dní.', 'Zkontroluj, že poslední záloha je „Kompletní“. Stažený soubor slouží k obnově — tu udělá správce webu.'],
  ];

  function renderAdminGuide() {
    const permMark = (yes) => (yes
      ? '<span class="perm yes" role="img" aria-label="Ano">✓</span>'
      : '<span class="perm no" role="img" aria-label="Ne">—</span>');
    const permRows = PERMISSION_GROUPS.map((group) => `
      <tr class="perm-group"><th colspan="4" scope="colgroup">${escapeHtml(group.title)}</th></tr>
      ${group.rows.map(([label, user, admin, superAdmin, note]) => `
        <tr>
          <th scope="row">${escapeHtml(label)}${note ? `<small>${escapeHtml(note)}</small>` : ''}</th>
          <td>${permMark(user)}</td><td>${permMark(admin)}</td><td>${permMark(superAdmin)}</td>
        </tr>`).join('')}`).join('');
    const howtoRows = ADMIN_HOWTO.map(([key, what, how]) => {
      const section = ADMIN_SECTIONS.find((item) => item.key === key);
      if (!section || (section.superOnly && !state.isSuperAdmin)) return '';
      return `<tr><th scope="row"><a href="${adminSectionHref(section)}">${escapeHtml(section.label)}</a>${section.superOnly ? '<small>jen super admin</small>' : ''}</th><td>${escapeHtml(what)}</td><td>${escapeHtml(how)}</td></tr>`;
    }).join('');

    $('#adminList').innerHTML = `
      <div class="guide">
        <section class="guide-section">
          <h2>Tři role</h2>
          <div class="guide-roles">
            <div><b>Uživatel</b><span>Čte materiály, učí se a plní testy. Přístup k jednotlivým oblastem (terénní péče, interní péče, psychiatrie, školení) mu dávají role na Discordu.</span></div>
            <div><b>Admin</b><span>S rolí „správce“ má přístup ke všem oblastem a k Administraci. Řídí testy, hlášení, otázky a modelové situace a posílá oznámení (megafon vedle zvonečku).</span></div>
            <div><b>Super admin</b><span>Vše, co admin, a navíc úpravu textu materiálů, mazání a hromadné zásahy. Je to záměrně úzký okruh lidí.</span></div>
          </div>
          <p class="guide-note">Role se nastavují v Discordu, ne na webu. Web je čte při přihlášení, takže po změně role se dotyčný musí odhlásit a přihlásit znovu.</p>
          <p class="guide-note"><b>Chief oddělení</b> je běžný uživatel, kterého admin v Zaměstnancích označí jako Chiefa. Spravuje stránku a nábory svého oddělení, schvaluje akreditace, přidává lidi do oddělení a vytváří akce oddělení v kalendáři.</p>
          <p class="guide-note"><b>Oznámení všem</b> pošleš megafonem vedle zvonečku. Vybrané role a lidé určují, kdo ho uvidí ve zvonečku a koho bot označí na Discordu; bez výběru ho uvidí všichni.</p>
        </section>

        <section class="guide-section">
          <h2>Kdo co smí</h2>
          <div class="perm-wrap">
            <table class="perm-table">
              <thead><tr><th scope="col">Akce</th><th scope="col">Uživatel</th><th scope="col">Admin</th><th scope="col">Super admin</th></tr></thead>
              <tbody>${permRows}</tbody>
            </table>
          </div>
        </section>

        <section class="guide-section">
          <h2>Jak s jednotlivými sekcemi pracovat</h2>
          <div class="perm-wrap">
            <table class="howto-table">
              <thead><tr><th scope="col">Sekce</th><th scope="col">Co v ní najdeš</th><th scope="col">Jak s ní pracovat</th></tr></thead>
              <tbody>${howtoRows}</tbody>
            </table>
          </div>
        </section>

        <section class="guide-section">
          <h2>Co zvládneš sám a s čím jít za super adminem</h2>
          <div class="guide-split">
            <div>
              <h3>Vyřiď sám jako admin</h3>
              <ul>
                <li>Zadání a obodování testů</li>
                <li>Vyřízení hlášení nepřesností (stav, přiřazení, poznámka)</li>
                <li>Úprava otázek ke kapitolám a modelových situací</li>
                <li>Oznámení ve zvonečku (tlačítko s megafonem vedle zvonečku)</li>
                <li>Sledování postupu, přesnosti témat a neaktivních lidí</li>
                <li>Omluvenky, záznamy a pochvaly, vozidla, hlasování a provedení povýšení</li>
              </ul>
            </div>
            <div>
              <h3>Jdi za super adminem</h3>
              <ul>
                <li>Oprava nebo doplnění textu v materiálech</li>
                <li>Smazání hlášení, testů nebo testových záznamů</li>
                <li>Reset sezóny, vynulování sérií, testovací šampion</li>
                <li>Chyba na webu nebo nápad na novou funkci</li>
                <li>Kontrola, kdo co změnil (Log aktivity)</li>
              </ul>
            </div>
          </div>
        </section>
      </div>`;
  }

  // ---------- staff roster ----------
  let rosterCache = null;
  let rosterFilterTag = '';
  let rosterFilterDept = '';
  let rosterFilterAbsent = false;
  let rosterPendingQuery = '';

  async function renderStaffRoster() {
    document.title = 'Zaměstnanci · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>TÝM</div><h1>Zaměstnanci</h1><p>Kdo v EMS slouží, v jaké hodnosti a jak ho zastihnout.</p><p class="special-note">Volačka, jméno a e-mail (Discord) se doplní samy podle přezdívky na Discordu ve tvaru „[EMT] Jméno“. Telefon si každý vyplní sám u svého řádku.</p></header>
      <div id="adminList"><div class="empty-card">${skeletonHtml()}</div></div>`;
    await loadStaffRoster();
  }

  async function loadStaffRoster() {
    const container = $('#adminList');
    try {
      const [rosterResponse, positionsResponse] = await Promise.all([
        fetch('/api/roster', { credentials: 'same-origin', cache: 'no-store' }),
        state.isSuperAdmin ? fetch('/api/admin/roster/positions', { credentials: 'same-origin', cache: 'no-store' }) : Promise.resolve(null),
      ]);
      const roster = await rosterResponse.json();
      if (!rosterResponse.ok || !roster.ok) throw new Error(roster.error || 'Nepodařilo se načíst seznam zaměstnanců.');
      rosterCache = roster;
      rosterCache.allPositions = positionsResponse ? (await positionsResponse.json()).positions || [] : roster.positions;
      rosterCache.allDepartments = roster.departments || [];
      rosterFilterTag = '';
      rosterFilterDept = '';
      rosterFilterAbsent = false;
      renderRosterBody();
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst seznam zaměstnanců.')}</div>`;
    }
  }

  function renderRosterBody() {
    const container = $('#adminList');
    if (!rosterCache) return;
    const { members } = rosterCache;
    container.innerHTML = `
      <div class="roster-toolbar">
        <label class="roster-search-box"><input type="search" id="rosterSearchInput" placeholder="Hledat jméno nebo volačku…"></label>
        <select class="roster-filter-select" id="rosterTagFilter">
          <option value="">Všechny hodnosti</option>
          ${[...rosterCache.allPositions].sort((a, b) => a.order - b.order).map((position) => `<option value="${escapeHtml(position.tag)}"${rosterFilterTag === position.tag ? ' selected' : ''}>${escapeHtml(position.name)}</option>`).join('')}
        </select>
        <select class="roster-filter-select" id="rosterDeptFilter">
          <option value="">Všechna oddělení</option>
          <option value="__none__"${rosterFilterDept === '__none__' ? ' selected' : ''}>Bez oddělení</option>
          ${rosterCache.allDepartments.map((department) => `<option value="${escapeHtml(department.id)}"${rosterFilterDept === department.id ? ' selected' : ''}>${escapeHtml(department.name)}</option>`).join('')}
        </select>
        ${state.isAdmin ? `<label class="roster-absent-filter"><input type="checkbox" id="rosterAbsentFilter"${rosterFilterAbsent ? ' checked' : ''}> Jen nepřítomní (${members.filter((member) => member.absentUntil).length})</label>` : ''}
        ${state.isAdmin ? '<button type="button" class="btn ghost" id="rosterAddManualBtn">+ Přidat ručně</button>' : ''}
        ${state.isSuperAdmin ? '<button type="button" class="btn ghost" id="rosterManagePositionsBtn">⚙️ Spravovat hodnosti</button>' : ''}
        ${state.isSuperAdmin ? '<button type="button" class="btn ghost" id="rosterManageDepartmentsBtn">🏥 Spravovat oddělení</button>' : ''}
        ${state.isSuperAdmin ? '<button type="button" class="btn ghost" id="rosterResyncBtn">🔄 Natáhnout znovu z Discordu</button>' : ''}
      </div>
      <div id="rosterManagePanel"></div>
      <div id="rosterDepartmentsPanel"></div>
      <div id="rosterAddPanel"></div>
      <div id="rosterGroups"></div>
      ${members.length === 0 ? '<div class="empty-card">Zatím tu nikdo nemá volačku — objeví se, jakmile se přihlásí někdo s přezdívkou ve tvaru „[EMT] Jméno“, nebo ho ručně přidáš.</div>' : ''}`;

    $('#rosterTagFilter').onchange = (event) => { rosterFilterTag = event.target.value; renderRosterGroups(); };
    $('#rosterDeptFilter').onchange = (event) => { rosterFilterDept = event.target.value; renderRosterGroups(); };
    $('#rosterSearchInput').oninput = renderRosterGroups;
    if (rosterPendingQuery) { $('#rosterSearchInput').value = rosterPendingQuery; rosterPendingQuery = ''; }
    if (state.isAdmin) $('#rosterAbsentFilter').onchange = (event) => { rosterFilterAbsent = event.target.checked; renderRosterGroups(); };
    if (state.isAdmin) $('#rosterAddManualBtn').onclick = () => toggleRosterAddPanel();
    if (state.isSuperAdmin) $('#rosterManagePositionsBtn').onclick = () => toggleRosterManagePanel();
    if (state.isSuperAdmin) $('#rosterManageDepartmentsBtn').onclick = () => toggleRosterDepartmentsPanel();
    if (state.isSuperAdmin) $('#rosterResyncBtn').onclick = () => triggerRosterResync();
    renderRosterGroups();
  }

  async function triggerRosterResync() {
    const button = $('#rosterResyncBtn');
    const original = button.textContent;
    button.disabled = true;
    button.textContent = 'Natahuju z Discordu…';
    try {
      const response = await fetch('/api/admin/roster/resync', { method: 'POST', credentials: 'same-origin' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se to natáhnout.');
      alert(`Hotovo. Z ${result.totalMembers} členů serveru aktualizováno ${result.updated}, uvolněno ${result.freed}.`);
      await loadStaffRoster();
    } catch (error) {
      alert(error.message || 'Nepodařilo se to natáhnout.');
      button.disabled = false;
      button.textContent = original;
    }
  }

  function rosterCallsignOptionsHtml(selectedTag) {
    const seen = new Set();
    return rosterCache.allPositions
      .filter((position) => (seen.has(position.tag) ? false : (seen.add(position.tag), true)))
      .map((position) => `<option value="${escapeHtml(position.tag)}"${position.tag === selectedTag ? ' selected' : ''}>${escapeHtml(position.tag)} — ${escapeHtml(position.name)}</option>`)
      .join('');
  }

  function rosterTagLabel(tag) {
    const names = rosterCache.allPositions
      .filter((position) => position.tag === tag)
      .sort((a, b) => a.order - b.order)
      .map((position) => position.name);
    return names.length ? names.join(' / ') : tag;
  }

  function renderRosterGroups() {
    const groupsEl = $('#rosterGroups');
    if (!groupsEl || !rosterCache) return;
    const query = ($('#rosterSearchInput')?.value || '').trim().toLocaleLowerCase('cs');
    const { tags, members } = rosterCache;
    const matchesTag = (member) => !rosterFilterTag || member.tag === rosterFilterTag;
    const matchesDept = (member) => {
      if (!rosterFilterDept) return true;
      if (rosterFilterDept === '__none__') return member.departments.length === 0;
      return member.departments.some((department) => department.id === rosterFilterDept);
    };
    const matchesText = (member) => !query || `${member.callsign} ${member.fullName}`.toLocaleLowerCase('cs').includes(query);
    const matchesQuery = (member) => matchesText(member) && (!rosterFilterAbsent || Boolean(member.absentUntil));
    const isSpecificDept = Boolean(rosterFilterDept) && rosterFilterDept !== '__none__';

    if (isSpecificDept) {
      const department = rosterCache.allDepartments.find((item) => item.id === rosterFilterDept);
      const rows = members.filter((member) => matchesTag(member) && matchesDept(member) && matchesQuery(member))
        .slice()
        .sort((a, b) => {
          const chiefA = a.departments.find((item) => item.id === rosterFilterDept)?.isChief ? 1 : 0;
          const chiefB = b.departments.find((item) => item.id === rosterFilterDept)?.isChief ? 1 : 0;
          return (chiefB - chiefA) || a.fullName.localeCompare(b.fullName, 'cs');
        });
      groupsEl.innerHTML = rows.length
        ? `<div class="callsign-section">
            <div class="section-head"><b>${escapeHtml(department ? department.name : 'Oddělení')}</b><span>${rows.length} ${rows.length === 1 ? 'člověk' : rows.length < 5 ? 'lidé' : 'lidí'}</span></div>
            <div class="roster-list">${rows.map((member) => rosterRowHtml(member)).join('')}</div>
          </div>`
        : '<div class="empty-card">Nic tomu neodpovídá.</div>';
    } else {
      const visibleTags = rosterFilterTag ? tags.filter((tag) => tag === rosterFilterTag) : tags;
      groupsEl.innerHTML = visibleTags.map((tag) => {
        const rows = members.filter((member) => member.tag === tag && matchesDept(member) && matchesQuery(member));
        if (!rows.length) return '';
        return `<div class="callsign-section">
          <div class="section-head"><b>${escapeHtml(rosterTagLabel(tag))}</b><span>${rows.length} ${rows.length === 1 ? 'volačka' : rows.length < 5 ? 'volačky' : 'volaček'}</span></div>
          <div class="roster-list">${rows.map((member) => rosterRowHtml(member)).join('')}</div>
        </div>`;
      }).join('') || '<div class="empty-card">Nic tomu neodpovídá.</div>';
    }

    $$('[data-roster-edit-self]', groupsEl).forEach((button) => button.onclick = () => {
      const row = button.closest('.roster-row');
      row.classList.toggle('editing');
    });
    $$('[data-roster-save-self]', groupsEl).forEach((button) => button.onclick = () => saveRosterSelf(button));
    $$('[data-roster-cancel-self]', groupsEl).forEach((button) => button.onclick = () => button.closest('.roster-row').classList.remove('editing'));
    $$('[data-spoiler]', groupsEl).forEach((el) => el.onclick = () => el.classList.toggle('revealed'));
    $$('[data-roster-fix]', groupsEl).forEach((button) => button.onclick = () => {
      const row = button.closest('.roster-row');
      row.classList.toggle('fixing');
    });
    $$('[data-roster-fix-save]', groupsEl).forEach((button) => button.onclick = () => saveRosterOverride(button));
    $$('[data-roster-fix-cancel]', groupsEl).forEach((button) => button.onclick = () => button.closest('.roster-row').classList.remove('fixing'));
    $$('[data-roster-dept]', groupsEl).forEach((button) => button.onclick = () => {
      const row = button.closest('.roster-row');
      row.classList.toggle('assigning-dept');
    });
    $$('[data-roster-dept-cancel]', groupsEl).forEach((button) => button.onclick = () => button.closest('.roster-row').classList.remove('assigning-dept'));
    $$('[data-dept-remove]', groupsEl).forEach((button) => button.onclick = () => removeRosterDepartmentAssignment(button));
    $$('[data-dept-chief]', groupsEl).forEach((checkbox) => checkbox.onchange = () => toggleRosterDepartmentChief(checkbox));
    $$('[data-dept-add]', groupsEl).forEach((button) => button.onclick = () => addRosterDepartmentAssignment(button));
    $$('[data-roster-offboard]', groupsEl).forEach((button) => button.onclick = () => button.closest('.roster-row').classList.toggle('offboarding'));
    $$('[data-offboard-cancel]', groupsEl).forEach((button) => button.onclick = () => button.closest('.roster-row').classList.remove('offboarding'));
    $$('[data-offboard-confirm]', groupsEl).forEach((button) => button.onclick = () => offboardRosterMember(button));
    $$('[data-roster-discipline]', groupsEl).forEach((button) => button.onclick = () => {
      const row = button.closest('.roster-row');
      const open = !row.classList.contains('discipline-open');
      row.classList.toggle('discipline-open', open);
      if (open) loadDisciplinePanel(row);
    });
  }

  async function offboardRosterMember(button) {
    const row = button.closest('.roster-row');
    const name = $('.roster-name b', row)?.textContent || '';
    if (!confirm(`Opravdu ukončit ${name} u EMS? Přijde o přístup na web i o role na Discordu.`)) return;
    button.disabled = true;
    try {
      const result = await postJson('/api/admin/roster/offboard', { discordId: row.dataset.discordId, reason: $('[data-offboard-reason]', row).value.trim() });
      // The web part always goes through; say plainly which Discord step needs doing by hand.
      const problems = [
        result.discord.access && !result.discord.access.ok ? `Roli pro přístup na tvém Discordu se nepodařilo odebrat: ${result.discord.access.error} Odeber ji ručně.` : '',
        result.discord.notify && !result.discord.notify.ok ? `Na EMS Discordu se nepodařilo dokončit úklid: ${result.discord.notify.error}` : '',
      ].filter(Boolean);
      if (problems.length) alert(`${result.name} je ukončen/a na webu, ale:\n\n${problems.join('\n\n')}`);
      else showToast(`${result.name}: ukončeno — přístup i role odebrány.`);
      await loadStaffRoster();
    } catch (error) {
      alert(error.message);
      button.disabled = false;
    }
  }

  function rosterAvailableDepartmentOptionsHtml(member, restrictToIds) {
    const assignedIds = new Set(member.departments.map((department) => department.id));
    let available = rosterCache.allDepartments.filter((department) => !assignedIds.has(department.id));
    if (restrictToIds) available = available.filter((department) => restrictToIds.has(department.id));
    if (!available.length) return '<option value="">— žádná další —</option>';
    return available.map((department) => `<option value="${escapeHtml(department.id)}">${escapeHtml(department.name)}</option>`).join('');
  }

  function rosterMyChiefDepartmentIds() {
    return new Set(state.myDepartments.filter((department) => department.isChief).map((department) => department.id));
  }

  function rosterRowHtml(member) {
    const empty = (value) => (value ? escapeHtml(value) : '<span class="v empty">nevyplněno</span>');
    const myChiefDeptIds = rosterMyChiefDepartmentIds();
    const canManageDepts = state.isAdmin || myChiefDeptIds.size > 0;
    return `<div class="roster-row${member.isYou ? ' is-you' : ''}" data-discord-id="${escapeHtml(member.discordId)}">
      <div class="roster-row-main">
        <span class="callsign">${escapeHtml(member.callsign)}</span>
        <div class="roster-name">
          <div class="roster-name-row">
            <b>${escapeHtml(member.fullName)}</b>
            ${member.isYou ? '<span class="you-pill">Ty</span>' : ''}
            ${member.absentUntil ? `<span class="absent-pill">Nepřítomen/á do ${escapeHtml(czDay(member.absentUntil))}</span>` : ''}
            ${member.suspendedUntil ? `<span class="suspended-pill" title="Suspendován/a ${escapeHtml(suspensionUntilText(member.suspendedUntil))}">Suspendace ${escapeHtml(suspensionUntilText(member.suspendedUntil, true))}</span>` : ''}
          </div>
          ${member.departments.length || member.msu || member.permissions?.length ? `<div class="dept-tags">${member.msu ? '<span class="dept-tag msu-tag" title="Certifikace MSU — smí řídit QRV">🚙 MSU</span>' : ''}${member.departments.map((department) => `<span class="dept-tag${department.isChief ? ' is-chief' : ''}">${department.isChief ? `👑 Chief of ${escapeHtml(department.name)}` : escapeHtml(department.name)}</span>`).join('')}${(member.permissions || []).map((permission) => `<span class="dept-tag perm-tag" title="Oprávnění oddělení ${escapeHtml(permission.department)}${permission.expiresAt ? ` · platí do ${escapeHtml(formatEditDate(permission.expiresAt))}` : ''}">🎖 ${escapeHtml(permission.name)}</span>`).join('')}</div>` : ''}
        </div>
        <div class="roster-meta">
          <div class="meta-field"><span class="k">Telefon</span><span class="v">${empty(member.phone)}</span></div>
          <div class="meta-field"><span class="k">E-mail</span>${member.discordUsername
            ? `<button type="button" class="v dc-spoiler" data-spoiler>${escapeHtml(member.discordUsername)}</button>`
            : '<span class="v empty">nevyplněno</span>'}</div>
        </div>
        <div class="roster-row-actions">
          ${member.isYou ? `<button type="button" class="edit-btn" data-roster-edit-self>${icon('note')}Upravit své údaje</button>` : ''}
          ${state.isAdmin ? `<button type="button" class="edit-btn" data-roster-fix title="Ručně opravit volačku">${icon('sliders')}Volačka</button>` : ''}
          ${canManageDepts ? `<button type="button" class="edit-btn" data-roster-dept title="Přiřadit oddělení">${icon('book')}Oddělení</button>` : ''}
          ${state.isAdmin && !member.isYou ? (() => { const total = member.discipline ? member.discipline.note + member.discipline.reprimand + member.discipline.warning + (member.discipline.suspension || 0) : 0; return `<button type="button" class="edit-btn${member.discipline?.warning ? ' has-warning' : ''}" data-roster-discipline title="${escapeHtml([commendationSummary(member.discipline), disciplineSummary(member.discipline)].filter(Boolean).join(' · ') || 'Záznamy a pochvaly')}">${icon('shield')}Záznamy${member.discipline?.commendation ? `<span class="count-badge good">+${member.discipline.commendation}</span>` : ''}${total ? `<span class="count-badge">${total}</span>` : ''}</button>`; })() : ''}
          ${state.isAdmin && !member.isYou ? `<button type="button" class="edit-btn danger" data-roster-offboard title="Odchod z EMS: odebrat přístup a role">${icon('logout')}Ukončit</button>` : ''}
        </div>
      </div>
      ${state.isAdmin && !member.isYou ? '<div class="roster-edit roster-discipline-edit"></div>' : ''}
      ${state.isAdmin && !member.isYou ? `
      <div class="roster-edit roster-offboard-edit">
        <p class="offboard-title">Ukončit ${escapeHtml(member.callsign)} ${escapeHtml(member.fullName)} u EMS</p>
        <ul class="offboard-list">
          <li>na tvém Discordu mu bot sebere roli pro přístup na web — do webu se už nedostane,</li>
          <li>na EMS Discordu mu sebere role, které spravuje web (hodnost, oddělení, Chief, linky, obecná EMS), a přezdívku s volačkou,</li>
          <li>na webu ho odebere z oddělení, vozidel a nadcházejících akcí, zruší rozpracované žádosti a uvolní volačku.</li>
        </ul>
        <p class="edit-note">Záznamy, omluvenky a výsledky testů zůstanou. Kdyby se vrátil, stačí mu znovu ručně dát roli pro přístup.</p>
        <div class="edit-fields"><div class="edit-field"><label>Důvod (jen do záznamu změn)</label><input type="text" data-offboard-reason maxlength="500" placeholder="např. odchod ze serveru"></div></div>
        <div class="edit-actions">
          <button type="button" class="btn-save danger" data-offboard-confirm>Ukončit u EMS</button>
          <button type="button" class="btn-cancel" data-offboard-cancel>Zrušit</button>
        </div>
      </div>` : ''}
      ${member.isYou ? `
      <div class="roster-edit roster-self-edit">
        <div class="edit-fields">
          <div class="edit-field"><label>Telefon</label><input type="text" data-f="phone" value="${escapeHtml(member.phone)}" maxlength="40"></div>
        </div>
        <p class="edit-note">Telefon vidí každý, kdo má přístup do administrace. Volačku, jméno a e-mail (Discord) spravuje automatická synchronizace s Discordem.</p>
        <div class="edit-actions">
          <button type="button" class="btn-save" data-roster-save-self>Uložit</button>
          <button type="button" class="btn-cancel" data-roster-cancel-self>Zrušit</button>
        </div>
      </div>` : ''}
      ${state.isAdmin ? `
      <div class="roster-edit roster-fix-edit">
        <div class="edit-fields">
          <div class="edit-field"><label>Hodnost</label><select data-f="tag">${rosterCallsignOptionsHtml(member.tag)}</select></div>
          <div class="edit-field"><label>Číslo</label><input type="number" min="1" data-f="number" value="${member.number}"></div>
        </div>
        <p class="edit-note">Použij, když se přezdívka na Discordu nesynchronizovala správně. Příští přihlášení dotyčného (nebo noční pull) tuhle opravu zase přepíše podle jeho skutečné přezdívky.</p>
        <div class="edit-actions">
          <button type="button" class="btn-save" data-roster-fix-save>Uložit</button>
          <button type="button" class="btn-cancel" data-roster-fix-cancel>Zrušit</button>
        </div>
      </div>` : ''}
      ${canManageDepts ? `
      <div class="roster-edit roster-dept-edit">
        <div class="dept-assign-list">
          ${member.departments.length ? member.departments.map((department) => {
            const canManageThis = state.isAdmin || myChiefDeptIds.has(department.id);
            return `
            <div class="dept-assign-row" data-department-id="${escapeHtml(department.id)}">
              <span class="dept-assign-name">${escapeHtml(department.name)}</span>
              ${state.isAdmin
                ? `<label class="dept-assign-chief"><input type="checkbox" data-dept-chief${department.isChief ? ' checked' : ''}> Chief</label>`
                : (department.isChief ? '<span class="dept-assign-chief-label">👑 Chief</span>' : '')}
              ${canManageThis ? '<button type="button" class="btn ghost small danger" data-dept-remove>Odebrat</button>' : ''}
            </div>`;
          }).join('') : '<p class="edit-note">Zatím žádné oddělení.</p>'}
        </div>
        <div class="dept-assign-add">
          <select data-dept-new>${rosterAvailableDepartmentOptionsHtml(member, state.isAdmin ? null : myChiefDeptIds)}</select>
          ${state.isAdmin ? `<label class="dept-assign-chief"><input type="checkbox" data-dept-new-chief> Chief</label>` : ''}
          <button type="button" class="btn primary small" data-dept-add>+ Přidat</button>
        </div>
        <p class="edit-note">${state.isAdmin
          ? 'Jeden člověk může mít víc oddělení najednou. Chief může být na oddělení jen jeden — zaškrtnutím se odebere předchozímu.'
          : 'Můžeš přiřazovat a odebírat jen oddělení, kde jsi Chief. Nastavit nového Chiefa může jen správce.'}</p>
      </div>` : ''}
    </div>`;
  }

  async function toggleRosterDepartmentChief(checkbox) {
    const departmentRow = checkbox.closest('.dept-assign-row');
    const memberRow = checkbox.closest('.roster-row');
    const discordId = memberRow.dataset.discordId;
    const departmentId = departmentRow.dataset.departmentId;
    checkbox.disabled = true;
    try {
      const response = await fetch('/api/admin/roster/department', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ discordId, departmentId, isChief: checkbox.checked }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se to uložit.');
      await loadStaffRoster();
    } catch (error) {
      alert(error.message || 'Nepodařilo se to uložit.');
      checkbox.checked = !checkbox.checked;
      checkbox.disabled = false;
    }
  }

  async function removeRosterDepartmentAssignment(button) {
    const departmentRow = button.closest('.dept-assign-row');
    const memberRow = button.closest('.roster-row');
    const discordId = memberRow.dataset.discordId;
    const departmentId = departmentRow.dataset.departmentId;
    button.disabled = true;
    try {
      const response = await fetch('/api/admin/roster/department', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ discordId, departmentId }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se to odebrat.');
      await loadStaffRoster();
    } catch (error) {
      alert(error.message || 'Nepodařilo se to odebrat.');
      button.disabled = false;
    }
  }

  async function addRosterDepartmentAssignment(button) {
    const panel = button.closest('.roster-dept-edit');
    const memberRow = button.closest('.roster-row');
    const discordId = memberRow.dataset.discordId;
    const departmentId = $('[data-dept-new]', panel).value;
    const chiefCheckbox = $('[data-dept-new-chief]', panel);
    const isChief = chiefCheckbox ? chiefCheckbox.checked : false;
    if (!departmentId) { alert('Vyber oddělení.'); return; }
    button.disabled = true;
    try {
      const response = await fetch('/api/admin/roster/department', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ discordId, departmentId, isChief }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se přidat.');
      await loadStaffRoster();
    } catch (error) {
      alert(error.message || 'Nepodařilo se přidat.');
      button.disabled = false;
    }
  }

  async function saveRosterSelf(button) {
    const row = button.closest('.roster-row');
    const phone = $('[data-f="phone"]', row).value;
    button.disabled = true;
    try {
      const response = await fetch('/api/roster/me', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Uložení se nepovedlo.');
      const member = rosterCache.members.find((item) => item.discordId === row.dataset.discordId);
      if (member) { member.phone = phone.trim(); }
      renderRosterGroups();
    } catch (error) {
      alert(error.message || 'Uložení se nepovedlo.');
      button.disabled = false;
    }
  }

  // Manual callsign fix: the server renames the member on Discord first. If
  // Discord refuses, offer to save the roster only (and rename by hand).
  async function postRosterOverride(payload) {
    const send = async (skipDiscord) => {
      const response = await fetch('/api/admin/roster/override', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, skipDiscord }),
      });
      return { response, result: await response.json() };
    };
    let { response, result } = await send(false);
    if (!response.ok && result.discordFailed) {
      const proceed = confirm(`Přezdívku na Discordu se nepodařilo změnit:\n${result.error}\n\nUložit změnu jen do tabulky? Přezdívku pak musíš přepsat ručně, jinak ji noční synchronizace vrátí.`);
      if (!proceed) return null;
      ({ response, result } = await send(true));
      if (response.ok && result.ok) alert(`Uloženo jako ${result.callsign}. Nezapomeň přepsat přezdívku na Discordu na „[${result.callsign.split('-')[0]}] ${payload.fullName}“.`);
    }
    if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se to uložit.');
    return result;
  }

  async function saveRosterOverride(button) {
    const row = button.closest('.roster-row');
    const tag = $('[data-f="tag"]', row).value;
    const number = Number($('[data-f="number"]', row).value) || undefined;
    const discordId = row.dataset.discordId;
    const member = rosterCache.members.find((item) => item.discordId === discordId);
    button.disabled = true;
    try {
      const result = await postRosterOverride({ discordId, fullName: member.fullName, tag, number });
      if (!result) { button.disabled = false; return; }
      await loadStaffRoster();
    } catch (error) {
      alert(error.message || 'Nepodařilo se to opravit.');
      button.disabled = false;
    }
  }

  function toggleRosterDepartmentsPanel() {
    const panel = $('#rosterDepartmentsPanel');
    if (panel.innerHTML) { panel.innerHTML = ''; return; }
    renderRosterDepartmentsPanel();
  }

  function renderRosterDepartmentsPanel() {
    const panel = $('#rosterDepartmentsPanel');
    const departments = [...rosterCache.allDepartments].sort((a, b) => a.order - b.order);
    panel.innerHTML = `
      <div class="roster-manage-card">
        <b>Oddělení</b>
        <p class="edit-note">Nové oddělení se hned objeví v nabídce u přiřazování. Kdo je jeho Chief, se nastavuje u konkrétního člověka tlačítkem „Oddělení“.</p>
        <div class="roster-position-list">
          ${departments.map((department) => `
            <div class="roster-position-row roster-department-row" data-department-id="${escapeHtml(department.id)}">
              <input type="text" data-df="name" value="${escapeHtml(department.name)}" placeholder="Název">
              <input type="number" data-df="order" value="${department.order}" title="Pořadí">
              <button type="button" class="btn ghost small" data-department-save>Uložit</button>
              <button type="button" class="btn ghost small danger" data-department-delete>Smazat</button>
            </div>`).join('')}
        </div>
        <div class="roster-position-row roster-position-new roster-department-row">
          <input type="text" id="rosterDeptNewName" placeholder="Název (např. Toxicology)">
          <input type="number" id="rosterDeptNewOrder" placeholder="Pořadí">
          <button type="button" class="btn primary small" id="rosterDeptAddBtn">+ Přidat oddělení</button>
          <span></span>
        </div>
      </div>`;

    $$('[data-department-save]', panel).forEach((button) => button.onclick = async () => {
      const row = button.closest('.roster-department-row');
      const id = row.dataset.departmentId;
      const name = $('[data-df="name"]', row).value.trim();
      const order = Number($('[data-df="order"]', row).value) || 0;
      if (!name) { alert('Vyplň název oddělení.'); return; }
      button.disabled = true;
      try {
        const response = await fetch('/api/admin/roster/departments', {
          method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, name, order }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Uložení se nepovedlo.');
        await loadStaffRoster();
        toggleRosterDepartmentsPanel();
      } catch (error) {
        alert(error.message || 'Uložení se nepovedlo.');
        button.disabled = false;
      }
    });
    $$('[data-department-delete]', panel).forEach((button) => button.onclick = async () => {
      const row = button.closest('.roster-department-row');
      const id = row.dataset.departmentId;
      if (!confirm('Smazat tohle oddělení? Všem, kdo ho mají přiřazené (včetně případného Chiefa), se přiřazení zruší.')) return;
      button.disabled = true;
      try {
        const response = await fetch('/api/admin/roster/departments', {
          method: 'DELETE', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Smazání se nepovedlo.');
        await loadStaffRoster();
        toggleRosterDepartmentsPanel();
      } catch (error) {
        alert(error.message || 'Smazání se nepovedlo.');
        button.disabled = false;
      }
    });
    $('#rosterDeptAddBtn').onclick = async (event) => {
      const btn = event.currentTarget;
      const name = $('#rosterDeptNewName').value.trim();
      const order = Number($('#rosterDeptNewOrder').value) || undefined;
      if (!name) { alert('Vyplň název oddělení.'); return; }
      btn.disabled = true;
      try {
        const response = await fetch('/api/admin/roster/departments', {
          method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, order }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Přidání se nepovedlo.');
        await loadStaffRoster();
        toggleRosterDepartmentsPanel();
      } catch (error) {
        alert(error.message || 'Přidání se nepovedlo.');
        btn.disabled = false;
      }
    };
  }

  // ---------- department pages ----------
  // A two-level tree: sections (parentId null) shown as tiles on the department
  // home, each holding pages. The home also shows the widgets the Chief picked.
  let departmentPageCache = null;

  const DEPARTMENT_WIDGETS = [
    { key: 'announcement', label: 'Oznámení oddělení', icon: 'megaphone' },
    { key: 'members', label: 'Členové', icon: 'users' },
    { key: 'recent', label: 'Naposledy upraveno', icon: 'clock' },
    { key: 'recruitment', label: 'Nábor', icon: 'plus' },
    { key: 'chief', label: 'Kontakt na chiefa', icon: 'user' },
    { key: 'links', label: 'Rychlé odkazy', icon: 'star' },
    { key: 'files', label: 'Nové soubory', icon: 'folder' },
  ];

  function czechCount(count, one, few, many) {
    if (count === 1) return `${count} ${one}`;
    if (count >= 2 && count <= 4) return `${count} ${few}`;
    return `${count} ${many}`;
  }

  // Chief/admin may do everything; a deputy only what the Chief picked.
  function deptCan(right) {
    return Boolean(departmentPageCache && (departmentPageCache.canEdit || (departmentPageCache.myRights || []).includes(right)));
  }

  // ----- department ranks: labels only; leaders always see everything -----
  function deptRanksOn() {
    return Boolean(departmentPageCache?.department?.ranksEnabled);
  }

  function deptRankName(rankId) {
    return (departmentPageCache?.ranks || []).find((rank) => rank.id === rankId)?.name || '';
  }

  function deptRankChip(rankId) {
    const name = deptRanksOn() ? deptRankName(rankId) : '';
    return name ? `<span class="dept-chip rank">${escapeHtml(name)}</span>` : '';
  }

  // "jen Učeň, Junior" on things limited to some ranks
  function deptLimitedChip(list) {
    if (!deptRanksOn() || !Array.isArray(list)) return '';
    const names = list.map(deptRankName).filter(Boolean);
    return `<span class="dept-chip limited" title="Vidí jen členové s touto hodností (a vedení oddělení)">🔒 ${names.length ? `jen ${escapeHtml(names.join(', '))}` : 'jen vedení'}</span>`;
  }

  // "Kdo to uvidí": everyone, or only the ticked ranks
  let deptVisibilityCounter = 0;
  function deptVisibilityHtml(list) {
    if (!deptRanksOn() || !(departmentPageCache.ranks || []).length) return '';
    deptVisibilityCounter += 1;
    const name = `deptVis${deptVisibilityCounter}`;
    const limited = Array.isArray(list);
    const picked = new Set(list || []);
    return `<fieldset class="dept-visibility" data-dept-visibility>
      <legend>Kdo to uvidí</legend>
      <label class="dt-check"><input type="radio" name="${name}" value="all"${limited ? '' : ' checked'}> Všichni v oddělení</label>
      <label class="dt-check"><input type="radio" name="${name}" value="ranks"${limited ? ' checked' : ''}> Jen vybrané hodnosti</label>
      <div class="dept-visibility-ranks"${limited ? '' : ' hidden'}>${departmentPageCache.ranks.map((rank) => `<label class="dt-check"><input type="checkbox" value="${escapeHtml(rank.id)}"${picked.has(rank.id) ? ' checked' : ''}> ${escapeHtml(rank.name)}</label>`).join('')}</div>
      <small>Chief a zástupci vidí vždycky všechno. Kdo hodnost nemá, uvidí jen věci pro všechny.</small>
    </fieldset>`;
  }

  function bindDeptVisibility(host) {
    const box = $('[data-dept-visibility]', host);
    if (!box) return;
    box.addEventListener('change', () => { $('.dept-visibility-ranks', box).hidden = $('input[type="radio"]:checked', box)?.value !== 'ranks'; });
  }

  // null = everyone; throws when "only ranks" has nothing ticked
  function readDeptVisibility(host) {
    const box = $('[data-dept-visibility]', host);
    if (!box || $('input[type="radio"]:checked', box)?.value !== 'ranks') return null;
    const ids = $$('.dept-visibility-ranks input:checked', box).map((input) => input.value);
    if (!ids.length) throw new Error('Zaškrtni aspoň jednu hodnost, nebo nech „Všichni v oddělení“.');
    return ids;
  }

  function departmentHref(nodeId) {
    const base = `#department/${encodeURIComponent(departmentPageCache.id)}`;
    return nodeId ? `${base}/${encodeURIComponent(nodeId)}` : base;
  }

  function departmentTree() {
    const all = departmentPageCache.sections;
    return all.filter((node) => !node.parentId).map((section) => ({ ...section, pages: all.filter((node) => node.parentId === section.id) }));
  }

  function departmentPages() {
    return departmentPageCache.sections.filter((node) => node.parentId);
  }

  function departmentSectionTitle(sectionId) {
    return departmentPageCache.sections.find((node) => node.id === sectionId)?.title || '';
  }

  async function renderDepartmentPage(departmentId, nodeId = null, subId = null) {
    setView('special');
    const crumb = $('#specialCrumb');
    if (crumb) crumb.hidden = true; // "← Moje" belongs to the Moje sub-pages only
    setActiveNav('department', departmentId);
    closeSidebar();
    const sameDepartment = departmentPageCache && departmentPageCache.id === departmentId;
    if (!sameDepartment) {
      document.title = 'Oddělení · EMS Internal System';
      $('#specialView').innerHTML = `
        <header class="special-head"><div class="eyebrow"><span></span>ODDĚLENÍ</div><h1>Oddělení</h1></header>
        <div class="empty-card">${skeletonHtml()}</div>`;
    }
    if (!sameDepartment || departmentPageCache.nodeId !== nodeId || departmentPageCache.subId !== subId) scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const response = await fetch(`/api/department?id=${encodeURIComponent(departmentId)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst stránku oddělení.');
      departmentPageCache = { id: departmentId, nodeId, subId, ...result };
      renderDepartmentView();
    } catch (error) {
      departmentPageCache = null;
      $('#specialView').innerHTML = `<header class="special-head"><div class="eyebrow"><span></span>ODDĚLENÍ</div><h1>Oddělení</h1></header>
        <div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst stránku oddělení.')}</div>`;
    }
  }

  function rerenderDepartment() {
    return renderDepartmentPage(departmentPageCache.id, departmentPageCache.nodeId);
  }

  function renderDepartmentView() {
    const { nodeId, sections, department } = departmentPageCache;
    renderDepartmentSidebar();
    if (deptPendingCache.departmentId !== department.id || !nodeId) loadDepartmentPending(department.id);
    if (!nodeId) return renderDepartmentHome();
    if (nodeId === 'uniforms' && department.uniformsEnabled) return renderDepartmentUniforms();
    if (nodeId === 'deaths' && department.coronerEnabled) return renderDepartmentDeaths(departmentPageCache.subId);
    if (nodeId === 'progress') return renderDepartmentProgress(departmentPageCache.subId);
    if (nodeId === 'news') return renderDepartmentNews();
    if (nodeId === 'people') return renderDepartmentPeople(departmentPageCache.subId);
    if (nodeId === 'messages') return renderDepartmentMessages(departmentPageCache.subId);
    if (nodeId === 'forms') return renderDepartmentForms(departmentPageCache.subId);
    if (nodeId === 'permissions') return renderDepartmentPermissions();
    if (nodeId === 'activity' && deptCan('activity')) return renderDepartmentActivity();
    if (nodeId === 'deputies' && departmentPageCache.canEdit) return renderDepartmentDeputies();
    if (nodeId === 'ranks' && department.ranksEnabled && deptCan('ranks')) return renderDepartmentRanks();
    if (nodeId === 'rules') return renderDepartmentRules();
    if (nodeId === 'tests' && deptCan('tests')) return renderDepartmentTests(departmentPageCache.subId);
    const node = sections.find((item) => item.id === nodeId);
    if (!node) {
      document.title = `${department.name} · EMS Internal System`;
      $('#specialView').innerHTML = `<header class="special-head"><div class="eyebrow"><span></span>ODDĚLENÍ</div><h1>${escapeHtml(department.name)}</h1></header>
        <div class="empty-card">Tahle sekce nebo stránka už neexistuje. <a href="${departmentHref(null)}">Zpět na oddělení</a></div>`;
      return;
    }
    renderDepartmentNode(node);
  }

  // ----- department home: widgets + section tiles -----
  function departmentWidgetBody(key) {
    const { department, members, recruitment, canEdit } = departmentPageCache;
    if (key === 'announcement') {
      if (department.announcement) return `<div class="dept-widget-text">${markdownToHtml(department.announcement, 'dept-announcement')}</div>`;
      return canEdit ? '<p class="dept-widget-empty">Zatím bez oznámení — napíšeš ho v „Upravit hlavní stranu“.</p>' : null;
    }
    if (key === 'members') {
      if (!members.length) return '<p class="dept-widget-empty">Zatím tu nikdo není.</p>';
      const shown = members.slice(0, 8);
      return `<ul class="dept-widget-list">${shown.map((member) => `<li><span>${escapeHtml(member.fullName)}</span>${member.isChief ? '<span class="dept-chip">Chief</span>' : member.isDeputy ? '<span class="dept-chip deputy">Zástupce</span>' : deptRankChip(member.rankId) || `<small>${escapeHtml(member.callsign)}</small>`}</li>`).join('')}</ul>
        ${members.length > shown.length ? `<p class="dept-widget-more">a dalších ${members.length - shown.length}</p>` : ''}`;
    }
    if (key === 'recent') {
      const pages = [...departmentPages()].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 5);
      if (!pages.length) return '<p class="dept-widget-empty">Zatím žádné stránky.</p>';
      return `<ul class="dept-widget-list">${pages.map((page) => `<li><a href="${departmentHref(page.id)}">${escapeHtml(page.title)}</a><small>${escapeHtml(formatEditDate(page.updatedAt))}</small></li>`).join('')}</ul>`;
    }
    if (key === 'recruitment') {
      const postings = recruitment?.postings || [];
      const pending = recruitment?.pendingCount;
      return `${postings.length
        ? `<ul class="dept-widget-list">${postings.map((posting) => `<li><a href="#board">${escapeHtml(posting.title)}</a><small>Nábory</small></li>`).join('')}</ul>`
        : '<p class="dept-widget-empty">Oddělení teď nenabírá.</p>'}
        ${pending !== null && pending !== undefined ? `<a class="dept-widget-pending" href="#board">Čekající žádosti o akreditaci <span class="dept-chip">${pending}</span></a>` : ''}`;
    }
    if (key === 'chief') {
      const chief = members.find((member) => member.isChief);
      if (!chief) return '<p class="dept-widget-empty">Oddělení zatím nemá chiefa.</p>';
      return `<p class="dept-widget-contact"><b>${escapeHtml(chief.fullName)}</b><small>${escapeHtml(chief.callsign)}</small></p>
        <p class="dept-widget-contact-line">${icon('phone')}${chief.phone ? escapeHtml(chief.phone) : '<span class="dept-widget-empty">telefon nezadán</span>'}</p>`;
    }
    if (key === 'links') {
      const pages = department.pinned.map((id) => departmentPageCache.sections.find((node) => node.id === id)).filter(Boolean);
      if (!pages.length) return canEdit ? '<p class="dept-widget-empty">Žádné připnuté stránky — vybereš je v „Upravit hlavní stranu“.</p>' : null;
      return `<ul class="dept-widget-list">${pages.map((page) => `<li><a href="${departmentHref(page.id)}">${escapeHtml(page.title)}</a><small>${escapeHtml(departmentSectionTitle(page.parentId))}</small></li>`).join('')}</ul>`;
    }
    if (key === 'files') {
      const files = departmentPageCache.sections
        .flatMap((node) => (node.attachments || []).map((file) => ({ ...file, nodeTitle: node.title })))
        .sort((a, b) => String(b.uploadedAt).localeCompare(String(a.uploadedAt)))
        .slice(0, 5);
      if (!files.length) return '<p class="dept-widget-empty">Zatím žádné soubory.</p>';
      return `<ul class="dept-widget-list">${files.map((file) => `<li><a href="/api/department/sections/attachments?id=${encodeURIComponent(file.id)}" target="_blank" rel="noopener noreferrer">${escapeHtml(file.filename)}</a><small>${escapeHtml(file.nodeTitle)}</small></li>`).join('')}</ul>`;
    }
    return null;
  }

  function departmentWidgetsHtml() {
    return departmentPageCache.department.widgets.map((key) => {
      const meta = DEPARTMENT_WIDGETS.find((widget) => widget.key === key);
      const body = meta ? departmentWidgetBody(key) : null;
      if (body === null) return '';
      return `<section class="dept-widget dept-widget-${key}"><h3>${icon(meta.icon)}${meta.label}</h3>${body}</section>`;
    }).join('');
  }

  function renderDepartmentHome() {
    const { department } = departmentPageCache;
    document.title = `${department.name} · EMS Internal System`;
    const tree = departmentTree();
    // announcement text sits in the hero and the Chief has a card — the other widgets stay below
    const widgets = department.widgets.filter((key) => !['announcement', 'chief'].includes(key)).map((key) => {
      const meta = DEPARTMENT_WIDGETS.find((widget) => widget.key === key);
      const body = meta ? departmentWidgetBody(key) : null;
      return body === null ? '' : `<section class="dept-widget dept-widget-${key}"><h3>${icon(meta.icon)}${meta.label}</h3>${body}</section>`;
    }).join('');
    const extraTiles = [
      ...(department.coronerEnabled ? [`<a class="dept-section-tile dept-uniforms-tile tilt-card" data-tilt-strength="7" href="${departmentHref('deaths')}"><b>${icon('clipboard')}Záznamy o úmrtí</b><span>Soudnělékařské pitevní zprávy</span></a>`] : []),
      ...(department.uniformsEnabled ? [`<a class="dept-section-tile dept-uniforms-tile tilt-card" data-tilt-strength="7" href="${departmentHref('uniforms')}"><b>${icon('shirt')}Oblečení</b><span>Uniformy oddělení</span></a>`] : []),
    ];
    $('#specialView').innerHTML = `
      <header class="dh-hero">
        ${departmentMarkHtml(department, 'dh-mark')}
        <div class="dh-hero-text">
          <div class="eyebrow"><span></span>ODDĚLENÍ</div>
          <h1>${escapeHtml(department.name)}</h1>
          ${department.announcement ? `<div class="dh-pinned">${markdownToHtml(department.announcement, 'dept-announcement')}</div>` : ''}
        </div>
      </header>
      <div class="dept-page-logs-panel" id="departmentLogsPanel" hidden></div>
      <div id="deptEditorPanel"></div>
      <div class="dh-cards" id="deptHomeCards">${'<div class="dh-card dh-skeleton"></div>'.repeat(3)}</div>
      <section class="dh-block">
        <div class="dh-block-head"><h2>Oznámení</h2><a href="${departmentHref('news')}">Všechna oznámení ›</a></div>
        <div class="dh-news" id="deptHomeNews"><div class="empty-card">${skeletonHtml(2)}</div></div>
      </section>
      ${widgets ? `<div class="dept-widgets">${widgets}</div>` : ''}
      ${tree.length || extraTiles.length ? `<section class="dh-block">
        <div class="dh-block-head"><h2>Sekce oddělení</h2></div>
        <div class="dept-section-tiles">
          ${extraTiles.join('')}
          ${tree.map((section) => `<a class="dept-section-tile tilt-card" data-tilt-strength="7" href="${departmentHref(section.id)}"><b>${escapeHtml(section.title)}</b><span>${czechCount(section.pages.length, 'stránka', 'stránky', 'stránek')}</span></a>`).join('')}
        </div>
      </section>` : ''}`;
    fillDepartmentHomeCards(department.id);
  }

  // ----- the optional "Oblečení" section: the department's own uniforms -----
  function renderDepartmentUniforms() {
    const { department } = departmentPageCache;
    document.title = `Oblečení · ${department.name} · EMS Internal System`;
    $('#specialView').innerHTML = `
      <div class="dept-node-layout">
        ${departmentTreeNavHtml('uniforms')}
        <article class="dept-node dept-uniforms">
          <p class="dept-crumb"><a href="${departmentHref(null)}">${escapeHtml(department.name)}</a></p>
          <div class="dept-node-head"><h1>Oblečení</h1></div>
          <p class="dept-uniforms-intro">Uniformy oddělení — vidí je všichni jeho členové.</p>
          <div id="uniformsBody"><div class="empty-card">${skeletonHtml()}</div></div>
        </article>
      </div>`;
    uniformsDepartmentId = department.id;
    loadUniforms();
  }

  // ----- the optional "Záznamy o úmrtí" section: coroners' autopsy reports -----
  let coronerLoading = null;
  async function renderDepartmentDeaths(caseId) {
    const { department } = departmentPageCache;
    document.title = `Záznamy o úmrtí · ${department.name} · EMS Internal System`;
    const existing = $('#coronerHost');
    if (!existing || existing.dataset.department !== department.id) {
      $('#specialView').innerHTML = `
        <div class="dept-node-layout">
          ${departmentTreeNavHtml('deaths')}
          <article class="dept-node dept-deaths">
            <p class="dept-crumb"><a href="${departmentHref(null)}">${escapeHtml(department.name)}</a></p>
            <div class="dept-node-head"><h1>Záznamy o úmrtí</h1></div>
            <div id="coronerHost" data-department="${escapeHtml(department.id)}"><div class="empty-card">${skeletonHtml()}</div></div>
          </article>
        </div>`;
    }
    try {
      coronerLoading = coronerLoading || (window.CoronerReports ? Promise.resolve() : new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = '/coroner.js';
        script.onload = resolve;
        script.onerror = () => reject(new Error('Záznamy o úmrtí se nepodařilo načíst. Zkus stránku obnovit.'));
        document.head.appendChild(script);
      })).catch((error) => { coronerLoading = null; throw error; });
      await coronerLoading;
    } catch (error) {
      const host = $('#coronerHost');
      if (host) host.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const host = $('#coronerHost');
    if (!host) return;
    const list = departmentHref('deaths');
    window.CoronerReports.mount(host, {
      departmentId: department.id,
      caseId,
      href: (id) => (id ? `${list}/${encodeURIComponent(id)}` : list),
      toast: showToast,
    });
  }

  // ----- department mode: the department's own menu replaces the site sidebar -----
  // What still waits for me in this department (ack bar items), for the badges.
  let deptPendingCache = { departmentId: null, announcements: 0, rules: null };

  async function loadDepartmentPending(departmentId) {
    try {
      const response = await fetch('/api/pending', { credentials: 'same-origin', cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.ok) return;
      deptPendingCache = {
        departmentId,
        announcements: (data.announcements || []).filter((entry) => entry.departmentId === departmentId).length,
        rules: (data.departmentRules || []).find((entry) => entry.departmentId === departmentId) || null,
      };
      if (departmentPageCache?.id === departmentId) renderDepartmentSidebar();
    } catch { /* badges are a nicety */ }
  }

  function departmentInitials(name) {
    return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
  }

  // The Chief's logo, or the initials when there is none.
  function departmentMarkHtml(department, className) {
    return department.logoUrl
      ? `<span class="${className} has-logo" aria-hidden="true"><img src="${escapeHtml(department.logoUrl)}" alt=""></span>`
      : `<span class="${className}" aria-hidden="true">${escapeHtml(departmentInitials(department.name))}</span>`;
  }

  // Crop to the centre square and shrink to 256 px in the browser, so the
  // upload is a few KB whatever photo the Chief picks.
  // The page's CSP allows data: images but not blob:, so the file is decoded
  // with createImageBitmap (no URL at all) or, failing that, as a data: URL.
  async function decodeImageFile(file) {
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file);
        return { source: bitmap, width: bitmap.width, height: bitmap.height };
      } catch { /* fall back below */ }
    }
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Soubor se nepodařilo přečíst.'));
      reader.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Tenhle soubor se nedá otevřít jako obrázek. Použij PNG, JPEG, WEBP nebo GIF (fotky z iPhonu ve formátu HEIC nejdřív převeď).'));
      image.src = dataUrl;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight };
  }

  async function departmentLogoBlob(file) {
    const image = await decodeImageFile(file);
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    canvas.getContext('2d').drawImage(image.source, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 256, 256);
    image.source.close?.();
    const webp = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));
    return webp && webp.type === 'image/webp' ? webp : await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  }

  function renderDepartmentSidebar() {
    const host = $('#deptSide');
    if (!host || !departmentPageCache) return;
    const { department, canEdit, members, nodeId } = departmentPageCache;
    const mine = state.myDepartments.find((item) => item.id === department.id);
    const role = canEdit && mine?.isChief ? 'Chief' : canEdit ? 'Správce' : departmentPageCache.isDeputy ? 'Zástupce chiefa' : 'Člen';
    const pending = deptPendingCache.departmentId === department.id ? deptPendingCache : { announcements: 0, rules: null };
    const link = (key, iconName, label, badge = '') => `<a class="nav-link${(nodeId || null) === key ? ' active' : ''}" href="${departmentHref(key)}"><span>${icon(iconName)}</span>${label}${badge}</a>`;
    const badge = (count, title) => (count ? `<em class="nav-badge" title="${escapeHtml(title)}">${count}</em>` : '');
    const others = state.myDepartments.filter((item) => item.id !== department.id);
    const myRank = deptRanksOn() ? deptRankName(members.find((member) => member.discordId === state.userId)?.rankId) : '';
    host.innerHTML = `
      <a class="dept-side-back" href="#home"><span aria-hidden="true">←</span> Zpět na hlavní stranu</a>
      <div class="dept-side-head">
        ${departmentMarkHtml(department, 'dept-side-mark')}
        <span><b>${escapeHtml(department.name)}</b><small>${role}${myRank ? ` · ${escapeHtml(myRank)}` : ''} · ${czechCount(members.length, 'člen', 'členové', 'členů')}</small></span>
      </div>
      <nav class="main-nav dept-side-nav" aria-label="Menu oddělení">
        ${link(null, 'home', 'Přehled')}
        ${link('news', 'megaphone', 'Oznámení', badge(pending.announcements, 'Čeká na tvoje potvrzení'))}
        ${link('rules', 'scale', 'Předpisy', badge(pending.rules ? 1 : 0, 'Nová verze k potvrzení'))}
        ${link('messages', 'mail', deptCan('messages') ? 'Zprávy od členů' : 'Zpráva chiefovi')}
        ${link('forms', 'note', 'Formuláře')}
        ${link('progress', 'checklist', 'Postup')}
        ${link('permissions', 'award', 'Oprávnění')}
        ${deptCan('activity') ? link('activity', 'gauge', 'Kontrola aktivity') : ''}
        ${link('people', deptCan('people') ? 'users' : 'folder', deptCan('people') ? 'Zaměstnanci' : 'Moje složka')}
        ${deptCan('tests') ? link('tests', 'clipboard', 'Testy oddělení') : ''}
        ${department.ranksEnabled && deptCan('ranks') ? link('ranks', 'award', 'Hodnosti') : ''}
        ${department.coronerEnabled ? link('deaths', 'clipboard', 'Záznamy o úmrtí') : ''}
        ${department.uniformsEnabled ? link('uniforms', 'shirt', 'Oblečení') : ''}
        ${departmentTree().length ? '<div class="nav-heading">Sekce</div>' : ''}
        ${departmentTree().map((section) => `
          <a class="nav-link${section.id === nodeId ? ' active' : ''}" href="${departmentHref(section.id)}"><span>${icon('folder')}</span>${escapeHtml(section.title)}</a>
          ${section.pages.length && (section.id === nodeId || section.pages.some((page) => page.id === nodeId)) ? `<div class="nav-sub">${section.pages.map((page) => `<a class="nav-sublink${page.id === nodeId ? ' active' : ''}" href="${departmentHref(page.id)}">${escapeHtml(page.title)}</a>`).join('')}</div>` : ''}`).join('')}
      </nav>
      ${canEdit ? `<div class="dept-side-tools">
        <div class="nav-heading">Správa oddělení</div>
        <button type="button" class="nav-link" data-dept-tool="settings"><span>${icon('sliders')}</span>Upravit přehled</button>
        <button type="button" class="nav-link" data-dept-tool="section"><span>${icon('plus')}</span>Nová sekce</button>
        <button type="button" class="nav-link" data-dept-tool="logs"><span>${icon('clock')}</span>Logy</button>
        <a class="nav-link${nodeId === 'deputies' ? ' active' : ''}" href="${departmentHref('deputies')}"><span>${icon('star')}</span>Zástupci</a>
      </div>` : ''}
      ${others.length ? `<label class="dept-side-switch">Přepnout oddělení<select id="deptSwitch"><option value="">${escapeHtml(department.name)}</option>${others.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`).join('')}</select></label>` : ''}`;
    $('#deptSwitch', host)?.addEventListener('change', (event) => { if (event.target.value) location.hash = `department/${encodeURIComponent(event.target.value)}`; });
    $$('[data-dept-tool]', host).forEach((button) => button.onclick = () => {
      closeSidebar();
      const tool = button.dataset.deptTool;
      const run = () => {
        if (tool === 'settings') openDepartmentSettings();
        else if (tool === 'section') openDepartmentNodeEditor({ kind: 'section' });
        else toggleDepartmentLogs();
      };
      if (departmentPageCache.nodeId) { location.hash = departmentHref(null).slice(1); setTimeout(run, 400); } else run();
    });
    $$('a', host).forEach((anchor) => anchor.addEventListener('click', closeSidebar));
  }

  // The department home: who I am here, what waits for me, latest news, sections.
  async function fillDepartmentHomeCards(departmentId) {
    const host = $('#deptHomeCards');
    if (!host) return;
    const [news, checklist] = await Promise.all([
      fetch(`/api/department/announcements?departmentId=${encodeURIComponent(departmentId)}`, { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()).catch(() => null),
      fetch(`/api/department/checklist?departmentId=${encodeURIComponent(departmentId)}`, { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()).catch(() => null),
    ]);
    if (!$('#deptHomeCards') || departmentPageCache?.id !== departmentId || departmentPageCache.nodeId) return;
    const { canEdit, members } = departmentPageCache;
    const pending = deptPendingCache.departmentId === departmentId ? deptPendingCache : { announcements: 0, rules: null };
    const toConfirm = [
      ...(pending.rules ? [`<a href="${departmentHref('rules')}"><span>📜 Nová verze předpisů</span><small>${escapeHtml(pending.rules.summary.slice(0, 90))}</small></a>`] : []),
      ...(pending.announcements ? [`<a href="${departmentHref('news')}"><span>📣 ${czechCount(pending.announcements, 'povinné oznámení', 'povinná oznámení', 'povinných oznámení')}</span><small>Potvrď, že jsi je četl/a</small></a>`] : []),
    ];
    let progressCard = '';
    if (checklist?.ok && checklist.tasks.length) {
      if (checklist.canEdit) {
        const people = checklist.members.filter((member) => !member.isChief);
        const finished = people.filter((member) => checklistSummary(memberTasks(checklist, member), member.done).complete).length;
        progressCard = `<a class="dh-card" href="${departmentHref('progress')}"><span class="dh-card-label">${icon('checklist')}Postup členů</span><b>${finished} z ${people.length}</b><small>má splněné všechny úkoly</small></a>`;
      } else if (checklist.members[0]) {
        const summary = checklistSummary(memberTasks(checklist, checklist.members[0]), checklist.members[0].done);
        progressCard = `<a class="dh-card" href="${departmentHref('progress')}"><span class="dh-card-label">${icon('checklist')}Můj postup</span>${checklistProgressHtml(summary)}<small>${summary.complete ? 'Vše splněno 🎉' : summary.stage ? `Fáze ${escapeHtml(summary.stage)}` : `Zbývá ${summary.total - summary.count}`}</small></a>`;
      }
    }
    const chief = members.find((member) => member.isChief);
    host.innerHTML = `
      <div class="dh-card${toConfirm.length ? ' attention' : ''}">
        <span class="dh-card-label">${icon('bell')}K potvrzení</span>
        ${toConfirm.length ? `<div class="dh-todo">${toConfirm.join('')}</div>` : '<b>Vše potvrzeno</b><small>Nic na tebe nečeká ✓</small>'}
      </div>
      ${progressCard}
      <div class="dh-card">
        <span class="dh-card-label">${icon('user')}Chief oddělení</span>
        ${chief ? `<b>${escapeHtml(chief.fullName)}</b><small>${escapeHtml(chief.callsign)}${chief.phone ? ` · ${escapeHtml(chief.phone)}` : ''}</small>` : '<b>—</b><small>Oddělení zatím nemá chiefa</small>'}
      </div>`;
    const list = $('#deptHomeNews');
    if (list && news?.ok) {
      const active = news.announcements.filter((entry) => entry.active).slice(0, 3);
      list.innerHTML = active.length ? active.map((entry) => `<a class="dh-news-item" href="${departmentHref('news')}">
          <span>${entry.requiresAck ? '<span class="dn-chip">Povinné</span>' : ''}${escapeHtml(entry.author || '')} · ${escapeHtml(formatEditDate(entry.createdAt))}</span>
          <p>${escapeHtml(entry.message.length > 220 ? `${entry.message.slice(0, 220)}…` : entry.message)}</p>
        </a>`).join('') : `<p class="dept-widget-empty">${canEdit ? 'Zatím žádné oznámení — napiš první v části Oznámení.' : 'Teď tu žádné oznámení není.'}</p>`;
    }
  }

  // ----- "Zaměstnanci": a folder per member (Chief), "Moje složka" (member) -----
  async function renderDepartmentPeople(subId) {
    const { department } = departmentPageCache;
    const canEdit = deptCan('people');
    if (!canEdit || subId) return renderDepartmentFolder(canEdit ? subId : null);
    const body = deptNodeShell('people', 'Zaměstnanci', 'Složka ke každému členovi oddělení — poznámky z pohovorů, hodnocení, certifikáty, fotky. Položky vidí jen vedení oddělení, pokud je neoznačíš „vidí i zaměstnanec“.');
    let data;
    try {
      const response = await fetch(`/api/department/folders?departmentId=${encodeURIComponent(department.id)}`, { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Složky se nepodařilo načíst.');
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const card = (person, former = false) => `<a class="df-person${former ? ' former' : ''}" href="${departmentHref('people')}/${encodeURIComponent(person.discordId)}">
      <span class="df-avatar" aria-hidden="true">${escapeHtml(departmentInitials(person.fullName))}</span>
      <span class="df-person-text"><b>${escapeHtml(person.fullName)}</b><small>${escapeHtml(person.callsign || '')}${person.isChief ? ' · Chief' : ''}${!former && deptRanksOn() && deptRankName(departmentPageCache.members.find((member) => member.discordId === person.discordId)?.rankId) ? ` · ${escapeHtml(deptRankName(departmentPageCache.members.find((member) => member.discordId === person.discordId)?.rankId))}` : ''}</small></span>
      <span class="df-count">${person.items ? `${icon('folder')}${person.items}` : '<em>prázdná</em>'}</span>
    </a>`;
    body.innerHTML = `
      <div class="df-people">${data.members.map((person) => card(person)).join('') || '<div class="empty-card">Oddělení zatím nemá žádné členy.</div>'}</div>
      ${data.former.length ? `<h2 class="df-subhead">Bývalí členové</h2><p class="qa-summary">Jejich složky zůstávají pro záznam.</p><div class="df-people">${data.former.map((person) => card(person, true)).join('')}</div>` : ''}`;
  }

  async function renderDepartmentFolder(discordId) {
    const { department } = departmentPageCache;
    const canEdit = deptCan('people');
    const body = deptNodeShell('people', canEdit ? 'Složka zaměstnance' : 'Moje složka', canEdit
      ? 'Poznámky a soubory k tomuto členovi. 🔒 = vidí jen vedení oddělení, 👁 = vidí i zaměstnanec.'
      : 'Co ti vedení oddělení sdílelo — hodnocení, certifikáty, dokumenty.');
    const query = `departmentId=${encodeURIComponent(department.id)}${discordId ? `&discordId=${encodeURIComponent(discordId)}` : ''}`;
    let folder;
    let progress = null;
    let tests = [];
    let personPermissions = [];
    try {
      const requests = [fetch(`/api/department/folder?${query}`, { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json())];
      if (canEdit) {
        requests.push(fetch(`/api/department/checklist?departmentId=${encodeURIComponent(department.id)}`, { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()).catch(() => null));
        requests.push(fetch(`/api/department/tests?departmentId=${encodeURIComponent(department.id)}`, { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()).catch(() => null));
        requests.push(fetch(`/api/department/permissions?departmentId=${encodeURIComponent(department.id)}`, { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()).catch(() => null));
      }
      const [folderResult, checklist, testList, permissionList] = await Promise.all(requests);
      if (permissionList?.ok) {
        const names = new Map(permissionList.permissions.map((permission) => [permission.id, permission.name]));
        personPermissions = permissionList.grants.filter((grant) => grant.discordId === folderResult.person?.discordId).map((grant) => ({ ...grant, name: names.get(grant.permissionId) || '' }));
      }
      if (!folderResult?.ok) throw new Error(folderResult?.error || 'Složku se nepodařilo načíst.');
      folder = folderResult;
      const person = checklist?.ok ? checklist.members.find((member) => member.discordId === folder.person.discordId) : null;
      if (person && memberTasks(checklist, person).length) progress = checklistSummary(memberTasks(checklist, person), person.done);
      tests = (testList?.tests || []).filter((test) => test.discordId === folder.person.discordId).slice(0, 4);
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const { person, items } = folder;
    const testLabel = (test) => test.status === 'in_progress' ? 'píše' : test.status === 'cancelled' ? 'zrušeno' : test.grade === 'passed' ? '✅ prošel/a' : test.grade === 'failed' ? '❌ neprošel/a' : 'čeká na ohodnocení';
    const itemHtml = (item) => {
      const isImage = item.kind === 'file' && item.contentType.startsWith('image/');
      return `<article class="df-item" data-item="${escapeHtml(item.id)}">
        <div class="df-item-head">
          <b>${item.kind === 'file' ? `${isImage ? '🖼' : '📄'} ` : ''}${escapeHtml(item.title)}</b>
          ${canEdit ? `<span class="df-share${item.shared ? ' on' : ''}">${item.shared ? '👁 Vidí i zaměstnanec' : '🔒 Jen vedení'}</span>` : ''}
        </div>
        <small class="df-meta">${escapeHtml(item.createdBy || '')} · ${escapeHtml(formatEditDate(item.createdAt))}${item.updatedAt !== item.createdAt ? ` · upraveno ${escapeHtml(formatEditDate(item.updatedAt))}` : ''}</small>
        ${item.kind === 'note' && item.content ? `<div class="df-note">${markdownToHtml(item.content, `df-${item.id}`)}</div>` : ''}
        ${isImage ? `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener"><img class="df-image" src="${escapeHtml(item.url)}" alt="${escapeHtml(item.title)}" loading="lazy"></a>` : ''}
        ${item.kind === 'file' && !isImage ? `<a class="btn ghost small df-open" href="${escapeHtml(item.url)}" target="_blank" rel="noopener">Otevřít ${escapeHtml(item.filename)}</a>` : ''}
        ${canEdit ? `<div class="df-actions">
          ${item.kind === 'note' ? `<button type="button" class="btn ghost small" data-df-edit="${escapeHtml(item.id)}">Upravit</button>` : ''}
          <button type="button" class="btn ghost small" data-df-share="${escapeHtml(item.id)}">${item.shared ? 'Skrýt před zaměstnancem' : 'Sdílet se zaměstnancem'}</button>
          <button type="button" class="btn ghost small danger" data-df-delete="${escapeHtml(item.id)}">Smazat</button>
        </div>` : ''}
      </article>`;
    };
    const noteForm = (item = null) => `<form class="df-form" id="dfNoteForm" data-id="${escapeHtml(item?.id || '')}" onsubmit="return false">
      <b>${item ? 'Upravit poznámku' : 'Nová poznámka'}</b>
      <input type="text" id="dfNoteTitle" maxlength="160" placeholder="Název, např. Pohovor 10. 10." value="${escapeHtml(item?.title || '')}">
      <textarea id="dfNoteText" rows="5" maxlength="20000" placeholder="Text poznámky…">${escapeHtml(item?.content || '')}</textarea>
      <label class="dt-check"><input type="checkbox" id="dfNoteShared"${item?.shared ? ' checked' : ''}> Vidí i zaměstnanec (přijde mu upozornění)</label>
      <div class="ct-actions"><button type="button" class="btn primary small" id="dfNoteSave">${item ? 'Uložit' : 'Přidat poznámku'}</button><button type="button" class="btn ghost small" data-df-cancel>Zrušit</button></div>
    </form>`;
    const fileForm = `<form class="df-form" id="dfFileForm" onsubmit="return false">
      <b>Nahrát soubor</b>
      <input type="file" id="dfFile" accept="image/png,image/jpeg,image/webp,image/gif,application/pdf">
      <input type="text" id="dfFileTitle" maxlength="160" placeholder="Název (nepovinné), např. Certifikát ACLS">
      <label class="dt-check"><input type="checkbox" id="dfFileShared"> Vidí i zaměstnanec</label>
      <small class="df-meta">Obrázek nebo PDF, nejvýš 5 MB.</small>
      <div class="ct-actions"><button type="button" class="btn primary small" id="dfFileSave">Nahrát</button><button type="button" class="btn ghost small" data-df-cancel>Zrušit</button></div>
    </form>`;
    body.innerHTML = `
      ${canEdit ? `<p><a class="back-link" href="${departmentHref('people')}">← Všichni zaměstnanci</a></p>` : ''}
      <header class="df-head">
        <span class="df-avatar big" aria-hidden="true">${escapeHtml(departmentInitials(person.fullName))}</span>
        <div><h2>${escapeHtml(person.fullName)}</h2><small>${escapeHtml(person.callsign)}${person.phone ? ` · ${escapeHtml(person.phone)}` : ''}${person.active ? '' : ' · už není v EMS'}</small></div>
      </header>
      ${canEdit ? `<div class="dh-cards df-summary">
        <a class="dh-card" href="${departmentHref('progress')}"><span class="dh-card-label">${icon('checklist')}Postup</span>${progress ? `${checklistProgressHtml(progress)}<small>${progress.complete ? 'Vše splněno 🎉' : progress.stage ? `Fáze ${escapeHtml(progress.stage)}` : ''}</small>` : '<small>Oddělení nemá úkoly</small>'}</a>
        <a class="dh-card" href="${departmentHref('permissions')}"><span class="dh-card-label">${icon('award')}Oprávnění</span>${personPermissions.length ? `<ul class="df-tests">${personPermissions.map((grant) => `<li>${grant.expired ? '⌛' : '🎖'} ${escapeHtml(grant.name)}${grant.expiresAt ? ` <span>${grant.expired ? 'propadlo' : 'do'} ${escapeHtml(formatEditDate(grant.expiresAt))}</span>` : ''}</li>`).join('')}</ul>` : '<small>Zatím žádné</small>'}</a>
        <a class="dh-card" href="${departmentHref('tests')}"><span class="dh-card-label">${icon('clipboard')}Testy oddělení</span>${tests.length ? `<ul class="df-tests">${tests.map((test) => `<li><span>${escapeHtml(formatEditDate(test.assignedAt))}</span>${escapeHtml(testLabel(test))}</li>`).join('')}</ul>` : '<small>Zatím žádný test</small>'}</a>
      </div>
      <div class="df-toolbar"><button type="button" class="btn primary small" id="dfAddNote">+ Poznámka</button><button type="button" class="btn ghost small" id="dfAddFile">+ Soubor</button></div>
      <div id="dfFormHost"></div>` : ''}
      <div class="df-items">${items.map(itemHtml).join('') || `<div class="empty-card">${canEdit ? 'Složka je zatím prázdná.' : 'Vedení oddělení ti zatím nic nesdílelo.'}</div>`}</div>`;
    if (!canEdit) return;
    const reload = () => renderDepartmentFolder(discordId);
    const host = $('#dfFormHost');
    const openNote = (item) => {
      host.innerHTML = noteForm(item);
      attachTextCheck($('#dfNoteText'));
      $('#dfNoteTitle').focus();
      $('[data-df-cancel]', host).onclick = () => { host.innerHTML = ''; };
      $('#dfNoteSave').onclick = async () => {
        $('#dfNoteSave').disabled = true;
        try {
          await postJson('/api/department/folder', { departmentId: department.id, discordId: person.discordId, id: $('#dfNoteForm').dataset.id || undefined, title: $('#dfNoteTitle').value, content: $('#dfNoteText').value, shared: $('#dfNoteShared').checked });
          showToast('Uloženo.');
          reload();
        } catch (error) { alert(error.message); $('#dfNoteSave').disabled = false; }
      };
      host.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    $('#dfAddNote').onclick = () => openNote(null);
    $('#dfAddFile').onclick = () => {
      host.innerHTML = fileForm;
      $('[data-df-cancel]', host).onclick = () => { host.innerHTML = ''; };
      $('#dfFileSave').onclick = async () => {
        const file = $('#dfFile').files?.[0];
        if (!file) { alert('Vyber soubor.'); return; }
        $('#dfFileSave').disabled = true;
        try {
          const form = new FormData();
          form.append('departmentId', department.id);
          form.append('discordId', person.discordId);
          form.append('title', $('#dfFileTitle').value);
          form.append('shared', $('#dfFileShared').checked ? '1' : '0');
          form.append('file', file);
          const response = await fetch('/api/department/folder/file', { method: 'POST', credentials: 'same-origin', body: form });
          const result = await response.json();
          if (!response.ok || !result.ok) throw new Error(result.error || 'Nahrání se nepovedlo.');
          showToast('Soubor nahrán.');
          reload();
        } catch (error) { alert(error.message); $('#dfFileSave').disabled = false; }
      };
    };
    $$('[data-df-edit]', body).forEach((button) => button.onclick = () => openNote(items.find((item) => item.id === button.dataset.dfEdit)));
    $$('[data-df-share]', body).forEach((button) => button.onclick = async () => {
      const item = items.find((entry) => entry.id === button.dataset.dfShare);
      button.disabled = true;
      try {
        await postJson('/api/department/folder', { departmentId: department.id, id: item.id, title: item.title, content: item.content, shared: !item.shared });
        reload();
      } catch (error) { alert(error.message); button.disabled = false; }
    });
    $$('[data-df-delete]', body).forEach((button) => button.onclick = async () => {
      const item = items.find((entry) => entry.id === button.dataset.dfDelete);
      if (!confirm(`Smazat „${item.title}“? Nejde to vzít zpátky.`)) return;
      try {
        await postJson('/api/department/folder', { departmentId: department.id, id: item.id }, 'DELETE');
        showToast('Smazáno.');
        reload();
      } catch (error) { alert(error.message); }
    });
  }

  // ----- "Zprávy": a member writes to the department's Chief -----
  async function renderDepartmentMessages(threadId) {
    const { department } = departmentPageCache;
    const canEdit = deptCan('messages');
    const body = deptNodeShell('messages', canEdit ? 'Zprávy od členů' : 'Zpráva chiefovi', canEdit
      ? 'Členové oddělení ti tu píšou dotazy, žádosti a problémy. Vidí je jen autor a vedení oddělení.'
      : `Napiš vedení oddělení ${escapeHtml(department.name)} — dotaz, žádost nebo problém. Zprávu uvidí jen chief oddělení.`);
    if (threadId) {
      renderInboxThread(threadId, { host: body, backHref: departmentHref('messages'), backLabel: canEdit ? 'Zprávy od členů' : 'Zpráva chiefovi', leaderLabel: 'Chief' });
      return;
    }
    let data;
    try {
      const response = await fetch(`/api/department/messages?departmentId=${encodeURIComponent(department.id)}`, { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Zprávy se nepodařilo načíst.');
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const row = (thread, showAuthor) => {
      const [statusLabel, cls] = inboxStatus(thread.status);
      const label = statusLabel.replace('vedení', 'chiefa');
      return `<a class="dt-row" href="${departmentHref('messages')}/${encodeURIComponent(thread.id)}">
        <span class="dt-main"><b>${escapeHtml(thread.subject)}</b><small>${showAuthor ? `${escapeHtml(thread.author.name)} · ` : ''}${escapeHtml(inboxWhen(thread.updatedAt))}${thread.lastMessage ? ` · ${escapeHtml(thread.lastMessage.body.slice(0, 70))}` : ''}</small></span>
        <span class="inbox-chip ${cls}">${label}${!showAuthor && thread.authorUnread ? ' · nová odpověď' : ''}</span>
      </a>`;
    };
    body.innerHTML = `
      ${data.leads ? `<h2 class="df-subhead">Došlé zprávy${data.waiting ? ` <span class="dn-chip">${data.waiting} čeká</span>` : ''}</h2>
        <div class="dt-list">${data.all.map((thread) => row(thread, true)).join('') || '<div class="empty-card">Zatím ti nikdo nenapsal.</div>'}</div>` : ''}
      ${data.leads ? '' : `<form class="dn-form" id="dmForm" onsubmit="return false">
        <label for="dmSubject"><b>Nová zpráva chiefovi</b></label>
        <input type="text" id="dmSubject" maxlength="120" placeholder="Předmět, např. Výměna směny v sobotu">
        <textarea id="dmText" rows="5" maxlength="4000" placeholder="Napiš, co potřebuješ…"></textarea>
        <p class="content-editor-error" id="dmError" role="alert" hidden></p>
        <div class="ct-actions"><button type="button" class="btn primary" id="dmSend">Odeslat chiefovi</button></div>
      </form>
      <h2 class="df-subhead">Moje zprávy</h2>
      <div class="dt-list">${data.mine.map((thread) => row(thread, false)).join('') || '<div class="empty-card">Zatím jsi chiefovi nepsal/a.</div>'}</div>`}`;
    if (data.leads) return;
    bindDraft($('#dmText'), `dept-message:${department.id}`);
    attachTextCheck($('#dmText'));
    $('#dmSend').onclick = async () => {
      const error = $('#dmError');
      error.hidden = true;
      $('#dmSend').disabled = true;
      try {
        const result = await postJson('/api/leadership', { departmentId: department.id, subject: $('#dmSubject').value, body: $('#dmText').value });
        $('#dmText').value = '';
        $('#dmText').dispatchEvent(new Event('input', { bubbles: true }));
        showToast('Zpráva odeslána chiefovi.');
        location.hash = `${departmentHref('messages')}/${encodeURIComponent(result.id)}`.slice(1);
      } catch (err) { error.textContent = err.message; error.hidden = false; $('#dmSend').disabled = false; }
    };
  }

  // ----- "Kontrola aktivity" of a department (Chief) -----
  const DEPT_CHECK_RESOLUTIONS = [['resolved', 'Vyřešeno / omluveno'], ['discipline', 'Řeším s člověkem'], ['offboarded', 'Odchází z oddělení']];

  async function renderDepartmentActivity() {
    const { department } = departmentPageCache;
    const body = deptNodeShell('activity', 'Kontrola aktivity', 'Vyhlas kontrolu jen pro své oddělení — každý člen musí do termínu kliknout „Jsem aktivní“ (lišta nahoře na webu). Kdo je na omluvence, se nepočítá.');
    let data;
    try {
      const response = await fetch(`/api/department/activity-checks?departmentId=${encodeURIComponent(department.id)}`, { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Kontroly se nepodařilo načíst.');
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const running = data.checks.find((check) => check.open);
    const checkHtml = (check) => `<article class="dn-item${check.open ? '' : ' ended'}">
      <div class="dn-head"><span>${check.open ? '<span class="dn-chip">Běží</span>' : ''}${escapeHtml(check.createdBy)} · ${escapeHtml(formatEditDate(check.createdAt))} · do ${escapeHtml(formatEditDate(check.deadline))}</span></div>
      ${check.message ? `<p class="dn-text">${escapeHtml(check.message)}</p>` : ''}
      <div class="dc-progress"><span class="dc-bar"><span style="width:${check.total ? Math.round((check.confirmed / check.total) * 100) : 0}%"></span></span><b>${check.confirmed}/${check.total}</b></div>
      <small class="df-meta">Potvrdilo ${check.confirmed} z ${check.total}${check.onLeave ? ` · ${check.onLeave} na omluvence` : ''}${check.missing.length ? ` · chybí ${check.missing.length}` : ' · všichni ✓'}</small>
      ${check.missing.length ? `<ul class="da-missing">${check.missing.map((person) => `<li>
        <span>${escapeHtml(person.label)}</span>
        ${person.resolution ? `<em>${escapeHtml((DEPT_CHECK_RESOLUTIONS.find(([key]) => key === person.resolution) || [])[1] || '')}${person.resolvedBy ? ` · ${escapeHtml(person.resolvedBy)}` : ''}</em>` : check.open ? '<em>zatím nepotvrdil/a</em>' : `<select data-da-resolve="${escapeHtml(check.id)}" data-person="${escapeHtml(person.id)}" aria-label="Jak to řešíš"><option value="">— jak to řešíš? —</option>${DEPT_CHECK_RESOLUTIONS.map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}</select>`}
      </li>`).join('')}</ul>` : ''}
    </article>`;
    body.innerHTML = `
      ${running ? '' : `<form class="dn-form" id="daForm" onsubmit="return false">
        <b>Vyhlásit kontrolu aktivity</b>
        <textarea id="daText" rows="2" maxlength="500" placeholder="Zpráva pro členy (nepovinné), např. Kdo plánuje příští týden sloužit?"></textarea>
        <label class="dn-days">Termín <select id="daDays">${[2, 3, 5, 7, 14].map((days) => `<option value="${days}"${days === 7 ? ' selected' : ''}>${days} dní</option>`).join('')}</select></label>
        <div class="ct-actions"><button type="button" class="btn primary" id="daStart">Vyhlásit kontrolu</button></div>
      </form>`}
      <div class="dn-list">${data.checks.map(checkHtml).join('') || '<div class="empty-card">Zatím žádná kontrola.</div>'}</div>`;
    $('#daStart')?.addEventListener('click', async (event) => {
      const button = event.currentTarget;
      if (!confirm(`Vyhlásit kontrolu aktivity pro oddělení ${department.name}?`)) return;
      button.disabled = true;
      try {
        await postJson('/api/department/activity-checks', { departmentId: department.id, days: Number($('#daDays').value), message: $('#daText').value });
        showToast('Kontrola vyhlášena. Členům přišlo upozornění.');
        renderDepartmentActivity();
      } catch (error) { alert(error.message); button.disabled = false; }
    });
    $$('[data-da-resolve]', body).forEach((select) => select.onchange = async () => {
      if (!select.value) return;
      try {
        await postJson('/api/department/activity-checks/resolve', { departmentId: department.id, checkId: select.dataset.daResolve, discordId: select.dataset.person, resolution: select.value });
        renderDepartmentActivity();
      } catch (error) { alert(error.message); }
    });
  }

  // ----- "Oprávnění": what members may do on their own (Chief manages) -----
  async function renderDepartmentPermissions() {
    const { department, members } = departmentPageCache;
    const body = deptNodeShell('permissions', 'Oprávnění', deptCan('permissions')
      ? 'Oprávnění, která v oddělení uděluješ — např. „Samostatná anestezie“. Můžou mít platnost na počet dní. Platná oprávnění jsou vidět i u člověka v seznamu zaměstnanců.'
      : 'Oprávnění oddělení a která z nich máš ty.');
    let data;
    let stages = [];
    try {
      const response = await fetch(`/api/department/permissions?departmentId=${encodeURIComponent(department.id)}`, { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Oprávnění se nepodařilo načíst.');
      if (data.canEdit) {
        const checklist = await fetch(`/api/department/checklist?departmentId=${encodeURIComponent(department.id)}`, { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()).catch(() => null);
        stages = [...new Set((checklist?.tasks || []).map((task) => task.stage).filter(Boolean))];
      }
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const { canEdit, canManage, permissions, grants } = data;
    const reload = () => renderDepartmentPermissions();
    const validity = (permission) => (permission.validDays ? `platí ${czechCount(permission.validDays, 'den', 'dny', 'dní')} od udělení` : 'bez omezení platnosti');
    const holderHtml = (grant) => `<li class="dp-holder${grant.expired ? ' expired' : ''}">
      <span><b>${escapeHtml(grant.fullName)}</b> <small>${escapeHtml(grant.callsign)}</small></span>
      <small>${grant.expired ? 'propadlo ' : grant.expiresAt ? 'do ' : 'od '}${escapeHtml(formatEditDate(grant.expired || grant.expiresAt ? grant.expiresAt : grant.grantedAt))}</small>
      ${canEdit && grant.expiresAt && (grant.expired || new Date(grant.expiresAt).getTime() - Date.now() < 7 * 86400e3) ? `<button type="button" class="btn ghost small" data-dp-renew="${escapeHtml(grant.permissionId)}" data-person="${escapeHtml(grant.discordId)}">Prodloužit</button>` : ''}
      ${canEdit ? `<button type="button" class="dp-revoke" data-dp-revoke=""${escapeHtml(grant.permissionId)}" data-person="${escapeHtml(grant.discordId)}" aria-label="Odebrat oprávnění ${escapeHtml(grant.fullName)}" title="Odebrat">✕</button>` : ''}
    </li>`;
    if (!canEdit) {
      const mine = new Map(grants.map((grant) => [grant.permissionId, grant]));
      body.innerHTML = permissions.length ? `<div class="dp-list">${permissions.map((permission) => {
        const grant = mine.get(permission.id);
        return `<article class="dp-card${grant && !grant.expired ? ' held' : ''}">
          <div class="dp-head"><b>${grant && !grant.expired ? '🎖 ' : ''}${escapeHtml(permission.name)}</b><span class="df-share${grant && !grant.expired ? ' on' : ''}">${grant ? (grant.expired ? 'Propadlo' : 'Máš') : 'Nemáš'}</span></div>
          ${permission.description ? `<p class="dn-text">${escapeHtml(permission.description)}</p>` : ''}
          <small class="df-meta">${grant ? `${grant.expired ? 'Propadlo' : grant.expiresAt ? 'Platí do' : 'Uděleno'} ${escapeHtml(formatEditDate(grant.expiresAt || grant.grantedAt))}${grant.grantedBy ? ` · udělil/a ${escapeHtml(grant.grantedBy)}` : ''}` : escapeHtml(validity(permission))}</small>
        </article>`;
      }).join('')}</div>` : '<div class="empty-card">Oddělení zatím nemá žádná oprávnění.</div>';
      return;
    }
    const permissionForm = (permission = null) => `<form class="dn-form dp-form" data-dp-form="${escapeHtml(permission?.id || '')}" onsubmit="return false">
      <b>${permission ? 'Upravit oprávnění' : 'Nové oprávnění'}</b>
      <input type="text" class="dp-name" maxlength="100" placeholder="Název, např. Samostatná anestezie" value="${escapeHtml(permission?.name || '')}">
      <textarea class="dp-desc" rows="2" maxlength="600" placeholder="Co přesně smí (nepovinné)">${escapeHtml(permission?.description || '')}</textarea>
      <label class="dn-days">Udělit automaticky po splnění fáze Postupu <select class="dp-stage"><option value="">— ne, jen ručně —</option>${[...new Set([...stages, ...(permission?.stage ? [permission.stage] : [])])].map((stage) => `<option${stage === permission?.stage ? ' selected' : ''}>${escapeHtml(stage)}</option>`).join('')}</select></label>
      <label class="dn-days">Platnost <select class="dp-days">${[['', 'bez omezení'], ['30', '30 dní'], ['60', '60 dní'], ['90', '90 dní'], ['180', '180 dní'], ['365', '1 rok']].map(([value, label]) => `<option value="${value}"${String(permission?.validDays || '') === value ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
      <div class="ct-actions"><button type="button" class="btn primary small" data-dp-save>${permission ? 'Uložit' : 'Vytvořit'}</button>${permission ? '<button type="button" class="btn ghost small" data-dp-cancel>Zrušit</button>' : ''}</div>
    </form>`;
    body.innerHTML = `
      ${canManage ? '<div class="qa-toolbar"><button type="button" class="btn primary" id="dpNew">+ Nové oprávnění</button></div>' : ''}
      ${canManage ? `<div id="dpNewHost" hidden>${permissionForm()}</div>` : ''}
      <div class="dp-list">${permissions.map((permission) => {
        const holders = grants.filter((grant) => grant.permissionId === permission.id);
        const holderIds = new Set(holders.filter((grant) => !grant.expired).map((grant) => grant.discordId));
        const candidates = members.filter((member) => !holderIds.has(member.discordId));
        return `<article class="dp-card" data-dp-card="${escapeHtml(permission.id)}">
          <div class="dp-head"><b>${escapeHtml(permission.name)}</b>${canManage ? `<span class="dp-tools">
            <button type="button" class="btn ghost small" data-dp-edit="${escapeHtml(permission.id)}">Upravit</button>
            <button type="button" class="btn ghost small danger" data-dp-delete="${escapeHtml(permission.id)}">Smazat</button>
          </span>` : ''}</div>
          ${permission.description ? `<p class="dn-text">${escapeHtml(permission.description)}</p>` : ''}
          <small class="df-meta">${escapeHtml(validity(permission))} · má ${holderIds.size}${permission.stage ? ` · uděluje se automaticky po fázi „${escapeHtml(permission.stage)}“` : ''}</small>
          ${holders.length ? `<ul class="dp-holders">${holders.map(holderHtml).join('')}</ul>` : ''}
          ${candidates.length ? `<div class="dp-grant">
            <select data-dp-person="${escapeHtml(permission.id)}" aria-label="Komu udělit"><option value="">— udělit členovi —</option>${candidates.map((member) => `<option value="${escapeHtml(member.discordId)}">${escapeHtml(member.fullName)} (${escapeHtml(member.callsign)})</option>`).join('')}</select>
            <button type="button" class="btn primary small" data-dp-grant="${escapeHtml(permission.id)}">Udělit</button>
          </div>` : ''}
        </article>`;
      }).join('') || '<div class="empty-card">Zatím žádné oprávnění. Vytvoř první nahoře.</div>'}</div>`;
    const bindForm = (form) => {
      $('[data-dp-save]', form).onclick = async (event) => {
        const button = event.currentTarget;
        button.disabled = true;
        try {
          await postJson('/api/department/permissions', { departmentId: department.id, id: form.dataset.dpForm || undefined, name: $('.dp-name', form).value, description: $('.dp-desc', form).value, validDays: Number($('.dp-days', form).value) || null, stage: $('.dp-stage', form).value });
          showToast('Oprávnění uloženo.');
          reload();
        } catch (error) { alert(error.message); button.disabled = false; }
      };
      $('[data-dp-cancel]', form)?.addEventListener('click', reload);
    };
    if (canManage) bindForm($('[data-dp-form]', body));
    if (canManage) $('#dpNew').onclick = () => {
      $('#dpNewHost').hidden = false;
      $('#dpNew').hidden = true;
      $('#dpNewHost .dp-name').focus();
    };
    // a new permission's form closes with Zrušit like the edit form
    if (canManage) {
      $('#dpNewHost .ct-actions').insertAdjacentHTML('beforeend', '<button type="button" class="btn ghost small" data-dp-new-cancel>Zrušit</button>');
      $('[data-dp-new-cancel]', body).onclick = () => { $('#dpNewHost').hidden = true; $('#dpNew').hidden = false; };
    }
    $$('[data-dp-edit]', body).forEach((button) => button.onclick = () => {
      const permission = permissions.find((item) => item.id === button.dataset.dpEdit);
      const card = button.closest('[data-dp-card]');
      card.outerHTML = permissionForm(permission);
      bindForm($(`[data-dp-form="${CSS.escape(permission.id)}"]`, body));
    });
    $$('[data-dp-delete]', body).forEach((button) => button.onclick = async () => {
      const permission = permissions.find((item) => item.id === button.dataset.dpDelete);
      if (!confirm(`Smazat oprávnění „${permission.name}“? Všem, kdo ho mají, se odebere.`)) return;
      try { await postJson('/api/department/permissions', { departmentId: department.id, id: permission.id }, 'DELETE'); showToast('Oprávnění smazáno.'); reload(); } catch (error) { alert(error.message); }
    });
    $$('[data-dp-grant]', body).forEach((button) => button.onclick = async () => {
      const select = $(`[data-dp-person="${CSS.escape(button.dataset.dpGrant)}"]`, body);
      if (!select.value) { select.focus(); return; }
      button.disabled = true;
      try { await postJson('/api/department/permissions/grant', { departmentId: department.id, permissionId: button.dataset.dpGrant, discordId: select.value }); showToast('Oprávnění uděleno.'); reload(); } catch (error) { alert(error.message); button.disabled = false; }
    });
    $$('[data-dp-renew]', body).forEach((button) => button.onclick = async () => {
      button.disabled = true;
      try {
        const result = await postJson('/api/department/permissions/grant', { departmentId: department.id, permissionId: button.dataset.dpRenew, discordId: button.dataset.person });
        showToast(result.expiresAt ? `Prodlouženo do ${formatEditDate(result.expiresAt)}.` : 'Prodlouženo.');
        reload();
      } catch (error) { alert(error.message); button.disabled = false; }
    });
    $$('[data-dp-revoke]', body).forEach((button) => button.onclick = async () => {
      if (!confirm('Odebrat oprávnění?')) return;
      try { await postJson('/api/department/permissions/grant', { departmentId: department.id, permissionId: button.dataset.dpRevoke, discordId: button.dataset.person }, 'DELETE'); showToast('Oprávnění odebráno.'); reload(); } catch (error) { alert(error.message); }
    });
  }

  // ----- "Formuláře": the Chief builds forms, members fill them in -----
  const FORM_FIELD_TYPES = [
    ['text', 'Krátký text'], ['textarea', 'Dlouhý text'], ['number', 'Číslo'], ['date', 'Datum'],
    ['select', 'Výběr z možností'], ['checkbox', 'Zaškrtávací políčko'], ['heading', 'Nadpis oddílu'],
  ];
  const FORM_ENTRY_STATES = { new: ['Čeká na kontrolu', 'pending'], checked: ['Zkontrolováno', 'approved'], returned: ['Vráceno k opravě', 'rejected'] };

  async function renderDepartmentForms(subId) {
    const { department } = departmentPageCache;
    const canEdit = departmentPageCache.canEdit || deptCan('forms');
    const body = deptNodeShell('forms', 'Formuláře', canEdit
      ? 'Vlastní formuláře oddělení — třeba operační protokol nebo hlášení ze směny. Členové je vyplní tady na webu a ty je zkontroluješ.'
      : 'Formuláře, které oddělení vyplňuje — vyplníš je tady a vedení oddělení je zkontroluje.');
    const sub = subId || '';
    try {
      if (sub === 'new' && departmentPageCache.canEdit) return drawFormBuilder(body, null);
      if (sub.startsWith('edit-') && departmentPageCache.canEdit) {
        const list = await fetchJson(`/api/department/forms?departmentId=${encodeURIComponent(department.id)}`);
        return drawFormBuilder(body, list.forms.find((form) => form.id === sub.slice(5)) || null);
      }
      if (sub.startsWith('fill-')) {
        const list = await fetchJson(`/api/department/forms?departmentId=${encodeURIComponent(department.id)}`);
        const form = list.forms.find((item) => item.id === sub.slice(5));
        if (!form) throw new Error('Formulář nenalezen.');
        return drawFormFill(body, form, null);
      }
      if (sub.startsWith('entry-')) {
        const data = await fetchJson(`/api/department/form-entries?departmentId=${encodeURIComponent(department.id)}&id=${encodeURIComponent(sub.slice(6))}`);
        if (!data.entries[0]) throw new Error('Záznam nenalezen.');
        return drawFormEntry(body, data.entries[0], data.canEdit);
      }
      const [list, entries] = await Promise.all([
        fetchJson(`/api/department/forms?departmentId=${encodeURIComponent(department.id)}`),
        fetchJson(`/api/department/form-entries?departmentId=${encodeURIComponent(department.id)}`),
      ]);
      drawFormList(body, list, entries.entries);
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
    }
  }

  async function fetchJson(url) {
    const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.error || 'Nepodařilo se načíst data.');
    return data;
  }

  const formsHref = (sub = '') => `${departmentHref('forms')}${sub ? `/${encodeURIComponent(sub)}` : ''}`;

  function formEntryRow(entry, showAuthor) {
    const [label, cls] = FORM_ENTRY_STATES[entry.status] || FORM_ENTRY_STATES.new;
    return `<a class="dt-row" href="${formsHref(`entry-${entry.id}`)}">
      <span class="dt-main"><b>${escapeHtml(entry.formTitle)}${entry.source === 'public' ? ' <span class="df-web">z webu</span>' : ''}</b><small>${showAuthor ? `${escapeHtml(entry.authorName)} · ` : ''}${escapeHtml(formatEditDate(entry.createdAt))}</small></span>
      <span class="promo-status ${cls}">${label}</span>
    </a>`;
  }

  function drawFormList(body, { canEdit, canBuild, forms }, entries) {
    const waiting = entries.filter((entry) => entry.status === 'new').length;
    body.innerHTML = `
      ${canBuild ? `<div class="qa-toolbar"><a class="btn primary" href="${formsHref('new')}">+ Nový formulář</a></div>` : ''}
      <div class="dp-list">${forms.map((form) => `<article class="dp-card${form.active ? '' : ' df-inactive'}">
        <div class="dp-head"><b>${escapeHtml(form.title)} ${canEdit ? deptLimitedChip(form.visibleRanks) : ''}${canEdit && form.public ? ` <a class="df-web" href="/formular/${encodeURIComponent(form.id)}" target="_blank" rel="noopener" title="Otevřít na veřejném webu">na webu ↗</a>` : ''}</b><span class="dp-tools">
          ${form.active ? `<a class="btn primary small" href="${formsHref(`fill-${form.id}`)}">Vyplnit</a>` : '<span class="df-share">Skrytý — členové ho nevidí</span>'}
          ${canBuild ? `<a class="btn ghost small" href="${formsHref(`edit-${form.id}`)}">Upravit</a>` : ''}
        </span></div>
        ${form.description ? `<p class="dn-text">${escapeHtml(form.description)}</p>` : ''}
        <small class="df-meta">${czechCount(form.fields.filter((field) => field.type !== 'heading').length, 'pole', 'pole', 'polí')} · ${canEdit ? `${czechCount(form.entries, 'záznam', 'záznamy', 'záznamů')}${form.waiting ? ` · ${form.waiting} čeká na kontrolu` : ''}` : `vyplnil/a jsi ${form.entries}×`}</small>
      </article>`).join('') || `<div class="empty-card">${canEdit ? 'Zatím žádný formulář. Vytvoř první tlačítkem nahoře.' : 'Oddělení zatím nemá žádné formuláře.'}</div>`}</div>
      <h2 class="df-subhead">${canEdit ? `Vyplněné záznamy${waiting ? ` <span class="dn-chip">${waiting} čeká</span>` : ''}` : 'Moje záznamy'}</h2>
      <div class="dt-list">${entries.map((entry) => formEntryRow(entry, canEdit)).join('') || `<div class="empty-card">${canEdit ? 'Zatím nikdo nic nevyplnil.' : 'Zatím jsi nic nevyplnil/a.'}</div>`}</div>`;
  }

  function drawFormBuilder(body, form) {
    const { department } = departmentPageCache;
    const fields = form ? form.fields.map((field) => ({ ...field })) : [{ type: 'text', label: '', required: true }];
    const fieldCard = (field, index) => `<li class="qa-card ff-card" data-key="${escapeHtml(field.key || '')}">
      <div class="qa-card-head">
        <b class="qa-card-no">Pole ${index + 1}</b>
        <div class="qa-card-tools">
          <button type="button" class="btn ghost small" data-ff-up aria-label="Posunout nahoru">↑</button>
          <button type="button" class="btn ghost small" data-ff-down aria-label="Posunout dolů">↓</button>
          <button type="button" class="btn ghost small danger" data-ff-remove>Odebrat</button>
        </div>
      </div>
      <div class="dc-edit-row">
        <label class="qa-field"><span>Typ</span><select class="ff-type">${FORM_FIELD_TYPES.map(([value, label]) => `<option value="${value}"${field.type === value ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
        <label class="qa-field"><span>Popisek</span><input type="text" class="ff-label" maxlength="120" value="${escapeHtml(field.label || '')}" placeholder="např. Jméno pacienta"></label>
      </div>
      <label class="qa-field ff-options"${field.type === 'select' ? '' : ' hidden'}><span>Možnosti <em>(každá na nový řádek)</em></span><textarea class="ff-opts" rows="3">${escapeHtml((field.options || []).join('\n'))}</textarea></label>
      <label class="dt-check ff-required"${field.type === 'heading' ? ' hidden' : ''}><input type="checkbox" class="ff-req"${field.required ? ' checked' : ''}> Povinné</label>
    </li>`;
    body.innerHTML = `
      <p><a class="back-link" href="${formsHref()}">← Formuláře</a></p>
      <form class="qa-editor" id="ffEditor" onsubmit="return false">
        <label class="qa-field"><span>Název formuláře</span><input type="text" id="ffTitle" maxlength="120" value="${escapeHtml(form?.title || '')}" placeholder="např. Operační protokol"></label>
        <label class="qa-field"><span>Popis <em>(nepovinné — kdy a proč se vyplňuje)</em></span><textarea id="ffDesc" rows="2" maxlength="1000">${escapeHtml(form?.description || '')}</textarea></label>
        <ol class="qa-cards" id="ffCards">${fields.map(fieldCard).join('')}</ol>
        <button type="button" class="qa-add" id="ffAdd">+ Přidat pole</button>
        <label class="dt-check"><input type="checkbox" id="ffActive"${!form || form.active ? ' checked' : ''}> Členové formulář vidí a můžou ho vyplňovat v intranetu</label>
        ${deptVisibilityHtml(form ? form.visibleRanks : null)}
        <fieldset class="ff-public">
          <label class="dt-check"><input type="checkbox" id="ffPublic"${form?.public ? ' checked' : ''}> Zveřejnit na veřejném webu nemocnice</label>
          <p class="ff-public-hint">Formulář se objeví na stránce oddělení na veřejném webu. Vyplnit ho může kdokoliv po přihlášení přes Discord; záznam přijde sem a do Discordu s označením role oddělení.${form?.public ? ` <a href="/formular/${encodeURIComponent(form.id)}" target="_blank" rel="noopener">Otevřít na webu ↗</a>` : ''}</p>
          <label class="qa-field" id="ffPublicIntroWrap"${form?.public ? '' : ' hidden'}><span>Úvodní text na webu <em>(nepovinné — co žadatel potřebuje vědět předem; jinak se použije popis)</em></span><textarea id="ffPublicIntro" rows="3" maxlength="2000">${escapeHtml(form?.publicIntro || '')}</textarea></label>
        </fieldset>
        <div class="qa-savebar">
          <span class="qa-status">${form ? 'Úpravy se projeví u nových záznamů; vyplněné zůstanou, jak byly.' : 'Nový formulář'}</span>
          ${form ? '<button type="button" class="btn ghost danger" id="ffDelete">Smazat formulář</button>' : ''}
          <button type="button" class="btn primary" id="ffSave">Uložit formulář</button>
        </div>
      </form>`;
    $('#ffPublic').onchange = () => { $('#ffPublicIntroWrap').hidden = !$('#ffPublic').checked; };
    const list = $('#ffCards');
    const refresh = () => $$('.ff-card', list).forEach((card, index) => {
      $('.qa-card-no', card).textContent = `Pole ${index + 1}`;
      $('[data-ff-up]', card).disabled = index === 0;
      $('[data-ff-down]', card).disabled = index === $$('.ff-card', list).length - 1;
    });
    list.addEventListener('change', (event) => {
      if (!event.target.classList.contains('ff-type')) return;
      const card = event.target.closest('.ff-card');
      $('.ff-options', card).hidden = event.target.value !== 'select';
      $('.ff-required', card).hidden = event.target.value === 'heading';
    });
    list.addEventListener('click', (event) => {
      const card = event.target.closest('.ff-card');
      if (!card) return;
      if (event.target.closest('[data-ff-up]') && card.previousElementSibling) list.insertBefore(card, card.previousElementSibling);
      else if (event.target.closest('[data-ff-down]') && card.nextElementSibling) list.insertBefore(card.nextElementSibling, card);
      else if (event.target.closest('[data-ff-remove]')) card.remove();
      refresh();
    });
    $('#ffAdd').onclick = () => {
      list.insertAdjacentHTML('beforeend', fieldCard({ type: 'text', label: '' }, $$('.ff-card', list).length));
      refresh();
      $('.ff-label', list.lastElementChild).focus();
    };
    bindDeptVisibility($('#ffEditor'));
    $('#ffSave').onclick = async () => {
      let visibleRanks;
      try { visibleRanks = readDeptVisibility($('#ffEditor')); } catch (error) { alert(error.message); return; }
      const payload = $$('.ff-card', list).map((card) => ({
        key: card.dataset.key || undefined, type: $('.ff-type', card).value, label: $('.ff-label', card).value,
        required: $('.ff-req', card).checked, options: $('.ff-opts', card).value.split('\n'),
      }));
      $('#ffSave').disabled = true;
      try {
        await postJson('/api/department/forms', { departmentId: department.id, id: form?.id, title: $('#ffTitle').value, description: $('#ffDesc').value, fields: payload, active: $('#ffActive').checked, visibleRanks, public: $('#ffPublic').checked, publicIntro: $('#ffPublicIntro').value });
        showToast('Formulář uložen.');
        location.hash = formsHref().slice(1);
      } catch (error) { alert(error.message); $('#ffSave').disabled = false; }
    };
    $('#ffDelete')?.addEventListener('click', async () => {
      if (!confirm(`Smazat formulář „${form.title}“? Už vyplněné záznamy zůstanou.`)) return;
      try { await postJson('/api/department/forms', { departmentId: department.id, id: form.id }, 'DELETE'); showToast('Formulář smazán.'); location.hash = formsHref().slice(1); } catch (error) { alert(error.message); }
    });
    refresh();
  }

  function formFieldInput(field, value) {
    const id = `ffv-${field.key}`;
    const required = field.required ? ' required' : '';
    const label = `${escapeHtml(field.label)}${field.required ? ' <em class="ff-star">*</em>' : ''}`;
    if (field.type === 'heading') return `<h3 class="ff-heading">${escapeHtml(field.label)}</h3>`;
    if (field.type === 'checkbox') return `<label class="dt-check"><input type="checkbox" id="${id}" data-ff-key="${escapeHtml(field.key)}"${value === true ? ' checked' : ''}> ${label}</label>`;
    if (field.type === 'textarea') return `<label class="qa-field"><span>${label}</span><textarea id="${id}" data-ff-key="${escapeHtml(field.key)}" rows="4"${required}>${escapeHtml(value || '')}</textarea></label>`;
    if (field.type === 'select') return `<label class="qa-field"><span>${label}</span><select id="${id}" data-ff-key="${escapeHtml(field.key)}"${required}><option value="">— vyber —</option>${field.options.map((option) => `<option${option === value ? ' selected' : ''}>${escapeHtml(option)}</option>`).join('')}</select></label>`;
    const type = field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text';
    return `<label class="qa-field"><span>${label}</span><input type="${type}" id="${id}" data-ff-key="${escapeHtml(field.key)}" value="${escapeHtml(value ?? '')}"${required}></label>`;
  }

  // fills a form, or edits my own entry (entry set) that's waiting or was returned
  function drawFormFill(body, form, entry) {
    const { department } = departmentPageCache;
    const fields = entry ? entry.fields : form.fields;
    body.innerHTML = `
      <p><a class="back-link" href="${entry ? formsHref(`entry-${entry.id}`) : formsHref()}">← ${entry ? 'Zpět na záznam' : 'Formuláře'}</a></p>
      <form class="qa-editor ff-fill" id="ffFill" onsubmit="return false">
        <header class="qa-editor-head"><h2>${escapeHtml(entry ? entry.formTitle : form.title)}</h2>${!entry && form.description ? `<p>${escapeHtml(form.description)}</p>` : ''}${entry?.status === 'returned' ? `<p class="ff-returned">↩️ Vráceno k opravě: ${escapeHtml(entry.reviewNote)}</p>` : ''}</header>
        ${fields.map((field) => formFieldInput(field, entry?.answers?.[field.key])).join('')}
        <p class="content-editor-error" id="ffError" role="alert" hidden></p>
        <div class="ct-actions"><button type="button" class="btn primary" id="ffSend">${entry ? 'Uložit a poslat ke kontrole' : 'Odeslat'}</button></div>
      </form>`;
    $$('textarea[data-ff-key]', body).forEach((textarea) => attachTextCheck(textarea));
    if (!entry) $$('[data-ff-key]', body).forEach((input) => { if (input.tagName === 'TEXTAREA') bindDraft(input, `dept-form:${form.id}:${input.dataset.ffKey}`); });
    $('#ffSend').onclick = async () => {
      const answers = Object.fromEntries($$('[data-ff-key]', body).map((input) => [input.dataset.ffKey, input.type === 'checkbox' ? input.checked : input.value]));
      const error = $('#ffError');
      error.hidden = true;
      $('#ffSend').disabled = true;
      try {
        const result = await postJson('/api/department/form-entries', { departmentId: department.id, formId: form?.id, id: entry?.id, answers });
        $$('textarea[data-ff-key]', body).forEach((textarea) => { textarea.value = ''; textarea.dispatchEvent(new Event('input', { bubbles: true })); });
        showToast(entry ? 'Uloženo a posláno ke kontrole.' : 'Formulář odeslán.');
        location.hash = formsHref(`entry-${result.id}`).slice(1);
      } catch (err) { error.textContent = err.message; error.hidden = false; $('#ffSend').disabled = false; }
    };
  }

  function formAnswerHtml(field, value) {
    if (field.type === 'heading') return `<h3 class="ff-heading">${escapeHtml(field.label)}</h3>`;
    let shown;
    if (field.type === 'checkbox') shown = value === true ? '✅ Ano' : '— Ne';
    else if (field.type === 'date' && value) shown = escapeHtml(value.split('-').reverse().map(Number).join('. '));
    else shown = value === '' || value === undefined || value === null ? '<span class="dept-widget-empty">nevyplněno</span>' : escapeHtml(String(value)).replace(/\n/g, '<br>');
    return `<div class="ff-answer"><span>${escapeHtml(field.label)}</span><div>${shown}</div></div>`;
  }

  function drawFormEntry(body, entry, canEdit) {
    const { department } = departmentPageCache;
    const [label, cls] = FORM_ENTRY_STATES[entry.status] || FORM_ENTRY_STATES.new;
    const mine = entry.authorId === state.userId;
    body.innerHTML = `
      <p><a class="back-link" href="${formsHref()}">← Formuláře</a></p>
      <article class="ff-entry">
        <header class="qa-editor-head">
          <h2>${escapeHtml(entry.formTitle)}</h2>
          <p><span class="promo-status ${cls}">${label}</span>${entry.source === 'public' ? ' <span class="df-web">z veřejného webu</span>' : ''} ${escapeHtml(entry.authorName)}${entry.authorContact ? ` <span class="df-meta">(Discord @${escapeHtml(entry.authorContact)})</span>` : ''} · ${escapeHtml(formatEditDate(entry.createdAt))}${entry.updatedAt !== entry.createdAt ? ` · upraveno ${escapeHtml(formatEditDate(entry.updatedAt))}` : ''}</p>
          ${entry.reviewNote ? `<p class="ff-returned">${entry.status === 'returned' ? '↩️' : '💬'} ${escapeHtml(entry.reviewNote)}${entry.reviewedBy ? ` — ${escapeHtml(entry.reviewedBy)}` : ''}</p>` : ''}
        </header>
        <div class="ff-answers">${entry.fields.map((field) => formAnswerHtml(field, entry.answers[field.key])).join('')}</div>
      </article>
      ${canEdit ? `<div class="dn-form ff-review">
        <b>Kontrola záznamu</b>
        <textarea id="ffNote" rows="2" maxlength="1000" placeholder="${entry.source === 'public' ? 'Odpověď žadateli — uvidí ji na webu u své žádosti (např. termín psychotestu)' : 'Poznámka pro autora (při vrácení povinná)'}">${escapeHtml(entry.reviewNote)}</textarea>
        <div class="ct-actions">
          <button type="button" class="btn primary small" data-ff-review="checked">✅ Zkontrolováno</button>
          <button type="button" class="btn ghost small" data-ff-review="returned">↩️ Vrátit k opravě</button>
          <button type="button" class="btn ghost small danger" id="ffEntryDelete">Smazat záznam</button>
        </div>
      </div>` : ''}
      ${!canEdit && mine && entry.status !== 'checked' ? `<div class="ct-actions"><button type="button" class="btn primary" id="ffEdit">Upravit záznam</button><button type="button" class="btn ghost danger" id="ffEntryDelete">Smazat</button></div>` : ''}`;
    $$('[data-ff-review]', body).forEach((button) => button.onclick = async () => {
      button.disabled = true;
      try {
        await postJson('/api/department/form-entries/review', { departmentId: department.id, id: entry.id, status: button.dataset.ffReview, note: $('#ffNote').value });
        showToast(button.dataset.ffReview === 'checked' ? 'Označeno jako zkontrolované.' : 'Vráceno autorovi k opravě.');
        renderDepartmentForms(`entry-${entry.id}`);
      } catch (error) { alert(error.message); button.disabled = false; }
    });
    $('#ffEdit')?.addEventListener('click', () => drawFormFill(body, null, entry));
    $('#ffEntryDelete')?.addEventListener('click', async () => {
      if (!confirm('Smazat tento záznam?')) return;
      try { await postJson('/api/department/form-entries', { departmentId: department.id, id: entry.id }, 'DELETE'); showToast('Záznam smazán.'); location.hash = formsHref().slice(1); } catch (error) { alert(error.message); }
    });
  }

  // ----- "Zástupci" (optional): the Chief picks deputies and what each may do -----
  // ----- "Hodnosti": the Chief names the ranks, hands them out (deputies with the right may hand out) -----
  async function renderDepartmentRanks() {
    const { department, members, canEdit } = departmentPageCache;
    const body = deptNodeShell('ranks', 'Hodnosti', canEdit
      ? 'Vlastní hodnosti oddělení (třeba Učeň, Junior, Senior). Nemají pořadí ani práva — slouží k tomu, aby šlo sekce, formuláře, oznámení a kapitoly předpisů ukázat jen někomu. Hodnosti vidí jen členové oddělení.'
      : 'Přiděl členům oddělení hodnost. Seznam hodností spravuje Chief.');
    let stages = [];
    if (canEdit) {
      try {
        const checklist = await fetchJson(`/api/department/checklist?departmentId=${encodeURIComponent(department.id)}`);
        stages = [...new Set(checklist.tasks.map((task) => task.stage).filter(Boolean))];
      } catch { stages = []; }
    }
    const ranks = (departmentPageCache.ranks || []).map((rank) => ({ ...rank }));
    const people = members.filter((member) => !member.isChief);
    const rankRow = (rank) => `<li class="dr-row" data-id="${escapeHtml(rank.id || '')}">
      <input type="text" class="dr-name" maxlength="40" value="${escapeHtml(rank.name || '')}" placeholder="např. Učeň" aria-label="Název hodnosti">
      ${stages.length || rank.stage ? `<label class="dr-stage"><span>Po splnění fáze Postupu</span><select class="dr-stage-select"><option value="">— ručně —</option>${[...new Set([...stages, ...(rank.stage ? [rank.stage] : [])])].map((stage) => `<option value="${escapeHtml(stage)}"${stage === rank.stage ? ' selected' : ''}>${escapeHtml(stage)}</option>`).join('')}</select></label>` : ''}
      <button type="button" class="btn ghost small danger" data-dr-remove aria-label="Odebrat hodnost">Odebrat</button>
    </li>`;
    body.innerHTML = `
      ${canEdit ? `<section class="dr-manage">
        <h2 class="df-subhead">Seznam hodností</h2>
        <ol class="dr-list" id="drList">${ranks.map(rankRow).join('')}</ol>
        <div class="dr-actions">
          <button type="button" class="qa-add" id="drAdd">+ Přidat hodnost</button>
          <button type="button" class="btn primary" id="drSave">Uložit hodnosti</button>
        </div>
        <small class="df-meta">${stages.length ? 'Když u hodnosti vybereš fázi Postupu, člen ji dostane sám, jakmile má celou fázi splněnou (zpátky na hodnost dřívější fáze ho to nevrátí).' : 'Až budeš mít v Postupu úkoly rozdělené do fází, půjde hodnost dávat automaticky po splnění fáze.'} Smazaná hodnost zmizí lidem i ze všech „Kdo to uvidí“; co pak nezůstane pro žádnou hodnost, uvidí jen vedení.</small>
      </section>` : ''}
      <h2 class="df-subhead">Členové</h2>
      ${ranks.length ? `<div class="dr-members">${people.map((member) => `<label class="dr-member">
        <span><b>${escapeHtml(member.fullName)}</b><small>${escapeHtml(member.callsign)}${member.isDeputy ? ' · Zástupce' : ''}</small></span>
        <select data-dr-member="${escapeHtml(member.discordId)}"><option value="">— bez hodnosti —</option>${ranks.map((rank) => `<option value="${escapeHtml(rank.id)}"${rank.id === member.rankId ? ' selected' : ''}>${escapeHtml(rank.name)}</option>`).join('')}</select>
      </label>`).join('') || '<div class="empty-card">Oddělení zatím nemá žádné členy.</div>'}</div>` : `<div class="empty-card">${canEdit ? 'Nejdřív vytvoř aspoň jednu hodnost nahoře.' : 'Chief zatím nevytvořil žádnou hodnost.'}</div>`}`;

    if (canEdit) {
      const list = $('#drList');
      $('#drAdd').onclick = () => {
        list.insertAdjacentHTML('beforeend', rankRow({ name: '', stage: '' }));
        $('.dr-name', list.lastElementChild).focus();
      };
      list.addEventListener('click', (event) => {
        const row = event.target.closest('[data-dr-remove]')?.closest('.dr-row');
        if (!row) return;
        const holders = row.dataset.id ? members.filter((member) => member.rankId === row.dataset.id).length : 0;
        if (holders && !confirm(`Hodnost má ${czechCount(holders, 'člověk', 'lidé', 'lidí')}. Po uložení o ni přijdou. Pokračovat?`)) return;
        row.remove();
      });
      $('#drSave').onclick = async (event) => {
        const button = event.currentTarget;
        const payload = $$('.dr-row', list).map((row) => ({ id: row.dataset.id || undefined, name: $('.dr-name', row).value, stage: $('.dr-stage-select', row)?.value || '' })).filter((rank) => rank.name.trim());
        button.disabled = true;
        try {
          await postJson('/api/department/ranks', { departmentId: department.id, ranks: payload });
          showToast('Hodnosti uloženy.');
          rerenderDepartment();
        } catch (error) { alert(error.message); button.disabled = false; }
      };
    }
    $$('[data-dr-member]', body).forEach((select) => select.onchange = async () => {
      const member = members.find((item) => item.discordId === select.dataset.drMember);
      const previous = member.rankId || '';
      select.disabled = true;
      try {
        const result = await postJson('/api/department/rank', { departmentId: department.id, discordId: member.discordId, rankId: select.value || null });
        member.rankId = result.rankId;
        showToast(result.rankId ? `${member.fullName}: ${deptRankName(result.rankId)}` : `${member.fullName}: bez hodnosti`);
      } catch (error) { alert(error.message); select.value = previous; }
      select.disabled = false;
    });
  }

  async function renderDepartmentDeputies() {
    const { department, members } = departmentPageCache;
    const body = deptNodeShell('deputies', 'Zástupci', 'Volitelné — když nechceš všechno dělat sám/sama, jmenuj zástupce a vyber, co smí. Nastavení oddělení, sekce, sestavování formulářů, seznam úkolů Postupu, vytváření oprávnění a jmenování zástupců zůstávají jen tobě.');
    let data;
    try {
      data = await fetchJson(`/api/department/deputies?departmentId=${encodeURIComponent(department.id)}`);
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const deputyIds = new Set(data.deputies.map((deputy) => deputy.discordId));
    const candidates = members.filter((member) => !member.isChief && !deputyIds.has(member.discordId));
    const rightsHtml = (selected, prefix) => `<div class="dz-rights">${data.rights.map((right) => `<label class="dt-check"><input type="checkbox" data-${prefix}-right="${right.key}"${selected.includes(right.key) ? ' checked' : ''}> ${escapeHtml(right.label)}</label>`).join('')}</div>`;
    body.innerHTML = `
      <div class="dp-list">${data.deputies.map((deputy) => `<article class="dp-card" data-dz="${escapeHtml(deputy.discordId)}">
        <div class="dp-head"><b>⭐ ${escapeHtml(deputy.fullName)} <small class="df-meta">${escapeHtml(deputy.callsign)}</small></b>
          <span class="dp-tools"><button type="button" class="btn primary small" data-dz-save>Uložit práva</button><button type="button" class="btn ghost small danger" data-dz-remove>Odvolat</button></span></div>
        ${rightsHtml(deputy.rights, 'dz')}
        <small class="df-meta">Jmenoval/a ${escapeHtml(deputy.appointedBy)} · ${escapeHtml(formatEditDate(deputy.appointedAt))}</small>
      </article>`).join('') || '<div class="empty-card">Oddělení zatím nemá žádného zástupce — a nemusí.</div>'}</div>
      ${candidates.length ? `<form class="dn-form" id="dzNew" onsubmit="return false">
        <b>Jmenovat zástupce</b>
        <select id="dzMember"><option value="">— vyber člena oddělení —</option>${candidates.map((member) => `<option value="${escapeHtml(member.discordId)}">${escapeHtml(member.fullName)} (${escapeHtml(member.callsign)})</option>`).join('')}</select>
        <span class="df-meta">Co smí:</span>
        ${rightsHtml(['messages'], 'new')}
        <div class="ct-actions"><button type="button" class="btn primary" id="dzAdd">Jmenovat</button></div>
      </form>` : ''}`;
    const save = async (discordId, rights, button) => {
      button.disabled = true;
      try {
        await postJson('/api/department/deputies', { departmentId: department.id, discordId, rights });
        showToast('Uloženo.');
        rerenderDepartment();
      } catch (error) { alert(error.message); button.disabled = false; }
    };
    $$('[data-dz]', body).forEach((card) => {
      $('[data-dz-save]', card).onclick = (event) => save(card.dataset.dz, $$('[data-dz-right]:checked', card).map((input) => input.dataset.dzRight), event.currentTarget);
      $('[data-dz-remove]', card).onclick = async () => {
        if (!confirm('Odvolat zástupce? Přijde o všechna práva zástupce, v oddělení zůstane jako člen.')) return;
        try { await postJson('/api/department/deputies', { departmentId: department.id, discordId: card.dataset.dz }, 'DELETE'); showToast('Zástupce odvolán.'); rerenderDepartment(); } catch (error) { alert(error.message); }
      };
    });
    $('#dzAdd')?.addEventListener('click', (event) => {
      const discordId = $('#dzMember').value;
      if (!discordId) { $('#dzMember').focus(); return; }
      save(discordId, $$('[data-new-right]:checked', body).map((input) => input.dataset.newRight), event.currentTarget);
    });
  }

  // ----- "Předpisy oddělení": the department's own rules (same page as Interní předpisy) -----
  async function renderDepartmentRules() {
    const { department } = departmentPageCache;
    const body = deptNodeShell('rules', 'Předpisy oddělení', `Pravidla a postupy oddělení ${escapeHtml(department.name)}. Platí vedle interních předpisů SAMS. Novou verzi musí každý člen oddělení potvrdit.`);
    body.id = 'rulesBody';
    rulesScope = { departmentId: department.id, reload: () => { if (departmentPageCache?.nodeId === 'rules') renderDepartmentRules(); } };
    try {
      await loadRulesInto();
      drawRules();
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
    }
  }

  // ----- "Oznámení": a Chief writes to the members of the department -----
  async function renderDepartmentNews() {
    const { department } = departmentPageCache;
    const body = deptNodeShell('news', 'Oznámení oddělení', deptCan('news')
      ? 'Zpráva jen pro členy oddělení — přijde jim do zvonečku na webu i na Discord. Povinné oznámení musí každý potvrdit a ty vidíš, kdo ještě ne.'
      : 'Zprávy od vedení oddělení.');
    let data;
    try {
      const response = await fetch(`/api/department/announcements?departmentId=${encodeURIComponent(department.id)}`, { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Oznámení se nepodařilo načíst.');
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const { canEdit, announcements } = data;
    const item = (entry) => `<article class="dn-item${entry.active ? '' : ' ended'}">
      <div class="dn-head">
        <span>${entry.requiresAck ? '<span class="dn-chip">Povinné</span>' : ''}${canEdit ? deptLimitedChip(entry.visibleRanks) : ''}${escapeHtml(entry.author || '')} · ${escapeHtml(formatEditDate(entry.createdAt))}</span>
        ${canEdit ? `<span class="dn-tools">
          ${entry.requiresAck && entry.active ? `<button type="button" class="btn ghost small" data-dn-remind="${escapeHtml(entry.id)}">Připomenout</button><button type="button" class="btn ghost small" data-dn-close="${escapeHtml(entry.id)}">Uzavřít</button>` : ''}
          <button type="button" class="btn ghost small danger" data-dn-delete="${escapeHtml(entry.id)}">Smazat</button>
        </span>` : ''}
      </div>
      <p class="dn-text">${escapeHtml(entry.message)}</p>
      ${canEdit && entry.acks ? `<details class="rules-acks"><summary>Potvrdilo <b>${entry.acks.confirmed} z ${entry.acks.total}</b>${entry.acks.pending.length ? ` · čeká ${entry.acks.pending.length}` : ' · všichni ✓'}</summary>${entry.acks.pending.length ? `<ul>${entry.acks.pending.map((person) => `<li>${escapeHtml(person.label)}</li>`).join('')}</ul>` : ''}</details>` : ''}
      ${!canEdit && entry.requiresAck ? (entry.acked ? '<p class="rules-acked">✓ Potvrzeno</p>' : `<button type="button" class="btn primary small" data-dn-ack="${escapeHtml(entry.id)}">Beru na vědomí</button>`) : ''}
      ${canEdit && !entry.active ? `<small class="dn-ended">${entry.closed ? 'Uzavřeno' : 'Platnost skončila'} — členové ho už nevidí.</small>` : ''}
    </article>`;
    body.innerHTML = `
      ${canEdit ? `<form class="dn-form" id="dnForm" onsubmit="return false">
        <label for="dnText"><b>Nové oznámení</b></label>
        <textarea id="dnText" rows="4" maxlength="1000" placeholder="např. Od pondělí platí nový protokol sálu — přečtěte si ho v Předpisech oddělení."></textarea>
        <div class="dn-options">
          <label class="dt-check"><input type="checkbox" id="dnAck"> Povinné — členové musí potvrdit „Beru na vědomí“</label>
          <label class="dn-days" id="dnDaysWrap">Zobrazovat <select id="dnDays">${[3, 7, 14, 30].map((days) => `<option value="${days}"${days === 14 ? ' selected' : ''}>${days} dní</option>`).join('')}</select></label>
        </div>
        ${deptVisibilityHtml(null)}
        <p class="content-editor-error" id="dnError" role="alert" hidden></p>
        <div class="ct-actions"><button type="button" class="btn primary" id="dnSend">Poslat členům oddělení</button></div>
      </form>` : ''}
      <div class="dn-list">${announcements.map(item).join('') || `<div class="empty-card">${canEdit ? 'Zatím žádné oznámení.' : 'Teď tu žádné oznámení není.'}</div>`}</div>`;
    const reload = () => renderDepartmentNews();
    if (canEdit) {
      bindDraft($('#dnText'), `dept-news:${department.id}`);
      attachTextCheck($('#dnText'));
      $('#dnAck').onchange = () => { $('#dnDaysWrap').hidden = $('#dnAck').checked; };
      bindDeptVisibility($('#dnForm'));
      $('#dnSend').onclick = async () => {
        const error = $('#dnError');
        error.hidden = true;
        const requireAck = $('#dnAck').checked;
        let visibleRanks;
        try { visibleRanks = readDeptVisibility($('#dnForm')); } catch (err) { error.textContent = err.message; error.hidden = false; return; }
        const audience = visibleRanks ? `členům s hodností ${visibleRanks.map(deptRankName).join(', ')}` : `všem členům oddělení ${department.name}`;
        if (!confirm(`Poslat ${requireAck ? 'povinné ' : ''}oznámení ${audience}?`)) return;
        $('#dnSend').disabled = true;
        try {
          await postJson('/api/department/announcements', { departmentId: department.id, message: $('#dnText').value, requireAck, days: Number($('#dnDays').value), visibleRanks });
          $('#dnText').value = '';
          $('#dnText').dispatchEvent(new Event('input', { bubbles: true }));
          showToast('Oznámení odesláno.');
          reload();
        } catch (err) { error.textContent = err.message; error.hidden = false; $('#dnSend').disabled = false; }
      };
    }
    const act = (selector, handler) => $$(selector, body).forEach((button) => button.onclick = async () => {
      button.disabled = true;
      try {
        // a handler returns false when the person cancels its confirm()
        if (await handler(button) === false) { button.disabled = false; return; }
        reload();
      } catch (err) { alert(err.message); button.disabled = false; }
    });
    act('[data-dn-remind]', async (button) => { const result = await postJson('/api/department/announcements/remind', { departmentId: department.id, id: button.dataset.dnRemind }); showToast(result.reminded ? `Připomenuto ${czechCount(result.reminded, 'člověku', 'lidem', 'lidem')}.` : 'Všichni už potvrdili.'); });
    act('[data-dn-close]', async (button) => { if (!confirm('Uzavřít oznámení? Členové ho už neuvidí a nebudou ho muset potvrzovat.')) return false; await postJson('/api/department/announcements/close', { departmentId: department.id, id: button.dataset.dnClose }); });
    act('[data-dn-delete]', async (button) => { if (!confirm('Smazat oznámení i s potvrzeními?')) return false; await postJson('/api/department/announcements', { departmentId: department.id, id: button.dataset.dnDelete }, 'DELETE'); });
    act('[data-dn-ack]', async (button) => { await postJson('/api/announcements/ack', { id: button.dataset.dnAck }); showToast('Potvrzeno.'); loadPendingAcks(); });
  }

  // ----- "Postup": the department's checklist of tasks per member -----
  // The Chief keeps the task list (optionally in phases) and ticks tasks off
  // for each member; a member sees only their own progress.
  let deptChecklist = null;
  let deptChecklistOpen = null; // discordId of the expanded member row

  function deptNodeShell(activeId, title, intro) {
    const { department } = departmentPageCache;
    document.title = `${title} · ${department.name} · EMS Internal System`;
    $('#specialView').innerHTML = `
      <div class="dept-node-layout">
        ${departmentTreeNavHtml(activeId)}
        <article class="dept-node dept-extra">
          <p class="dept-crumb"><a href="${departmentHref(null)}">${escapeHtml(department.name)}</a></p>
          <div class="dept-node-head"><h1>${escapeHtml(title)}</h1></div>
          <p class="dept-uniforms-intro">${intro}</p>
          <div id="deptExtraBody"><div class="empty-card">${skeletonHtml()}</div></div>
        </article>
      </div>`;
    return $('#deptExtraBody');
  }

  // Phases in the order the tasks first use them; tasks without a phase stay together.
  function checklistStages(tasks) {
    const stages = [];
    tasks.forEach((task) => {
      let stage = stages.find((item) => item.name === task.stage);
      if (!stage) { stage = { name: task.stage, tasks: [] }; stages.push(stage); }
      stage.tasks.push(task);
    });
    return stages;
  }

  // the tasks that are this member's (a task can be for some ranks / people only)
  function memberTasks(checklist, member) {
    if (!member?.taskIds) return checklist.tasks;
    const mine = new Set(member.taskIds);
    return checklist.tasks.filter((task) => mine.has(task.id));
  }

  // "jen Učeň, Jan Novák" for a task that isn't for everyone
  function taskAssignmentLabel(assignedTo) {
    if (!assignedTo) return '';
    const names = [
      ...(assignedTo.ranks || []).map(deptRankName).filter(Boolean),
      ...(assignedTo.people || []).map((id) => departmentPageCache.members.find((member) => member.discordId === id)?.fullName).filter(Boolean),
    ];
    return `<span class="dept-chip limited">👤 ${names.length ? `jen ${escapeHtml(names.join(', '))}` : 'nikdo'}</span>`;
  }

  function checklistSummary(tasks, done) {
    const total = tasks.length;
    const count = tasks.filter((task) => done[task.id]).length;
    const current = checklistStages(tasks).find((stage) => stage.tasks.some((task) => !done[task.id]));
    return { total, count, pct: total ? Math.round((count / total) * 100) : 0, stage: current ? current.name : '', complete: total > 0 && count === total };
  }

  function checklistProgressHtml(summary) {
    return `<div class="dc-progress" role="img" aria-label="Splněno ${summary.count} z ${summary.total}">
      <span class="dc-bar"><span style="width:${summary.pct}%"></span></span>
      <b>${summary.count}/${summary.total}</b>
    </div>`;
  }

  function checklistListHtml(tasks, done, editable) {
    return checklistStages(tasks).map((stage) => {
      const finished = stage.tasks.filter((task) => done[task.id]).length;
      return `<section class="dc-stage">
        ${stage.name ? `<h3>${escapeHtml(stage.name)}<small>${finished}/${stage.tasks.length}</small></h3>` : ''}
        <ul class="dc-tasks">${stage.tasks.map((task) => {
          const mark = done[task.id];
          const body = `<span class="dc-check" aria-hidden="true">${mark ? '✓' : ''}</span>
            <span class="dc-task-text"><b>${escapeHtml(task.title)}${editable ? ` ${taskAssignmentLabel(task.assignedTo)}` : ''}</b>${task.description ? `<small>${escapeHtml(task.description)}</small>` : ''}
            ${mark ? `<em>Splněno ${escapeHtml(formatEditDate(mark.at))}${mark.by ? ` · potvrdil/a ${escapeHtml(mark.by)}` : ''}${mark.note ? ` · ${escapeHtml(mark.note)}` : ''}</em>` : ''}</span>`;
          return `<li class="dc-task${mark ? ' done' : ''}">${editable
            ? `<button type="button" class="dc-toggle" data-dc-task="${escapeHtml(task.id)}" aria-pressed="${mark ? 'true' : 'false'}">${body}</button>`
            : `<div class="dc-toggle">${body}</div>`}</li>`;
        }).join('')}</ul>
      </section>`;
    }).join('');
  }

  async function renderDepartmentProgress(subId) {
    const { department } = departmentPageCache;
    const canEdit = deptCan('progress');
    const body = deptNodeShell('progress', 'Postup', canEdit
      ? 'Úkoly, které členové oddělení postupně plní. Seznam úkolů upravuješ v záložce Úkoly, splnění potvrzuješ u každého člena.'
      : 'Tvoje úkoly v oddělení. Splnění potvrzuje Chief.');
    try {
      const response = await fetch(`/api/department/checklist?departmentId=${encodeURIComponent(department.id)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Postup se nepodařilo načíst.');
      deptChecklist = result;
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    if (deptChecklist.canManage && subId === 'tasks') drawDepartmentTaskEditor(body);
    else if (deptChecklist.canEdit) drawDepartmentProgressMembers(body);
    else drawDepartmentProgressMine(body);
  }

  function deptProgressTabs(active) {
    return `<div class="admin-subtabs dc-tabs" role="tablist">
      <a role="tab" class="admin-subtab${active === 'members' ? ' active' : ''}" href="${departmentHref('progress')}">Členové</a>
      ${deptChecklist.canManage ? `<a role="tab" class="admin-subtab${active === 'tasks' ? ' active' : ''}" href="${departmentHref('progress')}/tasks">Úkoly (${deptChecklist.tasks.length})</a>` : ''}
    </div>`;
  }

  function drawDepartmentProgressMine(body) {
    const { members } = deptChecklist;
    const me = members[0];
    const tasks = me ? memberTasks(deptChecklist, me) : [];
    if (!tasks.length) { body.innerHTML = '<div class="empty-card">Zatím pro tebe nejsou žádné úkoly.</div>'; return; }
    if (!me) { body.innerHTML = '<div class="empty-card">V tomhle oddělení nejsi veden/a jako člen.</div>'; return; }
    const summary = checklistSummary(tasks, me.done);
    body.innerHTML = `
      <div class="dc-summary">
        ${checklistProgressHtml(summary)}
        <p>${summary.complete ? '🎉 Máš splněné všechny úkoly.' : summary.stage ? `Teď jsi ve fázi <b>${escapeHtml(summary.stage)}</b>.` : `Zbývá ${czechCount(summary.total - summary.count, 'úkol', 'úkoly', 'úkolů')}.`}${deptRanksOn() && deptRankName(departmentPageCache.members.find((member) => member.discordId === me.discordId)?.rankId) ? ` Tvoje hodnost: <b>${escapeHtml(deptRankName(departmentPageCache.members.find((member) => member.discordId === me.discordId)?.rankId))}</b>.` : ''}</p>
      </div>
      ${checklistListHtml(tasks, me.done, false)}`;
  }

  function drawDepartmentProgressMembers(body) {
    const { tasks, members } = deptChecklist;
    if (!tasks.length) {
      body.innerHTML = `${deptProgressTabs('members')}<div class="empty-card">Zatím tu nejsou žádné úkoly. Přidej je v záložce <a href="${departmentHref('progress')}/tasks">Úkoly</a> — třeba rozdělené do fází „1. Nováček“, „2. Samostatný“…</div>`;
      return;
    }
    const people = members.filter((member) => !member.isChief || members.length === 1);
    body.innerHTML = `${deptProgressTabs('members')}
      <div class="dc-members">${people.map((member) => {
        const mine = memberTasks(deptChecklist, member);
        const summary = checklistSummary(mine, member.done);
        const open = deptChecklistOpen === member.discordId;
        return `<div class="dc-member${open ? ' open' : ''}" data-dc-member="${escapeHtml(member.discordId)}">
          <button type="button" class="dc-member-head" aria-expanded="${open}">
            <span class="dc-member-name"><b>${escapeHtml(member.fullName)}</b><small>${escapeHtml(member.callsign)}${deptRanksOn() && deptRankName(departmentPageCache.members.find((item) => item.discordId === member.discordId)?.rankId) ? ` · ${escapeHtml(deptRankName(departmentPageCache.members.find((item) => item.discordId === member.discordId)?.rankId))}` : ''}${summary.complete ? ' · ✔ vše splněno' : summary.stage ? ` · ${escapeHtml(summary.stage)}` : ''}</small></span>
            ${checklistProgressHtml(summary)}
          </button>
          ${open ? `<div class="dc-member-body">${mine.length ? checklistListHtml(mine, member.done, true) : '<p class="dept-widget-empty">Pro tohoto člena teď nejsou žádné úkoly.</p>'}</div>` : ''}
        </div>`;
      }).join('') || '<div class="empty-card">Oddělení zatím nemá žádné členy.</div>'}</div>`;
    $$('.dc-member-head', body).forEach((button) => button.onclick = () => {
      const id = button.closest('[data-dc-member]').dataset.dcMember;
      deptChecklistOpen = deptChecklistOpen === id ? null : id;
      drawDepartmentProgressMembers(body);
    });
    $$('[data-dc-task]', body).forEach((button) => button.onclick = async () => {
      const member = members.find((item) => item.discordId === button.closest('[data-dc-member]').dataset.dcMember);
      const taskId = button.dataset.dcTask;
      const wasDone = Boolean(member.done[taskId]);
      if (wasDone && !confirm('Zrušit splnění tohoto úkolu?')) return;
      button.disabled = true;
      try {
        const result = await postJson('/api/department/checklist/progress', { departmentId: departmentPageCache.department.id, discordId: member.discordId, taskId, done: !wasDone });
        if (result.done) member.done[taskId] = result.done; else delete member.done[taskId];
        const gained = [...(result.granted || []), ...(result.rankGranted ? [`hodnost ${result.rankGranted}`] : [])];
        if (result.rankGranted) {
          const cached = departmentPageCache.members.find((item) => item.discordId === member.discordId);
          const rank = (departmentPageCache.ranks || []).find((item) => item.name === result.rankGranted);
          if (cached && rank) cached.rankId = rank.id;
        }
        if (result.allDone) showToast(`${member.fullName} má splněné všechny úkoly 🎉${gained.length ? ` Získal/a: ${gained.join(', ')}` : ''}`);
        else if (gained.length) showToast(`Fáze splněna — ${member.fullName} získal/a: ${gained.join(', ')}`);
        drawDepartmentProgressMembers(body);
      } catch (error) { alert(error.message); button.disabled = false; }
    });
  }

  let taskAssignCounter = 0;
  function drawDepartmentTaskEditor(body) {
    const tasks = deptChecklist.tasks.map((task) => ({ ...task }));
    const ranks = deptRanksOn() ? (departmentPageCache.ranks || []) : [];
    const people = departmentPageCache.members.filter((member) => !member.isChief);
    // "Pro koho": everyone, or only the ticked ranks and/or people
    const assignHtml = (assignedTo) => {
      taskAssignCounter += 1;
      const name = `dcFor${taskAssignCounter}`;
      const pickedRanks = new Set(assignedTo?.ranks || []);
      const pickedPeople = new Set(assignedTo?.people || []);
      return `<fieldset class="dept-visibility dc-assign">
        <legend>Pro koho</legend>
        <label class="dt-check"><input type="radio" name="${name}" value="all"${assignedTo ? '' : ' checked'}> Všichni členové</label>
        <label class="dt-check"><input type="radio" name="${name}" value="some"${assignedTo ? ' checked' : ''}> Jen vybrané ${ranks.length ? 'hodnosti nebo lidé' : 'lidé'}</label>
        <div class="dc-assign-pick"${assignedTo ? '' : ' hidden'}>
          ${ranks.length ? `<small>Hodnosti</small><div class="dept-visibility-ranks">${ranks.map((rank) => `<label class="dt-check"><input type="checkbox" data-dc-rank value="${escapeHtml(rank.id)}"${pickedRanks.has(rank.id) ? ' checked' : ''}> ${escapeHtml(rank.name)}</label>`).join('')}</div>` : ''}
          <small>Lidé</small><div class="dept-visibility-ranks">${people.map((member) => `<label class="dt-check"><input type="checkbox" data-dc-person value="${escapeHtml(member.discordId)}"${pickedPeople.has(member.discordId) ? ' checked' : ''}> ${escapeHtml(member.fullName)}</label>`).join('') || '<em>Oddělení nemá žádné členy.</em>'}</div>
        </div>
      </fieldset>`;
    };
    const readAssign = (card) => {
      if ($('.dc-assign input[type="radio"]:checked', card)?.value !== 'some') return null;
      return { ranks: $$('[data-dc-rank]:checked', card).map((input) => input.value), people: $$('[data-dc-person]:checked', card).map((input) => input.value) };
    };
    const stages = () => [...new Set($$('.dc-edit-stage', body).map((input) => input.value.trim()).filter(Boolean))];
    const cardHtml = (task, index) => `<li class="qa-card dc-edit-card" data-id="${escapeHtml(task.id || '')}">
      <div class="qa-card-head">
        <b class="qa-card-no">Úkol ${index + 1}</b>
        <div class="qa-card-tools">
          <button type="button" class="btn ghost small" data-dc-up aria-label="Posunout nahoru">↑</button>
          <button type="button" class="btn ghost small" data-dc-down aria-label="Posunout dolů">↓</button>
          <button type="button" class="btn ghost small danger" data-dc-remove>Odebrat</button>
        </div>
      </div>
      <div class="dc-edit-row">
        <label class="qa-field"><span>Fáze <em>(nepovinné)</em></span><input type="text" class="dc-edit-stage" list="dcStageList" maxlength="80" value="${escapeHtml(task.stage || '')}" placeholder="např. 1. Nováček"></label>
        <label class="qa-field"><span>Úkol</span><input type="text" class="dc-edit-title" maxlength="200" value="${escapeHtml(task.title || '')}" placeholder="např. Asistence u 3 operací"></label>
      </div>
      <label class="qa-field"><span>Popis <em>(nepovinné — co přesně má člen předvést)</em></span><textarea class="dc-edit-desc" rows="2" maxlength="1000">${escapeHtml(task.description || '')}</textarea></label>
      ${assignHtml(task.assignedTo)}
    </li>`;
    body.innerHTML = `${deptProgressTabs('tasks')}
      <form class="qa-editor dc-editor" id="dcEditor" onsubmit="return false" data-dirty="0">
        <p class="qa-summary">Úkol může platit pro všechny členy, nebo jen pro vybrané ${deptRanksOn() ? 'hodnosti nebo lidi' : 'lidi'} („Pro koho“). Úkoly se stejnou <b>fází</b> (např. „1. Nováček“, „2. Samostatný“) se seskupí a člen vidí, ve které fázi je. Když úkol odebereš, zmizí i jeho splnění u lidí; přejmenování splnění zachová.</p>
        <datalist id="dcStageList"></datalist>
        <ol class="qa-cards" id="dcCards">${tasks.map(cardHtml).join('')}</ol>
        <button type="button" class="qa-add" id="dcAdd">+ Přidat úkol</button>
        <div class="qa-savebar">
          <span class="qa-status" id="dcStatus" role="status"></span>
          <button type="button" class="btn primary" id="dcSave">Uložit úkoly</button>
        </div>
      </form>`;
    const form = $('#dcEditor');
    const list = $('#dcCards');
    const refresh = () => {
      const cards = $$('.dc-edit-card', list);
      cards.forEach((card, index) => {
        $('.qa-card-no', card).textContent = `Úkol ${index + 1}`;
        $('[data-dc-up]', card).disabled = index === 0;
        $('[data-dc-down]', card).disabled = index === cards.length - 1;
      });
      $('#dcStageList').innerHTML = stages().map((stage) => `<option value="${escapeHtml(stage)}"></option>`).join('');
      const dirty = form.dataset.dirty === '1';
      $('#dcStatus').className = `qa-status${dirty ? ' dirty' : ''}`;
      const named = cards.filter((card) => $('.dc-edit-title', card).value.trim()).length;
      $('#dcStatus').textContent = dirty ? 'Neuložené změny' : named ? `Uloženo · ${czechCount(named, 'úkol', 'úkoly', 'úkolů')}` : 'Zatím žádné úkoly';
      $('#dcSave').disabled = !dirty;
    };
    form.addEventListener('input', () => { form.dataset.dirty = '1'; refresh(); });
    form.addEventListener('change', (event) => {
      const box = event.target.closest('.dc-assign');
      if (box) $('.dc-assign-pick', box).hidden = $('input[type="radio"]:checked', box)?.value !== 'some';
      form.dataset.dirty = '1';
      refresh();
    });
    list.addEventListener('click', (event) => {
      const card = event.target.closest('.dc-edit-card');
      if (!card) return;
      if (event.target.closest('[data-dc-up]') && card.previousElementSibling) list.insertBefore(card, card.previousElementSibling);
      else if (event.target.closest('[data-dc-down]') && card.nextElementSibling) list.insertBefore(card.nextElementSibling, card);
      else if (event.target.closest('[data-dc-remove]')) {
        const saved = Boolean(card.dataset.id);
        if (saved && !confirm('Smazat úkol? Zmizí i jeho splnění u všech členů. Smaže se hned (spolu s ostatními úpravami v seznamu).')) return;
        card.remove();
        form.dataset.dirty = '1';
        refresh();
        // a saved task is deleted right away — no extra "Uložit" needed
        if (saved) save('Úkol smazán.');
        return;
      } else return;
      form.dataset.dirty = '1';
      refresh();
    });
    $('#dcAdd').onclick = () => {
      const last = $$('.dc-edit-stage', list).at(-1)?.value || '';
      list.insertAdjacentHTML('beforeend', cardHtml({ stage: last }, $$('.dc-edit-card', list).length));
      form.dataset.dirty = '1';
      refresh();
      $('.dc-edit-title', list.lastElementChild).focus();
    };
    const save = async (message = 'Úkoly uloženy.') => {
      const payload = $$('.dc-edit-card', list).map((card) => ({ id: card.dataset.id || undefined, stage: $('.dc-edit-stage', card).value, title: $('.dc-edit-title', card).value, description: $('.dc-edit-desc', card).value, assignedTo: readAssign(card) }));
      if (payload.some((task) => !task.title.trim() && (task.stage.trim() || task.description.trim()))) {
        $('#dcStatus').className = 'qa-status warn';
        $('#dcStatus').textContent = 'Každý úkol potřebuje název.';
        return;
      }
      if (payload.some((task) => task.title.trim() && task.assignedTo && !task.assignedTo.ranks.length && !task.assignedTo.people.length)) {
        $('#dcStatus').className = 'qa-status warn';
        $('#dcStatus').textContent = 'U úkolu „jen vybraní“ zaškrtni aspoň jednu hodnost nebo člověka.';
        return;
      }
      $('#dcSave').disabled = true;
      try {
        const result = await postJson('/api/department/checklist/tasks', { departmentId: departmentPageCache.department.id, tasks: payload });
        deptChecklist = await fetchJson(`/api/department/checklist?departmentId=${encodeURIComponent(departmentPageCache.department.id)}`).catch(() => ({ ...deptChecklist, tasks: result.tasks }));
        showToast(message);
        drawDepartmentTaskEditor(body);
      } catch (error) {
        $('#dcStatus').className = 'qa-status warn';
        $('#dcStatus').textContent = error.message;
        $('#dcSave').disabled = false;
      }
    };
    $('#dcSave').onclick = () => save();
    // an empty list starts with one blank card — that alone isn't an unsaved change
    if (!tasks.length) { $('#dcAdd').click(); form.dataset.dirty = '0'; }
    refresh();
  }

  // ----- "Testy": the department's own questions and tests (Chief only) -----
  let deptTests = null;

  async function renderDepartmentTests(subId) {
    const { department } = departmentPageCache;
    const body = deptNodeShell('tests', 'Testy oddělení', 'Vlastní otázky oddělení a testy, které zadáváš jeho členům. Člen test najde v „Moje testy“, ohodnotíš ho tady.');
    try {
      const [questions, tests] = await Promise.all([
        fetch(`/api/department/questions?departmentId=${encodeURIComponent(department.id)}`, { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()),
        fetch(`/api/department/tests?departmentId=${encodeURIComponent(department.id)}`, { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()),
      ]);
      if (!questions.ok) throw new Error(questions.error || 'Testy se nepodařilo načíst.');
      deptTests = { sections: questions.sections, banks: questions.banks, tests: tests.tests || [] };
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const tab = ['questions', 'assign'].includes(subId) ? subId : 'list';
    const tabs = `<div class="admin-subtabs dc-tabs" role="tablist">
      <a role="tab" class="admin-subtab${tab === 'list' ? ' active' : ''}" href="${departmentHref('tests')}">Zadané testy (${deptTests.tests.length})</a>
      <a role="tab" class="admin-subtab${tab === 'assign' ? ' active' : ''}" href="${departmentHref('tests')}/assign">Zadat test</a>
      <a role="tab" class="admin-subtab${tab === 'questions' ? ' active' : ''}" href="${departmentHref('tests')}/questions">Otázky (${deptTests.sections.length})</a>
    </div>`;
    const host = document.createElement('div');
    body.innerHTML = tabs;
    body.append(host);
    if (tab === 'questions') drawDepartmentQuestionSections(host);
    else if (tab === 'assign') drawDepartmentTestAssign(host);
    else drawDepartmentTestList(host);
  }

  function drawDepartmentTestList(host) {
    const { tests } = deptTests;
    const label = (test) => test.status === 'in_progress' ? ['Píše test', 'pending'] : test.status === 'cancelled' ? ['Zrušeno', 'rejected']
      : test.grade === 'passed' ? ['Prošel/a', 'approved'] : test.grade === 'failed' ? ['Neprošel/a', 'rejected'] : ['Čeká na ohodnocení', 'pending'];
    host.innerHTML = tests.length ? `<div class="dt-list">${tests.map((test) => {
      const [text, cls] = label(test);
      return `<button type="button" class="dt-row" data-dt-open="${escapeHtml(test.id)}" data-dt-user="${escapeHtml(test.discordId)}">
        <span class="dt-main"><b>${escapeHtml(test.userName || test.discordId)}</b><small>${escapeHtml(formatEditDate(test.assignedAt))} · ${czechCount(test.questionCount, 'otázka', 'otázky', 'otázek')}${test.status === 'submitted' && test.correct ? ` · ${test.correct} správně` : ''}</small></span>
        <span class="promo-status ${cls}">${text}</span>
      </button>`;
    }).join('')}</div>` : `<div class="empty-card">Zatím žádný test. Nejdřív přidej otázky a pak test zadej v záložce <a href="${departmentHref('tests')}/assign">Zadat test</a>.</div>`;
    $$('[data-dt-open]', host).forEach((button) => button.onclick = () => {
      testDetailOnChange = () => { testDetailOnChange = null; if (departmentPageCache?.nodeId === 'tests') renderDepartmentTests(departmentPageCache.subId); };
      openTestDetail(button.dataset.dtUser, button.dataset.dtOpen);
    });
  }

  function drawDepartmentQuestionSections(host) {
    const { sections, banks } = deptTests;
    const departmentId = departmentPageCache.department.id;
    host.innerHTML = `
      <div class="qa-toolbar"><button type="button" class="btn primary" id="dqNew">+ Nová sekce otázek</button></div>
      ${sections.length ? `<div class="qa-rows dq-rows">${sections.map((section) => {
        const count = (banks[section.id] || []).length;
        return `<div class="qa-row${count < QUESTION_MIN ? ' short' : ''}">
          <button type="button" class="qa-row-main" data-dq-edit="${escapeHtml(section.id)}"><b>${escapeHtml(section.title)}</b><small>${escapeHtml(questionCountLabel(count))}${count < QUESTION_MIN ? ` · do testu potřeba aspoň ${QUESTION_MIN}` : ''}</small></button>
          <span class="qa-count${count < QUESTION_MIN ? ' warn' : ''}">${count}</span>
          <span class="qa-go" aria-hidden="true">Upravit ›</span>
          <details class="row-menu qa-menu"><summary class="btn ghost small" aria-label="Možnosti sekce">⋯</summary><div class="row-menu-list">
            <button type="button" data-dq-rename="${escapeHtml(section.id)}">Přejmenovat</button>
            <button type="button" class="danger" data-dq-delete="${escapeHtml(section.id)}">Smazat sekci</button>
          </div></details>
        </div>`;
      }).join('')}</div>` : '<div class="empty-card">Oddělení zatím nemá žádné otázky. Začni novou sekcí — třeba „Sterilita a sál“ nebo „Anestezie“.</div>'}`;
    const reload = () => renderDepartmentTests('questions');
    $('#dqNew').onclick = async () => {
      const title = prompt('Název nové sekce otázek:');
      if (!title?.trim()) return;
      try {
        const result = await postJson('/api/department/question-sections', { departmentId, title });
        deptTests.sections.push(result.section);
        openDepartmentQuestionEditor(host, result.section, true);
      } catch (error) { alert(error.message); }
    };
    $$('[data-dq-edit]', host).forEach((button) => button.onclick = () => openDepartmentQuestionEditor(host, sections.find((item) => item.id === button.dataset.dqEdit)));
    $$('[data-dq-rename]', host).forEach((button) => button.onclick = async () => {
      const section = sections.find((item) => item.id === button.dataset.dqRename);
      const title = prompt('Nový název sekce:', section.title);
      if (!title?.trim() || title === section.title) return;
      try { await postJson('/api/department/question-sections', { departmentId, id: section.id, title }); reload(); } catch (error) { alert(error.message); }
    });
    $$('[data-dq-delete]', host).forEach((button) => button.onclick = async () => {
      const section = sections.find((item) => item.id === button.dataset.dqDelete);
      if (!confirm(`Smazat sekci „${section.title}“ i s otázkami? Už napsané testy zůstanou.`)) return;
      try { await postJson('/api/department/question-sections', { departmentId, id: section.id }, 'DELETE'); showToast('Sekce smazána.'); reload(); } catch (error) { alert(error.message); }
    });
  }

  function openDepartmentQuestionEditor(host, section, fresh = false) {
    const { department } = departmentPageCache;
    drawQuestionEditor(host, {
      backLabel: 'Otázky oddělení',
      crumb: `${escapeHtml(department.name)} · test oddělení`,
      title: section.title,
      custom: false,
      max: Infinity,
      answerHint: 'uvidíš ji při hodnocení testu, člen v testu ne',
      intro: `Otázky jen pro testy oddělení ${escapeHtml(department.name)}. Sekce potřebuje aspoň ${QUESTION_MIN} otázky, počet není omezený.`,
      questions: deptTests.banks[section.id] || [],
      fresh,
      back: () => renderDepartmentTests('questions'),
      save: async (questions) => {
        const result = await postJson('/api/department/questions', { departmentId: department.id, topicId: section.id, questions });
        deptTests.banks[section.id] = result.questions;
        return result.questions;
      },
    });
  }

  function drawDepartmentTestAssign(host) {
    const { sections, banks } = deptTests;
    const { members, department } = departmentPageCache;
    const usable = sections.filter((section) => (banks[section.id] || []).length >= QUESTION_MIN);
    if (!usable.length) {
      host.innerHTML = `<div class="empty-card">Nejdřív přidej otázky — aspoň jedna sekce potřebuje ${QUESTION_MIN} otázky. <a href="${departmentHref('tests')}/questions">Otázky oddělení</a></div>`;
      return;
    }
    host.innerHTML = `<form class="dt-assign" id="dtAssign" onsubmit="return false">
      <fieldset><legend>Komu</legend>
        <label class="dt-check dt-all"><input type="checkbox" id="dtAllMembers"> Všichni členové</label>
        ${deptRanksOn() && (departmentPageCache.ranks || []).some((rank) => members.some((member) => member.rankId === rank.id)) ? `<div class="dt-rank-pick"><small>Vybrat podle hodnosti:</small>${departmentPageCache.ranks.filter((rank) => members.some((member) => member.rankId === rank.id)).map((rank) => `<button type="button" class="btn ghost small" data-dt-rank="${escapeHtml(rank.id)}">${escapeHtml(rank.name)}</button>`).join('')}</div>` : ''}
        <div class="dt-checks">${members.map((member) => `<label class="dt-check"><input type="checkbox" name="dtMember" value="${escapeHtml(member.discordId)}" data-rank="${escapeHtml(member.rankId || '')}"> ${escapeHtml(member.fullName)} <small>${escapeHtml(member.callsign)}${member.isChief ? ' · Chief' : ''}${deptRankName(member.rankId) && deptRanksOn() ? ` · ${escapeHtml(deptRankName(member.rankId))}` : ''}</small></label>`).join('')}</div>
      </fieldset>
      <fieldset><legend>Z jakých otázek</legend>
        <div class="dt-checks">${usable.map((section) => `<label class="dt-check"><input type="checkbox" name="dtSection" value="${escapeHtml(section.id)}" data-count="${(banks[section.id] || []).length}" checked> ${escapeHtml(section.title)} <small>${czechCount((banks[section.id] || []).length, 'otázka', 'otázky', 'otázek')}</small></label>`).join('')}</div>
      </fieldset>
      <label class="dt-count">Počet otázek v testu <input type="number" id="dtCount" min="1" max="50" value="10"> <small id="dtPool"></small></label>
      <p class="content-editor-error" id="dtError" role="alert" hidden></p>
      <div class="ct-actions"><button type="button" class="btn primary" id="dtSend">Zadat test</button></div>
    </form>`;
    const form = $('#dtAssign');
    const pool = () => $$('[name="dtSection"]:checked', form).reduce((sum, input) => sum + Number(input.dataset.count), 0);
    const refresh = () => {
      const people = $$('[name="dtMember"]:checked', form).length;
      $('#dtPool').textContent = `z ${czechCount(pool(), 'dostupné otázky', 'dostupných otázek', 'dostupných otázek')}`;
      $('#dtSend').textContent = people ? `Zadat test (${czechCount(people, 'člověk', 'lidé', 'lidí')})` : 'Zadat test';
      $('#dtAllMembers').checked = people === members.length && people > 0;
    };
    form.addEventListener('change', refresh);
    $('#dtAllMembers').onchange = (event) => { $$('[name="dtMember"]', form).forEach((input) => { input.checked = event.target.checked; }); refresh(); };
    $$('[data-dt-rank]', form).forEach((button) => button.onclick = () => {
      $$('[name="dtMember"]', form).forEach((input) => { if (input.dataset.rank === button.dataset.dtRank) input.checked = true; });
      refresh();
    });
    $('#dtSend').onclick = async () => {
      const error = $('#dtError');
      error.hidden = true;
      const discordIds = $$('[name="dtMember"]:checked', form).map((input) => input.value);
      const sectionIds = $$('[name="dtSection"]:checked', form).map((input) => input.value);
      const count = Number($('#dtCount').value) || 10;
      if (!discordIds.length || !sectionIds.length) { error.textContent = 'Vyber lidi i aspoň jednu sekci otázek.'; error.hidden = false; return; }
      if (!confirm(`Zadat test o ${czechCount(count, 'otázce', 'otázkách', 'otázkách')} ${czechCount(discordIds.length, 'člověku', 'lidem', 'lidem')}? Během psaní se jim zbytek webu zamkne.`)) return;
      $('#dtSend').disabled = true;
      try {
        const result = await postJson('/api/department/tests', { departmentId: department.id, discordIds, sectionIds, count });
        showToast(result.assigned.length ? `Test zadán: ${result.assigned.length}×` : 'Nikomu nezadáno.');
        if (result.skipped.length) alert(`Tito lidé už mají rozepsaný jiný test, nový dostanou až po něm:\n${result.skipped.join('\n')}`);
        location.hash = departmentHref('tests').slice(1);
      } catch (err) { error.textContent = err.message; error.hidden = false; $('#dtSend').disabled = false; }
    };
    refresh();
  }

  // ----- section / page view with the tree on the side -----
  // The department menu lives in the site sidebar now (department mode), so the
  // pages don't draw their own tree any more.
  function departmentTreeNavHtml() { return ''; }

  function renderDepartmentNode(node) {
    const { department, canEdit } = departmentPageCache;
    const isSection = !node.parentId;
    const section = isSection ? null : departmentPageCache.sections.find((item) => item.id === node.parentId);
    const pages = isSection ? departmentPages().filter((page) => page.parentId === node.id) : [];
    document.title = `${node.title} · ${department.name} · EMS Internal System`;
    const attachments = node.attachments || [];

    const actions = canEdit ? `<div class="dept-section-actions">
      <button type="button" class="edit-btn" id="deptNodeEditBtn">${icon('note')}Upravit</button>
      ${isSection ? `<button type="button" class="edit-btn" id="deptAddPageBtn">${icon('plus')}Stránka</button>` : ''}
      <button type="button" class="btn ghost small danger" id="deptNodeDeleteBtn">Smazat</button>
    </div>` : '';

    const bodyHtml = isSection
      ? `${node.content ? `<div class="dept-section-body">${markdownToHtml(node.content, `dept-${node.id}`)}</div>` : ''}
        <div class="dept-page-list">
          ${pages.map((page) => `<a class="dept-page-link" href="${departmentHref(page.id)}"><b>${escapeHtml(page.title)} ${deptLimitedChip(page.visibleRanks)}</b><small>${escapeHtml(stripMarkdown(page.content || '').slice(0, 140))}</small></a>`).join('')
            || `<div class="empty-card">${canEdit ? 'Sekce zatím nemá žádnou stránku — přidej první přes „Stránka“.' : 'Zatím tu nic není.'}</div>`}
        </div>`
      : `<div class="dept-section-body">${markdownToHtml(node.content, `dept-${node.id}`)}</div>
        ${(attachments.length || canEdit) ? `<div class="dept-section-attachments">
          ${attachments.map((attachment) => departmentAttachmentHtml(attachment, canEdit)).join('')}
          ${canEdit ? `<label class="dept-attachment-add">
            <input type="file" class="dept-attachment-input" data-dept-attachment-upload="${escapeHtml(node.id)}" accept="image/png,image/jpeg,image/webp,image/gif,application/pdf" hidden>
            <span>+ Příloha</span>
          </label>` : ''}
        </div>` : ''}
        ${node.updatedAt ? `<small class="dept-node-meta">Upraveno ${escapeHtml(formatEditDate(node.updatedAt))}${node.updatedBy ? ` · ${escapeHtml(node.updatedBy)}` : ''}</small>` : ''}`;

    $('#specialView').innerHTML = `
      <div class="dept-node-layout">
        ${departmentTreeNavHtml(node.id)}
        <article class="dept-node" data-node-id="${escapeHtml(node.id)}">
          <p class="dept-crumb"><a href="${departmentHref(null)}">${escapeHtml(department.name)}</a>${section ? ` › <a href="${departmentHref(section.id)}">${escapeHtml(section.title)}</a>` : ''}</p>
          <div class="dept-node-head">
            <h1>${escapeHtml(node.title)}</h1>
            ${deptLimitedChip(node.visibleRanks)}
            ${actions}
          </div>
          <div id="deptEditorPanel"></div>
          <div class="dept-node-body">${bodyHtml}</div>
        </article>
      </div>`;

    $$('[data-dept-attachment-upload]').forEach((input) => input.onchange = () => uploadDepartmentAttachment(input));
    $$('[data-dept-attachment-delete]').forEach((button) => button.onclick = () => deleteDepartmentAttachmentFor(button.dataset.deptAttachmentDelete));
    if (!canEdit) return;
    $('#deptNodeEditBtn').onclick = () => openDepartmentNodeEditor({ kind: isSection ? 'section' : 'page', node });
    $('#deptNodeDeleteBtn').onclick = () => deleteDepartmentNode(node, pages.length);
    if (isSection) $('#deptAddPageBtn').onclick = () => openDepartmentNodeEditor({ kind: 'page', parentId: node.id });
  }

  function departmentAttachmentHtml(attachment, canEdit) {
    const url = `/api/department/sections/attachments?id=${encodeURIComponent(attachment.id)}`;
    const isImage = attachment.contentType.startsWith('image/');
    return `<div class="dept-attachment" data-attachment-id="${escapeHtml(attachment.id)}">
      <a class="dept-attachment-link" href="${url}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(attachment.filename)}">
        ${isImage
          ? `<img src="${url}" alt="${escapeHtml(attachment.filename)}" loading="lazy">`
          : `<span class="dept-attachment-file">${icon('note')}<span>${escapeHtml(attachment.filename)}</span></span>`}
      </a>
      ${canEdit ? `<button type="button" class="dept-attachment-remove" data-dept-attachment-delete="${escapeHtml(attachment.id)}" aria-label="Smazat přílohu ${escapeHtml(attachment.filename)}">×</button>` : ''}
    </div>`;
  }

  async function uploadDepartmentAttachment(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const sectionId = input.dataset.deptAttachmentUpload;
    if (file.size > 5 * 1024 * 1024) { alert('Soubor je moc velký (max 5 MB).'); input.value = ''; return; }
    const formData = new FormData();
    formData.append('departmentId', departmentPageCache.id);
    formData.append('sectionId', sectionId);
    formData.append('file', file);
    input.disabled = true;
    try {
      const response = await fetch('/api/department/sections/attachments', {
        method: 'POST',
        credentials: 'same-origin',
        body: formData,
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nahrání se nepovedlo.');
      await rerenderDepartment();
    } catch (error) {
      alert(error.message || 'Nahrání se nepovedlo.');
      input.disabled = false;
      input.value = '';
    }
  }

  async function deleteDepartmentAttachmentFor(id) {
    if (!confirm('Smazat tuhle přílohu? Nejde to vzít zpátky.')) return;
    try {
      const response = await fetch('/api/department/sections/attachments', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Smazání se nepovedlo.');
      await rerenderDepartment();
    } catch (error) {
      alert(error.message || 'Smazání se nepovedlo.');
    }
  }

  async function toggleDepartmentLogs() {
    const box = $('#departmentLogsPanel');
    if (!box) return;
    if (!box.hidden) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = skeletonHtml(2);
    try {
      const response = await fetch(`/api/department/logs?departmentId=${encodeURIComponent(departmentPageCache.id)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst logy.');
      if (!result.entries.length) { box.innerHTML = '<p class="edit-note">Zatím žádné úpravy sekcí.</p>'; return; }
      box.innerHTML = `<ul class="dept-page-logs-list">${result.entries.map((entry) => `
        <li>
          <div><b>${escapeHtml(entry.title)}</b><small>${escapeHtml(formatEditDate(entry.at))}${entry.by ? ` · ${escapeHtml(entry.by)}` : ''}</small></div>
          <p>${escapeHtml(entry.content.slice(0, 200))}${entry.content.length > 200 ? '…' : ''}</p>
        </li>`).join('')}</ul>`;
    } catch (error) {
      box.innerHTML = `<p class="content-editor-error">${escapeHtml(error.message || 'Nepodařilo se načíst logy.')}</p>`;
    }
  }

  // One editor for both levels: a section (title + optional intro text) or a page (title + text).
  const DEPARTMENT_SECTION_MAX_CHARS = 100000;

  function openDepartmentNodeEditor({ kind, node = null, parentId = null }) {
    if ($('.content-editor')) return;
    const anchor = $('#deptEditorPanel');
    if (!anchor) return;
    const isSection = kind === 'section';
    const heading = node ? (isSection ? 'Úprava sekce' : 'Úprava stránky') : (isSection ? 'Nová sekce' : `Nová stránka v sekci „${departmentSectionTitle(parentId)}“`);

    const editor = document.createElement('div');
    editor.className = 'content-editor dept-section-editor';
    editor.innerHTML = `
      <div class="content-editor-head">
        <b>${escapeHtml(heading)}</b>
      </div>
      <input type="text" class="content-editor-title" placeholder="${isSection ? 'Název sekce, např. Protokoly' : 'Název stránky, např. STEMI'}" value="${node ? escapeHtml(node.title) : ''}" maxlength="100">
      <textarea class="content-editor-text" spellcheck="true" lang="cs" aria-label="${isSection ? 'Úvodní text sekce' : 'Text stránky'}" placeholder="${isSection ? 'Úvodní text sekce (nepovinné) — zobrazí se nad seznamem stránek.' : ''}"></textarea>
      <small class="dept-char-count" aria-live="polite"></small>
      <div class="content-editor-preview" hidden></div>
      ${deptVisibilityHtml(node ? node.visibleRanks : null)}
      <p class="content-editor-error" role="alert" hidden></p>
      <div class="content-editor-actions">
        <button class="btn primary small" type="button" data-ce="save">Uložit</button>
        <button class="btn ghost small" type="button" data-ce="preview">Náhled</button>
        <button class="btn ghost small" type="button" data-ce="cancel">Zrušit</button>
      </div>`;
    anchor.appendChild(editor);
    const body = $('.dept-node-body');
    if (node && body) body.hidden = true;

    const titleInput = $('.content-editor-title', editor);
    const textarea = $('.content-editor-text', editor);
    const preview = $('.content-editor-preview', editor);
    const errorBox = $('.content-editor-error', editor);
    const buttons = $$('[data-ce]', editor);
    textarea.value = node ? node.content : '';
    enhanceMarkdownEditor(editor);
    bindDeptVisibility(editor);
    const autosize = () => { textarea.style.height = 'auto'; textarea.style.height = `${Math.min(textarea.scrollHeight + 4, Math.round(window.innerHeight * 0.7))}px`; };
    autosize();
    textarea.addEventListener('input', autosize);
    const counter = $('.dept-char-count', editor);
    const countChars = () => {
      const length = textarea.value.trim().length;
      counter.textContent = `${length.toLocaleString('cs-CZ')} / ${DEPARTMENT_SECTION_MAX_CHARS.toLocaleString('cs-CZ')} znaků`;
      counter.classList.toggle('over', length > DEPARTMENT_SECTION_MAX_CHARS);
    };
    countChars();
    textarea.addEventListener('input', countChars);
    titleInput.focus();

    const setBusy = (busy) => buttons.forEach((button) => { button.disabled = busy; });
    const showError = (text) => { errorBox.textContent = text; errorBox.hidden = !text; };
    const close = () => { editor.remove(); if (body) body.hidden = false; };

    $('[data-ce="save"]', editor).onclick = async () => {
      showError('');
      const title = titleInput.value.trim();
      const content = textarea.value.trim();
      if (!title) { showError(isSection ? 'Vyplň název sekce.' : 'Vyplň název stránky.'); return; }
      if (content.length > DEPARTMENT_SECTION_MAX_CHARS) { showError(`Text je moc dlouhý (${content.length.toLocaleString('cs-CZ')} znaků, nejvýš ${DEPARTMENT_SECTION_MAX_CHARS.toLocaleString('cs-CZ')}). Rozděl ho na víc stránek.`); return; }
      let visibleRanks;
      try { visibleRanks = readDeptVisibility(editor); } catch (error) { showError(error.message); return; }
      setBusy(true);
      try {
        const response = await fetch('/api/department/sections', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ departmentId: departmentPageCache.id, id: node?.id, parentId: node ? undefined : (parentId || undefined), title, content, visibleRanks }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Uložení se nepovedlo.');
        editor.remove();
        const target = departmentHref(result.id);
        if (location.hash === target) await rerenderDepartment();
        else location.hash = target;
      } catch (error) {
        showError(error.message);
        setBusy(false);
      }
    };
    $('[data-ce="cancel"]', editor).onclick = () => {
      const dirty = node ? (titleInput.value.trim() !== node.title || textarea.value.trim() !== (node.content || '').trim()) : (titleInput.value.trim() || textarea.value.trim());
      if (dirty && !confirm('Zahodit neuložené změny?')) return;
      close();
    };
    $('[data-ce="preview"]', editor).onclick = () => {
      preview.hidden = !preview.hidden;
      if (!preview.hidden) preview.innerHTML = markdownToHtml(textarea.value, 'dept-preview');
    };
    textarea.addEventListener('input', () => { if (!preview.hidden) preview.innerHTML = markdownToHtml(textarea.value, 'dept-preview'); });
  }

  async function deleteDepartmentNode(node, pageCount) {
    const question = node.parentId
      ? `Smazat stránku „${node.title}“ i s jejími přílohami? Nejde to vzít zpátky.`
      : `Smazat sekci „${node.title}“${pageCount ? ` včetně ${czechCount(pageCount, 'stránky', 'stránek', 'stránek')} a jejich příloh` : ''}? Nejde to vzít zpátky.`;
    if (!confirm(question)) return;
    try {
      const response = await fetch('/api/department/sections', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ departmentId: departmentPageCache.id, id: node.id }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Smazání se nepovedlo.');
      location.hash = departmentHref(node.parentId || null);
    } catch (error) {
      alert(error.message || 'Smazání se nepovedlo.');
    }
  }

  // Chief picks widgets (on/off + order), the announcement and pinned pages.
  function openDepartmentSettings() {
    if ($('.content-editor')) return;
    const anchor = $('#deptEditorPanel');
    if (!anchor) return;
    const { department } = departmentPageCache;
    const enabled = new Set(department.widgets);
    let order = [...department.widgets, ...DEPARTMENT_WIDGETS.map((widget) => widget.key).filter((key) => !enabled.has(key))];
    const pinned = new Set(department.pinned);

    const editor = document.createElement('div');
    editor.className = 'content-editor dept-settings-editor';
    editor.innerHTML = `
      <div class="content-editor-head"><b>Hlavní strana oddělení</b><span>Nastavení platí pro všechny členy oddělení.</span></div>
      <fieldset class="dept-settings-group">
        <legend>Logo oddělení</legend>
        <div class="dept-logo-row">
          <span id="deptLogoPreview">${departmentMarkHtml(department, 'dh-mark')}</span>
          <div class="dept-logo-actions">
            <label class="btn ghost small">Nahrát obrázek<input type="file" id="deptLogoFile" accept="image/png,image/jpeg,image/webp,image/gif" hidden></label>
            <button type="button" class="btn ghost small danger" id="deptLogoRemove"${department.logoUrl ? '' : ' hidden'}>Odebrat logo</button>
            <small>Obrázek se ořízne na čtverec. Bez loga se ukazují počáteční písmena názvu. Logo se uloží hned.</small>
          </div>
        </div>
      </fieldset>
      <fieldset class="dept-settings-group">
        <legend>Widgety — zaškrtni, co se má zobrazit, a šipkami urči pořadí</legend>
        <ol class="dept-widget-picker" id="deptWidgetPicker"></ol>
      </fieldset>
      <fieldset class="dept-settings-group">
        <legend>Oznámení oddělení</legend>
        <textarea class="content-editor-text dept-announcement-input" id="deptAnnouncementInput" maxlength="500" placeholder="Např. Od pondělí platí nový postup u STEMI — viz Protokoly.">${escapeHtml(department.announcement)}</textarea>
      </fieldset>
      <fieldset class="dept-settings-group">
        <legend>Oblečení</legend>
        <label class="dept-uniforms-toggle"><input type="checkbox" id="deptUniformsEnabled"${department.uniformsEnabled ? ' checked' : ''}> Zobrazit sekci „Oblečení“ s uniformami oddělení</label>
      </fieldset>
      <fieldset class="dept-settings-group">
        <legend>Hodnosti</legend>
        <label class="dept-uniforms-toggle"><input type="checkbox" id="deptRanksEnabled"${department.ranksEnabled ? ' checked' : ''}> Používat hodnosti v oddělení (např. Učeň, Junior…). U sekcí, formulářů, oznámení a předpisů pak jde vybrat, které hodnosti je uvidí. Hodnosti se ukazují jen uvnitř oddělení a nedávají žádná práva.</label>
      </fieldset>
      ${state.isAdmin ? `<fieldset class="dept-settings-group">
        <legend>Záznamy o úmrtí</legend>
        <label class="dept-uniforms-toggle"><input type="checkbox" id="deptCoronerEnabled"${department.coronerEnabled ? ' checked' : ''}> Zobrazit sekci „Záznamy o úmrtí“ (pitevní zprávy koronerů — vidí je jen členové tohoto oddělení a admini; zapnout může jen admin)</label>
      </fieldset>` : ''}
      <fieldset class="dept-settings-group">
        <legend>Rychlé odkazy — připnuté stránky (nejvýš 8)</legend>
        ${departmentTree().filter((section) => section.pages.length).map((section) => `<div class="dept-pin-group"><b>${escapeHtml(section.title)}</b>
          ${section.pages.map((page) => `<label><input type="checkbox" value="${escapeHtml(page.id)}"${pinned.has(page.id) ? ' checked' : ''}> ${escapeHtml(page.title)}</label>`).join('')}
        </div>`).join('') || '<p class="dept-widget-empty">Oddělení zatím nemá žádné stránky.</p>'}
      </fieldset>
      <p class="content-editor-error" role="alert" hidden></p>
      <div class="content-editor-actions">
        <button class="btn primary small" type="button" data-ce="save">Uložit</button>
        <button class="btn ghost small" type="button" data-ce="cancel">Zrušit</button>
      </div>`;
    anchor.appendChild(editor);
    enhanceMarkdownEditor(editor, '#deptAnnouncementInput', { compact: true });

    const refreshLogo = () => {
      $('#deptLogoPreview', editor).innerHTML = departmentMarkHtml(department, 'dh-mark');
      $('#deptLogoRemove', editor).hidden = !department.logoUrl;
      const hero = $('.dh-hero .dh-mark');
      if (hero) hero.outerHTML = departmentMarkHtml(department, 'dh-mark');
      renderDepartmentSidebar();
    };
    $('#deptLogoFile', editor).onchange = async (event) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      try {
        const blob = await departmentLogoBlob(file);
        const form = new FormData();
        form.append('departmentId', department.id);
        form.append('file', blob, blob.type === 'image/webp' ? 'logo.webp' : 'logo.png');
        const response = await fetch('/api/department/logo', { method: 'POST', credentials: 'same-origin', body: form });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Logo se nepodařilo nahrát.');
        department.logoUrl = result.logoUrl;
        refreshLogo();
        showToast('Logo uloženo.');
      } catch (error) { alert(error.message); }
    };
    $('#deptLogoRemove', editor).onclick = async () => {
      if (!confirm('Odebrat logo? Místo něj se zase ukážou počáteční písmena.')) return;
      try {
        await postJson('/api/department/logo', { departmentId: department.id }, 'DELETE');
        department.logoUrl = '';
        refreshLogo();
        showToast('Logo odebráno.');
      } catch (error) { alert(error.message); }
    };

    const picker = $('#deptWidgetPicker', editor);
    const renderPicker = () => {
      picker.innerHTML = order.map((key, index) => {
        const meta = DEPARTMENT_WIDGETS.find((widget) => widget.key === key);
        return `<li>
          <label><input type="checkbox" data-widget-key="${key}"${enabled.has(key) ? ' checked' : ''}> ${icon(meta.icon)}${meta.label}</label>
          <span class="dept-widget-move">
            <button type="button" class="btn ghost small" data-move="${index}" data-dir="-1" aria-label="Posunout ${meta.label} nahoru"${index === 0 ? ' disabled' : ''}>↑</button>
            <button type="button" class="btn ghost small" data-move="${index}" data-dir="1" aria-label="Posunout ${meta.label} dolů"${index === order.length - 1 ? ' disabled' : ''}>↓</button>
          </span>
        </li>`;
      }).join('');
      $$('[data-widget-key]', picker).forEach((input) => input.onchange = () => {
        if (input.checked) enabled.add(input.dataset.widgetKey); else enabled.delete(input.dataset.widgetKey);
      });
      $$('[data-move]', picker).forEach((button) => button.onclick = () => {
        const from = Number(button.dataset.move);
        const to = from + Number(button.dataset.dir);
        [order[from], order[to]] = [order[to], order[from]];
        renderPicker();
      });
    };
    renderPicker();

    const errorBox = $('.content-editor-error', editor);
    const showError = (text) => { errorBox.textContent = text; errorBox.hidden = !text; };
    $('[data-ce="cancel"]', editor).onclick = () => editor.remove();
    $('[data-ce="save"]', editor).onclick = async () => {
      showError('');
      const pinnedIds = $$('.dept-pin-group input:checked', editor).map((input) => input.value);
      if (pinnedIds.length > 8) { showError('Připnout jde nejvýš 8 stránek.'); return; }
      const buttons = $$('[data-ce]', editor);
      buttons.forEach((button) => { button.disabled = true; });
      try {
        const response = await fetch('/api/department/settings', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            departmentId: departmentPageCache.id,
            widgets: order.filter((key) => enabled.has(key)),
            announcement: $('#deptAnnouncementInput', editor).value.trim(),
            pinned: pinnedIds,
            uniformsEnabled: $('#deptUniformsEnabled', editor).checked,
            ranksEnabled: $('#deptRanksEnabled', editor).checked,
            ...($('#deptCoronerEnabled', editor) ? { coronerEnabled: $('#deptCoronerEnabled', editor).checked } : {}),
          }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Uložení se nepovedlo.');
        editor.remove();
        if (result.ranksEnabled && !department.ranksEnabled) showToast('Hodnosti zapnuté — vytvoříš je v menu „Hodnosti“.');
        await rerenderDepartment();
      } catch (error) {
        showError(error.message);
        buttons.forEach((button) => { button.disabled = false; });
      }
    };
  }

  // ---------- department recruitment board ----------
  let departmentBoardCache = null;

  async function renderDepartmentBoard() {
    document.title = 'Nábory · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>SLUŽBA</div><h1>Nábory</h1><p>Oznámení o náboru do oddělení od jejich Chiefů. Zažádej si tady rovnou o akreditaci.</p></header>
      <div id="departmentBoardBody"><div class="empty-card">${skeletonHtml()}</div></div>`;
    scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const response = await fetch('/api/department-board', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst nábory.');
      departmentBoardCache = result;
      renderDepartmentBoardBody();
    } catch (error) {
      $('#departmentBoardBody').innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst nábory.')}</div>`;
    }
  }

  function departmentBoardStatusHtml(posting) {
    if (posting.myStatus === 'member') return '<span class="board-status member">Už jsi členem</span>';
    if (posting.myStatus === 'pending') return '<span class="board-status pending">Žádost čeká na vyřízení</span>';
    return `<button type="button" class="btn primary small" data-board-request="${escapeHtml(posting.departmentId)}" data-board-posting="${escapeHtml(posting.id)}">${posting.applicationRequired ? 'Napsat přihlášku' : 'Žádost o akreditaci'}</button>`;
  }

  function departmentPostingHtml(posting) {
    return `<article class="board-posting" data-posting-id="${escapeHtml(posting.id)}">
      <div class="board-posting-head">
        <span class="board-posting-dept">${escapeHtml(posting.departmentName)}</span>
        ${posting.canManage ? `<button type="button" class="btn ghost small danger" data-board-delete="${escapeHtml(posting.id)}">Smazat</button>` : ''}
      </div>
      <h2>${escapeHtml(posting.title)}</h2>
      <div class="board-posting-body">${markdownToHtml(posting.content, `board-${posting.id}`)}</div>
      <div class="board-posting-foot">
        <small>${escapeHtml(posting.createdBy)} · ${escapeHtml(formatEditDate(posting.createdAt))}${posting.applicationRequired ? ' · <span class="board-apply-chip">📝 Vyžaduje písemnou přihlášku</span>' : ''}</small>
        ${departmentBoardStatusHtml(posting)}
      </div>
      <div class="board-apply-host"></div>
    </article>`;
  }

  function departmentBoardRequestHtml(request) {
    return `<div class="board-request" data-request-id="${escapeHtml(request.id)}">
      <div class="board-request-main">
        <b>${escapeHtml(request.applicantName || request.discordId)}</b> → ${escapeHtml(request.departmentName)}
        ${request.message ? `<div class="board-request-letter"><span>Přihláška</span><p>${escapeHtml(request.message)}</p></div>` : ''}
        <small>${escapeHtml(formatEditDate(request.createdAt))}</small>
      </div>
      <div class="board-request-actions">
        <button type="button" class="btn primary small" data-board-decide="${escapeHtml(request.id)}" data-approve="1">Schválit</button>
        <button type="button" class="btn ghost small danger" data-board-decide="${escapeHtml(request.id)}" data-approve="0">Zamítnout</button>
      </div>
    </div>`;
  }

  function renderDepartmentBoardBody() {
    const container = $('#departmentBoardBody');
    if (!container || !departmentBoardCache) return;
    const { postings, myManagedDepartments, pendingRequests } = departmentBoardCache;
    const canPost = myManagedDepartments.length > 0;
    container.innerHTML = `
      ${pendingRequests.length ? `<div class="board-requests">
        <b>Čekající žádosti o akreditaci</b>
        ${pendingRequests.map(departmentBoardRequestHtml).join('')}
      </div>` : ''}
      ${canPost ? '<button type="button" class="btn ghost" id="boardAddPostingBtn">+ Nové oznámení o náboru</button>' : ''}
      <div id="boardAddPostingPanel"></div>
      <div class="board-postings">
        ${postings.map(departmentPostingHtml).join('') || '<div class="empty-card">Zatím žádná oznámení o náboru.</div>'}
      </div>`;

    $$('[data-board-request]', container).forEach((button) => button.onclick = () => submitAccreditationRequest(button));
    $$('[data-board-delete]', container).forEach((button) => button.onclick = () => deleteDepartmentPostingFor(button.dataset.boardDelete));
    $$('[data-board-decide]', container).forEach((button) => button.onclick = () => decideAccreditationRequest(button));
    if (canPost) $('#boardAddPostingBtn').onclick = () => openDepartmentPostingEditor();
  }

  function openDepartmentPostingEditor() {
    if ($('.content-editor')) return;
    const anchor = $('#boardAddPostingPanel');
    if (!anchor || !departmentBoardCache) return;
    const departments = departmentBoardCache.myManagedDepartments;

    const editor = document.createElement('div');
    editor.className = 'content-editor board-posting-editor';
    editor.innerHTML = `
      <div class="content-editor-head">
        <b>Nové oznámení o náboru</b>
      </div>
      <select class="content-editor-title" aria-label="Oddělení">${departments.map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.name)}</option>`).join('')}</select>
      <input type="text" class="content-editor-title" placeholder="Nadpis oznámení" maxlength="120">
      <textarea class="content-editor-text" spellcheck="true" lang="cs" aria-label="Text oznámení"></textarea>
      <div class="content-editor-preview" hidden></div>
      <div class="board-apply-option">
        <label class="board-apply-toggle"><input type="checkbox" id="boardApplyRequired"> <span><b>Vyžadovat písemnou přihlášku</b><small>Žadatel bez napsaného textu žádost neodešle.</small></span></label>
        <label class="board-apply-prompt" hidden><span>Co má žadatel v přihlášce napsat <span class="optional">(nepovinné)</span></span><input type="text" id="boardApplyPrompt" maxlength="300" placeholder="např. Proč chceš k nám, jaké máš zkušenosti a kdy máš čas na službu."></label>
      </div>
      <div data-ping-host></div>
      <p class="content-editor-error" role="alert" hidden></p>
      <div class="content-editor-actions">
        <button class="btn primary small" type="button" data-ce="save">Zveřejnit</button>
        <button class="btn ghost small" type="button" data-ce="preview">Náhled</button>
        <button class="btn ghost small" type="button" data-ce="cancel">Zrušit</button>
      </div>`;
    anchor.appendChild(editor);
    enhanceMarkdownEditor(editor);

    const deptSelect = $('select.content-editor-title', editor);
    const titleInput = $('input.content-editor-title', editor);
    const textarea = $('.content-editor-text', editor);
    const discordPing = mountDiscordPing($('[data-ping-host]', editor), 'posting_created', {
      departmentId: deptSelect.value || null,
      lockDefault: true,
      preview: () => `${deptSelect.selectedOptions[0]?.textContent || ''} hledá nové lidi: ${titleInput.value.trim() || 'nadpis'}`,
    });
    deptSelect.addEventListener('change', () => discordPing.setDepartment(deptSelect.value || null));
    titleInput.addEventListener('input', () => discordPing.refresh());
    const applyRequired = $('#boardApplyRequired', editor);
    applyRequired.onchange = () => { $('.board-apply-prompt', editor).hidden = !applyRequired.checked; };
    const preview = $('.content-editor-preview', editor);
    const errorBox = $('.content-editor-error', editor);
    const buttons = $$('[data-ce]', editor);
    const autosize = () => { textarea.style.height = 'auto'; textarea.style.height = `${Math.min(textarea.scrollHeight + 4, Math.round(window.innerHeight * 0.7))}px`; };
    autosize();
    textarea.addEventListener('input', autosize);
    titleInput.focus();

    const setBusy = (busy) => buttons.forEach((button) => { button.disabled = busy; });
    const showError = (text) => { errorBox.textContent = text; errorBox.hidden = !text; };
    const close = () => editor.remove();

    $('[data-ce="save"]', editor).onclick = async () => {
      showError('');
      const departmentId = deptSelect.value;
      const title = titleInput.value.trim();
      const content = textarea.value.trim();
      if (!departmentId || !title || !content) { showError('Vyplň oddělení, nadpis i text.'); return; }
      setBusy(true);
      try {
        const response = await fetch('/api/department-board/postings', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ departmentId, title, content, discordPing: discordPing.value(), applicationRequired: applyRequired.checked, applicationPrompt: $('#boardApplyPrompt', editor).value.trim() }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Zveřejnění se nepovedlo.');
        close();
        await renderDepartmentBoard();
      } catch (error) {
        showError(error.message);
        setBusy(false);
      }
    };
    $('[data-ce="cancel"]', editor).onclick = () => {
      if ((titleInput.value.trim() || textarea.value.trim()) && !confirm('Zahodit neuložené oznámení?')) return;
      close();
    };
    $('[data-ce="preview"]', editor).onclick = () => {
      preview.hidden = !preview.hidden;
      if (!preview.hidden) preview.innerHTML = markdownToHtml(textarea.value, 'board-preview');
    };
    textarea.addEventListener('input', () => { if (!preview.hidden) preview.innerHTML = markdownToHtml(textarea.value, 'board-preview'); });
  }

  // A notice may ask for a written application — then the button opens a
  // small form under the notice instead of sending right away.
  function openApplicationForm(button, posting) {
    const host = $('.board-apply-host', button.closest('.board-posting'));
    if (!host || host.innerHTML) { host?.querySelector('textarea')?.focus(); return; }
    host.innerHTML = `<form class="board-apply-form">
      <label for="boardApplyText-${escapeHtml(posting.id)}">Písemná přihláška — ${escapeHtml(posting.departmentName)}</label>
      <p class="board-apply-hint">${escapeHtml(posting.applicationPrompt || 'Napiš, proč chceš do oddělení, co umíš a kdy máš čas na službu.')}</p>
      <textarea id="boardApplyText-${escapeHtml(posting.id)}" rows="7" maxlength="3000" required placeholder="Tvoje přihláška…"></textarea>
      <div class="board-apply-actions">
        <small class="board-apply-count">0 / 3000</small>
        <button type="button" class="btn ghost small" data-apply-cancel>Zrušit</button>
        <button type="submit" class="btn primary small">Odeslat přihlášku</button>
      </div>
    </form>`;
    const form = $('form', host);
    const textarea = $('textarea', form);
    bindDraft(textarea, `board:apply:${posting.id}`);
    attachTextCheck(textarea);
    const count = () => { $('.board-apply-count', form).textContent = `${textarea.value.length} / 3000`; };
    count();
    textarea.addEventListener('input', count);
    textarea.focus();
    $('[data-apply-cancel]', form).onclick = () => { host.innerHTML = ''; };
    form.onsubmit = (event) => {
      event.preventDefault();
      if (textarea.value.trim().length < 20) { alert('Napiš do přihlášky aspoň pár vět.'); return; }
      submitAccreditationRequest(button, textarea.value.trim(), $('[type="submit"]', form));
    };
  }

  async function submitAccreditationRequest(button, message = null, submitButton = null) {
    const departmentId = button.dataset.boardRequest;
    const postingId = button.dataset.boardPosting;
    const posting = departmentBoardCache?.postings.find((item) => item.id === postingId);
    if (posting?.applicationRequired && message === null) { openApplicationForm(button, posting); return; }
    if (message === null && !confirm('Odeslat žádost o akreditaci na tohle oddělení?')) return;
    if (message !== null && !confirm('Odeslat přihlášku? Uvidí ji Chief oddělení a vedení.')) return;
    const busy = submitButton || button;
    busy.disabled = true;
    try {
      const response = await fetch('/api/department-board/requests', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ departmentId, postingId, ...(message !== null ? { message } : {}) }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se odeslat žádost.');
      await renderDepartmentBoard();
    } catch (error) {
      alert(error.message || 'Nepodařilo se odeslat žádost.');
      busy.disabled = false;
    }
  }

  async function deleteDepartmentPostingFor(id) {
    if (!confirm('Smazat tohle oznámení? Nejde to vzít zpátky.')) return;
    try {
      const response = await fetch('/api/department-board/postings', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Smazání se nepovedlo.');
      await renderDepartmentBoard();
    } catch (error) {
      alert(error.message || 'Smazání se nepovedlo.');
    }
  }

  async function decideAccreditationRequest(button) {
    const id = button.dataset.boardDecide;
    const approve = button.dataset.approve === '1';
    if (!confirm(approve ? 'Schválit žádost a přidat člověka do oddělení?' : 'Zamítnout žádost?')) return;
    button.disabled = true;
    try {
      const response = await fetch('/api/department-board/requests/decide', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, approve }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se vyřídit žádost.');
      await renderDepartmentBoard();
    } catch (error) {
      alert(error.message || 'Nepodařilo se vyřídit žádost.');
      button.disabled = false;
    }
  }

  function toggleRosterAddPanel() {
    const panel = $('#rosterAddPanel');
    if (panel.innerHTML) { panel.innerHTML = ''; return; }
    panel.innerHTML = `
      <div class="roster-row roster-add-row">
        <div class="roster-edit" style="display:grid">
          <div class="edit-fields">
            <div class="edit-field"><label>Discord ID</label><input type="text" id="rosterNewId" placeholder="např. 123456789012345678"></div>
            <div class="edit-field"><label>Jméno</label><input type="text" id="rosterNewName" placeholder="Jméno Příjmení"></div>
            <div class="edit-field"><label>Hodnost</label><select id="rosterNewTag">${rosterCallsignOptionsHtml(null)}</select></div>
            <div class="edit-field"><label>Číslo (nepovinné)</label><input type="number" min="1" id="rosterNewNumber" placeholder="automaticky první volné"></div>
          </div>
          <p class="edit-note">Použij pro někoho, kdo se ještě nikdy nepřihlásil. Bot mu rovnou nastaví přezdívku „[Hodnost] Jméno“ na Discordu (musí už být na serveru).</p>
          <div class="edit-actions">
            <button type="button" class="btn-save" id="rosterNewSaveBtn">Přidat</button>
            <button type="button" class="btn-cancel" id="rosterNewCancelBtn">Zrušit</button>
          </div>
        </div>
      </div>`;
    $('#rosterNewCancelBtn').onclick = () => { panel.innerHTML = ''; };
    $('#rosterNewSaveBtn').onclick = async (event) => {
      const btn = event.currentTarget;
      const discordId = $('#rosterNewId').value.trim();
      const fullName = $('#rosterNewName').value.trim();
      const tag = $('#rosterNewTag').value;
      const number = Number($('#rosterNewNumber').value) || undefined;
      if (!discordId || !fullName) { alert('Vyplň Discord ID i jméno.'); return; }
      btn.disabled = true;
      try {
        const result = await postRosterOverride({ discordId, fullName, tag, number });
        if (!result) { btn.disabled = false; return; }
        panel.innerHTML = '';
        await loadStaffRoster();
      } catch (error) {
        alert(error.message || 'Nepodařilo se přidat.');
        btn.disabled = false;
      }
    };
  }

  function toggleRosterManagePanel() {
    const panel = $('#rosterManagePanel');
    if (panel.innerHTML) { panel.innerHTML = ''; return; }
    renderRosterManagePanel();
  }

  function renderRosterManagePanel() {
    const panel = $('#rosterManagePanel');
    const positions = [...rosterCache.allPositions].sort((a, b) => a.order - b.order);
    panel.innerHTML = `
      <div class="roster-manage-card">
        <b>Hodnosti a volačky</b>
        <p class="edit-note">Nová hodnost se hned objeví ve filtru i v nabídce u ruční opravy volačky. Volačka (např. „EMT“) je to, co se hledá v Discordí přezdívce v hranatých závorkách.</p>
        <div class="roster-position-list">
          ${positions.map((position) => `
            <div class="roster-position-row" data-position-id="${escapeHtml(position.id)}">
              <input type="text" data-pf="name" value="${escapeHtml(position.name)}" placeholder="Název">
              <input type="text" data-pf="tag" value="${escapeHtml(position.tag)}" placeholder="Volačka">
              <input type="number" data-pf="order" value="${position.order}" title="Pořadí">
              <button type="button" class="btn ghost small" data-position-save>Uložit</button>
              <button type="button" class="btn ghost small danger" data-position-delete>Smazat</button>
            </div>`).join('')}
        </div>
        <div class="roster-position-row roster-position-new">
          <input type="text" id="rosterPosNewName" placeholder="Název (např. Flight Medic)">
          <input type="text" id="rosterPosNewTag" placeholder="Volačka (např. FM)">
          <input type="number" id="rosterPosNewOrder" placeholder="Pořadí">
          <button type="button" class="btn primary small" id="rosterPosAddBtn">+ Přidat hodnost</button>
          <span></span>
        </div>
      </div>`;

    $$('[data-position-save]', panel).forEach((button) => button.onclick = async () => {
      const row = button.closest('.roster-position-row');
      const id = row.dataset.positionId;
      const name = $('[data-pf="name"]', row).value.trim();
      const tag = $('[data-pf="tag"]', row).value.trim();
      const order = Number($('[data-pf="order"]', row).value) || 0;
      if (!name || !tag) { alert('Vyplň název i volačku.'); return; }
      button.disabled = true;
      try {
        const response = await fetch('/api/admin/roster/positions', {
          method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, name, tag, order }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Uložení se nepovedlo.');
        await loadStaffRoster();
        toggleRosterManagePanel();
      } catch (error) {
        alert(error.message || 'Uložení se nepovedlo.');
        button.disabled = false;
      }
    });
    $$('[data-position-delete]', panel).forEach((button) => button.onclick = async () => {
      const row = button.closest('.roster-position-row');
      const id = row.dataset.positionId;
      if (!confirm('Smazat tuhle hodnost? Lidé, kteří ji už mají, v seznamu zůstanou, ale zmizí z filtru, dokud hodnost znovu nepřidáš.')) return;
      button.disabled = true;
      try {
        const response = await fetch('/api/admin/roster/positions', {
          method: 'DELETE', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Smazání se nepovedlo.');
        await loadStaffRoster();
        toggleRosterManagePanel();
      } catch (error) {
        alert(error.message || 'Smazání se nepovedlo.');
        button.disabled = false;
      }
    });
    $('#rosterPosAddBtn').onclick = async (event) => {
      const btn = event.currentTarget;
      const name = $('#rosterPosNewName').value.trim();
      const tag = $('#rosterPosNewTag').value.trim();
      const order = Number($('#rosterPosNewOrder').value) || undefined;
      if (!name || !tag) { alert('Vyplň název i volačku.'); return; }
      btn.disabled = true;
      try {
        const response = await fetch('/api/admin/roster/positions', {
          method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, tag, order }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Přidání se nepovedlo.');
        await loadStaffRoster();
        toggleRosterManagePanel();
      } catch (error) {
        alert(error.message || 'Přidání se nepovedlo.');
        btn.disabled = false;
      }
    };
  }

  const ACTIVITY_ACTION_LABELS = {
    'announcement.create': 'Zveřejnil/a oznámení',
    'announcement.delete': 'Ukončil/a oznámení',
    'test.assign': 'Zadal test',
    'test.cancel': 'Zrušil test',
    'test.grade': 'Obodoval test',
    'test.delete': 'Smazal test',
    'test.bulk_delete': 'Hromadně smazal testy',
    'report.update': 'Upravil hlášení',
    'report.bulk_update': 'Hromadně upravil hlášení',
    'report.delete': 'Smazal hlášení',
    'content.save': 'Upravil/a text materiálu',
    'content.revert': 'Vrátil/a materiál na původní text',
    'scenario.save': 'Uložil modelovou situaci',
    'scenario.delete': 'Smazal modelovou situaci',
    'questions.save': 'Uložil otázky ke kapitole',
    'champion.set': 'Nastavil testovacího šampiona',
    'user.delete': 'Smazal uživatelská data',
    'streaks.reset': 'Vynuloval streaky všem',
    'season.reset': 'Resetoval sezónu',
    'roster.override': 'Ručně opravil volačku',
    'roster.position_save': 'Uložil hodnost v seznamu zaměstnanců',
    'roster.position_delete': 'Smazal hodnost ze seznamu zaměstnanců',
    'roster.department_assign': 'Přiřadil oddělení / nastavil Chiefa',
    'roster.department_remove': 'Odebral oddělení',
    'roster.department_save': 'Uložil oddělení v seznamu zaměstnanců',
    'roster.department_delete': 'Smazal oddělení ze seznamu zaměstnanců',
    'roster.resync': 'Ručně spustil synchronizaci s Discordem',
  };

  async function loadActivityLog() {
    const container = $('#adminList');
    container.innerHTML = `
      <div class="admin-toolbar">
        <input type="search" class="admin-search" id="activityLogSearchInput" placeholder="Hledat podle osoby, akce nebo cíle…">
        <select id="activityLogActionFilter"><option value="">Všechny akce</option></select>
      </div>
      <div class="admin-list" id="activityLogList"><div class="empty-card">${skeletonHtml()}</div></div>`;
    try {
      const response = await fetch('/api/admin/activity-log', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst log aktivity.');
      const list = $('#activityLogList');
      if (!result.entries.length) {
        list.innerHTML = '<div class="empty-card">Zatím tu nic není.</div>';
        return;
      }
      const actionsUsed = [...new Set(result.entries.map((entry) => entry.action))];
      $('#activityLogActionFilter').innerHTML = '<option value="">Všechny akce</option>' + actionsUsed.map((action) =>
        `<option value="${escapeHtml(action)}">${escapeHtml(ACTIVITY_ACTION_LABELS[action] || action)}</option>`).join('');
      list.innerHTML = result.entries.map((entry) => {
        const actorText = entry.actorName || entry.actorId;
        const actionLabel = ACTIVITY_ACTION_LABELS[entry.action] || entry.action;
        return `
        <div class="admin-row" data-action="${escapeHtml(entry.action)}" data-search="${escapeHtml(`${actorText} ${actionLabel} ${entry.targetLabel || ''}`.toLocaleLowerCase('cs'))}">
          <div class="admin-row-info">
            <b>${escapeHtml(actionLabel)}${entry.targetLabel ? ' · ' + escapeHtml(entry.targetLabel) : ''}</b>
            <small>${escapeHtml(actorText)} · ${new Date(entry.createdAt).toLocaleString('cs')}</small>
          </div>
        </div>`;
      }).join('');
      const applyFilters = () => {
        const needle = $('#activityLogSearchInput').value.trim().toLocaleLowerCase('cs');
        const actionFilter = $('#activityLogActionFilter').value;
        $$('.admin-row', list).forEach((row) => {
          const matchesText = !needle || row.dataset.search.includes(needle);
          const matchesAction = !actionFilter || row.dataset.action === actionFilter;
          row.hidden = !matchesText || !matchesAction;
        });
      };
      $('#activityLogSearchInput').oninput = applyFilters;
      $('#activityLogActionFilter').onchange = applyFilters;
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst log aktivity.')}</div>`;
    }
  }

  async function loadInactiveUsers() {
    const container = $('#adminList');
    container.innerHTML = `
      <div class="admin-toolbar"><input type="search" class="admin-search" id="inactiveSearchInput" placeholder="Hledat uživatele…"></div>
      <p class="badge-section-hint">Seřazeno od nejdéle neaktivních — kdy naposledy přišla od uživatele nějaká akce (přihlášení, uložení postupu, denní otázka…).</p>
      <div class="admin-list" id="inactiveList"><div class="empty-card">${skeletonHtml()}</div></div>`;
    try {
      const response = await fetch('/api/admin/users', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst uživatele.');
      const list = $('#inactiveList');
      const users = [...result.users].sort((a, b) => (a.updatedAt || '').localeCompare(b.updatedAt || ''));
      if (!users.length) {
        list.innerHTML = '<div class="empty-card">Zatím tu nikdo nemá uložená žádná data.</div>';
        return;
      }
      const now = Date.now();
      list.innerHTML = users.map((user) => {
        const name = user.displayName || user.username || 'Neznámý uživatel';
        const days = user.updatedAt ? Math.floor((now - new Date(user.updatedAt).getTime()) / 86400000) : null;
        return `
        <div class="admin-row" data-search="${escapeHtml(name.toLocaleLowerCase('cs'))}">
          <div class="admin-row-info">
            <b>${escapeHtml(name)}</b>
            <small>@${escapeHtml(user.username || '?')} · ${days === null ? 'neznámo kdy' : days === 0 ? 'dnes aktivní' : `naposledy před ${days} ${days === 1 ? 'dnem' : days >= 2 && days <= 4 ? 'dny' : 'dny'}`}</small>
          </div>
        </div>`;
      }).join('');
      bindSimpleAdminSearch('inactiveSearchInput', '#inactiveList', '.admin-row');
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst uživatele.')}</div>`;
    }
  }

  function toDatetimeLocalValue(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function openAnnounceDialog() {
    const dialog = $('#announceDialog');
    if (!dialog || dialog.open) return;
    dialog.showModal();
    renderAnnouncementComposer($('#announceDialogBody'));
  }

  async function renderAnnouncementComposer(container) {
    container.innerHTML = `
      <div class="announcement-composer">
        <label for="announcementMessageInput">Text (přijde všem do zvonečku)</label>
        <textarea id="announcementMessageInput" rows="3" maxlength="300" placeholder="Např. V sobotu 20:00 proběhne údržba serveru, appka nebude pár minut dostupná…"></textarea>
        <small class="announcement-char-count" id="announcementCharCount">0/300</small>
        <label class="announce-ack-toggle"><input type="checkbox" id="announcementRequireAck"> <span><b>Vyžadovat potvrzení</b><small>Komu je oznámení určené, tomu bude nahoře na webu svítit pruh s tlačítkem „Beru na vědomí“, dokud ho nepotvrdí. Platí, dokud ho neuzavřeš. Uvidíš, kdo ho ještě nepotvrdil.</small></span></label>
        <div id="announcementExpiryBlock">
        <label>Ve zvonečku do</label>
        <div class="announcement-expiry-chips">
          <button type="button" class="btn ghost small" data-hours="6">6 hodin</button>
          <button type="button" class="btn ghost small active" data-hours="24">1 den</button>
          <button type="button" class="btn ghost small" data-hours="72">3 dny</button>
          <button type="button" class="btn ghost small" data-hours="168">1 týden</button>
        </div>
        <input type="datetime-local" id="announcementExpiryInput">
        </div>
        <div class="announcement-preview-label">Náhled ve zvonečku</div>
        <div class="notification-item announcement unread announcement-preview" id="announcementPreview">
          <span class="notification-tag">📣 Oznámení</span>
          <span id="announcementPreviewText">Tady se objeví text oznámení…</span>
          <small id="announcementPreviewExpiry"></small>
        </div>
        <div id="announcementPingHost"></div>
        <div class="report-actions" style="margin-top:6px">
          <button type="button" class="btn primary" id="announcementPublishBtn">📣 Zveřejnit oznámení</button>
        </div>
        <small id="announcementMsg" role="status"></small>
      </div>
      <h3 class="announce-subhead">Právě platí</h3>
      <div id="announcementCurrentWrap"><div class="empty-card">${skeletonHtml(1)}</div></div>
      <h3 class="announce-subhead">Poslední oznámení</h3>
      <div id="announcementHistory" class="admin-list"><div class="empty-card">${skeletonHtml()}</div></div>`;

    $('#announcementExpiryInput').value = toDatetimeLocalValue(new Date(Date.now() + 24 * 3600000));
    const discordPing = mountDiscordPing($('#announcementPingHost'), 'announcement_created', {
      audience: true,
      preview: () => `Oznámení: ${$('#announcementMessageInput').value.trim() || 'text oznámení'}`,
    });

    bindDraft($('#announcementMessageInput'), 'announcement:text');
    const updatePreview = () => {
      const text = $('#announcementMessageInput').value.trim();
      $('#announcementCharCount').textContent = `${$('#announcementMessageInput').value.length}/300`;
      $('#announcementPreviewText').textContent = text || 'Tady se objeví text oznámení…';
      const expiryVal = $('#announcementExpiryInput').value;
      $('#announcementPreviewExpiry').textContent = [state.displayName, expiryVal ? `ve zvonečku do ${new Date(expiryVal).toLocaleString('cs')}` : ''].filter(Boolean).join(' · ');
    };
    $('#announcementMessageInput').oninput = () => { updatePreview(); discordPing.refresh(); };
    $('#announcementRequireAck').onchange = (event) => { $('#announcementExpiryBlock').hidden = event.target.checked; };
    $('#announcementExpiryInput').oninput = () => {
      $$('.announcement-expiry-chips button', container).forEach((b) => b.classList.remove('active'));
      updatePreview();
    };
    $$('.announcement-expiry-chips button', container).forEach((button) => {
      button.onclick = () => {
        $$('.announcement-expiry-chips button', container).forEach((b) => b.classList.remove('active'));
        button.classList.add('active');
        $('#announcementExpiryInput').value = toDatetimeLocalValue(new Date(Date.now() + Number(button.dataset.hours) * 3600000));
        updatePreview();
      };
    });
    updatePreview();

    $('#announcementPublishBtn').onclick = async () => {
      const message = $('#announcementMessageInput').value.trim();
      if (!message) return;
      const requireAck = $('#announcementRequireAck').checked;
      const expiryVal = $('#announcementExpiryInput').value;
      if (!expiryVal && !requireAck) return;
      const expiresAt = new Date(expiryVal || Date.now() + 86400e3);
      if (!confirm(requireAck ? 'Zveřejnit povinné oznámení? Každému, pro koho je, bude svítit pruh, dokud ho nepotvrdí.' : `Poslat tohle oznámení všem do zvonečku (do ${expiresAt.toLocaleString('cs')})?`)) return;
      const btn = $('#announcementPublishBtn');
      btn.disabled = true;
      btn.textContent = 'Zveřejňuji…';
      $('#announcementMsg').textContent = '';
      try {
        const response = await fetch('/api/admin/announcements', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ message, expiresAt: expiresAt.toISOString(), requireAck, discordPing: discordPing.value() }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Zveřejnění selhalo.');
        $('#announcementMessageInput').value = '';
        $('#announcementMsg').textContent = requireAck ? 'Zveřejněno — čeká se na potvrzení.' : 'Zveřejněno — všem přišlo do zvonečku.';
        $('#announcementRequireAck').checked = false;
        $('#announcementExpiryBlock').hidden = false;
        updatePreview();
        loadAnnouncementsAdminData();
        loadNotifications();
      } catch (error) {
        $('#announcementMsg').textContent = error.message || 'Zveřejnění selhalo.';
      } finally {
        btn.disabled = false;
        btn.textContent = '📣 Zveřejnit oznámení';
      }
    };

    await loadAnnouncementsAdminData();
  }

  async function loadAnnouncementsAdminData() {
    const currentWrap = $('#announcementCurrentWrap');
    const history = $('#announcementHistory');
    if (!currentWrap || !history) return;
    try {
      const response = await fetch('/api/admin/announcements', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst oznámení.');
      const active = result.announcements.filter((entry) => entry.active);
      currentWrap.innerHTML = active.length ? active.map((entry) => (entry.requiresAck ? `
        <div class="empty-card announcement-current-card mandatory">
          <div>
            <b>📣 ${escapeHtml(entry.message)}</b> <span class="announce-ack-chip">Povinné</span><br>
            <small>${escapeHtml(entry.createdByName || '?')} · pro ${escapeHtml(entry.audienceLabel || 'všechny')} · zveřejněno ${new Date(entry.createdAt).toLocaleString('cs')}</small>
            ${entry.acks ? `<details class="announce-acks"><summary>Potvrdilo <b>${entry.acks.confirmed} z ${entry.acks.total}</b>${entry.acks.pending.length ? ` · čeká ${entry.acks.pending.length}` : ' · všichni ✓'}</summary>${entry.acks.pending.length ? `<ul>${entry.acks.pending.map((person) => `<li>${escapeHtml(person.label)}</li>`).join('')}</ul>` : ''}</details>` : ''}
          </div>
          <div class="announce-ack-tools">
            ${entry.acks?.pending.length ? `<button type="button" class="btn ghost small" data-announcement-remind="${escapeHtml(entry.id)}">Připomenout</button>` : ''}
            <button type="button" class="btn ghost small" data-announcement-close="${escapeHtml(entry.id)}">Uzavřít</button>
          </div>
        </div>` : `
        <div class="empty-card announcement-current-card">
          <div><b>📣 ${escapeHtml(entry.message)}</b><br><small>${escapeHtml(entry.createdByName || '?')} · pro ${escapeHtml(entry.audienceLabel || 'všechny')} · platí do ${new Date(entry.expiresAt).toLocaleString('cs')}</small></div>
          <button type="button" class="btn ghost admin-delete" data-announcement-end="${escapeHtml(entry.id)}">Ukončit teď</button>
        </div>`)).join('') : '<p class="announce-none">Teď žádné oznámení neplatí.</p>';
      $$('[data-announcement-end]', currentWrap).forEach((button) => button.onclick = () => endAnnouncementNow(button.dataset.announcementEnd));
      $$('[data-announcement-remind]', currentWrap).forEach((button) => button.onclick = async () => {
        button.disabled = true;
        try {
          const done = await postJson('/api/admin/announcements/remind', { id: button.dataset.announcementRemind });
          showToast(`Připomenuto ${czechCount(done.reminded, 'člověku', 'lidem', 'lidem')}.`);
        } catch (error) {
          alert(error.message);
          button.disabled = false;
        }
      });
      $$('[data-announcement-close]', currentWrap).forEach((button) => button.onclick = async () => {
        if (!confirm('Uzavřít povinné oznámení? Kdo ho ještě nepotvrdil, tomu pruh zmizí.')) return;
        try {
          await postJson('/api/admin/announcements/close', { id: button.dataset.announcementClose });
          showToast('Oznámení uzavřeno.');
          loadAnnouncementsAdminData();
        } catch (error) {
          alert(error.message);
        }
      });

      if (!result.announcements.length) {
        history.innerHTML = '<p class="announce-none">Zatím žádná.</p>';
        return;
      }
      history.innerHTML = result.announcements.slice(0, 5).map((entry) => `
        <div class="admin-row announcement-history-row${entry.active ? '' : ' expired'}">
          <div class="admin-row-info">
            <b>${escapeHtml(entry.message)}</b>
            <small>${entry.active ? '🟢 Aktivní' : '⚪ Skončilo'} · ${escapeHtml(entry.createdByName || '?')} · pro ${escapeHtml(entry.audienceLabel || 'všechny')} · zveřejněno ${new Date(entry.createdAt).toLocaleString('cs')} · platí do ${new Date(entry.expiresAt).toLocaleString('cs')}</small>
          </div>
        </div>`).join('');
    } catch (error) {
      currentWrap.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst oznámení.')}</div>`;
      history.innerHTML = '';
    }
  }

  async function endAnnouncementNow(id) {
    if (!confirm('Ukončit tohle oznámení hned teď? Zmizí všem ze zvonečku.')) return;
    try {
      const response = await fetch('/api/admin/announcements', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Ukončení selhalo.');
      loadAnnouncementsAdminData();
      loadNotifications();
    } catch (error) {
      alert(error.message || 'Ukončení selhalo.');
    }
  }

  async function loadAdminOverview() {
    const container = $('#adminList');
    try {
      const [response, cash] = await Promise.all([
        fetch('/api/admin/overview', { credentials: 'same-origin', cache: 'no-store' }),
        fetch('/api/admin/cash/status', { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()).catch(() => null),
      ]);
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst přehled.');
      const cards = [
        { value: result.unresolvedReports, label: 'Nevyřešená hlášení', jump: 'reports' },
        { value: result.inProgressTests, label: 'Testy v běhu', jump: 'tests' },
        { value: result.pendingGradeTests, label: 'Čeká na vyhodnocení', jump: 'tests' },
        { value: result.totalUsers, label: 'Sledovaných uživatelů', jump: 'users' },
        { value: result.totalScenarios, label: 'Modelových situací', jump: 'scenarios' },
      ];
      container.innerHTML = `${cash?.due ? `<a class="leave-banner warn cash-due-banner" href="#admin/finance/cash"><b>⚠ Chybí nedělní stav kasy EMS (k ${escapeHtml(czDay(cash.sunday))}).</b><span>Zapiš ho ve Financích nemocnice → Kasa →</span></a>` : ''}<div class="overview-grid">${cards.map((card) => `
        <button class="overview-card" type="button" data-jump="${card.jump}">
          <span class="overview-value">${card.value}</span>
          <span class="overview-label">${escapeHtml(card.label)}</span>
        </button>`).join('')}</div>`;
      $$('[data-jump]', container).forEach((button) => button.onclick = () => { location.hash = `admin/${button.dataset.jump}`; });
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst přehled.')}</div>`;
    }
  }

  async function loadTopicAccuracy() {
    const container = $('#adminList');
    container.innerHTML = `
      <div class="admin-toolbar"><input type="search" class="admin-search" id="topicAccuracySearchInput" placeholder="Hledat téma…"></div>
      <p class="badge-section-hint">Kde čtenáři nejvíc chybují v testech — seřazeno od nejnižší úspěšnosti. Zobrazují se jen témata s alespoň pár ohodnocenými otázkami, ať to nezkreslí jedna náhoda.</p>
      <div id="topicAccuracyList" class="admin-list"><div class="empty-card">${skeletonHtml()}</div></div>`;
    try {
      const response = await fetch('/api/admin/topic-accuracy', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst přesnost témat.');
      const list = $('#topicAccuracyList');
      if (!result.topics.length) {
        list.innerHTML = `<div class="empty-card">Zatím není dost ohodnocených otázek (potřeba alespoň ${result.minMarked || 3} na téma).</div>`;
        return;
      }
      list.innerHTML = result.topics.map((t) => {
        const topic = topicById.get(t.topicId);
        const title = topic ? topic.title : t.sectionTitle || t.topicId;
        const categoryTitle = topic ? topic.categoryData.title : t.sectionTitle ? 'vlastní sekce otázek' : '';
        return `
        <div class="admin-row progress-row" data-search="${escapeHtml(title.toLocaleLowerCase('cs'))}">
          <div class="admin-row-info">
            <b>${escapeHtml(title)}</b>
            <small>${escapeHtml(categoryTitle)} · ${t.correct}/${t.marked} správně</small>
          </div>
          <div class="progress-bar"><span data-target="${t.accuracy}%"></span></div>
        </div>`;
      }).join('');
      animateFills(list);
      bindSimpleAdminSearch('topicAccuracySearchInput', '#topicAccuracyList', '.progress-row');
    } catch (error) {
      $('#topicAccuracyList').innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst přesnost témat.')}</div>`;
    }
  }

  async function loadAdminProgress() {
    const container = $('#adminList');
    try {
      const response = await fetch('/api/admin/progress', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst postup.');
      const users = result.users || [];
      if (!users.length) {
        container.innerHTML = '<div class="empty-card">Zatím nemáme o žádném uživateli uložená data.</div>';
        return;
      }
      const realmList = data.realms.filter((realm) => realm.key !== 'all');
      container.innerHTML = `
        <div class="admin-toolbar"><input type="search" class="admin-search" id="progressSearchInput" placeholder="Hledat téma…"></div>
        <div class="admin-list" id="progressRealmList">${realmList.map((realm) => {
          const realmCategories = categories.filter((category) => category.realm === realm.key);
          const realmEligible = users.filter((user) => user.realms.includes(realm.key) || user.realms.includes('all'));
          return `
          <details class="question-realm-group" open>
            <summary><b>${realm.icon} ${escapeHtml(realm.title)}</b><small>${realmEligible.length} lidí s přístupem</small></summary>
            <div class="question-category-list">
              ${realmCategories.map((category) => {
                const eligible = users.filter((user) => user.realms.includes(category.realm) || user.realms.includes('all'));
                const realTopics = category.topics.filter((topic) => !topic.reference);
                const avgPercent = eligible.length && realTopics.length
                  ? Math.round(realTopics.reduce((sum, topic) => sum + eligible.filter((user) => user.read.includes(topic.id)).length, 0) / (eligible.length * realTopics.length) * 100)
                  : 0;
                return `
                <details class="question-category-group">
                  <summary><b>${escapeHtml(category.title)}</b><small>${eligible.length} lidí s přístupem · průměr ${avgPercent}%</small></summary>
                  <div class="question-topic-list">
                    ${eligible.length ? realTopics.map((topic) => {
                      const readCount = eligible.filter((user) => user.read.includes(topic.id)).length;
                      const percent = Math.round((readCount / eligible.length) * 100);
                      return `
                      <div class="admin-row progress-row" data-search="${escapeHtml(topic.title.toLocaleLowerCase('cs'))}">
                        <div class="admin-row-info">
                          <b>${escapeHtml(topic.title)}</b>
                          <small>${readCount}/${eligible.length} přečteno · ${percent}%</small>
                        </div>
                        <div class="progress-bar"><span data-target="${percent}%"></span></div>
                      </div>`;
                    }).join('') : '<span class="nav-empty">Zatím nikdo s přístupem do této oblasti nemá uložená data.</span>'}
                  </div>
                </details>`;
              }).join('')}
            </div>
          </details>`;
        }).join('')}</div>`;
      $('#progressSearchInput').oninput = (event) => filterAdminNestedList('#progressRealmList', event.target.value);
      animateFills(container);
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst postup.')}</div>`;
    }
  }

  function bindSimpleAdminSearch(inputId, listSelector, rowSelector) {
    const input = $(`#${inputId}`);
    const list = $(listSelector);
    if (!input || !list) return;
    input.oninput = () => {
      const normalized = input.value.trim().toLocaleLowerCase('cs');
      $$(rowSelector, list).forEach((row) => {
        row.hidden = Boolean(normalized) && !row.textContent.toLocaleLowerCase('cs').includes(normalized);
      });
    };
  }

  let bulkAssignUsers = [];

  // "+ Zadat test": pick people from the staff roster (callsign, department,
  // rank), then continue to the usual topic picker.
  async function openTestPeoplePicker() {
    const panel = $('#testAssignPanel');
    if (!panel) return;
    if (panel.firstChild) { panel.innerHTML = ''; return; }
    panel.innerHTML = `<div class="empty-card">${skeletonHtml(2)}</div>`;
    let roster;
    try {
      const response = await fetch('/api/roster', { credentials: 'same-origin', cache: 'no-store' });
      roster = await response.json();
      if (!response.ok || !roster.ok) throw new Error(roster.error || 'Nepodařilo se načíst zaměstnance.');
    } catch (error) {
      panel.innerHTML = `<div class="empty-card">${escapeHtml(error.message)}</div>`;
      return;
    }
    const selected = new Set();
    panel.innerHTML = `
      <section class="test-people-picker">
        <div class="test-people-head"><b>Komu zadat test</b><small>Vyber lidi, pak pokračuješ na výběr témat.</small></div>
        <div class="test-people-filters">
          <input type="search" class="admin-search" id="testPeopleSearch" placeholder="Jméno nebo volačka…">
          <select class="roster-filter-select" id="testPeopleDept" aria-label="Oddělení">
            <option value="">Všechna oddělení</option>
            ${roster.departments.map((department) => `<option value="${escapeHtml(department.id)}">${escapeHtml(department.name)}</option>`).join('')}
          </select>
          <select class="roster-filter-select" id="testPeopleTag" aria-label="Hodnost">
            <option value="">Všechny hodnosti</option>
            ${roster.tags.map((tag) => `<option value="${escapeHtml(tag)}">${escapeHtml(tag)}</option>`).join('')}
          </select>
        </div>
        <div class="test-people-bar">
          <label class="bulk-select-all"><input type="checkbox" id="testPeopleAll"> Vybrat všechny zobrazené</label>
          <span class="bulk-count" id="testPeopleCount"></span>
        </div>
        <div class="test-people-list" id="testPeopleList"></div>
        <div class="test-people-actions">
          <button type="button" class="btn primary" id="testPeopleNext" disabled>Pokračovat na témata →</button>
          <button type="button" class="btn ghost" id="testPeopleCancel">Zrušit</button>
        </div>
      </section>`;
    const members = roster.members;
    const visible = () => {
      const query = normalize($('#testPeopleSearch').value);
      const dept = $('#testPeopleDept').value;
      const tag = $('#testPeopleTag').value;
      return members.filter((member) => (!dept || member.departments.some((department) => department.id === dept))
        && (!tag || member.tag === tag)
        && (!query || normalize(`${member.callsign} ${member.fullName}`).includes(query)));
    };
    const refresh = () => {
      const list = visible();
      $('#testPeopleList').innerHTML = list.map((member) => `
        <label class="test-person">
          <input type="checkbox" value="${escapeHtml(member.discordId)}"${selected.has(member.discordId) ? ' checked' : ''}>
          <span class="callsign">${escapeHtml(member.callsign)}</span>
          <b>${escapeHtml(member.fullName)}</b>
          <small>${escapeHtml(member.departments.map((department) => department.name).join(', '))}</small>
        </label>`).join('') || '<p class="edit-note">Nikdo neodpovídá filtru.</p>';
      $$('#testPeopleList input', panel).forEach((box) => box.onchange = () => {
        if (box.checked) selected.add(box.value); else selected.delete(box.value);
        updateCount();
      });
      $('#testPeopleAll').checked = list.length > 0 && list.every((member) => selected.has(member.discordId));
      updateCount();
    };
    const updateCount = () => {
      $('#testPeopleCount').textContent = selected.size ? `Vybráno: ${selected.size}` : '';
      $('#testPeopleNext').disabled = !selected.size;
    };
    ['testPeopleSearch', 'testPeopleDept', 'testPeopleTag'].forEach((id) => $(`#${id}`).addEventListener('input', refresh));
    $('#testPeopleAll').onchange = (event) => {
      visible().forEach((member) => { if (event.target.checked) selected.add(member.discordId); else selected.delete(member.discordId); });
      refresh();
    };
    $('#testPeopleCancel').onclick = () => { panel.innerHTML = ''; };
    $('#testPeopleNext').onclick = () => openBulkAssignDialog(members
      .filter((member) => selected.has(member.discordId))
      .map((member) => `${member.discordId}::${encodeURIComponent(`${member.callsign} ${member.fullName}`)}`));
    refresh();
  }

  async function openBulkAssignDialog(compositeValues) {
    const ownSections = await loadQuestionSectionsForPicker();
    bulkAssignUsers = compositeValues.map((value) => {
      const [discordId, encodedName] = value.split('::');
      return { discordId, userName: decodeURIComponent(encodedName || '') || null };
    });
    const dialog = $('#bulkAssignDialog');
    $('#bulkAssignTitle').textContent = `Zadání testu (${czechCount(bulkAssignUsers.length, 'člověk', 'lidé', 'lidí')})`;
    $('#bulkAssignHint').textContent = `Vybraní: ${bulkAssignUsers.map((u) => u.userName || u.discordId).join(', ')}. Témata se vybírají ze všech kapitol, ne jen z toho, co který uživatel přečetl.`;
    $('#bulkAssignMsg').textContent = '';
    setBulkTestType('questions');
    const realmList = data.realms.filter((realm) => realm.key !== 'all');
    $('#bulkAssignBody').innerHTML = realmList.map((realm) => {
      const realmCategories = categories.filter((category) => category.realm === realm.key);
      if (!realmCategories.length) return '';
      return `
      <details class="question-realm-group" open>
        <summary><b>${realm.icon} ${escapeHtml(realm.title)}</b></summary>
        <div class="question-category-list">
          ${realmCategories.map((category) => {
            const realTopics = [
              ...category.topics.filter((topic) => !topic.reference),
              ...ownSections.filter((section) => section.categoryKey === category.key).map(questionSectionTopic),
            ];
            if (!realTopics.length) return '';
            return `
            <details class="question-category-group">
              <summary><b>${escapeHtml(category.title)}</b></summary>
              <div class="question-topic-list">
                ${realTopics.map((topic) => `
                  <label class="topic-row test-select-row" data-search="${escapeHtml(topic.title.toLocaleLowerCase('cs'))}">
                    <span class="topic-row-icon">${topic.custom ? '❓' : topicIcon(topic)}</span>
                    <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b><span>${escapeHtml(category.title)}${topic.custom ? ' · vlastní sekce otázek' : ''}</span></span>
                    <input type="checkbox" class="test-select-checkbox bulk-test-select-checkbox" value="${escapeHtml(topic.id)}">
                  </label>`).join('')}
              </div>
            </details>`;
          }).join('')}
        </div>
      </details>`;
    }).join('');
    $$('.bulk-test-select-checkbox', $('#bulkAssignBody')).forEach((checkbox) => checkbox.onchange = updateBulkAssignButtonState);
    $('#bulkAssignSearchInput').value = '';
    updateBulkAssignButtonState();
    dialog.showModal();
  }

  function setBulkTestType(mode) {
    const toggle = $('#bulkTestTypeToggle');
    toggle.dataset.mode = mode;
    $$('.admin-tab', toggle).forEach((button) => button.classList.toggle('active', button.dataset.testType === mode));
    $('#bulkTestScenarioPicker').hidden = mode !== 'scenario';
    if (mode === 'scenario') loadBulkTestScenarioOptions();
    updateBulkAssignButtonState();
  }

  let bulkTestScenarioOptionsLoaded = false;

  async function loadBulkTestScenarioOptions() {
    if (bulkTestScenarioOptionsLoaded) return;
    const select = $('#bulkTestScenarioSelect');
    try {
      const response = await fetch('/api/admin/scenarios', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst situace.');
      const scenarios = result.scenarios || [];
      if (!scenarios.length) {
        select.innerHTML = '<option value="">Zatím nejsou žádné modelové situace</option>';
        return;
      }
      const byRealm = new Map();
      scenarios.forEach((scenario) => {
        if (!byRealm.has(scenario.realm)) byRealm.set(scenario.realm, []);
        byRealm.get(scenario.realm).push(scenario);
      });
      select.innerHTML = `<option value="">— vyber situaci —</option>${[...byRealm.entries()].map(([realmKey, list]) => `
        <optgroup label="${escapeHtml(realmNames[realmKey] || realmKey)}">
          ${list.map((scenario) => `<option value="${escapeHtml(scenario.id)}">${escapeHtml(scenario.title)}</option>`).join('')}
        </optgroup>`).join('')}`;
      bulkTestScenarioOptionsLoaded = true;
    } catch (error) {
      select.innerHTML = `<option value="">${escapeHtml(error.message || 'Nepodařilo se načíst situace.')}</option>`;
    }
  }

  function updateBulkAssignButtonState() {
    const checked = $$('.bulk-test-select-checkbox:checked', $('#bulkAssignBody'));
    const btn = $('#bulkAssignBtn');
    const scenarioMode = $('#bulkTestTypeToggle').dataset.mode === 'scenario';
    const scenarioOk = !scenarioMode || Boolean($('#bulkTestScenarioSelect').value);
    btn.disabled = checked.length < 5 || !scenarioOk;
    btn.textContent = `Zadat vybraným (${checked.length}/5+)`;
  }

  async function submitBulkAssign() {
    const checked = $$('.bulk-test-select-checkbox:checked', $('#bulkAssignBody'));
    const topicIds = checked.map((checkbox) => checkbox.value);
    if (topicIds.length < 5) return;
    const scenarioMode = $('#bulkTestTypeToggle').dataset.mode === 'scenario';
    const scenarioId = scenarioMode ? $('#bulkTestScenarioSelect').value : null;
    if (scenarioMode && !scenarioId) return;
    if (!confirm(`Zadat test (${czechCount(bulkAssignUsers.length, 'člověk', 'lidé', 'lidí')})? Každý se přepne do testovacího režimu.`)) return;

    const btn = $('#bulkAssignBtn');
    btn.disabled = true;
    btn.textContent = 'Zadávám…';
    $('#bulkAssignMsg').textContent = '';
    try {
      const response = await fetch('/api/admin/test/assign/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ users: bulkAssignUsers, topicIds, scenarioId: scenarioId || undefined }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Hromadné zadání selhalo.');
      const skippedText = result.skipped.length ? ` Přeskočeno: ${result.skipped.map((s) => `${s.userName || s.discordId} (${s.reason})`).join('; ')}` : '';
      $('#bulkAssignMsg').textContent = `Zadáno ${result.assigned} uživatelům.${skippedText}`;
      updateBulkAssignButtonState();
      if (state.adminTab === 'tests') loadAdminTests();
    } catch (error) {
      $('#bulkAssignMsg').textContent = error.message || 'Hromadné zadání selhalo.';
      updateBulkAssignButtonState();
    }
  }

  function bindBulkSelect({ listSelector, selectAllId, countId, actionButtons }) {
    const list = $(listSelector);
    const selectAll = $(`#${selectAllId}`);
    const countEl = $(`#${countId}`);
    if (!list || !selectAll) return;

    function checkedBoxes() {
      return $$('.bulk-select-checkbox', list).filter((box) => box.checked);
    }
    function refresh() {
      const checked = checkedBoxes();
      const visible = $$('.bulk-select-checkbox', list).filter((box) => !box.closest('[hidden]'));
      selectAll.checked = visible.length > 0 && visible.every((box) => box.checked);
      selectAll.indeterminate = checked.length > 0 && !selectAll.checked;
      countEl.textContent = checked.length ? `${checked.length} vybráno` : '';
      actionButtons.forEach(({ id }) => { $(`#${id}`).disabled = checked.length === 0; });
    }
    $$('.bulk-select-checkbox', list).forEach((box) => { box.onchange = refresh; });
    selectAll.onchange = () => {
      const visible = $$('.bulk-select-checkbox', list).filter((box) => !box.closest('[hidden]'));
      visible.forEach((box) => { box.checked = selectAll.checked; });
      refresh();
    };
    actionButtons.forEach(({ id, handler }) => {
      $(`#${id}`).onclick = () => handler(checkedBoxes().map((box) => box.value));
    });
    refresh();
  }

  async function loadAdminUsers() {
    const container = $('#adminList');
    try {
      const response = await fetch('/api/admin/users', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst data.');
      if (!result.users.length) {
        container.innerHTML = '<div class="empty-card">Zatím tu nikdo nemá uložená žádná data.</div>';
        return;
      }
      container.innerHTML = `
        <div class="admin-toolbar">
          <input type="search" class="admin-search" id="userSearchInput" placeholder="Hledat čtenáře…">
        </div>
        <div class="admin-list" id="userListBody">${result.users.map((user) => `
        <div class="admin-row-wrap">
          <div class="admin-row" data-discord-id="${escapeHtml(user.discordId)}" data-is-test-champion="${user.isTestChampion ? '1' : '0'}">
            <div class="admin-row-info">
              <b>${crownedNameHtml(user.displayName || user.username || 'Neznámý uživatel', user.isChampion, user.isTestChampion, user.isLegendChampion)}</b>
              <small>@${escapeHtml(user.username || '?')} · ID ${escapeHtml(user.discordId)}</small>
              <small>${user.favorites ?? 0} oblíbených · ${user.notes ?? 0} poznámek · ${user.read ?? 0} přečteno${user.updatedAt ? ' · naposledy ' + new Date(user.updatedAt).toLocaleDateString('cs') : ''}</small>
            </div>
            <div class="admin-row-actions">
              <button class="btn ghost admin-view-read" type="button">Zobrazit přečtené</button>
              <details class="row-menu">
                <summary class="btn ghost" aria-label="Další akce">⋯</summary>
                <div class="row-menu-list">
                  ${state.isSuperAdmin ? `<button class="admin-toggle-champion" type="button">${user.isTestChampion ? '🚫 Zrušit testovacího šampiona' : '🎯 Nastavit jako testovacího šampiona'}</button>` : ''}
                  <button class="admin-delete danger" type="button">Smazat data čtenáře</button>
                </div>
              </details>
            </div>
          </div>
        </div>`).join('')}</div>
        ${state.isSuperAdmin ? `<section class="admin-danger-zone">
          <div><b>Vynulovat streaky všem</b><small>Série denních otázek všech čtenářů začnou znovu od nuly. Nejde to vrátit.</small></div>
          <button type="button" class="btn ghost danger" id="resetStreaksBtn">Vynulovat streaky</button>
        </section>` : ''}`;
      $$('.admin-delete', container).forEach((button) => button.onclick = () => deleteAdminUser(button.closest('.admin-row').dataset.discordId, button));
      $$('.admin-view-read', container).forEach((button) => button.onclick = () => openReadDialog(button.closest('.admin-row').dataset.discordId));
      $$('.admin-toggle-champion', container).forEach((button) => button.onclick = () => toggleAdminChampion(button));
      // Only one ⋯ menu open at a time.
      $$('.row-menu', container).forEach((menu) => menu.addEventListener('toggle', () => {
        if (menu.open) $$('.row-menu[open]', container).forEach((other) => { if (other !== menu) other.open = false; });
      }));
      const resetStreaksBtn = $('#resetStreaksBtn');
      if (resetStreaksBtn) resetStreaksBtn.onclick = () => resetAllStreaks(resetStreaksBtn);
      bindSimpleAdminSearch('userSearchInput', '#userListBody', '.admin-row-wrap');
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst data.')}</div>`;
    }
  }

  async function toggleAdminChampion(button) {
    const row = button.closest('.admin-row');
    const discordId = row.dataset.discordId;
    const isCurrentlyChampion = row.dataset.isTestChampion === '1';
    if (!isCurrentlyChampion && !confirm('Nastavit tohoto uživatele jako testovacího šampiona sezóny? Odebere se tím titul komukoli, kdo ho měl teď.')) return;
    button.disabled = true;
    try {
      const response = await fetch('/api/admin/test-champion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ discordId: isCurrentlyChampion ? null : discordId }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se to nastavit.');
      loadAdminUsers();
      loadTestChampionBanner();
    } catch (error) {
      alert(error.message || 'Nepodařilo se to nastavit.');
      button.disabled = false;
    }
  }

  async function resetAllStreaks(button) {
    if (!confirm('Opravdu vynulovat aktuální sérii u otázky dne úplně všem čtenářům? Nejdelší dosažené série, odznaky a historie odpovědí zůstanou zachovány — smaže se jen živá série, takže zlatý titul zůstane dočasně neobsazený.')) return;
    button.disabled = true;
    const originalText = button.textContent;
    button.textContent = 'Nuluji…';
    try {
      const response = await fetch('/api/admin/reset-streaks', { method: 'POST', credentials: 'same-origin' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se to vynulovat.');
      loadAdminUsers();
      loadChampionBanner();
    } catch (error) {
      alert(error.message || 'Nepodařilo se to vynulovat.');
      button.disabled = false;
      button.textContent = originalText;
    }
  }

  async function deleteAdminUser(discordId, button) {
    if (!confirm('Opravdu trvale smazat poznámky a oblíbené tohoto uživatele?')) return;
    button.disabled = true;
    button.textContent = 'Mažu…';
    try {
      const response = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ discordId }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Smazání selhalo.');
      await loadAdminUsers();
    } catch (error) {
      alert(error.message || 'Smazání selhalo.');
      button.disabled = false;
      button.textContent = 'Smazat data';
    }
  }

  async function openReadDialog(discordId) {
    const body = $('#readListBody');
    const dialog = $('#readListDialog');
    $('#readListTitle').textContent = 'Přečtená témata';
    $('#readListAssignMsg').textContent = '';
    body.innerHTML = `<div class="empty-card">${skeletonHtml()}</div>`;
    dialog.dataset.discordId = discordId;
    setTestType('questions');
    dialog.showModal();
    try {
      const response = await fetch(`/api/admin/users?discordId=${encodeURIComponent(discordId)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst data.');
      const ownSections = (await loadQuestionSectionsForPicker()).map(questionSectionTopic);
      const readTopics = [...(result.read || []).map((id) => topicById.get(id)).filter((topic) => topic && !topic.reference), ...ownSections];
      const row = $(`.admin-row[data-discord-id="${CSS.escape(discordId)}"] b`);
      const userName = row ? row.textContent : 'uživatele';
      dialog.dataset.userName = userName;
      $('#readListTitle').textContent = `Přečtená témata — ${userName}`;
      if (!readTopics.length) {
        body.innerHTML = '<div class="empty-card">Zatím nic neoznačil/a jako přečtené.</div>';
        updateAssignButtonState();
        return;
      }
      const realmList = data.realms.filter((realm) => realm.key !== 'all');
      body.innerHTML = realmList.map((realm) => {
        const realmTopics = readTopics.filter((topic) => topic.categoryData.realm === realm.key);
        if (!realmTopics.length) return '';
        const topicsByCategory = new Map();
        realmTopics.forEach((topic) => {
          const key = topic.categoryData.key;
          if (!topicsByCategory.has(key)) topicsByCategory.set(key, []);
          topicsByCategory.get(key).push(topic);
        });
        return `
        <details class="question-realm-group" open>
          <summary><b>${realm.icon} ${escapeHtml(realm.title)}</b><small>${realmTopics.length} přečteno</small></summary>
          <div class="question-category-list">
            ${[...topicsByCategory.entries()].map(([categoryKey, topics]) => `
              <details class="question-category-group" open>
                <summary><b>${escapeHtml(topics[0].categoryData.title)}</b><small>${topics.length} přečteno</small></summary>
                <div class="question-topic-list">
                  ${topics.map((topic) => `
                    <label class="topic-row test-select-row" data-search="${escapeHtml(topic.title.toLocaleLowerCase('cs'))}">
                      <span class="topic-row-icon">${topic.custom ? '❓' : topicIcon(topic)}</span>
                      <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b><span>${escapeHtml(topic.categoryData.title)}${topic.custom ? ' · vlastní sekce otázek' : ''}</span></span>
                      <input type="checkbox" class="test-select-checkbox" value="${topic.id}" data-category="${topic.categoryData.key}">
                    </label>`).join('')}
                </div>
              </details>`).join('')}
          </div>
        </details>`;
      }).join('');
      $$('.test-select-checkbox', body).forEach((checkbox) => checkbox.onchange = updateAssignButtonState);
      $('#readListSearchInput').value = '';
      updateAssignButtonState();
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst data.')}</div>`;
      updateAssignButtonState();
    }
  }

  function updateAssignButtonState() {
    const checked = $$('.test-select-checkbox:checked', $('#readListBody'));
    const btn = $('#readListAssignBtn');
    const scenarioMode = $('#testTypeToggle').dataset.mode === 'scenario';
    const scenarioOk = !scenarioMode || Boolean($('#testScenarioSelect').value);
    btn.disabled = checked.length < 5 || !scenarioOk;
    btn.textContent = `Zadat test z vybraných (${checked.length}/5+)`;
    $('#readListPreviewBtn').disabled = checked.length < 1;
  }

  async function previewSelectedTestContent() {
    const checked = $$('.test-select-checkbox:checked', $('#readListBody'));
    const topicIds = checked.map((checkbox) => checkbox.value);
    if (!topicIds.length) return;
    const scenarioMode = $('#testTypeToggle').dataset.mode === 'scenario';
    const scenarioId = scenarioMode ? $('#testScenarioSelect').value : null;
    const dialog = $('#testPreviewDialog');
    const body = $('#testPreviewBody');
    body.innerHTML = `<div class="empty-card">${skeletonHtml()}</div>`;
    dialog.showModal();
    try {
      const response = await fetch('/api/admin/test/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ topicIds, scenarioId: scenarioId || undefined }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst náhled.');
      const topicBlocks = result.topics.map((entry) => {
        const topic = topicById.get(entry.topicId);
        const title = topic ? topic.title : entry.topicId;
        return `
        <div class="admin-row-wrap">
          <b>${escapeHtml(title)}</b>
          <div class="ticket-note-block"><small>${entry.questions.length} otázek</small>
            <ol>${entry.questions.map((q) => `<li><b>${escapeHtml(q.text)}</b><br><span class="mark-badge">${escapeHtml(q.answer || '(bez odpovědi)')}</span></li>`).join('')}</ol>
          </div>
        </div>`;
      }).join('');
      const scenarioBlock = result.scenario ? `
        <div class="admin-row-wrap">
          <b>🧭 Modelová situace: ${escapeHtml(result.scenario.title)}</b>
          <div class="ticket-note-block"><small>Úvod</small><p>${escapeHtml(result.scenario.intro || '(bez úvodu)')}</p></div>
        </div>` : '';
      body.innerHTML = topicBlocks + scenarioBlock || '<div class="empty-card">Vybraná témata zatím nemají žádné otázky.</div>';
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst náhled.')}</div>`;
    }
  }

  function setTestType(mode) {
    const toggle = $('#testTypeToggle');
    toggle.dataset.mode = mode;
    $$('.admin-tab', toggle).forEach((button) => button.classList.toggle('active', button.dataset.testType === mode));
    $('#testScenarioPicker').hidden = mode !== 'scenario';
    if (mode === 'scenario') loadTestScenarioOptions();
    updateAssignButtonState();
  }

  let testScenarioOptionsLoaded = false;

  async function loadTestScenarioOptions() {
    if (testScenarioOptionsLoaded) return;
    const select = $('#testScenarioSelect');
    try {
      const response = await fetch('/api/admin/scenarios', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst situace.');
      const scenarios = result.scenarios || [];
      if (!scenarios.length) {
        select.innerHTML = '<option value="">Zatím nejsou žádné modelové situace</option>';
        return;
      }
      const byRealm = new Map();
      scenarios.forEach((scenario) => {
        if (!byRealm.has(scenario.realm)) byRealm.set(scenario.realm, []);
        byRealm.get(scenario.realm).push(scenario);
      });
      select.innerHTML = `<option value="">— vyber situaci —</option>${[...byRealm.entries()].map(([realmKey, list]) => `
        <optgroup label="${escapeHtml(realmNames[realmKey] || realmKey)}">
          ${list.map((scenario) => `<option value="${escapeHtml(scenario.id)}">${escapeHtml(scenario.title)}</option>`).join('')}
        </optgroup>`).join('')}`;
      testScenarioOptionsLoaded = true;
    } catch (error) {
      select.innerHTML = `<option value="">${escapeHtml(error.message || 'Nepodařilo se načíst situace.')}</option>`;
    }
  }

  async function assignSelectedTest() {
    const dialog = $('#readListDialog');
    const discordId = dialog.dataset.discordId;
    const userName = dialog.dataset.userName;
    const checked = $$('.test-select-checkbox:checked', $('#readListBody'));
    const topicIds = checked.map((checkbox) => checkbox.value);
    if (topicIds.length < 5) return;
    const scenarioMode = $('#testTypeToggle').dataset.mode === 'scenario';
    const scenarioId = scenarioMode ? $('#testScenarioSelect').value : null;
    if (scenarioMode && !scenarioId) return;
    const scenarioNote = scenarioMode ? ' a modelovou situaci' : '';
    if (!confirm(`Zadat test uživateli ${userName}${scenarioNote}? Přepne se do testovacího režimu a nebude moct procházet materiály, dokud test neodešle.`)) return;

    const btn = $('#readListAssignBtn');
    btn.disabled = true;
    btn.textContent = 'Zadávám…';
    $('#readListAssignMsg').textContent = '';
    try {
      const response = await fetch('/api/admin/test/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ discordId, userName, topicIds, scenarioId: scenarioId || undefined }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Zadání testu selhalo.');
      $('#readListAssignMsg').textContent = `Test zadán (${result.test.questions.length} položek${scenarioMode ? ' včetně modelové situace' : ''}). Uživatel je teď v testovém režimu.`;
      updateAssignButtonState();
    } catch (error) {
      $('#readListAssignMsg').textContent = error.message || 'Zadání testu selhalo.';
      updateAssignButtonState();
    }
  }

  function statusLabel(status) {
    return { new: 'Nové', in_progress: 'Probíhá', done: 'Zpracováno' }[status] || status;
  }

  async function loadAdminReports() {
    const container = $('#adminList');
    try {
      const response = await fetch('/api/admin/reports', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst hlášení.');
      if (!result.reports.length) {
        container.innerHTML = '<div class="empty-card">Zatím žádná nahlášená nepřesnost.</div>';
        return;
      }
      container.innerHTML = `
        <div class="admin-toolbar"><input type="search" class="admin-search" id="reportSearchInput" placeholder="Hledat hlášení…"></div>
        <div class="bulk-bar" id="reportBulkBar">
          <label class="bulk-select-all"><input type="checkbox" id="reportSelectAll"> Vybrat vše</label>
          <span class="bulk-count" id="reportBulkCount"></span>
          <button class="btn ghost" type="button" id="reportBulkResolve" disabled>✅ Označit vybrané jako vyřešené</button>
        </div>
        <div class="admin-list" id="reportListBody">${result.reports.map((report) => `
        <div class="admin-row-wrap" data-search="${escapeHtml((report.topicTitle || report.topicId || '').toLocaleLowerCase('cs'))}">
          <input type="checkbox" class="bulk-select-checkbox" value="${escapeHtml(report.id)}">
          <button class="admin-row admin-report-row" type="button" data-report-id="${escapeHtml(report.id)}">
            <span class="status-dot status-${report.status}" aria-hidden="true"></span>
            <div class="admin-row-info">
              <b>${escapeHtml(report.topicTitle || report.topicId)}</b>
              <small>Nahlásil ${escapeHtml(report.reporterName || '?')}${report.createdAt ? ' · ' + new Date(report.createdAt).toLocaleString('cs') : ''}</small>
              <small>${report.assignedToName ? 'Převzal ' + escapeHtml(report.assignedToName) : 'Nepřiděleno'}</small>
            </div>
            <span class="status-pill status-${report.status}">${statusLabel(report.status)}</span>
          </button>
        </div>`).join('')}</div>`;
      $$('[data-report-id]', container).forEach((button) => button.onclick = () => openTicketDialog(button.dataset.reportId));
      bindSimpleAdminSearch('reportSearchInput', '#reportListBody', '.admin-row-wrap');
      bindBulkSelect({
        listSelector: '#reportListBody',
        selectAllId: 'reportSelectAll',
        countId: 'reportBulkCount',
        actionButtons: [{ id: 'reportBulkResolve', handler: bulkResolveReports }],
      });
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst hlášení.')}</div>`;
    }
  }

  async function bulkResolveReports(ids) {
    if (!confirm(`Označit ${ids.length} hlášení jako vyřešené?`)) return;
    try {
      const response = await fetch('/api/admin/reports/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ ids, status: 'done' }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Hromadná úprava selhala.');
      loadAdminReports();
    } catch (error) {
      alert(error.message || 'Hromadná úprava selhala.');
    }
  }

  let currentTicket = null;

  async function openTicketDialog(id) {
    try {
      const response = await fetch(`/api/admin/reports?id=${encodeURIComponent(id)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst hlášení.');
      currentTicket = result.report;
      fillTicketDialog();
      $('#ticketDialog').showModal();
    } catch (error) {
      alert(error.message || 'Nepodařilo se načíst hlášení.');
    }
  }

  function fillTicketDialog() {
    const ticket = currentTicket;
    $('#ticketTitle').textContent = ticket.topicTitle || ticket.topicId;
    $('#ticketMeta').textContent = `Nahlásil ${ticket.reporterName || '?'}${ticket.createdAt ? ' · ' + new Date(ticket.createdAt).toLocaleString('cs') : ''}`;
    $('#ticketReporterNote').textContent = ticket.note || '(bez poznámky)';
    $('#ticketStatus').value = ticket.status;
    $('#ticketAdminNote').value = ticket.adminNote || '';
    $('#ticketAssignInfo').textContent = ticket.assignedTo ? `Převzal: ${ticket.assignedTo.name}` : 'Nepřiděleno';
    $('#ticketClaimBtn').textContent = ticket.assignedTo && ticket.assignedTo.id === state.userId ? 'Uvolnit' : 'Převzít';
    $('#ticketDeleteBtn').hidden = !state.isSuperAdmin;
    $('#ticketStatusMsg').textContent = '';
  }

  async function deleteCurrentTicket() {
    if (!currentTicket) return;
    if (!confirm('Opravdu trvale smazat toto hlášení?')) return;
    try {
      const response = await fetch('/api/admin/reports', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ id: currentTicket.id }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Smazání hlášení selhalo.');
      $('#ticketDialog').close();
      currentTicket = null;
      if (state.adminTab === 'reports') loadAdminReports();
    } catch (error) {
      alert(error.message || 'Smazání hlášení selhalo.');
    }
  }

  async function updateTicket(body) {
    $('#ticketStatusMsg').textContent = 'Ukládám…';
    try {
      const response = await fetch('/api/admin/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Uložení selhalo.');
      currentTicket = result.report;
      fillTicketDialog();
      $('#ticketStatusMsg').textContent = 'Uloženo';
      if (state.adminTab === 'reports') loadAdminReports();
    } catch (error) {
      $('#ticketStatusMsg').textContent = error.message || 'Uložení selhalo.';
    }
  }

  // ---------- Otázky do testů ----------
  // Question topics = material topics (not reference ones) + own question
  // sections admins add under a chapter. Each needs 2–10 questions.
  const QUESTION_MIN = 2;
  const QUESTION_MAX = 10;
  let questionAdmin = { banks: {}, sections: [], filter: 'all', query: '' };
  let questionSectionsCache = null;

  async function fetchQuestionAdminData() {
    const response = await fetch('/api/admin/questions', { credentials: 'same-origin', cache: 'no-store' });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst otázky.');
    questionSectionsCache = result.sections || [];
    return result;
  }

  // Own sections for the test pickers (cached for the session, refreshed when the question page loads).
  async function loadQuestionSectionsForPicker() {
    if (questionSectionsCache) return questionSectionsCache;
    try { await fetchQuestionAdminData(); } catch { questionSectionsCache = []; }
    return questionSectionsCache;
  }

  const questionSectionTopic = (section) => {
    const category = categories.find((item) => item.key === section.categoryKey);
    return { id: section.id, title: section.title, custom: true, categoryData: category || { key: section.categoryKey, title: section.categoryKey, realm: '' } };
  };

  // every question topic of a chapter, own sections last
  function questionTopicsOf(category) {
    return [
      ...category.topics.filter((topic) => !topic.reference),
      ...questionAdmin.sections.filter((section) => section.categoryKey === category.key).map(questionSectionTopic),
    ];
  }

  function questionCountLabel(count) {
    if (!count) return 'Zatím bez otázek';
    return czechCount(count, 'otázka', 'otázky', 'otázek');
  }

  async function loadAdminQuestions() {
    const container = $('#adminList');
    try {
      const result = await fetchQuestionAdminData();
      questionAdmin = { ...questionAdmin, banks: result.banks || {}, sections: result.sections || [] };
      // a just-created section opens straight in the editor; otherwise start at the list
      if (questionEditorState?.fresh) {
        drawQuestionEditor(container);
        questionEditorState = { topicId: questionEditorState.topicId };
        return;
      }
      questionEditorState = null;
      drawQuestionList(container);
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst otázky.')}</div>`;
    }
  }

  function drawQuestionList(container) {
    const { banks, sections, filter } = questionAdmin;
    const realmList = data.realms.filter((realm) => realm.key !== 'all');
    const allTopics = categories.flatMap((category) => questionTopicsOf(category));
    const ready = allTopics.filter((topic) => (banks[topic.id] || []).length >= QUESTION_MIN).length;
    const missing = allTopics.length - ready;
    const matches = (topic) => {
      const count = (banks[topic.id] || []).length;
      if (filter === 'missing' && count >= QUESTION_MIN) return false;
      if (filter === 'own' && !topic.custom) return false;
      return true;
    };
    const rowHtml = (topic) => {
      const count = (banks[topic.id] || []).length;
      const short = count < QUESTION_MIN;
      return `<div class="qa-row${short ? ' short' : ''}" data-topic-id="${escapeHtml(topic.id)}" data-search="${escapeHtml(topic.title.toLocaleLowerCase('cs'))}">
        <button type="button" class="qa-row-main" data-qa-edit="${escapeHtml(topic.id)}">
          <b>${escapeHtml(topic.title)}${topic.custom ? ' <span class="qa-chip">vlastní sekce</span>' : ''}</b>
          <small>${escapeHtml(questionCountLabel(count))}${short ? ` · do testu potřeba aspoň ${QUESTION_MIN}` : ''}</small>
        </button>
        <span class="qa-count${short ? ' warn' : ''}" aria-hidden="true">${topic.custom ? count : `${count}/${QUESTION_MAX}`}</span>
        <span class="qa-go" aria-hidden="true">Upravit ›</span>
        ${topic.custom ? `<details class="row-menu qa-menu"><summary class="btn ghost small" aria-label="Možnosti sekce">⋯</summary><div class="row-menu-list">
          <button type="button" data-qa-section-edit="${escapeHtml(topic.id)}">Přejmenovat / přesunout</button>
          <button type="button" class="danger" data-qa-section-delete="${escapeHtml(topic.id)}">Smazat sekci</button>
        </div></details>` : ''}
      </div>`;
    };
    const body = realmList.map((realm) => {
      const realmCategories = categories.filter((category) => category.realm === realm.key);
      const groups = realmCategories.map((category) => {
        const topics = questionTopicsOf(category).filter(matches);
        if (!topics.length && filter !== 'all') return '';
        const all = questionTopicsOf(category);
        const okCount = all.filter((topic) => (banks[topic.id] || []).length >= QUESTION_MIN).length;
        return `<details class="qa-category"${filter !== 'all' ? ' open' : ''}>
          <summary><b>${escapeHtml(category.title)}</b><small>${okCount}/${all.length} s otázkami</small></summary>
          <div class="qa-rows">${topics.map(rowHtml).join('')}
            <button type="button" class="qa-add-here" data-qa-new-in="${escapeHtml(category.key)}">+ Nová sekce otázek v kapitole „${escapeHtml(category.title)}“</button>
          </div>
        </details>`;
      }).join('');
      if (!groups) return '';
      return `<section class="qa-realm"><h3><span aria-hidden="true">${realm.icon}</span> ${escapeHtml(realm.title)}</h3>${groups}</section>`;
    }).join('');
    container.innerHTML = `
      <div class="qa-toolbar">
        <input type="search" class="admin-search" id="questionSearchInput" placeholder="Hledat téma nebo sekci…" value="${escapeHtml(questionAdmin.query)}">
        <button class="btn primary" type="button" id="qaNewSection">+ Nová sekce otázek</button>
      </div>
      <div class="admin-subtabs qa-filters" role="tablist">
        <button type="button" class="admin-subtab${filter === 'all' ? ' active' : ''}" data-qa-filter="all">Vše (${allTopics.length})</button>
        <button type="button" class="admin-subtab${filter === 'missing' ? ' active' : ''}" data-qa-filter="missing">Chybí otázky (${missing})</button>
        <button type="button" class="admin-subtab${filter === 'own' ? ' active' : ''}" data-qa-filter="own">Vlastní sekce (${sections.length})</button>
      </div>
      <p class="qa-summary"><b>${ready} z ${allTopics.length}</b> témat má otázky do testu. Do testu se téma dá vybrat, když má aspoň ${QUESTION_MIN} otázky.</p>
      <div class="qa-list" id="questionRealmList">${body || `<div class="empty-card">${filter === 'own' ? 'Zatím žádná vlastní sekce. Přidej ji tlačítkem „Nová sekce otázek“.' : 'Všechna témata mají otázky.'}</div>`}</div>`;
    $('#qaNewSection').onclick = () => openQuestionSectionDialog(null);
    $$('[data-qa-new-in]', container).forEach((button) => button.onclick = () => openQuestionSectionDialog(null, button.dataset.qaNewIn));
    $$('[data-qa-filter]', container).forEach((button) => button.onclick = () => { questionAdmin.filter = button.dataset.qaFilter; drawQuestionList(container); });
    $$('[data-qa-edit]', container).forEach((button) => button.onclick = () => openQuestionEditor(button.dataset.qaEdit));
    $$('[data-qa-section-edit]', container).forEach((button) => button.onclick = () => openQuestionSectionDialog(sections.find((section) => section.id === button.dataset.qaSectionEdit)));
    $$('[data-qa-section-delete]', container).forEach((button) => button.onclick = () => deleteQuestionSection(sections.find((section) => section.id === button.dataset.qaSectionDelete)));
    const search = $('#questionSearchInput');
    const applySearch = () => {
      questionAdmin.query = search.value;
      const query = search.value.trim().toLocaleLowerCase('cs');
      $$('.qa-row', container).forEach((row) => { row.hidden = Boolean(query) && !row.dataset.search.includes(query); });
      $$('.qa-category', container).forEach((group) => {
        const any = $$('.qa-row', group).some((row) => !row.hidden);
        group.hidden = Boolean(query) && !any;
        if (query) group.open = any;
      });
      $$('.qa-realm', container).forEach((realm) => { realm.hidden = Boolean(query) && !$$('.qa-category', realm).some((group) => !group.hidden); });
      $$('.qa-add-here', container).forEach((button) => { button.hidden = Boolean(query); });
    };
    search.oninput = applySearch;
    if (questionAdmin.query) applySearch();
  }

  function openQuestionSectionDialog(section, presetCategory = '') {
    const dialog = document.createElement('dialog');
    dialog.className = 'report-dialog qa-section-dialog';
    const current = section?.categoryKey || presetCategory;
    const realmList = data.realms.filter((realm) => realm.key !== 'all');
    dialog.innerHTML = `<form class="report-box" method="dialog">
      <b>${section ? 'Upravit sekci otázek' : 'Nová sekce otázek'}</b>
      <p class="dialog-hint">${section ? 'Přesunem do jiné kapitoly se přesunou i otázky a statistiky z testů.' : 'Sekce otázek, která není kapitolou materiálů — třeba „Radiokomunikace“ nebo „Interní předpisy“. Zařadí se pod vybranou kapitolu a vybírá se do testů stejně jako ostatní témata.'}</p>
      <label class="ticket-field"><small>Název sekce</small><input type="text" id="qaSectionTitle" maxlength="120" required value="${escapeHtml(section?.title || '')}" placeholder="např. Radiokomunikace"></label>
      <label class="ticket-field"><small>Patří do kapitoly</small><select id="qaSectionCategory" required>
        <option value="">— vyber kapitolu —</option>
        ${realmList.map((realm) => `<optgroup label="${escapeHtml(realm.title)}">${categories.filter((category) => category.realm === realm.key).map((category) => `<option value="${escapeHtml(category.key)}"${category.key === current ? ' selected' : ''}>${escapeHtml(category.title)}</option>`).join('')}</optgroup>`).join('')}
      </select></label>
      <small class="content-editor-error" id="qaSectionError" role="alert" hidden></small>
      <div class="report-actions">
        <button type="button" class="btn ghost" data-qa-close>Zrušit</button>
        <button type="submit" class="btn primary" id="qaSectionSave">${section ? 'Uložit' : 'Vytvořit a přidat otázky'}</button>
      </div>
    </form>`;
    document.body.appendChild(dialog);
    dialog.addEventListener('close', () => dialog.remove());
    $('[data-qa-close]', dialog).onclick = () => dialog.close();
    $('form', dialog).onsubmit = async (event) => {
      event.preventDefault();
      const error = $('#qaSectionError', dialog);
      error.hidden = true;
      try {
        const result = await postJson('/api/admin/question-sections', { id: section?.id, title: $('#qaSectionTitle', dialog).value, categoryKey: $('#qaSectionCategory', dialog).value });
        dialog.close();
        showToast(section ? 'Sekce uložena.' : 'Sekce vytvořena. Teď do ní přidej otázky.');
        questionSectionsCache = null;
        if (!section) questionEditorState = { topicId: result.section.id, fresh: true };
        await loadAdminQuestions();
      } catch (err) { error.textContent = err.message; error.hidden = false; }
    };
    dialog.showModal();
    $('#qaSectionTitle', dialog).focus();
  }

  async function deleteQuestionSection(section) {
    if (!section) return;
    const count = (questionAdmin.banks[section.id] || []).length;
    if (!confirm(`Smazat sekci „${section.title}“${count ? ` i s ${czechCount(count, 'otázkou', 'otázkami', 'otázkami')}` : ''}? Testy, které už někdo psal, zůstanou beze změny.`)) return;
    try {
      await postJson('/api/admin/question-sections', { id: section.id }, 'DELETE');
      showToast('Sekce smazána.');
      questionSectionsCache = null;
      await loadAdminQuestions();
    } catch (error) { alert(error.message); }
  }

  function filterAdminNestedList(listSelector, query, rowSelector = '.admin-row[data-search]') {
    const list = $(listSelector);
    if (!list) return;
    const normalized = query.trim().toLocaleLowerCase('cs');
    $$(rowSelector, list).forEach((row) => {
      row.hidden = Boolean(normalized) && !(row.dataset.search || '').includes(normalized);
    });
    $$('.question-category-group', list).forEach((group) => {
      const anyVisible = $$(rowSelector, group).some((row) => !row.hidden);
      group.hidden = Boolean(normalized) && !anyVisible;
      if (normalized) group.open = anyVisible;
    });
    $$('.question-realm-group', list).forEach((group) => {
      const anyVisible = $$(rowSelector, group).some((row) => !row.hidden);
      group.hidden = Boolean(normalized) && !anyVisible;
      group.open = normalized ? anyVisible : true;
    });
  }

  // The question editor replaces the list on the page (no modal): numbered
  // cards, reorder, a save bar that says whether there are unsaved changes.
  let questionEditorState = null; // { topicId, fresh }

  function questionTopicInfo(topicId) {
    const topic = topicById.get(topicId);
    if (topic) return { title: topic.title, category: topic.categoryData, custom: false };
    const section = questionAdmin.sections.find((item) => item.id === topicId);
    if (section) {
      const category = categories.find((item) => item.key === section.categoryKey);
      return { title: section.title, category, custom: true };
    }
    return { title: topicId, category: null, custom: false };
  }

  function openQuestionEditor(topicId) {
    questionEditorState = { topicId };
    const container = $('#adminList');
    drawQuestionEditor(container);
    container.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -96);
  }

  function closeQuestionEditor(force = false) {
    const form = $('#qaEditor');
    const topicIdBefore = questionEditorState?.topicId || '';
    questionEditorState = null;
    window.removeEventListener('beforeunload', questionEditorUnload);
    const container = $('#adminList');
    drawQuestionList(container);
    const row = $(`.qa-row[data-topic-id="${CSS.escape(topicIdBefore)}"]`, container);
    if (row) { row.closest('.qa-category').open = true; row.scrollIntoView({ block: 'center' }); }
    return true;
  }

  function questionEditorUnload(event) {
    if ($('#qaEditor')?.dataset.dirty === '1') { event.preventDefault(); event.returnValue = ''; }
  }

  let questionAnswerHint = 'uvidí ji admin při hodnocení a člen na kartičkách při procvičování, v testu ne';
  function questionCardHtml(question, index) {
    return `<li class="qa-card">
      <div class="qa-card-head">
        <b class="qa-card-no">Otázka ${index + 1}</b>
        <div class="qa-card-tools">
          <button type="button" class="btn ghost small" data-qa-up title="Posunout nahoru" aria-label="Posunout nahoru">↑</button>
          <button type="button" class="btn ghost small" data-qa-down title="Posunout dolů" aria-label="Posunout dolů">↓</button>
          <button type="button" class="btn ghost small danger" data-qa-remove>Odebrat</button>
        </div>
      </div>
      <label class="qa-field"><span>Znění otázky</span>
        <textarea class="qa-text" rows="2" maxlength="500" placeholder="Na co se ptáme…">${escapeHtml(question.text || '')}</textarea></label>
      <label class="qa-field qa-field-answer"><span>Správná odpověď <em>(nepovinné — ${questionAnswerHint})</em></span>
        <textarea class="qa-answer" rows="2" maxlength="1000" placeholder="Co má odpověď obsahovat…">${escapeHtml(question.answer || '')}</textarea></label>
    </li>`;
  }

  // Site-wide question editor context (Administrace → Otázky do testů).
  function adminQuestionEditorCtx() {
    const { topicId, fresh } = questionEditorState;
    const info = questionTopicInfo(topicId);
    const realm = info.category ? data.realms.find((item) => item.key === info.category.realm) : null;
    return {
      backLabel: 'Otázky do testů',
      crumb: `${realm ? `${realm.icon} ${escapeHtml(realm.title)} · ` : ''}${escapeHtml(info.category?.title || '')}`,
      title: info.title,
      custom: info.custom,
      // own question sections have no upper limit
      max: info.custom ? Infinity : QUESTION_MAX,
      questions: questionAdmin.banks[topicId] || [],
      fresh,
      back: () => closeQuestionEditor(),
      save: async (questions) => {
        const result = await postJson('/api/admin/questions', { topicId, questions });
        questionAdmin.banks[topicId] = result.questions;
        questionEditorState = { topicId };
        return result.questions;
      },
    };
  }

  // The same card editor serves the department tests (Chief) with its own ctx.
  function drawQuestionEditor(container, ctx = adminQuestionEditorCtx()) {
    const { fresh, max } = ctx;
    questionAnswerHint = ctx.answerHint || 'uvidí ji admin při hodnocení a člen na kartičkách při procvičování, v testu ne';
    const saved = ctx.questions;
    const start = saved.length ? saved : Array.from({ length: QUESTION_MIN }, () => ({ text: '', answer: '' }));
    container.innerHTML = `
      <p><button type="button" class="back-link" data-qa-back>← ${escapeHtml(ctx.backLabel)}</button></p>
      <form class="qa-editor" id="qaEditor" onsubmit="return false" data-dirty="0">
        <header class="qa-editor-head">
          <small>${ctx.crumb}</small>
          <h2>${escapeHtml(ctx.title)}${ctx.custom ? ' <span class="qa-chip">vlastní sekce</span>' : ''}</h2>
          <p>${ctx.intro || `Do testu se z vybraných témat losuje 10 otázek. Téma potřebuje aspoň ${QUESTION_MIN} otázky${max === Infinity ? ', počet není omezený' : `, nejvíc jich může mít ${max}`}.`} Prázdné karty se neuloží.${fresh ? ' <b>Nová sekce je vytvořená — přidej do ní otázky a ulož.</b>' : ''}</p>
        </header>
        <ol class="qa-cards" id="qaCards">${start.map(questionCardHtml).join('')}</ol>
        <button type="button" class="qa-add" id="qaAdd">+ Přidat otázku</button>
        <div class="qa-savebar">
          <span class="qa-status" id="qaStatus" role="status"></span>
          <button type="button" class="btn ghost" data-qa-cancel>Zahodit změny</button>
          <button type="button" class="btn primary" id="qaSave">Uložit otázky</button>
        </div>
      </form>`;
    const form = $('#qaEditor');
    const list = $('#qaCards');
    const cards = () => $$('.qa-card', list);
    const filled = () => cards().map((card) => ({ text: $('.qa-text', card).value.trim(), answer: $('.qa-answer', card).value.trim() })).filter((item) => item.text);
    const refresh = () => {
      const all = cards();
      all.forEach((card, index) => {
        $('.qa-card-no', card).textContent = `Otázka ${index + 1}`;
        $('[data-qa-up]', card).disabled = index === 0;
        $('[data-qa-down]', card).disabled = index === all.length - 1;
        $('[data-qa-remove]', card).disabled = all.length <= 1;
      });
      const count = filled().length;
      $('#qaAdd').disabled = all.length >= max;
      $('#qaAdd').textContent = all.length >= max ? `Maximum je ${QUESTION_MAX} otázek` : `+ Přidat otázku (${max === Infinity ? all.length : `${all.length}/${max}`})`;
      const dirty = form.dataset.dirty === '1';
      const status = $('#qaStatus');
      status.className = `qa-status${count < QUESTION_MIN ? ' warn' : dirty ? ' dirty' : ''}`;
      status.textContent = count < QUESTION_MIN ? `Vyplněno ${count} z potřebných ${QUESTION_MIN} otázek` : dirty ? `Neuložené změny · ${czechCount(count, 'otázka', 'otázky', 'otázek')}` : `Uloženo · ${czechCount(count, 'otázka', 'otázky', 'otázek')}`;
      $('#qaSave').disabled = !dirty || count < QUESTION_MIN;
      $('[data-qa-cancel]', form).hidden = !dirty;
    };
    const markDirty = () => { form.dataset.dirty = '1'; refresh(); };
    form.addEventListener('input', markDirty);
    list.addEventListener('click', (event) => {
      const card = event.target.closest('.qa-card');
      if (!card) return;
      if (event.target.closest('[data-qa-up]') && card.previousElementSibling) { list.insertBefore(card, card.previousElementSibling); markDirty(); }
      else if (event.target.closest('[data-qa-down]') && card.nextElementSibling) { list.insertBefore(card.nextElementSibling, card); markDirty(); }
      else if (event.target.closest('[data-qa-remove]')) {
        const hasText = $('.qa-text', card).value.trim() || $('.qa-answer', card).value.trim();
        if (hasText && !confirm('Odebrat tuhle otázku?')) return;
        card.remove();
        markDirty();
      }
    });
    $('#qaAdd').onclick = () => {
      list.insertAdjacentHTML('beforeend', questionCardHtml({}, cards().length));
      refresh();
      $('.qa-text', list.lastElementChild).focus();
    };
    $('[data-qa-back]', container).onclick = () => {
      if (form.dataset.dirty === '1' && !confirm('Máš neuložené změny. Opravdu odejít bez uložení?')) return;
      window.removeEventListener('beforeunload', questionEditorUnload);
      ctx.back();
    };
    $('[data-qa-cancel]', form).onclick = () => {
      if (!confirm('Zahodit neuložené změny?')) return;
      drawQuestionEditor(container, { ...ctx, fresh: false });
    };
    $('#qaSave').onclick = async () => {
      const questions = filled();
      if (questions.length < QUESTION_MIN) return;
      $('#qaSave').disabled = true;
      $('#qaStatus').textContent = 'Ukládám…';
      try {
        const savedQuestions = await ctx.save(questions);
        showToast('Otázky uloženy.');
        drawQuestionEditor(container, { ...ctx, questions: savedQuestions, fresh: false });
      } catch (error) {
        $('#qaStatus').className = 'qa-status warn';
        $('#qaStatus').textContent = error.message || 'Uložení selhalo.';
        $('#qaSave').disabled = false;
      }
    };
    window.removeEventListener('beforeunload', questionEditorUnload);
    window.addEventListener('beforeunload', questionEditorUnload);
    refresh();
  }

  async function loadAdminScenarios() {
    const container = $('#adminList');
    try {
      const response = await fetch('/api/admin/scenarios', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst situace.');
      const scenarios = result.scenarios || [];
      container.innerHTML = `
        <div class="admin-toolbar">
          <input type="search" class="admin-search" id="scenarioSearchInput" placeholder="Hledat situaci…">
          <button class="btn primary" type="button" id="scenarioAddBtn">+ Nová situace</button>
        </div>
        <div class="admin-list" id="adminScenarioListBody">${scenarios.length ? scenarios.map((scenario) => `
          <div class="admin-row" data-scenario-id="${escapeHtml(scenario.id)}">
            <div class="admin-row-info">
              <b>${escapeHtml(scenario.title)}</b>
              <small>${escapeHtml(realmNames[scenario.realm] || scenario.realm)} · ${Object.keys(scenario.nodes || {}).length} uzlů</small>
            </div>
            <div class="admin-row-actions">
              <button class="btn ghost scenario-edit" type="button">Upravit</button>
              <button class="btn ghost admin-delete scenario-delete" type="button">Smazat</button>
            </div>
          </div>`).join('') : '<div class="empty-card">Zatím žádné modelové situace.</div>'}</div>`;
      $('#scenarioAddBtn').onclick = () => openScenarioEditor(null);
      $$('.scenario-edit', container).forEach((button) => {
        const id = button.closest('.admin-row').dataset.scenarioId;
        button.onclick = () => openScenarioEditor(scenarios.find((item) => item.id === id));
      });
      $$('.scenario-delete', container).forEach((button) => {
        const id = button.closest('.admin-row').dataset.scenarioId;
        button.onclick = () => deleteScenarioAdmin(id, button);
      });
      bindSimpleAdminSearch('scenarioSearchInput', '#adminScenarioListBody', '.admin-row');
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst situace.')}</div>`;
    }
  }

  async function deleteScenarioAdmin(id, button) {
    if (!confirm('Opravdu trvale smazat tuto modelovou situaci?')) return;
    button.disabled = true;
    try {
      const response = await fetch('/api/admin/scenarios', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Smazání selhalo.');
      loadAdminScenarios();
    } catch (error) {
      alert(error.message || 'Smazání selhalo.');
      button.disabled = false;
    }
  }

  let scenarioEditorId = null;

  function newScenarioNodeData(prompt = '') {
    return {
      id: 'n' + Math.random().toString(36).slice(2, 10),
      prompt,
      terminal: false,
      outcome: 'good',
      debrief: '',
      choices: [{ label: '', next: '', feedback: '' }, { label: '', next: '', feedback: '' }],
    };
  }

  function scenarioChoiceRowHtml(choice) {
    return `<div class="scenario-choice-row" data-next="${escapeHtml(choice.next || '')}">
      <input class="scenario-choice-label" type="text" maxlength="200" placeholder="Text volby…" value="${escapeHtml(choice.label || '')}">
      <select class="scenario-choice-next"></select>
      <input class="scenario-choice-feedback" type="text" maxlength="300" placeholder="Krátká zpětná vazba (nepovinné)…" value="${escapeHtml(choice.feedback || '')}">
      <button type="button" class="btn ghost scenario-choice-remove">✕</button>
    </div>`;
  }

  function scenarioNodeCardHtml(node, index) {
    const choices = node.choices && node.choices.length ? node.choices : [{ label: '', next: '', feedback: '' }, { label: '', next: '', feedback: '' }];
    return `<div class="scenario-node-card" data-node-id="${escapeHtml(node.id)}">
      <div class="scenario-node-head">
        <b>Uzel ${index + 1}${index === 0 ? ' (start)' : ''}</b>
        <button type="button" class="btn ghost scenario-node-remove">✕ Smazat uzel</button>
      </div>
      <textarea class="scenario-node-prompt" rows="3" maxlength="800" placeholder="Co se děje / co vidíš na místě…">${escapeHtml(node.prompt || '')}</textarea>
      <label class="scenario-terminal-toggle"><input type="checkbox" class="scenario-node-terminal"${node.terminal ? ' checked' : ''}> Toto je konec situace</label>
      <div class="scenario-terminal-fields"${node.terminal ? '' : ' hidden'}>
        <select class="scenario-node-outcome">
          <option value="good"${node.outcome === 'good' ? ' selected' : ''}>✅ Dobrý konec</option>
          <option value="neutral"${node.outcome === 'neutral' ? ' selected' : ''}>➖ Neutrální konec</option>
          <option value="bad"${node.outcome === 'bad' ? ' selected' : ''}>❌ Špatný konec</option>
        </select>
        <textarea class="scenario-node-debrief" rows="3" maxlength="800" placeholder="Shrnutí / vysvětlení konce…">${escapeHtml(node.debrief || '')}</textarea>
      </div>
      <div class="scenario-choice-list"${node.terminal ? ' hidden' : ''}>
        ${choices.map((choice) => scenarioChoiceRowHtml(choice)).join('')}
      </div>
      <button type="button" class="btn ghost scenario-choice-add"${node.terminal ? ' hidden' : ''}>+ Přidat možnost</button>
    </div>`;
  }

  function refreshScenarioNodeOptions() {
    const list = $('#scenarioNodeList');
    const cards = $$('.scenario-node-card', list);
    const options = cards.map((card, index) => {
      const promptText = $('.scenario-node-prompt', card).value.trim();
      $('.scenario-node-head b', card).textContent = `Uzel ${index + 1}${index === 0 ? ' (start)' : ''}`;
      return { id: card.dataset.nodeId, label: `Uzel ${index + 1}${promptText ? ' — ' + promptText.slice(0, 30) : ''}` };
    });
    $$('.scenario-choice-row', list).forEach((row) => {
      const select = $('.scenario-choice-next', row);
      const wanted = row.dataset.next || '';
      select.innerHTML = '<option value="">— vyber uzel —</option>' + options.map((opt) => `<option value="${escapeHtml(opt.id)}">${escapeHtml(opt.label)}</option>`).join('');
      select.value = options.some((opt) => opt.id === wanted) ? wanted : '';
    });
    $$('.scenario-node-remove', list).forEach((button) => { button.disabled = cards.length <= 2; });
  }

  function updateScenarioChoiceButtons(card) {
    const rows = $$('.scenario-choice-row', card);
    $$('.scenario-choice-remove', card).forEach((button) => { button.disabled = rows.length <= 2; });
    $('.scenario-choice-add', card).disabled = rows.length >= 4;
  }

  function bindScenarioChoiceRowEvents(row, card) {
    const select = $('.scenario-choice-next', row);
    select.onchange = () => { row.dataset.next = select.value; };
    $('.scenario-choice-remove', row).onclick = () => {
      if ($$('.scenario-choice-row', card).length <= 2) return;
      row.remove();
      updateScenarioChoiceButtons(card);
    };
  }

  function bindScenarioNodeCardEvents(card) {
    const terminalCheckbox = $('.scenario-node-terminal', card);
    const terminalFields = $('.scenario-terminal-fields', card);
    const choiceList = $('.scenario-choice-list', card);
    const addChoiceBtn = $('.scenario-choice-add', card);

    terminalCheckbox.onchange = () => {
      const isTerminal = terminalCheckbox.checked;
      terminalFields.hidden = !isTerminal;
      choiceList.hidden = isTerminal;
      addChoiceBtn.hidden = isTerminal;
    };
    $('.scenario-node-prompt', card).addEventListener('input', refreshScenarioNodeOptions);
    $('.scenario-node-remove', card).onclick = () => {
      if ($$('.scenario-node-card', $('#scenarioNodeList')).length <= 2) return;
      card.remove();
      refreshScenarioNodeOptions();
    };
    addChoiceBtn.onclick = () => {
      if ($$('.scenario-choice-row', choiceList).length >= 4) return;
      choiceList.insertAdjacentHTML('beforeend', scenarioChoiceRowHtml({ label: '', next: '', feedback: '' }));
      bindScenarioChoiceRowEvents(choiceList.lastElementChild, card);
      refreshScenarioNodeOptions();
      updateScenarioChoiceButtons(card);
    };
    $$('.scenario-choice-row', choiceList).forEach((row) => bindScenarioChoiceRowEvents(row, card));
    updateScenarioChoiceButtons(card);
  }

  function openScenarioEditor(scenario) {
    scenarioEditorId = scenario ? scenario.id : null;
    $('#scenarioEditorTitle').textContent = scenario ? `Upravit — ${scenario.title}` : 'Nová modelová situace';
    $('#scenarioTitleInput').value = scenario?.title || '';
    $('#scenarioRealmSelect').value = scenario?.realm || 'field';
    $('#scenarioIntroInput').value = scenario?.intro || '';

    let nodes;
    if (scenario) {
      nodes = Object.entries(scenario.nodes).map(([id, node]) => ({ id, ...node }));
      nodes.sort((a, b) => (a.id === scenario.startNode ? -1 : b.id === scenario.startNode ? 1 : 0));
    } else {
      nodes = [newScenarioNodeData(), { ...newScenarioNodeData(), terminal: true, choices: [] }];
    }

    $('#scenarioNodeList').innerHTML = nodes.map((node, index) => scenarioNodeCardHtml(node, index)).join('');
    $$('.scenario-node-card', $('#scenarioNodeList')).forEach((card) => bindScenarioNodeCardEvents(card));
    refreshScenarioNodeOptions();
    $('#scenarioEditorMsg').textContent = '';
    $('#scenarioEditorDialog').showModal();
  }

  async function saveScenarioEditor(event) {
    event.preventDefault();
    const title = $('#scenarioTitleInput').value.trim();
    const realm = $('#scenarioRealmSelect').value;
    const intro = $('#scenarioIntroInput').value.trim();
    if (!title) {
      $('#scenarioEditorMsg').textContent = 'Zadej název situace.';
      return;
    }

    const cards = $$('.scenario-node-card', $('#scenarioNodeList'));
    if (cards.length < 2) {
      $('#scenarioEditorMsg').textContent = 'Situace potřebuje alespoň 2 uzly.';
      return;
    }

    const nodes = cards.map((card) => {
      const id = card.dataset.nodeId;
      const prompt = $('.scenario-node-prompt', card).value.trim();
      const terminal = $('.scenario-node-terminal', card).checked;
      if (terminal) {
        return {
          id,
          prompt,
          terminal: true,
          outcome: $('.scenario-node-outcome', card).value,
          debrief: $('.scenario-node-debrief', card).value.trim(),
        };
      }
      const choices = $$('.scenario-choice-row', card)
        .map((row) => ({
          label: $('.scenario-choice-label', row).value.trim(),
          next: $('.scenario-choice-next', row).value,
          feedback: $('.scenario-choice-feedback', row).value.trim(),
        }))
        .filter((choice) => choice.label && choice.next);
      return { id, prompt, terminal: false, choices };
    });

    if (nodes.some((node) => !node.prompt)) {
      $('#scenarioEditorMsg').textContent = 'Každý uzel potřebuje text.';
      return;
    }
    if (nodes.some((node) => node.terminal && !node.debrief)) {
      $('#scenarioEditorMsg').textContent = 'Každý konec potřebuje shrnutí.';
      return;
    }
    if (nodes.some((node) => !node.terminal && node.choices.length < 2)) {
      $('#scenarioEditorMsg').textContent = 'Každý uzel, který není konec, potřebuje alespoň 2 vyplněné možnosti (text i cílový uzel).';
      return;
    }
    if (!nodes.some((node) => node.terminal)) {
      $('#scenarioEditorMsg').textContent = 'Situace potřebuje alespoň jeden konec.';
      return;
    }

    $('#scenarioEditorMsg').textContent = 'Ukládám…';
    try {
      const response = await fetch('/api/admin/scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ id: scenarioEditorId, title, realm, intro, nodes }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Uložení selhalo.');
      $('#scenarioEditorMsg').textContent = 'Uloženo.';
      setTimeout(() => { $('#scenarioEditorDialog').close(); loadAdminScenarios(); }, 500);
    } catch (error) {
      $('#scenarioEditorMsg').textContent = error.message || 'Uložení selhalo.';
    }
  }

  function testStatusLabel(status) {
    return { in_progress: 'Probíhá', submitted: 'Odevzdáno', cancelled: 'Zrušeno' }[status] || status;
  }


  async function loadAdminTests() {
    const container = $('#adminList');
    try {
      const response = await fetch('/api/admin/tests', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst testy.');
      const testRow = (test) => `
        <div class="admin-row-wrap">
          ${state.isSuperAdmin ? `<input type="checkbox" class="bulk-select-checkbox" value="${escapeHtml(test.discordId)}::${escapeHtml(test.id)}">` : ''}
          <button class="admin-row admin-report-row" type="button" data-discord-id="${escapeHtml(test.discordId)}" data-test-id="${escapeHtml(test.id)}">
            <span class="status-dot status-${myTestDotClass(test)}" aria-hidden="true"></span>
            <div class="admin-row-info">
              <b>${escapeHtml(test.userName || test.discordId)}</b>
              <small>Zadal ${escapeHtml(test.assignedByName || '?')}${test.assignedAt ? ' · ' + new Date(test.assignedAt).toLocaleString('cs') : ''}</small>
              <small>${test.questionCount ?? '?'} otázek${test.departmentName ? ` · test oddělení ${escapeHtml(test.departmentName)}` : ''}</small>
            </div>
            <span class="status-pill status-${myTestDotClass(test)}">${myTestLabel(test)}</span>
          </button>
        </div>`;
      // What needs doing first: submitted tests waiting for a grade.
      const groups = [
        ['Čeká na opravu', result.tests.filter((test) => test.status !== 'in_progress' && test.status !== 'cancelled' && !test.grade)],
        ['Čeká na vyplnění', result.tests.filter((test) => test.status === 'in_progress')],
        ['Hotové', result.tests.filter((test) => test.grade || test.status === 'cancelled')],
      ];
      container.innerHTML = `
        <div class="admin-toolbar">
          <button type="button" class="btn primary" id="testAssignBtn">+ Zadat test</button>
          ${result.tests.length ? '<input type="search" class="admin-search" id="testSearchInput" placeholder="Hledat test…">' : ''}
        </div>
        <div id="testAssignPanel"></div>
        ${!result.tests.length ? '<div class="empty-card">Zatím žádný zadaný test.</div>' : `
        ${state.isSuperAdmin ? `
        <div class="bulk-bar" id="testBulkBar">
          <label class="bulk-select-all"><input type="checkbox" id="testSelectAll"> Vybrat vše</label>
          <span class="bulk-count" id="testBulkCount"></span>
          <button class="btn ghost admin-delete" type="button" id="testBulkDelete" disabled>🗑 Smazat vybrané</button>
        </div>` : ''}
        <div class="admin-list" id="testListBody">${groups.filter(([, list]) => list.length).map(([title, list]) => `
          <h3 class="admin-group-title">${title} <span>${list.length}</span></h3>
          ${list.map(testRow).join('')}`).join('')}</div>`}`;
      $('#testAssignBtn').onclick = () => openTestPeoplePicker();
      if (!result.tests.length) return;
      $$('[data-test-id]', container).forEach((button) => button.onclick = () => openTestDetail(button.dataset.discordId, button.dataset.testId));
      bindSimpleAdminSearch('testSearchInput', '#testListBody', '.admin-row-wrap');
      if (state.isSuperAdmin) {
        bindBulkSelect({
          listSelector: '#testListBody',
          selectAllId: 'testSelectAll',
          countId: 'testBulkCount',
          actionButtons: [{ id: 'testBulkDelete', handler: bulkDeleteTests }],
        });
      }
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst testy.')}</div>`;
    }
  }

  async function bulkDeleteTests(compositeIds) {
    if (!confirm(`Opravdu trvale smazat ${compositeIds.length} testů?`)) return;
    const items = compositeIds.map((value) => {
      const [discordId, testId] = value.split('::');
      return { discordId, testId };
    });
    try {
      const response = await fetch('/api/admin/tests/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ items }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Hromadné smazání selhalo.');
      loadAdminTests();
    } catch (error) {
      alert(error.message || 'Hromadné smazání selhalo.');
    }
  }

  let currentTestDetail = null;
  // set by the department Testy page so the list refreshes after grading
  let testDetailOnChange = null;

  async function openTestDetail(discordId, testId) {
    const body = $('#testDetailBody');
    body.innerHTML = `<div class="empty-card">${skeletonHtml()}</div>`;
    $('#testDetailCancelBtn').hidden = true;
    $('#testDetailGrade').hidden = true;
    $('#testDetailDeleteBtn').hidden = !state.isSuperAdmin;
    $('#testDetailDialog').showModal();
    try {
      const response = await fetch(`/api/admin/tests?discordId=${encodeURIComponent(discordId)}&id=${encodeURIComponent(testId)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst test.');
      const test = result.test;
      currentTestDetail = test;
      $('#testDetailTitle').textContent = `Test — ${test.userName || test.discordId}`;
      $('#testDetailCancelBtn').hidden = test.status !== 'in_progress';
      $('#testDetailCancelBtn').dataset.discordId = discordId;
      renderTestDetailBody(test);
      $('#testDetailGrade').hidden = test.status !== 'submitted';
      updateGradeButtons(test.grade);
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst test.')}</div>`;
    }
  }

  function testScenarioAnswerBlock(question, answer) {
    if (!answer || !answer.outcome) {
      return '<div class="ticket-note-block"><small>Výsledek</small><p>(zatím nedokončeno)</p></div>';
    }
    const outcome = scenarioOutcomeCopy[answer.outcome] || scenarioOutcomeCopy.neutral;
    const path = Array.isArray(answer.path) ? answer.path : [];
    return `
      <div class="ticket-note-block">
        <small>Dosažený konec</small>
        <p><span class="scenario-outcome-badge ${outcome.className}">${outcome.label}</span></p>
      </div>
      ${path.length ? `<div class="ticket-note-block"><small>Zvolené kroky</small><ol class="test-scenario-path">${path.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol></div>` : ''}`;
  }

  function renderTestDetailBody(test) {
    const body = $('#testDetailBody');
    const canMark = test.status === 'submitted';
    body.innerHTML = `
      <p class="dialog-hint">Zadal ${escapeHtml(test.assignedBy?.name || '?')}${test.assignedAt ? ' · ' + new Date(test.assignedAt).toLocaleString('cs') : ''} · stav: ${testStatusLabel(test.status)}</p>
      ${test.questions.map((question, index) => `
        <div class="test-question">
          <b>${index + 1}. ${question.type === 'scenario' ? 'Modelová situace: ' + escapeHtml(question.scenarioTitle || '') : escapeHtml(question.text)}</b>
          ${question.type === 'scenario'
            ? testScenarioAnswerBlock(question, test.answers?.[question.id])
            : `<div class="ticket-note-block"><small>Odpověď uživatele</small><p>${escapeHtml(test.answers?.[question.id] || '(zatím bez odpovědi)')}</p></div>
               ${question.answer ? `<div class="ticket-note-block answer-key"><small>Správná odpověď (vidí jen admini)</small><p>${escapeHtml(question.answer)}</p></div>` : ''}`}
          ${canMark ? `
          <div class="grade-buttons">
            <button type="button" class="btn ghost grade-pass question-mark-btn${question.markedCorrect === true ? ' active' : ''}" data-question-id="${question.id}" data-correct="true">✅ Správně</button>
            <button type="button" class="btn ghost grade-fail question-mark-btn${question.markedCorrect === false ? ' active' : ''}" data-question-id="${question.id}" data-correct="false">❌ Špatně</button>
          </div>` : ''}
        </div>`).join('')}`;
    $$('.question-mark-btn', body).forEach((button) => {
      button.onclick = () => markCurrentTestQuestion(button.dataset.questionId, button.dataset.correct === 'true');
    });
  }

  async function markCurrentTestQuestion(questionId, correct) {
    if (!currentTestDetail) return;
    const question = currentTestDetail.questions.find((item) => item.id === questionId);
    const nextCorrect = question && question.markedCorrect === correct ? null : correct;
    try {
      const response = await fetch('/api/admin/test/mark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ discordId: currentTestDetail.discordId, testId: currentTestDetail.id, questionId, correct: nextCorrect }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Označení selhalo.');
      currentTestDetail = result.test;
      renderTestDetailBody(currentTestDetail);
    } catch (error) {
      alert(error.message || 'Označení selhalo.');
    }
  }

  function updateGradeButtons(grade) {
    $('#testDetailGradeInfo').textContent = grade === 'passed' ? '✅ Označeno jako prošel/a' : grade === 'failed' ? '❌ Označeno jako neprošel/a' : 'Zatím nevyhodnoceno';
    $('#testDetailPassBtn').classList.toggle('active', grade === 'passed');
    $('#testDetailFailBtn').classList.toggle('active', grade === 'failed');
  }

  async function deleteCurrentTestRecord() {
    if (!currentTestDetail) return;
    if (!confirm('Opravdu trvale smazat tento test?')) return;
    try {
      const response = await fetch('/api/admin/tests', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ discordId: currentTestDetail.discordId, testId: currentTestDetail.id }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Smazání testu selhalo.');
      $('#testDetailDialog').close();
      currentTestDetail = null;
      if (state.adminTab === 'tests') loadAdminTests();
    } catch (error) {
      alert(error.message || 'Smazání testu selhalo.');
    }
  }

  async function gradeCurrentTest(grade) {
    if (!currentTestDetail) return;
    const nextGrade = currentTestDetail.grade === grade ? null : grade;
    try {
      const response = await fetch('/api/admin/test/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ discordId: currentTestDetail.discordId, testId: currentTestDetail.id, grade: nextGrade }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Uložení hodnocení selhalo.');
      currentTestDetail = result.test;
      updateGradeButtons(currentTestDetail.grade);
      if (state.adminTab === 'tests') loadAdminTests();
    } catch (error) {
      alert(error.message || 'Uložení hodnocení selhalo.');
    }
  }

  function myTestLabel(test) {
    if (test.status === 'in_progress') return 'Probíhá';
    if (test.status === 'cancelled') return 'Zrušeno';
    if (test.grade === 'passed') return '✅ Prošel/a';
    if (test.grade === 'failed') return '❌ Neprošel/a';
    return 'Čeká na vyhodnocení';
  }

  function myTestDotClass(test) {
    if (test.status === 'in_progress') return 'in_progress';
    if (test.status === 'cancelled') return 'new';
    if (test.grade === 'passed') return 'done';
    if (test.grade === 'failed') return 'new';
    return 'in_progress';
  }

  function questionMarkBadge(markedCorrect) {
    if (markedCorrect === true) return ' <span class="mark-badge mark-correct">✅ Správně</span>';
    if (markedCorrect === false) return ' <span class="mark-badge mark-incorrect">❌ Špatně</span>';
    return '';
  }

  async function renderMyTests() {
    document.title = 'Moje testy · EMS Internal System';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>MOJE</div><h1>Moje testy</h1><p>Testy, které ti zadal správce, a jejich výsledky.</p></header>
      <div id="myWeakTopics"></div>
      <div id="mySeasonTrend"></div>
      <div class="admin-toolbar" id="myTestsToolbar" hidden>
        <select id="myTestsCategoryFilter"><option value="">Všechny kapitoly</option></select>
        <select id="myTestsSort">
          <option value="date-desc">Nejnovější první</option>
          <option value="date-asc">Nejstarší první</option>
          <option value="score-desc">Nejlepší skóre</option>
          <option value="score-asc">Nejhorší skóre</option>
        </select>
      </div>
      <div id="myTestsList"><div class="empty-card">${skeletonHtml()}</div></div>`;
    $('#myTestsCategoryFilter').onchange = renderMyTestsList;
    $('#myTestsSort').onchange = renderMyTestsList;
    await loadMyTests();
    loadMyWeakTopics();
    loadMySeasonTrend();
  }

  async function loadMyTests() {
    const container = $('#myTestsList');
    try {
      const response = await fetch('/api/mytests', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst testy.');
      state.myTestsCache = result.tests;
      if (!result.tests.length) {
        container.innerHTML = '<div class="empty-card">Zatím ti nikdo nezadal žádný test.</div>';
        return;
      }
      const categoryKeys = [...new Set(result.tests.flatMap((t) => t.sourceTopics.map((id) => id.split('/')[0])))]
        .filter((key) => categoryByKey.has(key))
        .sort((a, b) => categoryByKey.get(a).title.localeCompare(categoryByKey.get(b).title, 'cs'));
      $('#myTestsCategoryFilter').innerHTML = `<option value="">Všechny kapitoly</option>${categoryKeys.map((key) => `<option value="${key}">${escapeHtml(categoryByKey.get(key).title)}</option>`).join('')}`;
      $('#myTestsToolbar').hidden = false;
      renderMyTestsList();
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst testy.')}</div>`;
    }
  }

  let practiceState = null;

  const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

  function renderPracticeMenu() {
    document.title = 'Procvičování · EMS Internal System';
    practiceState = null;
    const cards = categories.map((category) => `
      <button class="practice-pick tilt-card" type="button" data-practice-category="${category.key}">
        <span class="practice-pick-icon">${categoryIcons[category.key] || '📚'}</span>
        <span class="practice-pick-title">${escapeHtml(category.title)}</span>
      </button>`).join('');
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>ZNALOSTI A VÝCVIK</div><h1>Procvičování</h1><p>Vyber si kapitolu a projdi si náhodné otázky z její otázkové banky — vybíráš ze čtyř odpovědí a hned vidíš, jestli správně.</p><p class="special-note">Nejde o test: výsledek se nikam neukládá ani nehlásí správcům.</p></header>
      <button class="practice-pick practice-pick-weak tilt-card" type="button" data-practice-category="weak">
        <span class="practice-pick-icon">🎯</span>
        <span class="practice-pick-title">Nejslabší témata</span>
        <span class="practice-pick-sub">Podle tvých dosavadních testů</span>
      </button>
      <div class="practice-menu-grid">${cards}</div>`;
    $$('[data-practice-category]', $('#specialView')).forEach((button) => {
      button.onclick = () => startPractice(button.dataset.practiceCategory);
    });
  }

  async function startPractice(categoryKey) {
    $('#specialView').innerHTML = `<div class="empty-card">${skeletonHtml()}</div>`;
    try {
      const response = await fetch(`/api/practice?category=${encodeURIComponent(categoryKey)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst otázky.');
      practiceState = {
        categoryKey,
        categoryTitle: result.categoryTitle,
        questions: result.questions,
        index: 0,
        answered: false,
        selected: null,
        correct: null,
        correctAnswer: null,
        score: 0,
      };
      renderPracticeCard();
    } catch (error) {
      $('#specialView').innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst otázky.')}
        <div style="margin-top:14px"><button class="btn ghost" type="button" id="practiceBackBtn">← Zpět na výběr</button></div></div>`;
      $('#practiceBackBtn').onclick = renderPracticeMenu;
    }
  }

  function renderPracticeCard() {
    if (!practiceState) return renderPracticeMenu();
    const st = practiceState;
    if (st.index >= st.questions.length) return renderPracticeSummary();
    const q = st.questions[st.index];
    const total = st.questions.length;
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>${escapeHtml(st.categoryTitle.toUpperCase())}</div><h1>Procvičování</h1></header>
      <div class="progress-bar"><span data-target="${Math.round((st.index / total) * 100)}%"></span></div>
      <small class="practice-progress-label">Otázka ${st.index + 1} / ${total}</small>
      <div class="practice-card">
        <b class="practice-question">${escapeHtml(q.question)}</b>
        <div class="practice-options">
          ${q.options.map((opt, i) => {
            let cls = 'practice-option';
            if (st.answered) {
              if (opt === st.correctAnswer) cls += ' correct';
              else if (opt === st.selected) cls += ' wrong';
              else cls += ' disabled';
            }
            return `<button class="${cls}" type="button" data-option-index="${i}" ${st.answered ? 'disabled' : ''}>
              <span class="practice-option-letter">${OPTION_LETTERS[i] || i + 1}</span>
              <span class="practice-option-text">${escapeHtml(opt)}</span>
            </button>`;
          }).join('')}
        </div>
        ${st.answered ? `
          <div class="practice-feedback ${st.correct ? 'is-correct' : 'is-wrong'}">${st.correct ? '✅ Správně!' : '❌ Bohužel ne — správná odpověď je zvýrazněná výše.'}</div>
          <div class="practice-actions">
            <button class="btn primary" type="button" id="practiceNextBtn">${st.index + 1 >= total ? 'Zobrazit výsledek' : 'Další otázka →'}</button>
          </div>
        ` : ''}
      </div>
      <button class="btn ghost practice-exit" type="button" id="practiceExitBtn">← Ukončit a vrátit se na výběr</button>`;
    animateFills($('#specialView'));
    if (!st.answered) {
      $$('[data-option-index]', $('#specialView')).forEach((button) => {
        button.onclick = () => submitPracticeAnswer(q.options[Number(button.dataset.optionIndex)]);
      });
    } else {
      $('#practiceNextBtn').onclick = () => {
        practiceState.index += 1;
        practiceState.answered = false;
        practiceState.selected = null;
        practiceState.correctAnswer = null;
        renderPracticeCard();
      };
    }
    $('#practiceExitBtn').onclick = renderPracticeMenu;
  }

  async function submitPracticeAnswer(selectedText) {
    const st = practiceState;
    if (!st || st.answered) return;
    const q = st.questions[st.index];
    st.answered = true;
    st.selected = selectedText;
    try {
      const response = await fetch('/api/practice/answer', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: q.id, selected: selectedText }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se vyhodnotit odpověď.');
      st.correct = result.correct;
      st.correctAnswer = result.correctAnswer;
      if (result.correct) st.score += 1;
    } catch (error) {
      st.answered = false;
      st.selected = null;
      alert(error.message || 'Nepodařilo se vyhodnotit odpověď.');
      return;
    }
    renderPracticeCard();
  }

  function renderPracticeSummary() {
    const st = practiceState;
    if (!st) return renderPracticeMenu();
    const total = st.questions.length;
    const pct = total ? Math.round((st.score / total) * 100) : 0;
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>${escapeHtml(st.categoryTitle.toUpperCase())}</div><h1>Hotovo!</h1><p>Zvládl/a jsi ${st.score} z ${total} otázek (${pct} %).</p></header>
      <div class="practice-actions">
        <button class="btn primary" type="button" id="practiceRetryBtn">Zkusit znovu</button>
        <button class="btn ghost" type="button" id="practiceBackBtn2">← Zpět na výběr</button>
      </div>`;
    $('#practiceRetryBtn').onclick = () => startPractice(st.categoryKey);
    $('#practiceBackBtn2').onclick = renderPracticeMenu;
  }

  function renderMyTestsList() {
    const container = $('#myTestsList');
    if (!container) return;
    const categoryFilter = $('#myTestsCategoryFilter')?.value || '';
    const sort = $('#myTestsSort')?.value || 'date-desc';
    let tests = state.myTestsCache || [];
    if (categoryFilter) {
      tests = tests.filter((test) => test.sourceTopics.some((id) => id.split('/')[0] === categoryFilter));
    }
    tests = [...tests].sort((a, b) => {
      if (sort === 'date-asc') return (a.assignedAt || '').localeCompare(b.assignedAt || '');
      if (sort === 'score-desc') return (b.accuracy ?? -1) - (a.accuracy ?? -1);
      if (sort === 'score-asc') return (a.accuracy ?? 101) - (b.accuracy ?? 101);
      return (b.assignedAt || '').localeCompare(a.assignedAt || '');
    });
    if (!tests.length) {
      container.innerHTML = '<div class="empty-card">Žádné testy neodpovídají filtru.</div>';
      return;
    }
    container.innerHTML = `<div class="admin-list">${tests.map((test) => `
      <button class="admin-row admin-report-row" type="button" data-test-id="${escapeHtml(test.id)}">
        <span class="status-dot status-${myTestDotClass(test)}" aria-hidden="true"></span>
        <div class="admin-row-info">
          <b>Test od ${escapeHtml(test.assignedByName || '?')}</b>
          <small>${test.assignedAt ? 'Zadáno ' + new Date(test.assignedAt).toLocaleString('cs') : ''}</small>
          <small>${test.questionCount ?? '?'} otázek${test.submittedAt ? ' · odevzdáno ' + new Date(test.submittedAt).toLocaleString('cs') : ''}${test.accuracy !== null ? ' · ' + test.accuracy + ' %' : ''}</small>
        </div>
        <span class="status-pill status-${myTestDotClass(test)}">${myTestLabel(test)}</span>
      </button>`).join('')}</div>`;
    $$('[data-test-id]', container).forEach((button) => button.onclick = () => openMyTestDetail(button.dataset.testId));
  }

  async function loadMyWeakTopics() {
    const el = $('#myWeakTopics');
    if (!el) return;
    try {
      const response = await fetch('/api/my-weak-topics', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok || !result.topics.length) { el.innerHTML = ''; return; }
      el.innerHTML = `
        <h2 class="badge-section-title">📌 Doporučujeme zopakovat</h2>
        <div class="specialists-grid">${result.topics.map((t) => {
          const topic = topicById.get(t.topicId);
          const title = topic ? topic.title : t.sectionTitle || t.topicId;
          return `
          <div class="specialist-row" tabindex="0" role="link" style="cursor:pointer" data-topic-id="${escapeHtml(t.topicId)}">
            <span class="specialist-icon">📌</span>
            <span class="specialist-copy"><b>${escapeHtml(title)}</b><span>${t.accuracy} % úspěšnost (${t.correct}/${t.marked})</span></span>
          </div>`;
        }).join('')}</div>`;
      // own question sections have no chapter page to open
      $$('[data-topic-id]', el).forEach((row) => row.onclick = () => { if (topicById.has(row.dataset.topicId)) location.hash = `topic/${row.dataset.topicId}`; });
    } catch {
      el.innerHTML = '';
    }
  }

  async function loadMySeasonTrend() {
    const el = $('#mySeasonTrend');
    if (!el) return;
    try {
      const response = await fetch('/api/my-season-trend', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok || !result.seasons.length) { el.innerHTML = ''; return; }
      el.innerHTML = `
        <h2 class="badge-section-title">📈 Přesnost testů podle sezóny</h2>
        <div class="season-trend-list">${result.seasons.map((s) => `
          <div class="season-trend-row">
            <span class="season-trend-label">Sezóna ${s.number}${s.current ? ' (aktuální)' : ''}</span>
            <div class="progress-bar"><span data-target="${s.accuracy}%"></span></div>
            <span class="season-trend-value">${s.accuracy} %</span>
          </div>`).join('')}</div>`;
      animateFills(el);
    } catch {
      el.innerHTML = '';
    }
  }

  async function openMyTestDetail(testId) {
    const body = $('#myTestBody');
    body.innerHTML = `<div class="empty-card">${skeletonHtml()}</div>`;
    $('#myTestMeta').textContent = '';
    $('#myTestDialog').showModal();
    try {
      const response = await fetch(`/api/mytests?id=${encodeURIComponent(testId)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst test.');
      const test = result.test;
      $('#myTestTitle').textContent = `Test od ${test.assignedBy?.name || '?'}`;
      $('#myTestMeta').textContent = `Zadáno ${test.assignedAt ? new Date(test.assignedAt).toLocaleString('cs') : '?'}${test.submittedAt ? ' · odevzdáno ' + new Date(test.submittedAt).toLocaleString('cs') : ''} · ${myTestLabel(test)}`;
      body.innerHTML = test.questions.map((question, index) => `
        <div class="test-question">
          <b>${index + 1}. ${question.type === 'scenario' ? 'Modelová situace: ' + escapeHtml(question.scenarioTitle || '') : escapeHtml(question.text)}${questionMarkBadge(question.markedCorrect)}</b>
          ${question.type === 'scenario'
            ? testScenarioAnswerBlock(question, test.answers?.[question.id])
            : `<div class="ticket-note-block"><p>${escapeHtml(test.answers?.[question.id] || '(bez odpovědi)')}</p></div>`}
        </div>`).join('');
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst test.')}</div>`;
    }
  }

  async function cancelActiveTest(discordId) {
    if (!confirm('Opravdu zrušit tento test? Uživatel se vrátí k normálnímu prohlížení.')) return;
    try {
      const response = await fetch('/api/admin/test/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ discordId }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Zrušení selhalo.');
      $('#testDetailDialog').close();
      if (!testDetailOnChange) loadAdminTests();
    } catch (error) {
      alert(error.message || 'Zrušení selhalo.');
    }
  }

  // Old #sources links land on the sources at the bottom of Materiály.
  let scrollToSourcesPending = false;
  function renderSources() {
    history.replaceState(null, '', '#library');
    scrollToSourcesPending = true;
    renderLibraryPage();
  }

  function renderLibrarySources() {
    const groups = [
      ['Kalifornský EMS a kompetence', [
        ['California EMSA — Scope of Practice', 'https://emsa.ca.gov/scope_of_practice/'],
        ['California EMSA — Regulations, Title 22', 'https://emsa.ca.gov/wp-content/uploads/sites/71/2024/10/California-California-EMS-Authority-Regulations-effective-January-1-2025.pdf'],
        ['California EMSA — Tactical Casualty Care', 'https://emsa.ca.gov/tactical_casualty_care_and_tactical_medicine_for_special_operations/'],
      ]],
      ['Školení PD a first responders', [
        ['California POST — Learning Domain 34', 'https://post.ca.gov/portals/0/post_docs/basic_course_resources/workbooks/LD_34-V7.1.pdf'],
        ['California POST — First Aid courses and instructors', 'https://post.ca.gov/post-certified-first-aid-training-courses-and-instructor-requirements'],
        ['California POST — legislatively mandated training', 'https://post.ca.gov/legislative-mandated-training'],
      ]],
      ['Psychiatrie a kalifornské právo', [
        ['California WIC §5150–5155', 'https://leginfo.legislature.ca.gov/faces/codes_displayText.xhtml?article=1.&chapter=2.&division=5.&lawCode=WIC&part=1.&title='],
        ['SAMHSA — Behavioral Health Crisis Care', 'https://www.samhsa.gov/mental-health/national-behavioral-health-crisis-care'],
        ['SAMHSA — SAFE-T', 'https://library.samhsa.gov/product/safe-t-suicide-assessment-five-step-evaluation-and-triage/pep24-01-036'],
      ]],
      ['Zbraně a CCW v Kalifornii', [
        ['California DOJ — Firearms FAQ', 'https://oag.ca.gov/firearms/pubfaqs'],
        ['California Penal Code §26165', 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=PEN&sectionNum=26165.'],
        ['California Penal Code §26190', 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=PEN&sectionNum=26190.'],
        ['California WIC §8103', 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=WIC&sectionNum=8103.'],
      ]],
      ['Operační bezpečnost a trauma', [
        ['WHO — Surgical Safety Checklist', 'https://www.who.int/teams/integrated-health-services/quality-of-care-and-patient-safety/patient-safety-guidance-and-tools/safe-surgery/tool-and-resources'],
        ['American College of Surgeons — Best Practices', 'https://www.facs.org/quality-programs/trauma/quality/best-practices-guidelines/'],
        ['American College of Surgeons — ATOM', 'https://www.facs.org/quality-programs/trauma/education/advanced-trauma-operative-management/'],
      ]],
      ['Infekce, diabetes a sepse', [
        ['CDC — Standard Precautions', 'https://www.cdc.gov/infection-control/hcp/basics/standard-precautions.html'],
        ['CDC — About Sepsis', 'https://www.cdc.gov/sepsis/about/index.html'],
        ['NIDDK — Low Blood Glucose', 'https://www.niddk.nih.gov/health-information/diabetes/overview/preventing-problems/low-blood-glucose-hypoglycemia'],
      ]],
    ];
    $('#librarySources').innerHTML = `
      <div class="section-intro">
        <div><span class="kicker">VĚCNÁ KONTROLA</span><h2>Ověřovací zdroje</h2></div>
        <p>Materiály jsou zjednodušené pro FiveM roleplay. Níže jsou hlavní oficiální zdroje použité při kontrole rozšířených kapitol. Stav ověření: ${escapeHtml(data.updated)}.</p>
      </div>
      <div class="source-grid">${groups.map(([title, links]) => `
        <section class="source-card"><h2>${escapeHtml(title)}</h2>${links.map(([label, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(label)}</span><i>↗</i></a>`).join('')}</section>
      `).join('')}</div>
      <div class="disclaimer-card"><span>🎭</span><div><b>Důležité omezení</b><p>${escapeHtml(data.disclaimer)}</p></div></div>`;
  }

  function renderHelp() {
    document.title = 'Nápověda · EMS Internal System';
    const groups = [
      ['Přehled a orientace', [
        ['🏠', 'Přehled', 'Hlavní stránka: vlevo „Co na tebe čeká“ (hlasování, závada na tvém autě, test, tvoje nejbližší akce), vpravo monitor provozu — počet zaměstnanců, kdo dnes chybí a akce tento týden. Majáky sanitky zapneš malým přepínačem v rohu monitoru.'],
        ['🟡', 'Žlutá tečka v menu', 'Pulzující tečka u položky znamená, že tam na tebe něco čeká — co přesně, ukáže popisek po najetí myší.'],
        ['🔔', 'Zvoneček', 'Všechna upozornění na jednom místě: oznámení od vedení, výsledky, připomínky akcí, přijaté omluvenky… Podle nastavení ti část přijde i na Discord.'],
        ['👤', 'Moje', 'Tvůj profil (volačka, oddělení, doba u EMS) a rozcestník na tvoje auta, omluvenky, akce, povýšení, testy, uložené a poznámky.'],
        ['◐', 'Motiv a odhlášení', 'Klikni na svůj avatar vpravo nahoře — najdeš tam přepnutí světlého/tmavého vzhledu, profil a odhlášení.'],
        ['📱', 'Na mobilu', 'Dole je lišta s Přehledem, hledáním, Kalendářem, Vozidly a Moje; celé menu otevřeš ikonou ☰ vlevo nahoře.'],
        ['🔎', 'Vyhledávání', 'Lupa nahoře (nebo Ctrl+K) najde témata v materiálech i lidi (jméno nebo volačka, klidně bez diakritiky), tvoje vozidla, akce a stránky oddělení.'],
        ['⌕', 'Hledání na stránce', 'V pravém panelu na detailu tématu je pole „Najít na stránce" — projede přímo otevřený text a umožní skákat mezi jednotlivými výskyty.'],
        ['🧭', 'Oblasti a kapitoly', 'V levém menu si nejdřív vybereš oblast (terén, nemocnice, psychiatrie, školení) a pak konkrétní kapitolu; vidíš vždy jen to, na co máš přidělený přístup.'],
        ['🔗', 'Související témata', 'Na konci každého tématu najdeš odkazy na pár podobných témat ze stejné kapitoly, ať se snadno dostaneš k navazujícím postupům.'],
      ]],
      ['Služba a tým', [
        ['🚙', 'MSU certifikace', 'Oprávnění řídit QRV. Zažádáš o zkoušku, zajedeš trať pod časový limit bez nehody a vedení ti certifikaci zapíše. Je tu i žebříček nejlepších časů.'],
        ['✉️', 'Zpráva vedení', 'Soukromá zpráva vedení — dotaz, problém nebo návrh. Vidíš ji jen ty a vedení, odpověď ti přijde do zvonečku a na Discord.'],
        ['📅', 'Kalendář', 'Školení a akce celé nemocnice i oddělení. Přihlásíš se tlačítkem u akce. Zhruba hodinu předem přijde připomínka — u akce pro celé EMS všem, u akce oddělení přihlášeným.'],
        ['🕒', 'Omluvenky', 'Moje → Omluvenky: vyplň od–do a případně důvod (vidí ho jen vedení). Platí hned; „Jsem zpět“ ji ukončí dřív.'],
        ['🚑', 'Vozidla', 'Vidíš auta, ke kterým jsi přiřazený/á. Závadu nahlásíš tlačítkem „Nahlásit závadu“, kdo ji opraví, klikne na „Opraveno“. Kdo za vůz odpovídá, může všem přiřazeným poslat oznámení.'],
        ['🚑', 'Průvodce XABCDE', 'Tlačítko XABCDE nahoře tě provede vyšetřením krok za krokem: vždy jen jedna otázka nebo zásah, podle odpovědi pokračuje dál. Zapisuje časovou osu, podané léky a úkony, umí resuscitační režim a „Osoba se zhoršila“ (znovu od X). Na konci vygeneruje záznam a uloží ho do Záznamů výjezdů.'],
        ['📋', 'Záznamy výjezdů', 'Uložené záznamy z průvodce XABCDE. Hledat jde podle pacienta i ošetřujícího (i bez diakritiky), podle data nebo jen tvoje. Uložený záznam už nejde upravit, chybný smaže správce.'],
        ['🧾', 'Ceník a faktura', 'Ceny ošetření a úkonů po sekcích. Tlačítky + a − přidáš, co jsi pacientovi poskytl/a, případně zadáš slevu v %; kalkulačka spočítá celkovou částku a „Kopírovat fakturu“ ji zkopíruje jako text na Discord nebo do hry.'],
        ['👕', 'Oblečení', 'Uniformy pro tvoji hodnost — zvlášť pro ženy a pro muže, s fotkami. Oddělení může mít navíc vlastní uniformy v sekci „Oblečení“ na své stránce (zapíná ji Chief v „Upravit hlavní stranu“).'],
        ['👥', 'Zaměstnanci', 'Seznam všech s volačkou a oddělením. Volačka a jméno se berou z přezdívky na Discordu, telefon si vyplníš sám/sama u svého řádku.'],
        ['📌', 'Nábory', 'Oddělení tu vyvěšují nábory; o přijetí požádáš tlačítkem „Žádost o akreditaci“ a výsledek ti přijde do zvonečku.'],
        ['🏥', 'Stránky oddělení', 'Každé oddělení, kam patříš, má v menu vlastní stránku s informacemi a postupy, kterou spravuje jeho Chief.'],
        ['⬆', 'Povýšení', 'Vyber požadovanou pozici a napiš zdůvodnění. Hlasují všichni správci, nejdéle 4 dny; vidíš, kolik jich už hlasovalo, a po skončení výsledek. Schválené povýšení pak provede správce a změní ti volačku.'],
        ['💊', 'Dávkování', 'Dávky léků podle indikace; po zadání váhy pacienta se dávky na kilogram dopočítají samy (s hlídáním maximálních dávek).'],
        ['✨', 'Co je nového', 'Přehled nových funkcí a materiálů na webu.'],
      ]],
      ['Tvůj postup', [
        ['✅', 'Označit jako přečtené', 'U každého tématu (kromě sekcí se zkratkami a cizími pojmy) můžeš potvrdit, že sis ho prošel/a — přehled si to pamatuje i po odhlášení.'],
        ['📊', 'Postup', 'Nahoře na stránce Materiály vidíš, kolik témat máš přečteno celkem i v každé oblasti; kapitola, kterou máš hotovou celou, dostane odznak 100 %.'],
        ['🩺', 'Specialisté oborů', 'Na stránce Materiály vidíš, kdo má aktuálně nejvyšší přesnost testů ve 4 oborech (terén, nemocnice, psychiatrie, školení) — počítá se živě ze všech ohodnocených otázek, potřeba je alespoň 15 z daného oboru.'],
        ['↩', 'Pokračovat ve čtení', 'Dlaždice na hlavní stránce tě jedním klikem vrátí přesně tam, kde jsi minule skončil/a.'],
      ]],
      ['Uložené a poznámky', [
        ['☆', 'Oblíbené', 'Hvězdičkou u tématu si označíš to, co se ti bude hodit znovu — v sekci Uložené je pak najdeš přehledně roztříděné podle oblasti a kapitoly.'],
        ['📝', 'Poznámky', 'Ke každému tématu si můžeš napsat soukromou poznámku jen pro sebe; je uložená u tvého účtu, takže ji uvidíš na jakémkoli zařízení.'],
      ]],
      ['Procvičování a testy', [
        ['🎓', 'Kartičky (flashcards)', 'U témat s nahranými otázkami si je můžeš procvičit jako otáčecí kartičky — bez psaní odpovědi, jen pro vlastní ověření, jestli to víš.'],
        ['🎯', 'Procvičování', 'V sekci Procvičování si vyber celou kapitolu (nebo nejslabší témata podle svých testů) a projdi si sadu náhodných otázek napříč tématy formou výběru ze čtyř odpovědí — systém tě rovnou vyhodnotí a na konci vidíš přehled skóre. Na rozdíl od kartiček to není omezené na jedno téma a nejde o test — výsledek se nikam neukládá.'],
        ['🧾', 'Moje testy', 'Když ti admin zadá test, vidíš zadání, odešleš odpovědi vlastními slovy a po vyhodnocení i výsledek — u jednotlivých otázek uvidíš, jestli byla označená jako správně nebo špatně zodpovězená. Testy jde filtrovat podle kapitoly a řadit podle data nebo skóre.'],
        ['📌', 'Doporučujeme zopakovat', 'Na stránce Moje testy se ti podle tvých vlastních výsledků ukážou témata, ve kterých nejvíc chybuješ — klidně na ně rovnou proklikni a zopakuj si je.'],
        ['📈', 'Přesnost podle sezóny', 'Tamtéž vidíš, jak se tvoje úspěšnost v testech vyvíjí sezóna od sezóny.'],
        ['🧭', 'Modelové situace', 'Větvené scénáře, kde tvoje volby vedou k různým koncům — dobrému, neutrálnímu nebo špatnému — a na konci dostaneš krátký rozbor, proč to tak dopadlo.'],
      ]],
      ['Rychlé nástroje', [
        ['＋', 'XABCDE', 'Rychlá připomínka postupu prvotního vyšetření pacienta se stručným popisem každého kroku a odkazy na plné postupy.'],
        ['⚡', 'ALS tahák', 'Doplněk k XABCDE s odkazy na pokročilé zákroky — zajištění cest, žilní/kostní vstup, monitoraci, léky a kapnografii. XABCDE zůstává hlavním postupem.'],
      ]],
      ['Odznaky a žebříček', [
        ['🏅', 'Odznaky za kapitoly', 'Za každou kapitolu, kterou celou dočteš, dostaneš vlastní odznak — najdeš je v sekci Odznaky v levém menu.'],
        ['🌐', 'Odznaky za oblasti', 'Dočti úplně všechny kapitoly jedné oblasti (terén, nemocnice, psychiatrie, školení) a dostaneš velký odznak za celou oblast.'],
        ['🧭', 'Odznaky za situace', 'Za dohrání každé modelové situace do konce (jakýkoli výsledek) dostaneš odznak dané situace.'],
        ['🎁', 'Tajné odznaky', 'Pár desítek skrytých odznaků za neobvyklé věci — dokud je neodemkneš, vidíš jen otazník. Zkoušej různé věci a objevuj je postupně.'],
        ['📮', 'Otázka dne', 'Na hlavní stránce každý den čeká jedna otázka s výběrem ze 4 možností, vlastní a oddělená od otázek do testů. Odpověď se vyhodnotí hned a buduješ si sérii dní v řadě.'],
        ['🔥', 'Nejdelší série', 'Na hlavní stránce vidíš i žebříček top 5 čtenářů s nejdelší sérií u otázky dne za tento měsíc — i po přerušení série ti tvůj nejlepší výsledek zůstane v žebříčku viset až do konce měsíce.'],
        ['🏆', 'Šampion série', 'Na Přehledu vedle pozdravu svítí zlatá cedulka s tím, kdo má právě teď nejvyšší živou sérii u otázky dne — žádná sezóna, počítá se to pořád nanovo a titul může kdykoli přejít na někoho jiného.'],
        ['🎯', 'Šampion testů', 'Druhá, červená cedulka na Přehledu patří tomu, kdo vyhrál žebříček přesnosti testů v poslední skončené sezóně — ten titul drží až do dalšího resetu sezóny.'],
        ['💎', 'Legenda série', 'Třetí, fialová cedulka patří tomu, kdo má vůbec nejvyšší streak u otázky dne ze všech, co kdy byl dosažen — na rozdíl od zlatého titulu se neztrácí, ani když aktuální série spadne na nulu, a nedotkne se ho ani reset sezóny.'],
        ['📤', 'Sdílitelná vizitka', 'Na stránce Odznaky si můžeš stáhnout obrázek se svými odznaky a pochlubit se jím třeba na Discordu.'],
        ['🏆', 'Žebříček podle odznaků', 'Na stránce Odznaky vidíš i žebříček ostatních čtenářů podle počtu získaných odznaků — jméno a počet odznaků je viditelné všem přihlášeným.'],
        ['🎯', 'Žebříček podle úspěšnosti testů', 'Druhý žebříček tamtéž řadí čtenáře podle procenta správně zodpovězených otázek z testů, které jim admin ohodnotil — potřeba je alespoň 5 ohodnocených otázek.'],
        ['📅', 'Sezóny', 'Žebříčky se čas od času resetují do nové sezóny, aby měli šanci i noví čtenáři — staré výsledky zůstávají archivované.'],
        ['🏆', 'Sezónní trofeje', 'Skončí-li sezóna, kdo se umístí v top 3 žebříčku odznaků nebo top 3 žebříčku přesnosti testů, dostane trvalý sezónní odznak s medailí — najdeš ho na stránce Odznaky.'],
        ['🎖️', 'Odznaky za specializaci', 'Na stránce Odznaky navíc můžeš získat odznak za každou z 12 kategorií zvlášť, pokud v ní máš aspoň 80% úspěšnost z minimálně 10 ohodnocených otázek — na rozdíl od specialistů oborů je to o tvém vlastním výkonu, ne o soutěži s ostatními, takže ho může mít víc lidí zároveň.'],
      ]],
    ];
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>OSTATNÍ</div><h1>Nápověda</h1><p>Jak EMS Internal System funguje — rychlý přehled všeho, co na webu najdeš — od Přehledu a služby přes materiály až po testy a odznaky.</p></header>
      <div class="help-groups">${groups.map(([title, items]) => `
        <section class="help-group">
          <h2>${escapeHtml(title)}</h2>
          <div class="help-grid">${items.map(([icon, name, desc]) => `
            <div class="help-card">
              <span class="help-card-icon">${icon}</span>
              <b>${escapeHtml(name)}</b>
              <p>${escapeHtml(desc)}</p>
            </div>
          `).join('')}</div>
        </section>
      `).join('')}
        <section class="help-group">
          <h2>Klávesové zkratky</h2>
          <div class="shortcuts-list">
            <div><kbd>J</kbd><span>Další téma v kapitole</span></div>
            <div><kbd>K</kbd><span>Předchozí téma v kapitole</span></div>
            <div><kbd>B</kbd><span>Uložit/odebrat z oblíbených</span></div>
            <div><kbd>/</kbd><span>Otevřít hledání</span></div>
            <div><kbd>Ctrl</kbd><kbd>K</kbd><span>Otevřít hledání</span></div>
            <div><kbd>Esc</kbd><span>Zavřít okno / menu</span></div>
            <div><kbd>?</kbd><span>Zobrazit tuto nápovědu</span></div>
          </div>
        </section>
      </div>`;
  }

  function buildSearchCorpus(topic) {
    if (!topic._searchCorpus) {
      topic._searchCorpus = normalize([
        topic.title,
        topic.simple,
        topic.remember.join(' '),
        topic.rp,
        topic.categoryData.title,
        ...topic.messages.map((message) => message.content || message.image?.caption || ''),
      ].map(stripMarkdown).join(' '));
    }
    return topic._searchCorpus;
  }

  function stripDiacriticsKeepCase(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function buildSnippetCorpus(topic) {
    if (!topic._snippetCorpus) {
      const raw = [
        topic.simple,
        topic.remember.join(' '),
        topic.rp,
        ...topic.messages.map((message) => message.content || message.image?.caption || ''),
      ].map(stripMarkdown).join('   ');
      const key = stripDiacriticsKeepCase(raw).toLocaleLowerCase('cs');
      topic._snippetCorpus = { raw, key };
    }
    return topic._snippetCorpus;
  }

  function findSnippet(topic, words) {
    const { raw, key } = buildSnippetCorpus(topic);
    for (const word of words) {
      const idx = key.indexOf(word);
      if (idx === -1) continue;
      const start = Math.max(0, idx - 40);
      const end = Math.min(raw.length, idx + word.length + 70);
      let snippet = raw.slice(start, end).replace(/\s+/g, ' ').trim();
      if (start > 0) snippet = `…${snippet}`;
      if (end < raw.length) snippet += '…';
      return snippet;
    }
    return null;
  }

  function search(query) {
    const needle = normalize(query);
    if (needle.length < 2) return [];
    const words = needle.split(' ').filter(Boolean);
    const { normalizedMap } = buildAbbrevIndex();
    return topics.map((topic) => {
      const title = normalize(topic.title);
      const simple = normalize(topic.simple);
      const noteText = state.notes[topic.id] ? normalize(state.notes[topic.id]) : '';
      const corpus = noteText ? `${buildSearchCorpus(topic)} ${noteText}` : buildSearchCorpus(topic);
      const wordMatches = (word) => {
        if (corpus.includes(word)) return true;
        const expansion = normalizedMap.get(word);
        return expansion ? expansion.some((w) => corpus.includes(w)) : false;
      };
      if (!words.every(wordMatches)) return null;
      let score = 0;
      for (const word of words) {
        if (title === word) score += 100;
        else if (title.startsWith(word)) score += 60;
        else if (title.includes(word)) score += 35;
        if (simple.includes(word)) score += 8;
      }
      return { topic, score };
    }).filter(Boolean).sort((a, b) => b.score - a.score || a.topic.title.localeCompare(b.topic.title, 'cs')).slice(0, 40);
  }

  function openSearch() {
    $('#searchDialog').showModal();
    $('#searchInput').value = '';
    state.searchIndex = -1;
    state.searchResults = [];
    $('#searchResults').innerHTML = '';
    $('#searchMeta').textContent = 'Začni psát — hledám v materiálech, lidech, autech, akcích i stránkách oddělení.';
    setTimeout(() => $('#searchInput').focus(), 30);
  }

  // Site pages you can jump to by name.
  const SEARCH_PAGES = [
    ['me', 'Moje', 'user'], ['vehicles', 'Vozidla', 'car'], ['calendar', 'Kalendář', 'calendar'], ['leave', 'Omluvenky', 'clock'],
    ['promotions', 'Povýšení', 'rankup'], ['staff', 'Zaměstnanci', 'users'], ['rules', 'Interní předpisy', 'scale'], ['board', 'Nábory', 'megaphone'], ['uniforms', 'Oblečení', 'shirt'], ['pricing', 'Ceník a faktura', 'receipt'], ['calls', 'Záznamy výjezdů', 'clipboard'], ['inbox', 'Zpráva vedení', 'mail'], ['msu', 'MSU certifikace', 'gauge'], ['mybonuses', 'Moje prémie', 'dollar'], ['xabcde', 'Průvodce XABCDE', 'bolt'],
    ['meds', 'Dávkování léků', 'pill'], ['badges', 'Odznaky', 'award'], ['changelog', 'Co je nového', 'book'], ['practice', 'Procvičování', 'target'],
  ];
  let searchServer = { query: '', items: [] };
  let searchServerTimer = null;

  function serverSearchItems(result) {
    return [
      ...result.people.map((person) => ({ kind: 'person', title: person.name, sub: `${person.callsign} · Zaměstnanci`, iconName: 'users', open: () => { rosterPendingQuery = person.callsign; return 'staff'; } })),
      ...result.vehicles.map((vehicle) => ({ kind: 'vehicle', title: vehicle.callsign, sub: `${vehicle.model ? `${vehicle.model} · ` : ''}Vozidla`, iconName: 'car', open: () => { vehicleFocusId = vehicle.id; vehicleFilter = { query: '', kind: '' }; return 'vehicles'; } })),
      ...result.events.map((event) => ({ kind: 'event', title: event.title, sub: `${eventWhen(event.startsAt)}${event.departmentName ? ` · ${event.departmentName}` : ''} · Kalendář`, iconName: 'calendar', open: () => `calendar/${event.id}` })),
      ...result.pages.map((page) => ({ kind: 'page', title: page.title, sub: `Oddělení ${page.departmentName}`, iconName: 'folder', open: () => `department/${page.departmentId}${page.nodeId ? `/${page.nodeId}` : ''}` })),
    ];
  }

  function renderSearchResults(query) {
    const trimmed = query.trim();
    const words = normalize(query).split(' ').filter(Boolean);
    const pageItems = trimmed.length >= 2
      ? SEARCH_PAGES.filter(([, label]) => words.every((word) => normalize(label).includes(word)))
        .map(([hash, label, iconName]) => ({ kind: 'site', title: label, sub: 'Stránka webu', iconName, open: () => hash }))
      : [];
    const serverItems = searchServer.query === trimmed ? searchServer.items : [];
    const topicItems = search(query).map(({ topic }) => ({ kind: 'topic', topic }));
    state.searchResults = [...pageItems, ...serverItems, ...topicItems];
    state.searchIndex = state.searchResults.length ? 0 : -1;
    $('#searchMeta').textContent = trimmed.length < 2
      ? 'Napiš alespoň dva znaky.'
      : `Nalezeno ${state.searchResults.length} výsledků${searchServer.query !== trimmed ? ' · hledám i lidi, auta a akce…' : ''}`;
    $('#searchResults').innerHTML = state.searchResults.length ? state.searchResults.map((item, index) => {
      if (item.kind === 'topic') {
        const snippet = findSnippet(item.topic, words) || item.topic.simple;
        return `
      <button class="search-result${index === state.searchIndex ? ' selected' : ''}" data-search-index="${index}">
        <span>${topicIcon(item.topic)}</span><span><b>${escapeHtml(item.topic.title)}</b><small>${escapeHtml(item.topic.categoryData.title)} · ${escapeHtml(snippet)}</small></span><i>→</i>
      </button>`;
      }
      return `
      <button class="search-result search-result-${item.kind}${index === state.searchIndex ? ' selected' : ''}" data-search-index="${index}">
        <span>${icon(item.iconName)}</span><span><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.sub)}</small></span><i>→</i>
      </button>`;
    }).join('') : trimmed.length >= 2 && searchServer.query === trimmed ? '<div class="search-empty">Nic jsem nenašel. Zkus kratší nebo obecnější výraz.</div>' : '';
    $$('[data-search-index]').forEach((button) => button.onclick = () => openSearchResult(Number(button.dataset.searchIndex)));

    clearTimeout(searchServerTimer);
    if (trimmed.length >= 2 && searchServer.query !== trimmed) {
      searchServerTimer = setTimeout(async () => {
        try {
          const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { credentials: 'same-origin', cache: 'no-store' });
          const result = await response.json();
          if (!response.ok || !result.ok) return;
          searchServer = { query: trimmed, items: serverSearchItems(result) };
          if ($('#searchDialog').open && $('#searchInput').value.trim() === trimmed) renderSearchResults($('#searchInput').value);
        } catch { /* materials still show */ }
      }, 220);
    }
  }

  function updateSearchSelection(nextIndex) {
    if (!state.searchResults.length) return;
    state.searchIndex = (nextIndex + state.searchResults.length) % state.searchResults.length;
    $$('[data-search-index]').forEach((item, index) => item.classList.toggle('selected', index === state.searchIndex));
    $(`[data-search-index="${state.searchIndex}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  function openSearchResult(index) {
    const result = state.searchResults[index];
    if (!result) return;
    $('#searchDialog').close();
    const target = result.kind === 'topic' ? `topic/${result.topic.id}` : result.open();
    if (location.hash.replace(/^#\/?/, '') === target) route();
    else location.hash = target;
  }

  function routeHome() {
    if (location.hash !== '#home') location.hash = 'home';
    else route();
  }

  function route() {
    if (state.testLocked) return renderTestView();
    const hash = location.hash.replace(/^#\/?/, '') || 'home';
    document.body.classList.toggle('dept-mode', hash.startsWith('department/'));

    const dispatch = () => {
      if (hash === 'home') {
        setView('home');
        setActiveNav('home');
        document.title = 'EMS Internal System · Kalifornská RP encyklopedie';
        renderHome();
        closeSidebar();
        return;
      }
      if (hash === 'library') return renderLibraryPage();
      if (hash.startsWith('category/')) return renderCategory(hash.slice('category/'.length));
      if (hash.startsWith('topic/')) return renderTopic(hash.slice('topic/'.length));
      if (hash.startsWith('scenario/')) return renderScenarioPlayer(hash.slice('scenario/'.length));
      if (hash.startsWith('department/')) {
        const [departmentId, nodeId, subId] = hash.slice('department/'.length).split('/').map((part) => decodeURIComponent(part));
        return renderDepartmentPage(departmentId, nodeId || null, subId || null);
      }
      if (hash === 'calls' || hash.startsWith('calls/')) return renderSpecial('calls', decodeURIComponent(hash.split('/')[1] || '') || null);
      if (hash === 'inbox' || hash.startsWith('inbox/')) return renderSpecial('inbox', decodeURIComponent(hash.split('/')[1] || '') || null);
      if (hash === 'calendar' || hash.startsWith('calendar/')) return renderSpecial('calendar', decodeURIComponent(hash.split('/')[1] || '') || null);
      if (hash === 'admin' || hash.startsWith('admin/') || hash === 'settings' || hash.startsWith('settings/')) {
        // Pages that were merged or moved keep their old links working.
        const moved = {
          inactive: ['activitycheck', 'inactive'], progress: ['stats', 'progress'], accuracy: ['stats', 'accuracy'], bot: ['notifications', null],
          expenses: ['finance', 'moves'], cash: ['finance', 'cash'], sessions: ['security', 'sessions'], activity: ['security', 'log'],
        };
        let [area, key = area === 'settings' ? 'provoz' : 'overview', sub = null] = hash.split('/');
        if (key === 'users') [key, sub] = sub === 'inactive' ? ['activitycheck', 'inactive'] : ['stats', 'readers'];
        if (moved[key]) [key, sub] = moved[key];
        state.adminTab = ADMIN_SECTIONS.some((section) => section.key === key) ? key : 'overview';
        state.adminSub = sub;
        return renderSpecial('admin');
      }
      if (hash === 'xabcde' || hash === 'als' || hash === 'meds' || hash === 'badges' || hash === 'halloffame' || hash === 'bookmarks' || hash === 'notes' || hash === 'sources' || hash === 'help' || hash === 'admin' || hash === 'settings' || hash === 'staff' || hash === 'board' || hash === 'promotions' || hash === 'changelog' || hash === 'rules' || hash === 'uniforms' || hash === 'mytests' || hash === 'scenarios' || hash === 'myactivity' || hash === 'mybonuses' || hash === 'practice' || hash === 'leave' || hash === 'vehicles' || hash === 'pricing' || hash === 'msu' || hash === 'me') return renderSpecial(hash);
      routeHome();
    };

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !document.startViewTransition) {
      dispatch();
      return;
    }

    // Two-phase transition: fade the current content out to a blank state
    // first, and only once that has actually settled, run the real
    // navigation and fade the new content in. A single old->new crossfade
    // risked showing the new content for a frame before the old one had
    // visually cleared, since content isn't necessarily done rendering by
    // the moment the browser snapshots "new". Going through a genuinely
    // empty middle step removes that ambiguity — there's nothing wrong to
    // flash.
    const main = $('#appMain');
    const fadeOut = document.startViewTransition(() => { main.classList.add('view-blank'); });
    fadeOut.ready.catch(() => {});
    fadeOut.finished.catch(() => {}).then(() => {
      // Both the un-blanking and the real navigation must happen inside
      // THIS transition's own callback, not before it starts — otherwise
      // removing .view-blank first briefly reveals the still-old content
      // (dispatch() hasn't swapped it yet), and that becomes phase 2's
      // captured "before" state, flashing the old page right back in.
      const fadeIn = document.startViewTransition(() => {
        main.classList.remove('view-blank');
        dispatch();
      });
      fadeIn.ready.catch(() => {});
      fadeIn.finished.catch(() => {});
    });
  }

  function bindGlobalEvents() {
    $('#menuBtn').onclick = () => {
      const open = !$('#sidebar').classList.contains('open');
      $('#sidebar').classList.toggle('open', open);
      $('#mobileOverlay').hidden = !open;
      $('#menuBtn').setAttribute('aria-expanded', String(open));
    };
    $('#mobileOverlay').onclick = closeSidebar;
    $('#searchTrigger').onclick = openSearch;
    $('#sidebarSearchTrigger').onclick = openSearch;
    $('#dashboardSettingsBtn').onclick = openDashboardSettings;
    $('#quickBtn').onclick = () => { location.hash = 'xabcde'; };
    $('#tabbarSearch')?.addEventListener('click', openSearch);
    $$('[data-home]').forEach((link) => link.addEventListener('click', closeSidebar));
    $$('[data-back-home]').forEach((button) => button.onclick = () => { location.hash = 'library'; });

    $('#userPanel').addEventListener('click', (event) => {
      if (event.target.closest('.user-menu')) return;
      event.stopPropagation();
      $('#userMenu').hidden = !$('#userMenu').hidden;
    });
    document.addEventListener('click', () => { if ($('#userMenu')) $('#userMenu').hidden = true; });
    $('#userMenuTheme').onclick = () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('ems-theme', next);
    };
    $('#userMenuLogout').onclick = async (event) => {
      event.currentTarget.disabled = true;
      try {
        await fetch('/auth/logout', { method: 'POST', credentials: 'same-origin' });
      } finally {
        location.assign('/');
      }
    };
    const savedTheme = localStorage.getItem('ems-theme');
    if (savedTheme) document.documentElement.dataset.theme = savedTheme;

    $('#notificationsBtn').onclick = (event) => {
      event.stopPropagation();
      const panel = $('#notificationsPanel');
      const opening = panel.hidden;
      panel.hidden = !opening;
      if (opening) renderNotificationsList();
    };
    $('#notificationsPanel').onclick = (event) => event.stopPropagation();
    $('#announceBtn').onclick = openAnnounceDialog;
    $('#announceDialogClose').onclick = () => $('#announceDialog').close();
    document.addEventListener('click', () => { $('#notificationsPanel').hidden = true; });
    $('#notificationsMarkAllBtn').onclick = async (event) => {
      event.stopPropagation();
      try {
        await fetch('/api/notifications/read', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ all: true }),
        });
        state.notifications.forEach((entry) => { entry.read = true; });
        renderNotificationsList();
        loadNotifications();
      } catch {
        // Best effort.
      }
    };

    $('#searchInput').oninput = (event) => renderSearchResults(event.target.value);
    $('#searchInput').onkeydown = (event) => {
      if (event.key === 'ArrowDown') { event.preventDefault(); updateSearchSelection(state.searchIndex + 1); }
      if (event.key === 'ArrowUp') { event.preventDefault(); updateSearchSelection(state.searchIndex - 1); }
      if (event.key === 'Enter') { event.preventDefault(); openSearchResult(state.searchIndex); }
    };
    document.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
        return;
      }
      if (event.key === 'Escape') {
        if ($('#sidebar').classList.contains('open')) closeSidebar();
        return;
      }
      const target = event.target;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (typing || document.querySelector('dialog[open]') || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === '/') {
        event.preventDefault();
        openSearch();
        return;
      }
      if (event.key === '?') {
        event.preventDefault();
        $('#shortcutsDialog').showModal();
        return;
      }
      const key = event.key.toLocaleLowerCase();
      if (key === 'j') {
        const next = $('.pager.next');
        if (next?.getAttribute('href')) location.hash = next.getAttribute('href').slice(1);
        return;
      }
      if (key === 'k') {
        const prev = $('.pager:not(.next)');
        if (prev?.getAttribute('href')) location.hash = prev.getAttribute('href').slice(1);
        return;
      }
      if (key === 'b') {
        const hash = location.hash.replace(/^#\/?/, '');
        if (hash.startsWith('topic/')) toggleBookmark(hash.slice('topic/'.length), true);
      }
    });
    $('#shortcutsClose').onclick = () => $('#shortcutsDialog').close();
    $('#shortcutsDialog').addEventListener('click', (event) => {
      if (event.target === $('#shortcutsDialog')) $('#shortcutsDialog').close();
    });
    $('#searchDialog').addEventListener('click', (event) => {
      if (event.target === $('#searchDialog')) $('#searchDialog').close();
    });
    $('.image-close').onclick = () => $('#imageDialog').close();
    $('#imageDialog').addEventListener('click', (event) => {
      if (event.target === $('#imageDialog')) $('#imageDialog').close();
    });
    $('#reportForm').addEventListener('submit', submitReport);
    $('#reportCancel').onclick = () => $('#reportDialog').close();
    $('#reportDialog').addEventListener('click', (event) => {
      if (event.target === $('#reportDialog')) $('#reportDialog').close();
    });
    $('#flashcardClose').onclick = () => $('#flashcardDialog').close();
    $('#flashcardFlipBtn').onclick = () => toggleFlashcardFlip();
    $('#flashcardPrevBtn').onclick = () => stepFlashcard(-1);
    $('#flashcardNextBtn').onclick = () => stepFlashcard(1);
    $('#flashcardDialog').addEventListener('click', (event) => {
      if (event.target === $('#flashcardDialog')) $('#flashcardDialog').close();
    });
    $('#ticketForm').addEventListener('submit', (event) => {
      event.preventDefault();
      updateTicket({ id: currentTicket.id, status: $('#ticketStatus').value, adminNote: $('#ticketAdminNote').value });
    });
    $('#ticketClaimBtn').onclick = () => {
      const claimedBySelf = currentTicket.assignedTo && currentTicket.assignedTo.id === state.userId;
      updateTicket(claimedBySelf ? { id: currentTicket.id, release: true } : { id: currentTicket.id, claim: true });
    };
    $('#ticketCancel').onclick = () => $('#ticketDialog').close();
    $('#ticketDeleteBtn').onclick = deleteCurrentTicket;
    $('#ticketDialog').addEventListener('click', (event) => {
      if (event.target === $('#ticketDialog')) $('#ticketDialog').close();
    });
    $('#readListClose').onclick = () => $('#readListDialog').close();
    $('#readListAssignBtn').onclick = assignSelectedTest;
    $('#readListPreviewBtn').onclick = previewSelectedTestContent;
    $('#testPreviewClose').onclick = () => $('#testPreviewDialog').close();
    $('#testPreviewDialog').addEventListener('click', (event) => {
      if (event.target === $('#testPreviewDialog')) $('#testPreviewDialog').close();
    });
    $('#readListSearchInput').oninput = (event) => filterAdminNestedList('#readListBody', event.target.value, '.test-select-row[data-search]');
    $('#bulkAssignClose').onclick = () => $('#bulkAssignDialog').close();
    $('#bulkAssignBtn').onclick = submitBulkAssign;
    $('#bulkAssignSearchInput').oninput = (event) => filterAdminNestedList('#bulkAssignBody', event.target.value, '.test-select-row[data-search]');
    $$('.admin-tab', $('#bulkTestTypeToggle')).forEach((button) => button.onclick = () => setBulkTestType(button.dataset.testType));
    $('#bulkTestScenarioSelect').onchange = updateBulkAssignButtonState;
    $('#bulkAssignDialog').addEventListener('click', (event) => {
      if (event.target === $('#bulkAssignDialog')) $('#bulkAssignDialog').close();
    });
    $$('.admin-tab', $('#testTypeToggle')).forEach((button) => button.onclick = () => setTestType(button.dataset.testType));
    $('#testScenarioSelect').onchange = updateAssignButtonState;
    $('#readListDialog').addEventListener('click', (event) => {
      if (event.target === $('#readListDialog')) $('#readListDialog').close();
    });
    $('#testDetailClose').onclick = () => $('#testDetailDialog').close();
    $('#testDetailDialog').addEventListener('close', () => testDetailOnChange?.());
    $('#testDetailCancelBtn').onclick = () => cancelActiveTest($('#testDetailCancelBtn').dataset.discordId);
    $('#testDetailPassBtn').onclick = () => gradeCurrentTest('passed');
    $('#testDetailFailBtn').onclick = () => gradeCurrentTest('failed');
    $('#testDetailDeleteBtn').onclick = deleteCurrentTestRecord;
    $('#testDetailDialog').addEventListener('click', (event) => {
      if (event.target === $('#testDetailDialog')) $('#testDetailDialog').close();
    });
    $('#myTestClose').onclick = () => $('#myTestDialog').close();
    $('#myTestDialog').addEventListener('click', (event) => {
      if (event.target === $('#myTestDialog')) $('#myTestDialog').close();
    });
    $('#scenarioEditorForm').addEventListener('submit', saveScenarioEditor);
    $('#scenarioNodeAddBtn').onclick = () => {
      const list = $('#scenarioNodeList');
      if ($$('.scenario-node-card', list).length >= 12) return;
      list.insertAdjacentHTML('beforeend', scenarioNodeCardHtml(newScenarioNodeData(), $$('.scenario-node-card', list).length));
      bindScenarioNodeCardEvents(list.lastElementChild);
      refreshScenarioNodeOptions();
    };
    $('#scenarioEditorCancel').onclick = () => $('#scenarioEditorDialog').close();
    $('#scenarioEditorDialog').addEventListener('click', (event) => {
      if (event.target === $('#scenarioEditorDialog')) $('#scenarioEditorDialog').close();
    });
    $('#pageFindInput').oninput = (event) => runPageFind(event.target.value);
    $('#pageFindInput').addEventListener('keydown', (event) => {
      if (event.key === 'Enter') { event.preventDefault(); gotoPageFindMatch(pageFindCurrent + (event.shiftKey ? -1 : 1)); }
      if (event.key === 'Escape') { event.target.value = ''; runPageFind(''); event.target.blur(); }
    });
    $('#pageFindNext').onclick = () => gotoPageFindMatch(pageFindCurrent + 1);
    $('#pageFindPrev').onclick = () => gotoPageFindMatch(pageFindCurrent - 1);
    window.addEventListener('hashchange', route);
  }

  async function loadDiscordSession() {
    try {
      const response = await fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) return;
      const session = await response.json();
      if (!session.authenticated || !session.user) return;
      const name = session.user.displayName || session.user.username || 'Discord uživatel';
      const avatarEl = $('#userAvatar');
      if (session.user.avatarUrl) {
        avatarEl.innerHTML = `<img src="${escapeHtml(session.user.avatarUrl)}" alt="" width="34" height="34">`;
      } else {
        avatarEl.textContent = [...name.trim()][0]?.toLocaleUpperCase('cs') || 'E';
      }
      $('#userPanel').hidden = false;
      $('#notificationsWrap').hidden = false;
      state.userId = session.user.id;
      state.displayName = name;
      state.avatarUrl = session.user.avatarUrl || null;
      renderUserPanelName();
      if (session.needsProfile) {
        renderProfileGate();
        return;
      }
      state.isAdmin = Boolean(session.isAdmin) || (Array.isArray(session.realms) && session.realms.includes('all'));
      state.isSuperAdmin = Boolean(session.isSuperAdmin);
      $('#announceBtn').hidden = !state.isAdmin;
      state.myDepartments = Array.isArray(session.myDepartments) ? session.myDepartments : [];
      decorateEditControls();
      // badges fetched before we knew this is an admin miss the admin-only ones
      if (state.isAdmin) navBadgesCache = null;
      if (state.isAdmin || state.myDepartments.length) renderSidebarNavigation();
      checkWelcomeSplash(name, session.user.avatarUrl);
      if (session.rulesPending) renderRulesGate(session.rulesPending);
      loadPendingAcks();
      if (session.activeTest) {
        state.testLocked = true;
        await loadActiveTest();
        renderTestView();
      }
      loadNotifications();
      startSessionHeartbeat();
    } catch {
      // Lokální verze bez Cloudflare Workeru panel jednoduše nezobrazí.
    }
  }

  // First-login gate: without a recognised "[volačka] Jméno" nickname the site
  // stays locked behind this form; the server sets the Discord nickname.
  // ---------- Pruh „čeká na tvoje potvrzení“ ----------
  // Mandatory announcements and a running activity check sit in a bar on top
  // of every page until the member clicks through them. Nothing is locked.
  let pendingAcksTimer = null;
  async function loadPendingAcks() {
    const bar = $('#ackBar');
    if (!bar || !state.userId) return;
    let data;
    try {
      const response = await fetch('/api/pending', { credentials: 'same-origin', cache: 'no-store' });
      data = await response.json();
      if (!response.ok || !data.ok) return;
    } catch {
      return;
    }
    if (departmentPageCache && document.body.classList.contains('dept-mode')) {
      const id = departmentPageCache.id;
      deptPendingCache = { departmentId: id, announcements: (data.announcements || []).filter((entry) => entry.departmentId === id).length, rules: (data.departmentRules || []).find((entry) => entry.departmentId === id) || null };
      renderDepartmentSidebar();
    }
    const items = [
      ...(data.activityCheck ? [`<div class="ack-item activity">
        <span class="ack-icon" aria-hidden="true">🟢</span>
        <div class="ack-text"><b>Kontrola aktivity</b><span>Potvrď do ${escapeHtml(new Date(data.activityCheck.deadline).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', timeZone: 'Europe/Prague' }))}, že jsi v EMS aktivní.${data.activityCheck.message ? ` ${escapeHtml(data.activityCheck.message)}` : ''}</span></div>
        <button type="button" class="btn primary small" data-ack-activity>Jsem aktivní</button>
      </div>`] : []),
      ...(data.departmentChecks || []).map((entry) => `<div class="ack-item activity">
        <span class="ack-icon" aria-hidden="true">🟢</span>
        <div class="ack-text"><b>Kontrola aktivity · ${escapeHtml(entry.departmentName)}</b><span>Potvrď do ${escapeHtml(new Date(entry.deadline).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', timeZone: 'Europe/Prague' }))}, že jsi v oddělení aktivní.${entry.message ? ` ${escapeHtml(entry.message)}` : ''}</span></div>
        <button type="button" class="btn primary small" data-ack-dept-check="${escapeHtml(entry.id)}">Jsem aktivní</button>
      </div>`),
      ...(data.departmentRules || []).map((entry) => `<div class="ack-item">
        <span class="ack-icon" aria-hidden="true">📜</span>
        <div class="ack-text"><b>Nové předpisy oddělení ${escapeHtml(entry.departmentName)}</b><span>${escapeHtml(entry.summary)}</span></div>
        <a class="btn primary small" href="#department/${encodeURIComponent(entry.departmentId)}/rules">Přečíst a potvrdit</a>
      </div>`),
      ...data.announcements.map((entry) => `<div class="ack-item">
        <span class="ack-icon" aria-hidden="true">📣</span>
        <div class="ack-text"><b>Povinné oznámení${entry.author ? ` · ${escapeHtml(entry.author)}` : ''}</b><span>${escapeHtml(entry.message)}</span></div>
        <button type="button" class="btn primary small" data-ack-announcement="${escapeHtml(entry.id)}">Beru na vědomí</button>
      </div>`),
    ];
    bar.hidden = !items.length;
    bar.innerHTML = items.join('');
    $$('[data-ack-announcement]', bar).forEach((button) => button.onclick = async () => {
      button.disabled = true;
      try {
        await postJson('/api/announcements/ack', { id: button.dataset.ackAnnouncement });
        showToast('Potvrzeno.');
        loadPendingAcks();
      } catch (error) {
        alert(error.message);
        button.disabled = false;
      }
    });
    $$('[data-ack-dept-check]', bar).forEach((button) => button.onclick = async () => {
      button.disabled = true;
      try {
        await postJson('/api/activity-check/ack', { id: button.dataset.ackDeptCheck });
        showToast('Díky, aktivita potvrzena.');
        loadPendingAcks();
      } catch (error) { alert(error.message); button.disabled = false; }
    });
    $('[data-ack-activity]', bar)?.addEventListener('click', async (event) => {
      event.currentTarget.disabled = true;
      try {
        await postJson('/api/activity-check/ack', {});
        showToast('Díky, aktivita potvrzena.');
        loadPendingAcks();
      } catch (error) {
        alert(error.message);
      }
    });
    clearTimeout(pendingAcksTimer);
    pendingAcksTimer = setTimeout(loadPendingAcks, 5 * 60e3);
  }

  // A newly published version of the internal rules locks the site until the
  // member confirms they've read it (same overlay as the profile gate).
  async function renderRulesGate(pending) {
    if ($('#rulesGate')) return;
    document.body.classList.add('profile-gate-open');
    const gate = document.createElement('div');
    gate.id = 'rulesGate';
    gate.className = 'profile-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'rulesGateTitle');
    gate.innerHTML = `<div class="profile-gate-card rules-gate-card">${skeletonHtml(3)}</div>`;
    document.body.appendChild(gate);
    const card = $('.rules-gate-card', gate);
    let sections = [];
    try {
      const response = await fetch('/api/rules', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Předpisy se nepodařilo načíst.');
      sections = result.sections;
    } catch (error) {
      card.innerHTML = `<p class="content-editor-error">${escapeHtml(error.message)} Zkus stránku obnovit.</p>`;
      return;
    }
    card.innerHTML = `
      <div class="eyebrow"><span></span>INTERNÍ PŘEDPISY</div>
      <h2 id="rulesGateTitle">Nové znění interních předpisů</h2>
      <p>Vedení zveřejnilo ${escapeHtml(formatEditDate(pending.publishedAt))}${pending.publishedBy ? ` (${escapeHtml(pending.publishedBy)})` : ''} novou verzi předpisů. Než budeš web dál používat, přečti si je a potvrď.</p>
      <div class="rules-gate-summary"><b>Co se změnilo</b><p>${escapeHtml(pending.summary).replace(/\n/g, '<br>')}</p></div>
      <div class="rules-gate-text" tabindex="0" aria-label="Celé znění předpisů">
        ${sections.map((section, index) => `<section><h3>${index + 1}. ${escapeHtml(section.title)}</h3>${section.content ? markdownToHtml(section.content, `gate-${section.id}`) : ''}</section>`).join('')}
      </div>
      <label class="rules-gate-check"><input type="checkbox" id="rulesGateCheck"> <span>Přečetl/a jsem interní předpisy a budu se jimi řídit.</span></label>
      <p class="content-editor-error" id="rulesGateError" role="alert" hidden></p>
      <div class="profile-gate-actions">
        <button type="button" class="btn primary" id="rulesGateSubmit" disabled>Potvrdit a pokračovat</button>
        <button type="button" class="btn ghost small" id="rulesGateLogout">Odhlásit se</button>
      </div>`;
    const submit = $('#rulesGateSubmit', card);
    $('#rulesGateCheck', card).onchange = (event) => { submit.disabled = !event.target.checked; };
    $('#rulesGateLogout', card).onclick = async () => {
      try { await fetch('/auth/logout', { method: 'POST', credentials: 'same-origin' }); } finally { location.assign('/'); }
    };
    submit.onclick = async () => {
      submit.disabled = true;
      try {
        await postJson('/api/rules/ack', { revisionId: pending.id });
        gate.remove();
        document.body.classList.remove('profile-gate-open');
        showToast('Děkujeme, předpisy jsou potvrzené.');
        if (/^#\/?rules/.test(location.hash)) renderRules();
      } catch (error) {
        const box = $('#rulesGateError', card);
        box.textContent = error.message;
        box.hidden = false;
        if (/změnily/.test(error.message)) setTimeout(() => location.reload(), 2500);
        else submit.disabled = false;
      }
    };
  }

  async function renderProfileGate() {
    if ($('#profileGate')) return;
    document.body.classList.add('profile-gate-open');
    const gate = document.createElement('div');
    gate.id = 'profileGate';
    gate.className = 'profile-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'profileGateTitle');
    gate.innerHTML = `<div class="profile-gate-card">${skeletonHtml(3)}</div>`;
    document.body.appendChild(gate);
    const card = $('.profile-gate-card', gate);
    let options;
    try {
      const response = await fetch('/api/profile/options', { credentials: 'same-origin', cache: 'no-store' });
      options = await response.json();
      if (!response.ok || !options.ok) throw new Error(options.error || 'Nepodařilo se načíst seznam volaček.');
    } catch (error) {
      card.innerHTML = `<p class="content-editor-error">${escapeHtml(error.message || 'Nepodařilo se načíst seznam volaček.')} Zkus stránku obnovit.</p>`;
      return;
    }
    const maxLength = options.maxNickLength || 32;
    card.innerHTML = `
      <div class="eyebrow"><span></span>PRVNÍ PŘIHLÁŠENÍ</div>
      <h2 id="profileGateTitle">Nastav si IC jméno a volačku</h2>
      <p>Na webu i na Discordu vystupuješ pod přezdívkou ve tvaru <b>[volačka] Jméno</b>. Vyplň obojí a přezdívku ti na Discordu nastavíme sami.</p>
      <label class="profile-gate-label" for="profileName">IC jméno</label>
      <input type="text" id="profileName" class="profile-gate-input" maxlength="40" autocomplete="off" placeholder="Jan Novák">
      <label class="profile-gate-label" for="profileTag">Volačka</label>
      <select id="profileTag" class="profile-gate-input">
        ${options.ranks.length === 1 ? '' : '<option value="">— vyber volačku —</option>'}
        ${options.ranks.map((rank) => `<option value="${escapeHtml(rank.tag)}">${escapeHtml(rank.tag)} — ${escapeHtml(rank.names.join(', '))}</option>`).join('')}
      </select>
      <p class="profile-gate-hint">Noví členové začínají jako EMT. Vyšší hodnost získáš přes žádost o povýšení.</p>
      <p class="profile-gate-preview">Tvoje přezdívka bude: <b id="profilePreview">—</b> <small id="profileLength"></small></p>
      <p class="content-editor-error" id="profileError" role="alert" hidden></p>
      <div class="profile-gate-actions">
        <button type="button" class="btn primary" id="profileSubmit">Uložit a pokračovat</button>
        <button type="button" class="btn ghost small" id="profileLogout">Odhlásit se</button>
      </div>`;

    const nameInput = $('#profileName', card);
    const tagSelect = $('#profileTag', card);
    const errorBox = $('#profileError', card);
    const nickFor = () => {
      const name = nameInput.value.replace(/\s+/g, ' ').trim();
      return tagSelect.value && name ? `[${tagSelect.value}] ${name}` : '';
    };
    const updatePreview = () => {
      const nick = nickFor();
      $('#profilePreview', card).textContent = nick || '—';
      const length = $('#profileLength', card);
      length.textContent = nick ? `${nick.length}/${maxLength}` : '';
      length.classList.toggle('over', nick.length > maxLength);
    };
    nameInput.oninput = updatePreview;
    tagSelect.onchange = updatePreview;
    nameInput.focus();

    $('#profileLogout', card).onclick = async () => {
      try { await fetch('/auth/logout', { method: 'POST', credentials: 'same-origin' }); } finally { location.assign('/'); }
    };
    $('#profileSubmit', card).onclick = async () => {
      errorBox.hidden = true;
      const fullName = nameInput.value.replace(/\s+/g, ' ').trim();
      const nick = nickFor();
      const fail = (text) => { errorBox.textContent = text; errorBox.hidden = false; };
      if (fullName.length < 2) return fail('Zadej své IC jméno.');
      if (!tagSelect.value) return fail('Vyber volačku ze seznamu.');
      if (nick.length > maxLength) return fail(`Přezdívka může mít nejvýš ${maxLength} znaků — zkrať jméno.`);
      const button = $('#profileSubmit', card);
      button.disabled = true;
      try {
        const response = await fetch('/api/profile/setup', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fullName, tag: tagSelect.value }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Uložení se nepovedlo.');
        location.reload();
      } catch (error) {
        fail(error.message || 'Uložení se nepovedlo.');
        button.disabled = false;
      }
    };
  }

  let heartbeatTimer = null;

  function startSessionHeartbeat() {
    if (heartbeatTimer) return;
    heartbeatTimer = setInterval(checkSessionHeartbeat, 45000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkSessionHeartbeat();
    });
  }

  async function checkSessionHeartbeat() {
    if (document.visibilityState !== 'visible' || !state.userId) return;
    try {
      const response = await fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) return;
      const session = await response.json();
      if (!session.authenticated) return;
      if (session.activeTest && !state.testLocked) {
        state.testLocked = true;
        await loadActiveTest();
        renderTestView();
      }
      const expiresAt = session.expiresAt ? new Date(session.expiresAt).getTime() : null;
      if (expiresAt && expiresAt - Date.now() < 20 * 60 * 1000) await refreshSessionSilently();
      loadNotifications();
    } catch {
      // Best effort — appka to zkusí znovu při dalším tiku.
    }
  }

  async function loadNotifications() {
    try {
      const response = await fetch('/api/notifications', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) return;
      const result = await response.json();
      if (!result.ok) return;
      state.notifications = result.entries || [];
      const badge = $('#notificationsBadge');
      if (result.unreadCount > 0) {
        badge.hidden = false;
        badge.textContent = result.unreadCount > 9 ? '9+' : String(result.unreadCount);
      } else {
        badge.hidden = true;
      }
      if (!$('#notificationsPanel').hidden) renderNotificationsList();
    } catch {
      // Best effort — appka to zkusí znovu při dalším tiku.
    }
  }

  function renderNotificationsList() {
    const list = $('#notificationsList');
    if (!state.notifications || !state.notifications.length) {
      list.innerHTML = '<div class="notifications-empty">Zatím žádná upozornění.</div>';
      return;
    }
    list.innerHTML = state.notifications.map((entry) => `
      <button type="button" class="notification-item${entry.kind === 'announcement' ? ' announcement' : ''}${entry.read ? '' : ' unread'}" data-notification-id="${escapeHtml(entry.id)}" data-link="${escapeHtml(entry.link || '')}">
        ${entry.kind === 'announcement' ? '<span class="notification-tag">📣 Oznámení</span>' : ''}
        <span>${escapeHtml(entry.message)}</span>
        <small>${entry.kind === 'announcement' ? `${entry.author ? `${escapeHtml(entry.author)} · ` : ''}${entry.audienceLabel ? `pro ${escapeHtml(entry.audienceLabel)} · ` : ''}` : ''}${new Date(entry.createdAt).toLocaleString('cs')}</small>
      </button>`).join('');
    $$('.notification-item', list).forEach((button) => button.onclick = () => openNotification(button.dataset.notificationId, button.dataset.link));
  }

  async function openNotification(id, link) {
    try {
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ id }),
      });
    } catch {
      // Best effort.
    }
    const entry = state.notifications.find((item) => item.id === id);
    if (entry) entry.read = true;
    renderNotificationsList();
    loadNotifications();
    if (link) { $('#notificationsPanel').hidden = true; location.hash = link; }
  }

  async function refreshSessionSilently() {
    try {
      await fetch('/api/session/refresh', { method: 'POST', credentials: 'same-origin' });
    } catch {
      // Best effort — appka to zkusí znovu při dalším tiku.
    }
  }

  function checkWelcomeSplash(name, avatarUrl) {
    const params = new URLSearchParams(location.search);
    const welcome = params.get('welcome');
    if (welcome !== 'first' && welcome !== 'back') return;
    params.delete('welcome');
    const rest = params.toString();
    history.replaceState(null, '', location.pathname + (rest ? `?${rest}` : '') + location.hash);
    showWelcomeSplash(welcome === 'first', name, avatarUrl);
  }

  let welcomeDismissTimer = null;
  let welcomeAbortController = null;

  function showWelcomeSplash(isFirst, name, avatarUrl) {
    const el = $('#welcomeSplash');
    const iconEl = $('#welcomeSplashIcon');
    if (isFirst) {
      iconEl.textContent = '🚑';
      $('#welcomeSplashTitle').textContent = 'Vítej v EMS Internal System!';
      $('#welcomeSplashText').innerHTML = 'Materiály najdeš rozdělené podle oblastí — stačí si jednu vybrat v postranním menu. Témata si můžeš označovat jako přečtená, procvičovat u nich otázky, projít modelové situace, a když ti správce zadá test, uvidíš ho hned po přihlášení. Klidně se rozkoukej.<br><br>Appka ale nabízí mnohem víc než jen materiály — odznaky, žebříčky, denní otázky a spoustu dalšího. Všechno je vysvětlené v <a href="#help">Nápovědě</a>.';
    } else {
      if (avatarUrl) {
        iconEl.innerHTML = `<img src="${escapeHtml(avatarUrl)}" alt="" width="56" height="56">`;
      } else {
        iconEl.textContent = '🚑';
      }
      $('#welcomeSplashTitle').textContent = name ? `Vítej zpět, ${name}!` : 'Vítej zpět!';
      $('#welcomeSplashText').textContent = 'Nezapomeň na dnešní otázku dne, ať neztratíš sérii — a klidně se mrkni, jestli ti mezitím nepřibylo něco nového k přečtení.';
    }
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('visible'));

    clearTimeout(welcomeDismissTimer);
    welcomeDismissTimer = setTimeout(hideWelcomeSplash, 5 * 60 * 1000);
    if (welcomeAbortController) welcomeAbortController.abort();
    welcomeAbortController = new AbortController();
    const opts = { once: true, passive: true, signal: welcomeAbortController.signal };
    ['click', 'keydown', 'scroll', 'touchstart'].forEach((evt) => document.addEventListener(evt, hideWelcomeSplash, opts));
  }

  function hideWelcomeSplash() {
    clearTimeout(welcomeDismissTimer);
    if (welcomeAbortController) { welcomeAbortController.abort(); welcomeAbortController = null; }
    const el = $('#welcomeSplash');
    if (el.hidden || el.classList.contains('hiding')) return;
    el.classList.remove('visible');
    el.classList.add('hiding');
    setTimeout(() => { el.hidden = true; el.classList.remove('hiding'); }, 500);
  }

  // Collapsed by default: only the badge icon + title show; the holder name
  // unfolds on hover or keyboard focus (and is always in the accessible name).
  function setChampionBanner(el, emoji, title, nameClass, displayName) {
    const name = displayName || 'Neznámý';
    // The sizer keeps the pill's collapsed width in the topbar; the inner layer is
    // absolutely positioned and grows leftwards over its neighbours on hover, so
    // expanding never reflows the topbar or slides out from under the cursor.
    el.innerHTML = `<span class="champion-banner-sizer" aria-hidden="true"><span>${emoji}</span><span class="champion-banner-label">${title}</span></span>
      <span class="champion-banner-inner"><span aria-hidden="true">${emoji}</span><span class="champion-banner-label">${title}</span><span class="champion-banner-reveal"><span class="${nameClass}">${escapeHtml(name)}</span></span></span>`;
    el.setAttribute('aria-label', `${title}: ${name}`);
    el.title = `${title}: ${name}`;
  }

  async function loadChampionBanner() {
    const el = $('#championBanner');
    if (!el) return;
    try {
      const response = await fetch('/api/champion', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      const champion = response.ok && result.ok ? result.champion : null;
      state.isChampion = Boolean(champion?.discordId && champion.discordId === state.userId);
      renderUserPanelName();
      if (!champion?.discordId) { el.hidden = true; return; }
      setChampionBanner(el, '🏆', 'Šampion série', 'champion-name', champion.displayName);
      el.hidden = false;
    } catch {
      el.hidden = true;
    }
  }

  async function loadTestChampionBanner() {
    const el = $('#testChampionBanner');
    if (!el) return;
    try {
      const response = await fetch('/api/test-champion', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok || !result.champion?.discordId) { el.hidden = true; return; }
      setChampionBanner(el, '🎯', 'Šampion testů', 'test-champion-name', result.champion.displayName);
      el.hidden = false;
    } catch {
      el.hidden = true;
    }
  }

  async function loadLegendChampionBanner() {
    const el = $('#legendChampionBanner');
    if (!el) return;
    try {
      const response = await fetch('/api/legend-champion', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      const champion = response.ok && result.ok ? result.champion : null;
      state.isLegendChampion = Boolean(champion?.discordId && champion.discordId === state.userId);
      renderUserPanelName();
      if (!champion?.discordId) { el.hidden = true; return; }
      setChampionBanner(el, '💎', 'Legenda série', 'legend-champion-name', champion.displayName);
      el.hidden = false;
    } catch {
      el.hidden = true;
    }
  }

  function initAnimatedDetails() {
    document.addEventListener('click', (event) => {
      const summary = event.target.closest('summary');
      if (!summary) return;
      const details = summary.parentElement;
      if (!details || details.tagName !== 'DETAILS') return;
      const content = summary.nextElementSibling;
      if (!content) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (details.dataset.animating) return;
      event.preventDefault();
      details.dataset.animating = '1';

      const cleanup = () => {
        delete details.dataset.animating;
        content.style.height = '';
        content.style.overflow = '';
        content.style.transition = '';
      };

      if (details.open) {
        const startHeight = content.scrollHeight;
        content.style.overflow = 'hidden';
        content.style.height = `${startHeight}px`;
        void content.offsetHeight;
        content.style.transition = 'height var(--dur-base) var(--ease-standard)';
        const finish = () => { details.open = false; cleanup(); };
        content.addEventListener('transitionend', finish, { once: true });
        setTimeout(finish, 400);
        requestAnimationFrame(() => { content.style.height = '0px'; });
      } else {
        details.open = true;
        const targetHeight = content.scrollHeight;
        content.style.overflow = 'hidden';
        content.style.height = '0px';
        void content.offsetHeight;
        content.style.transition = 'height var(--dur-base) var(--ease-standard)';
        content.addEventListener('transitionend', cleanup, { once: true });
        setTimeout(cleanup, 400);
        requestAnimationFrame(() => { content.style.height = `${targetHeight}px`; });
      }
    });
  }

  renderNavigation();
  bindGlobalEvents();
  loadDiscordSession();
  loadUserData();
  loadChampionBanner();
  loadTestChampionBanner();
  loadLegendChampionBanner();
  initAnimatedDetails();
  route();
})();

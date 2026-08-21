(() => {
  'use strict';

  const data = window.EMS_DATA;
  if (!data) throw new Error('Chybí data encyklopedie.');

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const categories = data.categories;
  const topics = categories.flatMap((category) => category.topics.map((topic) => ({ ...topic, categoryData: category })));
  const topicById = new Map(topics.map((topic) => [topic.id, topic]));
  const categoryByKey = new Map(categories.map((category) => [category.key, category]));
  const state = {
    realm: localStorage.getItem('ems-realm') || 'all',
    bookmarks: new Set(),
    notes: {},
    recent: [],
    read: new Set(),
    isAdmin: false,
    isSuperAdmin: false,
    userId: null,
    adminTab: 'users',
    testLocked: false,
    activeTest: null,
    searchIndex: -1,
    searchResults: [],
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

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function inlineMarkdown(value) {
    let output = escapeHtml(value);
    output = output.replace(/\[([^\]]+)]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    output = output.replace(/`([^`]+)`/g, '<code>$1</code>');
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
        html.push(ordered
          ? `<li value="${ordered[1]}">${inlineMarkdown(ordered[2])}</li>`
          : `<li>${inlineMarkdown(unordered[1])}</li>`);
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

  function topicIcon(topic) {
    const emoji = topic.channel.match(/^([^\w-]+)-/u)?.[1];
    return emoji || categoryIcons[topic.category] || '•';
  }

  function categoryCount(category) {
    return category.topics.filter((topic) => !topic.reference).length;
  }

  function setView(view) {
    $('#homeView').hidden = view !== 'home';
    $('#categoryView').hidden = view !== 'category';
    $('#topicView').hidden = view !== 'topic';
    $('#specialView').hidden = view !== 'special';
  }

  function setActiveNav(type, key = '') {
    $$('.main-nav .nav-link, .category-nav .nav-link').forEach((link) => link.classList.remove('active'));
    if (type === 'home') $('[data-home].nav-link')?.classList.add('active');
    if (type === 'special') $(`[data-special="${key}"]`)?.classList.add('active');
    if (type === 'category' || type === 'topic') $(`[data-category-link="${key}"]`)?.classList.add('active');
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
      <a class="nav-link${location.hash === '#home' || !location.hash ? ' active' : ''}" href="#home" data-home><span>⌂</span>Přehled</a>
      ${selectedRealm?.key === 'field' ? '<a class="nav-link" href="#xabcde" data-special="xabcde"><span>＋</span>XABCDE</a>' : ''}
      <a class="nav-link" href="#bookmarks" data-special="bookmarks"><span>☆</span>Uložené</a>
      <a class="nav-link" href="#notes" data-special="notes"><span>📝</span>Poznámky</a>
      <a class="nav-link" href="#mytests" data-special="mytests"><span>🧾</span>Moje testy</a>
      <a class="nav-link" href="#sources" data-special="sources"><span>□</span>Zdroje</a>
      ${state.isAdmin ? '<a class="nav-link" href="#admin" data-special="admin"><span>⚙</span>Administrace</a>' : ''}
    `;

    $('#realmNav').innerHTML = selectedRealm
      ? `<a class="nav-link active" href="#home" data-realm-link="${selectedRealm.key}">
          <span>${selectedRealm.icon}</span>${escapeHtml(selectedRealm.title)}
        </a>
        <a class="nav-link realm-reset" href="#home" data-reset-realm>
          <span>↶</span>Změnit oblast
        </a>`
      : data.realms.filter((realm) => realm.key !== 'all').map((realm) => `
          <a class="nav-link" href="#home" data-realm-link="${realm.key}">
            <span>${realm.icon}</span>${escapeHtml(realm.title)}
          </a>
        `).join('');

    $('#categoryNav').innerHTML = visibleCategories.length
      ? visibleCategories.map((category) => `
          <a class="nav-link" href="#category/${category.key}" data-category-link="${category.key}">
            <span>${categoryIcons[category.key]}</span>${escapeHtml(category.title)}
          </a>
        `).join('')
      : '<span class="nav-empty">Nejdřív vyber oblast materiálů.</span>';

    $$('[data-realm-link]').forEach((link) => link.addEventListener('click', () => {
      state.realm = link.dataset.realmLink;
      localStorage.setItem('ems-realm', state.realm);
      renderLibrary();
      closeSidebar();
    }));
    $('[data-reset-realm]')?.addEventListener('click', () => {
      state.realm = 'all';
      localStorage.setItem('ems-realm', state.realm);
      renderHome();
      closeSidebar();
    });
    $$('[data-home]', $('#mainNav')).forEach((link) => link.addEventListener('click', closeSidebar));
  }

  function renderHome() {
    $('#heroStats').innerHTML = [
      [data.stats.categories, 'kapitol'],
      [data.stats.topics, 'témat'],
      [data.stats.images, 'obrázků'],
      [4, 'oblasti'],
    ].map(([value, label]) => `<div class="hero-stat"><b>${value}</b><span>${label}</span></div>`).join('');
    $('#disclaimerText').textContent = data.disclaimer;
    $('#realmCards').innerHTML = data.realms.filter((realm) => realm.key !== 'all').map((realm) => {
      const count = categories.filter((category) => category.realm === realm.key).reduce((sum, category) => sum + categoryCount(category), 0);
      return `<button class="realm-card${state.realm === realm.key ? ' active' : ''}" data-realm="${realm.key}" data-icon="${realm.icon}" style="--realm-color:${realmColors[realm.key]}">
        <small>${count} TÉMAT</small><b>${escapeHtml(realm.title)}</b><span>${escapeHtml(realmDescriptions[realm.key])}</span>
      </button>`;
    }).join('');
    $$('.realm-card').forEach((button) => button.addEventListener('click', () => {
      state.realm = button.dataset.realm;
      localStorage.setItem('ems-realm', state.realm);
      renderHome();
      renderLibrary();
      $('#library').scrollIntoView({ behavior: 'smooth' });
    }));
    renderRecent();
    renderLibrary();
  }

  function renderRecent() {
    const recentTopics = state.recent.map((id) => topicById.get(id)).filter(Boolean);
    $('#recentSection').hidden = recentTopics.length === 0;
    if (recentTopics.length === 0) return;
    $('#recentList').innerHTML = recentTopics.map((topic) => `
      <button class="topic-row" data-topic-id="${topic.id}">
        <span class="topic-row-icon">${topicIcon(topic)}</span>
        <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b><span>${escapeHtml(topic.categoryData.title)}</span></span>
        <span class="level-pill">Otevřít</span>
      </button>`).join('');
    $$('[data-topic-id]', $('#recentList')).forEach((button) => button.onclick = () => { location.hash = `topic/${button.dataset.topicId}`; });
  }

  function renderLibrary() {
    const selected = data.realms.find((realm) => realm.key === state.realm) || data.realms[0];
    const visible = state.realm === 'all' ? [] : categories.filter((category) => category.realm === state.realm);
    $('#libraryTitle').textContent = state.realm === 'all' ? 'Nejdřív vyber oblast' : selected.title;
    $('#libraryDescription').textContent = state.realm === 'all'
      ? 'Zvol terénní péči, nemocniční péči, psychiatrii nebo školení. Potom uvidíš pouze kapitoly patřící do vybrané oblasti.'
      : realmDescriptions[state.realm];
    renderSidebarNavigation();
    $$('[data-realm-link]').forEach((link) => link.classList.toggle('active', link.dataset.realmLink === state.realm));
    $$('.realm-card').forEach((button) => button.classList.toggle('active', button.dataset.realm === state.realm));
    $('#categoryGrid').innerHTML = visible.length ? visible.map((category) => `
      <article class="category-card" data-open-category="${category.key}" tabindex="0" role="link">
        <div class="category-image">
          <img src="${category.image.file}" alt="${escapeHtml(category.image.alt)}" loading="lazy">
          <span class="category-tag">${escapeHtml(realmNames[category.realm])}</span>
        </div>
        <div class="category-body">
          <h3>${categoryIcons[category.key]} ${escapeHtml(category.title)}</h3>
          <p>${escapeHtml(category.description)}</p>
          <div class="category-meta"><span>${categoryCount(category)} témat + slovník</span><i>Otevřít →</i></div>
        </div>
      </article>
    `).join('') : '<div class="empty-card">Vyber nahoře oblast, kterou chceš otevřít. Ostatní materiály se potom skryjí.</div>';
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
    document.title = `${category.title} · EMS Field Guide`;
    $('#categoryHero').innerHTML = `
      <img src="${category.image.file}" alt="${escapeHtml(category.image.alt)}">
      <div class="category-hero-copy">
        <span class="access-pill">${escapeHtml(category.accessLabel)}</span>
        <h1>${categoryIcons[key]} ${escapeHtml(category.title)}</h1>
        <p>${escapeHtml(category.description)}</p>
      </div>`;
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
      return `<button class="topic-row" data-topic-id="${topic.id}">
        <span class="topic-row-icon">${topicIcon(topic)}</span>
        <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b><span>${escapeHtml(topic.simple)}</span></span>
        <span class="level-pill ${levelClass}">${escapeHtml(topic.level)}</span>
      </button>`;
    }).join('') : '<div class="empty-card">V této kapitole jsem takový výraz nenašel.</div>';
    $$('[data-topic-id]', $('#topicList')).forEach((button) => button.addEventListener('click', () => {
      location.hash = `topic/${button.dataset.topicId}`;
    }));
  }

  function renderTopic(id) {
    const topic = topicById.get(id);
    if (!topic) return routeHome();
    const category = topic.categoryData;
    state.realm = category.realm;
    localStorage.setItem('ems-realm', state.realm);
    trackRecent(topic.id);
    renderSidebarNavigation();
    setView('topic');
    setActiveNav('topic', topic.category);
    document.title = `${topic.title} · EMS Field Guide`;
    $('#breadcrumbs').innerHTML = `
      <button data-crumb-home>Přehled</button><span>›</span>
      <button data-crumb-category="${category.key}">${escapeHtml(category.title)}</button><span>›</span>
      <span>${escapeHtml(topic.title)}</span>`;
    $('[data-crumb-home]').onclick = () => { location.hash = 'home'; };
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
    bindReadToggle(topic);
    $('#flashcardBtn').onclick = () => openFlashcards(topic);

    $('#articleContent').innerHTML = topic.messages.map((message, index) => renderMessage(message, topic, index)).join('');
    bindArticleImages();
    buildToc();
    renderPager(topic);
    scrollTo({ top: 0, behavior: 'smooth' });
    closeSidebar();
  }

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

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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

  function renderPager(topic) {
    const categoryTopics = topic.categoryData.topics;
    const index = categoryTopics.findIndex((item) => item.id === topic.id);
    const previous = categoryTopics[index - 1];
    const next = categoryTopics[index + 1];
    $('#topicFooter').innerHTML = `
      ${previous ? `<a class="pager" href="#topic/${previous.id}"><small>← Předchozí</small><b>${escapeHtml(previous.title)}</b></a>` : '<span></span>'}
      ${next ? `<a class="pager next" href="#topic/${next.id}"><small>Další →</small><b>${escapeHtml(next.title)}</b></a>` : ''}`;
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
      if (state.testLocked) return;
      renderSidebarNavigation();
      if (location.hash === '#home' || !location.hash) renderHome();
      if (location.hash.startsWith('#topic/')) renderTopic(location.hash.slice('#topic/'.length));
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
    persistUserData();
    if (rerender) renderTopic(id);
  }

  async function persistUserData() {
    try {
      await fetch('/api/userdata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ favorites: [...state.bookmarks], notes: state.notes, recent: state.recent, read: [...state.read] }),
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
    $('#flashcardQuestion').textContent = 'Načítám…';
    $('#flashcardQuestion').classList.remove('flipped');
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
        $('#flashcardQuestion').textContent = 'Pro toto téma zatím nejsou k dispozici žádné procvičovací otázky.';
        $('#flashcardCount').textContent = '';
        return;
      }
      flashcardState = { questions: result.questions, index: 0, flipped: false };
      $('#flashcardPrevBtn').hidden = false;
      $('#flashcardNextBtn').hidden = false;
      renderFlashcard();
    } catch (error) {
      flashcardState = null;
      $('#flashcardQuestion').textContent = error.message || 'Nepodařilo se načíst otázky.';
    }
  }

  function renderFlashcard() {
    if (!flashcardState) return;
    const { questions, index, flipped } = flashcardState;
    const question = questions[index];
    $('#flashcardCount').textContent = `Otázka ${index + 1}/${questions.length}`;
    $('#flashcardFlipBtn').hidden = false;
    $('#flashcardQuestion').classList.toggle('flipped', flipped);
    if (flipped) {
      $('#flashcardQuestion').textContent = question.answer || 'Pro tuto otázku není uložená odpověď.';
      $('#flashcardFlipBtn').textContent = '↺ Zpět na otázku';
    } else {
      $('#flashcardQuestion').textContent = question.text;
      $('#flashcardFlipBtn').textContent = '🔄 Zobrazit odpověď';
    }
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

  function renderSpecial(type) {
    state.realm = type === 'xabcde' ? 'field' : 'all';
    localStorage.setItem('ems-realm', state.realm);
    renderSidebarNavigation();
    setView('special');
    setActiveNav('special', type);
    scrollTo({ top: 0, behavior: 'smooth' });
    closeSidebar();
    if (type === 'xabcde') renderXabcde();
    else if (type === 'bookmarks') renderBookmarks();
    else if (type === 'notes') renderNotes();
    else if (type === 'admin') renderAdmin();
    else if (type === 'mytests') renderMyTests();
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

  function renderTestView() {
    setView('special');
    setActiveNav('special', 'test');
    document.title = 'Test znalostí · EMS Field Guide';
    closeSidebar();
    const test = state.activeTest;
    if (!test) {
      $('#specialView').innerHTML = '<div class="empty-card">Načítám test…</div>';
      return;
    }
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>OVĚŘENÍ ZNALOSTÍ</div><h1>Test znalostí</h1><p>Odpověz vlastními slovy na všechny otázky. Dokud test neodešleš, nejde procházet materiály.</p></header>
      <form class="test-form" id="testForm">
        ${test.questions.map((question, index) => `
          <div class="test-question">
            <b>${index + 1}. ${escapeHtml(question.text)}</b>
            <textarea data-question-id="${question.id}" rows="3" placeholder="Tvoje odpověď…" required></textarea>
          </div>`).join('')}
        <button type="submit" class="btn primary">Odeslat test</button>
        <small id="testStatusMsg" role="status"></small>
      </form>`;
    $('#testForm').addEventListener('submit', submitTest);
  }

  async function submitTest(event) {
    event.preventDefault();
    const answers = {};
    $$('[data-question-id]', $('#testForm')).forEach((textarea) => { answers[textarea.dataset.questionId] = textarea.value.trim(); });
    if (Object.values(answers).some((value) => !value)) {
      $('#testStatusMsg').textContent = 'Vyplň prosím všechny otázky.';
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

  function renderXabcde() {
    document.title = 'XABCDE · EMS Field Guide';
    const steps = [
      ['X', 'Masivní krvácení', 'Najdi a okamžitě zastav život ohrožující zevní krvácení. Ověř účinek a poznamenej čas turniketu.', 'procedures/x-masivni-krvaceni'],
      ['A', 'Dýchací cesty', 'Ověř, zda pacient mluví a zda jsou dýchací cesty průchodné. Při problému je zprůchodni v rozsahu kompetencí.', 'procedures/a-dychaci-cesty'],
      ['B', 'Dýchání', 'Zkontroluj frekvenci, symetrii hrudníku, okysličení a známky poranění hrudníku.', 'procedures/b-dychani'],
      ['C', 'Krevní oběh', 'Hodnoť puls, tlak, prokrvení a známky šoku. Pokračuj v hledání skrytého krvácení.', 'procedures/c-krevni-obeh'],
      ['D', 'Neurologický stav', 'Rychle zhodnoť vědomí, zornice, pohyb a glykémii podle situace.', 'procedures/d-neurologicky-stav'],
      ['E', 'Celkové vyšetření', 'Odhal další poranění, potom pacienta znovu zakryj a chraň před podchlazením.', 'procedures/e-celkove-vysetreni'],
    ];
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>RYCHLÝ ALGORITMUS</div><h1>XABCDE bez zaváhání</h1><p>Postupuj v pořadí a řeš první nalezený život ohrožující problém. Kliknutím otevřeš podrobnou kapitolu.</p></header>
      <div class="xabcde-grid">${steps.map(([letter, title, text, id]) => `
        <a class="xabcde-step" href="#topic/${id}"><strong>${letter}</strong><div><h2>${title}</h2><p>${text}</p></div></a>
      `).join('')}</div>`;
  }

  function renderBookmarks() {
    document.title = 'Uložené materiály · EMS Field Guide';
    const saved = topics.filter((topic) => state.bookmarks.has(topic.id));
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>RYCHLÝ PŘÍSTUP</div><h1>Uložené materiály</h1><p>Oblíbená témata zůstávají uložená pouze v tomto prohlížeči.</p></header>
      <div class="bookmark-grid">${saved.length ? saved.map((topic) => `
        <button class="topic-row" data-topic-id="${topic.id}">
          <span class="topic-row-icon">${topicIcon(topic)}</span>
          <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b><span>${escapeHtml(topic.categoryData.title)}</span></span>
          <span class="level-pill">Otevřít</span>
        </button>`).join('') : '<div class="empty-card">Zatím tu nic není. U tématu klikni na „☆ Uložit“.</div>'}</div>`;
    $$('[data-topic-id]', $('#specialView')).forEach((button) => button.onclick = () => { location.hash = `topic/${button.dataset.topicId}`; });
  }

  function renderNotes() {
    document.title = 'Moje poznámky · EMS Field Guide';
    const noted = topics.filter((topic) => state.notes[topic.id]);
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>SOUKROMÉ POZNÁMKY</div><h1>Moje poznámky</h1><p>Poznámky vidíš jen ty, jsou vázané na tvůj Discord účet.</p></header>
      <div class="bookmark-grid">${noted.length ? noted.map((topic) => `
        <button class="topic-row" data-topic-id="${topic.id}">
          <span class="topic-row-icon">${topicIcon(topic)}</span>
          <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b><span>${escapeHtml(state.notes[topic.id])}</span></span>
          <span class="level-pill">Otevřít</span>
        </button>`).join('') : '<div class="empty-card">Zatím žádné poznámky. U tématu napiš text do „📝 Moje poznámka“, uloží se automaticky.</div>'}</div>`;
    $$('[data-topic-id]', $('#specialView')).forEach((button) => button.onclick = () => { location.hash = `topic/${button.dataset.topicId}`; });
  }

  async function renderAdmin(tab) {
    state.adminTab = tab || state.adminTab || 'users';
    document.title = 'Administrace · EMS Field Guide';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>SPRÁVA</div><h1>Administrace</h1><p>Data uživatelů a nahlášené nepřesnosti na jednom místě.</p></header>
      <div class="admin-tabs">
        <button class="admin-tab${state.adminTab === 'users' ? ' active' : ''}" type="button" data-admin-tab="users">Uživatelská data</button>
        <button class="admin-tab${state.adminTab === 'reports' ? ' active' : ''}" type="button" data-admin-tab="reports">Nahlášené nepřesnosti</button>
        <button class="admin-tab${state.adminTab === 'questions' ? ' active' : ''}" type="button" data-admin-tab="questions">Otázky ke kapitolám</button>
        <button class="admin-tab${state.adminTab === 'tests' ? ' active' : ''}" type="button" data-admin-tab="tests">Testy</button>
        <button class="admin-tab${state.adminTab === 'progress' ? ' active' : ''}" type="button" data-admin-tab="progress">Postup</button>
      </div>
      <div id="adminList"><div class="empty-card">Načítám…</div></div>`;
    $$('[data-admin-tab]').forEach((button) => button.onclick = () => renderAdmin(button.dataset.adminTab));
    if (state.adminTab === 'reports') await loadAdminReports();
    else if (state.adminTab === 'questions') await loadAdminQuestions();
    else if (state.adminTab === 'tests') await loadAdminTests();
    else if (state.adminTab === 'progress') await loadAdminProgress();
    else await loadAdminUsers();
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
      container.innerHTML = `<div class="admin-list">${categories.map((category) => {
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
              <div class="admin-row progress-row">
                <div class="admin-row-info">
                  <b>${escapeHtml(topic.title)}</b>
                  <small>${readCount}/${eligible.length} přečteno · ${percent}%</small>
                </div>
                <div class="progress-bar"><span style="width:${percent}%"></span></div>
              </div>`;
            }).join('') : '<span class="nav-empty">Zatím nikdo s přístupem do této oblasti nemá uložená data.</span>'}
          </div>
        </details>`;
      }).join('')}</div>`;
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst postup.')}</div>`;
    }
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
      container.innerHTML = `<div class="admin-list">${result.users.map((user) => `
        <div class="admin-row" data-discord-id="${escapeHtml(user.discordId)}">
          <div class="admin-row-info">
            <b>${escapeHtml(user.displayName || user.username || 'Neznámý uživatel')}</b>
            <small>@${escapeHtml(user.username || '?')} · ID ${escapeHtml(user.discordId)}</small>
            <small>${user.favorites ?? 0} oblíbených · ${user.notes ?? 0} poznámek · ${user.read ?? 0} přečteno${user.updatedAt ? ' · naposledy ' + new Date(user.updatedAt).toLocaleDateString('cs') : ''}</small>
          </div>
          <div class="admin-row-actions">
            <button class="btn ghost admin-view-read" type="button">Zobrazit přečtené</button>
            <button class="btn ghost admin-delete" type="button">Smazat data</button>
          </div>
        </div>`).join('')}</div>`;
      $$('.admin-delete', container).forEach((button) => button.onclick = () => deleteAdminUser(button.closest('.admin-row').dataset.discordId, button));
      $$('.admin-view-read', container).forEach((button) => button.onclick = () => openReadDialog(button.closest('.admin-row').dataset.discordId));
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst data.')}</div>`;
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
    body.innerHTML = '<div class="empty-card">Načítám…</div>';
    dialog.dataset.discordId = discordId;
    dialog.showModal();
    try {
      const response = await fetch(`/api/admin/users?discordId=${encodeURIComponent(discordId)}`, { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst data.');
      const readTopics = (result.read || []).map((id) => topicById.get(id)).filter(Boolean);
      const row = $(`.admin-row[data-discord-id="${CSS.escape(discordId)}"] b`);
      const userName = row ? row.textContent : 'uživatele';
      dialog.dataset.userName = userName;
      $('#readListTitle').textContent = `Přečtená témata — ${userName}`;
      if (!readTopics.length) {
        body.innerHTML = '<div class="empty-card">Zatím nic neoznačil/a jako přečtené.</div>';
        updateAssignButtonState();
        return;
      }
      body.innerHTML = readTopics.map((topic) => `
        <label class="topic-row test-select-row">
          <span class="topic-row-icon">${topicIcon(topic)}</span>
          <span class="topic-row-copy"><b>${escapeHtml(topic.title)}</b><span>${escapeHtml(topic.categoryData.title)}</span></span>
          <input type="checkbox" class="test-select-checkbox" value="${topic.id}" data-category="${topic.categoryData.key}">
        </label>`).join('');
      $$('.test-select-checkbox', body).forEach((checkbox) => checkbox.onchange = updateAssignButtonState);
      updateAssignButtonState();
    } catch (error) {
      body.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst data.')}</div>`;
      updateAssignButtonState();
    }
  }

  function updateAssignButtonState() {
    const checked = $$('.test-select-checkbox:checked', $('#readListBody'));
    const btn = $('#readListAssignBtn');
    btn.disabled = checked.length < 5;
    btn.textContent = `Zadat test z vybraných (${checked.length}/5+)`;
  }

  async function assignSelectedTest() {
    const dialog = $('#readListDialog');
    const discordId = dialog.dataset.discordId;
    const userName = dialog.dataset.userName;
    const checked = $$('.test-select-checkbox:checked', $('#readListBody'));
    const topicIds = checked.map((checkbox) => checkbox.value);
    if (topicIds.length < 5) return;
    if (!confirm(`Zadat test uživateli ${userName}? Přepne se do testovacího režimu a nebude moct procházet materiály, dokud test neodešle.`)) return;

    const btn = $('#readListAssignBtn');
    btn.disabled = true;
    btn.textContent = 'Zadávám…';
    $('#readListAssignMsg').textContent = '';
    try {
      const response = await fetch('/api/admin/test/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ discordId, userName, topicIds }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Zadání testu selhalo.');
      $('#readListAssignMsg').textContent = `Test zadán (${result.test.questions.length} otázek). Uživatel je teď v testovém režimu.`;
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
      container.innerHTML = `<div class="admin-list">${result.reports.map((report) => `
        <button class="admin-row admin-report-row" type="button" data-report-id="${escapeHtml(report.id)}">
          <span class="status-dot status-${report.status}" aria-hidden="true"></span>
          <div class="admin-row-info">
            <b>${escapeHtml(report.topicTitle || report.topicId)}</b>
            <small>Nahlásil ${escapeHtml(report.reporterName || '?')}${report.createdAt ? ' · ' + new Date(report.createdAt).toLocaleString('cs') : ''}</small>
            <small>${report.assignedToName ? 'Převzal ' + escapeHtml(report.assignedToName) : 'Nepřiděleno'}</small>
          </div>
          <span class="status-pill status-${report.status}">${statusLabel(report.status)}</span>
        </button>`).join('')}</div>`;
      $$('[data-report-id]', container).forEach((button) => button.onclick = () => openTicketDialog(button.dataset.reportId));
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst hlášení.')}</div>`;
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

  async function loadAdminQuestions() {
    const container = $('#adminList');
    try {
      const response = await fetch('/api/admin/questions', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst otázky.');
      const banks = result.banks || {};
      container.innerHTML = `<div class="admin-list">${categories.map((category) => {
        const ready = category.topics.filter((topic) => (banks[topic.id] || []).length >= 2).length;
        return `
        <details class="question-category-group">
          <summary><b>${escapeHtml(category.title)}</b><small>${ready}/${category.topics.length} témat má otázky</small></summary>
          <div class="question-topic-list">
            ${category.topics.map((topic) => {
              const questions = banks[topic.id] || [];
              const countLabel = questions.length === 1 ? '1 otázka' : `${questions.length} otázek`;
              return `
              <div class="admin-row" data-topic-id="${topic.id}">
                <div class="admin-row-info">
                  <b>${escapeHtml(topic.title)}</b>
                  <small>${countLabel}${questions.length < 2 ? ' — potřeba minimálně 2 pro použití v testu' : ''}</small>
                </div>
                <button class="btn ghost question-bank-edit" type="button">Upravit otázky</button>
              </div>`;
            }).join('')}
          </div>
        </details>`;
      }).join('')}</div>`;
      $$('.question-bank-edit', container).forEach((button) => {
        const topicId = button.closest('.admin-row').dataset.topicId;
        button.onclick = () => openQuestionEditor(topicId, banks[topicId] || []);
      });
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst otázky.')}</div>`;
    }
  }

  let questionEditorTopic = null;

  function questionEditorRow(text, answer) {
    return `<div class="question-editor-row">
      <div class="question-editor-fields">
        <textarea class="question-editor-text" rows="2" maxlength="500" placeholder="Znění otázky…">${escapeHtml(text)}</textarea>
        <textarea class="question-editor-answer" rows="2" maxlength="1000" placeholder="Odpověď (nepovinné — ukáže se na kartičkách při procvičování a adminům u hodnocení testu, v testu samotném se nezobrazí)…">${escapeHtml(answer || '')}</textarea>
      </div>
      <button type="button" class="btn ghost question-editor-remove">✕</button>
    </div>`;
  }

  function updateQuestionEditorButtons() {
    const rows = $$('.question-editor-row', $('#questionEditorList'));
    $$('.question-editor-remove', $('#questionEditorList')).forEach((button) => { button.disabled = rows.length <= 2; });
    $('#questionEditorAdd').disabled = rows.length >= 5;
    $('#questionEditorCount').textContent = `${rows.length}/5 otázek`;
  }

  function openQuestionEditor(topicId, questions) {
    questionEditorTopic = topicId;
    const topic = topicById.get(topicId);
    $('#questionEditorTitle').textContent = `Otázky — ${topic ? topic.title : topicId}`;
    const rows = questions.map((question) => ({ text: question.text, answer: question.answer || '' }));
    while (rows.length < 2) rows.push({ text: '', answer: '' });
    $('#questionEditorList').innerHTML = rows.map((row) => questionEditorRow(row.text, row.answer)).join('');
    $('#questionEditorMsg').textContent = '';
    updateQuestionEditorButtons();
    $('#questionEditorDialog').showModal();
  }

  async function saveQuestionEditor(event) {
    event.preventDefault();
    const rows = $$('.question-editor-row', $('#questionEditorList'));
    const questions = rows
      .map((row) => ({
        text: $('.question-editor-text', row).value.trim(),
        answer: $('.question-editor-answer', row).value.trim(),
      }))
      .filter((row) => row.text);
    if (questions.length < 2) {
      $('#questionEditorMsg').textContent = 'Potřeba jsou minimálně 2 otázky.';
      return;
    }
    $('#questionEditorMsg').textContent = 'Ukládám…';
    try {
      const response = await fetch('/api/admin/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ topicId: questionEditorTopic, questions }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Uložení selhalo.');
      $('#questionEditorMsg').textContent = 'Uloženo.';
      setTimeout(() => { $('#questionEditorDialog').close(); loadAdminQuestions(); }, 500);
    } catch (error) {
      $('#questionEditorMsg').textContent = error.message || 'Uložení selhalo.';
    }
  }

  function testStatusLabel(status) {
    return { in_progress: 'Probíhá', submitted: 'Odevzdáno', cancelled: 'Zrušeno' }[status] || status;
  }

  function testStatusDotClass(status) {
    return { in_progress: 'in_progress', submitted: 'done', cancelled: 'new' }[status] || 'new';
  }

  async function loadAdminTests() {
    const container = $('#adminList');
    try {
      const response = await fetch('/api/admin/tests', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst testy.');
      if (!result.tests.length) {
        container.innerHTML = '<div class="empty-card">Zatím žádný zadaný test.</div>';
        return;
      }
      container.innerHTML = `<div class="admin-list">${result.tests.map((test) => `
        <button class="admin-row admin-report-row" type="button" data-discord-id="${escapeHtml(test.discordId)}" data-test-id="${escapeHtml(test.id)}">
          <span class="status-dot status-${myTestDotClass(test)}" aria-hidden="true"></span>
          <div class="admin-row-info">
            <b>${escapeHtml(test.userName || test.discordId)}</b>
            <small>Zadal ${escapeHtml(test.assignedByName || '?')}${test.assignedAt ? ' · ' + new Date(test.assignedAt).toLocaleString('cs') : ''}</small>
            <small>${test.questionCount ?? '?'} otázek</small>
          </div>
          <span class="status-pill status-${myTestDotClass(test)}">${myTestLabel(test)}</span>
        </button>`).join('')}</div>`;
      $$('[data-test-id]', container).forEach((button) => button.onclick = () => openTestDetail(button.dataset.discordId, button.dataset.testId));
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst testy.')}</div>`;
    }
  }

  let currentTestDetail = null;

  async function openTestDetail(discordId, testId) {
    const body = $('#testDetailBody');
    body.innerHTML = '<div class="empty-card">Načítám…</div>';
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

  function renderTestDetailBody(test) {
    const body = $('#testDetailBody');
    const canMark = test.status === 'submitted';
    body.innerHTML = `
      <p class="dialog-hint">Zadal ${escapeHtml(test.assignedBy?.name || '?')}${test.assignedAt ? ' · ' + new Date(test.assignedAt).toLocaleString('cs') : ''} · stav: ${testStatusLabel(test.status)}</p>
      ${test.questions.map((question, index) => `
        <div class="test-question">
          <b>${index + 1}. ${escapeHtml(question.text)}</b>
          <div class="ticket-note-block"><small>Odpověď uživatele</small><p>${escapeHtml(test.answers?.[question.id] || '(zatím bez odpovědi)')}</p></div>
          ${question.answer ? `<div class="ticket-note-block answer-key"><small>Správná odpověď (vidí jen admini)</small><p>${escapeHtml(question.answer)}</p></div>` : ''}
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
    document.title = 'Moje testy · EMS Field Guide';
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>OVĚŘENÍ ZNALOSTÍ</div><h1>Moje testy</h1><p>Testy, které ti zadal správce, a jejich výsledky.</p></header>
      <div id="myTestsList"><div class="empty-card">Načítám…</div></div>`;
    await loadMyTests();
  }

  async function loadMyTests() {
    const container = $('#myTestsList');
    try {
      const response = await fetch('/api/mytests', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Nepodařilo se načíst testy.');
      if (!result.tests.length) {
        container.innerHTML = '<div class="empty-card">Zatím ti nikdo nezadal žádný test.</div>';
        return;
      }
      container.innerHTML = `<div class="admin-list">${result.tests.map((test) => `
        <button class="admin-row admin-report-row" type="button" data-test-id="${escapeHtml(test.id)}">
          <span class="status-dot status-${myTestDotClass(test)}" aria-hidden="true"></span>
          <div class="admin-row-info">
            <b>Test od ${escapeHtml(test.assignedByName || '?')}</b>
            <small>${test.assignedAt ? 'Zadáno ' + new Date(test.assignedAt).toLocaleString('cs') : ''}</small>
            <small>${test.questionCount ?? '?'} otázek${test.submittedAt ? ' · odevzdáno ' + new Date(test.submittedAt).toLocaleString('cs') : ''}</small>
          </div>
          <span class="status-pill status-${myTestDotClass(test)}">${myTestLabel(test)}</span>
        </button>`).join('')}</div>`;
      $$('[data-test-id]', container).forEach((button) => button.onclick = () => openMyTestDetail(button.dataset.testId));
    } catch (error) {
      container.innerHTML = `<div class="empty-card">${escapeHtml(error.message || 'Nepodařilo se načíst testy.')}</div>`;
    }
  }

  async function openMyTestDetail(testId) {
    const body = $('#myTestBody');
    body.innerHTML = '<div class="empty-card">Načítám…</div>';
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
          <b>${index + 1}. ${escapeHtml(question.text)}${questionMarkBadge(question.markedCorrect)}</b>
          <div class="ticket-note-block"><p>${escapeHtml(test.answers?.[question.id] || '(bez odpovědi)')}</p></div>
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
      loadAdminTests();
    } catch (error) {
      alert(error.message || 'Zrušení selhalo.');
    }
  }

  function renderSources() {
    document.title = 'Ověřovací zdroje · EMS Field Guide';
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
    $('#specialView').innerHTML = `
      <header class="special-head"><div class="eyebrow"><span></span>VĚCNÁ KONTROLA</div><h1>Ověřovací zdroje</h1><p>Materiály jsou zjednodušené pro FiveM roleplay. Níže jsou hlavní oficiální zdroje použité při kontrole rozšířených kapitol. Stav ověření: ${escapeHtml(data.updated)}.</p></header>
      <div class="source-grid">${groups.map(([title, links]) => `
        <section class="source-card"><h2>${escapeHtml(title)}</h2>${links.map(([label, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(label)}</span><i>↗</i></a>`).join('')}</section>
      `).join('')}</div>
      <div class="disclaimer-card"><span>🎭</span><div><b>Důležité omezení</b><p>${escapeHtml(data.disclaimer)}</p></div></div>`;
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

  function search(query) {
    const needle = normalize(query);
    if (needle.length < 2) return [];
    const words = needle.split(' ').filter(Boolean);
    return topics.map((topic) => {
      const title = normalize(topic.title);
      const simple = normalize(topic.simple);
      const corpus = buildSearchCorpus(topic);
      if (!words.every((word) => corpus.includes(word))) return null;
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
    $('#searchMeta').textContent = 'Začni psát a prohledám všechny materiály.';
    setTimeout(() => $('#searchInput').focus(), 30);
  }

  function renderSearchResults(query) {
    state.searchResults = search(query);
    state.searchIndex = state.searchResults.length ? 0 : -1;
    $('#searchMeta').textContent = query.trim().length < 2
      ? 'Napiš alespoň dva znaky.'
      : `Nalezeno ${state.searchResults.length} výsledků`;
    $('#searchResults').innerHTML = state.searchResults.length ? state.searchResults.map(({ topic }, index) => `
      <button class="search-result${index === state.searchIndex ? ' selected' : ''}" data-search-index="${index}">
        <span>${topicIcon(topic)}</span><span><b>${escapeHtml(topic.title)}</b><small>${escapeHtml(topic.categoryData.title)} · ${escapeHtml(topic.simple)}</small></span><i>→</i>
      </button>
    `).join('') : query.trim().length >= 2 ? '<div class="search-empty">Nic jsem nenašel. Zkus kratší nebo obecnější výraz.</div>' : '';
    $$('[data-search-index]').forEach((button) => button.onclick = () => openSearchResult(Number(button.dataset.searchIndex)));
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
    location.hash = `topic/${result.topic.id}`;
  }

  function routeHome() {
    if (location.hash !== '#home') location.hash = 'home';
    else route();
  }

  function route() {
    if (state.testLocked) return renderTestView();
    const hash = location.hash.replace(/^#\/?/, '') || 'home';
    if (hash === 'home') {
      setView('home');
      setActiveNav('home');
      document.title = 'EMS Field Guide · Kalifornská RP encyklopedie';
      renderHome();
      closeSidebar();
      return;
    }
    if (hash.startsWith('category/')) return renderCategory(hash.slice('category/'.length));
    if (hash.startsWith('topic/')) return renderTopic(hash.slice('topic/'.length));
    if (hash === 'xabcde' || hash === 'bookmarks' || hash === 'notes' || hash === 'sources' || hash === 'admin' || hash === 'mytests') return renderSpecial(hash);
    routeHome();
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
    $('#heroSearchBtn').onclick = openSearch;
    $('#browseBtn').onclick = () => $('#library').scrollIntoView({ behavior: 'smooth' });
    $('#quickBtn').onclick = () => { location.hash = 'xabcde'; };
    $$('[data-home]').forEach((link) => link.addEventListener('click', closeSidebar));
    $$('[data-back-home]').forEach((button) => button.onclick = () => { location.hash = 'home'; });

    $('#themeBtn').onclick = () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('ems-theme', next);
    };
    const savedTheme = localStorage.getItem('ems-theme');
    if (savedTheme) document.documentElement.dataset.theme = savedTheme;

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
      }
      if (event.key === 'Escape' && $('#sidebar').classList.contains('open')) closeSidebar();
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
    $('#readListDialog').addEventListener('click', (event) => {
      if (event.target === $('#readListDialog')) $('#readListDialog').close();
    });
    $('#questionEditorForm').addEventListener('submit', saveQuestionEditor);
    $('#questionEditorAdd').onclick = () => {
      $('#questionEditorList').insertAdjacentHTML('beforeend', questionEditorRow(''));
      updateQuestionEditorButtons();
    };
    $('#questionEditorCancel').onclick = () => $('#questionEditorDialog').close();
    $('#questionEditorDialog').addEventListener('click', (event) => {
      if (event.target === $('#questionEditorDialog')) $('#questionEditorDialog').close();
      if (event.target.classList.contains('question-editor-remove')) {
        const rows = $$('.question-editor-row', $('#questionEditorList'));
        if (rows.length > 2) {
          event.target.closest('.question-editor-row').remove();
          updateQuestionEditorButtons();
        }
      }
    });
    $('#testDetailClose').onclick = () => $('#testDetailDialog').close();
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
    window.addEventListener('hashchange', route);
  }

  async function loadDiscordSession() {
    try {
      const response = await fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) return;
      const session = await response.json();
      if (!session.authenticated || !session.user) return;
      const name = session.user.displayName || session.user.username || 'Discord uživatel';
      $('#userName').textContent = name;
      $('#userAvatar').textContent = [...name.trim()][0]?.toLocaleUpperCase('cs') || 'E';
      $('#userPanel').hidden = false;
      state.userId = session.user.id;
      state.isAdmin = Boolean(session.isAdmin) || (Array.isArray(session.realms) && session.realms.includes('all'));
      state.isSuperAdmin = Boolean(session.isSuperAdmin);
      if (state.isAdmin) renderSidebarNavigation();
      if (session.activeTest) {
        state.testLocked = true;
        await loadActiveTest();
        renderTestView();
      }
    } catch {
      // Lokální verze bez Cloudflare Workeru panel jednoduše nezobrazí.
    }
  }

  $('#logoutBtn').onclick = async () => {
    $('#logoutBtn').disabled = true;
    try {
      await fetch('/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } finally {
      location.assign('/');
    }
  };

  renderNavigation();
  bindGlobalEvents();
  loadDiscordSession();
  loadUserData();
  route();
})();

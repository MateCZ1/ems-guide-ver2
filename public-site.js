// Veřejný web nemocnice — bez přihlášení. Stránky se skládají na serveru (žádný
// JavaScript není potřeba), obsah spravují admini v intranetu (Administrace →
// Veřejný web). Formuláře chrání skryté pole, časový podpis, limit na IP a —
// pokud je nastavený — Cloudflare Turnstile.
//
// The worker hands in its helpers (json, escapeHtml, notify, …) so this file
// stays free of the session/login machinery.

import { QUESTION_TYPES, RESPONSE_STATUS, RESPONSE_STATUS_PUBLIC, OTHER, cleanQuestions, publicQuestions, readAnswers, cleanAnswers, summarize } from './public-forms.js';

const SITE_NAME = 'Pillbox Hill Medical Center';
const MEDIA_PREFIX = 'public/';
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const NEWS_PER_PAGE = 9;
const FORM_MIN_SECONDS = 4; // a person needs at least this long to fill a form
const FORM_MAX_AGE = 6 * 3600;
// set on the first request of a fresh worker (the clock is frozen at load time on
// Cloudflare), so browsers fetch fresh styles after an update
let ASSET_VERSION = '';

const DEFAULT_SETTINGS = {
  hero_title: 'Péče, na kterou se můžete spolehnout. Ve dne i v noci.',
  hero_text: 'Pillbox Hill Medical Center je hlavní nemocnice a traumacentrum v Los Santos. Naše záchranná služba vyjíždí k pacientům po celém San Andreas 24 hodin denně.',
  address: 'Pillbox Hill, Strawberry Ave\nLos Santos, San Andreas',
  phone: '(213) 555-0199',
  email: 'info@pillboxhill.ls',
  emergency: '911',
  visiting_hours: 'Po–Ne 9:00–20:00\nJIP po domluvě s ošetřujícím lékařem',
  about: 'Poskytujeme akutní i plánovanou péči: urgentní příjem, traumacentrum, chirurgii, kardiologii, psychiatrickou krizovou intervenci a přednemocniční neodkladnou péči. Za každým zásahem stojí tým lidí, kteří svou práci dělají s nasazením a respektem k pacientům.',
  careers_text: 'Hledáme lidi, kteří se nebojí odpovědnosti a chtějí pomáhat druhým. Zaškolíme vás od základů — od prvního výjezdu až po specializaci v oddělení.',
  hero_key: '',
  mourning: '', // JSON { name, rank, dates, link, until } — the mourning mode while it lasts (/api/admin/mourning)
  season: '', // 'xmas' = Christmas decorations (season.js) on the website and the intranet; only the super admin switches it
  notify_invite: '', // invite link to the server where the bot sends notifications (joining is up to the sender)
};
const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);
const APPLICATION_STATUS = { new: 'Přijata', review: 'Posuzujeme', interview: 'Pozvánka na pohovor', accepted: 'Přijat/a', rejected: 'Zamítnuta' };
const COMPLAINT_STATUS = { new: 'Přijata', investigating: 'Prošetřujeme', resolved: 'Vyřízena', rejected: 'Zamítnuta' };
const PENDING_MAX = 3; // unhandled responses per person and public form

export function createPublicSite(h) {
  const esc = h.escapeHtml;

  // ---------- small helpers ----------
  const nowIso = () => new Date().toISOString();
  const czDate = (iso) => (iso ? new Date(iso).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Prague' }) : '');
  const nl2br = (text) => esc(text || '').replace(/\n/g, '<br>');
  const slugify = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'clanek';
  const randomCode = () => {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    return [...bytes].map((b) => alphabet[b % alphabet.length]).join('').replace(/^(.{4})/, '$1-');
  };
  const media = (key) => (key ? `/media/${key.slice(MEDIA_PREFIX.length)}` : '');
  const initials = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  // Markdown as the intranet editor stores it: headings, bold, italic, __underline__,
  // ~~strike~~, links, lists, quotes, paragraphs.
  function markdown(source) {
    const inline = (text) => esc(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(.+?)__/g, '<u>$1</u>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<a href="$2" rel="noopener">$1</a>');
    const lines = String(source || '').replace(/\r/g, '').split('\n');
    const out = []; let list = null; let para = [];
    const flushPara = () => { if (para.length) { out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; } };
    const flushList = () => { if (list) { out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`); list = null; } };
    for (const raw of lines) {
      const line = raw.trimEnd();
      let m;
      if (!line.trim()) { flushPara(); flushList(); continue; }
      if ((m = line.match(/^(#{1,3})\s+(.*)$/))) { flushPara(); flushList(); const level = Math.min(4, m[1].length + 1); out.push(`<h${level}>${inline(m[2])}</h${level}>`); continue; }
      if ((m = line.match(/^\s*[-*]\s+(.*)$/))) { flushPara(); if (list?.tag !== 'ul') { flushList(); list = { tag: 'ul', items: [] }; } list.items.push(m[1]); continue; }
      if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { flushPara(); if (list?.tag !== 'ol') { flushList(); list = { tag: 'ol', items: [] }; } list.items.push(m[1]); continue; }
      if ((m = line.match(/^>\s?(.*)$/))) { flushPara(); flushList(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); continue; }
      flushList(); para.push(line);
    }
    flushPara(); flushList();
    return out.join('\n');
  }
  const plain = (source, max = 180) => {
    const text = String(source || '').replace(/[#>*_~`\[\]()]/g, '').replace(/\s+/g, ' ').trim();
    return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
  };

  async function loadSettings(env) {
    const settings = { ...DEFAULT_SETTINGS };
    try {
      const { results } = await env.DB.prepare('SELECT key, value FROM public_settings').all();
      for (const row of (results || [])) if (row.value !== null && row.key in settings) settings[row.key] = row.value;
    } catch { /* before the migration: defaults */ }
    Object.defineProperty(settings, 'featuredForms', { value: await featuredForms(env), enumerable: false });
    Object.defineProperty(settings, 'emptyPages', { value: await emptyPages(env), enumerable: false });
    return settings;
  }
  // pages with nothing written yet stay out of the menus (the address still works)
  async function emptyPages(env) {
    const row = await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM public_leaders) AS leaders, (SELECT COUNT(*) FROM price_items) AS prices, (SELECT COUNT(*) FROM booking_settings WHERE enabled = 1) AS bookings,
      (SELECT COUNT(*) FROM public_departments WHERE TRIM(COALESCE(summary, '') || COALESCE(description, '')) != '') AS departments`).first().catch(() => null);
    return new Set(row ? [!row.leaders && '/vedeni', !row.prices && '/cenik', !row.departments && '/oddeleni', !row.bookings && '/objednani'].filter(Boolean) : []);
  }
  // forms a department put in the menu and on the home page (open ones only)
  async function featuredForms(env) {
    const { results } = await env.DB.prepare(`SELECT f.id, f.title, f.short_path, COALESCE(pd.name_cs, d.name) AS department FROM public_forms f JOIN roster_departments d ON d.id = f.department_id
      LEFT JOIN public_departments pd ON pd.department_id = f.department_id WHERE f.featured = 1 AND f.accepting = 1 ORDER BY f.sort_order ASC, f.created_at ASC LIMIT 4`).all().catch(() => ({ results: [] }));
    return (results || []).map((row) => ({ title: row.title, department: row.department, href: row.short_path ? `/${row.short_path}` : `/formular/${row.id}` }));
  }
  // a form's own short address: letters, digits and dashes, not taken by a page of the website
  const RESERVED_PATHS = new Set(['aktuality', 'oddeleni', 'formular', 'vedeni', 'kariera', 'stiznosti', 'kontakt', 'cenik', 'smlouvy', 'smlouva', 'ucet', 'stav', 'media',
    'intranet', 'zaznam', 'overeni-psychotestu', 'objednani', 'vyjezd', 'certifikat', 'vyuctovani', 'prihlaseni', 'odhlaseni', 'api', 'auth', 'assets', 'admin', 'login', 'logout', 'public', 'robots', 'favicon']);
  const SHORT_PATH = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])$/;
  function cleanShortPath(value) {
    const text = String(value || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^\/+|\/+$/g, '').replace(/[\s_]+/g, '-');
    if (!text) return { path: null };
    if (!SHORT_PATH.test(text)) return { error: 'Krátká adresa může mít 2–40 znaků: malá písmena bez diakritiky, číslice a pomlčky (ne na začátku a na konci).' };
    if (RESERVED_PATHS.has(text)) return { error: `Adresu /${text} už používá jiná stránka webu, zvol jinou.` };
    return { path: text };
  }

  // ---------- form protection ----------
  async function hmac(env, value) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(env.SESSION_SECRET || 'dev')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value)));
    return [...sig.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  async function formToken(env, form) {
    const ts = Math.floor(Date.now() / 1000);
    return `${ts}.${await hmac(env, `${form}:${ts}`)}`;
  }
  const turnstileOn = (env) => Boolean(String(env.TURNSTILE_SITE_KEY || '').trim() && String(env.TURNSTILE_SECRET || '').trim());
  async function guardForm(request, env, form, data) {
    if (String(data.get('website') || '').trim()) return 'spam';
    const [tsRaw, sig] = String(data.get('t') || '').split('.');
    const ts = Number(tsRaw);
    const age = Math.floor(Date.now() / 1000) - ts;
    if (!ts || !sig || sig !== await hmac(env, `${form}:${ts}`)) return 'Formulář vypršel. Načtěte stránku znovu a odešlete ho ještě jednou.';
    if (age < FORM_MIN_SECONDS) return 'spam';
    if (age > FORM_MAX_AGE) return 'Formulář vypršel. Načtěte stránku znovu a odešlete ho ještě jednou.';
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (await h.rateLimited(env, 'LOGIN_LIMITER', `public-form:${ip}`)) return 'Odesíláte příliš často. Zkuste to prosím za chvíli.';
    if (turnstileOn(env)) {
      const token = String(data.get('cf-turnstile-response') || '');
      try {
        const body = new FormData();
        body.append('secret', String(env.TURNSTILE_SECRET).trim());
        body.append('response', token);
        body.append('remoteip', ip);
        const result = await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body })).json();
        if (!result.success) return 'Ověření, že nejste robot, se nepovedlo. Zkuste to znovu.';
      } catch {
        return 'Ověření, že nejste robot, teď nefunguje. Zkuste to za chvíli.';
      }
    }
    return null;
  }
  const protectFields = async (env, form) => `<input type="hidden" name="t" value="${await formToken(env, form)}">
    <div class="ph-trap" aria-hidden="true"><label>Web <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
    ${turnstileOn(env) ? `<div class="cf-turnstile" data-sitekey="${esc(String(env.TURNSTILE_SITE_KEY).trim())}" data-language="cs"></div>` : ''}`;

  // a form's short address (/psychotesty) leads to the form; anything else goes on to the intranet as before
  async function shortLink(request, env, url) {
    if (!env.DB || !['GET', 'HEAD'].includes(request.method)) return null;
    const name = url.pathname.replace(/^\/|\/$/g, '').toLowerCase();
    if (!SHORT_PATH.test(name) || RESERVED_PATHS.has(name)) return null;
    const row = await env.DB.prepare('SELECT id FROM public_forms WHERE short_path = ?1').bind(name).first().catch(() => null);
    if (!row) return null;
    return new Response(null, { status: 302, headers: { Location: `/formular/${row.id}${url.search}`, 'Cache-Control': 'no-cache' } });
  }
  // ---------- page shell ----------
  // the top menu: links, and groups that open a small menu (on phones they're listed in place)
  const NAV = [
    ['/aktuality', 'Aktuality'],
    { label: 'O nemocnici', items: [['/oddeleni', 'Oddělení'], ['/vedeni', 'Vedení']] },
    { label: 'Pro pacienty', items: [['/cenik', 'Ceník'], ['/objednani', 'Objednání'], ['/zaznam', 'Lékařské záznamy'], ['/overeni-psychotestu', 'Ověření způsobilosti'], ['/stiznosti', 'Stížnosti a pochvaly']] },
    ['/kariera', 'Kariéra'],
    ['/kontakt', 'Kontakt'],
  ];
  // photo in the header of a section page; a department passes its own
  const PAGE_SHOTS = { '/aktuality': 'air', '/vedeni': 'sal-tym', '/cenik': 'anestezie', '/kariera': 'kariera', '/kontakt': 'sanitka', '/stiznosti': 'psychologie' };
  const withShot = (body, shot) => (shot ? body.replace('<section class="ph-pagehead"><div class="ph-wrap">', `<section class="ph-pagehead has-shot"><div class="ph-wrap"><figure class="ph-pagehead-shot"><img src="/assets/web/${shot}.jpg?v=2" alt=""></figure>`) : body);
  // opening animation of the home page (intro.js switches it on once a visit)
  // heartbeat as on a monitor: P, QRS and T waves as bell curves [offset from R, width, height], three beats
  const ECG_WAVES = [[-92, 15, 17], [-19, 5, -13], [0, 6.5, 128], [19, 6, -40], [112, 28, 36]];
  const ECG_PATH = Array.from({ length: 481 }, (_, i) => {
    const x = i * 3;
    const y = [240, 720, 1200].reduce((sum, beat) => ECG_WAVES.reduce((v, [at, width, height]) => v - height * Math.exp(-(((x - beat - at) / width) ** 2) / 2), sum), 168);
    return `${i ? 'L' : 'M'}${x} ${Math.round(y * 10) / 10}`;
  }).join('');
  const INTRO = `<div class="ph-curtain" aria-hidden="true"><i></i><div class="ph-curtain-face">
<div class="ph-ecg"><svg viewBox="0 0 1440 240" preserveAspectRatio="xMidYMid slice" fill="none"><path id="ph-ecg" d="${ECG_PATH}"/></svg><div><svg viewBox="0 0 1440 240" preserveAspectRatio="xMidYMid slice" fill="none"><use href="#ph-ecg"/></svg></div></div>
<div class="ph-wrap"><p><img src="/assets/server-icon.png" alt="" width="34" height="34">Medical Center · Los Santos</p><b><span class="ph-w"><span style="--i:0">Pillbox</span></span> <span class="ph-w"><span style="--i:1">Hill</span></span></b></div></div></div>`;

  function page(env, settings, { title, path, body, description, head = '', shot }) {
    ASSET_VERSION ||= Date.now().toString(36);
    const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — nemocnice a záchranná služba Los Santos`;
    const active = (href) => (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`));
    // forms a department chose to show go first under "Pro pacienty"
    const featured = settings.featuredForms || [];
    const empty = settings.emptyPages;
    const nav = NAV.map((entry) => {
      if (Array.isArray(entry)) return entry;
      const items = entry.items.filter(([href]) => !empty.has(href));
      return { ...entry, items: entry.label === 'Pro pacienty' ? [...featured.map((f) => [esc(f.href), esc(f.title)]), ...items] : items };
    }).filter((entry) => Array.isArray(entry) || entry.items.length);
    const xmas = settings.season === 'xmas';
    let mourning = null;
    try { const m = JSON.parse(settings.mourning || ''); if (m && m.name && m.until > nowIso()) mourning = m; } catch { mourning = null; }
    const mourningHtml = mourning ? `<div class="ph-mourning-ribbon" aria-hidden="true"></div>
<div class="ph-mourning" role="note"><div class="ph-wrap"><span class="ph-mourning-mark" aria-hidden="true"></span><p><span>Čest památce</span> <b>${esc(mourning.name)}</b>${mourning.rank ? `<span class="ph-mourning-rank">${esc(mourning.rank)}</span>` : ''}${mourning.dates ? `<span class="ph-mourning-dates">${esc(mourning.dates)}</span>` : ''}</p>${mourning.link ? `<a href="${esc(mourning.link)}">Oznámení</a>` : ''}</div></div>` : '';
    const html = `<!doctype html><html lang="cs"${xmas ? ' data-season="xmas"' : ''}${mourning ? ' data-mourning' : ''}><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || plain(settings.hero_text, 155))}">
<link rel="icon" type="image/png" href="/assets/server-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mona+Sans:wdth,wght@75..125,300..800&display=swap">
<link rel="stylesheet" href="/public.css?v=${ASSET_VERSION}">
<link rel="stylesheet" href="/public-clean.css?v=${ASSET_VERSION}">
<script src="/public.js?v=${ASSET_VERSION}" defer></script>
${path === '/' ? `<script src="/intro.js?v=${ASSET_VERSION}"></script>` : ''}
${xmas ? `<script src="/season.js?v=${ASSET_VERSION}" defer></script>` : ''}
${turnstileOn(env) ? '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>' : ''}
${head}</head><body class="ph-site">
<a class="ph-skip" href="#obsah">Přeskočit na obsah</a>
${path === '/' ? INTRO : ''}
${mourningHtml}<div class="ph-alert"><div class="ph-wrap"><span class="ph-alert-dot" aria-hidden="true"></span><span><b>Ohrožení života?</b> Volejte <a href="tel:${esc(settings.emergency)}">${esc(settings.emergency)}</a><span class="ph-hide-sm"> — urgentní příjem je otevřený nonstop</span></span></div></div>
<header class="ph-header"><div class="ph-wrap ph-header-bar">
  <a class="ph-brand" href="/"><img src="/assets/server-icon.png" alt="" width="40" height="40"><span><b>Pillbox Hill</b><small>Medical Center</small></span></a>
  <input type="checkbox" id="ph-menu" class="ph-menu-toggle" aria-label="Menu"><label for="ph-menu" class="ph-menu-btn" aria-hidden="true"><span></span></label>
  <nav class="ph-nav" aria-label="Hlavní menu">${nav.map((entry, index) => {
    const link = ([href, label]) => `<a href="${href}"${active(href) ? ' aria-current="page"' : ''}>${label}</a>`;
    if (Array.isArray(entry)) return link(entry);
    const open = entry.items.some(([href]) => active(href));
    return `<div class="ph-dd${open ? ' is-current' : ''}"><button type="button" class="ph-dd-btn" aria-expanded="false" aria-controls="ph-dd-${index}">${entry.label}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="ph-dd-menu" id="ph-dd-${index}">${entry.items.map(link).join('')}</div></div>`;
  }).join('')}<span class="ph-nav-actions"><a class="ph-staff-quiet" href="/intranet">Intranet</a><a class="ph-status-btn" href="/ucet"${active('/ucet') || active('/stav') ? ' aria-current="page"' : ''}>${ID_ICON}Můj účet</a></span></nav>
</div></header>
<main id="obsah">${withShot(body, shot ?? PAGE_SHOTS[path])}</main>
<footer class="ph-footer"><div class="ph-wrap ph-foot-cta">
  <div><h2>Potřebujete pomoc nebo informace?</h2></div>
  <div class="ph-actions"><a class="ph-btn light" href="/kontakt">Kontaktujte nás</a><a class="ph-btn ghost light" href="tel:${esc(settings.emergency)}">Tísňová linka ${esc(settings.emergency)}</a></div>
</div><div class="ph-wrap ph-foot-grid">
  <div class="ph-foot-brand"><img src="/assets/server-icon.png" alt="" width="44" height="44"><div><b>${SITE_NAME}</b><p>${nl2br(settings.address)}</p></div></div>
  <div><h3>Kontakt</h3><p>Tísňová linka <a href="tel:${esc(settings.emergency)}">${esc(settings.emergency)}</a><br>Recepce <a href="tel:${esc(settings.phone.replace(/[^\d+]/g, ''))}">${esc(settings.phone)}</a><br><a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a></p></div>
  <div><h3>Návštěvní hodiny</h3><p>${nl2br(settings.visiting_hours)}</p></div>
  <div><h3>Pro veřejnost</h3><p>${featured.map((f) => `<a href="${esc(f.href)}">${esc(f.title)}</a><br>`).join('')}<a href="/kariera">Volná místa</a><br><a href="/stiznosti">Stížnosti a pochvaly</a><br><a href="/kontakt">Napište vedení</a><br>${empty.has('/cenik') ? '' : '<a href="/cenik">Ceník</a><br>'}<a href="/ucet">Můj účet</a></p></div>
</div><div class="ph-wrap ph-legal"><span>© ${new Date().getFullYear()} ${SITE_NAME} · Los Santos, San Andreas</span><span>Fiktivní nemocnice herního světa GTA RP.</span></div>
</footer>
</body></html>`;
    return html;
  }
  const privateRespond = (html, status = 200) => new Response(html, { status, headers: publicHeaders('text/html; charset=utf-8', 'private, no-store') });
  const respond = (html, status = 200) => new Response(html, { status, headers: publicHeaders('text/html; charset=utf-8', status === 200 ? 'no-cache' : 'no-store') });
  function publicHeaders(type, cache = 'no-store') {
    const turnstile = 'https://challenges.cloudflare.com';
    return {
      'Content-Type': type, 'Cache-Control': cache,
      'Content-Security-Policy': `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' ${turnstile}; frame-src ${turnstile}; connect-src 'self' ${turnstile}; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
      'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    };
  }
  const notFound = async (env) => respond(page(env, await loadSettings(env), { title: 'Stránka nenalezena', path: '', body: `<section class="ph-section ph-wrap ph-narrow"><h1>Stránka nenalezena</h1><p>Tahle stránka neexistuje nebo byla přesunuta.</p><p><a class="ph-btn" href="/">Zpět na úvod</a></p></section>` }), 404);

  // ---------- data ----------
  async function publishedNews(env, { limit = NEWS_PER_PAGE, offset = 0 } = {}) {
    const { results } = await env.DB.prepare('SELECT * FROM public_news WHERE published = 1 AND published_at <= ?1 ORDER BY published_at DESC LIMIT ?2 OFFSET ?3').bind(nowIso(), limit, offset).all();
    return results || [];
  }
  // Photos of people come from the staff photo database (each employee
  // uploads their own, leadership approves): the department chief, and on
  // "Vedení" anyone picked from the roster (or matched by name). Someone on
  // "Vedení" who isn't an employee keeps the photo uploaded there.
  const personKey = (name) => String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  async function personPhotos(env) {
    const [staff, { results: roster }] = await Promise.all([
      h.staffPhotoMap(env),
      env.DB.prepare('SELECT discord_id, full_name FROM roster_members WHERE active = 1').all(),
    ]);
    const idByName = new Map();
    for (const row of roster || []) if (!idByName.has(personKey(row.full_name))) idByName.set(personKey(row.full_name), String(row.discord_id));
    return (discordId, personName) => staff.get(String(discordId || '')) || staff.get(idByName.get(personKey(personName)) || '') || '';
  }

  // academic titles (set by a super admin, public website only): "MUDr. Jan Novák, Ph.D."
  async function personTitles(env) {
    const [{ results: titles }, { results: roster }] = await Promise.all([
      env.DB.prepare('SELECT discord_id, title_before, title_after FROM person_titles').all().catch(() => ({ results: [] })),
      env.DB.prepare('SELECT discord_id, full_name FROM roster_members WHERE active = 1').all(),
    ]);
    const byId = new Map((titles || []).map((row) => [String(row.discord_id), row]));
    const idByName = new Map();
    for (const row of roster || []) if (!idByName.has(personKey(row.full_name))) idByName.set(personKey(row.full_name), String(row.discord_id));
    return (discordId, personName) => {
      const t = byId.get(String(discordId || '')) || byId.get(idByName.get(personKey(personName)) || '');
      return titledName(personName, t?.title_before, t?.title_after);
    };
  }
  function titledName(name, before, after) {
    let text = String(name || '').trim();
    // a name typed by hand on "Vedení" may already carry the title
    if (before && !text.startsWith(`${before} `)) text = `${before} ${text}`;
    if (after && !text.endsWith(after)) text = `${text}, ${after}`;
    return text;
  }

  async function publicDepartments(env) {
    const [{ results: departments }, { results: settings }, { results: chiefs }, { results: counts }, photos] = await Promise.all([
      env.DB.prepare('SELECT id, name, sort_order, logo_key, logo_updated_at FROM roster_departments ORDER BY sort_order ASC, name ASC').all(),
      env.DB.prepare('SELECT * FROM public_departments').all(),
      env.DB.prepare('SELECT d.department_id, m.discord_id, m.full_name FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1 WHERE d.is_chief = 1').all(),
      env.DB.prepare('SELECT d.department_id, COUNT(*) AS n FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1 GROUP BY d.department_id').all(),
      personPhotos(env),
    ]);
    const titled = await personTitles(env);
    const bySetting = new Map((settings || []).map((row) => [row.department_id, row]));
    const chiefOf = new Map(); const chiefIdOf = new Map();
    for (const row of (chiefs || [])) if (!chiefOf.has(row.department_id)) { chiefOf.set(row.department_id, row.full_name); chiefIdOf.set(row.department_id, row.discord_id); }
    const chiefPhotoOf = (id) => (chiefOf.has(id) ? photos(chiefIdOf.get(id), chiefOf.get(id)) : '');
    const countOf = new Map((counts || []).map((row) => [row.department_id, row.n]));
    return (departments || []).map((d) => ({ id: d.id, name: bySetting.get(d.id)?.name_cs || d.name, nameEn: bySetting.get(d.id)?.name_cs ? d.name : '', nameCs: bySetting.get(d.id)?.name_cs || '', visible: bySetting.has(d.id) ? Boolean(bySetting.get(d.id).visible) : true, description: bySetting.get(d.id)?.description || '', summary: bySetting.get(d.id)?.summary || '', photoKey: bySetting.get(d.id)?.photo_key || '', chief: chiefOf.get(d.id) || '', chiefTitled: chiefOf.has(d.id) ? titled(chiefIdOf.get(d.id), chiefOf.get(d.id)) : '', chiefPhoto: chiefPhotoOf(d.id), members: countOf.get(d.id) || 0,
      // the logo the Chief set in the intranet; the version in the URL lets browsers keep it for good
      logoUrl: d.logo_key ? `/oddeleni/${encodeURIComponent(d.id)}/logo?v=${encodeURIComponent(d.logo_updated_at || '')}` : '' }));
  }
  async function publicForms(env, departmentId = null) {
    const { results } = await env.DB.prepare(`SELECT id, department_id, title, description FROM public_forms WHERE accepting = 1 ${departmentId ? 'AND department_id = ?1' : ''} ORDER BY sort_order ASC, created_at ASC`)
      .bind(...(departmentId ? [departmentId] : [])).all();
    return results || [];
  }
  async function leaders(env) {
    const [{ results }, photos] = await Promise.all([env.DB.prepare('SELECT * FROM public_leaders ORDER BY sort_order ASC, created_at ASC').all(), personPhotos(env)]);
    // an employee's approved staff photo; otherwise the photo uploaded on "Vedení"
    return (results || []).map((row) => ({ ...row, photoUrl: photos(row.discord_id, row.name) || media(row.photo_key) }));
  }

  // ---------- pieces ----------
  // a news item without a photo gets a coloured picture by its category (always the same for one category)
  const NEWS_ART_ICONS = [
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>',
  ];
  const newsArt = (category) => {
    const name = String(category || '').toLowerCase();
    if (/záchran|výjezd|vrtul|rzp/.test(name)) return 0;
    if (/akce|událost|den /.test(name)) return 1;
    if (/pacient|krev|zdrav/.test(name)) return 2;
    return name ? [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 4 : 3;
  };
  const isMemorial = (n) => /^smuteční oznámení$/i.test(String(n.category || '').trim());
  const newsCard = (n) => `<article class="ph-card ph-news${isMemorial(n) ? ' memorial' : ''}">
    <a class="ph-news-img${n.cover_key ? '' : ` empty art-${newsArt(n.category)}`}" href="/aktuality/${esc(n.slug)}" tabindex="-1" aria-hidden="true"${n.cover_key ? ` style="--cover:url('${esc(media(n.cover_key))}')"` : ''}>${n.cover_key ? `<img src="${media(n.cover_key)}" alt="" loading="lazy">` : `<span><i>${NEWS_ART_ICONS[newsArt(n.category)]}</i></span>`}</a>
    <div class="ph-news-body">
      <p class="ph-meta">${n.category ? `<span class="ph-tag">${esc(n.category)}</span>` : ''}<time datetime="${esc(n.published_at)}">${esc(czDate(n.published_at))}</time></p>
      <h3><a href="/aktuality/${esc(n.slug)}">${esc(n.title)}</a></h3>
      <p>${esc(n.perex || plain(n.body))}</p>
    </div>
  </article>`;
  const deptIcon = (name) => {
    const n = String(name).toLowerCase();
    const path = /cardio|kardio|srd/.test(n) ? '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M5 12h3l2-3 3 6 2-3h4"/>'
      : /surg|chir/.test(n) ? '<path d="M4 20 15 9"/><path d="m14 4 6 6-3 3-6-6z"/>'
        : /psych/.test(n) ? '<path d="M12 4a6 6 0 0 0-6 6c0 2 1 3 2 4v4h6v-2h2a2 2 0 0 0 2-2v-2l1.5-.5L18 9a6 6 0 0 0-6-5z"/>'
          : /anest|resus|icu|jip/.test(n) ? '<path d="M3 12h4l3-7 4 14 3-7h4"/>'
            : /fire|hasi|rescue|záchr|\bems\b|emergency|ambulance|field|terén/.test(n) ? '<path d="M3 16V8a1 1 0 0 1 1-1h10v9"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M8 9.5v3M6.5 11h3"/>'
              : '<path d="M12 5v14M5 12h14"/>';
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  };
  const deptMark = (d) => (d.logoUrl ? `<span class="ph-dept-ico has-logo"><img src="${esc(d.logoUrl)}" alt="" width="52" height="52" loading="lazy"></span>` : `<span class="ph-dept-ico">${deptIcon(d.name)}</span>`);
  const chiefLine = (d) => `<div class="ph-dept-chief${d.chiefPhoto ? ' has-photo' : ''}">${d.chiefPhoto ? `<img class="ph-chief-photo" src="${esc(d.chiefPhoto)}" alt="" width="64" height="64" loading="lazy">` : ''}<p><span>Vedoucí oddělení</span>${esc(d.chiefTitled || d.chief)}</p></div>`;
  const deptCard = (d, full = false) => `<article class="ph-card ph-dept">
    ${full && deptPhoto(`${d.name} ${d.nameEn || ''}`) ? `<img class="ph-dept-shot" src="/assets/web/${deptPhoto(`${d.name} ${d.nameEn || ''}`)}.jpg?v=2" alt="" loading="lazy">` : ''}
    ${deptMark(d)}
    <h3><a class="ph-dept-link" href="/oddeleni/${esc(d.id)}">${esc(d.name)}</a>${d.nameEn ? `<small class="ph-dept-en">${esc(d.nameEn)}</small>` : ''}</h3>
    ${d.summary || d.description ? `<p>${esc(d.summary || plain(d.description, 150))}</p>` : '<p class="ph-muted">Popis oddělení připravujeme.</p>'}
    ${full && d.chief ? chiefLine(d) : ''}
    ${!full ? `<p class="ph-dept-meta"><span>${d.members ? `${d.members} ${d.members === 1 ? 'člen týmu' : d.members < 5 ? 'členové týmu' : 'členů týmu'}` : ''}</span><span class="ph-dept-more" aria-hidden="true">Více →</span></p>` : ''}
    ${full && d.forms ? `<p class="ph-dept-forms"><a class="ph-btn small" href="/oddeleni/${esc(d.id)}#zadosti">Podat žádost online</a></p>` : ''}
  </article>`;
  // home page: department names as a large index, a picture beside it follows the pointer
  const DEPT_PHOTOS = [[/air|heli|letec/, 'air'], [/surg|chirurg/, 'surgery'], [/coron|koroner|examiner|pitev/, 'coroner'], [/anest|resus|urgent/, 'anestezie'],
    [/neuro/, 'neurologie'], [/psych/, 'psychologie'], [/veter/, 'veterina'], [/paramed|ambulance|záchran/, 'sanitka']];
  const deptPhoto = (name) => DEPT_PHOTOS.find(([match]) => match.test(name.toLowerCase()))?.[1] || '';
  const deptIndex = (list) => `<div class="ph-index">
    <ul class="ph-index-list">${list.map((d, i) => `<li><a href="/oddeleni/${esc(d.id)}" data-stage="${i}">${deptMark(d)}<span><b>${esc(d.name)}</b>${d.nameEn ? `<small>${esc(d.nameEn)}</small>` : ''}</span><i aria-hidden="true">→</i></a></li>`).join('')}</ul>
    <div class="ph-stage" aria-hidden="true">${list.map((d, i) => {
    const photo = deptPhoto(`${d.name} ${d.nameEn || ''}`);
    const inner = photo ? `<img src="/assets/web/${photo}.jpg?v=2" alt="" loading="lazy">` : `<span class="ph-stage-mark">${d.logoUrl ? `<img src="${esc(d.logoUrl)}" alt="" loading="lazy">` : deptIcon(d.name)}</span>`;
    return `<figure class="${photo ? 'has-photo' : 'has-mark'}${i ? '' : ' is-on'}" data-stage-item="${i}">${inner}</figure>`;
  }).join('')}</div>
  </div>`;
  const person = (l) => `<article class="ph-card ph-person">
    <div class="ph-avatar">${l.photoUrl ? `<img src="${esc(l.photoUrl)}" alt="" loading="lazy">` : `<span>${esc(initials(l.name))}</span>`}</div>
    <h3>${esc(l.name)}</h3><p class="ph-role">${esc(l.title)}</p>
    ${l.bio ? `<p>${esc(l.bio)}</p>` : ''}
  </article>`;
  const field = (label, control, hint = '') => `<label class="ph-field"><span>${label}</span>${control}${hint ? `<small>${hint}</small>` : ''}</label>`;
  const errorBox = (error) => (error ? `<div class="ph-error" role="alert">${esc(error)}</div>` : '');

  // ---------- live numbers on the home page ----------
  // Only totals, never who or where. A number shows once it's big enough to
  // mean something (a near-empty month would look worse than none).
  async function liveStats(env, since) {
    const one = (sql, ...args) => env.DB.prepare(sql).bind(...args).first().catch(() => null);
    const [runs, treated, onDuty, times] = await Promise.all([
      one('SELECT COUNT(*) AS n FROM call_reports WHERE created_at >= ?1 AND cancelled_at IS NULL', since),
      one("SELECT COUNT(*) AS n FROM medical_records WHERE created_at >= ?1 AND cancelled_at IS NULL AND kind IN ('report', 'surgery')", since),
      one('SELECT COUNT(*) AS n FROM duty_shifts WHERE ended_at IS NULL'),
      env.DB.prepare("SELECT occurred_at, json_extract(answers_json, '$.times.arrived') AS arrived FROM call_reports WHERE created_at >= ?1 AND cancelled_at IS NULL AND json_extract(answers_json, '$.times.arrived') IS NOT NULL").bind(since).all().then((r) => r.results || []).catch(() => []),
    ]);
    // the call → on scene time; over midnight wraps, anything over 2 hours is a typo
    const minutes = times.map((row) => {
      const call = /T(\d{2}):(\d{2})/.exec(row.occurred_at || '');
      const at = /^(\d{2}):(\d{2})$/.exec(row.arrived || '');
      if (!call || !at) return null;
      const diff = (Number(at[1]) * 60 + Number(at[2]) - Number(call[1]) * 60 - Number(call[2]) + 1440) % 1440;
      return diff <= 120 ? diff : null;
    }).filter((n) => n !== null).sort((x, y) => x - y);
    const median = minutes.length ? minutes[Math.floor(minutes.length / 2)] : null;
    return { runs: Number(runs?.n) || 0, treated: Number(treated?.n) || 0, onDuty: Number(onDuty?.n) || 0, response: minutes.length >= 10 ? median : null };
  }
  const STAT_MIN = 10;
  const count = (n) => `<b data-count="${n}">${n}</b>`;
  function numbersLine(live, staff, departments) {
    const month = [
      live.runs >= STAT_MIN ? `vyjeli k ${count(live.runs)} případům` : '',
      live.treated >= STAT_MIN ? `ošetřili ${count(live.treated)} pacientů` : '',
    ].filter(Boolean).join(' a ');
    const team = staff ? `V týmu SAMS ${staff === 1 ? 'je' : staff < 5 ? 'jsou' : 'nás je'} ${count(staff)}${departments ? `, oddělení máme ${count(departments)}` : ''}.` : '';
    const notes = [
      live.response !== null ? `Obvyklá doba dojezdu je ${Math.max(1, live.response)} min.` : '',
      live.onDuty ? `<span class="ph-live"><i aria-hidden="true"></i>${live.onDuty} ${live.onDuty === 1 ? 'je' : 'jsou'} právě ve službě</span>` : '',
    ].filter(Boolean).join(' ');
    if (!month && !team) return '';
    return `<section class="ph-numbers"><div class="ph-wrap"><p>${month ? `Za posledních 30 dní jsme ${month}. ` : ''}${team}</p>${notes ? `<p class="ph-numbers-note">${notes}</p>` : ''}</div></section>`;
  }
  // headline words slide up one after another; one-letter prepositions stay with the next word
  function riseWords(text, start) {
    const words = String(text).trim().replace(/(^|\s)([ksvzouaiKSVZOUAI])\s+/g, '$1$2\u00a0').split(/[ \t\n]+/);
    return words.map((word, i) => `<span class="ph-w"><span style="--i:${start + i}">${esc(word)}</span></span>`).join(' ');
  }

  // ---------- pages ----------
  async function home(env) {
    const settings = await loadSettings(env);
    const monthAgo = new Date(Date.now() - 30 * 86400e3).toISOString();
    const [news, departments, { n: staff } = { n: 0 }, live] = await Promise.all([
      publishedNews(env, { limit: 3 }),
      publicDepartments(env),
      env.DB.prepare('SELECT COUNT(*) AS n FROM roster_members WHERE active = 1').first(),
      liveStats(env, monthAgo),
    ]);
    const visible = departments.filter((d) => d.visible);
    // the first sentence in ink, the rest in the signal blue
    const [, first = settings.hero_title, rest = ''] = /^(.+?[.!?])\s+(.+)$/.exec(settings.hero_title.trim()) || [];
    const heroPhoto = settings.hero_key ? media(settings.hero_key) : '/assets/web/sanitka.jpg?v=2';
    const body = `
<section class="ph-hero-wrap"><div class="ph-hero">
  <div class="ph-wrap">
    <h1>${riseWords(first, 0)}${rest ? ` <em>${riseWords(rest, first.split(/\s+/).length)}</em>` : ''}</h1>
    <div class="ph-hero-foot">
      <div class="ph-hero-copy">
        <p class="ph-lead">${esc(settings.hero_text)}</p>
        <div class="ph-actions"><a class="ph-btn" href="/kariera">Volná místa <span aria-hidden="true">→</span></a><a class="ph-text-link" href="/kontakt">Kontaktujte nás</a></div>
      </div>
      <aside class="ph-er" aria-label="Urgentní příjem">
        <h2><span class="ph-er-dot" aria-hidden="true"></span>Urgentní příjem — otevřeno nonstop</h2>
        <a class="ph-er-call" href="tel:${esc(settings.emergency)}">${esc(settings.emergency)}</a>
        <p class="ph-er-addr">${nl2br(settings.address)}</p>
        ${settings.featuredForms.length ? `<div class="ph-er-forms"><p>Online žádosti</p>${settings.featuredForms.map((f) => `<a href="${esc(f.href)}"><span><b>${esc(f.title)}</b><small>${esc(f.department)}</small></span><i aria-hidden="true">→</i></a>`).join('')}</div>` : ''}
      </aside>
    </div>
  </div>
  <div class="ph-wrap ph-film">
    <div class="ph-shot a"><img src="${heroPhoto}" alt="Sanitní vůz v Kalifornii" fetchpriority="high"></div>
    <div class="ph-shot b"><img src="/assets/web/sal-tym.jpg" alt="Chirurgický tým při operaci"></div>
    <div class="ph-shot c"><img src="/assets/web/air.jpg?v=2" alt="Záchranářský vrtulník v hangáru"></div>
  </div>
</div></section>
${numbersLine(live, Number(staff) || 0, visible.length)}
${news.length ? `<section class="ph-section"><div class="ph-wrap">
  <div class="ph-section-head"><h2>Co je u nás nového</h2><a class="ph-link" href="/aktuality">Všechny aktuality <span aria-hidden="true">→</span></a></div>
  <div class="ph-grid ph-news-grid ph-news-home">${news.map(newsCard).join('')}</div>
</div></section>` : ''}
<section class="ph-section ph-soft"><div class="ph-wrap">
  <div class="ph-section-head"><div><h2>Oddělení</h2><p class="ph-intro">${esc(settings.about)}</p></div><a class="ph-link" href="/oddeleni">Všechna oddělení <span aria-hidden="true">→</span></a></div>
  ${visible.length ? deptIndex(visible) : '<p class="ph-muted">Oddělení připravujeme.</p>'}
</div></section>
<section class="ph-section"><div class="ph-wrap ph-career">
  <div class="ph-career-photo"><img src="/assets/web/kariera.jpg" alt="Lékař v roušce při zákroku" loading="lazy"></div>
  <div class="ph-career-copy">
    <h2>Přidejte se k našemu týmu</h2>
    <p class="ph-lead">${esc(settings.careers_text)}</p>
    <div class="ph-actions"><a class="ph-btn" href="/kariera">Podat přihlášku <span aria-hidden="true">→</span></a></div>
    <ul class="ph-rows">
      <li><a href="/stiznosti"><b>Stížnosti a pochvaly</b><span>Dejte nám vědět, jak jsme se o vás postarali.</span></a></li>
      ${settings.emptyPages.has('/vedeni') ? '' : '<li><a href="/vedeni"><b>Vedení nemocnice</b><span>Kdo nemocnici řídí a jak ho kontaktovat.</span></a></li>'}
      <li><a href="/kontakt"><b>Návštěvní hodiny</b><span>${esc(String(settings.visiting_hours).split('\n')[0])}</span></a></li>
    </ul>
  </div>
</div></section>`;
    return respond(page(env, settings, { title: '', path: '/', body }));
  }

  async function newsList(env, url) {
    const settings = await loadSettings(env);
    const pageNo = Math.max(1, Number(url.searchParams.get('strana')) || 1);
    const items = await publishedNews(env, { limit: NEWS_PER_PAGE + 1, offset: (pageNo - 1) * NEWS_PER_PAGE });
    const more = items.length > NEWS_PER_PAGE;
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Aktuality</p><h1>Zprávy z nemocnice</h1><p class="ph-lead">Novinky, události a důležitá oznámení pro pacienty i veřejnost.</p></div></section>
<section class="ph-section"><div class="ph-wrap">
  ${items.length ? `<div class="ph-grid three ph-news-list">${items.slice(0, NEWS_PER_PAGE).map(newsCard).join('')}</div>` : '<p class="ph-muted">Zatím tu nejsou žádné aktuality.</p>'}
  <nav class="ph-pager" aria-label="Stránkování">${pageNo > 1 ? `<a class="ph-btn ghost" href="/aktuality?strana=${pageNo - 1}">← Novější</a>` : '<span></span>'}${more ? `<a class="ph-btn ghost" href="/aktuality?strana=${pageNo + 1}">Starší →</a>` : ''}</nav>
</div></section>`;
    return respond(page(env, settings, { title: 'Aktuality', path: '/aktuality', body }));
  }

  async function newsDetail(env, slug) {
    const settings = await loadSettings(env);
    const n = await env.DB.prepare('SELECT * FROM public_news WHERE slug = ?1 AND published = 1 AND published_at <= ?2').bind(slug, nowIso()).first();
    if (!n) return notFound(env);
    const more = (await publishedNews(env, { limit: 4 })).filter((x) => x.id !== n.id).slice(0, 3);
    const body = `<article class="ph-article${isMemorial(n) ? ' memorial' : ''}">
  <header class="ph-wrap ph-narrow"><p class="ph-meta">${n.category ? `<span class="ph-tag">${esc(n.category)}</span>` : ''}<time datetime="${esc(n.published_at)}">${esc(czDate(n.published_at))}</time></p><h1>${esc(n.title)}</h1>${n.perex ? `<p class="ph-lead">${esc(n.perex)}</p>` : ''}</header>
  ${n.cover_key && n.cover_position !== 'bottom' ? `<figure class="ph-wrap ph-cover"><img src="${media(n.cover_key)}" alt=""></figure>` : ''}
  <div class="ph-wrap ph-narrow ph-prose">${markdown(n.body)}${n.cover_key && n.cover_position === 'bottom' ? '' : `<p class="ph-byline">${esc(n.created_by_name || 'Tiskové oddělení')} · ${SITE_NAME}</p>`}</div>
  ${n.cover_key && n.cover_position === 'bottom' ? `<figure class="ph-wrap ph-cover bottom"><img src="${media(n.cover_key)}" alt=""></figure><div class="ph-wrap ph-narrow ph-prose"><p class="ph-byline">${esc(n.created_by_name || 'Tiskové oddělení')} · ${SITE_NAME}</p></div>` : ''}
</article>
${more.length ? `<section class="ph-section ph-soft"><div class="ph-wrap"><div class="ph-section-head"><h2>Další aktuality</h2><a class="ph-link" href="/aktuality">Všechny →</a></div><div class="ph-grid three">${more.map(newsCard).join('')}</div></div></section>` : ''}`;
    return respond(page(env, settings, { title: n.title, path: '/aktuality', body, description: n.perex || plain(n.body, 155) }));
  }

  async function departmentsPage(env) {
    const settings = await loadSettings(env);
    const [all, forms] = await Promise.all([publicDepartments(env), publicForms(env)]);
    const formCount = new Map(); for (const f of forms) formCount.set(f.department_id, (formCount.get(f.department_id) || 0) + 1);
    const departments = all.filter((d) => d.visible).map((d) => ({ ...d, forms: formCount.get(d.id) || 0 }));
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Naše péče</p><h1>Oddělení</h1><p class="ph-lead">${esc(settings.about)}</p></div></section>
<section class="ph-section"><div class="ph-wrap"><div class="ph-grid three">${departments.map((d) => deptCard(d, true)).join('') || '<p class="ph-muted">Oddělení připravujeme.</p>'}</div></div></section>`;
    return respond(page(env, settings, { title: 'Oddělení', path: '/oddeleni', body }));
  }

  // the department's people on its page: the Chief large on top, everyone else
  // smaller underneath (Chiefs first, then by name), photos from the staff photo database
  async function departmentTeam(env, departmentId) {
    const [{ results }, photos, titled] = await Promise.all([
      env.DB.prepare('SELECT m.discord_id, m.full_name, d.is_chief FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1 WHERE d.department_id = ?1').bind(departmentId).all(),
      personPhotos(env),
      personTitles(env),
    ]);
    return (results || [])
      .map((row) => ({ name: row.full_name, title: titled(row.discord_id, row.full_name), chief: Boolean(row.is_chief), photo: photos(row.discord_id, row.full_name) }))
      .sort((a, b) => (b.chief - a.chief) || a.name.localeCompare(b.name, 'cs'));
  }
  const personPhoto = (person, cls) => (person.photo
    ? `<img class="${cls}" src="${esc(person.photo)}" alt="" loading="lazy">`
    : `<span class="${cls} ph-person-initials" aria-hidden="true">${esc(initials(person.name))}</span>`);
  function teamCard(team) {
    const [lead, ...rest] = team[0].chief ? team : [null, ...team];
    const count = team.length;
    return `<div class="ph-card ph-dept-side ph-dept-team">
      ${lead ? `<figure class="ph-team-lead">${personPhoto(lead, 'ph-team-lead-photo')}<figcaption><span>Vedoucí oddělení</span><b>${esc(lead.title)}</b></figcaption></figure>` : ''}
      ${rest.length ? `<div class="ph-team-head"><span>Tým oddělení</span><small>${count} ${count === 1 ? 'člověk' : count < 5 ? 'lidé' : 'lidí'}</small></div>
      <ul class="ph-team">${rest.map((person) => `<li>${personPhoto(person, 'ph-team-photo')}<span>${esc(person.title)}${person.chief ? '<small>Vedoucí</small>' : ''}</span></li>`).join('')}</ul>` : ''}
    </div>`;
  }

  // ---------- a department's own page + its public forms ----------
  async function departmentDetail(env, id) {
    const department = (await publicDepartments(env)).find((d) => d.id === id && d.visible);
    if (!department) return notFound(env);
    const settings = await loadSettings(env);
    const [forms, team] = await Promise.all([publicForms(env, id), departmentTeam(env, id)]);
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow"><a href="/oddeleni">Oddělení</a></p><div class="ph-dept-title">${department.logoUrl ? `<img class="ph-dept-logo" src="${esc(department.logoUrl)}" alt="" width="72" height="72">` : ''}<h1>${esc(department.name)}${department.nameEn ? `<small class="ph-dept-en">${esc(department.nameEn)}</small>` : ''}</h1></div>${department.summary ? `<p class="ph-lead">${esc(department.summary)}</p>` : ''}</div></section>
<section class="ph-section"><div class="ph-wrap ph-split wide-left ph-dept-layout">
  <div class="ph-dept-main">
    ${department.description ? `<div class="ph-prose">${markdown(department.description)}</div>` : '<p class="ph-muted">Podrobný popis oddělení připravujeme.</p>'}
  </div>
  <aside class="ph-dept-aside">
    ${team.length ? teamCard(team) : ''}
    <div id="zadosti" class="ph-dept-requests">
      <h2>Žádosti online</h2>
      ${forms.length ? `<div class="ph-forms">${forms.map((f) => `<article class="ph-card ph-form-tile"><h3>${esc(f.title)}</h3>${f.description ? `<p>${esc(plain(f.description, 160))}</p>` : ''}<a class="ph-btn small" href="/formular/${esc(f.id)}">Vyplnit formulář</a></article>`).join('')}</div>`
        : '<p class="ph-muted">Toto oddělení zatím nepřijímá žádosti přes web. Obraťte se prosím na <a href="/kontakt">kontakt nemocnice</a>.</p>'}
    </div>
    <p><a class="ph-link" href="/oddeleni">← Všechna oddělení</a></p>
  </aside>
</div></section>`;
    return respond(page(env, settings, { title: department.name, path: '/oddeleni', body, shot: deptPhoto(`${department.name} ${department.nameEn || ''}`) }));
  }

  // ---------- visitor login (the online ID: name + id only) ----------
  const ID_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h4M14.5 13.5h3"/></svg>';
  const loginGate = (here, text, title = 'Nejdřív se přihlaste') => `<div class="ph-login-gate"><h2>${esc(title)}</h2><p>${esc(text)}</p><a class="ph-btn id" href="/prihlaseni?next=${encodeURIComponent(here)}">${ID_ICON}Přihlásit se online ID</a></div>`;
  const visitorLine = (visitor, here) => `<p class="ph-visitor"><span class="ph-visitor-dot" aria-hidden="true"></span>Přihlášeni online ID jako <b>${esc(visitor.name || visitor.username)}</b>${visitor.username && visitor.name !== visitor.username ? ` <span class="ph-muted">(@${esc(visitor.username)})</span>` : ''}${visitor.employee ? '' : ` · <a href="/odhlaseni?next=${encodeURIComponent(here)}">Odhlásit</a>`}</p>`;

  // ---------- public forms of a department (built like a Google form) ----------
  async function loadPublicForm(env, id) {
    const form = await env.DB.prepare('SELECT f.*, COALESCE(pd.name_cs, d.name) AS department_name, d.discord_role_id FROM public_forms f JOIN roster_departments d ON d.id = f.department_id LEFT JOIN public_departments pd ON pd.department_id = f.department_id WHERE f.id = ?1').bind(id).first();
    if (!form) return null;
    let questions = [];
    try { questions = publicQuestions(JSON.parse(form.questions || '[]')); } catch { questions = []; }
    return { ...form, questions };
  }
  const isChosen = (value, option) => (Array.isArray(value) ? value.includes(option) : value === option);
  const otherText = (value) => {
    const list = Array.isArray(value) ? value : [value];
    const found = list.find((item) => item && typeof item === 'object');
    return found ? String(found.other || '') : '';
  };
  function questionCard(q, value, missing) {
    if (q.type === 'section') return `<div class="pf-card pf-section"><h2>${esc(q.title)}</h2>${q.help ? `<p>${nl2br(q.help)}</p>` : ''}</div>`;
    if (q.type === 'consent') {
      const isMissing = missing.has(q.id);
      return `<div class="pf-card pf-q pf-consent${isMissing ? ' pf-missing' : ''}">
        <label class="pf-opt"><input type="checkbox" name="q_${q.id}" value="yes"${value === true ? ' checked' : ''}${q.required ? ' required' : ''}><span>${esc(q.title)}${q.required ? ' <b class="pf-req" aria-label="povinné">*</b>' : ''}</span></label>
        ${q.help ? `<p class="pf-help">${nl2br(q.help)}</p>` : ''}
        ${isMissing ? '<p class="pf-error-line">Bez tohoto souhlasu formulář nejde odeslat.</p>' : ''}
      </div>`;
    }
    const name = `q_${q.id}`;
    const id = `pf-${q.id}`;
    const req = q.required ? ' required' : '';
    const hasOther = Boolean(otherText(value)) || (Array.isArray(value) ? value.some((item) => item && typeof item === 'object') : value && typeof value === 'object');
    let control = '';
    if (q.type === 'short') control = `<input class="pf-line" id="${id}" name="${name}" maxlength="500" value="${esc(typeof value === 'string' ? value : '')}" placeholder="Vaše odpověď"${req}>`;
    else if (q.type === 'paragraph') control = `<textarea class="pf-line" id="${id}" name="${name}" maxlength="5000" rows="3" placeholder="Vaše odpověď"${req}>${esc(typeof value === 'string' ? value : '')}</textarea>`;
    else if (q.type === 'date') control = `<input class="pf-line pf-short" type="date" id="${id}" name="${name}" value="${esc(typeof value === 'string' ? value : '')}"${req}>`;
    else if (q.type === 'time') control = `<input class="pf-line pf-short" type="time" id="${id}" name="${name}" value="${esc(typeof value === 'string' ? value : '')}"${req}>`;
    else if (q.type === 'dropdown') control = `<select class="pf-select" id="${id}" name="${name}"${req}><option value="">Vyberte</option>${q.options.map((o) => `<option${value === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    else if (q.type === 'radio' || q.type === 'checkbox') {
      const kind = q.type === 'radio' ? 'radio' : 'checkbox';
      // a required group of checkboxes is checked on the server (HTML can't say "at least one")
      const reqAttr = kind === 'radio' ? req : '';
      control = `<div class="pf-options" role="${kind === 'radio' ? 'radiogroup' : 'group'}" aria-labelledby="${id}-t">${q.options.map((o) => `<label class="pf-opt"><input type="${kind}" name="${name}" value="${esc(o)}"${isChosen(value, o) ? ' checked' : ''}${reqAttr}><span>${esc(o)}</span></label>`).join('')}
        ${q.other ? `<label class="pf-opt pf-other"><input type="${kind}" name="${name}" value="${OTHER}"${hasOther ? ' checked' : ''}${reqAttr}><span>Jiné:</span><input class="pf-line" name="${name}_other" maxlength="300" value="${esc(otherText(value))}" aria-label="Jiná odpověď"></label>` : ''}</div>`;
    } else if (q.type === 'scale') {
      const steps = Array.from({ length: q.scale.max - q.scale.min + 1 }, (_, index) => q.scale.min + index);
      control = `<div class="pf-scale" role="radiogroup" aria-labelledby="${id}-t">${q.scale.minLabel ? `<span class="pf-scale-label">${esc(q.scale.minLabel)}</span>` : ''}${steps.map((n) => `<label><span>${n}</span><input type="radio" name="${name}" value="${n}"${String(value) === String(n) ? ' checked' : ''}${req}></label>`).join('')}${q.scale.maxLabel ? `<span class="pf-scale-label">${esc(q.scale.maxLabel)}</span>` : ''}</div>`;
    }
    const isMissing = missing.has(q.id);
    return `<div class="pf-card pf-q${isMissing ? ' pf-missing' : ''}">
      <label class="pf-title" id="${id}-t"${['short', 'paragraph', 'date', 'time', 'dropdown'].includes(q.type) ? ` for="${id}"` : ''}>${esc(q.title)}${q.required ? ' <b class="pf-req" aria-label="povinné">*</b>' : ''}</label>
      ${q.help ? `<p class="pf-help">${nl2br(q.help)}</p>` : ''}
      ${control}
      ${isMissing ? '<p class="pf-error-line">Tato otázka je povinná.</p>' : ''}
    </div>`;
  }
  async function formPage(request, env, id, { error = '', values = {}, missing = [], sent = false } = {}) {
    const form = await loadPublicForm(env, id);
    if (!form) return notFound(env);
    const settings = await loadSettings(env);
    const visitor = await h.readVisitor(request, env);
    const here = `/formular/${form.id}`;
    const { results: mine } = visitor ? await env.DB.prepare('SELECT code, status, reply, created_at, meeting_status, meeting_at FROM public_form_responses WHERE form_id = ?1 AND respondent_id = ?2 ORDER BY created_at DESC LIMIT 10').bind(form.id, visitor.id).all() : { results: [] };
    const history = (mine || []).length ? `<div class="pf-card pf-mine"><h3>Vaše odpovědi</h3><ul>${mine.map((e) => `<li><p class="ph-status-line"><span class="ph-pill f-${esc(e.status)}">${esc(RESPONSE_STATUS_PUBLIC[e.status] || e.status)}</span><span>odesláno ${esc(czDate(e.created_at))}${e.code ? ` · ID ${esc(e.code)}` : ''}</span></p>${e.reply ? `<p class="ph-reply"><b>Odpověď oddělení:</b> ${nl2br(e.reply)}</p>` : ''}${e.meeting_status === 'proposed' && e.code ? `<p class="ph-reply"><a class="ph-link" href="/stav?kod=${encodeURIComponent(e.code)}">📅 Oddělení vám navrhlo termíny schůzky — vyberte jeden →</a></p>` : e.meeting_status === 'confirmed' ? `<p class="ph-reply"><b>Schůzka:</b> ${esc(interviewWhen(e.meeting_at))}</p>` : ''}</li>`).join('')}</ul></div>` : '';
    if (!form.accepting && !(mine || []).length && !sent) return notFound(env);
    const head = `<div class="pf-card pf-head"><p class="pf-dept"><a href="/oddeleni/${esc(form.department_id)}">${esc(form.department_name)}</a></p><h1>${esc(form.title)}</h1>${form.description && !sent ? `<div class="pf-desc">${nl2br(form.description)}</div>` : ''}
      ${visitor ? `<div class="pf-who">${visitorLine(visitor, here)}</div>` : ''}${visitor && !sent && form.accepting ? '<p class="pf-legend"><b class="pf-req">*</b> Označuje povinnou otázku</p>' : ''}</div>`;
    let main;
    if (sent) main = `<div class="pf-card pf-done" role="status"><p>${nl2br(form.confirmation || 'Vaše odpověď byla zaznamenána.')}</p>${typeof sent === 'string' ? `<div class="pf-id">${requestIdBox(sent, 'požadavku')}</div>` : ''}${form.one_per_person ? '' : `<a class="pf-link" href="${here}">Odeslat další odpověď</a>`}</div>`;
    else if (!form.accepting) main = '<div class="pf-card pf-done"><p>Formulář teď nepřijímá odpovědi. Pokud si myslíte, že jde o chybu, obraťte se na oddělení přes <a href="/kontakt">kontakt nemocnice</a>.</p></div>';
    else if (!visitor) main = `<div class="pf-card">${loginGate(here, 'Formulář vyplňujete pod svým online ID — díky tomu oddělení ví, komu odpovídá. Z účtu si bereme jen jméno a ID, nic dalšího.')}</div>`;
    else if (form.one_per_person && (mine || []).length) main = '<div class="pf-card pf-done"><p>Na tento formulář jste už odpověděli. Stav vaší odpovědi vidíte výš.</p></div>';
    else {
      const missingSet = new Set(missing);
      main = `<form method="post" action="${here}" class="pf-form" novalidate data-notify>
      ${error ? `<div class="pf-card pf-alert" role="alert">${esc(error)}</div>` : ''}
      ${form.questions.map((q) => questionCard(q, values[q.id], missingSet)).join('')}
      ${await protectFields(env, `pform:${form.id}`)}
      <div class="pf-actions"><button class="pf-submit" type="submit">Odeslat</button><a class="pf-link" href="${here}">Vymazat formulář</a></div>
    </form>
    ${noticeDialog(settings, ['form'], true)}`;
    }
    const body = `<section class="pf-page"><div class="pf-wrap">${head}${history}${main}<p class="pf-foot">Formulář oddělení ${esc(form.department_name)} · ${SITE_NAME}</p></div></section>`;
    return privateRespond(page(env, settings, { title: form.title, path: '/oddeleni', body }), error ? 400 : 200);
  }

  async function postPublicForm(request, env, id) {
    const form = await loadPublicForm(env, id);
    if (!form) return notFound(env);
    const visitor = await h.readVisitor(request, env);
    if (!visitor || !form.accepting) return formPage(request, env, id);
    const data = await readForm(request);
    const input = readAnswers(form.questions, data);
    const guard = await guardForm(request, env, `pform:${form.id}`, data);
    if (guard === 'spam') return formPage(request, env, id, { sent: true });
    if (guard) return formPage(request, env, id, { error: guard, values: input });
    const { answers, missing, missingIds } = cleanAnswers(form.questions, input);
    if (missing.length) {
      return formPage(request, env, id, { error: missing.length === 1 ? 'Jedna povinná otázka zůstala bez odpovědi.' : missing.length < 5 ? `${missing.length} povinné otázky zůstaly bez odpovědi.` : `${missing.length} povinných otázek zůstalo bez odpovědi.`, values: input, missing: missingIds });
    }
    const counts = await env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS pending FROM public_form_responses WHERE form_id = ?1 AND respondent_id = ?2").bind(form.id, visitor.id).first();
    if (form.one_per_person && counts?.total) return formPage(request, env, id);
    if ((counts?.pending || 0) >= PENDING_MAX) return formPage(request, env, id, { error: 'Máte u tohoto formuláře už několik nevyřízených odpovědí. Počkejte prosím, až je oddělení vyřídí.', values: input });
    const member = await env.DB.prepare('SELECT full_name, tag, number FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(visitor.id).first();
    const name = member ? `${member.tag}-${member.number} ${member.full_name}` : (visitor.name || visitor.username).slice(0, 80);
    const responseId = crypto.randomUUID();
    const at = nowIso();
    const code = randomCode();
    await env.DB.prepare(
      `INSERT INTO public_form_responses (id, form_id, department_id, form_title, questions, answers, respondent_id, respondent_name, respondent_username, status, created_at, updated_at, code)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'new', ?10, ?10, ?11)`
    ).bind(responseId, form.id, form.department_id, form.title, JSON.stringify(form.questions), JSON.stringify(answers), visitor.id, name, visitor.username || null, at, code).run();
    await tellDepartment(env, form, name, visitor, responseId);
    return formPage(request, env, id, { sent: code });
  }

  // bell for the department's Chiefs (and deputies with the forms right) +
  // the Discord channel, pinging the department's role (its Chiefs without one)
  // who handles a form's answers: the Chief (and admins) always, plus the deputies
  // with the forms right (unless switched off) and the members the Chief picked
  const parseHandlers = (raw) => {
    try {
      const value = JSON.parse(raw || 'null');
      if (value && typeof value === 'object') return { deputies: value.deputies !== false, members: Array.isArray(value.members) ? value.members.map(String) : [] };
    } catch { /* default */ }
    return { deputies: true, members: [] };
  };
  async function cleanHandlers(env, departmentId, input) {
    const wanted = [...new Set((Array.isArray(input?.members) ? input.members : []).map(String).filter((id) => /^\d{1,25}$/.test(id)))].slice(0, 50);
    let members = [];
    if (wanted.length) {
      const { results } = await env.DB.prepare(`SELECT discord_id FROM roster_member_departments WHERE department_id = ?1 AND discord_id IN (${wanted.map((_, i) => `?${i + 2}`).join(', ')})`).bind(departmentId, ...wanted).all();
      const inDepartment = new Set((results || []).map((row) => String(row.discord_id)));
      members = wanted.filter((id) => inDepartment.has(id));
    }
    const deputies = input?.deputies !== false;
    return deputies && !members.length ? null : JSON.stringify({ deputies, members });
  }
  async function formHandlerIds(env, form) {
    const handlers = parseHandlers(form.handlers);
    const leaders = await h.departmentLeaders(env, form.department_id, handlers.deputies ? 'forms' : '-chiefs-only-');
    return [...new Set([...leaders, ...handlers.members])];
  }

  async function tellDepartment(env, form, name, visitor, responseId) {
    try {
      const link = `department/${form.department_id}/public-forms/${form.id}~r-${responseId}`;
      const leaders = await formHandlerIds(env, form);
      for (const discordId of leaders) await h.notify(env, discordId, 'department_form', `🌐 Nová odpověď na veřejný formulář „${form.title}“ od ${name}.`, link);
      const role = /^\d{5,25}$/.test(form.discord_role_id || '') ? String(form.discord_role_id) : null;
      const who = visitor.username ? `${name} (@${visitor.username})` : name;
      await h.botNotify(env, 'public_form', [], `🌐 **Nový vyplněný formulář z webu** — ${form.department_name}\n„${form.title}“ od **${who}**\n${h.siteLink(env, link)}`, null,
        { send: true, roles: role ? [role] : [], users: role ? [] : leaders.slice(0, 20), everyone: null, withDefaultRole: true }, null, form.department_id);
    } catch (error) {
      console.error('public form notify failed:', error?.message || error);
    }
  }

  // ---------- a personal meeting offered on a public form's response ----------
  // The handler proposes up to 3 times (Prague time, as typed); the sender picks
  // one on /stav (by request ID) or with the buttons in the bot's DM. The chosen
  // one becomes a calendar event only the handler sees, with them signed up.
  const MEETING_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  // 'YYYY-MM-DDTHH:MM' in Prague → ISO UTC
  function pragueToIso(local) {
    const m = String(local || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
    if (!m) return null;
    const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
    const shown = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
    return new Date(guess - (shown - guess)).toISOString();
  }
  const meetingSlotsOf = (row) => { try { return (JSON.parse(row.meeting_slots || '[]') || []).filter((slot) => MEETING_RE.test(slot)); } catch { return []; } };
  const MEETING_PICK = 'meeting:pick:';
  const MEETING_NONE = 'meeting:none:';
  const MEETING_NOTE = 'meeting:note:';

  // new slots from the handler (replace an earlier proposal / agreed meeting)
  async function storeMeetingProposal(env, session, row, input) {
    const slots = [...new Set((Array.isArray(input?.slots) ? input.slots : []).map(String).filter((slot) => MEETING_RE.test(slot)))].slice(0, 3);
    if (!slots.length) return { error: 'Zadej aspoň jeden termín.' };
    if (slots.some((slot) => pragueToIso(slot) <= new Date().toISOString())) return { error: 'Termíny musí být v budoucnu.' };
    const place = String(input?.place || '').trim().slice(0, 200) || null;
    await removeMeetingEvent(env, row);
    await env.DB.prepare("UPDATE public_form_responses SET meeting_slots = ?2, meeting_place = ?3, meeting_by_id = ?4, meeting_by_name = ?5, meeting_status = 'proposed', meeting_at = NULL, meeting_note = NULL, meeting_event_id = NULL WHERE id = ?1")
      .bind(row.id, JSON.stringify(slots), place, String(session.sub), session.displayName || null).run();
    await h.logActivity(env, session, 'department.public_form_meeting', `${row.form_title}: ${row.respondent_name} (${slots.length} termíny)`, { departmentId: row.department_id });
    return { slots, place };
  }
  // one DM to the sender: the state, the reply and (if there are) the meeting slots with buttons
  async function sendResponseDm(env, row, { status, reply, slots = [], place = null }) {
    const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(row.department_id).first();
    const numbers = ['1️⃣', '2️⃣', '3️⃣'];
    const text = [
      `🏥 **${SITE_NAME} — ${department?.name || 'oddělení'}**`,
      `Vaše odpověď na formulář „${row.form_title}“: **${RESPONSE_STATUS_PUBLIC[status] || status}**`,
      reply ? `\n${reply}` : '',
      slots.length ? `\n📅 **Navrhujeme vám osobní schůzku.** Vyberte prosím termín:` : '',
      ...slots.map((slot, i) => `${numbers[i]} **${interviewWhen(slot)}**`),
      slots.length && place ? `📍 ${place}` : '',
      statusLine(env, row.code),
    ].filter(Boolean).join('\n');
    const buttons = slots.length ? [{ type: 1, components: [
      ...slots.map((slot, i) => ({ type: 2, style: 1, label: interviewWhen(slot).slice(0, 80), custom_id: `${MEETING_PICK}${row.id}:${i}` })),
      { type: 2, style: 2, label: 'Nehodí se mi', custom_id: `${MEETING_NONE}${row.id}` },
    ] }] : null;
    const dm = await h.sendDiscordDm(env, row.respondent_id, text, buttons);
    await env.DB.prepare('UPDATE public_form_responses SET dm_status = ?2 WHERE id = ?1').bind(row.id, dm.ok ? 'sent' : String(dm.error || 'nedoručeno').slice(0, 200)).run();
    return dm;
  }
  async function removeMeetingEvent(env, row) {
    if (!row.meeting_event_id) return;
    await env.DB.batch([
      env.DB.prepare('DELETE FROM calendar_signups WHERE event_id = ?1').bind(row.meeting_event_id),
      env.DB.prepare('DELETE FROM calendar_events WHERE id = ?1').bind(row.meeting_event_id),
    ]);
  }
  // the sender picked slot `index`: into the handler's calendar, and tell them
  async function confirmMeeting(env, row, index) {
    const slots = meetingSlotsOf(row);
    const slot = slots[index];
    if (row.meeting_status !== 'proposed' || !slot) return { ok: false, error: 'Tenhle termín už vybrat nejde.' };
    const startsAt = pragueToIso(slot);
    if (startsAt <= nowIso()) return { ok: false, error: 'Tenhle termín už proběhl.' };
    const eventId = crypto.randomUUID();
    const at = nowIso();
    const handler = String(row.meeting_by_id);
    const link = `department/${row.department_id}/public-forms/${row.form_id}~r-${row.id}`;
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO calendar_events (id, title, description, location, starts_at, ends_at, department_id, capacity, created_by_id, created_by_name, created_at, audience, audience_label, mandatory)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, NULL, ?8, ?9, ?10, ?11, ?12, 0)`).bind(eventId, `Schůzka: ${row.respondent_name || 'žadatel'} (${row.form_title})`.slice(0, 120),
        `Osobní schůzka k odpovědi na veřejný formulář „${row.form_title}“. ID požadavku ${row.code}.\nOdpověď: ${h.siteLink(env, link)}`, row.meeting_place, startsAt, new Date(Date.parse(startsAt) + 3600e3).toISOString(),
        row.department_id, handler, row.meeting_by_name, at, JSON.stringify({ tags: [], departments: [], chiefs: [], people: [handler] }), row.meeting_by_name || 'vyřizujícího'),
      env.DB.prepare('INSERT OR IGNORE INTO calendar_signups (event_id, discord_id, member_name, created_at) VALUES (?1, ?2, ?3, ?4)').bind(eventId, handler, row.meeting_by_name, at),
      env.DB.prepare("UPDATE public_form_responses SET meeting_status = 'confirmed', meeting_at = ?2, meeting_note = NULL, meeting_event_id = ?3, updated_at = ?4 WHERE id = ?1").bind(row.id, slot, eventId, at),
    ]);
    await h.notify(env, handler, 'department_form', `📅 ${row.respondent_name} si vybral/a termín schůzky: ${interviewWhen(slot)} („${row.form_title}“). Je v tvém kalendáři.`, `calendar/${eventId}`);
    return { ok: true, slot };
  }
  async function declineMeeting(env, row, note) {
    if (row.meeting_status !== 'proposed') return { ok: false, error: 'Termíny už nejsou aktuální.' };
    const text = String(note || '').trim().slice(0, 300);
    await env.DB.prepare("UPDATE public_form_responses SET meeting_status = 'declined', meeting_note = ?2, updated_at = ?3 WHERE id = ?1").bind(row.id, text || null, nowIso()).run();
    if (row.meeting_by_id) await h.notify(env, row.meeting_by_id, 'department_form', `🔄 ${row.respondent_name} nemůže ani v jednom z navržených termínů schůzky${text ? `: „${text}“` : ''}.`, `department/${row.department_id}/public-forms/${row.form_id}~r-${row.id}`);
    return { ok: true };
  }
  // the buttons in the bot's DM (Discord sends the click to /discord/interactions)
  async function meetingInteraction(env, interaction) {
    const customId = String(interaction.data?.custom_id || '');
    const whisper = (content) => ({ type: 4, data: { content, flags: 64 } });
    const [, kind, id, index] = customId.split(':');
    const user = interaction.user || interaction.member?.user || {};
    const row = await env.DB.prepare('SELECT * FROM public_form_responses WHERE id = ?1').bind(String(id || '')).first();
    if (!row || String(row.respondent_id) !== String(user.id || '')) return whisper('Tahle nabídka termínů už neplatí.');
    const base = String(interaction.message?.content || '');
    const done = (line) => ({ type: 7, data: { content: `${base}\n\n${line}`.slice(0, 2000), components: [], allowed_mentions: { parse: [] } } });
    if (row.meeting_status !== 'proposed') return done(row.meeting_status === 'confirmed' ? `✅ Termín je domluvený: **${interviewWhen(row.meeting_at)}**.` : 'Termíny už nejsou aktuální.');
    if (kind === 'none') {
      return { type: 9, data: { custom_id: `${MEETING_NOTE}${row.id}`, title: 'Žádný termín se mi nehodí', components: [{ type: 1, components: [
        { type: 4, custom_id: 'note', style: 2, label: 'Kdy byste mohli?', placeholder: 'např. všední dny po 18:00', min_length: 3, max_length: 300, required: true },
      ] }] } };
    }
    if (kind === 'note') {
      await declineMeeting(env, row, interaction.data?.components?.[0]?.components?.[0]?.value);
      return done('🔄 **Napsali jste, že se vám termíny nehodí.** Ozveme se s novými.');
    }
    const result = await confirmMeeting(env, row, Number(index));
    return result.ok ? done(`✅ **Termín je domluvený: ${interviewWhen(result.slot)}.** Těšíme se na vás.`) : whisper(result.error);
  }

  // ---------- interview slots for EMS applications (like the meeting slots above) ----------
  const interviewSlotsOf = (app) => { try { return (JSON.parse(app.interview_slots || '[]') || []).filter((slot) => MEETING_RE.test(slot)); } catch { return []; } };
  // slots offered and none picked yet
  const interviewOpen = (app) => app.status === 'interview' && interviewSlotsOf(app).length > 0 && !app.interview_at;
  const INTERVIEW_PICK = 'interview:pick:';
  async function removeInterviewEvent(env, app) {
    if (!app.interview_event_id) return;
    await env.DB.batch([
      env.DB.prepare('DELETE FROM calendar_signups WHERE event_id = ?1').bind(app.interview_event_id),
      env.DB.prepare('DELETE FROM calendar_events WHERE id = ?1').bind(app.interview_event_id),
    ]);
  }
  // the applicant picked slot `index`: into the interviewer's calendar, tell leadership
  async function confirmInterviewSlot(env, app, index) {
    const slot = interviewSlotsOf(app)[index];
    if (!interviewOpen(app) || !slot) return { ok: false, error: 'Tenhle termín už vybrat nejde.' };
    const startsAt = pragueToIso(slot);
    if (startsAt <= nowIso()) return { ok: false, error: 'Tenhle termín už proběhl.' };
    const at = nowIso();
    const interviewer = app.interview_by_id ? String(app.interview_by_id) : null;
    const eventId = interviewer ? crypto.randomUUID() : null;
    const statements = [env.DB.prepare("UPDATE public_applications SET interview_at = ?2, interview_response = 'confirmed', interview_response_note = NULL, interview_response_at = ?3, interview_event_id = ?4 WHERE id = ?1").bind(app.id, slot, at, eventId)];
    if (interviewer) {
      statements.unshift(
        env.DB.prepare(`INSERT INTO calendar_events (id, title, description, location, starts_at, ends_at, department_id, capacity, created_by_id, created_by_name, created_at, audience, audience_label, mandatory)
          VALUES (?1, ?2, ?3, ?4, ?5, ?6, NULL, NULL, ?7, ?8, ?9, ?10, ?11, 0)`).bind(eventId, `Pohovor: ${app.name}${app.position_title ? ` (${app.position_title})` : ''}`.slice(0, 120),
          `Pohovor s uchazečem z webu. ID přihlášky ${app.code}.\nPřihláška: ${h.siteLink(env, 'admin/web/applications')}`, app.interview_place, startsAt, new Date(Date.parse(startsAt) + 3600e3).toISOString(),
          interviewer, app.interview_by_name, at, JSON.stringify({ tags: [], departments: [], chiefs: [], people: [interviewer] }), app.interview_by_name || 'vedení'),
        env.DB.prepare('INSERT OR IGNORE INTO calendar_signups (event_id, discord_id, member_name, created_at) VALUES (?1, ?2, ?3, ?4)').bind(eventId, interviewer, app.interview_by_name, at),
      );
    }
    await env.DB.batch(statements);
    await tellAdmins(env, 'public_application', `${app.name} si vybral/a termín pohovoru: ${interviewWhen(slot)}.`, 'admin/web/applications', `✅ **${app.name}** si vybral/a termín pohovoru: ${interviewWhen(slot)}`);
    if (interviewer) await h.notify(env, interviewer, 'public_application', `📅 Pohovor s ${app.name}: ${interviewWhen(slot)} — je v tvém kalendáři.`, `calendar/${eventId}`);
    return { ok: true, slot };
  }
  async function declineInterviewSlots(env, app, note) {
    if (!interviewOpen(app)) return { ok: false, error: 'Termíny už nejsou aktuální.' };
    const text = String(note || '').trim().slice(0, 300);
    if (text.length < 3) return { ok: false, error: 'Napište prosím, kdy byste mohli.' };
    await env.DB.prepare("UPDATE public_applications SET interview_response = 'reschedule', interview_response_note = ?2, interview_response_at = ?3 WHERE id = ?1").bind(app.id, text, nowIso()).run();
    await tellAdmins(env, 'public_application', `${app.name} nemůže v žádném z navržených termínů pohovoru: ${text}`, 'admin/web/applications', `🔄 **${app.name}** nemůže v žádném z navržených termínů pohovoru: „${text}“`);
    return { ok: true };
  }

  // ---------- intranet API: a department's public forms ----------
  const formSummaryRow = (row, counts) => ({ id: row.id, title: row.title, description: row.description || '', accepting: Boolean(row.accepting), questions: (() => { try { return publicQuestions(JSON.parse(row.questions || '[]')).filter((q) => q.type !== 'section').length; } catch { return 0; } })(), responses: counts?.n || 0, waiting: counts?.waiting || 0, updatedAt: row.updated_at, updatedBy: row.updated_by_name || row.created_by_name || '' });
  const responseView = (row) => {
    let questions = [];
    let answers = {};
    try { questions = JSON.parse(row.questions || '[]'); } catch { questions = []; }
    try { answers = JSON.parse(row.answers || '{}'); } catch { answers = {}; }
    // the name the person wrote in the form (IC), not their Discord name
    const nameQuestion = questions.find((q) => ['short', 'paragraph'].includes(q.type) && /jm[eé]no|name/i.test(q.title || '') && typeof answers[q.id] === 'string' && answers[q.id].trim());
    return { id: row.id, code: row.code || '', formId: row.form_id, questions, answers, respondentId: row.respondent_id, icName: nameQuestion ? answers[nameQuestion.id].trim().slice(0, 80) : '', name: row.respondent_name || '', username: row.respondent_username || '', status: row.status, reply: row.reply || '', note: row.internal_note || '', dmStatus: row.dm_status || '', createdAt: row.created_at, updatedAt: row.updated_at, updatedBy: row.updated_by_name || '',
      meeting: row.meeting_status ? { status: row.meeting_status, slots: meetingSlotsOf(row), place: row.meeting_place || '', byName: row.meeting_by_name || '', at: row.meeting_at || '', note: row.meeting_note || '', eventId: row.meeting_event_id || '' } : null };
  };
  const SUMMARY_MAX = 240;
  const DESCRIPTION_MAX = 20000;
  const cleanSummary = (value) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, SUMMARY_MAX) || null;
  // the department's page on the public website, edited by its Chief (and admins)
  async function departmentPublicPage(request, env, session, url) {
    const input = request.method === 'GET' ? Object.fromEntries(url.searchParams) : await body(request);
    const departmentId = String(input.departmentId || '');
    if (!departmentId || !(await h.canEditDepartment(env, session, departmentId))) return h.json({ ok: false, error: 'Stránku oddělení na webu upravuje Chief oddělení.' }, 403);
    const department = (await publicDepartments(env)).find((d) => d.id === departmentId);
    if (!department) return h.json({ ok: false, error: 'Oddělení nenalezeno.' }, 404);
    if (request.method === 'GET') return h.json({ ok: true, nameCs: department.nameCs, nameEn: department.nameEn || department.name, summary: department.summary, description: department.description, visible: department.visible, chief: department.chief, chiefPhoto: department.chiefPhoto, url: `/oddeleni/${departmentId}`, summaryMax: SUMMARY_MAX });
    if (request.method !== 'POST') return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
    const description = String(input.description || '').replace(/\r/g, '').trim().slice(0, DESCRIPTION_MAX) || null;
    const nameCs = String(input.nameCs || '').replace(/\s+/g, ' ').trim().slice(0, 80) || null;
    await env.DB.prepare(`INSERT INTO public_departments (department_id, visible, summary, description, name_cs, updated_at) VALUES (?1, 1, ?2, ?3, ?5, ?4)
      ON CONFLICT(department_id) DO UPDATE SET summary = ?2, description = ?3, name_cs = ?5, updated_at = ?4`).bind(departmentId, cleanSummary(input.summary), description, nowIso(), nameCs).run();
    await h.logActivity(env, session, 'department.public_page', department.name, { departmentId });
    return h.json({ ok: true });
  }

  async function departmentRoute(request, env, session, url) {
    if (url.pathname === '/api/department/public-page') return departmentPublicPage(request, env, session, url);
    if (!url.pathname.startsWith('/api/department/public-forms')) return null;
    const method = request.method;
    const input = method === 'GET' ? Object.fromEntries(url.searchParams) : await body(request);
    const departmentId = String(input.departmentId || '');
    const canBuild = await h.canEditDepartment(env, session, departmentId);
    const formsDeputy = canBuild || await h.canDepartment(env, session, departmentId, 'forms');
    const handles = (row) => {
      if (canBuild) return true;
      const handlers = parseHandlers(row?.handlers);
      return (handlers.deputies && formsDeputy) || handlers.members.includes(String(session.sub));
    };
    const pickedSomewhere = !formsDeputy && departmentId && await env.DB.prepare('SELECT 1 FROM public_forms WHERE department_id = ?1 AND handlers LIKE ?2').bind(departmentId, `%"${session.sub}"%`).first();
    if (!departmentId || !(formsDeputy || pickedSomewhere)) return h.json({ ok: false, error: 'Veřejné formuláře spravuje Chief oddělení.' }, 403);
    const notHandler = () => h.json({ ok: false, error: 'Odpovědi tohoto formuláře nespravuješ.' }, 403);
    const onlyBuilder = () => h.json({ ok: false, error: 'Formuláře upravuje Chief oddělení.' }, 403);
    const path = url.pathname.slice('/api/department/public-forms'.length);
    const ownForm = async (id) => env.DB.prepare('SELECT * FROM public_forms WHERE id = ?1 AND department_id = ?2').bind(String(id || ''), departmentId).first();

    if (path === '' && method === 'GET') {
      const [{ results: forms }, { results: counts }] = await Promise.all([
        env.DB.prepare('SELECT * FROM public_forms WHERE department_id = ?1 ORDER BY sort_order ASC, created_at ASC').bind(departmentId).all(),
        env.DB.prepare("SELECT form_id, COUNT(*) AS n, SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS waiting FROM public_form_responses WHERE department_id = ?1 GROUP BY form_id").bind(departmentId).all(),
      ]);
      const byForm = new Map((counts || []).map((row) => [row.form_id, row]));
      return h.json({ ok: true, canBuild, types: QUESTION_TYPES, forms: (forms || []).filter(handles).map((row) => formSummaryRow(row, byForm.get(row.id))) });
    }
    if (path === '/one' && method === 'GET') {
      const row = await ownForm(input.id);
      if (!row) return h.json({ ok: false, error: 'Formulář nenalezen.' }, 404);
      if (!handles(row)) return notHandler();
      const { results } = await env.DB.prepare("SELECT * FROM public_form_responses WHERE form_id = ?1 ORDER BY CASE status WHEN 'new' THEN 0 WHEN 'progress' THEN 1 ELSE 2 END, created_at DESC LIMIT 500").bind(row.id).all();
      const responses = (results || []).map(responseView);
      const form = { id: row.id, title: row.title, description: row.description || '', questions: JSON.parse(row.questions || '[]'), accepting: Boolean(row.accepting), featured: Boolean(row.featured), shortPath: row.short_path || '', confirmation: row.confirmation || '', onePerPerson: Boolean(row.one_per_person), meetingSlots: Boolean(row.meeting_slots), handlers: parseHandlers(row.handlers), updatedAt: row.updated_at, updatedBy: row.updated_by_name || row.created_by_name || '' };
      return h.json({ ok: true, canBuild, types: QUESTION_TYPES, statuses: RESPONSE_STATUS, form, responses, summary: summarize(publicQuestions(form.questions), responses), url: row.short_path ? `/${row.short_path}` : `/formular/${row.id}` });
    }
    if (path === '' && method === 'POST') {
      if (!canBuild) return onlyBuilder();
      const title = String(input.title || '').replace(/\s+/g, ' ').trim().slice(0, 150);
      if (title.length < 2) return h.json({ ok: false, error: 'Dej formuláři název.' }, 400);
      const questions = cleanQuestions(input.questions);
      const accepting = input.accepting === true ? 1 : 0;
      if (accepting && !publicQuestions(questions).some((q) => q.type !== 'section')) return h.json({ ok: false, error: 'Než formulář zveřejníš, přidej aspoň jednu otázku.' }, 400);
      const short = cleanShortPath(input.shortPath);
      if (short.error) return h.json({ ok: false, error: short.error }, 400);
      if (short.path && await env.DB.prepare('SELECT 1 FROM public_forms WHERE short_path = ?1 AND id != ?2').bind(short.path, String(input.id || '')).first()) return h.json({ ok: false, error: `Adresu /${short.path} už má jiný formulář.` }, 409);
      const showcase = (id) => env.DB.prepare('UPDATE public_forms SET featured = ?2, short_path = ?3 WHERE id = ?1').bind(id, input.featured === true ? 1 : 0, short.path).run();
      const fields = [title, String(input.description || '').trim().slice(0, 3000) || null, JSON.stringify(questions), accepting, String(input.confirmation || '').trim().slice(0, 1000) || null, input.onePerPerson === true ? 1 : 0, await cleanHandlers(env, departmentId, input.handlers)];
      const at = nowIso();
      const who = session.displayName || null;
      if (input.id) {
        const row = await ownForm(input.id);
        if (!row) return h.json({ ok: false, error: 'Formulář nenalezen.' }, 404);
        await env.DB.prepare('UPDATE public_forms SET title = ?2, description = ?3, questions = ?4, accepting = ?5, confirmation = ?6, one_per_person = ?7, handlers = ?8, updated_at = ?9, updated_by_name = ?10, meeting_slots = ?11 WHERE id = ?1').bind(row.id, ...fields, at, who, input.meetingSlots === true ? 1 : 0).run();
        await showcase(row.id);
        await h.logActivity(env, session, 'department.public_form_update', title, { departmentId });
        return h.json({ ok: true, id: row.id, questions });
      }
      const last = await env.DB.prepare('SELECT COALESCE(MAX(sort_order), 0) AS n FROM public_forms WHERE department_id = ?1').bind(departmentId).first();
      const id = crypto.randomUUID();
      await env.DB.prepare('INSERT INTO public_forms (id, department_id, title, description, questions, accepting, confirmation, one_per_person, handlers, sort_order, created_at, created_by_name, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?11, ?12)')
        .bind(id, departmentId, ...fields, (last?.n || 0) + 10, at, who).run();
      if (input.meetingSlots === true) await env.DB.prepare('UPDATE public_forms SET meeting_slots = 1 WHERE id = ?1').bind(id).run();
      await showcase(id);
      await h.logActivity(env, session, 'department.public_form_create', title, { departmentId });
      return h.json({ ok: true, id, questions });
    }
    if (path === '/copy' && method === 'POST') {
      if (!canBuild) return onlyBuilder();
      const row = await ownForm(input.id);
      if (!row) return h.json({ ok: false, error: 'Formulář nenalezen.' }, 404);
      const id = crypto.randomUUID();
      const at = nowIso();
      await env.DB.prepare('INSERT INTO public_forms (id, department_id, title, description, questions, accepting, confirmation, one_per_person, handlers, sort_order, created_at, created_by_name, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6, ?7, ?8, ?9, ?10, ?11, ?10, ?11)')
        .bind(id, departmentId, `Kopie — ${row.title}`.slice(0, 150), row.description, row.questions, row.confirmation, row.one_per_person, row.handlers, row.sort_order + 1, at, session.displayName || null).run();
      await env.DB.prepare('UPDATE public_forms SET meeting_slots = ?2 WHERE id = ?1').bind(id, row.meeting_slots || 0).run();
      return h.json({ ok: true, id });
    }
    if (path === '' && method === 'DELETE') {
      if (!canBuild) return onlyBuilder();
      const row = await ownForm(input.id);
      if (!row) return h.json({ ok: false, error: 'Formulář nenalezen.' }, 404);
      // agreed meetings of its answers leave the calendar too
      await env.DB.batch([
        env.DB.prepare('DELETE FROM calendar_signups WHERE event_id IN (SELECT meeting_event_id FROM public_form_responses WHERE form_id = ?1 AND meeting_event_id IS NOT NULL)').bind(row.id),
        env.DB.prepare('DELETE FROM calendar_events WHERE id IN (SELECT meeting_event_id FROM public_form_responses WHERE form_id = ?1 AND meeting_event_id IS NOT NULL)').bind(row.id),
        env.DB.prepare('DELETE FROM public_form_responses WHERE form_id = ?1').bind(row.id),
        env.DB.prepare('DELETE FROM public_forms WHERE id = ?1').bind(row.id),
      ]);
      await h.logActivity(env, session, 'department.public_form_delete', row.title, { departmentId });
      return h.json({ ok: true });
    }
    if (path === '/meeting' && method === 'POST') {
      const row = await env.DB.prepare('SELECT r.*, f.handlers FROM public_form_responses r LEFT JOIN public_forms f ON f.id = r.form_id WHERE r.id = ?1 AND r.department_id = ?2').bind(String(input.id || ''), departmentId).first();
      if (!row) return h.json({ ok: false, error: 'Odpověď nenalezena.' }, 404);
      if (!handles(row)) return notHandler();
      await removeMeetingEvent(env, row);
      await env.DB.prepare('UPDATE public_form_responses SET meeting_slots = NULL, meeting_place = NULL, meeting_by_id = NULL, meeting_by_name = NULL, meeting_status = NULL, meeting_at = NULL, meeting_note = NULL, meeting_event_id = NULL WHERE id = ?1').bind(row.id).run();
      return h.json({ ok: true });
    }
    if (path === '/response' && (method === 'POST' || method === 'DELETE')) {
      const row = await env.DB.prepare('SELECT r.*, f.title AS current_title, f.handlers, f.meeting_slots AS form_meetings FROM public_form_responses r LEFT JOIN public_forms f ON f.id = r.form_id WHERE r.id = ?1 AND r.department_id = ?2').bind(String(input.id || ''), departmentId).first();
      if (!row) return h.json({ ok: false, error: 'Odpověď nenalezena.' }, 404);
      if (!handles(row)) return notHandler();
      if (method === 'DELETE') {
        // deleting is for the Chief (and admins), not for the people who only handle the answers
        if (!canBuild) return h.json({ ok: false, error: 'Odpovědi maže jen Chief oddělení.' }, 403);
        await removeMeetingEvent(env, row);
        await env.DB.prepare('DELETE FROM public_form_responses WHERE id = ?1').bind(row.id).run();
        await h.logActivity(env, session, 'department.public_form_response_delete', `${row.form_title}: ${row.respondent_name}`, { departmentId });
        return h.json({ ok: true });
      }
      let status = Object.hasOwn(RESPONSE_STATUS, input.status) ? input.status : row.status;
      const reply = input.reply !== undefined ? String(input.reply || '').trim().slice(0, 2000) || null : row.reply;
      const note = input.note !== undefined ? String(input.note || '').trim().slice(0, 2000) || null : row.internal_note;
      // meeting slots in the same save: only when they differ from what's already offered
      let meeting = row.meeting_status === 'proposed' ? { slots: meetingSlotsOf(row), place: row.meeting_place } : null;
      const wanted = (Array.isArray(input.meeting?.slots) ? input.meeting.slots : []).map(String).filter(Boolean);
      if (wanted.length) {
        const place = String(input.meeting?.place || '').trim().slice(0, 200) || null;
        const same = meeting && JSON.stringify(meeting.slots) === JSON.stringify([...new Set(wanted)].slice(0, 3)) && (meeting.place || null) === place;
        if (!same) {
          if (!row.form_meetings) return h.json({ ok: false, error: 'Tenhle formulář termíny schůzky nenabízí — zapne je Chief v Nastavení formuláře.' }, 400);
          const stored = await storeMeetingProposal(env, session, row, { slots: wanted, place });
          if (stored.error) return h.json({ ok: false, error: stored.error }, 400);
          meeting = stored;
          if (status === 'new') status = 'progress';
        }
      }
      await env.DB.prepare('UPDATE public_form_responses SET status = ?2, reply = ?3, internal_note = ?4, updated_at = ?5, updated_by_name = ?6 WHERE id = ?1')
        .bind(row.id, status, reply, note, nowIso(), session.displayName || null).run();
      const dm = input.sendDm ? await sendResponseDm(env, row, { status, reply, slots: meeting?.slots || [], place: meeting?.place || null }) : null;
      return h.json({ ok: true, dm: dm ? { ok: dm.ok, error: dm.error || '' } : null });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  // ---------- Ceník: the same price list the intranet edits (Ceník a faktura) ----------
  const dollars = (value) => `$${Number(value || 0).toLocaleString('cs-CZ')}`;
  async function pricingPage(env) {
    const settings = await loadSettings(env);
    const [{ results: sections }, { results: items }] = await Promise.all([
      env.DB.prepare('SELECT id, name FROM price_sections ORDER BY sort_order ASC, name ASC').all(),
      env.DB.prepare('SELECT section_id, name, price, note FROM price_items ORDER BY sort_order ASC, name ASC').all(),
    ]);
    const bySection = new Map();
    for (const item of (items || [])) {
      if (!bySection.has(item.section_id)) bySection.set(item.section_id, []);
      bySection.get(item.section_id).push(item);
    }
    const filled = (sections || []).filter((section) => bySection.get(section.id)?.length);
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Pro pacienty</p><h1>Ceník</h1><p class="ph-lead">Ceny úkonů a ošetření v ${SITE_NAME}. Výsledná částka se skládá z úkonů, které vám při ošetření skutečně provedeme.</p></div></section>
<section class="ph-section"><div class="ph-wrap ph-pricing">
  ${filled.length ? `
  <div class="ph-price-search"><label for="ph-price-q" class="ph-sr">Hledat v ceníku</label><input id="ph-price-q" type="search" placeholder="Hledat úkon — např. zlomenina, RTG, šití…" autocomplete="off" data-price-search><span class="ph-price-none" data-price-none hidden>Nic jsme nenašli. Zkuste jiné slovo, nebo se nám <a href="/kontakt">ozvěte</a>.</span></div>
  <nav class="ph-price-jump" aria-label="Sekce ceníku">${filled.map((section) => `<a href="#cenik-${esc(section.id)}">${esc(section.name)}</a>`).join('')}</nav>
  <div class="ph-price-sections">${filled.map((section) => `
    <section class="ph-card ph-price-section" id="cenik-${esc(section.id)}" data-price-section>
      <h2>${esc(section.name)}</h2>
      <ul class="ph-price-list">${bySection.get(section.id).map((item) => `<li data-price-item="${esc(`${item.name} ${item.note || ''} ${section.name}`.toLowerCase())}"><span><b>${esc(item.name)}</b>${item.note ? `<small>${esc(item.note)}</small>` : ''}</span><span class="ph-price">${dollars(item.price)}</span></li>`).join('')}</ul>
    </section>`).join('')}</div>
  <p class="ph-muted ph-price-foot">Ceny jsou v dolarech. Máte k ceníku dotaz? <a href="/kontakt">Napište nám</a>.</p>`
    : '<p class="ph-muted">Ceník připravujeme.</p>'}
</div></section>`;
    return respond(page(env, settings, { title: 'Ceník', path: '/cenik', body, description: `Ceník úkonů a ošetření — ${SITE_NAME}.` }));
  }

  async function leadershipPage(env) {
    const settings = await loadSettings(env);
    const [rows, titled] = await Promise.all([leaders(env), personTitles(env)]);
    const people = rows.map((row) => ({ ...row, name: titled(row.discord_id, row.name) }));
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">O nemocnici</p><h1>Vedení nemocnice</h1><p class="ph-lead">Lidé, kteří odpovídají za chod nemocnice, kvalitu péče a za tým, který se o vás stará.</p></div></section>
<section class="ph-section"><div class="ph-wrap">
  ${people.length ? `<div class="ph-grid four">${people.map(person).join('')}</div>` : '<p class="ph-muted">Seznam vedení připravujeme.</p>'}
  <div class="ph-banner"><div><h2>Potřebujete se obrátit na vedení?</h2><p>Napište nám — zprávu dostane přímo vedení nemocnice a odpoví vám na uvedený kontakt.</p></div><a class="ph-btn" href="/kontakt">Napsat vedení</a></div>
</div></section>`;
    return respond(page(env, settings, { title: 'Vedení nemocnice', path: '/vedeni', body }));
  }

  // ---------- before sending: notifications are opt-in ----------
  // A dialog (public.js) asks whether the sender wants notifications about their
  // request: they may join the notification server (link set in Veřejný web →
  // Texty), or just keep the request ID and look it up on /stav. Nobody is
  // added anywhere automatically.
  const NOTICE_KINDS = {
    form: { lead: 'Jakmile oddělení vaši žádost zpracuje, můžeme vám poslat oznámení.', whose: 'žádosti', send: 'Odeslat žádost' },
    career: { lead: 'Pozvánku na pohovor i výsledek přihlášky vám můžeme poslat jako oznámení — termín pohovoru pak potvrdíte jedním kliknutím.', whose: 'přihlášky', send: 'Odeslat přihlášku' },
    complaint: { lead: 'Jakmile stížnost prošetříme, můžeme vám poslat oznámení s výsledkem.', whose: 'stížnosti', send: 'Odeslat stížnost' },
    praise: { lead: 'Jakmile pochvalu předáme, můžeme vám dát vědět oznámením.', whose: 'pochvaly', send: 'Odeslat pochvalu' },
    contact: { lead: 'Až vedení na vaši zprávu odpoví, můžeme vám poslat oznámení.', whose: 'zprávy', send: 'Odeslat zprávu' },
  };
  const BELL_ICON = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';
  const validInvite = (value) => /^https:\/\/(discord\.gg|(www\.)?discord\.com\/invite)\/[A-Za-z0-9-]{2,40}$/.test(String(value || '').trim());
  function noticeVariant(settings, kind, signedIn) {
    const k = NOTICE_KINDS[kind];
    const invite = signedIn && validInvite(settings.notify_invite) ? settings.notify_invite.trim() : '';
    const later = `Po odeslání dostanete <b>ID požadavku</b>. Podle něj najdete stav ${k.whose} kdykoliv na stránce <a href="/stav" target="_blank" rel="noopener">Stav žádosti</a>.`;
    if (invite) {
      return `<div data-variant="${kind}"><h2 id="ph-notify-t">Chcete dostávat oznámení?</h2>
        <p>${esc(k.lead)} Stačí se připojit na náš server s oznámeními. Připojení je dobrovolné.</p>
        <p><a class="ph-btn ghost small" href="${esc(invite)}" target="_blank" rel="noopener">Připojit se k serveru s oznámeními ↗</a></p>
        <p class="ph-muted">Když se připojit nechcete, nic se neděje. ${later}</p>
        <div class="ph-dialog-actions"><button type="button" class="ph-btn ghost" data-notify-cancel>Zpět k formuláři</button><button type="button" class="ph-btn" data-notify-send>${esc(k.send)}</button></div></div>`;
    }
    return `<div data-variant="${kind}"><h2 id="ph-notify-t">Než odešlete</h2>
      <p>${later}</p>
      ${!signedIn ? `<p class="ph-muted">Oznámení o vyřízení posíláme jen tomu, kdo se před vyplněním přihlásí svým online ID.</p>` : ''}
      <div class="ph-dialog-actions"><button type="button" class="ph-btn ghost" data-notify-cancel>Zpět k formuláři</button><button type="button" class="ph-btn" data-notify-send>${esc(k.send)}</button></div></div>`;
  }
  // kinds: one, or two that follow a radio in the form (complaint / praise)
  const noticeDialog = (settings, kinds, signedIn) => `<dialog class="ph-dialog" id="ph-notify" aria-labelledby="ph-notify-t"><span class="ph-dialog-icon">${BELL_ICON}</span>${kinds.map((kind) => noticeVariant(settings, kind, signedIn)).join('')}</dialog>`;
  // optional sign-in on forms that don't need one (complaints, contact)
  const optionalLogin = (visitor, here, anonymityNote) => (visitor
    ? `<div class="ph-optin on">${visitorLine(visitor, here)}<p>Oznámení o vyřízení vám můžeme poslat, když se připojíte na náš server s oznámeními.</p></div>`
    : `<div class="ph-optin"><p><b>Chcete dostávat oznámení o vyřízení?</b> Přihlaste se svým online ID ještě před vyplněním — je to nepovinné.${anonymityNote ? ' Podání pak ale není anonymní.' : ''}</p><a class="ph-btn ghost small" href="/prihlaseni?next=${encodeURIComponent(here)}">${ID_ICON}Přihlásit se online ID</a></div>`);
  const requestIdBox = (code, what) => `<p>ID ${what}:</p><p class="ph-code">${esc(code)}</p><p>Uložte si ho — podle něj najdete stav na stránce <a href="/stav?kod=${encodeURIComponent(code)}">Stav žádosti</a>.</p>`;

  async function contactPage(request, env, { error = '', sent = null, values = {} } = {}) {
    const settings = await loadSettings(env);
    const visitor = await h.readVisitor(request, env);
    const v = (k) => esc(values[k] || '');
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Kontakt</p><h1>Jsme tu pro vás</h1><p class="ph-lead">Ve všech naléhavých případech volejte tísňovou linku ${esc(settings.emergency)}. Pro ostatní dotazy nám napište.</p></div></section>
<section class="ph-section"><div class="ph-wrap ph-split wide-left">
  <div class="ph-card ph-form-card">
    ${sent ? `<div class="ph-success" role="status"><h2>Děkujeme, zpráva odešla</h2><p>Zprávu dostalo vedení nemocnice.</p>${requestIdBox(sent, 'zprávy')}<a class="ph-btn ghost" href="/kontakt">Napsat další zprávu</a></div>` : `
    <h2>Napište vedení nemocnice</h2>
    ${optionalLogin(visitor, '/kontakt', false)}
    <form method="post" action="/kontakt" class="ph-form" data-notify>
      ${errorBox(error)}
      <div class="ph-row">${field('Jméno a příjmení', `<input name="name" required maxlength="80" value="${v('name') || (visitor ? esc(visitor.name) : '')}" autocomplete="name">`)}${field('Kontakt (online ID nebo telefon)', `<input name="contact" required maxlength="100" value="${v('contact') || (visitor ? esc(visitor.username) : '')}">`)}</div>
      ${field('Předmět', `<input name="subject" required maxlength="120" value="${v('subject')}">`)}
      ${field('Zpráva', `<textarea name="body" required minlength="10" maxlength="3000" rows="7">${v('body')}</textarea>`)}
      ${await protectFields(env, 'contact')}
      <button class="ph-btn" type="submit">Odeslat zprávu</button>
    </form>
    ${noticeDialog(settings, ['contact'], Boolean(visitor))}`}
    <p class="ph-small"><a href="/stav">Máte ID požadavku? Zkontrolujte stav.</a></p>
  </div>
  <aside class="ph-contact-list">
    <div class="ph-card"><h3>Adresa</h3><p>${nl2br(settings.address)}</p></div>
    <div class="ph-card"><h3>Telefon</h3><p>Tísňová linka <a href="tel:${esc(settings.emergency)}">${esc(settings.emergency)}</a><br>Recepce ${esc(settings.phone)}</p></div>
    <div class="ph-card"><h3>Návštěvní hodiny</h3><p>${nl2br(settings.visiting_hours)}</p></div>
    <div class="ph-card"><h3>E-mail</h3><p><a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a></p></div>
  </aside>
</div></section>`;
    return privateRespond(page(env, settings, { title: 'Kontakt', path: '/kontakt', body }), error ? 400 : 200);
  }

  // 'YYYY-MM-DDTHH:MM' (Prague time, as typed) → "pátek 24. října v 18:00"
  const interviewWhen = (value) => {
    const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
    if (!m) return '';
    const day = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
    return `${day.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })} v ${+m[4]}:${m[5]}`;
  };
  const OPEN_APPLICATION = "status IN ('new', 'review', 'interview')";
  async function careersPage(request, env, { error = '', sent = null, values = {} } = {}) {
    const settings = await loadSettings(env);
    const visitor = await h.readVisitor(request, env);
    const { results: positions } = await env.DB.prepare('SELECT * FROM public_positions WHERE open = 1 ORDER BY sort_order ASC, created_at ASC').all();
    const { results: mine } = visitor ? await env.DB.prepare('SELECT * FROM public_applications WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 5').bind(visitor.id).all() : { results: [] };
    const open = (mine || []).find((a) => ['new', 'review', 'interview'].includes(a.status));
    const v = (k) => esc(values[k] || '');
    const history = (mine || []).length ? `<div class="ph-card ph-my-entries"><h3>Vaše přihlášky</h3><ul>${mine.map((a) => `<li><p class="ph-status-line"><span class="ph-pill s-${esc(a.status)}">${esc(APPLICATION_STATUS[a.status] || a.status)}</span><span>${esc(a.position_title || 'Obecná přihláška')} · podáno ${esc(czDate(a.created_at))} · ID ${esc(a.code)}</span></p>
      ${interviewOpen(a) && a.interview_response !== 'reschedule' ? `<p class="ph-reply"><a class="ph-link" href="/stav?kod=${encodeURIComponent(a.code)}">📅 Navrhli jsme vám termíny pohovoru — vyberte jeden →</a></p>` : ''}
      ${a.status === 'interview' && a.interview_at ? `<p class="ph-reply"><b>Pohovor:</b> ${esc(interviewWhen(a.interview_at))}${a.interview_place ? `, ${esc(a.interview_place)}` : ''}${a.interview_response === 'confirmed' ? ' — potvrzeno' : a.interview_response === 'reschedule' ? ' — požádali jste o jiný termín' : ''}</p>` : ''}
      ${a.reply ? `<p class="ph-reply"><b>Odpověď nemocnice:</b> ${nl2br(a.reply)}</p>` : ''}</li>`).join('')}</ul></div>` : '';
    const formHtml = sent ? `<div class="ph-success" role="status"><h2>Přihláška odeslána</h2><p>Děkujeme za zájem. Termín pohovoru i výsledek najdete pod svým ID.</p>${requestIdBox(sent, 'přihlášky')}</div>`
      : !visitor ? loginGate('/kariera', 'Přihlášku podáváte pod svým online ID — díky tomu víme, komu odpovídáme. Z účtu si bereme jen jméno a ID, nic dalšího.')
        : open ? `<div class="ph-success" role="status"><h2>Přihlášku už máte podanou</h2><p>Jakmile ji vyřídíme, uvidíte to výš i pod ID požadavku.</p></div>`
          : `
    <h2>Přihláška</h2>
    <form method="post" action="/kariera" class="ph-form" data-notify>
      ${errorBox(error)}
      ${(positions || []).length ? field('Pozice', `<select name="position"><option value="">Obecná přihláška</option>${positions.map((p) => `<option value="${esc(p.id)}"${values.position === p.id ? ' selected' : ''}>${esc(p.title)}</option>`).join('')}</select>`) : ''}
      <div class="ph-row">${field('Jméno a příjmení', `<input name="name" required maxlength="80" value="${v('name')}">`)}${field('Věk', `<input name="age" type="number" min="16" max="99" required value="${v('age')}">`)}</div>
      ${field('Telefon (nepovinné)', `<input name="phone" maxlength="30" value="${v('phone')}">`)}
      ${field('Zkušenosti', `<textarea name="experience" maxlength="2000" rows="4" placeholder="Zdravotnictví, záchranka, jiné služby…">${v('experience')}</textarea>`)}
      ${field('Proč chcete pracovat u nás?', `<textarea name="motivation" required minlength="30" maxlength="3000" rows="5">${v('motivation')}</textarea>`)}
      ${field('Kdy máte čas na službu?', `<input name="availability" maxlength="200" value="${v('availability')}" placeholder="např. všední dny večer, víkendy">`)}
      ${await protectFields(env, 'career')}
      <button class="ph-btn" type="submit">Odeslat přihlášku</button>
    </form>
    ${noticeDialog(settings, ['career'], true)}`;
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Kariéra</p><h1>Pracujte s námi</h1><p class="ph-lead">${esc(settings.careers_text)}</p></div></section>
<section class="ph-section"><div class="ph-wrap ph-split wide-right">
  <div>
    <h2>Volná místa</h2>
    ${(positions || []).length ? `<div class="ph-positions">${positions.map((p) => `<article class="ph-card ph-position"><h3>${esc(p.title)}</h3>${p.description ? `<p>${nl2br(p.description)}</p>` : ''}</article>`).join('')}</div>` : '<p>Momentálně nevypisujeme konkrétní pozice, ale přihlášky přijímáme průběžně.</p>'}
    <div class="ph-card ph-steps"><h3>Jak výběr probíhá</h3><ol><li>Přihlásíte se svým online ID a vyplníte přihlášku.</li><li>Pozvánku na pohovor najdete pod ID požadavku. Pokud se připojíte na náš server s oznámeními, přijde vám i jako zpráva a termín potvrdíte jedním kliknutím.</li><li>Po přijetí projdete zaškolením a prvními výjezdy s mentorem.</li></ol></div>
  </div>
  <div>
    ${visitor ? visitorLine(visitor, '/kariera') : ''}
    ${history}
    <div class="ph-card ph-form-card">${formHtml}</div>
    <p class="ph-small"><a href="/stav">Máte ID požadavku? Zkontrolujte stav přihlášky.</a></p>
  </div>
</div></section>`;
    return privateRespond(page(env, settings, { title: 'Kariéra', path: '/kariera', body }), error ? 400 : 200);
  }

  // ---------- Stav žádosti: one lookup for every kind of request ----------
  const MESSAGE_STATUS = { new: 'Přijata', done: 'Vyřízena' };
  async function findRequest(env, code) {
    const application = await env.DB.prepare('SELECT * FROM public_applications WHERE code = ?1').bind(code).first();
    if (application) return { what: 'Přihláška', detail: application.position_title || 'Obecná přihláška', status: application.status, label: APPLICATION_STATUS[application.status], row: application, kind: 'career' };
    const complaint = await env.DB.prepare('SELECT * FROM public_complaints WHERE code = ?1').bind(code).first();
    if (complaint) return { what: complaint.kind === 'praise' ? 'Pochvala' : 'Stížnost', detail: complaint.about_text || '', status: complaint.status, label: COMPLAINT_STATUS[complaint.status], row: complaint, kind: 'complaint' };
    const response = await env.DB.prepare('SELECT r.*, d.name AS department_name FROM public_form_responses r LEFT JOIN roster_departments d ON d.id = r.department_id WHERE r.code = ?1').bind(code).first();
    if (response) return { what: response.form_title, detail: response.department_name || '', status: response.status, label: RESPONSE_STATUS_PUBLIC[response.status], row: response, kind: 'form' };
    const booking = await h.bookings().findByCode(env, code);
    if (booking) return booking;
    const message = await env.DB.prepare('SELECT * FROM public_messages WHERE code = ?1').bind(code).first();
    if (message) return { what: 'Zpráva vedení', detail: message.subject, status: message.status, label: MESSAGE_STATUS[message.status], row: message, kind: 'contact', updatedAt: message.handled_at };
    return null;
  }
  const STATUS_PILL = { done: 'resolved', accepted: 'accepted', resolved: 'resolved', rejected: 'rejected', interview: 'interview', investigating: 'investigating', progress: 'investigating', review: 'investigating' };
  async function meetingBlock(env, row) {
    const slots = meetingSlotsOf(row);
    if (row.meeting_status === 'confirmed') return `<div class="ph-meeting done"><h3>Osobní schůzka</h3><p><b>${esc(interviewWhen(row.meeting_at))}</b>${row.meeting_place ? `, ${esc(row.meeting_place)}` : ''}</p><p class="ph-muted">Termín je domluvený.${row.meeting_by_name ? ` Za oddělení: ${esc(row.meeting_by_name)}.` : ''}</p></div>`;
    if (row.meeting_status === 'declined') return `<div class="ph-meeting"><h3>Osobní schůzka</h3><p>Napsali jste, že se vám navržené termíny nehodí${row.meeting_note ? ` („${esc(row.meeting_note)}“)` : ''}. Oddělení navrhne nové — objeví se tady.</p></div>`;
    const token = await protectFields(env, 'meeting');
    return `<div class="ph-meeting"><h3>Vyberte termín osobní schůzky</h3>${row.meeting_place ? `<p>📍 ${esc(row.meeting_place)}</p>` : ''}
      <div class="ph-slots">${slots.map((slot, i) => `<form method="post" action="/stav/termin"><input type="hidden" name="kod" value="${esc(row.code)}"><input type="hidden" name="slot" value="${i}">${token}<button class="ph-btn ghost" type="submit">${esc(interviewWhen(slot))}</button></form>`).join('')}</div>
      <details class="ph-none"><summary>Žádný z termínů se mi nehodí</summary><form method="post" action="/stav/termin" class="ph-form"><input type="hidden" name="kod" value="${esc(row.code)}"><input type="hidden" name="slot" value="none">${field('Kdy byste mohli?', '<input name="note" maxlength="300" required placeholder="např. všední dny po 18:00">')}${token}<button class="ph-btn small" type="submit">Odeslat</button></form></details></div>`;
  }
  async function interviewBlock(env, app) {
    if (interviewOpen(app)) {
      if (app.interview_response === 'reschedule') return `<div class="ph-meeting"><h3>Pohovor</h3><p>Napsali jste, že se vám navržené termíny nehodí${app.interview_response_note ? ` („${esc(app.interview_response_note)}“)` : ''}. Navrhneme nové — objeví se tady.</p></div>`;
      const token = await protectFields(env, 'meeting');
      return `<div class="ph-meeting"><h3>Vyberte termín pohovoru</h3>${app.interview_place ? `<p>📍 ${esc(app.interview_place)}</p>` : ''}
        <div class="ph-slots">${interviewSlotsOf(app).map((slot, i) => `<form method="post" action="/stav/termin"><input type="hidden" name="kod" value="${esc(app.code)}"><input type="hidden" name="slot" value="${i}">${token}<button class="ph-btn ghost" type="submit">${esc(interviewWhen(slot))}</button></form>`).join('')}</div>
        <details class="ph-none"><summary>Žádný z termínů se mi nehodí</summary><form method="post" action="/stav/termin" class="ph-form"><input type="hidden" name="kod" value="${esc(app.code)}"><input type="hidden" name="slot" value="none">${field('Kdy byste mohli?', '<input name="note" maxlength="300" required placeholder="např. všední dny po 18:00">')}${token}<button class="ph-btn small" type="submit">Odeslat</button></form></details></div>`;
    }
    if (!app.interview_at) return '';
    return `<div class="ph-meeting done"><h3>Pohovor</h3><p><b>${esc(interviewWhen(app.interview_at))}</b>${app.interview_place ? `, ${esc(app.interview_place)}` : ''}</p>${app.interview_response === 'confirmed' ? '<p class="ph-muted">Termín je domluvený.</p>' : ''}</div>`;
  }
  async function postMeetingPick(request, env) {
    const data = await readForm(request);
    const code = String(data.get('kod') || '').trim().toUpperCase().slice(0, 12);
    const url = new URL(`/stav?kod=${encodeURIComponent(code)}`, request.url);
    const guard = await guardForm(request, env, 'meeting', data);
    const valid = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code);
    const app = valid ? await env.DB.prepare('SELECT * FROM public_applications WHERE code = ?1').bind(code).first() : null;
    const row = valid && !app ? await env.DB.prepare('SELECT * FROM public_form_responses WHERE code = ?1').bind(code).first() : null;
    if (!guard && app) {
      const slot = String(data.get('slot') || '');
      const result = slot === 'none' ? await declineInterviewSlots(env, app, data.get('note')) : await confirmInterviewSlot(env, app, Number(slot));
      if (!result.ok) url.searchParams.set('chyba', result.error);
    } else if (!guard && row) {
      const slot = String(data.get('slot') || '');
      const result = slot === 'none' ? await declineMeeting(env, row, data.get('note')) : await confirmMeeting(env, row, Number(slot));
      if (!result.ok) url.searchParams.set('chyba', result.error);
    } else if (guard && guard !== 'spam') url.searchParams.set('chyba', guard);
    // back to the status page (a reload doesn't send the pick again)
    return new Response(null, { status: 303, headers: { Location: `${url.pathname}${url.search}`, 'Cache-Control': 'no-store' } });
  }

  async function statusPage(request, env, url) {
    const settings = await loadSettings(env);
    const code = String(url.searchParams.get('kod') || '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 12);
    // looking up an ID is rate limited, so IDs can't be guessed one after another
    const limited = code && await h.rateLimited(env, 'LOGIN_LIMITER', `public-status:${request.headers.get('CF-Connecting-IP') || 'unknown'}`);
    const found = !limited && /^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code) ? await findRequest(env, code) : null;
    const row = found?.row;
    const updated = found ? (found.updatedAt || row.updated_at) : null;
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Pro veřejnost</p><h1>Stav žádosti</h1><p class="ph-lead">Zadejte ID požadavku, které jste dostali po odeslání přihlášky, žádosti, stížnosti, pochvaly nebo zprávy.</p></div></section>
<section class="ph-section"><div class="ph-wrap ph-narrow">
  <p class="ph-small">Hledáte smlouvu se SAMS? Najdete ji pod svým online ID na stránce <a href="/ucet">Můj účet</a>.</p>
  <form method="get" action="/stav" class="ph-card ph-form ph-inline-form">${field('ID požadavku', `<input name="kod" required maxlength="12" value="${esc(code)}" placeholder="ABCD-1234" autocapitalize="characters" autocomplete="off">`)}<button class="ph-btn" type="submit">Zobrazit</button></form>
  ${url.searchParams.get('chyba') ? `<div class="ph-error" role="alert">${esc(url.searchParams.get('chyba').slice(0, 200))}</div>` : ''}
  ${limited ? '<div class="ph-error" role="alert">Zkoušíte to příliš často. Počkejte prosím chvíli a zkuste to znovu.</div>' : ''}
  ${code && !found && !limited ? '<div class="ph-error" role="alert">Pod tímto ID nic nemáme. Zkontrolujte, že ho píšete správně (např. ABCD-1234).</div>' : ''}
  ${found ? `<div class="ph-card ph-status">
    <p class="ph-status-kind">${esc(found.what)}${found.detail ? ` <span>· ${esc(found.detail)}</span>` : ''}</p>
    <p class="ph-status-line"><span class="ph-pill s-${esc(STATUS_PILL[found.status] || found.status)}">${esc(found.label || found.status)}</span><span>podáno ${esc(czDate(row.created_at))}${updated && updated !== row.created_at ? ` · aktualizováno ${esc(czDate(updated))}` : ''}</span></p>
    ${found.kind === 'booking' ? await h.bookings().statusBlock(env, row) : ''}
    ${found.kind === 'form' && row.meeting_status ? await meetingBlock(env, row) : ''}
    ${found.kind === 'career' && row.status === 'interview' ? `${row.reply ? `<h3>Odpověď nemocnice</h3><p>${nl2br(row.reply)}</p>` : ''}${await interviewBlock(env, row)}` : ''}
    ${found.kind === 'career' && row.status === 'interview' ? '' : row.reply ? `<h3>Odpověď nemocnice</h3><p>${nl2br(row.reply)}</p>` : found.kind === 'booking' ? '' : '<p class="ph-muted">Zatím bez odpovědi. Jakmile ji napíšeme, objeví se tady.</p>'}</div>` : ''}
</div></section>`;
    return privateRespond(page(env, settings, { title: 'Stav žádosti', path: '/stav', body }));
  }

  // ---------- Moje smlouvy: contracts found by the online ID ----------
  const CONTRACT_STATE = {
    awaiting: ['Čeká na váš podpis', 'interview'], upcoming: ['Podepsaná, zatím nezačala', 'accepted'], active: ['Platná', 'accepted'],
    expired: ['Pozbyla platnosti', 'rejected'], cancelled: ['Zrušená', 'rejected'],
  };
  async function myContractsPage(request, env) {
    const settings = await loadSettings(env);
    const visitor = await h.readVisitor(request, env);
    const [contracts, certificates, applications, responses] = visitor ? await Promise.all([
      h.visitorContracts(env, visitor.id), h.visitorCertificates(env, visitor.id),
      env.DB.prepare('SELECT code, position_title, status, created_at FROM public_applications WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 10').bind(visitor.id).all().then((r) => r.results || []).catch(() => []),
      env.DB.prepare('SELECT r.code, r.status, r.created_at, f.title FROM public_form_responses r LEFT JOIN public_forms f ON f.id = r.form_id WHERE r.respondent_id = ?1 ORDER BY r.created_at DESC LIMIT 10').bind(visitor.id).all().then((r) => r.results || []).catch(() => []),
    ]) : [[], [], [], []];
    const FORM_STATUS = { new: 'Přijato', progress: 'Řešíme', done: 'Vyřízeno', rejected: 'Zamítnuto' };
    const requests = [
      ...applications.map((a) => ({ code: a.code, title: `Přihláška${a.position_title ? ` — ${a.position_title}` : ''}`, label: APPLICATION_STATUS[a.status] || a.status, status: a.status, at: a.created_at })),
      ...responses.map((r) => ({ code: r.code, title: r.title || 'Formulář oddělení', label: FORM_STATUS[r.status] || r.status, status: r.status, at: r.created_at })),
    ].sort((a, b) => String(b.at).localeCompare(String(a.at)));
    const requestList = requests.length ? `<h2 class="ph-mine-heading">Moje žádosti</h2><div class="ph-contracts">${requests.map((r) => `<a class="ph-card ph-contract" href="/stav?kod=${esc(r.code || '')}">
        <span class="ph-contract-main"><b>${esc(r.title)}</b><small>${r.code ? `ID ${esc(r.code)} · ` : ''}podáno ${esc(czDate(r.at))}</small></span>
        <span class="ph-pill s-${esc(STATUS_PILL[r.status] || r.status)}">${esc(r.label)}</span>
      </a>`).join('')}</div>` : '';
    const lookup = `<form method="get" action="/stav" class="ph-card ph-form ph-inline-form ph-lookup"><p><b>Máte ID požadavku?</b> Stav přihlášky, stížnosti nebo zprávy zjistíte i bez přihlášení.</p>${field('ID požadavku', '<input name="kod" required maxlength="12" placeholder="ABCD-1234" autocapitalize="characters" autocomplete="off">')}<button class="ph-btn" type="submit">Zobrazit stav</button></form>`;
    const CERT_STATE = { valid: ['Platný', 'accepted'], expired: ['Platnost skončila', 'rejected'], revoked: ['Zrušený', 'rejected'] };
    const certList = certificates.length ? `<h2 class="ph-mine-heading">Certifikáty</h2><div class="ph-contracts">${certificates.map((c) => `<a class="ph-card ph-contract" href="${esc(c.path)}">
        <span class="ph-contract-main"><b>${esc(c.courseName)}</b><small>č. ${esc(c.number)} · absolvováno ${esc(czDate(c.completedOn))}${c.validTo ? ` · platí do ${esc(czDate(c.validTo))}` : ''}</small></span>
        <span class="ph-pill s-${esc((CERT_STATE[c.state] || [])[1] || '')}">${esc((CERT_STATE[c.state] || [c.state])[0])}</span>
      </a>`).join('')}</div>` : '';
    const validity = (c) => (c.validTo ? `${czDate(c.validFrom)} – ${czDate(c.validTo)}` : `od ${czDate(c.validFrom)}, na dobu neurčitou`);
    const list = contracts.length ? `<div class="ph-contracts">${contracts.map((c) => {
      const [label, pill] = c.ended && c.state === 'expired' ? ['Skončila', 'rejected'] : CONTRACT_STATE[c.state] || [c.state, ''];
      return `<a class="ph-card ph-contract" href="${esc(c.path)}">
        <span class="ph-contract-main"><b>${esc(c.title)}</b><small>č. ${esc(c.number)} · ${esc(c.partyName)} · ${esc(validity(c))}</small></span>
        <span class="ph-pill s-${esc(pill)}">${esc(label)}</span>
      </a>`;
    }).join('')}</div>` : certificates.length || requests.length ? '' : `<div class="ph-card"><p><b>Pod tímto online ID u nás nemáte žádnou žádost, smlouvu ani certifikát.</b></p><p class="ph-muted">Pokud jste smlouvu podepsali jiným online ID, přihlaste se jím. O odkaz na smlouvu můžete také požádat vedení přes <a href="/kontakt">Kontakt</a>.</p></div>`;
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><h1>Můj účet</h1><p class="ph-lead">Vaše přihlášky a žádosti, smlouvy se San Andreas Medical Services a certifikáty z kurzů — všechno, co je vedené pod vaším online ID. Odkazy si tak nemusíte schovávat.</p></div></section>
<section class="ph-section"><div class="ph-wrap ph-narrow">
  ${visitor ? `${visitorLine(visitor, '/ucet')}${requestList}${contracts.length ? '<h2 class="ph-mine-heading">Smlouvy</h2>' : ''}${list}${certList}` : `<div class="ph-card">${loginGate('/ucet', 'Přihlaste se svým online ID. Uvidíte své přihlášky a žádosti, smlouvy (podepsané i ty, které čekají na váš podpis) a certifikáty. Přihlášení slouží jen k ověření totožnosti.', 'Přihlásit se online ID')}</div>`}
  ${lookup}
</div></section>`;
    return privateRespond(page(env, settings, { title: 'Můj účet', path: '/ucet', body }));
  }

  async function complaintsPage(request, env, { error = '', sent = null, values = {} } = {}) {
    const settings = await loadSettings(env);
    const visitor = await h.readVisitor(request, env);
    const v = (k) => esc(values[k] || '');
    const kind = values.kind === 'praise' ? 'praise' : 'complaint';
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Pro pacienty</p><h1>Stížnosti a pochvaly</h1><p class="ph-lead">Každé podání čte vedení nemocnice. Pomáhá nám zlepšovat péči — a těm, kdo si to zaslouží, poděkovat.</p></div></section>
<section class="ph-section"><div class="ph-wrap ph-split wide-right">
  <div>
    <div class="ph-card ph-steps"><h3>Jak podání vyřizujeme</h3><ol><li>Podání přijme vedení nemocnice.</li><li>Stížnost prošetříme — mluvíme se zaměstnanci i svědky.</li><li>Výsledek a odpověď najdete podle ID požadavku.</li></ol></div>
    <div class="ph-card"><h3>Anonymně, nebo s kontaktem?</h3><p>Jméno a kontakt jsou nepovinné. Když je vyplníte, můžeme se vás doptat na podrobnosti — a stížnost se tím dá prošetřit lépe.</p></div>
  </div>
  <div class="ph-card ph-form-card">
    ${sent ? `<div class="ph-success" role="status"><h2>Děkujeme</h2><p>Podání jsme přijali.</p>${requestIdBox(sent, 'podání')}</div>` : `
    ${optionalLogin(visitor, '/stiznosti', true)}
    <form method="post" action="/stiznosti" class="ph-form" data-notify>
      ${errorBox(error)}
      <fieldset class="ph-choice"><legend>Co chcete podat?</legend>
        <label><input type="radio" name="kind" value="complaint"${kind === 'complaint' ? ' checked' : ''}><span><b>Stížnost</b><small>Něco nebylo v pořádku.</small></span></label>
        <label><input type="radio" name="kind" value="praise"${kind === 'praise' ? ' checked' : ''}><span><b>Pochvala</b><small>Chcete někomu poděkovat.</small></span></label>
      </fieldset>
      <div class="ph-row">${field('Kterého zaměstnance se to týká? (nepovinné)', `<input name="about" maxlength="100" value="${v('about')}" placeholder="jméno, volačka nebo popis">`)}${field('Kdy se to stalo?', `<input name="happened" type="date" value="${v('happened')}">`)}</div>
      ${field('Popis', `<textarea name="body" required minlength="20" maxlength="4000" rows="7" placeholder="Co se stalo, kde a kdo u toho byl…">${v('body')}</textarea>`)}
      <div class="ph-row">${field('Vaše jméno (nepovinné)', `<input name="author" maxlength="80" value="${v('author')}">`)}${field('Kontakt (nepovinné)', `<input name="contact" maxlength="100" value="${v('contact')}" placeholder="online ID nebo telefon">`)}</div>
      ${await protectFields(env, 'complaint')}
      <button class="ph-btn" type="submit">Odeslat</button>
    </form>
    ${noticeDialog(settings, ['complaint', 'praise'], Boolean(visitor))}`}
    <p class="ph-small"><a href="/stav">Máte ID požadavku? Zkontrolujte stav podání.</a></p>
  </div>
</div></section>`;
    return privateRespond(page(env, settings, { title: 'Stížnosti a pochvaly', path: '/stiznosti', body }), error ? 400 : 200);
  }

  // ---------- form posts ----------
  const formValues = (data, keys) => Object.fromEntries(keys.map((k) => [k, String(data.get(k) || '').trim()]));
  async function readForm(request) { try { return await request.formData(); } catch { return new FormData(); } }

  async function postContact(request, env) {
    const data = await readForm(request);
    const values = formValues(data, ['name', 'contact', 'subject', 'body']);
    const guard = await guardForm(request, env, 'contact', data);
    if (guard === 'spam') return contactPage(request, env, { sent: randomCode() });
    if (guard) return contactPage(request, env, { error: guard, values });
    if (values.name.length < 3 || values.contact.length < 3 || values.subject.length < 3 || values.body.length < 10) return contactPage(request, env, { error: 'Vyplňte jméno, kontakt, předmět a zprávu (aspoň pár vět).', values });
    const visitor = await h.readVisitor(request, env);
    const code = randomCode();
    await env.DB.prepare('INSERT INTO public_messages (id, name, contact, subject, body, created_at, code, discord_id) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)')
      .bind(crypto.randomUUID(), values.name.slice(0, 80), values.contact.slice(0, 100), values.subject.slice(0, 120), values.body.slice(0, 3000), nowIso(), code, visitor?.id || null).run();
    await tellAdmins(env, 'public_message', `Nová zpráva z webu od ${values.name}: „${values.subject.slice(0, 80)}“`, 'admin/web/messages', `📨 Nová zpráva z veřejného webu od **${values.name}**: „${values.subject.slice(0, 80)}“`);
    return contactPage(request, env, { sent: code });
  }

  async function postCareer(request, env) {
    const visitor = await h.readVisitor(request, env);
    if (!visitor) return careersPage(request, env);
    const data = await readForm(request);
    const values = formValues(data, ['position', 'name', 'age', 'phone', 'experience', 'motivation', 'availability']);
    const guard = await guardForm(request, env, 'career', data);
    if (guard === 'spam') return careersPage(request, env, { sent: randomCode() });
    if (guard) return careersPage(request, env, { error: guard, values });
    const age = Number(values.age);
    if (values.name.length < 3 || values.motivation.length < 30 || !Number.isInteger(age) || age < 16 || age > 99) {
      return careersPage(request, env, { error: 'Vyplňte jméno, věk (16–99) a napište, proč chcete pracovat u nás (aspoň 30 znaků).', values });
    }
    if (await env.DB.prepare(`SELECT 1 FROM public_applications WHERE discord_id = ?1 AND ${OPEN_APPLICATION}`).bind(visitor.id).first()) return careersPage(request, env);
    const position = values.position ? await env.DB.prepare('SELECT id, title FROM public_positions WHERE id = ?1 AND open = 1').bind(values.position).first() : null;
    const code = randomCode();
    const at = nowIso();
    const discord = (visitor.username || visitor.name).slice(0, 60);
    await env.DB.prepare(
      `INSERT INTO public_applications (id, code, position_id, position_title, name, age, discord, phone, experience, motivation, availability, created_at, updated_at, discord_id)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?12, ?13)`
    ).bind(crypto.randomUUID(), code, position?.id || null, position?.title || null, values.name.slice(0, 80), age, discord, values.phone.slice(0, 30) || null,
      values.experience.slice(0, 2000) || null, values.motivation.slice(0, 3000), values.availability.slice(0, 200) || null, at, visitor.id).run();
    await tellAdmins(env, 'public_application', `Nová přihláška z webu: ${values.name}${position ? ` (${position.title})` : ''}`, 'admin/web/applications', `🧑‍⚕️ Nová přihláška z webu: **${values.name}** (Discord @${discord})${position ? ` — ${position.title}` : ''}`);
    return careersPage(request, env, { sent: code });
  }

  async function postComplaint(request, env) {
    const data = await readForm(request);
    const values = formValues(data, ['kind', 'about', 'happened', 'body', 'author', 'contact']);
    const guard = await guardForm(request, env, 'complaint', data);
    if (guard === 'spam') return complaintsPage(request, env, { sent: randomCode() });
    if (guard) return complaintsPage(request, env, { error: guard, values });
    const kind = values.kind === 'praise' ? 'praise' : 'complaint';
    if (values.body.length < 20) return complaintsPage(request, env, { error: 'Popište prosím, co se stalo (aspoň 20 znaků).', values });
    const visitor = await h.readVisitor(request, env);
    const happened = /^\d{4}-\d{2}-\d{2}$/.test(values.happened) ? values.happened : null;
    // a name that matches someone on the roster links the podání to them
    const match = values.about ? await env.DB.prepare('SELECT discord_id FROM roster_members WHERE active = 1 AND full_name = ?1 COLLATE NOCASE').bind(values.about).first() : null;
    const code = randomCode();
    const at = nowIso();
    await env.DB.prepare(
      `INSERT INTO public_complaints (id, code, kind, about_text, about_discord_id, happened_on, body, author_name, contact, created_at, updated_at, discord_id)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?10, ?11)`
    ).bind(crypto.randomUUID(), code, kind, values.about.slice(0, 100) || null, match?.discord_id || null, happened, values.body.slice(0, 4000), values.author.slice(0, 80) || null, values.contact.slice(0, 100) || null, at, visitor?.id || null).run();
    const label = kind === 'praise' ? 'pochvala' : 'stížnost';
    await tellAdmins(env, 'public_complaint', `Nová ${label} z webu${values.about ? ` (${values.about})` : ''}`, 'admin/web/complaints', `${kind === 'praise' ? '💐' : '⚠️'} Nová ${label} z veřejného webu${values.about ? ` — týká se: **${values.about}**` : ''}`);
    return complaintsPage(request, env, { sent: code });
  }

  async function tellAdmins(env, key, bellText, link, discordText) {
    try {
      const admins = await h.adminDiscordIds(env);
      for (const discordId of admins) await h.notify(env, discordId, key, bellText, link);
      await h.botNotify(env, key, [], `${discordText}\n${h.siteLink(env, link)}`);
    } catch (error) {
      console.error('public notify failed:', error?.message || error);
    }
  }

  // a department's logo, only for departments shown on the website
  async function serveDepartmentLogo(env, id, url) {
    const department = (await publicDepartments(env)).find((d) => d.id === id && d.visible && d.logoUrl);
    const row = department && env.DEPT_FILES ? await env.DB.prepare('SELECT logo_key, logo_updated_at FROM roster_departments WHERE id = ?1').bind(id).first() : null;
    const object = row?.logo_key ? await env.DEPT_FILES.get(row.logo_key) : null;
    if (!object) return new Response('Not found', { status: 404, headers: publicHeaders('text/plain; charset=utf-8') });
    const current = url.searchParams.get('v') === String(row.logo_updated_at || '');
    return new Response(object.body, { headers: { ...publicHeaders(object.httpMetadata?.contentType || 'image/webp', current ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'), 'Content-Security-Policy': "default-src 'none'" } });
  }

  async function serveMedia(env, path) {
    const key = `${MEDIA_PREFIX}${path}`;
    if (!/^[a-z0-9/-]+$/i.test(path) || !env.DEPT_FILES) return new Response('Not found', { status: 404 });
    const object = await env.DEPT_FILES.get(key);
    if (!object) return new Response('Not found', { status: 404 });
    return new Response(object.body, { headers: { ...publicHeaders(object.httpMetadata?.contentType || 'image/jpeg', 'public, max-age=86400'), 'Content-Security-Policy': "default-src 'none'" } });
  }

  // ---------- public router ----------
  const PUBLIC_PAGES = /^\/(aktuality(\/[a-z0-9-]+)?|oddeleni(\/[a-z0-9-]{1,64}(\/logo)?)?|formular\/[a-z0-9-]{1,64}|vedeni|kariera(\/stav)?|stiznosti(\/stav)?|kontakt|cenik|smlouvy|ucet|objednani|stav(\/termin|\/objednavka)?)\/?$/;
  function isPublic(url) {
    return url.pathname === '/' || PUBLIC_PAGES.test(url.pathname) || url.pathname.startsWith('/media/') || ['/public.css', '/public-clean.css', '/public.js', '/intro.js'].includes(url.pathname);
  }
  async function route(request, env) {
    const url = new URL(request.url);
    if (!isPublic(url)) return shortLink(request, env, url);
    if (['/public.css', '/public-clean.css', '/public.js', '/intro.js'].includes(url.pathname)) {
      const asset = await env.ASSETS.fetch(request);
      const response = new Response(asset.body, asset);
      response.headers.set('Cache-Control', 'public, max-age=300');
      return response;
    }
    if (!env.DB) return new Response('Web se připravuje.', { status: 503 });
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method;
    try {
      if (path.startsWith('/media/') && method === 'GET') return serveMedia(env, path.slice('/media/'.length));
      if (method === 'POST') {
        const origin = request.headers.get('Origin');
        if (origin && origin !== 'null' && origin !== url.origin) return new Response('Forbidden', { status: 403 });
        const posted = path === '/kontakt' ? await postContact(request, env) : path === '/kariera' ? await postCareer(request, env) : path === '/stiznosti' ? await postComplaint(request, env)
          : path === '/stav/termin' ? await postMeetingPick(request, env)
          : path === '/stav/objednavka' ? await h.bookings().postStatus(request, env)
          : path === '/objednani' ? await h.bookings().post(request, env)
          : path.startsWith('/formular/') ? await postPublicForm(request, env, path.slice('/formular/'.length)) : null;
        if (!posted) return new Response('Method Not Allowed', { status: 405 });
        posted.headers.set('Cache-Control', 'no-store');
        return posted;
      }
      if (method !== 'GET' && method !== 'HEAD') return new Response('Method Not Allowed', { status: 405 });
      if (path === '/') return home(env);
      if (path === '/aktuality') return newsList(env, url);
      if (path.startsWith('/aktuality/')) return newsDetail(env, path.slice('/aktuality/'.length));
      if (path === '/oddeleni') return departmentsPage(env);
      if (/^\/oddeleni\/[a-z0-9-]{1,64}\/logo$/.test(path)) return serveDepartmentLogo(env, path.split('/')[2], url);
      if (path.startsWith('/oddeleni/')) return departmentDetail(env, path.slice('/oddeleni/'.length));
      if (path.startsWith('/formular/')) return formPage(request, env, path.slice('/formular/'.length));
      if (path === '/vedeni') return leadershipPage(env);
      if (path === '/cenik') return pricingPage(env);
      if (path === '/kontakt') return contactPage(request, env);
      if (path === '/kariera') return careersPage(request, env);
      if (path === '/stav') return statusPage(request, env, url);
      if (path === '/objednani') return h.bookings().page(request, env);
      if (path === '/ucet') return myContractsPage(request, env);
      if (path === '/smlouvy') return Response.redirect(new URL('/ucet', request.url).toString(), 301);
      if (path === '/stav/termin') return new Response(null, { status: 303, headers: { Location: '/stav' } });
      // the old per-kind status pages
      if (path === '/kariera/stav' || path === '/stiznosti/stav') return new Response(null, { status: 301, headers: { Location: `/stav${url.search}` } });
      if (path === '/stiznosti') return complaintsPage(request, env);
      return notFound(env);
    } catch (error) {
      console.error('public page failed:', error?.message || error);
      return respond('<!doctype html><meta charset="utf-8"><title>Chyba</title><p style="font-family:system-ui;padding:40px">Stránku se teď nepodařilo načíst. Zkuste to prosím za chvíli.</p>', 500);
    }
  }

  // ---------- admin API (intranet → Administrace → Veřejný web) ----------
  const deny = () => h.json({ ok: false, error: 'Jen pro správce.' }, 403);
  const body = async (request) => { try { return await request.json(); } catch { return {}; } };

  async function adminOverview(env) {
    const [settings, { results: news }, { results: leadersRows }, departments, { results: positions }, counts, photos] = await Promise.all([
      loadSettings(env),
      env.DB.prepare('SELECT * FROM public_news ORDER BY COALESCE(published_at, created_at) DESC LIMIT 100').all(),
      env.DB.prepare('SELECT * FROM public_leaders ORDER BY sort_order ASC, created_at ASC').all(),
      publicDepartments(env),
      env.DB.prepare('SELECT * FROM public_positions ORDER BY sort_order ASC, created_at ASC').all(),
      env.DB.prepare(`SELECT
        (SELECT COUNT(*) FROM public_applications WHERE status IN ('new', 'review', 'interview')) AS applications,
        (SELECT COUNT(*) FROM public_complaints WHERE status IN ('new', 'investigating')) AS complaints,
        (SELECT COUNT(*) FROM public_messages WHERE status = 'new') AS messages`).first(),
      personPhotos(env),
    ]);
    return h.json({
      ok: true, settings, defaults: DEFAULT_SETTINGS, turnstile: turnstileOn(env),
      heroUrl: media(settings.hero_key),
      news: (news || []).map((n) => ({ id: n.id, slug: n.slug, title: n.title, perex: n.perex || '', body: n.body, category: n.category || '', published: Boolean(n.published), publishedAt: n.published_at, coverUrl: media(n.cover_key), createdByName: n.created_by_name || '', updatedAt: n.updated_at })),
      leaders: (leadersRows || []).map((l) => ({ id: l.id, discordId: l.discord_id || '', name: l.name, title: l.title, bio: l.bio || '', photoUrl: photos(l.discord_id, l.name) || media(l.photo_key), staffPhoto: Boolean(photos(l.discord_id, l.name)) })),
      departments: departments.map((d) => ({ id: d.id, name: d.nameEn || d.name, nameCs: d.nameCs, visible: d.visible, summary: d.summary, hasDescription: Boolean(d.description), chief: d.chief })),
      positions: (positions || []).map((p) => ({ id: p.id, title: p.title, description: p.description || '', open: Boolean(p.open) })),
      waiting: counts || { applications: 0, complaints: 0, messages: 0 },
    });
  }

  async function saveSettings(request, env, session) {
    const input = await body(request);
    const at = nowIso();
    const statements = [];
    for (const key of SETTING_KEYS) {
      if (key === 'hero_key' || key === 'season' || key === 'mourning' || input[key] === undefined) continue; // season / mourning: super admin only, own APIs
      const value = String(input[key] ?? '').slice(0, 2000).trim();
      if (key === 'notify_invite' && value && !validInvite(value)) return h.json({ ok: false, error: 'Odkaz na server s oznámeními musí být pozvánka ve tvaru https://discord.gg/…' }, 400);
      statements.push(env.DB.prepare(`INSERT INTO public_settings (key, value, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4)
        ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3, updated_by_name = ?4`).bind(key, value || DEFAULT_SETTINGS[key], at, session.displayName || null));
    }
    if (statements.length) await env.DB.batch(statements);
    await h.logActivity(env, session, 'public.settings', 'Texty veřejného webu', null);
    return h.json({ ok: true });
  }

  // one upload endpoint for every picture on the public site
  async function uploadImage(request, env, session) {
    if (!env.DEPT_FILES) return h.json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
    let form;
    try { form = await request.formData(); } catch { return h.json({ ok: false, error: 'Neplatný požadavek.' }, 400); }
    const target = String(form.get('target') || '');
    const id = String(form.get('id') || '');
    const file = form.get('file');
    if (!(file instanceof File)) return h.json({ ok: false, error: 'Chybí fotka.' }, 400);
    if (!IMAGE_TYPES.has(file.type)) return h.json({ ok: false, error: 'Povolené jsou jen fotky PNG, JPEG nebo WEBP.' }, 400);
    if (file.size > IMAGE_MAX_BYTES) return h.json({ ok: false, error: 'Fotka je moc velká (max 5 MB).' }, 400);
    const where = {
      news: ['SELECT cover_key AS k FROM public_news WHERE id = ?1', 'UPDATE public_news SET cover_key = ?2 WHERE id = ?1'],
      leader: ['SELECT photo_key AS k FROM public_leaders WHERE id = ?1', 'UPDATE public_leaders SET photo_key = ?2 WHERE id = ?1'],
      hero: null,
    };
    if (!(target in where)) return h.json({ ok: false, error: 'Neznámé místo pro fotku.' }, 400);
    const key = `${MEDIA_PREFIX}${target}/${crypto.randomUUID()}`;
    let oldKey = null;
    if (target === 'hero') {
      oldKey = (await loadSettings(env)).hero_key || null;
    } else {
      const row = await env.DB.prepare(where[target][0]).bind(id).first();
      if (!row) return h.json({ ok: false, error: 'Položka nenalezena.' }, 404);
      oldKey = row.k;
    }
    await env.DEPT_FILES.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
    if (target === 'hero') {
      await env.DB.prepare(`INSERT INTO public_settings (key, value, updated_at, updated_by_name) VALUES ('hero_key', ?1, ?2, ?3)
        ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`).bind(key, nowIso(), session.displayName || null).run();
    } else {
      await env.DB.prepare(where[target][1]).bind(id, key).run();
    }
    if (oldKey) await env.DEPT_FILES.delete(oldKey).catch(() => {});
    await h.logActivity(env, session, 'public.image', target, null);
    return h.json({ ok: true, url: media(key) });
  }

  // titles are for the super admin only (the website is the only place they show)
  const TITLE_MAX = 120;
  // US order after the name: highest degree → licence → certifications → fellowships → courses
  // (the same lists as the editor in app.js); own abbreviations go last, in the order added
  const CREDENTIAL_ORDER = ['MD', 'DO', 'PhD', 'PharmD', 'DNP', 'MSN', 'MPH', 'MBA', 'BSN', 'RN', 'APRN', 'NP', 'CRNA', 'PA-C', 'NRP', 'AEMT', 'EMT',
    'FP-C', 'CCP-C', 'CFRN', 'CEN', 'CCRN', 'FACEP', 'FACS', 'FACC', 'ATLS', 'ACLS', 'PALS', 'PHTLS', 'TNCC', 'BLS'];
  function orderCredentials(text) {
    const seen = new Set(); const out = [];
    for (const part of String(text || '').split(',')) {
      const raw = part.trim(); if (!raw) continue;
      const code = CREDENTIAL_ORDER.find((c) => c.toLowerCase() === raw.toLowerCase()) || raw.slice(0, 15);
      if (seen.has(code.toLowerCase())) continue;
      seen.add(code.toLowerCase()); out.push(code);
    }
    const rank = (code) => { const i = CREDENTIAL_ORDER.indexOf(code); return i < 0 ? CREDENTIAL_ORDER.length : i; };
    return out.map((code, i) => [code, i]).sort((a, b) => (rank(a[0]) - rank(b[0])) || (a[1] - b[1])).map(([code]) => code).join(', ');
  }
  // a passed course in the intranet: its credential(s) after the name replace those of the lower
  // courses in the same track (`remove`); nothing is added when the person already holds a higher
  // one (`unlessAny`). Kept in US order, never twice. Returns { added, removed }.
  async function addCredentials(env, discordId, codes, byName, { remove = [], unlessAny = [] } = {}) {
    const row = await env.DB.prepare('SELECT title_before, title_after FROM person_titles WHERE discord_id = ?1').bind(String(discordId)).first();
    const before = row?.title_before || '';
    const current = row?.title_after || '';
    const lower = (list) => new Set(list.map((c) => String(c).trim().toLowerCase()).filter(Boolean));
    const had = lower(current.split(','));
    if ([...lower(unlessAny)].some((code) => had.has(code))) return { added: [], removed: [] };
    const drop = lower(remove);
    const kept = current.split(',').map((c) => c.trim()).filter((c) => c && !drop.has(c.toLowerCase()));
    const after = orderCredentials([...kept, ...codes].join(', ')).slice(0, TITLE_MAX);
    if (after === current) return { added: [], removed: [] };
    if (!before && !after) await env.DB.prepare('DELETE FROM person_titles WHERE discord_id = ?1').bind(String(discordId)).run();
    else await env.DB.prepare('INSERT INTO person_titles (discord_id, title_before, title_after, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(discord_id) DO UPDATE SET title_after = ?3, updated_at = ?4, updated_by_name = ?5')
      .bind(String(discordId), before, after, new Date().toISOString(), byName || null).run();
    return {
      added: codes.filter((code) => !had.has(code.toLowerCase())),
      removed: current.split(',').map((c) => c.trim()).filter((c) => c && drop.has(c.toLowerCase()) && !codes.some((x) => x.toLowerCase() === c.toLowerCase())),
    };
  }
  async function titlesApi(request, env, session, method) {
    if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Tituly upravuje jen super admin.' }, 403);
    if (method === 'GET') {
      const { results } = await env.DB.prepare('SELECT m.discord_id, m.tag, m.number, m.full_name, t.title_before, t.title_after FROM roster_members m LEFT JOIN person_titles t ON t.discord_id = m.discord_id WHERE m.active = 1 ORDER BY m.full_name COLLATE NOCASE').all();
      return h.json({ ok: true, people: (results || []).map((row) => ({ discordId: String(row.discord_id), callsign: row.tag ? `${row.tag}-${row.number}` : '', name: row.full_name, before: row.title_before || '', after: row.title_after || '' })) });
    }
    if (method !== 'POST') return h.json({ ok: false, error: 'Nepodporovaná metoda.' }, 405);
    const body = await request.json().catch(() => ({}));
    const discordId = String(body.discordId || '');
    const clean = (value) => String(value || '').replace(/[<>"]/g, '').replace(/\s+/g, ' ').trim().slice(0, TITLE_MAX);
    const before = clean(body.before).slice(0, 20); const after = orderCredentials(clean(body.after)).slice(0, TITLE_MAX);
    const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(discordId).first();
    if (!member) return h.json({ ok: false, error: 'Zaměstnanec nenalezen.' }, 404);
    if (!before && !after) await env.DB.prepare('DELETE FROM person_titles WHERE discord_id = ?1').bind(discordId).run();
    else await env.DB.prepare('INSERT INTO person_titles (discord_id, title_before, title_after, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(discord_id) DO UPDATE SET title_before = ?2, title_after = ?3, updated_at = ?4, updated_by_name = ?5')
      .bind(discordId, before, after, new Date().toISOString(), session.displayName || null).run();
    return h.json({ ok: true, before, after, display: titledName(member.full_name, before, after) });
  }

  async function saveLeader(request, env, session, method) {
    const input = await body(request);
    if (method === 'DELETE') {
      const row = await env.DB.prepare('SELECT * FROM public_leaders WHERE id = ?1').bind(String(input.id || '')).first();
      if (!row) return h.json({ ok: false, error: 'Nenalezeno.' }, 404);
      await env.DB.prepare('DELETE FROM public_leaders WHERE id = ?1').bind(row.id).run();
      if (row.photo_key && env.DEPT_FILES) await env.DEPT_FILES.delete(row.photo_key).catch(() => {});
      return h.json({ ok: true });
    }
    if (input.move && input.id) {
      const rows = await leaders(env);
      const i = rows.findIndex((r) => r.id === input.id); const j = i + (Number(input.move) < 0 ? -1 : 1);
      if (i < 0 || j < 0 || j >= rows.length) return h.json({ ok: true });
      [rows[i], rows[j]] = [rows[j], rows[i]];
      await env.DB.batch(rows.map((r, k) => env.DB.prepare('UPDATE public_leaders SET sort_order = ?2 WHERE id = ?1').bind(r.id, k)));
      return h.json({ ok: true });
    }
    const name = String(input.name || '').slice(0, 80).trim();
    const title = String(input.title || '').slice(0, 80).trim();
    if (!name || !title) return h.json({ ok: false, error: 'Vyplň jméno a funkci.' }, 400);
    const bio = String(input.bio || '').slice(0, 600).trim() || null;
    if (input.id) {
      await env.DB.prepare('UPDATE public_leaders SET name = ?2, title = ?3, bio = ?4 WHERE id = ?1').bind(String(input.id), name, title, bio).run();
      return h.json({ ok: true, id: input.id });
    }
    const id = crypto.randomUUID();
    const count = (await env.DB.prepare('SELECT COUNT(*) AS n FROM public_leaders').first())?.n || 0;
    await env.DB.prepare('INSERT INTO public_leaders (id, discord_id, name, title, bio, sort_order, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
      .bind(id, String(input.discordId || '') || null, name, title, bio, count, nowIso()).run();
    await h.logActivity(env, session, 'public.leader', `${name} — ${title}`, null);
    return h.json({ ok: true, id });
  }

  async function saveDepartment(request, env) {
    const input = await body(request);
    const id = String(input.id || '');
    if (!(await env.DB.prepare('SELECT 1 AS x FROM roster_departments WHERE id = ?1').bind(id).first())) return h.json({ ok: false, error: 'Oddělení nenalezeno.' }, 404);
    const nameCs = 'nameCs' in input ? (String(input.nameCs || '').replace(/\s+/g, ' ').trim().slice(0, 80) || null) : undefined;
    await env.DB.prepare(`INSERT INTO public_departments (department_id, visible, summary, name_cs, updated_at) VALUES (?1, ?2, ?3, ?5, ?4)
      ON CONFLICT(department_id) DO UPDATE SET visible = ?2, summary = ?3, name_cs = ${nameCs === undefined ? 'name_cs' : '?5'}, updated_at = ?4`)
      .bind(id, input.visible === false ? 0 : 1, cleanSummary(input.summary), nowIso(), nameCs ?? null).run();
    return h.json({ ok: true });
  }

  async function savePosition(request, env, session, method) {
    const input = await body(request);
    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM public_positions WHERE id = ?1').bind(String(input.id || '')).run();
      return h.json({ ok: true });
    }
    const title = String(input.title || '').slice(0, 100).trim();
    if (!title) return h.json({ ok: false, error: 'Vyplň název pozice.' }, 400);
    const description = String(input.description || '').slice(0, 1500).trim() || null;
    if (input.id) {
      await env.DB.prepare('UPDATE public_positions SET title = ?2, description = ?3, open = ?4 WHERE id = ?1').bind(String(input.id), title, description, input.open === false ? 0 : 1).run();
      return h.json({ ok: true });
    }
    const count = (await env.DB.prepare('SELECT COUNT(*) AS n FROM public_positions').first())?.n || 0;
    await env.DB.prepare('INSERT INTO public_positions (id, title, description, open, sort_order, created_at) VALUES (?1, ?2, ?3, 1, ?4, ?5)').bind(crypto.randomUUID(), title, description, count, nowIso()).run();
    await h.logActivity(env, session, 'public.position', title, null);
    return h.json({ ok: true });
  }

  async function listInbox(env, kind) {
    if (kind === 'applications') {
      const { results } = await env.DB.prepare("SELECT * FROM public_applications ORDER BY CASE WHEN status IN ('new', 'review', 'interview') THEN 0 ELSE 1 END, created_at DESC LIMIT 200").all();
      return h.json({
        ok: true, statuses: APPLICATION_STATUS,
        items: (results || []).map((r) => ({ id: r.id, code: r.code, position: r.position_title || '', name: r.name, age: r.age, discord: r.discord, discordId: r.discord_id || '', phone: r.phone || '', experience: r.experience || '', motivation: r.motivation, availability: r.availability || '', status: r.status, reply: r.reply || '', note: r.internal_note || '', createdAt: r.created_at, updatedAt: r.updated_at, updatedBy: r.updated_by_name || '',
          interviewAt: r.interview_at || '', interviewSlots: interviewSlotsOf(r), interviewBy: r.interview_by_name || '', interviewPlace: r.interview_place || '', interviewResponse: r.interview_response || '', interviewResponseNote: r.interview_response_note || '', interviewResponseAt: r.interview_response_at || '', dmStatus: r.dm_status || '' })),
      });
    }
    if (kind === 'complaints') {
      const { results } = await env.DB.prepare("SELECT c.*, m.full_name AS member_name FROM public_complaints c LEFT JOIN roster_members m ON m.discord_id = c.about_discord_id ORDER BY CASE WHEN c.status IN ('new', 'investigating') THEN 0 ELSE 1 END, c.created_at DESC LIMIT 200").all();
      return h.json({ ok: true, statuses: COMPLAINT_STATUS, items: (results || []).map((r) => ({ id: r.id, code: r.code, kind: r.kind, about: r.about_text || '', aboutDiscordId: r.about_discord_id || '', aboutMember: r.member_name || '', happenedOn: r.happened_on || '', body: r.body, author: r.author_name || '', contact: r.contact || '', status: r.status, reply: r.reply || '', note: r.internal_note || '', disciplineId: r.discipline_id || '', discordId: r.discord_id || '', dmStatus: r.dm_status || '', createdAt: r.created_at, updatedAt: r.updated_at, updatedBy: r.updated_by_name || '' })) });
    }
    const { results } = await env.DB.prepare("SELECT * FROM public_messages ORDER BY CASE WHEN status = 'new' THEN 0 ELSE 1 END, created_at DESC LIMIT 200").all();
    return h.json({ ok: true, statuses: { new: 'Nová', done: 'Vyřízená' }, items: (results || []).map((r) => ({ id: r.id, code: r.code || '', name: r.name, contact: r.contact, subject: r.subject, body: r.body, status: r.status, reply: r.reply || '', discordId: r.discord_id || '', dmStatus: r.dm_status || '', createdAt: r.created_at, updatedAt: r.handled_at || r.created_at, updatedBy: r.handled_by_name || '' })) });
  }

  async function updateInbox(request, env, session, kind) {
    const input = await body(request);
    const id = String(input.id || '');
    const at = nowIso();
    const who = session.displayName || null;
    if (kind === 'messages') {
      const message = await env.DB.prepare('SELECT * FROM public_messages WHERE id = ?1').bind(id).first();
      if (!message) return h.json({ ok: false, error: 'Nenalezeno.' }, 404);
      const done = input.status === 'done';
      const reply = input.reply !== undefined ? String(input.reply || '').slice(0, 2000).trim() || null : message.reply;
      await env.DB.prepare('UPDATE public_messages SET status = ?2, handled_by_name = ?3, handled_at = ?4, reply = ?5 WHERE id = ?1').bind(id, done ? 'done' : 'new', who, at, reply).run();
      const dm = input.sendDm ? await notifySender(env, message.discord_id, message.code, `Zpráva vedení „${message.subject}“`, done ? 'Vyřízena' : 'Přijata', reply) : null;
      if (dm) await env.DB.prepare('UPDATE public_messages SET dm_status = ?2 WHERE id = ?1').bind(id, dm.ok ? 'sent' : String(dm.error || 'nedoručeno').slice(0, 200)).run();
      return h.json({ ok: true, dm: dm ? { ok: dm.ok, error: dm.error || '' } : null });
    }
    const table = kind === 'applications' ? 'public_applications' : 'public_complaints';
    const statuses = kind === 'applications' ? APPLICATION_STATUS : COMPLAINT_STATUS;
    const row = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?1`).bind(id).first();
    if (!row) return h.json({ ok: false, error: 'Nenalezeno.' }, 404);
    const status = statuses[input.status] ? input.status : row.status;
    const reply = input.reply !== undefined ? String(input.reply || '').slice(0, 2000).trim() || null : row.reply;
    const note = input.note !== undefined ? String(input.note || '').slice(0, 2000).trim() || null : row.internal_note;
    let disciplineId = row.discipline_id || null;
    // a complaint about someone on the roster can become a disciplinary record in one click
    if (kind === 'complaints' && input.toDiscipline && row.kind === 'complaint' && !disciplineId) {
      const discordId = String(input.discordId || row.about_discord_id || '');
      const member = discordId ? await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(discordId).first() : null;
      if (!member) return h.json({ ok: false, error: 'Vyber zaměstnance, kterého se stížnost týká.' }, 400);
      const kindOf = ['note', 'reprimand', 'warning'].includes(input.toDiscipline) ? input.toDiscipline : 'note';
      disciplineId = crypto.randomUUID();
      await env.DB.prepare('INSERT INTO discipline_records (id, discord_id, member_name, kind, reason, created_by_id, created_by_name, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)')
        .bind(disciplineId, discordId, member.full_name, kindOf, `Stížnost z veřejného webu (${row.code}): ${String(row.body).slice(0, 1200)}`, session.sub, who, at).run();
      await env.DB.prepare('UPDATE public_complaints SET about_discord_id = ?2 WHERE id = ?1').bind(row.id, discordId).run();
    }
    let dm = null;
    if (kind === 'applications') {
      // up to 3 interview slots (Prague time); the applicant picks one
      const slots = [...new Set((Array.isArray(input.slots) ? input.slots : []).map(String).filter((slot) => MEETING_RE.test(slot)))].slice(0, 3);
      const interviewPlace = String(input.interviewPlace || '').trim().slice(0, 200) || null;
      const oldSlots = interviewSlotsOf(row);
      // an older application with one agreed time and no slots: unchanged form = keep it
      const legacy = !oldSlots.length && row.interview_at && slots.length === 1 && slots[0] === row.interview_at;
      const changed = !legacy && (JSON.stringify(slots) !== JSON.stringify(oldSlots) || interviewPlace !== (row.interview_place || null));
      if (changed && slots.some((slot) => pragueToIso(slot) <= nowIso())) return h.json({ ok: false, error: 'Termíny pohovoru musí být v budoucnu.' }, 400);
      if (status === 'interview' && input.sendDm && !slots.length) return h.json({ ok: false, error: 'Zadej aspoň jeden termín pohovoru.' }, 400);
      let current = row;
      if (changed) {
        await removeInterviewEvent(env, row);
        await env.DB.prepare(`UPDATE public_applications SET interview_slots = ?2, interview_place = ?3, interview_by_id = ?4, interview_by_name = ?5, interview_at = NULL, interview_event_id = NULL,
            interview_response = NULL, interview_response_note = NULL, interview_response_at = NULL WHERE id = ?1`)
          .bind(row.id, slots.length ? JSON.stringify(slots) : null, interviewPlace, slots.length ? String(session.sub) : null, slots.length ? who : null).run();
        current = { ...row, interview_slots: slots.length ? JSON.stringify(slots) : null, interview_place: interviewPlace, interview_at: null, interview_by_id: String(session.sub), interview_by_name: who };
      }
      if (input.sendDm) {
        if (!row.discord_id) return h.json({ ok: false, error: 'Přihláška nemá ověřené online ID — ozvi se uchazeči ručně.' }, 400);
        dm = await sendApplicationDm(env, { ...current, status, reply });
        await env.DB.prepare('UPDATE public_applications SET dm_status = ?2 WHERE id = ?1').bind(row.id, dm.ok ? 'sent' : String(dm.error || 'nedoručeno').slice(0, 200)).run();
      }
    }
    if (kind === 'complaints' && input.sendDm) {
      dm = await notifySender(env, row.discord_id, row.code, row.kind === 'praise' ? 'Vaše pochvala' : 'Vaše stížnost', statuses[status], reply);
      if (dm) await env.DB.prepare('UPDATE public_complaints SET dm_status = ?2 WHERE id = ?1').bind(row.id, dm.ok ? 'sent' : String(dm.error || 'nedoručeno').slice(0, 200)).run();
    }
    await env.DB.prepare(`UPDATE ${table} SET status = ?2, reply = ?3, internal_note = ?4, updated_at = ?5, updated_by_name = ?6${kind === 'complaints' ? ', discipline_id = ?7' : ''} WHERE id = ?1`)
      .bind(...[row.id, status, reply, note, at, who, ...(kind === 'complaints' ? [disciplineId] : [])]).run();
    await h.logActivity(env, session, `public.${kind}`, `${row.code}: ${statuses[status]}${dm ? (dm.ok ? ' · oznámení odesláno' : ' · oznámení nedoručeno') : ''}`, null);
    return h.json({ ok: true, dm: dm ? { ok: dm.ok, error: dm.error || '' } : null });
  }

  // ---------- notifications to the sender (only reach people on the notification server) ----------
  const statusLine = (env, code) => (code ? `\nID požadavku **${code}** · ${String(env.SITE_URL || '').trim().replace(/\/+$/, '')}/stav?kod=${encodeURIComponent(code)}` : '');
  async function notifySender(env, discordId, code, what, statusLabel, reply) {
    if (!/^\d{1,25}$/.test(String(discordId || ''))) return { ok: false, error: 'Odesílatel nebyl přihlášený online ID — stav uvidí jen podle ID požadavku.' };
    return h.sendDiscordDm(env, discordId, [`🏥 **${SITE_NAME}**`, `${what}: **${statusLabel}**`, reply ? `\n${reply}` : '', statusLine(env, code)].filter(Boolean).join('\n'));
  }

  // ---------- the bot's DM to an applicant ----------
  const INTERVIEW_OK = 'interview:ok:';
  const INTERVIEW_OTHER = 'interview:other:';
  const INTERVIEW_NOTE = 'interview:note:';
  async function sendApplicationDm(env, app) {
    const greeting = `Dobrý den, ${app.name},`;
    // a full letter (from a template, starting with a greeting) replaces the bot's own greeting; a short note is added under it
    const letter = /^(dobrý den|vážen)/i.test(String(app.reply || '').trim());
    const job = app.position_title ? ` na pozici **${app.position_title}**` : '';
    const slots = interviewSlotsOf(app);
    if (app.status === 'interview' && slots.length && !app.interview_at) {
      const numbers = ['1️⃣', '2️⃣', '3️⃣'];
      const text = [
        `🏥 **${SITE_NAME} — pozvánka na pohovor**`,
        letter ? `${app.reply}\n\n**Vyberte prosím jeden z termínů:**` : `${greeting} děkujeme za vaši přihlášku${job}. Rádi bychom vás pozvali na osobní pohovor. Vyberte prosím jeden z termínů:`,
        ...slots.map((slot, i) => `${numbers[i]} **${interviewWhen(slot)}**`),
        app.interview_place ? `📍 ${app.interview_place}` : '',
        app.reply && !letter ? `\n${app.reply}` : '',
        statusLine(env, app.code),
      ].filter(Boolean).join('\n');
      const buttons = [{ type: 1, components: [
        ...slots.map((slot, i) => ({ type: 2, style: 1, label: interviewWhen(slot).slice(0, 80), custom_id: `${INTERVIEW_PICK}${app.id}:${i}` })),
        { type: 2, style: 2, label: 'Nehodí se mi', custom_id: `${INTERVIEW_OTHER}${app.id}` },
      ] }];
      return h.sendDiscordDm(env, app.discord_id, text, buttons);
    }
    if (app.status === 'interview' && app.interview_at && app.interview_response === 'confirmed') {
      const text = [
        `🏥 **${SITE_NAME} — pohovor**`,
        `${greeting} termín vašeho pohovoru${job} je domluvený:`,
        `📅 **${interviewWhen(app.interview_at)}**${app.interview_place ? `\n📍 ${app.interview_place}` : ''}`,
        app.reply && !letter ? `\n${app.reply}` : '',
        statusLine(env, app.code),
      ].filter(Boolean).join('\n');
      return h.sendDiscordDm(env, app.discord_id, text);
    }
    if (app.status === 'interview' && app.interview_at) {
      const text = [
        `🏥 **${SITE_NAME} — pozvánka na pohovor**`,
        letter ? `${app.reply}\n\n**Termín:**` : `${greeting} děkujeme za vaši přihlášku${job}. Rádi bychom vás pozvali na osobní pohovor:`,
        `📅 **${interviewWhen(app.interview_at)}**${app.interview_place ? `\n📍 ${app.interview_place}` : ''}`,
        app.reply && !letter ? `\n${app.reply}` : '',
        '\nPotvrďte nám prosím termín tlačítkem níž, nebo si řekněte o jiný.',
        statusLine(env, app.code),
      ].filter(Boolean).join('\n');
      const buttons = [{ type: 1, components: [
        { type: 2, style: 3, label: 'Termín mi vyhovuje', emoji: { name: '✅' }, custom_id: `${INTERVIEW_OK}${app.id}` },
        { type: 2, style: 2, label: 'Potřebuji jiný termín', emoji: { name: '🔄' }, custom_id: `${INTERVIEW_OTHER}${app.id}` },
      ] }];
      return h.sendDiscordDm(env, app.discord_id, text, buttons);
    }
    const text = [
      `🏥 **${SITE_NAME} — vaše přihláška${job}**`,
      letter ? `Stav přihlášky: **${APPLICATION_STATUS[app.status] || app.status}**\n\n${app.reply}` : `${greeting} stav vaší přihlášky: **${APPLICATION_STATUS[app.status] || app.status}**.`,
      app.reply && !letter ? `\n${app.reply}` : '',
      statusLine(env, app.code),
    ].filter(Boolean).join('\n');
    return h.sendDiscordDm(env, app.discord_id, text);
  }

  // a click in that DM (Discord sends it to /discord/interactions)
  async function interviewInteraction(env, interaction) {
    const customId = String(interaction.data?.custom_id || '');
    const whisper = (content) => ({ type: 4, data: { content, flags: 64 } });
    const id = customId.replace(/^interview:(ok|other|note|pick):/, '').split(':')[0];
    const user = interaction.user || interaction.member?.user || {};
    const app = await env.DB.prepare('SELECT * FROM public_applications WHERE id = ?1').bind(id).first();
    if (!app || String(app.discord_id) !== String(user.id || '')) return whisper('Tahle pozvánka už neplatí.');
    const base0 = String(interaction.message?.content || '');
    const done = (line) => ({ type: 7, data: { content: `${base0}\n\n${line}`.slice(0, 2000), components: [], allowed_mentions: { parse: [] } } });
    // slots: pick one, or say none fits
    if (interviewSlotsOf(app).length && (customId.startsWith(INTERVIEW_PICK) || !app.interview_at)) {
      if (!interviewOpen(app)) return done(app.interview_at ? `✅ Termín pohovoru je domluvený: **${interviewWhen(app.interview_at)}**.` : 'Termíny už nejsou aktuální.');
      if (customId.startsWith(INTERVIEW_PICK)) {
        const result = await confirmInterviewSlot(env, app, Number(customId.split(':').pop()));
        return result.ok ? done(`✅ **Termín pohovoru je domluvený: ${interviewWhen(result.slot)}.** Těšíme se na vás.`) : whisper(result.error);
      }
      if (customId.startsWith(INTERVIEW_OTHER)) {
        return { type: 9, data: { custom_id: `${INTERVIEW_NOTE}${app.id}`, title: 'Žádný termín se mi nehodí', components: [{ type: 1, components: [
          { type: 4, custom_id: 'times', style: 2, label: 'Kdy byste mohli?', placeholder: 'např. čtvrtek po 19:00 nebo víkend odpoledne', min_length: 3, max_length: 300, required: true },
        ] }] } };
      }
      const result = await declineInterviewSlots(env, app, interaction.data?.components?.[0]?.components?.[0]?.value);
      return result.ok ? done('🔄 **Napsali jste, že se vám termíny nehodí.** Ozveme se s novými.') : whisper(result.error);
    }
    if (app.status !== 'interview' || !app.interview_at) return { type: 7, data: { components: [] } };
    const when = interviewWhen(app.interview_at);
    const base = String(interaction.message?.content || '');
    if (customId.startsWith(INTERVIEW_OTHER)) {
      return { type: 9, data: { custom_id: `${INTERVIEW_NOTE}${app.id}`, title: 'Jiný termín pohovoru', components: [{ type: 1, components: [
        { type: 4, custom_id: 'times', style: 2, label: 'Kdy byste mohli?', placeholder: 'např. čtvrtek po 19:00 nebo víkend odpoledne', min_length: 3, max_length: 300, required: true },
      ] }] } };
    }
    const at = nowIso();
    if (customId.startsWith(INTERVIEW_OK)) {
      await env.DB.prepare("UPDATE public_applications SET interview_response = 'confirmed', interview_response_note = NULL, interview_response_at = ?2 WHERE id = ?1").bind(app.id, at).run();
      await tellAdmins(env, 'public_application', `${app.name} potvrdil/a pohovor (${when}).`, 'admin/web/applications', `✅ **${app.name}** potvrdil/a termín pohovoru: ${when}`);
      return { type: 7, data: { content: `${base}\n\n✅ **Termín jste potvrdili.** Těšíme se na vás.`.slice(0, 2000), components: [], allowed_mentions: { parse: [] } } };
    }
    const times = String(interaction.data?.components?.[0]?.components?.[0]?.value || '').trim().slice(0, 300);
    if (!times) return whisper('Napište prosím, kdy byste mohli.');
    await env.DB.prepare("UPDATE public_applications SET interview_response = 'reschedule', interview_response_note = ?2, interview_response_at = ?3 WHERE id = ?1").bind(app.id, times, at).run();
    await tellAdmins(env, 'public_application', `${app.name} žádá o jiný termín pohovoru: ${times}`, 'admin/web/applications', `🔄 **${app.name}** potřebuje jiný termín pohovoru (místo ${when}): „${times}“`);
    return { type: 7, data: { content: `${base}\n\n🔄 **Požádali jste o jiný termín:** ${times}\nOzveme se vám s novým návrhem.`.slice(0, 2000), components: [], allowed_mentions: { parse: [] } } };
  }

  // only a super admin removes a sent application / complaint / message for good
  // (a disciplinary record made from a complaint stays — it is its own record)
  async function deleteInbox(request, env, session, kind) {
    if (!session.superAdmin) return h.json({ ok: false, error: 'Mazat může jen super admin.' }, 403);
    const table = { applications: 'public_applications', complaints: 'public_complaints', messages: 'public_messages' }[kind];
    const row = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?1`).bind(String((await body(request)).id || '')).first();
    if (!row) return h.json({ ok: false, error: 'Nenalezeno.' }, 404);
    if (kind === 'applications') await removeInterviewEvent(env, row);
    await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?1`).bind(row.id).run();
    const what = kind === 'applications' ? `přihláška ${row.name}` : kind === 'complaints' ? `${row.kind === 'praise' ? 'pochvala' : 'stížnost'}${row.about_text ? ` (${row.about_text})` : ''}` : `zpráva ${row.name}: ${row.subject}`;
    await h.logActivity(env, session, `public.${kind}_delete`, `${row.code || ''} ${what}`.trim(), null);
    return h.json({ ok: true });
  }

  async function adminRoute(request, env, session, url) {
    if (!url.pathname.startsWith('/api/admin/public')) return null;
    if (!h.isAdmin(session)) return deny();
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const p = url.pathname; const m = request.method;
    if (p === '/api/admin/public' && m === 'GET') return adminOverview(env);
    if (p === '/api/admin/public/settings' && m === 'POST') return saveSettings(request, env, session);
    if (p === '/api/admin/public/image' && m === 'POST') return uploadImage(request, env, session);
    if (p === '/api/admin/public/leaders' && ['POST', 'DELETE'].includes(m)) return saveLeader(request, env, session, m);
    if (p === '/api/admin/public/departments' && m === 'POST') return saveDepartment(request, env);
    if (p === '/api/admin/public/titles') return titlesApi(request, env, session, m);
    if (p === '/api/admin/public/positions' && ['POST', 'DELETE'].includes(m)) return savePosition(request, env, session, m);
    const inbox = p.match(/^\/api\/admin\/public\/(applications|complaints|messages)$/);
    if (inbox && m === 'GET') return listInbox(env, inbox[1]);
    if (inbox && m === 'POST') return updateInbox(request, env, session, inbox[1]);
    if (inbox && m === 'DELETE') return deleteInbox(request, env, session, inbox[1]);
    return h.json({ ok: false, error: 'Neznámá akce.' }, 404);
  }

  async function waitingCounts(env) {
    try {
      return await env.DB.prepare(`SELECT
        (SELECT COUNT(*) FROM public_applications WHERE status = 'new') AS applications,
        (SELECT COUNT(*) FROM public_complaints WHERE status = 'new') AS complaints,
        (SELECT COUNT(*) FROM public_messages WHERE status = 'new') AS messages`).first();
    } catch { return null; }
  }

  // ---------- Redaktoři: a Discord role that may write news ----------
  // The role and "articles need approval" live in bot_config; admins always
  // publish directly. An editor sees and edits only their own articles.
  async function newsConfig(env) {
    const { results } = await env.DB.prepare("SELECT key, value FROM bot_config WHERE key IN ('news_editor_role', 'news_editor_approval')").all().catch(() => ({ results: [] }));
    const map = Object.fromEntries((results || []).map((row) => [row.key, row.value]));
    return { role: String(map.news_editor_role || ''), approval: map.news_editor_approval !== '0' };
  }
  // The role lives on the notification server (with the Chief roles); the
  // login only sees the access server, so the web keeps its own list of
  // editors in step with whoever holds the role (on change + hourly).
  async function newsAccess(env, session) {
    const admin = h.isAdmin(session);
    const config = env.DB ? await newsConfig(env) : { role: '', approval: true };
    const listed = !admin && config.role && env.DB ? await env.DB.prepare('SELECT 1 AS x FROM news_editors WHERE discord_id = ?1').bind(String(session.sub)).first().catch(() => null) : null;
    const editor = admin || Boolean(listed);
    return { admin, editor, config, direct: admin || !config.approval };
  }
  // who holds the role on the notification server → news_editors
  async function syncNewsEditors(env) {
    const config = await newsConfig(env);
    if (!config.role) { await env.DB.prepare('DELETE FROM news_editors').run(); return { ok: true, holders: [] }; }
    const members = await h.fetchAllGuildMembers(env, await h.notifyGuild(env));
    if (members === null) return { ok: false };
    const holders = members.filter((member) => (member.roles || []).map(String).includes(config.role));
    const ids = new Set(holders.map((member) => String(member.user?.id || '')));
    const { results } = await env.DB.prepare('SELECT discord_id FROM news_editors').all();
    for (const row of results || []) if (!ids.has(String(row.discord_id))) await env.DB.prepare('DELETE FROM news_editors WHERE discord_id = ?1').bind(row.discord_id).run();
    for (const id of ids) if (id) await env.DB.prepare('INSERT OR IGNORE INTO news_editors (discord_id, added_at, added_by_name) VALUES (?1, ?2, ?3)').bind(id, nowIso(), 'Discord').run();
    return { ok: true, holders };
  }
  const isNewsEditor = async (env, session) => (await newsAccess(env, session)).editor;
  const newsView = (n, session) => ({
    id: n.id, slug: n.slug, title: n.title, perex: n.perex || '', body: n.body, category: n.category || '', published: Boolean(n.published), publishedAt: n.published_at,
    coverUrl: media(n.cover_key), coverPosition: n.cover_position === 'bottom' ? 'bottom' : 'top', authorId: n.created_by_id || '', authorName: n.created_by_name || '', mine: String(n.created_by_id || '') === String(session.sub),
    review: n.review_status || null, reviewNote: n.review_note || '', reviewedBy: n.reviewed_by_name || '', updatedAt: n.updated_at, createdAt: n.created_at,
  });

  async function newsroomRoute(request, env, session, url) {
    if (!url.pathname.startsWith('/api/newsroom')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const access = await newsAccess(env, session);
    if (!access.editor) return h.json({ ok: false, error: 'Aktuality píšou redaktoři a vedení.' }, 403);
    const p = url.pathname; const m = request.method;
    const own = (row) => access.admin || String(row.created_by_id || '') === String(session.sub);
    const load = (id) => env.DB.prepare('SELECT * FROM public_news WHERE id = ?1').bind(String(id || '')).first();

    if (p === '/api/newsroom' && m === 'GET') {
      const { results } = access.admin
        ? await env.DB.prepare("SELECT * FROM public_news ORDER BY CASE review_status WHEN 'pending' THEN 0 ELSE 1 END, COALESCE(published_at, created_at) DESC LIMIT 150").all()
        : await env.DB.prepare('SELECT * FROM public_news WHERE created_by_id = ?1 ORDER BY COALESCE(published_at, created_at) DESC LIMIT 100').bind(session.sub).all();
      return h.json({ ok: true, admin: access.admin, direct: access.direct, approval: access.config.approval, role: access.admin ? access.config.role : '', news: (results || []).map((n) => newsView(n, session)) });
    }
    if (p === '/api/newsroom/roles' && m === 'GET') {
      if (!access.admin) return h.json({ ok: false, error: 'Jen pro vedení.' }, 403);
      return h.json({ ok: true, roles: (await h.fetchGuildRoles(env, await h.notifyGuild(env))) || [] });
    }
    // the role itself: super admin (Nastavení → Discord); approval: leadership
    if (p === '/api/newsroom/settings' && m === 'POST') {
      if (!access.admin) return h.json({ ok: false, error: 'Redaktory nastavuje vedení.' }, 403);
      const input = await body(request);
      const changes = [];
      const roleChanged = 'role' in input;
      if (roleChanged) {
        if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Roli redaktorů vybírá super admin.' }, 403);
        const role = String(input.role || '').trim();
        if (role && !/^\d{5,25}$/.test(role)) return h.json({ ok: false, error: 'Neplatná role.' }, 400);
        changes.push(['news_editor_role', role]);
      }
      if ('approval' in input) changes.push(['news_editor_approval', input.approval === false ? '0' : '1']);
      const at = nowIso();
      for (const [key, value] of changes) {
        await env.DB.prepare('INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3, updated_by_name = ?4')
          .bind(key, value, at, session.displayName || null).run();
      }
      await h.logActivity(env, session, 'public.news.editors', changes.map(([key, value]) => `${key}=${value || '—'}`).join(', '), null);
      if (roleChanged) await syncNewsEditors(env).catch(() => null);
      return h.json({ ok: true });
    }
    // who has the role: leadership adds / removes people — the bot gives or
    // takes the Discord role (it takes effect at their next session refresh)
    if (p === '/api/newsroom/editors' && m === 'GET') {
      if (!access.admin) return h.json({ ok: false, error: 'Jen pro vedení.' }, 403);
      const role = access.config.role;
      const { results: roster } = await env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY tag ASC, number ASC').all();
      const label = (m) => `${m.tag}-${m.number} ${m.full_name}`;
      const byId = new Map((roster || []).map((m) => [String(m.discord_id), m]));
      if (!role) return h.json({ ok: true, role: '', editors: [], roster: (roster || []).map((m) => ({ id: String(m.discord_id), name: label(m) })) });
      const synced = await syncNewsEditors(env);
      if (!synced.ok) return h.json({ ok: false, error: 'Seznam lidí z oznamovacího serveru se nepodařilo načíst (bot nemá přístup ke členům serveru).' }, 502);
      const editors = synced.holders.map((member) => {
        const id = String(member.user?.id || '');
        const mine = byId.get(id);
        return { id, name: mine ? label(mine) : (member.nick || member.user?.global_name || member.user?.username || id), inRoster: Boolean(mine) };
      }).sort((a, b) => a.name.localeCompare(b.name, 'cs'));
      const taken = new Set(editors.map((editor) => editor.id));
      return h.json({ ok: true, role, editors, roster: (roster || []).filter((m) => !taken.has(String(m.discord_id))).map((m) => ({ id: String(m.discord_id), name: label(m) })) });
    }
    if (p === '/api/newsroom/editors' && m === 'POST') {
      if (!access.admin) return h.json({ ok: false, error: 'Redaktory přidává vedení.' }, 403);
      const role = access.config.role;
      if (!role) return h.json({ ok: false, error: 'Role redaktorů zatím není nastavená (Nastavení → Discord).' }, 400);
      const input = await body(request);
      const discordId = String(input.discordId || '').trim();
      if (!/^\d{1,25}$/.test(discordId)) return h.json({ ok: false, error: 'Vyber člověka.' }, 400);
      const add = input.add !== false;
      const result = await h.changeMemberRole(env, await h.notifyGuild(env), discordId, role, add);
      if (!result.ok) return h.json({ ok: false, error: result.error || 'Roli se nepodařilo změnit.' }, 502);
      if (add) await env.DB.prepare('INSERT OR IGNORE INTO news_editors (discord_id, added_at, added_by_name) VALUES (?1, ?2, ?3)').bind(discordId, nowIso(), session.displayName || null).run();
      else await env.DB.prepare('DELETE FROM news_editors WHERE discord_id = ?1').bind(discordId).run();
      await h.logActivity(env, session, add ? 'public.news.editor_add' : 'public.news.editor_remove', discordId, { discordId });
      await h.notify(env, discordId, 'public_news', add ? '📰 Jsi redaktor/ka aktualit na webu nemocnice — v menu najdeš „Aktuality na web“ (po obnovení stránky).' : '📰 Už nejsi redaktor/ka aktualit na webu nemocnice.', 'newsroom');
      return h.json({ ok: true });
    }
    if (p === '/api/newsroom' && m === 'POST') {
      const input = await body(request);
      const title = String(input.title || '').slice(0, 160).trim();
      const text = String(input.body || '').slice(0, 30000).trim();
      if (title.length < 3 || text.length < 10) return h.json({ ok: false, error: 'Vyplň nadpis a text článku.' }, 400);
      const perex = String(input.perex || '').slice(0, 300).trim() || null;
      const category = String(input.category || '').slice(0, 40).trim() || null;
      const publish = input.action === 'publish';
      const at = nowIso();
      // an editor's "publish" waits for leadership while approval is on
      const goesLive = publish && access.direct;
      const review = publish && !access.direct ? 'pending' : null;
      let row = input.id ? await load(input.id) : null;
      if (input.id && !row) return h.json({ ok: false, error: 'Článek nenalezen.' }, 404);
      if (row && !own(row)) return h.json({ ok: false, error: 'Upravovat můžeš jen svoje články.' }, 403);
      if (row) {
        await env.DB.prepare('UPDATE public_news SET title = ?2, perex = ?3, body = ?4, category = ?5, published = ?6, published_at = ?7, review_status = ?8, review_note = CASE WHEN ?8 IS NULL THEN review_note ELSE NULL END, updated_at = ?9 WHERE id = ?1')
          .bind(row.id, title, perex, text, category, goesLive ? 1 : 0, goesLive ? (row.published_at || at) : row.published_at, review, at).run();
      } else {
        let slug = slugify(title);
        if (await env.DB.prepare('SELECT 1 AS x FROM public_news WHERE slug = ?1').bind(slug).first()) slug = `${slug}-${crypto.randomUUID().slice(0, 4)}`;
        row = { id: crypto.randomUUID(), slug };
        await env.DB.prepare('INSERT INTO public_news (id, slug, title, perex, body, category, published, published_at, created_by_id, created_by_name, created_at, updated_at, review_status) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?11, ?12)')
          .bind(row.id, slug, title, perex, text, category, goesLive ? 1 : 0, goesLive ? at : null, session.sub, session.displayName || null, at, review).run();
      }
      await h.logActivity(env, session, goesLive ? 'public.news.publish' : review ? 'public.news.submit' : 'public.news.draft', title, { id: row.id });
      if (!access.admin && (review || goesLive)) {
        const admins = await h.adminDiscordIds(env);
        const text2 = review ? `📰 ${session.displayName || 'Redaktor'} poslal/a ke schválení článek „${title}“.` : `📰 ${session.displayName || 'Redaktor'} zveřejnil/a na webu článek „${title}“.`;
        for (const discordId of admins) await h.notify(env, discordId, 'public_news', text2, 'newsroom');
      }
      if (['top', 'bottom'].includes(input.coverPosition)) await env.DB.prepare('UPDATE public_news SET cover_position = ?2 WHERE id = ?1').bind(row.id, input.coverPosition).run();
      return h.json({ ok: true, id: row.id, slug: row.slug, published: goesLive, pending: Boolean(review) });
    }
    if (p === '/api/newsroom/review' && m === 'POST') {
      if (!access.admin) return h.json({ ok: false, error: 'Články schvaluje vedení.' }, 403);
      const input = await body(request);
      const row = await load(input.id);
      if (!row) return h.json({ ok: false, error: 'Článek nenalezen.' }, 404);
      const at = nowIso();
      if (input.decision === 'return') {
        const note = String(input.note || '').slice(0, 1000).trim();
        if (note.length < 3) return h.json({ ok: false, error: 'Napiš, co je potřeba upravit.' }, 400);
        await env.DB.prepare("UPDATE public_news SET published = 0, review_status = 'returned', review_note = ?2, reviewed_by_name = ?3, updated_at = ?4 WHERE id = ?1").bind(row.id, note, session.displayName || null, at).run();
        if (row.created_by_id) await h.notify(env, row.created_by_id, 'public_news', `📰 Vedení vrátilo tvůj článek „${row.title}“ k úpravě: ${note}`, 'newsroom');
      } else {
        await env.DB.prepare('UPDATE public_news SET published = 1, published_at = COALESCE(published_at, ?2), review_status = NULL, review_note = NULL, reviewed_by_name = ?3, updated_at = ?2 WHERE id = ?1').bind(row.id, at, session.displayName || null).run();
        if (row.created_by_id && String(row.created_by_id) !== String(session.sub)) await h.notify(env, row.created_by_id, 'public_news', `📰 Tvůj článek „${row.title}“ je schválený a na webu.`, 'newsroom');
      }
      await h.logActivity(env, session, input.decision === 'return' ? 'public.news.return' : 'public.news.approve', row.title, { id: row.id });
      return h.json({ ok: true });
    }
    if (p === '/api/newsroom/unpublish' && m === 'POST') {
      const input = await body(request);
      const row = await load(input.id);
      if (!row || !own(row)) return h.json({ ok: false, error: 'Článek nenalezen.' }, 404);
      await env.DB.prepare('UPDATE public_news SET published = 0, updated_at = ?2 WHERE id = ?1').bind(row.id, nowIso()).run();
      await h.logActivity(env, session, 'public.news.unpublish', row.title, { id: row.id });
      return h.json({ ok: true });
    }
    if (p === '/api/newsroom' && m === 'DELETE') {
      const input = await body(request);
      const row = await load(input.id);
      if (!row || !own(row)) return h.json({ ok: false, error: 'Článek nenalezen.' }, 404);
      if (row.published && !access.admin) return h.json({ ok: false, error: 'Zveřejněný článek smaže vedení. Můžeš ho stáhnout z webu.' }, 403);
      await env.DB.prepare('DELETE FROM public_news WHERE id = ?1').bind(row.id).run();
      if (row.cover_key && env.DEPT_FILES) await env.DEPT_FILES.delete(row.cover_key).catch(() => {});
      await h.logActivity(env, session, 'public.news.delete', row.title, null);
      return h.json({ ok: true });
    }
    if (p === '/api/newsroom/cover' && m === 'POST') {
      if (!env.DEPT_FILES) return h.json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
      let form;
      try { form = await request.formData(); } catch { return h.json({ ok: false, error: 'Neplatný požadavek.' }, 400); }
      const row = await load(form.get('id'));
      if (!row || !own(row)) return h.json({ ok: false, error: 'Článek nenalezen.' }, 404);
      const file = form.get('file');
      if (!(file instanceof File)) return h.json({ ok: false, error: 'Chybí fotka.' }, 400);
      if (!IMAGE_TYPES.has(file.type)) return h.json({ ok: false, error: 'Povolené jsou jen fotky PNG, JPEG nebo WEBP.' }, 400);
      if (file.size > IMAGE_MAX_BYTES) return h.json({ ok: false, error: 'Fotka je moc velká (max 5 MB).' }, 400);
      const key = `${MEDIA_PREFIX}news/${crypto.randomUUID()}`;
      await env.DEPT_FILES.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
      await env.DB.prepare('UPDATE public_news SET cover_key = ?2, updated_at = ?3 WHERE id = ?1').bind(row.id, key, nowIso()).run();
      if (row.cover_key) await env.DEPT_FILES.delete(row.cover_key).catch(() => {});
      return h.json({ ok: true, url: media(key) });
    }
    if (p === '/api/newsroom/cover' && m === 'DELETE') {
      const input = await body(request);
      const row = await load(input.id);
      if (!row || !own(row)) return h.json({ ok: false, error: 'Článek nenalezen.' }, 404);
      await env.DB.prepare('UPDATE public_news SET cover_key = NULL, updated_at = ?2 WHERE id = ?1').bind(row.id, nowIso()).run();
      if (row.cover_key && env.DEPT_FILES) await env.DEPT_FILES.delete(row.cover_key).catch(() => {});
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  // a page outside this module (the contract page) in the website's look
  async function shell(env, { title, body, status = 200, head = '' }) {
    const response = privateRespond(page(env, await loadSettings(env), { title, path: '', body, head }), status);
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return response;
  }

  return { route, addCredentials, isPublic, newsroomRoute, isNewsEditor, syncNewsEditors, shell, idIcon: ID_ICON, assetVersion: () => (ASSET_VERSION ||= Date.now().toString(36)), adminRoute, departmentRoute, waitingCounts, markdown, interviewInteraction, meetingInteraction, guardForm, protectFields, randomCode, pragueToIso, optionalLogin, requestIdBox, readForm };
}

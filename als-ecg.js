/* Kurz ALS — křivky jako na monitoru (LIFEPAK): EKG pásek, 12svodové EKG a
   kapnografie. Všechno se kreslí ze vzorce (žádné obrázky): každý stah je
   součet Gaussových vln (P, Q, R, S, T) s vlastní morfologií, rytmus určuje,
   kdy stahy přijdou, a některé rytmy mají vlastní podklad (fibrilace, flutter).
   25 mm/s, 10 mm/mV — jako papír i obrazovka monitoru.
   window.ALS_ECG.strip(key, opts) / .twelve(pattern) / .capno(shape) → SVG text
   window.ALS_ECG.RHYTHMS / TWELVE / CAPNO — názvy pro legendu */
(function () {
  'use strict';

  const FS = 250; // vzorků za sekundu
  const PX = 4; // pixelů na milimetr
  // pseudonáhoda se semínkem: stejný rytmus se vždy nakreslí stejně
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = (text) => [...String(text)].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) >>> 0;
  const g = (t, mu, sigma, amp) => amp * Math.exp(-((t - mu) ** 2) / (2 * sigma * sigma));
  const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

  // ---------- jeden stah ----------
  // m: p (amplituda P, 0 = žádná), pr (s), qrs (šířka, s), q, r, s, rp (R´), st (mV), t, tw (šířka T), qt, delta, spike, u
  const BASE = { p: 0.15, pr: 0.16, qrs: 0.08, q: -0.08, r: 1.0, s: -0.25, rp: 0, st: 0, t: 0.3, tw: 0.045, qt: 0.38, delta: 0, spike: 0, u: 0, notch: 0 };
  function beat(t, m) {
    const w = m.qrs / 0.08;
    let y = 0;
    if (m.p) y += g(t, -m.pr + 0.045, 0.022, m.p);
    if (m.spike) y += g(t, -0.012, 0.0025, m.spike); // hrot kardiostimulátoru
    if (m.delta) y += g(t, 0.0, 0.028, m.delta); // pozvolný náběh R (WPW)
    y += g(t, 0.012 * w, 0.008 * w, m.q);
    y += g(t, 0.035 * w, 0.011 * w, m.r);
    if (m.notch) y += g(t, 0.06 * w, 0.012 * w, m.notch); // zářez (LBBB)
    y += g(t, 0.065 * w, 0.011 * w, m.s);
    if (m.rp) y += g(t, 0.095 * w, 0.012 * w, m.rp);
    // ST: od konce QRS k začátku T posunutá linie
    const j = 0.085 * w;
    const tPeak = m.qt - 0.09;
    if (m.st) y += m.st * smooth((t - j + 0.01) / 0.02) * (1 - smooth((t - tPeak) / (m.tw * 2.2)));
    y += g(t, tPeak, m.tw, m.t);
    if (m.u) y += g(t, m.qt + 0.06, 0.035, m.u);
    return y;
  }

  // ---------- rytmy ----------
  // každý rytmus vrací seznam stahů [{at, m}] a volitelně podklad base(t)
  const morph = (extra) => ({ ...BASE, ...extra });
  const WIDE = { qrs: 0.16, q: 0, r: 1.3, s: -0.5, t: -0.45, tw: 0.07, qt: 0.46, p: 0 };
  function regular(rate, m, seconds, start = 0.25) {
    const out = [];
    for (let at = start; at < seconds + 1; at += 60 / rate) out.push({ at, m });
    return out;
  }
  const RHYTHMS = {
    nsr: { label: 'Sinusový rytmus', build: (s) => ({ beats: regular(75, morph({}), s) }) },
    sbrady: { label: 'Sinusová bradykardie', build: (s) => ({ beats: regular(44, morph({}), s) }) },
    stach: { label: 'Sinusová tachykardie', build: (s) => ({ beats: regular(125, morph({ qt: 0.32, tw: 0.035 }), s) }) },
    sarr: { label: 'Sinusová arytmie', build: (s) => { const out = []; let at = 0.2; let i = 0; while (at < s + 1) { out.push({ at, m: morph({}) }); at += 0.85 + 0.25 * Math.sin(i++ / 1.4); } return { beats: out }; } },
    afib: { label: 'Fibrilace síní', build: (s, r) => { const out = []; let at = 0.2; while (at < s + 1) { out.push({ at, m: morph({ p: 0 }) }); at += 0.42 + r() * 0.55; } const ph = [r() * 6, r() * 6, r() * 6]; return { beats: out, base: (t) => 0.035 * Math.sin(2 * Math.PI * 5.3 * t + ph[0]) + 0.025 * Math.sin(2 * Math.PI * 7.1 * t + ph[1]) + 0.02 * Math.sin(2 * Math.PI * 9.7 * t + ph[2]) }; } },
    aflutter: { label: 'Flutter síní (4:1)', build: (s) => ({ beats: regular(75, morph({ p: 0 }), s, 0.33), base: (t) => { const x = (t * 5) % 1; return 0.26 * (x < 0.75 ? -x / 0.75 : (x - 1) / 0.25) + 0.13; } }) },
    aflutter2: { label: 'Flutter síní (2:1)', build: (s) => ({ beats: regular(150, morph({ p: 0, qt: 0.3, tw: 0.03 }), s, 0.33), base: (t) => { const x = (t * 5) % 1; return 0.26 * (x < 0.75 ? -x / 0.75 : (x - 1) / 0.25) + 0.13; } }) },
    mat: { label: 'Multifokální síňová tachykardie', build: (s, r) => { const out = []; let at = 0.2; while (at < s + 1) { out.push({ at, m: morph({ p: [0.15, -0.1, 0.25, 0.08][Math.floor(r() * 4)], pr: 0.12 + r() * 0.1, qt: 0.32 }) }); at += 0.42 + r() * 0.25; } return { beats: out }; } },
    pac: { label: 'Síňová extrasystola (PAC)', build: (s) => { const out = []; let at = 0.2; let i = 0; while (at < s + 1) { const early = i % 4 === 2; out.push({ at, m: morph(early ? { p: -0.1, pr: 0.13 } : {}) }); at += early ? 0.95 : i % 4 === 1 ? 0.55 : 0.8; i++; } return { beats: out }; } },
    svt: { label: 'Supraventrikulární tachykardie (SVT)', build: (s) => ({ beats: regular(190, morph({ p: 0, qt: 0.26, tw: 0.028, t: 0.22 }), s) }) },
    jxn: { label: 'Junkční rytmus', build: (s) => ({ beats: regular(50, morph({ p: -0.1, pr: 0.06 }), s) }) },
    pvc: { label: 'Komorové extrasystoly (PVC)', build: (s) => { const out = []; let at = 0.2; let i = 0; while (at < s + 1) { const v = i % 4 === 2; out.push({ at, m: v ? morph(WIDE) : morph({}) }); at += v ? 1.1 : i % 4 === 1 ? 0.5 : 0.8; i++; } return { beats: out }; } },
    bigeminy: { label: 'Komorová bigeminie', build: (s) => { const out = []; let at = 0.2; let i = 0; while (at < s + 1) { const v = i % 2 === 1; out.push({ at, m: v ? morph(WIDE) : morph({}) }); at += v ? 1.05 : 0.55; i++; } return { beats: out }; } },
    idio: { label: 'Idioventrikulární rytmus', build: (s) => ({ beats: regular(32, morph(WIDE), s) }) },
    aivr: { label: 'Akcelerovaný idioventrikulární rytmus (AIVR)', build: (s) => ({ beats: regular(75, morph(WIDE), s) }) },
    vt: { label: 'Komorová tachykardie (monomorfní)', build: (s) => ({ beats: regular(175, morph({ ...WIDE, r: 1.5, s: -0.3, t: -0.6, qt: 0.32, tw: 0.05 }), s, 0.1) }) },
    torsades: { label: 'Torsades de pointes', build: () => ({ beats: [], base: (t) => (0.35 + 1.1 * Math.abs(Math.sin(Math.PI * t / 2.2))) * Math.sin(2 * Math.PI * 4.2 * t) }) },
    vf: { label: 'Fibrilace komor (hrubá)', build: (s, r) => { const ph = Array.from({ length: 4 }, () => r() * 6); return { beats: [], base: (t) => (0.55 + 0.25 * Math.sin(t * 1.3 + ph[0])) * (0.6 * Math.sin(2 * Math.PI * 4.7 * t + ph[1]) + 0.3 * Math.sin(2 * Math.PI * 6.9 * t + ph[2]) + 0.2 * Math.sin(2 * Math.PI * 3.1 * t + ph[3])) }; } },
    vffine: { label: 'Fibrilace komor (jemná)', build: (s, r) => { const ph = Array.from({ length: 3 }, () => r() * 6); return { beats: [], base: (t) => 0.12 * (Math.sin(2 * Math.PI * 5.5 * t + ph[0]) + 0.6 * Math.sin(2 * Math.PI * 8.2 * t + ph[1]) + 0.4 * Math.sin(2 * Math.PI * 3.7 * t + ph[2])) }; } },
    asystole: { label: 'Asystolie', build: () => ({ beats: [], base: (t) => 0.025 * Math.sin(2 * Math.PI * 0.3 * t) + 0.008 * Math.sin(2 * Math.PI * 2.1 * t) }) },
    pwave: { label: 'Asystolie s P vlnami (komorová zástava)', build: (s) => ({ beats: regular(55, morph({ q: 0, r: 0, s: 0, t: 0 }), s) }) },
    pea: { label: 'PEA – organizovaný rytmus bez pulzu', build: (s) => ({ beats: regular(55, morph({ qrs: 0.12, r: 0.6, t: 0.15 }), s) }) },
    avb1: { label: 'AV blokáda I. stupně', build: (s) => ({ beats: regular(68, morph({ pr: 0.32 }), s, 0.4) }) },
    avb2i: { label: 'AV blokáda II. stupně – Wenckebach (Mobitz I)', build: (s) => { const out = []; let at = 0.4; let i = 0; const prs = [0.16, 0.24, 0.3]; while (at < s + 1) { const k = i % 4; out.push({ at, m: k === 3 ? morph({ q: 0, r: 0, s: 0, t: 0, pr: 0.16 }) : morph({ pr: prs[k] }) }); at += 0.78 + (k < 3 ? prs[(k + 1) % 3] - prs[k] : 0) * 0; i++; } return { beats: out }; } },
    avb2ii: { label: 'AV blokáda II. stupně – Mobitz II', build: (s) => { const out = []; let at = 0.4; let i = 0; while (at < s + 1) { const drop = i % 3 === 2; out.push({ at, m: drop ? morph({ q: 0, r: 0, s: 0, t: 0, pr: 0.18 }) : morph({ pr: 0.18, qrs: 0.12 }) }); at += 0.78; i++; } return { beats: out }; } },
    avb3: { label: 'AV blokáda III. stupně (kompletní)', build: (s) => { const p = []; for (let at = 0.1; at < s + 1; at += 0.72) p.push({ at, m: morph({ q: 0, r: 0, s: 0, t: 0, pr: 0.0001 }) }); return { beats: [...p, ...regular(36, morph(WIDE), s, 0.55)] }; } },
    paced: { label: 'Rytmus kardiostimulátoru', build: (s) => ({ beats: regular(70, morph({ ...WIDE, spike: 1.6 }), s) }) },
    pacefail: { label: 'Selhání stimulace (spike bez odpovědi)', build: (s) => { const out = []; let at = 0.2; let i = 0; while (at < s + 1) { out.push({ at, m: i % 3 === 2 ? morph({ p: 0, q: 0, r: 0, s: 0, t: 0, spike: 1.6 }) : morph({ ...WIDE, spike: 1.6 }) }); at += 60 / 70; i++; } return { beats: out }; } },
    wpw: { label: 'WPW – preexcitace (delta vlna)', build: (s) => ({ beats: regular(72, morph({ pr: 0.1, delta: 0.35, qrs: 0.12, t: 0.2 }), s) }) },
    hyperk: { label: 'Hyperkalémie', build: (s) => ({ beats: regular(70, morph({ p: 0.04, qrs: 0.14, t: 0.95, tw: 0.03, qt: 0.36 }), s) }) },
    longqt: { label: 'Prodloužený interval QT', build: (s) => ({ beats: regular(62, morph({ qt: 0.58, tw: 0.06, u: 0.05 }), s) }) },
    stemi: { label: 'Elevace ST (svod II, spodní STEMI)', build: (s) => ({ beats: regular(85, morph({ st: 0.3, t: 0.45, tw: 0.06 }), s) }) },
    artifact: { label: 'Artefakt (pohyb / třes)', build: (s, r) => ({ beats: regular(80, morph({}), s), base: (t) => 0.12 * Math.sin(2 * Math.PI * 7.5 * t) * (0.5 + 0.5 * Math.sin(t * 2)) + (r() - 0.5) * 0.12 }) },
  };

  function sample(key, seconds) {
    const def = RHYTHMS[key] || RHYTHMS.nsr;
    const r = rng(hash(key));
    const { beats, base } = def.build(seconds, r);
    const n = Math.round(seconds * FS);
    const ys = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const t = i / FS;
      let y = base ? base(t) : 0;
      for (const b of beats) { const dt = t - b.at; if (dt > -0.4 && dt < 0.8) y += beat(dt, b.m); }
      ys[i] = y;
    }
    return ys;
  }

  // ---------- kreslení ----------
  const COLORS = { bg: '#04100b', minor: '#0f2a1d', major: '#1a4630', ecg: '#3dff8b', capno: '#ffd23f', text: '#cfe8da', dim: '#7fa08d' };
  function grid(w, h) {
    const minor = []; const major = [];
    for (let x = 0; x <= w; x += PX) (x % (PX * 5) === 0 ? major : minor).push(`M${x} 0V${h}`);
    for (let y = 0; y <= h; y += PX) (y % (PX * 5) === 0 ? major : minor).push(`M0 ${y}H${w}`);
    return `<path d="${minor.join('')}" stroke="${COLORS.minor}" stroke-width="0.6"/><path d="${major.join('')}" stroke="${COLORS.major}" stroke-width="1"/>`;
  }
  function path(ys, x0, mid, width, scale = 10 * PX) {
    const step = width / ys.length;
    let d = '';
    for (let i = 0; i < ys.length; i += 1) d += `${i ? 'L' : 'M'}${(x0 + i * step).toFixed(1)} ${(mid - ys[i] * scale).toFixed(1)}`;
    return d;
  }
  const esc = (text) => String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

  function strip(key, opts = {}) {
    const seconds = opts.seconds || 6;
    const w = Math.round(seconds * 25 * PX); const h = 40 * PX;
    const ys = sample(key, seconds);
    const label = opts.label || (RHYTHMS[key] || RHYTHMS.nsr).label;
    const hr = opts.hr ? `<text x="${w - 8}" y="18" fill="${COLORS.ecg}" font-size="16" font-weight="700" text-anchor="end">HR ${esc(opts.hr)}</text>` : '';
    return `<svg class="als-strip" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`EKG: ${label}`)}" preserveAspectRatio="xMidYMid meet">
      <rect width="${w}" height="${h}" fill="${COLORS.bg}"/>${grid(w, h)}
      <path d="${path(ys, 0, h * 0.58, w)}" fill="none" stroke="${COLORS.ecg}" stroke-width="1.8" stroke-linejoin="round"/>
      <text x="8" y="18" fill="${COLORS.text}" font-size="13" font-family="ui-monospace,Menlo,monospace">${esc(opts.lead || 'II')}  ×1  25 mm/s</text>${hr}
    </svg>`;
  }

  // ---------- 12svodové EKG ----------
  const LEADS = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
  const NORMAL = {
    I: { p: 0.1, r: 0.8, s: -0.1, t: 0.25 }, II: { p: 0.15, r: 1.1, s: -0.2, t: 0.3 }, III: { p: 0.05, r: 0.5, s: -0.2, t: 0.1 },
    aVR: { p: -0.1, q: 0, r: 0.15, s: -0.75, t: -0.25 }, aVL: { p: 0.05, r: 0.5, s: -0.3, t: 0.12 }, aVF: { p: 0.1, r: 0.8, s: -0.2, t: 0.2 },
    V1: { p: 0.08, q: 0, r: 0.2, s: -1.0, t: 0.1 }, V2: { q: 0, r: 0.4, s: -1.2, t: 0.4 }, V3: { r: 0.7, s: -0.8, t: 0.45 },
    V4: { r: 1.2, s: -0.4, t: 0.4 }, V5: { r: 1.1, s: -0.2, t: 0.3 }, V6: { r: 0.9, s: -0.1, t: 0.25 },
  };
  const each = (leads, extra) => Object.fromEntries(leads.map((lead) => [lead, extra]));
  const TWELVE = {
    normal: { label: 'Normální 12svodové EKG', leads: {} },
    anterior: { label: 'STEMI přední stěny (V1–V4)', leads: { ...each(['V1', 'V2', 'V3', 'V4'], { st: 0.35, t: 0.6, tw: 0.06 }), ...each(['II', 'III', 'aVF'], { st: -0.1 }) } },
    anterolateral: { label: 'STEMI anterolaterální (V1–V6, I, aVL)', leads: { ...each(['V2', 'V3', 'V4', 'V5', 'V6', 'I', 'aVL'], { st: 0.3, t: 0.55, tw: 0.06 }), ...each(['III', 'aVF'], { st: -0.15 }) } },
    inferior: { label: 'STEMI spodní stěny (II, III, aVF)', leads: { ...each(['II', 'III', 'aVF'], { st: 0.3, t: 0.5, tw: 0.06 }), ...each(['I', 'aVL'], { st: -0.18, t: -0.1 }) } },
    lateral: { label: 'STEMI boční stěny (I, aVL, V5, V6)', leads: { ...each(['I', 'aVL', 'V5', 'V6'], { st: 0.25, t: 0.45 }), ...each(['III', 'aVF'], { st: -0.15 }) } },
    posterior: { label: 'Zadní STEMI (deprese ST V1–V3, vysoké R)', leads: { ...each(['V1', 'V2', 'V3'], { st: -0.25, r: 0.9, s: -0.3, t: 0.35 }) } },
    lbbb: { label: 'Blokáda levého Tawarova raménka (LBBB)', leads: { ...each(['I', 'aVL', 'V5', 'V6'], { qrs: 0.15, q: 0, r: 1.1, notch: 0.4, s: 0, st: -0.12, t: -0.3, tw: 0.07, qt: 0.46 }), ...each(['V1', 'V2', 'V3'], { qrs: 0.15, r: 0.1, s: -1.5, st: 0.2, t: 0.4, tw: 0.07, qt: 0.46 }), ...each(['II', 'III', 'aVF', 'aVR', 'V4'], { qrs: 0.14, qt: 0.45 }) } },
    rbbb: { label: 'Blokáda pravého Tawarova raménka (RBBB)', leads: { V1: { qrs: 0.13, r: 0.3, s: -0.3, rp: 0.8, t: -0.2 }, V2: { qrs: 0.13, r: 0.4, s: -0.6, rp: 0.6, t: -0.1 }, ...each(['I', 'V5', 'V6'], { qrs: 0.13, s: -0.5 }) } },
    hyperk: { label: 'Hyperkalémie (hrotnaté T, široké QRS)', leads: Object.fromEntries(LEADS.map((lead) => [lead, { p: 0.03, qrs: 0.13, t: lead === 'aVR' ? -0.6 : 0.9, tw: 0.03, qt: 0.36 }])) },
    pericarditis: { label: 'Perikarditida (difuzní elevace ST, deprese PR)', leads: { ...each(['I', 'II', 'aVF', 'aVL', 'V2', 'V3', 'V4', 'V5', 'V6'], { st: 0.18, t: 0.4 }), aVR: { st: -0.15, t: -0.25 } } },
    wellens: { label: 'Wellensův syndrom (bifázické/hluboké T ve V2–V3)', leads: { V2: { t: -0.45, tw: 0.06 }, V3: { t: -0.5, tw: 0.06 }, V4: { t: -0.25 } } },
    dewinter: { label: 'De Winterův obraz (vzestupná deprese ST + vysoké T)', leads: { ...each(['V2', 'V3', 'V4'], { st: -0.18, t: 0.9, tw: 0.05 }), aVR: { st: 0.1 } } },
    avr: { label: 'Elevace ST v aVR s difuzní depresí (ischemie kmene / 3 tepen)', leads: { aVR: { st: 0.2 }, V1: { st: 0.1 }, ...each(['I', 'II', 'aVF', 'V4', 'V5', 'V6'], { st: -0.2, t: 0.1 }) } },
    wpw: { label: 'WPW (krátké PR, delta vlna)', leads: Object.fromEntries(LEADS.map((lead) => [lead, { pr: 0.1, delta: lead === 'aVR' ? -0.3 : 0.3, qrs: 0.12 }])) },
    brugada: { label: 'Brugadův obraz (klenutá elevace ST ve V1–V2)', leads: { V1: { st: 0.35, t: -0.3, rp: 0.3 }, V2: { st: 0.3, t: -0.2, rp: 0.2 } } },
    tca: { label: 'Otrava tricyklickými antidepresivy (široké QRS, R v aVR)', leads: { ...Object.fromEntries(LEADS.map((lead) => [lead, { qrs: 0.14 }])), aVR: { qrs: 0.14, r: 0.6, s: -0.4 }, I: { qrs: 0.14, s: -0.5 } } },
  };
  function twelve(key, opts = {}) {
    const def = TWELVE[key] || TWELVE.normal;
    const cell = 2.5; const cw = Math.round(cell * 25 * PX); const ch = 30 * PX;
    const order = [['I', 'aVR', 'V1', 'V4'], ['II', 'aVL', 'V2', 'V5'], ['III', 'aVF', 'V3', 'V6']];
    const rate = opts.rate || 80;
    const w = cw * 4; const rhythmH = 30 * PX; const h = ch * 3 + rhythmH;
    let paths = '';
    let labels = '';
    order.forEach((row, ri) => row.forEach((lead, ci) => {
      const m = morph({ ...NORMAL[lead], ...(def.leads[lead] || {}) });
      const n = Math.round(cell * FS); const ys = new Float32Array(n);
      for (let i = 0; i < n; i += 1) { const t = i / FS; for (let at = 0.35; at < cell + 1; at += 60 / rate) { const dt = t - at; if (dt > -0.4 && dt < 0.8) ys[i] += beat(dt, m); } }
      paths += `<path d="${path(ys, ci * cw, ri * ch + ch * 0.55, cw)}" fill="none" stroke="${COLORS.ecg}" stroke-width="1.4"/>`;
      labels += `<text x="${ci * cw + 6}" y="${ri * ch + 16}" fill="${COLORS.text}" font-size="13" font-family="ui-monospace,Menlo,monospace">${lead}</text>`;
      if (ci) paths += `<path d="M${ci * cw} ${ri * ch + ch * 0.35}V${ri * ch + ch * 0.75}" stroke="${COLORS.dim}" stroke-width="1"/>`;
    }));
    // spodní rytmický pásek (II)
    const mII = morph({ ...NORMAL.II, ...(def.leads.II || {}) });
    const n = Math.round(10 * FS); const ys = new Float32Array(n);
    for (let i = 0; i < n; i += 1) { const t = i / FS; for (let at = 0.35; at < 11; at += 60 / rate) { const dt = t - at; if (dt > -0.4 && dt < 0.8) ys[i] += beat(dt, mII); } }
    paths += `<path d="${path(ys, 0, ch * 3 + rhythmH * 0.55, w)}" fill="none" stroke="${COLORS.ecg}" stroke-width="1.4"/>`;
    labels += `<text x="6" y="${ch * 3 + 16}" fill="${COLORS.text}" font-size="13" font-family="ui-monospace,Menlo,monospace">II</text>`;
    return `<svg class="als-strip als-twelve" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`12svodové EKG: ${def.label}`)}" preserveAspectRatio="xMidYMid meet">
      <rect width="${w}" height="${h}" fill="${COLORS.bg}"/>${grid(w, h)}${paths}${labels}</svg>`;
  }

  // ---------- kapnografie ----------
  // shape: normal, hyper, hypo, shark, esophageal, cpr, rosc, rebreath, cleft, dislodged, apnea, kussmaul
  const CAPNO = {
    normal: { label: 'Normální kapnogram (EtCO₂ 35–45 mmHg)' }, hyper: { label: 'Hyperventilace (nízké EtCO₂, rychlé dýchání)' }, hypo: { label: 'Hypoventilace (vysoké EtCO₂, pomalé dýchání)' },
    shark: { label: 'Bronchospasmus – „žraločí ploutev“' }, esophageal: { label: 'Intubace do jícnu – žádná křivka' }, cpr: { label: 'Během KPR (EtCO₂ 10–20 mmHg)' },
    rosc: { label: 'ROSC – náhlý vzestup EtCO₂ během KPR' }, rebreath: { label: 'Zpětné vdechování CO₂ (zvýšená základní linie)' }, cleft: { label: 'Zářez v plató – pacient „bojuje“ s ventilátorem' },
    dislodged: { label: 'Dislokace kanyly – křivka náhle mizí' }, apnea: { label: 'Apnoe – křivka zmizí po posledním dechu' }, kussmaul: { label: 'Kussmaulovo dýchání (DKA) – nízké EtCO₂, hluboké rychlé dechy' },
  };
  function capnoSample(shape, seconds) {
    const n = Math.round(seconds * FS / 5); const fs = FS / 5; const ys = new Float32Array(n);
    const conf = { normal: [12, 38], hyper: [30, 24], hypo: [6, 58], shark: [14, 40], esophageal: [12, 0], cpr: [10, 15], rosc: [10, 15], rebreath: [12, 42], cleft: [14, 38], dislodged: [14, 38], apnea: [12, 38], kussmaul: [30, 18] }[shape] || [12, 38];
    const [rr, et] = conf; const period = 60 / rr;
    for (let i = 0; i < n; i += 1) {
      const t = i / fs; const ph = (t % period) / period;
      let peak = et;
      if (shape === 'rosc' && t > seconds * 0.55) peak = 44;
      if ((shape === 'dislodged' && t > seconds * 0.5) || (shape === 'apnea' && t > period * 2)) peak = 0;
      const exp = 0.55; // podíl výdechu
      let y = 0;
      if (ph < exp) {
        const x = ph / exp;
        if (shape === 'shark') y = peak * (1 - Math.exp(-x * 3.2)) * (x < 0.97 ? 1 : (1 - (x - 0.97) / 0.03));
        else y = peak * smooth(x / 0.12) * (1 + 0.06 * x) * (x < 0.94 ? 1 : 1 - smooth((x - 0.94) / 0.06));
        if (shape === 'cleft' && x > 0.45 && x < 0.6) y *= 0.72;
      }
      if (shape === 'rebreath') y = Math.max(y, 8);
      if (shape === 'cpr' || (shape === 'rosc' && t <= seconds * 0.55)) y += 1.5 * Math.sin(2 * Math.PI * 1.8 * t) + 1.5;
      if (shape === 'esophageal') y = t < 3 ? 4 * Math.max(0, Math.sin(Math.PI * ph * 2)) * (1 - t / 3) : 0;
      ys[i] = Math.max(0, y);
    }
    return { ys, et: shape === 'rosc' ? '15 → 44' : shape === 'esophageal' ? '0' : String(Math.round(et)), rr };
  }
  function capno(shape, opts = {}) {
    const seconds = opts.seconds || 15;
    const w = 600; const h = 34 * PX; const top = 18; const bottom = h - 14;
    const { ys, et, rr } = capnoSample(shape, seconds);
    const scale = (bottom - top) / 60;
    let d = '';
    ys.forEach((y, i) => { d += `${i ? 'L' : 'M'}${(i * w / ys.length).toFixed(1)} ${(bottom - y * scale).toFixed(1)}`; });
    const lines = [0, 20, 40, 60].map((v) => `<path d="M0 ${bottom - v * scale}H${w}" stroke="${COLORS.major}" stroke-width="1" stroke-dasharray="${v ? '4 4' : ''}"/><text x="${w - 4}" y="${bottom - v * scale - 3}" fill="${COLORS.dim}" font-size="11" text-anchor="end" font-family="ui-monospace,Menlo,monospace">${v}</text>`).join('');
    return `<svg class="als-strip als-capno" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`Kapnografie: ${(CAPNO[shape] || CAPNO.normal).label}`)}" preserveAspectRatio="xMidYMid meet">
      <rect width="${w}" height="${h}" fill="${COLORS.bg}"/>${lines}
      <path d="${d}" fill="none" stroke="${COLORS.capno}" stroke-width="2" stroke-linejoin="round"/>
      <text x="8" y="14" fill="${COLORS.capno}" font-size="13" font-weight="700" font-family="ui-monospace,Menlo,monospace">EtCO₂ ${esc(opts.et || et)} mmHg   RR ${esc(opts.rr || rr)}</text>
    </svg>`;
  }

  window.ALS_ECG = {
    strip, twelve, capno,
    RHYTHMS: Object.fromEntries(Object.entries(RHYTHMS).map(([key, value]) => [key, value.label])),
    TWELVE: Object.fromEntries(Object.entries(TWELVE).map(([key, value]) => [key, value.label])),
    CAPNO: Object.fromEntries(Object.entries(CAPNO).map(([key, value]) => [key, value.label])),
  };
})();

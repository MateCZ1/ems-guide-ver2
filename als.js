// Kurzy BLS → ALS → ALS+ (podle doporučení AHA). Obsah lekcí je v kódu
// (courses/bls, courses/als, als-content = ALS+), D1 drží jen postup a výsledky
// závěrečných testů.
//   • přístup ke každému kurzu: super admin vždy; ostatní podle nastavení super
//     admina (konkrétní lidé, oddělení, nebo hodnost od zvolené výš),
//   • dvě řady (Výjezdy: BLS → ALS → ALS+, Nemocnice: Nemocnice I → …), v každé
//     se odemyká postupně: další kurz až po složení předchozího ve stejné řadě,
//   • lekce = „Jednoduše“ + výklad + shrnutí (tabulky, postupy, křivky) + otázky,
//   • závěrečný test kurzu: náhodné otázky z jeho lekcí, hodnotí server
//     (sada otázek je podepsaná, aby se nedala podstrčit lehčí), hranice 85 %,
//   • po složení: titul za jménem (BLS, ACLS, PHTLS, MD, FACEP, FACS) – vyšší kurz
//     v řadě nahradí titul nižšího (MD zůstává napořád) – a certifikát
//     „course-<id>“ s popisem, co absolvent umí – obojí automaticky.
import { ALS_MODULES } from './als-content/index.js';
import { ALS_GLOSSARY } from './als-content/glossary.js';
import { ALS_INTRO } from './als-content/intro.js';
import { ALS_VYKLAD } from './als-content/vyklad/index.js';
import { BLS_MODULES } from './courses/bls/index.js';
import { ALS_BASIC_MODULES } from './courses/als/index.js';
import { NEM1_MODULES } from './courses/nem1/index.js';
import { NEM2_MODULES } from './courses/nem2/index.js';
import { NEM3_MODULES } from './courses/nem3/index.js';

const PASS_RATIO = 0.85;
const EXAM_TTL_MS = 3 * 3600 * 1000;

const COURSES = [
  { id: 'bls', short: 'BLS', title: 'BLS – základní neodkladná péče', audience: 'EMT a Advanced EMT', summary: 'Vše, co potřebuje nový člen posádky: bezpečnost, vyšetření XABCDE, resuscitace a AED, krvácení a úrazy, nejčastější akutní stavy, vybavení a práce v intranetu.', modules: BLS_MODULES, examSize: 25, accessKey: 'course_access_bls', track: 'field', credentials: ['BLS'] },
  { id: 'als', short: 'ALS', title: 'ALS – rozšířená péče', audience: 'Paramedic a výš', summary: 'Základy pro paramedika: monitor a výboj, poznat nebezpečné rytmy, 12svod a infarkt, resuscitace podle AHA, žilní a kostní vstup, i-gel, léky paramedika, šok a porod.', modules: ALS_BASIC_MODULES, examSize: 30, accessKey: 'course_access_als', track: 'field', credentials: ['ACLS'] },
  { id: 'alsplus', short: 'ALS+', title: 'ALS+ – pokročilá péče', audience: 'Nejvyšší výjezdová kvalifikace', summary: 'Všechno do hloubky: EKG a 12svod, kapnografie, RSI a koniotomie, ventilátor, kardioverze a stimulace, ultrazvuk, toxikologie a antidota, vedení zásahu a další.', modules: ALS_MODULES, examSize: 40, accessKey: 'als_access', legacy: true, track: 'field', credentials: ['PHTLS'] },
  { id: 'nem1', short: 'Nemocnice I', title: 'Nemocnice I – příjem, vyšetření a malé výkony', audience: 'Intern Doctor a výš', summary: 'Příjem a vyšetření pacienta, varovné skóre, laboratoř, EKG a RTG hrudníku, bezpečné předepisování, dokumentace a souhlas. Na sále sterilita, nástroje, místní znecitlivění, šití ran, malé výkony a péče po operaci.', modules: NEM1_MODULES, examSize: 30, accessKey: 'course_access_nem1', track: 'hospital', credentials: ['MD'], keepCredentials: true },
  { id: 'nem2', short: 'Nemocnice II', title: 'Nemocnice II – akutní interna a běžné operace', audience: 'Resident a výš', summary: 'Akutní koronární syndrom, srdeční selhání, arytmie, embolie, zápal plic, sepse, ledviny a ionty, cukrovka, krvácení do trávicího traktu, mrtvice, krev a krevní plyny. Na sále příprava k operaci, místní znecitlivění, náhlé příhody břišní, slepé střevo, žlučník, neprůchodnost a kýla, poranění končetin, zlomeniny, hrudní drén, obličej a oko, komplikace.', modules: NEM2_MODULES, examSize: 35, accessKey: 'course_access_nem2', track: 'hospital', credentials: ['FACEP'] },
  { id: 'nem3', short: 'Nemocnice III', title: 'Nemocnice III – intenzivní péče a úrazová chirurgie', audience: 'Attending a výš', summary: 'Šoky a vazopresory, selhání dýchání, ultrazvuk u lůžka, zástava v nemocnici, protijedy, etika a hromadná neštěstí. Damage control, masivní transfuze, laparotomie, poranění sleziny, jater, střeva, ledvin, hrudníku, srdce, velkých cév, mozku a krku. Vedení týmu a kazuistiky.', modules: NEM3_MODULES, examSize: 35, accessKey: 'course_access_nem3', track: 'hospital', credentials: ['FACS'] },
];
// řady kurzů: v každé se odemyká postupně (další kurz až po složení předchozího)
const TRACKS = [{ id: 'field', title: 'Výjezdy' }, { id: 'hospital', title: 'Nemocnice' }];
const previousInTrack = (course) => { const list = COURSES.filter((c) => c.track === course.track); return list[list.indexOf(course) - 1] || null; };

export function createAls(h) {
  const nowIso = () => new Date().toISOString();
  for (const course of COURSES) {
    course.lessons = course.modules.flatMap((module) => module.lessons.map((lesson) => ({ ...lesson, moduleId: module.id, moduleTitle: module.title, courseId: course.id })));
    course.questions = course.lessons.flatMap((lesson) => (lesson.quiz || []).map((q, i) => ({ ...q, id: `${lesson.id}#${i}`, lessonTitle: lesson.title })));
  }
  const courseById = new Map(COURSES.map((c) => [c.id, c]));
  const lessonById = new Map(COURSES.flatMap((c) => c.lessons.map((l) => [l.id, l])));
  const questionById = new Map(COURSES.flatMap((c) => c.questions.map((q) => [q.id, q])));

  // ---------- přístup ----------
  async function accessRule(env, course) {
    const row = await env.DB.prepare('SELECT value FROM bot_config WHERE key = ?1').bind(course.accessKey).first().catch(() => null);
    let rule = {};
    try { rule = JSON.parse(row?.value || '{}') || {}; } catch { rule = {}; }
    return { people: Array.isArray(rule.people) ? rule.people.map(String) : [], departments: Array.isArray(rule.departments) ? rule.departments.map(String) : [], minPositionId: String(rule.minPositionId || '') };
  }
  // the member's tag + departments, loaded once per request
  async function memberOf(env, discordId) {
    const [member, { results }] = await Promise.all([
      env.DB.prepare('SELECT tag FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(discordId).first(),
      env.DB.prepare('SELECT department_id FROM roster_member_departments WHERE discord_id = ?1').bind(discordId).all(),
    ]);
    return member ? { tag: member.tag, departments: (results || []).map((r) => r.department_id) } : null;
  }
  function ruleMatches(rule, discordId, member, positions) {
    if (rule.people.includes(String(discordId))) return true;
    if (!member) return false;
    if (rule.departments.some((d) => member.departments.includes(d))) return true;
    if (rule.minPositionId && member.tag) {
      const min = positions.find((p) => p.id === rule.minPositionId);
      const orders = positions.filter((p) => p.tag === member.tag).map((p) => Number(p.sort_order));
      if (min && orders.length && Math.min(...orders) <= Number(min.sort_order)) return true;
    }
    return false;
  }
  async function passedCourses(env, discordId) {
    const { results } = await env.DB.prepare('SELECT DISTINCT course_id FROM als_exam_attempts WHERE discord_id = ?1 AND passed = 1').bind(discordId).all();
    return new Set((results || []).map((r) => r.course_id));
  }
  // every course: eligible (rule), unlocked (previous one passed), visible (both; super admin always)
  async function courseStates(env, session) {
    const superAdmin = h.isSuperAdmin(session);
    const [member, positions, passed, rules] = await Promise.all([
      memberOf(env, session.sub), h.loadRosterPositions(env), passedCourses(env, session.sub), Promise.all(COURSES.map((c) => accessRule(env, c))),
    ]);
    return COURSES.map((course, i) => {
      const eligible = superAdmin || ruleMatches(rules[i], session.sub, member, positions);
      const prev = previousInTrack(course);
      const unlocked = superAdmin || !prev || passed.has(prev.id);
      return { course, eligible, unlocked, visible: eligible && unlocked, passed: passed.has(course.id) };
    });
  }
  async function hasAccess(env, session) {
    if (h.isSuperAdmin(session)) return true;
    if (!env.DB) return false;
    return (await courseStates(env, session)).some((s) => s.visible);
  }

  // ---------- the signed exam (stateless: course + question ids + time, HMAC with the session secret) ----------
  const enc = new TextEncoder();
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function sign(env, text) {
    const key = await crypto.subtle.importKey('raw', enc.encode(String(env.SESSION_SECRET || 'als')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return b64(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
  }
  const shuffle = (list) => { const out = [...list]; for (let i = out.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
  const publicQuestion = (q) => ({ id: q.id, q: q.q, options: q.options, ecg: q.ecg || null, twelve: q.twelve || null, capno: q.capno || null, lessonTitle: q.lessonTitle });

  async function progressOf(env, discordId, course) {
    const { results } = await env.DB.prepare('SELECT lesson_id, score, total, completed_at FROM als_progress WHERE discord_id = ?1').bind(discordId).all();
    const ids = new Set(course.lessons.map((l) => l.id));
    return Object.fromEntries((results || []).filter((row) => ids.has(row.lesson_id)).map((row) => [row.lesson_id, { score: row.score, total: row.total, completedAt: row.completed_at }]));
  }
  // lesson = „Jednoduše“ + výklad + shrnutí; ALS+ keeps the texts in separate files, BLS/ALS inline
  function lessonBlocks(lesson) {
    const intro = lesson.intro || ALS_INTRO[lesson.id];
    const vyklad = lesson.vyklad || ALS_VYKLAD[lesson.id];
    return [
      ...(intro ? [{ t: 'box', tone: 'simple', title: 'Jednoduše', md: intro }] : []),
      ...(vyklad ? [{ t: 'p', md: vyklad }, { t: 'p', md: '### Shrnutí, tabulky a postup v kostce' }] : []),
      ...lesson.blocks,
    ];
  }

  // a passed course: its credential(s) after the name and a certificate saying what the person can do.
  // Both are best effort – a failure here never fails the exam itself.
  async function award(env, session, course, holderName) {
    const out = { credentials: [], replaced: [], certificate: null };
    // in each track the higher course's credential replaces the lower ones (BLS → ACLS → PHTLS, FACEP → FACS);
    // a degree (MD, keepCredentials) stays for good and is always added
    const track = COURSES.filter((c) => c.track === course.track);
    const at = track.indexOf(course);
    const replaceable = (list) => list.filter((c) => !c.keepCredentials).flatMap((c) => c.credentials || []);
    const remove = replaceable(track.slice(0, at));
    const unlessAny = course.keepCredentials ? [] : replaceable(track.slice(at + 1));
    try {
      const result = await h.addCredentials(env, session.sub, course.credentials || [], 'Kurzy (automaticky)', { remove, unlessAny });
      out.credentials = result.added;
      out.replaced = result.removed;
    } catch (error) { console.warn('course credentials', error); }
    try {
      out.certificate = await h.issueCourseCertificate(env, { courseId: `course-${course.id}`, holderOnlineId: session.sub, holderName, completedOn: h.pragueDate() });
    } catch (error) { console.warn('course certificate', error); }
    if (out.credentials.length || (out.certificate && !out.certificate.existing)) {
      await h.logActivity(env, session, 'als.awarded', `Kurz ${course.short}: ${[out.credentials.join(', '), out.certificate?.number].filter(Boolean).join(' · ')}`, null);
    }
    return out;
  }

  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/als')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Databáze není dostupná.' }, 503);
    const method = request.method;
    const superAdmin = h.isSuperAdmin(session);
    const input = method === 'POST' ? await request.json().catch(() => ({})) : {};

    // ---------- přístup a výsledky (super admin) ----------
    if (path === '/api/als/admin' && method === 'GET') {
      if (!superAdmin) return h.json({ ok: false, error: 'Jen pro super admina.' }, 403);
      const [positions, { results: departments }, { results: members }, { results: done }, { results: exams }, rules] = await Promise.all([
        h.loadRosterPositions(env),
        env.DB.prepare('SELECT id, name FROM roster_departments ORDER BY sort_order ASC, name ASC').all(),
        env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY full_name COLLATE NOCASE').all(),
        env.DB.prepare('SELECT discord_id, lesson_id FROM als_progress').all(),
        env.DB.prepare('SELECT discord_id, course_id, MAX(score * 1000 / total) AS best, MAX(passed) AS passed FROM als_exam_attempts GROUP BY discord_id, course_id').all(),
        Promise.all(COURSES.map((c) => accessRule(env, c))),
      ]);
      const { results: memberDepts } = await env.DB.prepare('SELECT discord_id, department_id FROM roster_member_departments').all();
      const deptsBy = new Map();
      for (const r of (memberDepts || [])) (deptsBy.get(r.discord_id) || deptsBy.set(r.discord_id, []).get(r.discord_id)).push(r.department_id);
      const courses = COURSES.map((course, i) => {
        const ids = new Set(course.lessons.map((l) => l.id));
        const doneBy = new Map();
        for (const r of (done || [])) if (ids.has(r.lesson_id)) doneBy.set(r.discord_id, (doneBy.get(r.discord_id) || 0) + 1);
        const examBy = new Map((exams || []).filter((r) => r.course_id === course.id).map((r) => [r.discord_id, r]));
        const learners = [];
        for (const m of (members || [])) {
          const access = ruleMatches(rules[i], m.discord_id, { tag: m.tag, departments: deptsBy.get(m.discord_id) || [] }, positions);
          if (!access && !doneBy.has(m.discord_id) && !examBy.has(m.discord_id)) continue;
          const exam = examBy.get(m.discord_id);
          learners.push({ id: m.discord_id, label: `${m.tag}-${m.number} ${m.full_name}`, access, done: doneBy.get(m.discord_id) || 0, examBest: exam ? Math.round(exam.best / 10) : null, passed: Boolean(exam?.passed) });
        }
        return { id: course.id, short: course.short, title: course.title, track: course.track, rule: rules[i], lessonsTotal: course.lessons.length, learners };
      });
      return h.json({
        ok: true, courses, positions: positions.map((p) => ({ id: p.id, name: p.name })), departments: departments || [],
        people: (members || []).map((m) => ({ id: m.discord_id, label: `${m.tag}-${m.number} ${m.full_name}` })),
      });
    }
    if (path === '/api/als/access' && method === 'POST') {
      if (!superAdmin) return h.json({ ok: false, error: 'Jen pro super admina.' }, 403);
      const course = courseById.get(String(input.course || 'alsplus'));
      if (!course) return h.json({ ok: false, error: 'Neznámý kurz.' }, 400);
      const rule = {
        people: [...new Set((Array.isArray(input.people) ? input.people : []).map(String).filter((id) => /^\d{1,25}$/.test(id)))].slice(0, 200),
        departments: [...new Set((Array.isArray(input.departments) ? input.departments : []).map(String))].slice(0, 50),
        minPositionId: String(input.minPositionId || ''),
      };
      await env.DB.prepare('INSERT INTO bot_config (key, value, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3').bind(course.accessKey, JSON.stringify(rule), nowIso()).run();
      await h.logActivity(env, session, 'als.access', `Přístup ke kurzu ${course.short}: ${rule.people.length} lidí, ${rule.departments.length} oddělení${rule.minPositionId ? ', hodnost od zvolené' : ''}`, null);
      return h.json({ ok: true, rule });
    }

    const states = await courseStates(env, session);
    const stateOf = (course) => states.find((s) => s.course === course);
    if (!states.some((s) => s.visible)) return h.json({ ok: false, error: 'Ke kurzům zatím nemáš přístup.' }, 403);
    const denied = (course) => h.json({ ok: false, error: stateOf(course)?.eligible ? `Kurz ${course.short} se odemkne po složení předchozího kurzu.` : `Ke kurzu ${course.short} nemáš přístup.` }, 403);

    if (path === '/api/als' && method === 'GET') {
      const { results: done } = await env.DB.prepare('SELECT lesson_id FROM als_progress WHERE discord_id = ?1').bind(session.sub).all();
      const doneIds = new Set((done || []).map((r) => r.lesson_id));
      return h.json({
        ok: true, canManage: superAdmin, passPercent: Math.round(PASS_RATIO * 100),
        courses: states.filter((s) => s.eligible).map((s, i) => ({
          id: s.course.id, short: s.course.short, title: s.course.title, audience: s.course.audience, summary: s.course.summary,
          lessonsTotal: s.course.lessons.length, done: s.course.lessons.filter((l) => doneIds.has(l.id)).length, track: s.course.track,
          visible: s.visible, passed: s.passed, requires: previousInTrack(s.course)?.short || null, credentials: s.course.credentials || [],
        })),
        tracks: TRACKS, glossary: ALS_GLOSSARY.map(([term, patterns, text]) => ({ term, patterns, text })),
      });
    }
    if (path === '/api/als/course' && method === 'GET') {
      const course = courseById.get(String(url.searchParams.get('id') || ''));
      if (!course) return h.json({ ok: false, error: 'Kurz nenalezen.' }, 404);
      if (!stateOf(course).visible) return denied(course);
      const [progress, { results: attempts }] = await Promise.all([
        progressOf(env, session.sub, course),
        env.DB.prepare('SELECT score, total, passed, created_at FROM als_exam_attempts WHERE discord_id = ?1 AND course_id = ?2 ORDER BY created_at DESC LIMIT 5').bind(session.sub, course.id).all(),
      ]);
      return h.json({
        ok: true, id: course.id, short: course.short, title: course.title, audience: course.audience, summary: course.summary, track: course.track,
        examSize: Math.min(course.examSize, course.questions.length), passPercent: Math.round(PASS_RATIO * 100), canManage: superAdmin,
        modules: course.modules.map((module) => ({ id: module.id, title: module.title, summary: module.summary, lessons: module.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes || 10, summary: l.summary || '' })) })),
        progress, attempts: (attempts || []).map((a) => ({ score: a.score, total: a.total, passed: Boolean(a.passed), at: a.created_at })),
      });
    }
    if (path === '/api/als/lesson' && method === 'GET') {
      const lesson = lessonById.get(String(url.searchParams.get('id') || ''));
      if (!lesson) return h.json({ ok: false, error: 'Lekce nenalezena.' }, 404);
      const course = courseById.get(lesson.courseId);
      if (!stateOf(course).visible) return denied(course);
      const index = course.lessons.indexOf(lesson);
      const near = (l) => (l ? { id: l.id, title: l.title } : null);
      return h.json({ ok: true, courseId: course.id, courseShort: course.short, lesson: { ...lesson, intro: undefined, vyklad: undefined, blocks: lessonBlocks(lesson) }, prev: near(course.lessons[index - 1]), next: near(course.lessons[index + 1]) });
    }
    if (path === '/api/als/progress' && method === 'POST') {
      const lesson = lessonById.get(String(input.lessonId || ''));
      if (!lesson) return h.json({ ok: false, error: 'Lekce nenalezena.' }, 404);
      if (!stateOf(courseById.get(lesson.courseId)).visible) return denied(courseById.get(lesson.courseId));
      const total = (lesson.quiz || []).length;
      const score = Math.max(0, Math.min(total, Math.floor(Number(input.score) || 0)));
      await env.DB.prepare(`INSERT INTO als_progress (discord_id, lesson_id, score, total, completed_at) VALUES (?1, ?2, ?3, ?4, ?5)
        ON CONFLICT(discord_id, lesson_id) DO UPDATE SET score = MAX(score, ?3), total = ?4, completed_at = ?5`).bind(session.sub, lesson.id, score, total, nowIso()).run();
      return h.json({ ok: true });
    }
    if (path === '/api/als/exam' && method === 'GET') {
      const course = courseById.get(String(url.searchParams.get('course') || 'alsplus'));
      if (!course) return h.json({ ok: false, error: 'Kurz nenalezen.' }, 404);
      if (!stateOf(course).visible) return denied(course);
      const progress = await progressOf(env, session.sub, course);
      const missing = course.lessons.filter((l) => !progress[l.id]).length;
      if (missing && !superAdmin) return h.json({ ok: false, error: `Závěrečný test se otevře po dokončení všech lekcí (zbývá ${missing}).` }, 400);
      const picked = shuffle(course.questions).slice(0, course.examSize);
      const ids = picked.map((q) => q.id);
      const issued = Date.now();
      const token = await sign(env, `${session.sub}|${course.id}|${issued}|${ids.join(',')}`);
      return h.json({ ok: true, course: course.id, questions: picked.map(publicQuestion), ids, issued, token, passPercent: Math.round(PASS_RATIO * 100) });
    }
    if (path === '/api/als/exam' && method === 'POST') {
      const course = courseById.get(String(input.course || 'alsplus'));
      const ids = Array.isArray(input.ids) ? input.ids.map(String) : [];
      const issued = Number(input.issued) || 0;
      const own = new Set((course?.questions || []).map((q) => q.id));
      if (course && !stateOf(course).visible) return denied(course);
      if (!course || !ids.length || ids.some((id) => !own.has(id)) || Date.now() - issued > EXAM_TTL_MS || Date.now() < issued) return h.json({ ok: false, error: 'Test vypršel nebo je neplatný, začni prosím znovu.' }, 400);
      if (await sign(env, `${session.sub}|${course.id}|${issued}|${ids.join(',')}`) !== String(input.token || '')) return h.json({ ok: false, error: 'Test je neplatný, začni prosím znovu.' }, 400);
      const answers = input.answers && typeof input.answers === 'object' ? input.answers : {};
      const results = ids.map((id) => { const q = questionById.get(id); const given = Number(answers[id]); return { id, correct: given === q.answer, given: Number.isInteger(given) ? given : null, answer: q.answer, explain: q.explain || '' }; });
      const score = results.filter((r) => r.correct).length;
      const passed = score / ids.length >= PASS_RATIO;
      const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(session.sub).first();
      await env.DB.prepare('INSERT INTO als_exam_attempts (id, discord_id, member_name, score, total, passed, created_at, course_id) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)')
        .bind(crypto.randomUUID(), session.sub, member?.full_name || session.displayName || null, score, ids.length, passed ? 1 : 0, nowIso(), course.id).run();
      let awarded = null;
      if (passed) {
        await h.logActivity(env, session, 'als.exam_passed', `Závěrečný test kurzu ${course.short}: ${score}/${ids.length}`, null);
        awarded = await award(env, session, course, member?.full_name || session.displayName || '');
      }
      return h.json({ ok: true, score, total: ids.length, passed, results, awarded });
    }
    return h.json({ ok: false, error: 'Neznámá akce.' }, 404);
  }

  return { route, hasAccess, courses: COURSES };
}

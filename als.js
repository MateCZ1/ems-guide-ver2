// Kurz ALS — pokročilá péče v terénu (podle doporučení AHA). Obsah lekcí je
// v kódu (als-content/), D1 drží jen postup a výsledky závěrečného testu.
//   • přístup: super admin vždy; ostatní podle nastavení super admina
//     (konkrétní lidé, oddělení, nebo hodnost od zvolené výš) — bot_config 'als_access',
//   • lekce = výklad + křivky (EKG, 12svodové EKG, kapnografie) + kontrolní otázky,
//   • závěrečný test: náhodné otázky ze všech lekcí, hodnotí server
//     (sada otázek je podepsaná, aby se nedala podstrčit lehčí), hranice 85 %.
import { ALS_MODULES } from './als-content/index.js';
import { ALS_GLOSSARY } from './als-content/glossary.js';
import { ALS_INTRO } from './als-content/intro.js';
import { ALS_VYKLAD } from './als-content/vyklad/index.js';

const ACCESS_KEY = 'als_access';
const EXAM_SIZE = 40;
const PASS_RATIO = 0.85;
const EXAM_TTL_MS = 3 * 3600 * 1000;

export function createAls(h) {
  const nowIso = () => new Date().toISOString();
  const lessons = ALS_MODULES.flatMap((module) => module.lessons.map((lesson) => ({ ...lesson, moduleId: module.id, moduleTitle: module.title })));
  const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  const questionBank = lessons.flatMap((lesson) => (lesson.quiz || []).map((q, i) => ({ ...q, id: `${lesson.id}#${i}`, lessonTitle: lesson.title })));
  const questionById = new Map(questionBank.map((q) => [q.id, q]));

  async function accessRule(env) {
    const row = await env.DB.prepare('SELECT value FROM bot_config WHERE key = ?1').bind(ACCESS_KEY).first().catch(() => null);
    let rule = {};
    try { rule = JSON.parse(row?.value || '{}') || {}; } catch { rule = {}; }
    return { people: Array.isArray(rule.people) ? rule.people.map(String) : [], departments: Array.isArray(rule.departments) ? rule.departments.map(String) : [], minPositionId: String(rule.minPositionId || '') };
  }

  async function hasAccess(env, session, rule = null) {
    if (h.isSuperAdmin(session)) return true;
    if (!env.DB) return false;
    const r = rule || await accessRule(env);
    if (r.people.includes(String(session.sub))) return true;
    if (!r.departments.length && !r.minPositionId) return false;
    const member = await env.DB.prepare('SELECT tag FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
    if (!member) return false;
    if (r.departments.length) {
      const { results } = await env.DB.prepare('SELECT department_id FROM roster_member_departments WHERE discord_id = ?1').bind(session.sub).all();
      if ((results || []).some((row) => r.departments.includes(row.department_id))) return true;
    }
    if (r.minPositionId && member.tag) {
      const positions = await h.loadRosterPositions(env);
      const min = positions.find((p) => p.id === r.minPositionId);
      const orders = positions.filter((p) => p.tag === member.tag).map((p) => Number(p.sort_order));
      if (min && orders.length && Math.min(...orders) <= Number(min.sort_order)) return true;
    }
    return false;
  }

  // ---------- the signed exam (stateless: the question ids + time, HMAC with the session secret) ----------
  const enc = new TextEncoder();
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function sign(env, text) {
    const key = await crypto.subtle.importKey('raw', enc.encode(String(env.SESSION_SECRET || 'als')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return b64(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
  }
  const shuffle = (list) => { const out = [...list]; for (let i = out.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
  const publicQuestion = (q) => ({ id: q.id, q: q.q, options: q.options, ecg: q.ecg || null, twelve: q.twelve || null, capno: q.capno || null, lessonTitle: q.lessonTitle });

  async function progressOf(env, discordId) {
    const { results } = await env.DB.prepare('SELECT lesson_id, score, total, completed_at FROM als_progress WHERE discord_id = ?1').bind(discordId).all();
    return Object.fromEntries((results || []).filter((row) => lessonById.has(row.lesson_id)).map((row) => [row.lesson_id, { score: row.score, total: row.total, completedAt: row.completed_at }]));
  }

  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/als')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Databáze není dostupná.' }, 503);
    const method = request.method;
    const superAdmin = h.isSuperAdmin(session);
    const input = method === 'POST' ? await request.json().catch(() => ({})) : {};

    // access settings and overview (super admin)
    if (path === '/api/als/admin' && method === 'GET') {
      if (!superAdmin) return h.json({ ok: false, error: 'Jen pro super admina.' }, 403);
      const [rule, positions, { results: departments }, { results: members }, { results: done }, { results: exams }] = await Promise.all([
        accessRule(env), h.loadRosterPositions(env),
        env.DB.prepare('SELECT id, name FROM roster_departments ORDER BY sort_order ASC, name ASC').all(),
        env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY full_name COLLATE NOCASE').all(),
        env.DB.prepare('SELECT discord_id, COUNT(*) AS n FROM als_progress GROUP BY discord_id').all(),
        env.DB.prepare('SELECT discord_id, member_name, MAX(score * 1000 / total) AS best, MAX(passed) AS passed, MAX(created_at) AS last FROM als_exam_attempts GROUP BY discord_id').all(),
      ]);
      const doneBy = new Map((done || []).map((row) => [row.discord_id, row.n]));
      const examBy = new Map((exams || []).map((row) => [row.discord_id, row]));
      const learners = [];
      for (const m of (members || [])) {
        const access = await hasAccess(env, { sub: m.discord_id }, rule);
        if (!access && !doneBy.has(m.discord_id) && !examBy.has(m.discord_id)) continue;
        const exam = examBy.get(m.discord_id);
        learners.push({ id: m.discord_id, label: `${m.tag}-${m.number} ${m.full_name}`, access, done: doneBy.get(m.discord_id) || 0, examBest: exam ? Math.round(exam.best / 10) : null, passed: Boolean(exam?.passed), lastExam: exam?.last || null });
      }
      return h.json({
        ok: true, rule, lessonsTotal: lessons.length,
        positions: positions.map((p) => ({ id: p.id, name: p.name })), departments: departments || [],
        people: (members || []).map((m) => ({ id: m.discord_id, label: `${m.tag}-${m.number} ${m.full_name}` })), learners,
      });
    }
    if (path === '/api/als/access' && method === 'POST') {
      if (!superAdmin) return h.json({ ok: false, error: 'Jen pro super admina.' }, 403);
      const rule = {
        people: [...new Set((Array.isArray(input.people) ? input.people : []).map(String).filter((id) => /^\d{1,25}$/.test(id)))].slice(0, 200),
        departments: [...new Set((Array.isArray(input.departments) ? input.departments : []).map(String))].slice(0, 50),
        minPositionId: String(input.minPositionId || ''),
      };
      await env.DB.prepare('INSERT INTO bot_config (key, value, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3').bind(ACCESS_KEY, JSON.stringify(rule), nowIso()).run();
      await h.logActivity(env, session, 'als.access', `Přístup ke kurzu ALS: ${rule.people.length} lidí, ${rule.departments.length} oddělení${rule.minPositionId ? ', hodnost od zvolené' : ''}`, null);
      return h.json({ ok: true, rule });
    }

    if (!(await hasAccess(env, session))) return h.json({ ok: false, error: 'Ke kurzu ALS zatím nemáš přístup.' }, 403);

    if (path === '/api/als' && method === 'GET') {
      const [progress, { results: attempts }] = await Promise.all([
        progressOf(env, session.sub),
        env.DB.prepare('SELECT score, total, passed, created_at FROM als_exam_attempts WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 5').bind(session.sub).all(),
      ]);
      return h.json({
        ok: true, canManage: superAdmin, examSize: EXAM_SIZE, passPercent: Math.round(PASS_RATIO * 100),
        modules: ALS_MODULES.map((module) => ({ id: module.id, title: module.title, summary: module.summary, lessons: module.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes || 10, summary: l.summary || '' })) })),
        glossary: ALS_GLOSSARY.map(([term, patterns, text]) => ({ term, patterns, text })),
        progress, attempts: (attempts || []).map((a) => ({ score: a.score, total: a.total, passed: Boolean(a.passed), at: a.created_at })),
      });
    }
    if (path === '/api/als/lesson' && method === 'GET') {
      const lesson = lessonById.get(String(url.searchParams.get('id') || ''));
      if (!lesson) return h.json({ ok: false, error: 'Lekce nenalezena.' }, 404);
      const index = lessons.indexOf(lesson);
      // lesson = „Jednoduše“ + výklad (učebnicový text) + shrnutí (tabulky, postupy, varování)
      const intro = ALS_INTRO[lesson.id];
      const vyklad = ALS_VYKLAD[lesson.id];
      const blocks = [
        ...(intro ? [{ t: 'box', tone: 'simple', title: 'Jednoduše', md: intro }] : []),
        ...(vyklad ? [{ t: 'p', md: vyklad }, { t: 'p', md: '### Shrnutí, tabulky a postup v kostce' }] : []),
        ...lesson.blocks,
      ];
      return h.json({ ok: true, lesson: { ...lesson, blocks }, prev: lessons[index - 1] ? { id: lessons[index - 1].id, title: lessons[index - 1].title } : null, next: lessons[index + 1] ? { id: lessons[index + 1].id, title: lessons[index + 1].title } : null });
    }
    if (path === '/api/als/progress' && method === 'POST') {
      const lesson = lessonById.get(String(input.lessonId || ''));
      if (!lesson) return h.json({ ok: false, error: 'Lekce nenalezena.' }, 404);
      const total = (lesson.quiz || []).length;
      const score = Math.max(0, Math.min(total, Math.floor(Number(input.score) || 0)));
      await env.DB.prepare(`INSERT INTO als_progress (discord_id, lesson_id, score, total, completed_at) VALUES (?1, ?2, ?3, ?4, ?5)
        ON CONFLICT(discord_id, lesson_id) DO UPDATE SET score = MAX(score, ?3), total = ?4, completed_at = ?5`).bind(session.sub, lesson.id, score, total, nowIso()).run();
      return h.json({ ok: true });
    }
    if (path === '/api/als/exam' && method === 'GET') {
      const progress = await progressOf(env, session.sub);
      const missing = lessons.filter((l) => !progress[l.id]).length;
      if (missing && !superAdmin) return h.json({ ok: false, error: `Závěrečný test se otevře po dokončení všech lekcí (zbývá ${missing}).` }, 400);
      const picked = shuffle(questionBank).slice(0, EXAM_SIZE);
      const ids = picked.map((q) => q.id);
      const issued = Date.now();
      const token = await sign(env, `${session.sub}|${issued}|${ids.join(',')}`);
      return h.json({ ok: true, questions: picked.map(publicQuestion), ids, issued, token, passPercent: Math.round(PASS_RATIO * 100) });
    }
    if (path === '/api/als/exam' && method === 'POST') {
      const ids = Array.isArray(input.ids) ? input.ids.map(String) : [];
      const issued = Number(input.issued) || 0;
      if (!ids.length || ids.some((id) => !questionById.has(id)) || Date.now() - issued > EXAM_TTL_MS || Date.now() < issued) return h.json({ ok: false, error: 'Test vypršel nebo je neplatný, začni prosím znovu.' }, 400);
      if (await sign(env, `${session.sub}|${issued}|${ids.join(',')}`) !== String(input.token || '')) return h.json({ ok: false, error: 'Test je neplatný, začni prosím znovu.' }, 400);
      const answers = input.answers && typeof input.answers === 'object' ? input.answers : {};
      const results = ids.map((id) => { const q = questionById.get(id); const given = Number(answers[id]); return { id, correct: given === q.answer, given: Number.isInteger(given) ? given : null, answer: q.answer, explain: q.explain || '' }; });
      const score = results.filter((r) => r.correct).length;
      const passed = score / ids.length >= PASS_RATIO;
      const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(session.sub).first();
      await env.DB.prepare('INSERT INTO als_exam_attempts (id, discord_id, member_name, score, total, passed, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
        .bind(crypto.randomUUID(), session.sub, member?.full_name || session.displayName || null, score, ids.length, passed ? 1 : 0, nowIso()).run();
      if (passed) await h.logActivity(env, session, 'als.exam_passed', `Závěrečný test kurzu ALS: ${score}/${ids.length}`, null);
      return h.json({ ok: true, score, total: ids.length, passed, results });
    }
    return h.json({ ok: false, error: 'Neznámá akce.' }, 404);
  }

  return { route, hasAccess, lessons, questionBank };
}

// Psychotesty (letecký a zbrojní průkaz): psycholog čte otázky a kliká odpovědi vyšetřované osoby.
// Jen pro členy oddělení psychologie. Úspěšný test vystaví potvrzení jako záznam oddělení
// (číslo, odkaz /dokument, cena do Financí); pravost jde ověřit na /overeni-psychotestu.
import { KINDS, AREAS, PASS_PERCENT, drawTest, evaluate } from './psych-bank.js';

export const PSYCH_DEPARTMENT = 'psychology';
const RETAKE_HOURS = 48;

export function createPsychTests(h) {
  const esc = h.escapeHtml;
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const parse = (json, fallback) => { try { return JSON.parse(json) ?? fallback; } catch { return fallback; } };
  const fail = (error, status = 400) => h.json({ ok: false, error }, status);

  const summary = (row) => ({
    id: row.id, kind: row.kind, kindLabel: KINDS[row.kind], subjectName: row.subject_name, status: row.status,
    percent: row.score_json ? parse(row.score_json, {}).percent : null, authorName: row.author_name,
    createdAt: row.created_at, finishedAt: row.finished_at || null, recordId: row.record_id || '',
  });
  // the same person: the same online ID, or the same name
  const historyOf = async (env, key, onlineId, extra = '', args = []) => (await env.DB.prepare(
    `SELECT * FROM psych_tests WHERE (subject_key = ?1 OR (?2 != '' AND subject_id = ?2))${extra} ORDER BY created_at DESC LIMIT 20`).bind(key, onlineId || '', ...args).all()).results || [];

  function testView(row) {
    const open = row.status === 'open';
    const questions = parse(row.questions_json, []);
    return {
      ...summary(row), subjectId: row.subject_id || '', note: row.note || '', answers: parse(row.answers_json, {}),
      // points stay on the server while the test runs
      questions: questions.map((q) => ({ id: q.id, area: AREAS[q.area][0], hint: AREAS[q.area][1], text: q.text, options: q.options.map((o) => (open ? { text: o.text } : o)) })),
      result: open ? null : parse(row.score_json, null),
    };
  }

  async function applicants(env) {
    const { results } = await env.DB.prepare("SELECT id, form_title, questions, answers, respondent_id, created_at FROM public_form_responses WHERE department_id = ?1 AND status IN ('new', 'progress') ORDER BY created_at DESC LIMIT 60").bind(PSYCH_DEPARTMENT).all();
    return (results || []).map((row) => {
      const answers = parse(row.answers, {});
      const q = parse(row.questions, []).find((x) => ['short', 'paragraph'].includes(x.type) && /jm[eé]no|name/i.test(x.title || '') && typeof answers[x.id] === 'string' && answers[x.id].trim());
      return q ? { id: row.id, name: line(answers[q.id], 80), title: row.form_title, createdAt: row.created_at, kind: /zbroj|zbra/i.test(row.form_title) ? 'zbrojni' : /let|pilot/i.test(row.form_title) ? 'letecky' : '' } : null;
    }).filter(Boolean);
  }

  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/psych-tests')) return null;
    if (!env.DB) return fail('Úložiště zatím není na serveru nastavené.', 503);
    const can = await h.deptRecords().access(env, session, PSYCH_DEPARTMENT);
    if (!can?.member) return fail('Psychotesty jsou jen pro oddělení psychologie.', 403);
    const method = request.method;
    const input = method === 'GET' ? {} : await request.json().catch(() => ({}));

    if (path === '/api/psych-tests' && method === 'GET') {
      const q = h.foldText(line(url.searchParams.get('q'), 80)).replace(/[%_]/g, '');
      const { results } = await env.DB.prepare(`SELECT * FROM psych_tests WHERE status != 'cancelled'${q ? ' AND subject_key LIKE ?1' : ''} ORDER BY created_at DESC LIMIT 200`).bind(...(q ? [`%${q}%`] : [])).all();
      return h.json({ ok: true, kinds: KINDS, passPercent: PASS_PERCENT, canManage: can.manage, tests: (results || []).map(summary), applicants: await applicants(env) });
    }

    if (path === '/api/psych-tests' && method === 'POST') {
      const kind = String(input.kind || '');
      if (!KINDS[kind]) return fail('Vyber, o jaký průkaz jde.');
      const response = input.responseId ? await env.DB.prepare('SELECT id, respondent_id FROM public_form_responses WHERE id = ?1 AND department_id = ?2').bind(String(input.responseId), PSYCH_DEPARTMENT).first() : null;
      const name = line(input.subjectName, 80);
      if (name.length < 3) return fail('Napiš jméno vyšetřované osoby.');
      const key = h.foldText(name);
      const onlineId = response?.respondent_id || '';
      const history = await historyOf(env, key, onlineId);
      // an unfinished test is continued, never drawn again
      const running = history.find((row) => row.status === 'open' && row.kind === kind);
      if (running) return h.json({ ok: true, id: running.id, resumed: true });
      const failed = history.find((row) => row.status === 'failed' && row.kind === kind && Date.now() - Date.parse(row.finished_at) < RETAKE_HOURS * 3600_000);
      if (failed) return fail(`Tahle osoba u testu neprošla. Nový pokus je možný od ${h.czDateTime(new Date(Date.parse(failed.finished_at) + RETAKE_HOURS * 3600_000).toISOString())}.`);
      const seen = new Set(history.filter((row) => row.kind === kind).flatMap((row) => parse(row.questions_json, []).map((x) => x.id)));
      const id = crypto.randomUUID();
      await env.DB.prepare(`INSERT INTO psych_tests (id, kind, subject_name, subject_key, subject_id, response_id, questions_json, author_id, author_name, created_at, updated_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?10)`)
        .bind(id, kind, name, key, onlineId, response?.id || null, JSON.stringify(drawTest(kind, seen)), String(session.sub), await h.issuerName(env, session), nowIso()).run();
      await h.logActivity(env, session, 'psych_tests.create', `${KINDS[kind]} — ${name}`, { id });
      return h.json({ ok: true, id });
    }

    const row = await env.DB.prepare('SELECT * FROM psych_tests WHERE id = ?1').bind(String(url.searchParams.get('id') || input.id || '')).first();
    if (!row) return fail('Test nenalezen.', 404);

    if (path === '/api/psych-tests/detail' && method === 'GET') {
      const history = await historyOf(env, row.subject_key, row.subject_id, ' AND id != ?3 AND status != \'cancelled\'', [row.id]);
      const record = row.record_id ? await env.DB.prepare('SELECT number, public_token, cancelled_at FROM dept_records WHERE id = ?1').bind(row.record_id).first() : null;
      return h.json({
        ok: true, test: testView(row), history: history.map(summary), canManage: can.manage,
        certificate: record ? { id: row.record_id, number: record.number, cancelled: Boolean(record.cancelled_at), url: record.public_token ? `/dokument/${record.public_token}` : '' } : null,
      });
    }

    if (method !== 'POST') return fail('Neznámý požadavek.', 404);
    if (row.status !== 'open') return fail('Test už je uzavřený.');
    const questions = parse(row.questions_json, []);

    if (path === '/api/psych-tests/cancel') {
      if (!can.manage && String(row.author_id) !== String(session.sub)) return fail('Zrušit test může ten, kdo ho založil, nebo vedení oddělení.', 403);
      // an answered test stays with the leaders, so nobody can throw away a bad run and draw again
      if (!can.manage && Object.keys(parse(row.answers_json, {})).length) return fail('Rozpracovaný test s odpověďmi může zrušit jen vedení oddělení.', 403);
      await env.DB.prepare("UPDATE psych_tests SET status = 'cancelled', updated_at = ?2 WHERE id = ?1").bind(row.id, nowIso()).run();
      await h.logActivity(env, session, 'psych_tests.cancel', `${KINDS[row.kind]} — ${row.subject_name}`, { id: row.id });
      return h.json({ ok: true });
    }

    // answers arrive whole with every click, and again when finishing
    const answers = {};
    for (const q of questions) {
      const i = input.answers?.[q.id];
      if (Number.isInteger(i) && i >= 0 && i < q.options.length) answers[q.id] = i;
    }
    const note = String(input.note ?? '').trim().slice(0, 2000);

    if (path === '/api/psych-tests/answers') {
      await env.DB.prepare("UPDATE psych_tests SET answers_json = ?2, note = ?3, updated_at = ?4 WHERE id = ?1 AND status = 'open'").bind(row.id, JSON.stringify(answers), note, nowIso()).run();
      return h.json({ ok: true });
    }

    if (path === '/api/psych-tests/finish') {
      const missing = questions.length - Object.keys(answers).length;
      if (missing) return fail(`Ještě chybí odpovědi: ${missing}.`);
      const result = evaluate(questions, answers);
      const price = await h.agencyTreatments().priceFor(env, input.price ? { items: input.price.items } : null);
      if (price.error) return fail(price.error);
      const at = nowIso();
      // the status flips first, so a double click can't issue two certificates
      const changed = await env.DB.prepare("UPDATE psych_tests SET status = ?2, answers_json = ?3, note = ?4, score_json = ?5, finished_at = ?6, updated_at = ?6 WHERE id = ?1 AND status = 'open'")
        .bind(row.id, result.passed ? 'passed' : 'failed', JSON.stringify(answers), note, JSON.stringify(result), at).run();
      if (!changed.meta.changes) return fail('Test už je uzavřený.');
      if (result.passed) {
        try {
          const record = await h.deptRecords().issuePsychCertificate(env, session, {
            typeId: `psytest-${row.kind}`, subjectName: row.subject_name, price: price.price || null, callsign: can.callsign,
            values: { kind: KINDS[row.kind], result: 'Vyhověl(a) — psychicky způsobilá osoba', date: h.pragueDate() },
          });
          await env.DB.prepare('UPDATE psych_tests SET record_id = ?2 WHERE id = ?1').bind(row.id, record.id).run();
        } catch (error) {
          await env.DB.prepare("UPDATE psych_tests SET status = 'open', score_json = NULL, finished_at = NULL WHERE id = ?1").bind(row.id).run();
          throw error;
        }
      }
      await h.logActivity(env, session, 'psych_tests.finish', `${KINDS[row.kind]} — ${row.subject_name}: ${result.passed ? 'prošel' : 'neprošel'} (${result.percent} %)`, { id: row.id });
      await h.dutyActivity(env, session.sub);
      return h.json({ ok: true, passed: result.passed });
    }
    return fail('Neznámý požadavek.', 404);
  }

  // public: is this certificate real and still valid? Only initials — the numbers are easy to guess.
  // A licence needs both the psychotest and the medical exam, so the other one is shown too.
  const CERTIFICATES = "type_id IN ('psytest-letecky', 'psytest-zbrojni', 'psytest-zdrav-letecky', 'psytest-zdrav-zbrojni')";
  const isMedical = (typeId) => typeId.startsWith('psytest-zdrav-');
  const kindOf = (typeId) => typeId.split('-').pop();
  const what = (typeId) => (isMedical(typeId) ? 'Zdravotní prohlídka' : 'Psychotest');
  async function verifyPage(request, env, url) {
    const number = line(url.searchParams.get('cislo'), 30).toUpperCase();
    let state = '';
    if (number && env.DB) {
      const row = await env.DB.prepare(`SELECT number, type_id, subject_name, created_at, cancelled_at FROM dept_records WHERE number = ?1 AND ${CERTIFICATES}`).bind(number).first();
      if (!row) state = '<div class="ph-card ph-contract-state"><span class="ph-pill">Nenalezeno</span><span>Potvrzení s tímto číslem neexistuje.</span></div>';
      else {
        const initials = String(row.subject_name || '').split(/\s+/).filter(Boolean).map((part) => `${part[0].toLocaleUpperCase('cs')}.`).join(' ');
        const kind = kindOf(row.type_id);
        state = `<div class="ph-card ph-contract-state"><span class="ph-pill${row.cancelled_at ? '' : ' s-accepted'}">${row.cancelled_at ? 'Zrušené potvrzení' : 'Platné potvrzení'}</span><span>${esc(row.number)} · ${what(row.type_id)} · ${esc(KINDS[kind])} · držitel ${esc(initials)} · vydáno ${esc(h.czDateLong(h.pragueDate(new Date(row.created_at))))}</span></div>`;
        const otherType = isMedical(row.type_id) ? `psytest-${kind}` : `psytest-zdrav-${kind}`;
        const other = await env.DB.prepare('SELECT number FROM dept_records WHERE type_id = ?1 AND subject_name = ?2 COLLATE NOCASE AND cancelled_at IS NULL ORDER BY created_at DESC LIMIT 1').bind(otherType, row.subject_name).first();
        state += `<div class="ph-card ph-contract-state"><span class="ph-pill${other ? ' s-accepted' : ''}">${what(otherType)}: ${other ? 'má platné' : 'nemá'}</span><span>${other ? esc(other.number) : 'Na stejné jméno není platné potvrzení.'}</span></div>`;
      }
    }
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Psychologické oddělení</p><h1>Ověření způsobilosti</h1><p class="ph-lead">Zadejte číslo potvrzení z psychotestu nebo zdravotní prohlídky.</p></div></section>
<section class="ph-section ph-wrap ph-narrow">${state}
  <form method="get" action="/overeni-psychotestu" class="ph-card ph-form ph-inline-form ph-lookup"><label class="ph-field"><span>Číslo potvrzení</span><input name="cislo" maxlength="30" required placeholder="PSYZ-2026-001" autocapitalize="characters" autocomplete="off" value="${esc(number)}"></label><button type="submit" class="ph-btn">Ověřit</button></form>
</section>`;
    return h.publicSite().shell(env, { title: 'Ověření způsobilosti', body, head: '<meta name="robots" content="noindex">' });
  }

  return { route, verifyPage, applicants };
}

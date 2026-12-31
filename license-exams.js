// Zdravotní prohlídky k leteckému a zbrojnímu průkazu. Jen oddělení psychologie; krátký formulář
// vyhodnotí server a při úspěchu vystaví potvrzení stejně jako psychotest.
import { KINDS } from './psych-bank.js';
import { PSYCH_DEPARTMENT } from './psych-tests.js';

const YES_NO = ['Ne', 'Ano'];
const VISION = ['20/20', '20/25', '20/30', '20/40', '20/50', '20/70', '20/100 nebo horší'];
const VISION_OK = VISION.slice(0, 4);
const choice = (id, group, label, options, extra = {}) => ({ id, group, label, options, ...extra });
const FIELDS = [
  choice('epilepsy', 'Anamnéza', 'Máte epilepsii, nebo jste v posledních dvou letech bez zjevné příčiny ztratili vědomí?', YES_NO, { bad: 'Ano', reason: 'epilepsie nebo ztráta vědomí' }),
  choice('heart', 'Anamnéza', 'Prodělali jste infarkt nebo mrtvici?', YES_NO, { bad: 'Ano', reason: 'infarkt nebo mrtvice' }),
  choice('meds', 'Anamnéza', 'Berete léky, po kterých jste ospalí nebo se vám točí hlava?', YES_NO, { bad: 'Ano', reason: 'tlumivé léky' }),
  choice('addiction', 'Anamnéza', 'Léčíte se teď se závislostí na alkoholu nebo drogách?', YES_NO, { bad: 'Ano', reason: 'léčba závislosti' }),
  choice('glasses', 'Zrak', 'Zrak měřen', ['Bez brýlí', 'S brýlemi nebo čočkami']),
  choice('visionL', 'Zrak', 'Levé oko', VISION),
  choice('visionR', 'Zrak', 'Pravé oko', VISION),
  choice('color', 'Zrak', 'Barvocit', ['V pořádku', 'Porucha']),
  choice('hearing', 'Sluch a tlak', 'Zopakuje větu řečenou normálním hlasem ze 2 metrů?', ['Ano', 'Ne'], { bad: 'Ne', reason: 'nedostatečný sluch' }),
  { id: 'sys', group: 'Sluch a tlak', label: 'Krevní tlak — horní', min: 60, max: 260 },
  { id: 'dia', group: 'Sluch a tlak', label: 'Krevní tlak — dolní', min: 30, max: 160 },
  choice('drugs', 'Testy', 'Test na drogy', ['Negativní', 'Pozitivní'], { bad: 'Pozitivní', reason: 'pozitivní test na drogy' }),
  choice('alcohol', 'Testy', 'Dechová zkouška na alkohol', ['Negativní', 'Pozitivní'], { bad: 'Pozitivní', reason: 'alkohol v dechu' }),
  choice('balance', 'Testy', 'Stoj na jedné noze se zavřenýma očima (10 sekund)', ['Zvládl', 'Nezvládl'], { bad: 'Nezvládl', reason: 'porucha rovnováhy', kind: 'letecky' }),
  choice('tremor', 'Testy', 'Natažené ruce před sebou (10 sekund)', ['Bez třesu', 'Výrazný třes'], { bad: 'Výrazný třes', reason: 'třes rukou', kind: 'zbrojni' }),
];
const BLOOD_PRESSURE = { letecky: [155, 95], zbrojni: [160, 100] };
const fieldsFor = (kind) => FIELDS.filter((f) => !f.kind || f.kind === kind);
const RESULTS = { fit: 'Způsobilý', limited: 'Způsobilý s omezením', unfit: 'Nezpůsobilý' };

// values are already checked against the form; the doctor cannot overrule the outcome
export function assess(kind, values) {
  const reasons = fieldsFor(kind).filter((f) => f.bad && values[f.id] === f.bad).map((f) => f.reason);
  if (!VISION_OK.includes(values.visionL) || !VISION_OK.includes(values.visionR)) reasons.push('nedostatečný zrak');
  if (kind === 'letecky' && values.color === 'Porucha') reasons.push('porucha barvocitu');
  const [sys, dia] = BLOOD_PRESSURE[kind];
  if (values.sys > sys || values.dia > dia) reasons.push(`krevní tlak nad ${sys}/${dia}`);
  if (reasons.length) return { result: 'unfit', reasons };
  if (values.glasses === 'S brýlemi nebo čočkami') return { result: 'limited', reasons: ['jen s brýlemi nebo čočkami'] };
  return { result: 'fit', reasons: [] };
}

export function createLicenseExams(h) {
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const parse = (json, fallback) => { try { return JSON.parse(json) ?? fallback; } catch { return fallback; } };
  const fail = (error, status = 400) => h.json({ ok: false, error }, status);
  const summary = (row) => ({
    id: row.id, kindLabel: KINDS[row.kind], subjectName: row.subject_name, result: row.result, resultLabel: RESULTS[row.result],
    authorName: row.author_name, createdAt: row.created_at,
  });

  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/license-exams')) return null;
    if (!env.DB) return fail('Úložiště zatím není na serveru nastavené.', 503);
    const can = await h.deptRecords().access(env, session, PSYCH_DEPARTMENT);
    if (!can?.member) return fail('Zdravotní prohlídky jsou jen pro oddělení psychologie.', 403);

    if (path === '/api/license-exams' && request.method === 'GET') {
      const q = h.foldText(line(url.searchParams.get('q'), 80)).replace(/[%_]/g, '');
      const { results } = await env.DB.prepare(`SELECT * FROM license_exams${q ? ' WHERE subject_key LIKE ?1' : ''} ORDER BY created_at DESC LIMIT 200`).bind(...(q ? [`%${q}%`] : [])).all();
      return h.json({ ok: true, kinds: KINDS, fields: FIELDS, exams: (results || []).map(summary), applicants: await h.psychTests().applicants(env) });
    }

    if (path === '/api/license-exams/detail' && request.method === 'GET') {
      const row = await env.DB.prepare('SELECT * FROM license_exams WHERE id = ?1').bind(String(url.searchParams.get('id') || '')).first();
      if (!row) return fail('Prohlídka nenalezena.', 404);
      const values = parse(row.values_json, {});
      const history = (await env.DB.prepare("SELECT * FROM license_exams WHERE (subject_key = ?1 OR (?2 != '' AND subject_id = ?2)) AND id != ?3 ORDER BY created_at DESC LIMIT 20").bind(row.subject_key, row.subject_id, row.id).all()).results || [];
      const record = row.record_id ? await env.DB.prepare('SELECT number, public_token, cancelled_at FROM dept_records WHERE id = ?1').bind(row.record_id).first() : null;
      return h.json({
        ok: true, exam: { ...summary(row), reasons: parse(row.reasons_json, []), note: row.note || '', values: fieldsFor(row.kind).map((f) => ({ label: f.label, value: String(values[f.id] ?? '') })) },
        history: history.map(summary),
        certificate: record ? { id: row.record_id, number: record.number, cancelled: Boolean(record.cancelled_at), url: record.public_token ? `/dokument/${record.public_token}` : '' } : null,
      });
    }

    if (path !== '/api/license-exams' || request.method !== 'POST') return fail('Neznámý požadavek.', 404);
    const input = await request.json().catch(() => ({}));
    const kind = String(input.kind || '');
    if (!KINDS[kind]) return fail('Vyber, o jaký průkaz jde.');
    const name = line(input.subjectName, 80);
    if (name.length < 3) return fail('Napiš jméno vyšetřované osoby.');
    const values = {};
    for (const f of fieldsFor(kind)) {
      const raw = input.values?.[f.id];
      if (f.options) {
        if (!f.options.includes(raw)) return fail(`Vyplň „${f.label}“.`);
        values[f.id] = raw;
      } else {
        const n = Number(raw);
        if (!Number.isInteger(n) || n < f.min || n > f.max) return fail(`Vyplň „${f.label}“ (${f.min} až ${f.max}).`);
        values[f.id] = n;
      }
    }
    const price = await h.agencyTreatments().priceFor(env, input.price ? { items: input.price.items } : null);
    if (price.error) return fail(price.error);
    const response = input.responseId ? await env.DB.prepare('SELECT respondent_id FROM public_form_responses WHERE id = ?1 AND department_id = ?2').bind(String(input.responseId), PSYCH_DEPARTMENT).first() : null;
    const { result, reasons } = assess(kind, values);
    const id = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO license_exams (id, kind, subject_name, subject_key, subject_id, values_json, result, reasons_json, note, author_id, author_name, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)')
      .bind(id, kind, name, h.foldText(name), response?.respondent_id || '', JSON.stringify(values), result, JSON.stringify(reasons), String(input.note ?? '').trim().slice(0, 2000), String(session.sub), await h.issuerName(env, session), nowIso()).run();
    if (result !== 'unfit') {
      try {
        const record = await h.deptRecords().issuePsychCertificate(env, session, {
          typeId: `psytest-zdrav-${kind}`, subjectName: name, price: price.price || null, callsign: can.callsign,
          values: { kind: KINDS[kind], result: result === 'fit' ? 'Zdravotně způsobilá osoba' : `Zdravotně způsobilá osoba — ${reasons.join(', ')}`, date: h.pragueDate() },
        });
        await env.DB.prepare('UPDATE license_exams SET record_id = ?2 WHERE id = ?1').bind(id, record.id).run();
      } catch (error) {
        await env.DB.prepare('DELETE FROM license_exams WHERE id = ?1').bind(id).run();
        throw error;
      }
    }
    await h.logActivity(env, session, 'license_exams.create', `${KINDS[kind]} — ${name}: ${RESULTS[result]}`, { id });
    await h.dutyActivity(env, session.sub);
    return h.json({ ok: true, id, result });
  }

  return { route };
}

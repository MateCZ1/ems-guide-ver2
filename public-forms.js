// Veřejné formuláře oddělení — stavěné podobně jako formulář Google: otázky
// různých typů, sekce, povinné otázky, možnost „Jiné“. Tady jsou jen čisté
// funkce (čištění otázek a odpovědí, souhrn odpovědí), stránky a API jsou
// v public-site.js.

export const QUESTION_TYPES = {
  short: 'Krátká odpověď',
  paragraph: 'Odstavec',
  radio: 'Výběr z možností',
  checkbox: 'Zaškrtávací políčka',
  dropdown: 'Rozbalovací seznam',
  scale: 'Lineární škála',
  date: 'Datum',
  time: 'Čas',
  consent: 'Souhlas',        // one checkbox: "I confirm the information is complete and true"
  section: 'Sekce',
};
export const CONSENT_DEFAULT = 'Potvrzuji, že jsem v dotazníku uvedl/a úplné a pravdivé informace.';
const CONSENT_VALUE = 'Souhlasím';
const CHOICE_TYPES = new Set(['radio', 'checkbox', 'dropdown']);
export const RESPONSE_STATUS = { new: 'Nová', progress: 'Řeší se', done: 'Vyřízená', rejected: 'Zamítnutá' };
// as the person who sent it sees it on the website
export const RESPONSE_STATUS_PUBLIC = { new: 'Přijata — čeká na vyřízení', progress: 'Vyřizujeme', done: 'Vyřízena', rejected: 'Zamítnuta' };
export const MAX_QUESTIONS = 80;
export const OTHER = '__other__';

const text = (value, max) => String(value ?? '').replace(/\r/g, '').trim().slice(0, max);
const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const newId = () => crypto.randomUUID().slice(0, 8);

export function cleanQuestions(input) {
  const used = new Set();
  return (Array.isArray(input) ? input : []).slice(0, MAX_QUESTIONS).map((raw) => {
    const type = Object.hasOwn(QUESTION_TYPES, raw?.type) ? raw.type : 'short';
    let id = String(raw?.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 16) || newId();
    while (used.has(id)) id = newId();
    used.add(id);
    const question = { id, type, title: line(raw?.title, 300), help: text(raw?.help, 1000) };
    if (type !== 'section') question.required = raw?.required === true;
    if (CHOICE_TYPES.has(type)) {
      const seen = new Set();
      question.options = (Array.isArray(raw?.options) ? raw.options : []).map((option) => line(option, 200)).filter((option) => option && !seen.has(option) && seen.add(option)).slice(0, 50);
      if (type !== 'dropdown' && raw?.other === true) question.other = true;
    }
    if (type === 'scale') {
      const min = Number(raw?.scale?.min) === 0 ? 0 : 1;
      const max = Math.min(10, Math.max(2, Math.round(Number(raw?.scale?.max) || 5)));
      question.scale = { min, max, minLabel: line(raw?.scale?.minLabel, 60), maxLabel: line(raw?.scale?.maxLabel, 60) };
    }
    return question;
  });
}

// what the public form shows: questions still being written (no title, no
// options) are kept in the editor but left out here
export function publicQuestions(questions) {
  return (questions || []).filter((question) => question.type === 'section' || (question.title && (!CHOICE_TYPES.has(question.type) || question.options?.length || question.other)));
}

// answers from the public form (FormData): q_<id>, q_<id>_other
export function readAnswers(questions, data) {
  const input = {};
  for (const question of questions) {
    if (question.type === 'section') continue;
    const name = `q_${question.id}`;
    const other = String(data.get(`${name}_other`) || '');
    if (question.type === 'checkbox') input[question.id] = data.getAll(name).map(String).map((value) => (value === OTHER ? { other } : value));
    else if (question.type === 'consent') input[question.id] = data.get(name) === 'yes';
    else {
      const value = String(data.get(name) ?? '');
      input[question.id] = value === OTHER ? { other } : value;
    }
  }
  return input;
}

// → { answers: {id: string | string[]}, missing: [titles], missingIds }
// An "Jiné" answer is stored as the typed text (it isn't one of the options).
export function cleanAnswers(questions, input) {
  const answers = {};
  const missing = [];
  const missingIds = [];
  const pick = (question, raw) => {
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) return question.other ? text(raw.other, 300) : '';
    const value = String(raw ?? '');
    return question.options.includes(value) ? value : '';
  };
  for (const question of questions) {
    if (question.type === 'section') continue;
    const raw = input?.[question.id];
    let value;
    if (question.type === 'checkbox') value = [...new Set((Array.isArray(raw) ? raw : []).map((item) => pick(question, item)).filter(Boolean))];
    else if (question.type === 'radio' || question.type === 'dropdown') value = pick(question, raw);
    else if (question.type === 'scale') {
      const number = Number(raw);
      value = raw !== '' && raw != null && Number.isInteger(number) && number >= question.scale.min && number <= question.scale.max ? String(number) : '';
    } else if (question.type === 'consent') value = raw === true || raw === 'yes' ? CONSENT_VALUE : '';
    else if (question.type === 'date') value = /^\d{4}-\d{2}-\d{2}$/.test(String(raw || '')) ? String(raw) : '';
    else if (question.type === 'time') value = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(raw || '')) ? String(raw) : '';
    else value = text(raw, question.type === 'paragraph' ? 5000 : 500);
    if (question.required && (Array.isArray(value) ? !value.length : !value)) { missing.push(question.title); missingIds.push(question.id); }
    answers[question.id] = value;
  }
  return { answers, missing, missingIds };
}

// the summary tab: per question, counts for choices / scale, or the answers
export function summarize(questions, responses) {
  return questions.filter((question) => question.type !== 'section').map((question) => {
    const values = responses.map((response) => response.answers?.[question.id]).filter((value) => (Array.isArray(value) ? value.length : value));
    const base = { id: question.id, type: question.type, title: question.title, answered: values.length };
    if (question.type === 'consent') return { ...base, rows: [{ label: CONSENT_VALUE, count: values.length }] };
    if (CHOICE_TYPES.has(question.type) || question.type === 'scale') {
      const keys = question.type === 'scale'
        ? Array.from({ length: question.scale.max - question.scale.min + 1 }, (_, index) => String(question.scale.min + index))
        : [...question.options];
      const counts = Object.fromEntries(keys.map((key) => [key, 0]));
      let other = 0;
      for (const value of values) for (const item of (Array.isArray(value) ? value : [value])) {
        if (Object.hasOwn(counts, item)) counts[item] += 1; else other += 1;
      }
      const rows = keys.map((key) => ({ label: key, count: counts[key] }));
      if (other) rows.push({ label: 'Jiné', count: other, other: true });
      return { ...base, rows };
    }
    return { ...base, samples: values.slice(0, 30).map(String) };
  });
}

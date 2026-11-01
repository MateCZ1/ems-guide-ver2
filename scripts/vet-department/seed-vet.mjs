// Naplní veterinární oddělení přes API webu (stejně jako Chief v prohlížeči).
// Použití: node seed-vet.mjs <baseUrl> <departmentId> [--dry]   (cookie v proměnné EMS_COOKIE)
// Opakované spuštění nic nezdvojí: sekce/stránky se hledají podle názvu a aktualizují.
import { SECTIONS } from './content-pages.mjs';
import { RANKS, TASKS, QUESTION_SECTIONS, RECORD_TYPE, CERT_TYPE, PRICE_SECTION, PUBLIC_PAGE } from './content-rest.mjs';

const [base, departmentId, flag] = process.argv.slice(2);
const cookie = process.env.EMS_COOKIE;
const dry = flag === '--dry';
if (!base || !departmentId || !cookie) { console.error('usage: EMS_COOKIE=… node seed-vet.mjs <baseUrl> <departmentId> [--dry]'); process.exit(1); }

async function api(method, path, body) {
  if (dry && method !== 'GET') { console.log('  [dry]', method, path); return { ok: true }; }
  const res = await fetch(base + path, { method, headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(`${method} ${path} → ${res.status} ${data.error || ''}`);
  return data;
}
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
const PLACEHOLDERS = ['Stručně popište, čím se oddělení zabývá a kdy je vhodné se na něj obrátit.', 'Sem doplňte postupy specifické pro toto oddělení.'];

const page = await api('GET', `/api/department?id=${encodeURIComponent(departmentId)}`);
console.log('Oddělení:', page.department.name);
let sections = page.sections;

// 1) výchozí šablona: smaž jen nedotčené vzorové stránky a prázdné sekce bez stránek
for (const s of sections.filter((x) => x.parentId && PLACEHOLDERS.includes(x.content.trim()))) {
  console.log('- mažu vzorovou stránku', s.title);
  await api('DELETE', '/api/department/sections', { departmentId, id: s.id });
}
sections = (await api('GET', `/api/department?id=${encodeURIComponent(departmentId)}`)).sections;
for (const s of sections.filter((x) => !x.parentId && !x.content.trim() && !SECTIONS.some((t) => same(t.title, x.title)) && !sections.some((p) => p.parentId === x.id))) {
  console.log('- mažu prázdnou sekci', s.title);
  await api('DELETE', '/api/department/sections', { departmentId, id: s.id });
}
sections = (await api('GET', `/api/department?id=${encodeURIComponent(departmentId)}`)).sections;

// 2) sekce a stránky
for (const sec of SECTIONS) {
  let top = sections.find((x) => !x.parentId && same(x.title, sec.title));
  const saved = await api('POST', '/api/department/sections', { departmentId, id: top?.id, title: sec.title, content: sec.content });
  const topId = top?.id || saved.id;
  console.log(top ? '~ sekce' : '+ sekce', sec.title);
  for (const pg of sec.pages) {
    const existing = sections.find((x) => x.parentId === topId && same(x.title, pg.title));
    await api('POST', '/api/department/sections', { departmentId, id: existing?.id, parentId: existing ? undefined : topId, title: pg.title, content: pg.content });
    console.log(existing ? '  ~ stránka' : '  + stránka', pg.title);
  }
}

// 3) hodnosti (zapnout + uložit, stávající se zachovají podle názvu)
const ranksNow = page.ranks || [];
const rankInput = RANKS.map((r) => ({ id: ranksNow.find((x) => same(x.name, r.name))?.id, name: r.name, stage: r.stage }));
const keepOther = ranksNow.filter((x) => !RANKS.some((r) => same(r.name, x.name))).map((x) => ({ id: x.id, name: x.name, stage: x.stage }));
const savedRanks = await api('POST', '/api/department/ranks', { departmentId, ranks: [...rankInput, ...keepOther] });
console.log('+ hodnosti', RANKS.map((r) => r.name).join(', '));
const rankId = (i) => (savedRanks.ranks || []).find((x) => same(x.name, RANKS[i].name))?.id;

// 4) nastavení oddělení: hodnosti zapnout, úvod, připnuté stránky (zbytek beze změny)
sections = dry ? sections : (await api('GET', `/api/department?id=${encodeURIComponent(departmentId)}`)).sections;
const pin = ['Jak oddělení funguje', 'Vitální funkce psa a kočky', 'KPR u psa a kočky', 'Přehled léků a dávek']
  .map((t) => sections.find((x) => x.parentId && same(x.title, t))?.id).filter(Boolean);
await api('POST', '/api/department/settings', {
  departmentId, widgets: page.department.widgets, ranksEnabled: true,
  announcement: page.department.announcement || 'Vítej ve veterinárním oddělení! Začni stránkou „Jak oddělení funguje“ a svým postupem v záložce Postup.',
  pinned: [...new Set([...(page.department.pinned || []), ...pin])].slice(0, 6),
});
console.log('~ nastavení (hodnosti zapnuté, připnuté stránky)');

// 5) postup (checklist) — přidá úkoly, které tam ještě nejsou
const checklist = await api('GET', `/api/department/checklist?departmentId=${encodeURIComponent(departmentId)}`);
const tasksNow = checklist.tasks || [];
const newTasks = TASKS.filter((t) => !tasksNow.some((x) => same(x.title, t.title))).map((t) => ({ stage: t.stage, title: t.title, description: t.description, assignedTo: rankId(t.rank) ? { ranks: [rankId(t.rank)], people: [] } : null }));
await api('POST', '/api/department/checklist/tasks', { departmentId, tasks: [...tasksNow.map((t) => ({ id: t.id, stage: t.stage, title: t.title, description: t.description, assignedTo: t.assignedTo })), ...newTasks] });
console.log('+ úkoly postupu', newTasks.length);

// 6) testy: sekce otázek
const qs = await api('GET', `/api/department/questions?departmentId=${encodeURIComponent(departmentId)}`);
for (const qsec of QUESTION_SECTIONS) {
  let sec = (qs.sections || []).find((x) => same(x.title, qsec.title));
  if (!sec) sec = (await api('POST', '/api/department/question-sections', { departmentId, title: qsec.title })).section;
  await api('POST', '/api/department/questions', { departmentId, topicId: sec?.id, questions: qsec.questions.map(([text, answer]) => ({ text, answer })) });
  console.log('+ otázky', qsec.title, qsec.questions.length);
}

// 7) druh záznamu
const rec = await api('GET', `/api/dept-records?departmentId=${encodeURIComponent(departmentId)}`);
for (const def of [RECORD_TYPE, CERT_TYPE]) {
  const type = (rec.types || []).find((t) => same(t.name, def.name));
  // pole podle návrhu; u existujícího druhu si stejně pojmenovaná pole nechají id (zapsané záznamy nepřijdou o hodnoty)
  const fields = def.fields.map((f) => ({ ...f, id: type?.fields.find((x) => same(x.label, f.label) && x.type !== 'heading')?.id }));
  await api('POST', '/api/dept-records/types', { departmentId, id: type?.id, ...def, fields });
  console.log(type ? '~ druh záznamu' : '+ druh záznamu', def.name);
}

// 8) ceník
const pricing = await api('GET', '/api/pricing');
let psec = (pricing.sections || []).find((s) => same(s.name, PRICE_SECTION.name));
if (!psec) psec = { id: (await api('POST', '/api/admin/pricing/section', { name: PRICE_SECTION.name })).id, items: [] };
for (const [name, price, note] of PRICE_SECTION.items) {
  const item = (psec.items || []).find((i) => same(i.name, name));
  if (item && process.env.KEEP_PRICES) continue; // na ostrém webu se ceny, které už někdo nastavil, nepřepisují
  await api('POST', '/api/admin/pricing/item', { id: item?.id, sectionId: psec.id, name, price: item && process.env.KEEP_PRICES ? item.price : price, note: item ? item.note : note });
}
console.log('+ ceník', PRICE_SECTION.name);

// 9) veřejný web
await api('POST', '/api/department/public-page', { departmentId, ...PUBLIC_PAGE });
console.log('~ veřejná stránka');
console.log('Hotovo.');

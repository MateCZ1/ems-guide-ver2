// Lékařské záznamy: documents a doctor issues to a patient — medical report,
// operation report, discharge summary and sick note.
//   • every kind has a fixed structure (header, numbered sections I.–VIII.,
//     Czech + English headings); the doctor only fills in the fields — like
//     contracts are filled from a template. Diagnoses come from MKN-10
//     (mkn10.json, searched in the form), or a code typed by hand,
//   • who may issue: leadership, and employees from a minimum rank up (a super
//     admin picks the position, by default the first one called "Resident …");
//     everyone else in the intranet can only search and read them,
//   • the patient opens the record on a link without logging in
//     (/zaznam/<token>), or finds it by its ID on /zaznam,
//   • the issuer (or leadership) can correct it or cancel it; only a super
//     admin deletes. The issuer's name carries their titles (issuerName).

import { nextDocNumber } from './doc-numbers.js';

const TOKEN_RE = /^[a-f0-9]{36}$/;
const CODE_RE = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const ICD_RE = /^[A-Z][0-9]{2}(\.[0-9A-Z]{1,2})?$/;
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SETTING_KEY = 'medical_records_min_position';

const ADMISSION = ['Samostatný příchod', 'EMS', 'ALS', 'Policie / jiná složka', 'Překlad z jiného zařízení', 'Jiný'];
const CONDITION = ['Stabilní', 'Nestabilní', 'Kritický'];
const CONSCIOUSNESS = ['Při vědomí', 'Somnolence', 'Sopor', 'Bezvědomí'];
const ORIENTATION = ['Osobou', 'Místem', 'Časem', 'Situací'];
const ANESTHESIA = ['Lokální', 'Celková', 'Regionální (svodná)', 'Analgosedace', 'Neprovedena'];
const DISPOSITION = [
  'Propuštění do domácí péče (Discharged Home)', 'Hospitalizace (Hospital Admission)', 'Překlad na ICU (Intensive Care Unit)',
  'Překlad na jiné oddělení (Internal Transfer)', 'Propuštění na negativní reverz (Against Medical Advice)', 'Předání jinému zdravotnickému zařízení (Transfer of Care)',
  'Úmrtí pacienta (Death)',
];
const DIED = DISPOSITION[6];
const DEATH_PLACE = ['Operační sál', 'Urgentní příjem', 'JIP / ICU', 'Standardní oddělení', 'Jiné'];
const DEATH_CIRCUMSTANCE = ['Během neúspěšné resuscitace', 'Během operačního výkonu', 'Po ukončení léčby (bez resuscitace)', 'Jiné'];
const DEATH_BODY = ['Předáno koronerovi k ohledání a pitvě', 'Bez pitvy — předáno k vydání pozůstalým'];
const TREATMENT = ['Ambulantně (bez nutnosti operace)', 'Operativně'];
const STAY_CONDITION = ['Zlepšený', 'Stabilní', 'Nezměněný', 'Zhoršený'];
const STAY_END = ['Do domácí péče', 'Na negativní reverz', 'Do jiného zdravotnického zařízení'];
// Poučení pacienta: [key, heading, what the patient reads] — the form pre-ticks them from the diagnoses,
// procedures and drugs, the doctor changes what doesn't fit
export const INSTRUCTION_BLOCKS = [
  ['wound', 'Péče o ránu', 'Ránu udržovat v suchu a čistotě, převaz 1× denně. Extrakce stehů za 7–10 dní.'],
  ['fracture', 'Zlomenina a fixace', 'Končetinu nezatěžovat a udržovat ve zvýšené poloze, fixaci nesundávat. Sledovat prokrvení, hybnost a citlivost prstů.'],
  ['head', 'Poranění hlavy', 'Následujících 24 hodin pod dohledem další osoby, klidový režim, neřídit motorové vozidlo.'],
  ['burn', 'Popáleniny', 'Popálená místa nevystavovat slunci, puchýře nepropichovat, převazy dle doporučení.'],
  ['surgery', 'Po operaci', 'Klidový režim, bez fyzické zátěže a zvedání břemen po dobu 14 dní.'],
  ['sedation', 'Po podání analgetik či sedace', 'Do druhého dne neřídit motorové vozidlo a neobsluhovat stroje.'],
  ['antibiotics', 'Antibiotika', 'Předepsaná antibiotika užívat celou dobu léčby, i když potíže ustoupí.'],
  ['warning', 'Varovné příznaky', 'Při zhoršení bolesti, horečce, krvácení, zarudnutí nebo otoku rány, poruše citlivosti či prokrvení se neprodleně dostavte na urgentní příjem nebo volejte 911.'],
];
export const FOLLOWUPS = [['2d', 'Kontrola za 2 dny'], ['7d', 'Kontrola za 7 dní'], ['14d', 'Kontrola za 14 dní'], ['need', 'Kontrola dle potřeby'], ['gp', 'Kontrola u praktického lékaře']];
export const MED_ROUTES = ['IV', 'IM', 'PO', 'SC', 'IO', 'SL', 'IN', 'inhalačně', 'rektálně', 'lokálně'];
const VITALS = [['bp', 'TK (BP)', 'mmHg', '120/80'], ['hr', 'SF (HR)', '/min', '80'], ['rr', 'DF (RR)', '/min', '16'], ['spo2', 'SpO₂', '%', '98'], ['temp', 'Tělesná teplota', '°C', '36,8'], ['gcs', 'GCS', '/15', '15']];

// The structure of each kind. `header` fields sit in the box under the title
// (with the patient, the physician and the department, which every kind has);
// `sections` are the numbered parts. Field types: line, text, date, datetime,
// select, checks (several), choice (one, printed as a checklist), vitals,
// meds (table), icd (one diagnosis), icdList (several).
export const MEDICAL_RECORD_KINDS = {
  report: {
    label: 'Lékařská zpráva', en: 'Medical Examination & Treatment Report', enOperative: 'Medical Examination, Treatment & Operative Report',
    header: [
      { key: 'examAt', label: 'Datum a čas vyšetření', type: 'datetime', required: true },
      { key: 'admission', label: 'Způsob přijetí', type: 'select', options: ADMISSION },
    ],
    sections: [
      { title: 'Anamnéza', en: 'Anamnesis', fields: [
        { key: 'chief', label: 'Důvod přijetí (Chief Complaint)', type: 'text', placeholder: 'Stručné uvedení hlavního zdravotního problému.' },
        { key: 'hpi', label: 'Nynější onemocnění (History of Present Illness)', type: 'text', placeholder: 'Okolnosti vzniku obtíží nebo poranění, jejich průběh a stav pacienta při přijetí.' },
        { key: 'personal', label: 'Osobní anamnéza', type: 'line', empty: 'Nezjištěna' },
        { key: 'allergy', label: 'Alergologická anamnéza', type: 'line', empty: 'Nezjištěna' },
        { key: 'chronicMeds', label: 'Chronická medikace', type: 'line', empty: 'Nezjištěna' },
      ] },
      { title: 'Objektivní nález', en: 'Physical Examination', fields: [
        { key: 'condition', label: 'Celkový stav', type: 'select', options: CONDITION },
        { key: 'consciousness', label: 'Vědomí', type: 'select', options: CONSCIOUSNESS },
        { key: 'orientation', label: 'Orientace', type: 'checks', options: ORIENTATION },
        { key: 'vitals', label: 'Vitální funkce', type: 'vitals' },
        { key: 'local', label: 'Lokální nález (Status Localis)', type: 'text', placeholder: 'Objektivní popis poranění, lokalizace, rozsahu, krvácení a stavu okolních tkání.' },
        { key: 'neuro', label: 'Neurologický a neurovaskulární nález', type: 'text', placeholder: 'Reakce zornic, motorika, citlivost, prokrvení končetin…' },
      ] },
      { title: 'Diagnostická vyšetření', en: 'Diagnostics', fields: [
        { key: 'tests', label: 'Provedená vyšetření', type: 'text', placeholder: 'Např. RTG, CT, SONO, EKG, laboratorní vyšetření.', empty: 'Neprovedena' },
        { key: 'results', label: 'Výsledky vyšetření', type: 'text', placeholder: 'Zjištěné nálezy, případně vyloučená poranění.' },
      ] },
      { title: 'Diagnóza', en: 'Diagnosis', fields: [
        { key: 'mainDx', label: 'Hlavní diagnóza', type: 'icd', required: true },
        { key: 'otherDx', label: 'Vedlejší diagnózy', type: 'icdList', empty: 'Nejsou' },
      ] },
      { title: 'Terapeutický postup', en: 'Treatment', fields: [
        { key: 'treatment', label: 'Řešeno', type: 'select', options: TREATMENT, required: true },
        { key: 'procedures', label: 'Provedené zákroky', type: 'text', placeholder: 'Chronologický popis léčebných úkonů, výkonů, revizí, sutur…' },
        { key: 'meds', label: 'Farmakoterapie', type: 'meds' },
        { key: 'anesthesia', label: 'Anestezie', type: 'select', options: ANESTHESIA },
        { key: 'course', label: 'Průběh léčby', type: 'text', placeholder: 'Reakce pacienta na léčbu, případné komplikace a aktuální stav.' },
      ] },
      // only when the patient was operated on — the former operation report, now part of the record
      { title: 'Operační výkon', en: 'Operative Report', when: { key: 'treatment', value: TREATMENT[1] }, fields: [
        { key: 'opAt', label: 'Datum a čas zahájení operace', type: 'datetime', required: true },
        { key: 'opDuration', label: 'Délka výkonu', type: 'line', placeholder: 'např. 75 min' },
        { key: 'opUrgency', label: 'Naléhavost', type: 'select', options: ['Plánovaná (elektivní)', 'Akutní', 'Neodkladná (emergentní)'] },
        { key: 'opProcedure', label: 'Název výkonu', type: 'line', required: true },
        { key: 'opIndication', label: 'Indikace k výkonu', type: 'text', placeholder: 'Proč se operuje — klinický stav, nálezy, selhání konzervativní léčby…' },
        { key: 'opPosition', label: 'Poloha pacienta', type: 'line', placeholder: 'např. na zádech' },
        { key: 'opAtb', label: 'ATB profylaxe', type: 'line', empty: 'Nepodána' },
        { key: 'opTechnique', label: 'Průběh operace', type: 'text', required: true, placeholder: 'Přístup, postup, ošetření, uzávěr rány…' },
        { key: 'opFindings', label: 'Peroperační nález', type: 'text' },
        { key: 'opComplications', label: 'Peroperační komplikace', type: 'line', empty: 'Bez komplikací' },
        { key: 'opBloodloss', label: 'Krevní ztráta', type: 'line', placeholder: 'např. 150 ml' },
        { key: 'opTransfusion', label: 'Krevní deriváty', type: 'line', empty: 'Nepodány' },
        { key: 'opDrains', label: 'Drény', type: 'line', empty: 'Nezavedeny' },
        { key: 'opSpecimen', label: 'Materiál k histologii', type: 'line', empty: 'Neodeslán' },
        { key: 'opTransfer', label: 'Překlad po výkonu', type: 'select', options: ['Dospávací pokoj (PACU)', 'JIP / ICU', 'Standardní oddělení', 'Ambulantní propuštění'] },
      ] },
      { title: 'Další postup', en: 'Management Plan', fields: [
        { key: 'plan', label: '', type: 'text', placeholder: 'Plán následné léčby, monitorace, kontrol, konzilií…' },
      ] },
      { title: 'Závěrečná epikríza', en: 'Clinical Summary', fields: [
        { key: 'summary', label: '', type: 'text', placeholder: 'Stručné shrnutí: důvod přijetí, diagnostika, výkony, léčba a stav při ukončení ošetření.' },
      ] },
      { title: 'Ukončení ošetření', en: 'Disposition', fields: [
        { key: 'outcome', label: 'Výsledek ošetření', type: 'line' },
        { key: 'disposition', label: 'Způsob ukončení péče', type: 'choice', options: DISPOSITION },
        { key: 'advice', label: 'Doporučení pacientovi', type: 'text', placeholder: 'Režim, kontroly, medikace a varovné příznaky vyžadující neodkladnou pomoc.' },
      ] },
      // a short stay on the ICU / a ward — here minutes, not days; written on the sheet as one sentence
      { key: 'stay', title: 'Průběh hospitalizace', en: 'Hospital Stay', when: { key: 'disposition', values: [DISPOSITION[1], DISPOSITION[2], DISPOSITION[3]] }, fields: [
        { key: 'stayFrom', label: 'Přijetí na oddělení', type: 'datetime' },
        { key: 'stayTo', label: 'Propuštění', type: 'datetime' },
        { key: 'stayCourse', label: 'Průběh pobytu', type: 'line', placeholder: 'např. bez komplikací, oběhově stabilní' },
        { key: 'stayCondition', label: 'Stav při propuštění', type: 'select', options: STAY_CONDITION },
        { key: 'stayEnd', label: 'Propuštěn/a', type: 'select', options: STAY_END },
      ] },
      // the patient died (e.g. in the operating theatre during resuscitation) — written as sentences on the sheet
      { key: 'death', title: 'Úmrtí pacienta', en: 'Death', when: { key: 'disposition', values: [DIED] }, fields: [
        { key: 'deathAt', label: 'Datum a čas úmrtí', type: 'datetime', required: true },
        { key: 'deathPlace', label: 'Místo úmrtí', type: 'select', options: DEATH_PLACE },
        { key: 'deathCircumstance', label: 'Okolnosti', type: 'select', options: DEATH_CIRCUMSTANCE },
        { key: 'cprDuration', label: 'Délka resuscitace', type: 'line', placeholder: 'např. 35 min' },
        { key: 'cprCourse', label: 'Průběh resuscitace', type: 'text', placeholder: 'Zahájení KPR, rytmus, defibrilace, podané léky (adrenalin…), zajištění dýchacích cest, kdy a proč byla KPR ukončena.' },
        { key: 'deathCause', label: 'Bezprostřední příčina smrti', type: 'line', placeholder: 'např. srdeční zástava při otravě lewisitem' },
        { key: 'deathBody', label: 'Další postup', type: 'select', options: DEATH_BODY },
      ] },
      // only on records written since it exists (older ones stay as they were); never when the patient died
      { key: 'instructions', title: 'Poučení pacienta', en: 'Patient Instructions', newOnly: true, unless: { key: 'disposition', values: [DIED] }, fields: [
        { key: 'instructions', label: '', type: 'instructions', blocks: INSTRUCTION_BLOCKS, followups: FOLLOWUPS },
      ] },
    ],
  },
  // merged into "Lékařská zpráva" (section Operační výkon); kept so records issued before still open
  surgery: {
    label: 'Operační protokol', en: 'Operative Report', legacy: true,
    header: [
      { key: 'opAt', label: 'Datum a čas zahájení operace', type: 'datetime', required: true },
      { key: 'duration', label: 'Délka výkonu', type: 'line', placeholder: 'např. 75 min' },
      { key: 'urgency', label: 'Naléhavost', type: 'select', options: ['Plánovaná (elektivní)', 'Akutní', 'Neodkladná (emergentní)'] },
      { key: 'assistants', label: 'Asistence', type: 'line' },
      { key: 'anesthesiologist', label: 'Anesteziolog', type: 'line' },
      { key: 'scrub', label: 'Instrumentace', type: 'line' },
    ],
    sections: [
      { title: 'Předoperační diagnóza', en: 'Preoperative Diagnosis', fields: [
        { key: 'preDx', label: 'Hlavní diagnóza', type: 'icd', required: true },
        { key: 'preOther', label: 'Vedlejší diagnózy', type: 'icdList', empty: 'Nejsou' },
      ] },
      { title: 'Indikace k výkonu', en: 'Indication', fields: [
        { key: 'indication', label: '', type: 'text', placeholder: 'Proč se operuje — klinický stav, nálezy, selhání konzervativní léčby…' },
      ] },
      { title: 'Výkon', en: 'Procedure', fields: [
        { key: 'procedure', label: 'Název výkonu', type: 'line', required: true },
        { key: 'anesthesia', label: 'Anestezie', type: 'select', options: ANESTHESIA },
        { key: 'position', label: 'Poloha pacienta', type: 'line', placeholder: 'např. na zádech' },
        { key: 'atb', label: 'ATB profylaxe', type: 'line', empty: 'Nepodána' },
      ] },
      { title: 'Popis výkonu', en: 'Operative Technique', fields: [
        { key: 'technique', label: 'Průběh operace', type: 'text', required: true, placeholder: 'Přístup, postup, ošetření, uzávěr rány…' },
        { key: 'findings', label: 'Peroperační nález', type: 'text' },
      ] },
      { title: 'Pooperační diagnóza', en: 'Postoperative Diagnosis', fields: [
        { key: 'postDx', label: 'Pooperační diagnóza', type: 'icd', empty: 'Shodná s předoperační diagnózou', hint: 'prázdné = shodná s předoperační' },
      ] },
      { title: 'Komplikace a ztráty', en: 'Complications', fields: [
        { key: 'complications', label: 'Peroperační komplikace', type: 'line', empty: 'Bez komplikací' },
        { key: 'bloodloss', label: 'Krevní ztráta', type: 'line', placeholder: 'např. 150 ml' },
        { key: 'transfusion', label: 'Krevní deriváty', type: 'line', empty: 'Nepodány' },
        { key: 'drains', label: 'Drény', type: 'line', empty: 'Nezavedeny' },
        { key: 'specimen', label: 'Materiál k histologii', type: 'line', empty: 'Neodeslán' },
      ] },
      { title: 'Pooperační péče', en: 'Postoperative Care', fields: [
        { key: 'transferTo', label: 'Překlad po výkonu', type: 'select', options: ['Dospávací pokoj (PACU)', 'JIP / ICU', 'Standardní oddělení', 'Ambulantní propuštění'] },
        { key: 'meds', label: 'Pooperační medikace', type: 'meds' },
        { key: 'plan', label: 'Pooperační plán a doporučení', type: 'text' },
      ] },
      { title: 'Závěr', en: 'Summary', fields: [
        { key: 'summary', label: '', type: 'text', placeholder: 'Stručné shrnutí výkonu a stavu pacienta po operaci.' },
      ] },
    ],
  },
  discharge: {
    label: 'Propouštěcí zpráva', en: 'Discharge Summary',
    header: [
      { key: 'admittedAt', label: 'Datum a čas přijetí', type: 'datetime', required: true },
      { key: 'dischargedAt', label: 'Datum a čas propuštění', type: 'datetime', required: true },
      { key: 'admission', label: 'Způsob přijetí', type: 'select', options: ADMISSION },
    ],
    sections: [
      { title: 'Diagnózy', en: 'Diagnoses', fields: [
        { key: 'mainDx', label: 'Hlavní diagnóza', type: 'icd', required: true },
        { key: 'otherDx', label: 'Vedlejší diagnózy', type: 'icdList', empty: 'Nejsou' },
      ] },
      { title: 'Důvod přijetí', en: 'Reason for Admission', fields: [
        { key: 'reason', label: '', type: 'text' },
      ] },
      { title: 'Průběh hospitalizace', en: 'Hospital Course', fields: [
        { key: 'course', label: '', type: 'text', required: true },
      ] },
      { title: 'Výkony a vyšetření', en: 'Procedures & Diagnostics', fields: [
        { key: 'procedures', label: 'Provedené výkony', type: 'text', empty: 'Neprovedeny' },
        { key: 'tests', label: 'Provedená vyšetření a výsledky', type: 'text' },
      ] },
      { title: 'Stav při propuštění', en: 'Condition at Discharge', fields: [
        { key: 'condition', label: 'Celkový stav', type: 'select', options: ['Zlepšený', 'Stabilní', 'Nezměněný', 'Zhoršený'] },
        { key: 'vitals', label: 'Vitální funkce', type: 'vitals' },
        { key: 'status', label: 'Popis stavu', type: 'text' },
      ] },
      { title: 'Medikace při propuštění', en: 'Discharge Medication', fields: [
        { key: 'meds', label: '', type: 'meds' },
      ] },
      { title: 'Doporučení', en: 'Recommendations', fields: [
        { key: 'regime', label: 'Režimová opatření', type: 'text' },
        { key: 'followup', label: 'Kontrolní vyšetření', type: 'line' },
        { key: 'incapacity', label: 'Pracovní neschopnost', type: 'select', options: ['Ne', 'Ano – vystaveno potvrzení', 'Ano – pokračuje u ošetřujícího lékaře'] },
        { key: 'warning', label: 'Varovné příznaky', type: 'text', placeholder: 'Kdy se má pacient neprodleně vrátit nebo volat 911.' },
      ] },
      { title: 'Ukončení hospitalizace', en: 'Disposition', fields: [
        { key: 'disposition', label: 'Způsob ukončení péče', type: 'choice', options: DISPOSITION },
      ] },
    ],
  },
  sickleave: {
    label: 'Potvrzení o dočasné pracovní neschopnosti', en: 'Certificate of Temporary Incapacity for Work',
    header: [
      { key: 'employer', label: 'Zaměstnavatel', type: 'line' },
    ],
    sections: [
      { title: 'Pracovní neschopnost', en: 'Incapacity for Work', fields: [
        { key: 'from', label: 'Od', type: 'date', required: true },
        { key: 'to', label: 'Předpokládaně do', type: 'date', empty: 'Do odvolání', hint: 'prázdné = do odvolání' },
        { key: 'cause', label: 'Důvod', type: 'select', options: ['Nemoc', 'Úraz', 'Pracovní úraz', 'Ošetřování člena rodiny', 'Jiný'] },
      ] },
      { title: 'Diagnóza', en: 'Diagnosis', fields: [
        { key: 'mainDx', label: 'Diagnóza', type: 'icd', empty: 'Neuvádí se', hint: 'nepovinné — zaměstnavateli se běžně neuvádí' },
      ] },
      { title: 'Léčebný režim', en: 'Treatment Regime', fields: [
        { key: 'outings', label: 'Vycházky', type: 'select', options: ['Nepovoleny', 'Povoleny'] },
        { key: 'regime', label: 'Režim a omezení', type: 'text', placeholder: 'např. klidový režim, bez fyzické zátěže a řízení vozidla' },
      ] },
      { title: 'Kontrola', en: 'Follow-up', fields: [
        { key: 'followupOn', label: 'Datum kontroly', type: 'date' },
        { key: 'followupPlace', label: 'Místo kontroly', type: 'line' },
      ] },
    ],
  },
};
// a section with `when` (e.g. Operační výkon) counts only when that answer was given
const sectionShown = (section, fields) => (!section.when || (section.when.values || [section.when.value]).includes(fields[section.when.key]))
  && (!section.unless || !section.unless.values.includes(fields[section.unless.key]))
  && (!section.newOnly || Boolean(fields[section.key] && typeof fields[section.key] === 'object'));
const kindFields = (kind, raw = null) => [...kind.header, ...kind.sections.filter((section) => !raw || sectionShown(section, raw)).flatMap((section) => section.fields)];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function createMedicalRecords(h) {
  const esc = h.escapeHtml;
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const text = (value, max) => String(value ?? '').replace(/\r/g, '').trim().slice(0, max);
  const randomHex = (bytes) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const newCode = () => {
    const pick = Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('');
    return `${pick.slice(0, 4)}-${pick.slice(4)}`;
  };
  const siteBase = (env, request) => String(env.SITE_URL || '').trim().replace(/\/+$/, '') || (request ? new URL(request.url).origin : '');
  const publicUrl = (env, token, request) => `${siteBase(env, request)}/zaznam/${token}`;
  const parseFields = (json) => { try { const value = JSON.parse(json || '{}'); return value && typeof value === 'object' ? value : {}; } catch { return {}; } };

  // ---------- who may issue ----------
  async function rankRule(env) {
    const [positions, row] = await Promise.all([
      h.loadRosterPositions(env),
      env.DB.prepare('SELECT value FROM bot_config WHERE key = ?1').bind(SETTING_KEY).first().catch(() => null),
    ]);
    const chosen = positions.find((p) => p.id === row?.value) || positions.find((p) => /resident/i.test(p.name)) || null;
    return { positions, min: chosen };
  }
  async function canIssue(env, session, rule = null) {
    if (h.isAdmin(session)) return true;
    const { positions, min } = rule || await rankRule(env);
    if (!min) return false;
    const member = await env.DB.prepare('SELECT tag FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
    if (!member?.tag) return false;
    // several positions can share a tag; the member ranks as the highest of them
    const orders = positions.filter((p) => p.tag === member.tag).map((p) => Number(p.sort_order));
    return orders.length > 0 && Math.min(...orders) <= Number(min.sort_order);
  }

  // ---------- the sheet (the intranet and the public page show the same) ----------
  const day = (ymd) => (h.isYmd(ymd) ? ymd.split('-').map(Number).reverse().map((n, i) => (i < 2 ? String(n).padStart(2, '0') : n)).join('.') : '');
  const dateTime = (value) => (DATETIME_RE.test(String(value || '')) ? `${day(value.slice(0, 10))} – ${value.slice(11, 16)}` : '');
  const paragraphs = (value) => esc(value).split(/\n{2,}/).map((block) => `<p>${block.replace(/\n/g, '<br>')}</p>`).join('');
  const ageOn = (birth, on) => {
    if (!h.isYmd(birth)) return null;
    const [by, bm, bd] = birth.split('-').map(Number); const [y, m, d] = on.split('-').map(Number);
    return y - by - ((m < bm || (m === bm && d < bd)) ? 1 : 0);
  };
  const recordDay = (r) => {
    const f = r.fields || {};
    const first = [f.examAt, f.opAt, f.admittedAt].find((v) => DATETIME_RE.test(String(v || '')));
    return first ? first.slice(0, 10) : h.pragueDate(new Date(r.createdAt || Date.now()));
  };
  const departmentEn = (r) => (r.departmentNameEn || 'Emergency Medicine').replace(/^department of\s+/i, '');

  // a measured value with its unit right after the number: "14 (UPV)" + "/min" → "14/min (UPV)"
  const withUnit = (value, unit) => {
    const v = String(value || '').trim();
    const join = unit.startsWith('/') ? unit : ` ${unit}`;
    const m = /^([\d.,/]+)\s*(.*)$/.exec(v);
    if (!m) return `${v}${join}`;
    let rest = m[2].trim();
    if (rest.toLowerCase().startsWith(unit.toLowerCase())) rest = rest.slice(unit.length).trim(); // the unit typed by hand too
    return `${m[1]}${join}${rest ? ` ${rest}` : ''}`;
  };
  // routes the way Czech records write them (the form offers IV, IM… as buttons)
  const ROUTE_CZ = { IV: 'i.v.', IM: 'i.m.', PO: 'p.o.', SC: 's.c.', IO: 'i.o.', SL: 's.l.', IN: 'i.n.' };
  const routeCz = (route) => ROUTE_CZ[String(route || '').trim().toUpperCase()] || String(route || '').trim();
  // orientation in words: "plně orientován (osobou, místem, časem i situací)"; can't be judged without consciousness
  const ORIENT_WORDS = { Osobou: 'osobou', Místem: 'místem', Časem: 'časem', Situací: 'situací' };
  function orientationText(f) {
    if (['Bezvědomí', 'Sopor'].includes(f.consciousness)) return 'nelze hodnotit (porucha vědomí)';
    const picked = (Array.isArray(f.orientation) ? f.orientation : []).filter((x) => ORIENT_WORDS[x]);
    if (!picked.length) return '';
    const o = f._sex === 'žena' ? 'orientována' : f._sex === 'muž' ? 'orientován' : 'orientován/a';
    const words = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} i ${list[list.length - 1]}`);
    const yes = ORIENTATION.filter((x) => picked.includes(x)).map((x) => ORIENT_WORDS[x]);
    const no = ORIENTATION.filter((x) => !picked.includes(x)).map((x) => ORIENT_WORDS[x]);
    if (!no.length) return `plně ${o} (${words(yes)})`;
    return `${o} ${words(yes)}, ne${o} ${words(no)}`;
  }
  // he / she / unknown in a phrase: přijat → přijata / přijat/a
  const sexed = (f) => {
    const woman = f._sex === 'žena'; const man = f._sex === 'muž';
    return { P: woman ? 'Pacientka' : man ? 'Pacient' : 'Pacient/ka', a: (base) => `${base}${woman ? 'a' : man ? '' : '/a'}` };
  };
  const clock = (value, sameDayAs) => (DATETIME_RE.test(String(value || ''))
    ? (String(sameDayAs || '').slice(0, 10) === value.slice(0, 10) ? `v ${value.slice(11, 16)}` : `dne ${day(value.slice(0, 10))} v ${value.slice(11, 16)}`) : '');
  const STATE_LOC = { Zlepšený: 'zlepšeném', Stabilní: 'stabilním', Nezměněný: 'nezměněném', Zhoršený: 'zhoršeném' };
  // "Pacient přijat na JIP v 22:40. Bez komplikací. Propuštěn v 22:58 do domácí péče ve stavu zlepšeném."
  function stayText(f) {
    const { P, a } = sexed(f);
    const unit = f.disposition === DISPOSITION[2] ? 'na JIP' : f.disposition === DISPOSITION[3] ? 'na jiné oddělení' : 'k hospitalizaci';
    const from = clock(f.stayFrom, f.examAt);
    const to = clock(f.stayTo, f.stayFrom || f.examAt);
    const where = { [STAY_END[0]]: 'do domácí péče', [STAY_END[1]]: 'na negativní reverz', [STAY_END[2]]: 'do jiného zdravotnického zařízení' }[f.stayEnd] || '';
    const course = String(f.stayCourse || '').trim().replace(/[.\s]+$/, '');
    return [
      `${P} ${a('přijat')} ${unit}${from ? ` ${from}` : ''}.`,
      course && `${course.charAt(0).toLocaleUpperCase('cs')}${course.slice(1)}.`,
      (to || where || f.stayCondition) && `${a('Propuštěn')}${to ? ` ${to}` : ''}${where ? ` ${where}` : ''}${STATE_LOC[f.stayCondition] ? ` ve stavu ${STATE_LOC[f.stayCondition]}` : ''}.`,
    ].filter(Boolean).join(' ');
  }
  // "Pacient zemřel v 21:14 na operačním sále během neúspěšné resuscitace (KPR 35 min). Bezprostřední příčina smrti: … Tělo předáno koronerovi k ohledání a pitvě."
  function deathText(f) {
    const { P, a } = sexed(f);
    const when = clock(f.deathAt, f.examAt);
    const where = { [DEATH_PLACE[0]]: 'na operačním sále', [DEATH_PLACE[1]]: 'na urgentním příjmu', [DEATH_PLACE[2]]: 'na JIP', [DEATH_PLACE[3]]: 'na standardním oddělení' }[f.deathPlace] || '';
    const how = { [DEATH_CIRCUMSTANCE[0]]: 'během neúspěšné resuscitace', [DEATH_CIRCUMSTANCE[1]]: 'během operačního výkonu', [DEATH_CIRCUMSTANCE[2]]: 'po ukončení léčby' }[f.deathCircumstance] || '';
    const cpr = String(f.cprDuration || '').trim();
    const cause = String(f.deathCause || '').trim().replace(/[.\s]+$/, '');
    const body = { [DEATH_BODY[0]]: 'Tělo předáno koronerovi k ohledání a pitvě.', [DEATH_BODY[1]]: 'Pitva nebyla indikována, tělo předáno k vydání pozůstalým.' }[f.deathBody] || '';
    return [
      `${P} ${a('zemřel')}${when ? ` ${when}` : ''}${where ? ` ${where}` : ''}${how ? ` ${how}` : ''}${cpr ? ` (KPR ${cpr})` : ''}.`,
      cause && `Bezprostřední příčina smrti: ${cause}.`,
      body,
    ].filter(Boolean).join(' ');
  }
  // the instructions: the ticked blocks, the follow-up, and that the patient understood
  function instructionsOf(f) {
    const ins = f.instructions || {};
    const { P, a } = sexed(f);
    const blocks = INSTRUCTION_BLOCKS.filter(([key]) => (ins.items || []).includes(key));
    const follow = (FOLLOWUPS.find(([key]) => key === ins.followup)?.[1] || '').replace(/^Kontrola /, ''); // under the heading "Kontrola:"
    const followText = [follow, ins.followupNote].filter(Boolean).join(' – ');
    const ack = f.disposition === DISPOSITION[4]
      ? `${P} ${a('byl')} ${a('poučen')} o možných rizicích předčasného ukončení péče včetně ohrožení zdraví a života, poučení ${a('porozuměl')} a další péči ${a('odmítl')}.`
      : `${P} ${a('byl')} o dalším postupu ${a('poučen')}, poučení ${a('porozuměl')}.`;
    return { blocks, followText, ack };
  }
  const displayName = (name) => String(name || '').trim().split(/(\s+|-)/).map((part) => (part && /\p{Ll}/u.test(part[0]) ? part[0].toLocaleUpperCase('cs') + part.slice(1) : part)).join('');
  // a field left empty (used to fold a section where nothing was written)
  function isEmptyValue(field, value) {
    if (value == null) return true;
    if (field.type === 'vitals') return !Object.values(value || {}).some((v) => String(v || '').trim());
    if (field.type === 'meds') return !(Array.isArray(value) && value.some((row) => row && row.name));
    if (field.type === 'checks') return !(Array.isArray(value) && value.length);
    if (field.type === 'icd') return !(value.code || value.name);
    if (field.type === 'icdList') return !(Array.isArray(value) && value.some((row) => row && (row.code || row.name)));
    return !String(value).trim();
  }

  // a field's value as it reads on the sheet ('' when nothing was filled in)
  function valueHtml(field, value) {
    switch (field.type) {
      case 'date': return esc(day(value));
      case 'datetime': return esc(dateTime(value));
      case 'checks': return esc(Array.isArray(value) ? value.join(', ') : typeof value === 'string' ? value : '');
      case 'icd': return value && (value.code || value.name) ? `${esc(value.name || '')}${value.code ? ` <span class="mr-icd">MKN-10: <b>${esc(value.code)}</b></span>` : ''}` : '';
      default: return typeof value === 'string' ? esc(value) : '';
    }
  }
  const emptyHtml = (field) => `<span class="mr-empty">${esc(field.empty || 'Neuvedeno')}</span>`;

  function fieldHtml(field, value) {
    const label = field.label ? `<span class="mr-label">${esc(field.label)}:</span>` : '';
    if (field.type === 'text') {
      const body = String(value || '').trim() ? paragraphs(value) : `<p>${emptyHtml(field)}</p>`;
      return `<div class="mr-item mr-block">${label}${body}</div>`;
    }
    if (field.type === 'vitals') {
      const v = value && typeof value === 'object' ? value : {};
      const measured = VITALS.filter(([key]) => String(v[key] || '').trim());
      return `<div class="mr-item mr-block">${label}${measured.length ? `<ul class="mr-vitals">${measured.map(([key, name, unit]) => `<li><span>${esc(name)}</span><b>${esc(withUnit(v[key], unit))}</b></li>`).join('')}</ul>` : `<p>${emptyHtml({ empty: 'Nezaznamenány' })}</p>`}</div>`;
    }
    if (field.type === 'meds') {
      const rows = (Array.isArray(value) ? value : []).filter((row) => row && row.name);
      return `<div class="mr-item mr-block">${label}${rows.length
        ? `<table class="mr-table"><thead><tr><th>Léčivý přípravek</th><th>Dávka</th><th>Způsob podání</th></tr></thead><tbody>${rows.map((row) => `<tr><td>${esc(row.name)}</td><td>${esc(row.dose || '—')}</td><td>${esc(routeCz(row.route) || '—')}</td></tr>`).join('')}</tbody></table>`
        : `<p>${emptyHtml({ empty: 'Bez farmakoterapie' })}</p>`}</div>`;
    }
    if (field.type === 'choice') {
      return `<div class="mr-item mr-row">${label} <span class="mr-value">${value ? esc(value) : emptyHtml(field)}</span></div>`;
    }
    if (field.type === 'icdList') {
      const rows = (Array.isArray(value) ? value : []).filter((row) => row && (row.code || row.name));
      return `<div class="mr-item mr-block">${label}${rows.length ? `<ul class="mr-dx">${rows.map((row) => `<li>${row.code ? `<b>${esc(row.code)}</b> ` : ''}${esc(row.name || '')}</li>`).join('')}</ul>` : `<p>${emptyHtml(field)}</p>`}</div>`;
    }
    if (field.type === 'icd') {
      const shown = valueHtml(field, value);
      return `<div class="mr-item mr-block">${label}<p class="mr-dx-main">${shown || emptyHtml(field)}</p></div>`;
    }
    const shown = valueHtml(field, value);
    return `<div class="mr-item mr-row">${label} <span class="mr-value">${shown || emptyHtml(field)}</span></div>`;
  }

  function sheetHtml(r, env, request) {
    const kind = MEDICAL_RECORD_KINDS[r.kind] || MEDICAL_RECORD_KINDS.report;
    const f = r.fields || {};
    const age = ageOn(r.patientBirth, recordDay(r));
    const team = Array.isArray(f._team) ? f._team : [];
    const headerRows = [
      ['Číslo zdravotnického záznamu', esc(r.number || 'přidělí se při vystavení')],
      ['Jméno pacienta', `<b>${esc(displayName(r.patientName) || '…')}</b>`],
      ['Datum narození / věk', h.isYmd(r.patientBirth) ? `${esc(day(r.patientBirth))}${age != null && age >= 0 ? ` / ${age} let` : ''}` : emptyHtml({ empty: 'Nezjištěno' })],
      ...(['muž', 'žena'].includes(f._sex) ? [['Pohlaví', esc(f._sex)]] : []),
      ...kind.header.map((field) => [field.label, valueHtml(field, f[field.key]) || emptyHtml(field)]),
      [r.kind === 'surgery' ? 'Operatér' : 'Ošetřující lékař', esc(r.issuedByName || '')],
      ['Oddělení', esc(r.departmentName || 'Emergency Medicine')],
      ...(team.length ? [['Zúčastnění lékaři', team.map((m) => esc(m.name)).join('<br>')]] : []),
    ];
    const woman = f._sex === 'žena'; const man = f._sex === 'muž';
    const lead = r.kind === 'sickleave'
      ? `<p class="mr-lead">Potvrzuji, že ${woman ? 'pacientka' : man ? 'pacient' : 'pacient/ka'} <b>${esc(displayName(r.patientName) || '…')}</b> je od <b>${esc(day(f.from) || '…')}</b> ${f.to ? `předpokládaně do <b>${esc(day(f.to))}</b>` : '<b>do odvolání</b>'} v dočasné pracovní neschopnosti a není ${woman ? 'schopna' : man ? 'schopen' : 'schopen/schopna'} vykonávat své zaměstnání.</p>` : '';
    const shownSections = kind.sections.filter((section) => sectionShown(section, f));
    const shownValue = (field) => (field.key === 'orientation' && field.type === 'checks' ? orientationText(f) : f[field.key]);
    // a section where nothing was written reads as one line, not a column of "Neuvedeno"
    const sectionBody = (section) => {
      if (section.key === 'stay') return `<div class="mr-item mr-block"><p>${esc(stayText(f))}</p></div>`;
      if (section.key === 'death') return `<div class="mr-item mr-block"><p>${esc(deathText(f))}</p></div>${String(f.cprCourse || '').trim() ? `<div class="mr-item mr-block"><span class="mr-label">Průběh resuscitace:</span><p>${esc(f.cprCourse).replace(/\n/g, '<br>')}</p></div>` : ''}`;
      if (section.key === 'instructions') {
        const ins = instructionsOf(f);
        return `${ins.blocks.length ? `<div class="mr-item mr-block"><ul class="mr-instr">${ins.blocks.map(([, title, said]) => `<li><b>${esc(title)}:</b> ${esc(said)}</li>`).join('')}</ul></div>` : ''}${ins.followText ? `<div class="mr-item mr-row"><span class="mr-label">Kontrola:</span> <span class="mr-value">${esc(ins.followText)}</span></div>` : ''}<p class="mr-ack">${esc(ins.ack)}</p>`;
      }
      if (section.fields.every((field) => isEmptyValue(field, shownValue(field)))) {
        const first = section.fields[0];
        return first.empty ? fieldHtml(first, '') : `<p>${emptyHtml({ empty: 'Neuvedeno' })}</p>`;
      }
      return section.fields.map((field) => fieldHtml(field, shownValue(field))).join('');
    };
    const sections = shownSections.map((section, i) => `<section class="ct-art"><h2>${ROMAN[i]}. ${esc(section.title.toLocaleUpperCase('cs'))} <span>(${esc(section.en.toUpperCase())})</span></h2>${sectionBody(section)}</section>`).join('');
    const charges = f._price ? `<section class="ct-art mr-annex"><h2>PŘÍLOHA – VYÚČTOVÁNÍ <span>(BILLING STATEMENT)</span></h2>${h.agencyTreatments().priceSheetHtml(f._price)}</section>` : '';
    const cancelled = r.cancelledAt ? `Záznam zrušen dne ${day(h.pragueDate(new Date(r.cancelledAt)))}` : '';
    const closedAt = new Date(r.createdAt || Date.now());
    const closed = `${day(h.pragueDate(closedAt))} – ${closedAt.toLocaleTimeString('cs-CZ', { timeZone: 'Europe/Prague', hour: '2-digit', minute: '2-digit' })}`;
    const dept = departmentEn(r);
    return `<article class="ct-paper mr-paper${cancelled ? ' void' : ''}" data-doc="Záznam" data-org="SAN ANDREAS MEDICAL SERVICES"${r.code ? ` data-code="${esc(r.code)}"` : ''}>
    ${cancelled ? `<div class="ct-void" role="note">${esc(cancelled.toUpperCase())}</div>` : ''}
    <div class="ct-top mr-top"><div class="ct-org">SAN ANDREAS MEDICAL SERVICES<small>Pillbox Hill Medical Center · Department of ${esc(dept)} · Los Santos</small></div><div class="ct-num">Číslo záznamu<b>${esc(r.number || 'SAMS-LZ-…')}</b></div></div>
    <h1 class="ct-title">${esc(kind.label)}</h1>
    <p class="ct-subtitle">${esc(kind.enOperative && f.treatment === TREATMENT[1] ? kind.enOperative : kind.en)}</p>
    <div class="ct-body">
      <dl class="mr-head">${headerRows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`).join('')}</dl>
      ${lead}
      ${sections}
      ${r.editedAt ? `<p class="mr-edited">Opraveno ${esc(h.czDateTime(r.editedAt))}${r.editedBy ? ` (${esc(r.editedBy)})` : ''}.</p>` : ''}
    </div>
    <div class="ct-signs mr-signs"><div class="mr-closing">
        <div><span>${r.kind === 'surgery' ? 'Operatér' : 'Ošetřující lékař'}:</span> <b>${esc(r.issuedByName || '')}</b>${r.issuedByRole ? `, ${esc(r.issuedByRole)}` : ''}</div>
        <div><span>Datum a čas uzavření zprávy:</span> ${esc(closed)}</div>
        <div><span>Elektronický podpis:</span> podepsáno v systému San Andreas Medical Services</div>
      </div>
      <div class="ct-sign">
        <div class="ct-line"><span class="ct-sig">${esc(h.signatureSurname(r.issuedByName))}</span>${h.SAMS_STAMP_SVG}</div>
        <div class="ct-who"><b>${esc(r.issuedByName || '')}</b><span>${esc(r.issuedByRole || '')}</span></div></div>
    </div>
    ${charges}
    <div class="mr-confidential">Pillbox Medical Centre – Department of ${esc(dept)}<br>Confidential Medical Record – For Authorized Personnel Only</div>
    <div class="ct-foot"><span>Záznam č. ${esc(r.number || '')}${r.code ? ` · ID ${esc(r.code)}` : ''}</span><span>Pravost ověříte na ${esc(siteBase(env, request).replace(/^https?:\/\//, ''))}/zaznam</span></div>
  </article>`;
  }

  // the same record as plain text, to paste into another system (no tables, no numbers or
  // signatures of ours — only what a doctor would write by hand). Empty fields are left out.
  function sheetText(r) {
    const kind = MEDICAL_RECORD_KINDS[r.kind] || MEDICAL_RECORD_KINDS.report;
    const f = r.fields || {};
    const age = ageOn(r.patientBirth, recordDay(r));
    const lines = [kind.label.toLocaleUpperCase('cs'), ''];
    const add = (label, value) => { if (String(value || '').trim()) lines.push(label ? `${label}: ${String(value).trim()}` : String(value).trim()); };
    add('Pacient', displayName(r.patientName));
    if (['muž', 'žena'].includes(f._sex)) add('Pohlaví', f._sex);
    if (h.isYmd(r.patientBirth)) add('Datum narození', `${day(r.patientBirth)}${age != null && age >= 0 ? ` (${age} let)` : ''}`);
    for (const field of kind.header) add(field.label, textValue(field, f[field.key]));
    add(r.kind === 'surgery' ? 'Operatér' : 'Ošetřující lékař', `${r.issuedByName || ''}${r.issuedByRole ? `, ${r.issuedByRole}` : ''}`);
    if (r.departmentName) add('Oddělení', r.departmentName);
    const team = Array.isArray(f._team) ? f._team : [];
    if (team.length) add('Zúčastnění lékaři', team.map((m) => m.name).join(', '));
    if (r.kind === 'sickleave') lines.push('', `${f._sex === 'žena' ? 'Pacientka' : f._sex === 'muž' ? 'Pacient' : 'Pacient/ka'} ${r.patientName || ''} je od ${day(f.from) || '…'} ${f.to ? `předpokládaně do ${day(f.to)}` : 'do odvolání'} v dočasné pracovní neschopnosti.`);
    for (const section of kind.sections.filter((s) => sectionShown(s, f))) {
      if (section.key === 'stay') { lines.push('', section.title.toLocaleUpperCase('cs'), stayText(f)); continue; }
      if (section.key === 'death') { lines.push('', section.title.toLocaleUpperCase('cs'), deathText(f), ...(String(f.cprCourse || '').trim() ? [`Průběh resuscitace: ${String(f.cprCourse).trim()}`] : [])); continue; }
      if (section.key === 'instructions') {
        const ins = instructionsOf(f);
        lines.push('', section.title.toLocaleUpperCase('cs'), ...ins.blocks.map(([, title, said]) => `- ${title}: ${said}`), ...(ins.followText ? [`Kontrola: ${ins.followText}`] : []), ins.ack);
        continue;
      }
      const body = [];
      for (const field of section.fields) {
        const value = field.key === 'orientation' && field.type === 'checks' ? orientationText(f) : textValue(field, f[field.key]);
        if (!value) continue;
        if (field.type === 'text' || value.includes('\n')) body.push(field.label ? `${field.label}:\n${value}` : value);
        else body.push(field.label ? `${field.label}: ${value}` : value);
      }
      if (body.length) lines.push('', section.title.toLocaleUpperCase('cs'), ...body);
    }
    lines.push('', `${r.kind === 'surgery' ? 'Operatér' : 'Ošetřující lékař'}: ${r.issuedByName || ''}`);
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function textValue(field, value) {
    switch (field.type) {
      case 'date': return day(value);
      case 'datetime': return dateTime(value);
      case 'checks': return (Array.isArray(value) ? value : []).join(', ');
      case 'icd': return value && (value.code || value.name) ? `${value.name || ''}${value.code ? ` (MKN-10: ${value.code})` : ''}`.trim() : '';
      case 'icdList': return (Array.isArray(value) ? value : []).filter((row) => row && (row.code || row.name)).map((row) => `- ${row.name || ''}${row.code ? ` (${row.code})` : ''}`).join('\n');
      case 'vitals': {
        const v = value && typeof value === 'object' ? value : {};
        return VITALS.filter(([key]) => String(v[key] || '').trim()).map(([key, name, unit]) => `${name.replace(/ \(.*\)$/, '')} ${withUnit(v[key], unit)}`).join(', ');
      }
      case 'meds': return (Array.isArray(value) ? value : []).filter((row) => row && row.name).map((row) => `- ${row.name}${row.dose ? ` ${row.dose}` : ''}${row.route ? ` ${routeCz(row.route)}` : ''}`).join('\n');
      default: return typeof value === 'string' ? value.replace(/\r/g, '').trim() : '';
    }
  }

  // the main diagnosis for lists ("S06.0 Otřes mozku")
  const mainDiagnosis = (kind, fields) => {
    const dx = fields.mainDx || fields.preDx;
    return dx && (dx.code || dx.name) ? `${dx.code ? `${dx.code} ` : ''}${dx.name || ''}`.trim() : '';
  };

  function view(row, env, request) {
    const fields = parseFields(row.fields_json);
    return {
      id: row.id, number: row.number, code: row.code, kind: row.kind, kindLabel: MEDICAL_RECORD_KINDS[row.kind]?.label || row.kind,
      patientName: row.patient_name, patientBirth: row.patient_birth || '', departmentId: row.department_id || '', departmentName: row.department_name || '',
      departmentNameEn: fields._departmentEn || '', diagnosis: mainDiagnosis(row.kind, fields),
      fields, issuedById: row.issued_by_id, issuedByName: row.issued_by_name, issuedByRole: row.issued_by_role || '',
      createdAt: row.created_at, editedAt: row.edited_at || null, editedBy: row.edited_by_name || '',
      cancelledAt: row.cancelled_at || null, cancelledBy: row.cancelled_by_name || '', cancelReason: row.cancel_reason || '',
      publicUrl: publicUrl(env, row.public_token, request),
    };
  }

  // one field's value, cleaned to its type (undefined = nothing filled in)
  function cleanValue(field, raw) {
    const icd = (value) => {
      if (!value || typeof value !== 'object') return null;
      const code = line(value.code, 8).toUpperCase();
      const name = line(value.name, 200);
      if (code && !ICD_RE.test(code)) return { error: `Kód MKN-10 „${code}“ nemá správný tvar (např. S06.0).` };
      return code || name ? { code, name } : null;
    };
    switch (field.type) {
      case 'text': return text(raw, 4000) || undefined;
      case 'line': return line(raw, 200) || undefined;
      case 'date': return h.isYmd(raw) ? raw : undefined;
      case 'datetime': return DATETIME_RE.test(String(raw || '')) ? raw : undefined;
      case 'select': case 'choice': return field.options.includes(raw) ? raw : undefined;
      case 'checks': { const list = (Array.isArray(raw) ? raw : []).filter((item) => field.options.includes(item)); return list.length ? field.options.filter((o) => list.includes(o)) : undefined; }
      case 'vitals': {
        const out = {};
        for (const [key] of VITALS) { const v = line(raw?.[key], 12); if (v) out[key] = v; }
        return Object.keys(out).length ? out : undefined;
      }
      case 'meds': {
        const rows = (Array.isArray(raw) ? raw : []).slice(0, 20).map((row) => ({ name: line(row?.name, 80), dose: line(row?.dose, 40), route: line(row?.route, 20) })).filter((row) => row.name);
        return rows.length ? rows : undefined;
      }
      case 'instructions': {
        if (!raw || typeof raw !== 'object') return undefined;
        const keys = field.blocks.map(([key]) => key);
        const pick = (list) => keys.filter((key) => (Array.isArray(list) ? list : []).includes(key));
        return { items: pick(raw.items), touched: pick(raw.touched), followup: field.followups.some(([key]) => key === raw.followup) ? raw.followup : '', followupNote: line(raw.followupNote, 160), followupTouched: raw.followupTouched === true };
      }
      case 'icd': return icd(raw) || undefined;
      case 'icdList': {
        const rows = [];
        for (const item of (Array.isArray(raw) ? raw : []).slice(0, 10)) { const value = icd(item); if (value?.error) return value; if (value) rows.push(value); }
        return rows.length ? rows : undefined;
      }
      default: return undefined;
    }
  }

  // reads and checks the form; returns { error } or the cleaned record
  async function readDraft(env, session, input, { strict }) {
    const kind = MEDICAL_RECORD_KINDS[input.kind] ? input.kind : null;
    if (!kind) return { error: 'Vyber druh záznamu.' };
    const patientName = line(input.patientName, 80);
    if (strict && patientName.length < 3) return { error: 'Napiš jméno a příjmení pacienta.' };
    const patientBirth = h.isYmd(input.patientBirth) ? input.patientBirth : '';
    const raw = input.fields && typeof input.fields === 'object' ? input.fields : {};
    const fields = {};
    for (const field of kindFields(MEDICAL_RECORD_KINDS[kind], raw)) {
      const value = cleanValue(field, raw[field.key]);
      if (value?.error) return { error: value.error };
      if (strict && field.required && value === undefined) return { error: `Vyplň: ${field.label || 'povinné pole'}.` };
      if (value !== undefined) fields[field.key] = value;
    }
    // other doctors who took part, picked from the roster (names with their titles, resolved here)
    const ids = [...new Set((Array.isArray(input.team) ? input.team : []).slice(0, 12).map((m) => String(m?.discordId || '')).filter(Boolean))];
    if (ids.length) {
      const { results } = await env.DB.prepare(`SELECT m.discord_id, m.full_name, t.title_before, t.title_after FROM roster_members m LEFT JOIN person_titles t ON t.discord_id = m.discord_id WHERE m.active = 1 AND m.discord_id IN (${ids.map((_, i) => `?${i + 1}`).join(', ')})`).bind(...ids).all();
      const names = new Map((results || []).map((row) => [String(row.discord_id), `${row.title_before ? `${row.title_before} ` : ''}${row.full_name}${row.title_after ? `, ${row.title_after}` : ''}`]));
      const team = ids.filter((id) => names.has(id)).map((id) => ({ id, name: names.get(id) }));
      if (team.length) fields._team = team;
    }
    // the patient's sex only shapes the generated wording ("přijat" / "přijata")
    if (['muž', 'žena'].includes(input.patientSex)) fields._sex = input.patientSex;
    if (kind === 'sickleave' && fields.to && fields.from && fields.to < fields.from) return { error: 'Konec pracovní neschopnosti je dřív než začátek.' };
    if (kind === 'discharge' && fields.dischargedAt && fields.admittedAt && fields.dischargedAt < fields.admittedAt) return { error: 'Propuštění je dřív než přijetí.' };
    let departmentId = String(input.departmentId || '').trim();
    let departmentName = '';
    if (departmentId) {
      const department = await env.DB.prepare('SELECT d.id, d.name, p.name_cs FROM roster_departments d LEFT JOIN public_departments p ON p.department_id = d.id WHERE d.id = ?1').bind(departmentId).first();
      if (!department) departmentId = '';
      else { departmentName = department.name_cs || department.name; fields._departmentEn = department.name; }
    }
    // the price of the treatment (Zaznamenat cenu) — medical reports only, not discharges or sick notes
    if (['report', 'surgery'].includes(kind)) {
      const prior = input.id ? await env.DB.prepare('SELECT fields_json FROM medical_records WHERE id = ?1').bind(String(input.id)).first() : null;
      const priced = await h.agencyTreatments().priceFor(env, input.price, { recordId: input.id || '', patientName, previous: parseFields(prior?.fields_json)._price || null });
      if (priced.error && strict) return { error: priced.error };
      if (priced.price) fields._price = priced.price;
      else if (strict && fields.disposition !== DIED) return { error: 'Zaznamenej cenu ošetření (tlačítko „Zaznamenat cenu“ dole ve zprávě).' };
    }
    // the call this report continues from (Zápisy výjezdů → Pokračovat lékařskou zprávou)
    const callReportId = input.callReportId ? (await env.DB.prepare('SELECT id FROM call_reports WHERE id = ?1').bind(String(input.callReportId)).first().catch(() => null))?.id || '' : '';
    return { kind, patientName, patientBirth, fields, departmentId, departmentName, departmentNameEn: fields._departmentEn || '', issuedByRole: line(input.issuedByRole, 120), callReportId };
  }

  // ---------- intranet API ----------
  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/medical-records')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const method = request.method;
    const input = method === 'GET' ? {} : await request.json().catch(() => ({}));
    const admin = h.isAdmin(session);
    const load = async (id) => env.DB.prepare('SELECT * FROM medical_records WHERE id = ?1').bind(String(id || '')).first();
    const mayChange = (row) => admin || String(row.issued_by_id) === String(session.sub);

    if (path === '/api/medical-records' && method === 'GET') {
      const q = line(url.searchParams.get('q'), 80);
      const kind = MEDICAL_RECORD_KINDS[url.searchParams.get('kind')] ? url.searchParams.get('kind') : '';
      const mine = url.searchParams.get('mine') === '1';
      const where = []; const args = [];
      if (q) { args.push(`%${q}%`, q.toUpperCase()); where.push(`(patient_name LIKE ?${args.length - 1} OR number LIKE ?${args.length - 1} OR code = ?${args.length} OR fields_json LIKE ?${args.length - 1})`); }
      if (kind) { args.push(kind); where.push(`kind = ?${args.length}`); }
      if (mine) { args.push(String(session.sub)); where.push(`issued_by_id = ?${args.length}`); }
      const rule = await rankRule(env);
      const [{ results }, issuable, departments] = await Promise.all([
        env.DB.prepare(`SELECT * FROM medical_records ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT 200`).bind(...args).all(),
        canIssue(env, session, rule),
        admin
          ? env.DB.prepare('SELECT d.id, COALESCE(p.name_cs, d.name) AS name FROM roster_departments d LEFT JOIN public_departments p ON p.department_id = d.id ORDER BY d.sort_order ASC, d.name ASC').all()
          : env.DB.prepare('SELECT d.id, COALESCE(p.name_cs, d.name) AS name FROM roster_member_departments m JOIN roster_departments d ON d.id = m.department_id LEFT JOIN public_departments p ON p.department_id = d.id WHERE m.discord_id = ?1 ORDER BY d.sort_order ASC').bind(session.sub).all(),
      ]);
      return h.json({
        ok: true, canIssue: issuable, canDelete: h.isSuperAdmin(session), canConfigure: h.isSuperAdmin(session), isAdmin: admin, me: String(session.sub),
        kinds: Object.entries(MEDICAL_RECORD_KINDS).map(([key, value]) => ({ key, label: value.label, en: value.en, legacy: Boolean(value.legacy), header: value.header, sections: value.sections })), routes: MED_ROUTES, vitals: VITALS,
        records: (results || []).map((row) => { const r = view(row, env, request); return { id: r.id, number: r.number, code: r.code, kind: r.kind, kindLabel: r.kindLabel, patientName: r.patientName, diagnosis: r.diagnosis, departmentName: r.departmentName, issuedByName: r.issuedByName, issuedById: r.issuedById, createdAt: r.createdAt, cancelledAt: r.cancelledAt }; }),
        departments: (departments.results || []).map((row) => ({ id: row.id, name: row.name })),
        issuer: issuable ? { name: await h.issuerName(env, session), role: await h.issuerRole(env, session) } : null,
        staff: issuable ? ((await env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY full_name COLLATE NOCASE').all()).results || []).map((row) => ({ discordId: String(row.discord_id), name: row.full_name, callsign: row.tag ? `${row.tag}-${row.number}` : '' })) : [],
        rule: { minPositionId: rule.min?.id || '', minPositionName: rule.min?.name || '', positions: h.isSuperAdmin(session) ? rule.positions.map((p) => ({ id: p.id, name: p.name })) : [] },
      });
    }
    // a returning patient: earlier patients matching the typed name, each with what stays the same
    // between visits (birth date, sex, allergies, chronic medication, personal history) taken from
    // the newest record that has it
    if (path === '/api/medical-records/patients' && method === 'GET') {
      if (!(await canIssue(env, session))) return h.json({ ok: false, error: 'Lékařské záznamy vystavují lékaři.' }, 403);
      const q = line(url.searchParams.get('q'), 80);
      if (q.length < 2) return h.json({ ok: true, patients: [] });
      const { results } = await env.DB.prepare(`SELECT id, number, patient_name, patient_birth, fields_json, created_at FROM medical_records
        WHERE cancelled_at IS NULL AND patient_name LIKE ?1 ORDER BY created_at DESC LIMIT 80`).bind(`%${q}%`).all();
      const people = new Map();
      for (const row of results || []) {
        const key = row.patient_name.trim().toLowerCase().replace(/\s+/g, ' ');
        let fields = {};
        try { fields = JSON.parse(row.fields_json || '{}'); } catch { fields = {}; }
        if (!people.has(key)) people.set(key, { name: row.patient_name.trim(), birth: '', sex: '', allergy: '', chronicMeds: '', personal: '', count: 0, lastAt: row.created_at, lastNumber: row.number, lastId: row.id });
        const person = people.get(key);
        person.count += 1;
        if (!person.birth && row.patient_birth) person.birth = row.patient_birth;
        if (!person.sex && fields._sex) person.sex = fields._sex;
        for (const field of ['allergy', 'chronicMeds', 'personal']) if (!person[field] && typeof fields[field] === 'string' && fields[field].trim()) person[field] = fields[field].trim();
      }
      return h.json({ ok: true, patients: [...people.values()].slice(0, 8) });
    }
    if (path === '/api/medical-records/settings' && method === 'POST') {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Nastavuje jen super admin.' }, 403);
      const positions = await h.loadRosterPositions(env);
      const position = positions.find((p) => p.id === String(input.minPositionId || ''));
      if (!position) return h.json({ ok: false, error: 'Vyber hodnost.' }, 400);
      await env.DB.prepare('INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3, updated_by_name = ?4')
        .bind(SETTING_KEY, position.id, nowIso(), session.displayName || null).run();
      await h.logActivity(env, session, 'medical_record.settings', `Lékařské záznamy vystavuje ${position.name} a výš`, {});
      return h.json({ ok: true });
    }
    if (path === '/api/medical-records/detail' && method === 'GET') {
      const row = await load(url.searchParams.get('id'));
      if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
      const record = view(row, env, request);
      const call = row.call_report_id ? await env.DB.prepare('SELECT id, number FROM call_reports WHERE id = ?1').bind(row.call_report_id).first().catch(() => null) : null;
      return h.json({ ok: true, record, callReport: call ? { id: call.id, number: call.number } : null, bonusExcluded: Boolean(row.bonus_excluded), html: sheetHtml(record, env, request), text: sheetText(record), canEdit: mayChange(row) && !row.cancelled_at && await canIssue(env, session), canCancel: mayChange(row) && !row.cancelled_at, canDelete: h.isSuperAdmin(session) });
    }
    if (path === '/api/medical-records/preview' && method === 'POST') {
      if (!(await canIssue(env, session))) return h.json({ ok: false, error: 'Lékařské záznamy vystavují lékaři.' }, 403);
      const draft = await readDraft(env, session, input, { strict: false });
      if (draft.error) return h.json({ ok: false, error: draft.error }, 400);
      const existing = input.id ? await load(input.id) : null;
      const shown = {
        ...draft, number: existing?.number || '', code: existing?.code || '',
        issuedByName: existing?.issued_by_name || await h.issuerName(env, session), issuedByRole: draft.issuedByRole || existing?.issued_by_role || await h.issuerRole(env, session),
        createdAt: existing?.created_at || nowIso(),
      };
      // text = "Kopírovat jako text" straight from the form, without issuing the record
      return h.json({ ok: true, html: sheetHtml(shown, env, request), text: sheetText(shown) });
    }
    if (path === '/api/medical-records' && method === 'POST') {
      if (!(await canIssue(env, session))) return h.json({ ok: false, error: 'Lékařské záznamy vystavují lékaři (od nastavené hodnosti výš) a vedení.' }, 403);
      const draft = await readDraft(env, session, input, { strict: true });
      if (draft.error) return h.json({ ok: false, error: draft.error }, 400);
      if (!input.id && MEDICAL_RECORD_KINDS[draft.kind].legacy) return h.json({ ok: false, error: 'Operační protokol je teď součástí lékařské zprávy (Řešeno: operativně).' }, 400);
      const at = nowIso();
      if (input.id) {
        const row = await load(input.id);
        if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
        if (!mayChange(row)) return h.json({ ok: false, error: 'Opravit záznam může ten, kdo ho vystavil, nebo vedení.' }, 403);
        if (row.cancelled_at) return h.json({ ok: false, error: 'Zrušený záznam už opravit nejde.' }, 400);
        await env.DB.prepare('UPDATE medical_records SET kind = ?2, patient_name = ?3, patient_birth = ?4, department_id = ?5, department_name = ?6, fields_json = ?7, issued_by_role = ?8, updated_at = ?9, edited_at = ?9, edited_by_name = ?10 WHERE id = ?1')
          .bind(row.id, draft.kind, draft.patientName, draft.patientBirth || null, draft.departmentId || null, draft.departmentName || null, JSON.stringify(draft.fields), draft.issuedByRole || row.issued_by_role || null, at, session.displayName || null).run();
        await h.agencyTreatments().syncRecordPrice(env, { recordId: row.id, source: 'medical', price: draft.fields._price, patientName: draft.patientName, treatedById: row.issued_by_id, treatedByName: row.issued_by_name, treatedOn: h.pragueDate(new Date(row.created_at)), label: `Lékařská zpráva ${row.number}` });
        await h.logActivity(env, session, 'medical_record.edit', `${row.number} — ${draft.patientName}`, { id: row.id });
        return h.json({ ok: true, id: row.id, number: row.number, code: row.code, publicUrl: publicUrl(env, row.public_token, request) });
      }
      const year = h.pragueDate().slice(0, 4);
      const id = crypto.randomUUID();
      const token = randomHex(18);
      const name = await h.issuerName(env, session);
      const role = draft.issuedByRole || await h.issuerRole(env, session) || null;
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const number = await nextDocNumber(env, 'medical_records', `SAMS-LZ-${year}-`);
        const code = newCode();
        try {
          await env.DB.prepare(`INSERT INTO medical_records (id, number, code, public_token, kind, patient_name, patient_birth, department_id, department_name, fields_json,
              issued_by_id, issued_by_name, issued_by_role, created_at, updated_at, call_report_id) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?14, ?15)`)
            .bind(id, number, code, token, draft.kind, draft.patientName, draft.patientBirth || null, draft.departmentId || null, draft.departmentName || null,
              JSON.stringify(draft.fields), String(session.sub), name, role, at, draft.callReportId || null).run();
        } catch (error) {
          if (/UNIQUE/i.test(String(error?.message || error))) continue; // the number or the ID was just taken; try the next one
          throw error;
        }
        await h.agencyTreatments().syncRecordPrice(env, { recordId: id, source: 'medical', price: draft.fields._price, patientName: draft.patientName, treatedById: session.sub, treatedByName: name, treatedOn: h.pragueDate(), label: `Lékařská zpráva ${number}` });
        await h.logActivity(env, session, 'medical_record.issue', `${number} — ${MEDICAL_RECORD_KINDS[draft.kind].label} (${draft.patientName})`, { id });
        return h.json({ ok: true, id, number, code, publicUrl: publicUrl(env, token, request) });
      }
      return h.json({ ok: false, error: 'Záznam se nepodařilo uložit, zkus to prosím znovu.' }, 500);
    }
    if (path === '/api/medical-records/cancel' && method === 'POST') {
      const row = await load(input.id);
      if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
      if (!mayChange(row)) return h.json({ ok: false, error: 'Zrušit záznam může ten, kdo ho vystavil, nebo vedení.' }, 403);
      if (row.cancelled_at) return h.json({ ok: false, error: 'Záznam už je zrušený.' }, 400);
      await env.DB.prepare('UPDATE medical_records SET cancelled_at = ?2, cancelled_by_name = ?3, cancel_reason = ?4, updated_at = ?2 WHERE id = ?1')
        .bind(row.id, nowIso(), session.displayName || null, line(input.reason, 300) || null).run();
      await h.agencyTreatments().releaseRecord(env, row.id);
      await h.logActivity(env, session, 'medical_record.cancel', `${row.number} — ${row.patient_name}`, { id: row.id });
      return h.json({ ok: true });
    }
    if (path === '/api/medical-records' && method === 'DELETE') {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Záznam může smazat jen super admin. Můžeš ho zrušit.' }, 403);
      const row = await load(input.id);
      if (!row) return h.json({ ok: false, error: 'Záznam nenalezen.' }, 404);
      await env.DB.prepare('DELETE FROM medical_records WHERE id = ?1').bind(row.id).run();
      await h.agencyTreatments().releaseRecord(env, row.id);
      await h.logActivity(env, session, 'medical_record.delete', `${row.number} — ${row.patient_name}`, { id: row.id });
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  // ---------- public ----------
  const assetHead = (site) => `<link rel="stylesheet" href="/contract.css?v=${site.assetVersion()}"><script src="/contract.js?v=${site.assetVersion()}" defer></script>`;
  async function lookupPage(request, env, url) {
    const site = h.publicSite();
    const code = String(url.searchParams.get('kod') || '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 12);
    let error = '';
    if (code) {
      if (await h.rateLimited(env, 'LOGIN_LIMITER', `public-record:${request.headers.get('CF-Connecting-IP') || 'unknown'}`)) error = 'Hledáte příliš často. Zkuste to prosím za chvíli.';
      else if (!CODE_RE.test(code)) error = 'ID záznamu má tvar ABCD-1234.';
      else {
        const row = env.DB ? await env.DB.prepare('SELECT public_token FROM medical_records WHERE code = ?1').bind(code).first() : null;
        if (row) return new Response(null, { status: 303, headers: { Location: `/zaznam/${row.public_token}`, 'Cache-Control': 'no-store' } });
        error = 'Záznam s tímto ID jsme nenašli. Zkontrolujte prosím, že jste ho opsali správně.';
      }
    }
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Pro pacienty</p><h1>Lékařské záznamy</h1><p class="ph-lead">Lékařskou zprávu (včetně případné operace), propouštěcí zprávu nebo potvrzení o pracovní neschopnosti otevřete na odkazu, který jste dostali od lékaře — nebo ho najděte podle ID záznamu.</p></div></section>
<section class="ph-section"><div class="ph-wrap ph-narrow">
  <form method="get" action="/zaznam" class="ph-card ph-form ph-inline-form ph-lookup">
    <p><b>Máte ID záznamu?</b> Najdete ho v patičce dokumentu nebo vám ho sdělil lékař.</p>
    <label class="ph-field"><span>ID záznamu</span><input name="kod" required maxlength="12" placeholder="ABCD-1234" autocapitalize="characters" autocomplete="off" value="${esc(code)}"></label>
    <button class="ph-btn" type="submit">Zobrazit záznam</button>
  </form>
  ${error ? `<div class="ph-error" role="alert">${esc(error)}</div>` : ''}
  <p class="ph-small ph-muted">Záznam vidí každý, kdo zná jeho odkaz nebo ID. Nesdílejte je s nikým, komu nechcete svůj záznam ukázat.</p>
</div></section>`;
    return site.shell(env, { title: 'Lékařské záznamy', status: code && error ? 404 : 200, body });
  }

  async function publicPage(request, env, token) {
    const site = h.publicSite();
    const missing = () => site.shell(env, { title: 'Záznam nenalezen', status: 404, body: '<section class="ph-section ph-wrap ph-narrow"><h1>Záznam nenalezen</h1><p>Odkaz je neplatný nebo záznam už neexistuje. Záznam můžete zkusit najít podle jeho ID na stránce <a href="/zaznam">Lékařské záznamy</a>.</p></section>' });
    if (!env.DB || !TOKEN_RE.test(token)) return missing();
    const row = await env.DB.prepare('SELECT * FROM medical_records WHERE public_token = ?1').bind(token).first();
    if (!row) return missing();
    const r = view(row, env, request);
    const state = r.cancelledAt
      ? ['rejected', 'Záznam byl zrušen', `Zrušen ${h.czDateLong(h.pragueDate(new Date(r.cancelledAt)))}${r.cancelReason ? ` — ${r.cancelReason}` : ''}.`]
      : ['accepted', 'Platný záznam', `Vystavil/a ${r.issuedByName} dne ${h.czDateLong(h.pragueDate(new Date(r.createdAt)))}.`];
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Lékařský záznam č. ${esc(r.number)}</p><h1>${esc(r.kindLabel)}</h1><p class="ph-lead">Pacient: ${esc(r.patientName)}${r.departmentName ? ` · ${esc(r.departmentName)}` : ''}</p></div></section>
<section class="ph-section ph-medrec-doc"><div class="ph-wrap">
  <div class="ph-card ph-contract-state"><span class="ph-pill s-${state[0]}">${esc(state[1])}</span><span>${esc(state[2])}</span></div>
  <div class="ct-sheet-wrap">${sheetHtml(r, env, request)}</div>
  <p class="ph-small ph-contract-note">Záznam je veden elektronicky v systému San Andreas Medical Services; tento odkaz slouží i k ověření jeho pravosti. ID záznamu: <b>${esc(r.code)}</b>.</p>
</div></section>`;
    return site.shell(env, { title: `${r.kindLabel} ${r.number}`, body, head: assetHead(site) });
  }

  return { route, publicPage, lookupPage, canIssue };
}

// Léky na výjezdu: the dose cards behind the #meds page — field use only (no
// operating-room drugs), the same drug names the call report recommends
// (call-report-builder.js MEDS / recommend()). Only Paramedic and above may give
// drugs (EMT and Advanced EMT may not), so the doses are served from here to those
// ranks only — this file is not a public asset (.assetsignore).
//
// A dose: `dose` is the text; `perKg` computes it from the patient's weight
// ({ min, max, unit, cap } — cap = the most for one dose); `byWeight` picks a fixed
// dose by weight ([[from kg, text], …], heaviest first).

export const FIELD_MED_GROUPS = [
  ['pain', 'Bolest'], ['bleeding', 'Krvácení a šok'], ['arrest', 'Zástava oběhu'], ['breathing', 'Dýchání'],
  ['mind', 'Vědomí, cukr a křeče'], ['heart', 'Bolest na hrudi'], ['poison', 'Otravy'], ['other', 'Ostatní'],
];

export const FIELD_MEDS = [
  { name: 'Fentanyl', group: 'pain', route: 'i.v. / i.o.', dose: '1 µg/kg pomalu i.v. (obvykle 50–100 µg)', perKg: { min: 1, max: 1, unit: 'µg', cap: 100 },
    repeat: 'Lze opakovat po 5 minutách, celkem nejvýš 3 µg/kg (300 µg).', caution: ['Útlum dýchání — měj připravený dýchací vak a naloxon.'],
    contra: ['TK sys. pod 90 mmHg (při šoku dej místo něj ketamin)', 'porucha vědomí'] },
  { name: 'Morfin', group: 'pain', route: 'i.v.', dose: '0,1 mg/kg i.v. po 2–3 mg (titrovat)', perKg: { min: 0.1, max: 0.1, unit: 'mg', cap: 10 },
    repeat: 'Celkem nejvýš 10 mg.', caution: ['Útlum dýchání, pokles tlaku, nevolnost.'], contra: ['TK sys. pod 90 mmHg', 'útlum dýchání', 'poranění hlavy s poruchou vědomí'] },
  { name: 'Ketamin', group: 'pain', route: 'i.v.', dose: '0,1–0,3 mg/kg pomalu i.v. (analgetická dávka)', perKg: { min: 0.1, max: 0.3, unit: 'mg', cap: 30 },
    repeat: 'Nesnižuje tlak — lék volby u silné bolesti při známkách šoku.', caution: ['Halucinace a neklid při probouzení.'], contra: ['výrazně vysoký tlak', 'bolest na hrudi (akutní koronární syndrom)'] },
  { name: 'Paracetamol', group: 'pain', route: 'i.v. (infuze 15 min) / p.o.', dose: '15 mg/kg (dospělý 1 g)', perKg: { min: 15, max: 15, unit: 'mg', cap: 1000 },
    repeat: 'Další dávka nejdřív za 6 hodin.', contra: ['onemocnění jater', 'těžký alkoholismus'] },

  { name: 'Kyselina tranexamová', group: 'bleeding', route: 'i.v.', dose: '1 g i.v. během 10 minut',
    repeat: 'Jen do 3 hodin od úrazu — později už škodí.', contra: ['více než 3 hodiny od úrazu', 'krvácení bez úrazu'] },
  { name: 'Ringerův roztok', group: 'bleeding', route: 'i.v. / i.o.', dose: 'bolus 10 ml/kg (obvykle 250–500 ml), opakovat podle odpovědi', perKg: { min: 10, max: 10, unit: 'ml', cap: 500 },
    repeat: 'Úraz s krvácením: permisivní hypotenze — cíl TK sys. 80–90 mmHg (při poranění hlavy aspoň 110 mmHg).', caution: ['Opatrně u srdečního selhání.'] },
  { name: 'Fyziologický roztok', group: 'bleeding', route: 'i.v. / i.o.', dose: 'bolus 10 ml/kg (obvykle 250–500 ml)', perKg: { min: 10, max: 10, unit: 'ml', cap: 500 },
    repeat: 'Náhrada za Ringerův roztok; stejné cíle tlaku.', caution: ['Opatrně u srdečního selhání.'] },

  { name: 'Adrenalin', group: 'arrest', route: 'i.v. / i.o. (KPR), i.m. (anafylaxe)', dose: 'KPR: 1 mg i.v./i.o. každých 3–5 minut',
    repeat: 'Anafylaxe: 0,5 mg i.m. do stehna (0,01 mg/kg), lze opakovat po 5 minutách.', caution: ['Při KPR ředěný (1 mg v 10 ml), i.m. neředěný (1 mg/ml) — nezaměnit.'] },
  { name: 'Amiodaron', group: 'arrest', route: 'i.v. / i.o.', dose: '300 mg bolus po 3. výboji',
    repeat: 'Po 5. výboji ještě 150 mg.', contra: ['jen při defibrilovatelném rytmu (fibrilace komor, KT bez pulzu)'] },

  { name: 'Kyslík', group: 'breathing', route: 'maskou s rezervoárem', dose: '10–15 l/min',
    repeat: 'Cíl SpO₂ 94–98 %, u CHOPN 88–92 %.' },
  { name: 'Salbutamol', group: 'breathing', route: 'inhalačně (nebulizace)', dose: '2,5–5 mg nebulizací',
    repeat: 'Lze opakovat po 20 minutách.', caution: ['Zrychlený tep, třes.'] },

  { name: 'Glukóza 40 %', group: 'mind', route: 'i.v. (velká žíla)', dose: '40 ml (16 g) i.v.',
    repeat: 'Za 10 minut znovu změř glykémii; při trvání pod 3,5 mmol/l opakuj.', caution: ['Mimo žílu poškozuje tkáň — jen do funkčního vstupu.'] },
  { name: 'Midazolam', group: 'mind', route: 'i.m. / i.v. / do nosu', dose: 'křeče: 10 mg i.m. (nad 40 kg), 5 mg i.m. (13–40 kg); nebo 2–5 mg i.v.',
    byWeight: [[40, '10 mg i.m.'], [13, '5 mg i.m.'], [0, '0,2 mg/kg i.m.']], repeat: 'Když křeče trvají, jednou zopakuj po 10 minutách.',
    caution: ['Útlum dýchání a pokles tlaku.'], contra: ['těžká porucha dýchání'] },
  { name: 'Naloxon', group: 'mind', route: 'i.v. / i.m. / do nosu', dose: '0,4 mg i.v./i.m. (nebo 2 mg do nosu)',
    repeat: 'Opakuj po 2–3 minutách, dokud se neobnoví dýchání (obvykle celkem do 2 mg).', caution: ['Účinkuje kratší dobu než opioid — pacient se může znovu utlumit.', 'Může vyvolat abstinenční příznaky a agresi.'] },

  { name: 'Kyselina acetylsalicylová', group: 'heart', route: 'p.o. (rozkousat)', dose: '162–325 mg p.o. – rozkousat (obvykle 324 mg = 4 tablety po 81 mg), podle AHA',
    contra: ['alergie na aspirin', 'aktivní krvácení nebo vřed', 'úraz hlavy'] },
  { name: 'Nitroglycerin', group: 'heart', route: 's.l. (pod jazyk)', dose: '0,4 mg s.l.',
    repeat: 'Lze opakovat po 5 minutách, nejvýš 3×.', contra: ['TK sys. pod 90 mmHg', 'tep pod 50/min', 'léky na erekci v posledních 48 hodinách'] },

  { name: 'Aktivní uhlí', group: 'poison', route: 'p.o.', dose: '1 g/kg p.o. (dospělý 50 g)', perKg: { min: 1, max: 1, unit: 'g', cap: 50 },
    repeat: 'Smysl má do 1 hodiny od požití.', contra: ['porucha vědomí (riziko vdechnutí)', 'poleptání kyselinou nebo louhem', 'benzín, ředidla'] },

  { name: 'Ondansetron', group: 'other', route: 'i.v. pomalu / i.m.', dose: '0,1 mg/kg (dospělý 4 mg)', perKg: { min: 0.1, max: 0.1, unit: 'mg', cap: 4 },
    repeat: 'Na nevolnost a zvracení, i po opioidech.', contra: ['prodloužené QT'] },
];

// the lowest position that may give drugs: Paramedic (tag PM) — EMT and Advanced EMT may not
export function createFieldMeds(h) {
  async function allowed(env, session) {
    if (h.isAdmin(session)) return true;
    if (!env.DB) return false;
    const [positions, member] = await Promise.all([
      h.loadRosterPositions(env),
      env.DB.prepare('SELECT tag FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(String(session.sub)).first(),
    ]);
    const min = positions.find((p) => p.tag === 'PM') || positions.find((p) => /^paramedic$/i.test(p.name));
    if (!min || !member?.tag) return false;
    // several positions can share a tag; the member ranks as the highest of them
    const orders = positions.filter((p) => p.tag === member.tag).map((p) => Number(p.sort_order));
    return orders.length > 0 && Math.min(...orders) <= Number(min.sort_order);
  }
  async function route(request, env, session, url) {
    if (url.pathname !== '/api/meds' || request.method !== 'GET') return null;
    if (!(await allowed(env, session))) return h.json({ ok: false, allowed: false, error: 'Léky smí podávat jen Paramedic a vyšší pozice.' }, 403);
    return h.json({ ok: true, allowed: true, groups: FIELD_MED_GROUPS, meds: FIELD_MEDS });
  }
  return { allowed, route };
}

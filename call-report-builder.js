/* Zápis výjezdu — what the form offers and how the text writes itself.
   The crew member clicks why they went, the patient's state on scene (asked
   once), the injuries (type × body part), what they did and how it ended; the
   description of the call writes itself in the usual wording and stays
   editable. Recommended care and drugs for the reason are only highlighted —
   nothing is ticked that the crew didn't actually do.

   window.EMS_CALL_BUILDER = { REASONS, STATE, INJURY_TYPES, BODY_PARTS, CARE,
   MEDS, OUTCOMES, PRIORITY, HANDOVER, describe(answers) → text } — in the
   worker on globalThis. */
(function (root) {
  'use strict';

  // why the crew went; `care` / `meds` are the recommendations, `injury` the
  // injury type a new injury row starts with
  const REASONS = [
    { key: 'traffic', label: 'Dopravní nehoda', text: 'k dopravní nehodě', injury: 'fracture', care: ['collar', 'vacuum', 'board', 'iv'], meds: ['Fentanyl', 'Kyselina tranexamová'] },
    { key: 'gunshot', label: 'Střelné poranění', text: 'ke střelnému poranění', injury: 'gunshot', care: ['tourniquet', 'packing', 'pressure', 'iv'], meds: ['Kyselina tranexamová', 'Fentanyl', 'Ringerův roztok'] },
    { key: 'stab', label: 'Bodné / řezné poranění', text: 'k bodnému poranění', injury: 'stab', care: ['pressure', 'packing', 'tourniquet', 'iv'], meds: ['Kyselina tranexamová', 'Fentanyl'] },
    { key: 'fall', label: 'Pád', text: 'k pádu', injury: 'fracture', care: ['collar', 'splint', 'vacuum'], meds: ['Fentanyl', 'Paracetamol'] },
    { key: 'assault', label: 'Napadení / rvačka', text: 'k napadení', injury: 'bruise', care: ['pressure', 'collar'], meds: ['Paracetamol'] },
    { key: 'unconscious', label: 'Bezvědomí', text: 'k osobě v bezvědomí', injury: '', care: ['recovery', 'oxygen', 'airway'], meds: ['Glukóza 40 %', 'Naloxon'] },
    { key: 'arrest', label: 'Zástava oběhu', text: 'k zástavě oběhu', injury: '', care: ['cpr', 'aed', 'bvm', 'airway', 'io'], meds: ['Adrenalin', 'Amiodaron'] },
    { key: 'overdose', label: 'Předávkování / otrava', text: 'k předávkování', injury: '', care: ['recovery', 'oxygen', 'bvm'], meds: ['Naloxon', 'Aktivní uhlí'] },
    { key: 'illness', label: 'Nemoc / bolest', text: 'k náhlému zhoršení zdravotního stavu', injury: '', care: ['oxygen', 'iv'], meds: ['Paracetamol', 'Kyslík'] },
    { key: 'burn', label: 'Popálení', text: 'k popálení', injury: 'burn', care: ['cooling', 'thermal', 'iv'], meds: ['Morfin', 'Ringerův roztok'] },
    { key: 'drowning', label: 'Tonutí', text: 'k tonutí', injury: '', care: ['bvm', 'oxygen', 'thermal', 'cpr'], meds: ['Kyslík'] },
    { key: 'other', label: 'Jiné', text: 'k události', injury: 'wound', care: [], meds: [] },
  ];

  // the patient's state on scene, in everyday words; `text` is how it reads in the description
  const STATE = [
    { key: 'consc', label: 'Vědomí', options: [
      ['alert', 'Při vědomí, ví co se děje', 'při vědomí a orientovan{ý}'],
      ['confused', 'Zmatený, neví kde je', 'při vědomí, ale zmaten{ý} a dezorientovan{ý}'],
      ['voice', 'Reaguje jen na oslovení', 'reagující pouze na oslovení'],
      ['pain', 'Reaguje jen na bolest', 'reagující pouze na bolestivý podnět'],
      ['none', 'Nereaguje (bezvědomí)', 'v bezvědomí, bez reakce na podněty'],
    ] },
    { key: 'breath', label: 'Dýchání', options: [
      ['normal', 'Dýchá normálně', 'dýchání bylo klidné a pravidelné'],
      ['hard', 'Dýchá ztěžka, rychle', 'dýchání bylo ztížené a zrychlené'],
      ['weak', 'Dýchá slabě, pomalu', 'dýchání bylo povrchní a zpomalené'],
      ['none', 'Nedýchá', 'nedýchal{a}'],
    ] },
    { key: 'bleed', label: 'Krvácení', options: [
      ['none', 'Nekrvácí', 'bez známek zevního krvácení'],
      ['mild', 'Trochu krvácí', 'mírně krvácel{a}'],
      ['heavy', 'Silně krvácí', 'silně krvácel{a}'],
      ['massive', 'Krev stříká / masivní', 'masivně krvácel{a}, krvácení ohrožovalo život'],
    ] },
    { key: 'pulse', label: 'Puls', options: [
      ['normal', 'Normální', 'puls hmatný, pravidelný'],
      ['fast', 'Rychlý', 'puls zrychlený'],
      ['weak', 'Slabý, sotva hmatný', 'puls slabý, špatně hmatný'],
      ['none', 'Nehmatný', 'puls nehmatný'],
    ] },
    { key: 'pain', label: 'Bolest', options: [
      ['none', 'Nebolí ho nic', 'byl{a} bez bolesti'],
      ['mild', 'Mírná', 'udával{a} mírnou bolest'],
      ['strong', 'Silná', 'udával{a} silnou bolest'],
      ['unknown', 'Nejde zjistit', ''],
    ] },
  ];

  // [key, button label, how it reads before the body part (genitive form follows)]
  const INJURY_TYPES = [
    ['gunshot', 'Střelná rána', 'střelné poranění'],
    ['stab', 'Bodná rána', 'bodné poranění'],
    ['cut', 'Řezná rána', 'řezné poranění'],
    ['wound', 'Tržná rána', 'tržná rána'],
    ['fracture', 'Zlomenina (podezření)', 'podezření na zlomeninu'],
    ['bruise', 'Modřina / naražení', 'pohmoždění'],
    ['graze', 'Odřenina', 'oděrka'],
    ['burn', 'Popálenina', 'popálenina'],
    ['other', 'Jiné poranění', 'poranění'],
  ];
  // [key, button label, genitive for the description]
  const BODY_PARTS = [
    ['head', 'Hlava', 'hlavy'], ['face', 'Obličej', 'obličeje'], ['neck', 'Krk', 'krku'],
    ['chest', 'Hrudník', 'hrudníku'], ['belly', 'Břicho', 'břicha'], ['back', 'Záda', 'zad'], ['pelvis', 'Pánev', 'pánve'],
    ['armL', 'Levá paže', 'levé paže'], ['armR', 'Pravá paže', 'pravé paže'],
    ['handL', 'Levá ruka', 'levé ruky'], ['handR', 'Pravá ruka', 'pravé ruky'],
    ['thighL', 'Levé stehno', 'levého stehna'], ['thighR', 'Pravé stehno', 'pravého stehna'],
    ['legL', 'Levý bérec', 'levého bérce'], ['legR', 'Pravý bérec', 'pravého bérce'],
    ['footL', 'Levá noha (chodidlo)', 'levé nohy'], ['footR', 'Pravá noha (chodidlo)', 'pravé nohy'],
  ];

  // what the crew did; `text` reads after "Na místě:" in the description
  const CARE = [
    { group: 'Krvácení', items: [
      ['tourniquet', 'Turniket', 'zástava krvácení turniketem'],
      ['pressure', 'Tlakový obvaz', 'přiložení tlakového obvazu'],
      ['packing', 'Vyplnění rány (packing)', 'tamponáda rány'],
      ['dressing', 'Krytí rány', 'sterilní krytí rány'],
    ] },
    { group: 'Dýchání', items: [
      ['oxygen', 'Kyslík maskou', 'podání kyslíku maskou'],
      ['airway', 'Vzduchovod', 'zajištění dýchacích cest vzduchovodem'],
      ['bvm', 'Dýchání vakem (AMBU)', 'ventilace samorozpínacím vakem'],
      ['intubation', 'Intubace', 'orotracheální intubace'],
      ['decompression', 'Dekomprese hrudníku', 'jehlová dekomprese hrudníku'],
    ] },
    { group: 'Oběh a resuscitace', items: [
      ['iv', 'Kanyla a infuze', 'zajištění žilního vstupu a infuze'],
      ['io', 'Vstup do kosti (IO)', 'zajištění intraoseálního vstupu'],
      ['cpr', 'Resuscitace (KPR)', 'kardiopulmonální resuscitace'],
      ['aed', 'Defibrilace', 'defibrilace'],
    ] },
    { group: 'Znehybnění', items: [
      ['collar', 'Krční límec', 'fixace krční páteře límcem'],
      ['splint', 'Dlaha', 'fixace končetiny dlahou'],
      ['vacuum', 'Vakuová matrace', 'uložení do vakuové matrace'],
      ['board', 'Páteřní deska', 'transport na páteřní desce'],
    ] },
    { group: 'Ostatní', items: [
      ['recovery', 'Zotavovací poloha', 'uložení do zotavovací polohy'],
      ['thermal', 'Izotermická fólie', 'tepelný komfort izotermickou fólií'],
      ['cooling', 'Chlazení popáleniny', 'chlazení popálených ploch'],
      ['calm', 'Uklidnění', 'psychická podpora a uklidnění'],
    ] },
  ];
  const CARE_TEXT = Object.fromEntries(CARE.flatMap((g) => g.items.map(([key, , text]) => [key, text])));

  const MEDS = ['Fentanyl', 'Morfin', 'Paracetamol', 'Kyselina tranexamová', 'Ringerův roztok', 'Fyziologický roztok', 'Kyslík', 'Adrenalin', 'Amiodaron', 'Naloxon', 'Glukóza 40 %', 'Midazolam', 'Ketamin', 'Ondansetron', 'Aktivní uhlí'];

  const OUTCOMES = [
    ['transport', 'Převezen do nemocnice', 'Pacient{ka} byl{a} převezen{a} do Pillbox Medical Centre'],
    ['scene', 'Ošetřen na místě', 'Pacient{ka} byl{a} ošetřen{a} na místě, převoz nebyl nutný'],
    ['refused', 'Odmítl převoz', 'Pacient{ka} převoz odmítl{a} (negativní reverz), byl{a} poučen{a} o rizicích'],
    ['police', 'Předán policii', 'Pacient{ka} byl{a} po ošetření předán{a} policii (PD)'],
    ['fire', 'Předán hasičům', 'Pacient{ka} byl{a} předán{a} hasičům (FD)'],
    ['deceased', 'Zemřel', 'Pacient{ka} na místě zemřel{a}, byla konstatována smrt'],
  ];
  const PRIORITY = [['normal', 'Bez spěchu', ''], ['urgent', 'Urgentně (Code 3)', 'urgentně se zvukovým a světelným výstražným zařízením']];
  const HANDOVER = [['better', 'Lepší', 'zlepšený'], ['stable', 'Stabilní', 'stabilizovaný'], ['same', 'Beze změny', 'nezměněný'], ['worse', 'Horší', 'zhoršený']];

  const find = (list, key) => list.find((item) => (Array.isArray(item) ? item[0] : item.key) === key);
  const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} a ${items[items.length - 1]}`);

  // a = answers: { sex, location, reason, reasonOther, state: {…}, injuries: [{ type, part }],
  // care: [keys], meds: [names], medsOther, outcome, priority, handover }
  function describe(a = {}) {
    const woman = a.sex === 'žena';
    // {ý}/{a}/{ka} endings for the patient's sex
    const g = (text) => text.replace(/\{ý\}/g, woman ? 'á' : 'ý').replace(/\{a\}/g, woman ? 'a' : '').replace(/\{ka\}/g, woman ? 'ka' : '');
    const out = [];
    const reason = find(REASONS, a.reason);
    const why = a.reason === 'other' && a.reasonOther ? `k události: ${a.reasonOther}` : reason ? reason.text : '';
    if (why || a.location) out.push(`Výjezd ${why}${a.location ? `${why ? ', ' : ''}místo: ${a.location}` : ''}.`.replace('Výjezd ,', 'Výjezd,'));

    const s = a.state || {};
    const said = (key) => { const q = find(STATE, key); const o = q && find(q.options, s[key]); return o ? g(o[2]) : ''; };
    const who = woman ? 'žena' : 'muž';
    const state = [said('consc')].filter(Boolean);
    if (state.length || s.breath || s.bleed || s.pulse) {
      const first = `Na místě nalezen${woman ? 'a' : ''} ${who}${state.length ? `, ${state[0]}` : ''}.`;
      const rest = [said('breath'), said('pulse')].filter(Boolean);
      out.push(first + (rest.length ? ` ${cap(list(rest))}.` : '') + (said('bleed') ? ` ${cap(said('bleed'))}.` : ''));
    }
    const pain = said('pain');
    if (pain) out.push(`${woman ? 'Pacientka' : 'Pacient'} ${pain}.`);

    const injuries = (a.injuries || []).map((injury) => {
      const type = find(INJURY_TYPES, injury.type);
      const part = find(BODY_PARTS, injury.part);
      if (!type || !part) return '';
      return `${type[2]} ${part[2]}`;
    }).filter(Boolean);
    if (injuries.length) out.push(`Zjištěno: ${list(injuries)}.`);

    const care = (a.care || []).map((key) => CARE_TEXT[key]).filter(Boolean);
    if (care.length) out.push(`Na místě provedeno: ${list(care)}.`);
    const meds = [...(a.meds || []).filter((name) => MEDS.includes(name)), ...String(a.medsOther || '').split(',').map((x) => x.trim()).filter(Boolean)];
    if (meds.length) out.push(`Podáno: ${meds.join(', ')}.`);

    const outcome = find(OUTCOMES, a.outcome);
    if (outcome) {
      let end = g(outcome[2]);
      const priority = find(PRIORITY, a.priority);
      if (a.outcome === 'transport' && priority?.[2]) end += ` ${priority[2]}`;
      const handover = find(HANDOVER, a.handover);
      if (handover && a.outcome !== 'deceased') end += a.outcome === 'transport' ? `, stav při předání ${handover[2]}` : `, stav ${handover[2]}`;
      out.push(`${end}.`);
    }
    return out.join(' ');
  }

  root.EMS_CALL_BUILDER = { REASONS, STATE, INJURY_TYPES, BODY_PARTS, CARE, MEDS, OUTCOMES, PRIORITY, HANDOVER, describe };
})(typeof window !== 'undefined' ? window : globalThis); // the worker imports it too, for the sheet

/* Zápis výjezdu — what the form offers and how the record writes itself.
   The crew clicks why they went, the primary survey (XABCDE, asked once),
   optional vital signs, the injuries (type × body part) and how it ended.
   From that the record works out
     • the recommended care and drugs — from WHERE the injuries are and the
       patient's state, each with its reason (a tourniquet only for a limb
       bleeding heavily, a chest seal for a penetrating chest wound…); nothing is
       ticked for the crew, they confirm what they actually did,
     • the working diagnoses (MKN-10, official names),
     • the triage category,
     • the description in the usual clinical wording — editable.

   root.EMS_CALL_BUILDER = { injuryFull, REASONS, SURVEY, VITALS, INJURY_TYPES, BODY_PARTS,
   CARE, MEDS, OUTCOMES, PRIORITY, HANDOVER, allowed(type, part),
   recommend(a), diagnoses(a), triage(a), describe(a) } — the worker imports it
   too, for the sheet (on globalThis). */
(function (root) {
  'use strict';

  // ---------- why the crew went ----------
  const REASONS = [
    { key: 'traffic', label: 'Dopravní nehoda', text: 'k dopravní nehodě', trauma: true, energy: true, injury: 'fracture' },
    { key: 'gunshot', label: 'Střelné poranění', text: 'ke střelnému poranění', trauma: true, injury: 'gunshot' },
    { key: 'stab', label: 'Bodné / řezné poranění', text: 'k bodnému poranění', trauma: true, injury: 'stab' },
    { key: 'fall', label: 'Pád', text: 'k pádu', trauma: true, energy: true, injury: 'fracture' },
    { key: 'assault', label: 'Napadení / rvačka', text: 'k napadení', trauma: true, injury: 'contusion' },
    { key: 'burn', label: 'Popálení', text: 'k popálení', trauma: true, injury: 'burn' },
    { key: 'unconscious', label: 'Bezvědomí', text: 'k osobě v bezvědomí', dx: ['R40.2'] },
    { key: 'arrest', label: 'Zástava oběhu', text: 'k náhlé zástavě oběhu', dx: ['I46.9'] },
    { key: 'overdose', label: 'Předávkování / otrava', text: 'k intoxikaci', dx: ['T50.9'] },
    { key: 'seizure', label: 'Křeče', text: 'ke křečovému stavu', dx: ['R56.8'] },
    { key: 'chestpain', label: 'Bolest na hrudi', text: 'k bolesti na hrudi', dx: ['R07.4'] },
    { key: 'dyspnea', label: 'Dušnost', text: 'k dušnosti', dx: ['R06.0'] },
    { key: 'illness', label: 'Jiné onemocnění', text: 'k náhlému zhoršení zdravotního stavu', dx: ['R69'] },
    { key: 'drowning', label: 'Tonutí', text: 'k tonutí', dx: ['T75.1'] },
    { key: 'chemical', label: 'Zasažení chemickou látkou', text: 'k zasažení chemickou látkou', dx: ['T65.9'] },
    { key: 'other', label: 'Jiné', text: 'k události', injury: 'laceration' },
  ];

  // ---------- primary survey: [value, what the crew clicks, how the record says it] ----------
  const SURVEY = [
    { key: 'x', letter: 'X', label: 'Krvácení', options: [
      ['none', 'Nekrvácí', 'bez zevního krvácení'],
      ['mild', 'Mírně krvácí', 'mírné zevní krvácení'],
      ['heavy', 'Silně krvácí', 'silné zevní krvácení'],
      ['massive', 'Masivně, krev stříká', 'masivní (život ohrožující) zevní krvácení'],
    ] },
    { key: 'a', letter: 'A', label: 'Dýchací cesty', options: [
      ['open', 'Volné, mluví', 'dýchací cesty průchodné'],
      ['risk', 'Chrčí, krev / zvratky v ústech', 'dýchací cesty ohrožené (chrčivé dýchání, krev či zvratky v dutině ústní)'],
      ['blocked', 'Neprůchodné', 'dýchací cesty neprůchodné'],
    ] },
    { key: 'b', letter: 'B', label: 'Dýchání', options: [
      ['normal', 'Normální', 'dýchání spontánní, klidné a pravidelné'],
      ['fast', 'Rychlé, namáhavé', 'dýchání zrychlené a namáhavé'],
      ['slow', 'Pomalé, povrchní', 'dýchání povrchní a zpomalené'],
      ['none', 'Nedýchá', 'bez spontánní dechové aktivity'],
    ] },
    { key: 'c', letter: 'C', label: 'Puls', options: [
      ['normal', 'Normální', 'puls na periferii dobře hmatný, pravidelný'],
      ['fast', 'Rychlý', 'puls zrychlený (tachykardie)'],
      ['weak', 'Slabý, sotva hmatný', 'puls slabý, nitkovitý, na periferii obtížně hmatný'],
      ['none', 'Nehmatný', 'puls nehmatný'],
    ] },
    { key: 'skin', letter: 'C', label: 'Kůže', options: [
      ['normal', 'Normální', 'kůže růžová a teplá'],
      ['pale', 'Bledá, studená, opocená', 'kůže bledá, chladná a opocená'],
      ['blue', 'Promodralá', 'kůže cyanotická'],
    ] },
    { key: 'd', letter: 'D', label: 'Vědomí', options: [
      ['alert', 'Při vědomí, ví co se děje', 'při vědomí, orientovan{ý} (AVPU: A)'],
      ['confused', 'Při vědomí, zmatený', 'při vědomí, dezorientovan{ý} (AVPU: A)'],
      ['voice', 'Reaguje jen na oslovení', 'reaguje pouze na oslovení (AVPU: V)'],
      ['pain', 'Reaguje jen na bolest', 'reaguje pouze na bolestivý podnět (AVPU: P)'],
      ['none', 'Nereaguje', 'v bezvědomí, bez reakce na podněty (AVPU: U)'],
    ] },
    { key: 'pain', letter: 'E', label: 'Bolest', options: [
      ['none', 'Nebolí', 'bez bolesti'],
      ['mild', 'Mírná', 'udává mírnou bolest'],
      ['strong', 'Silná', 'udává silnou bolest'],
      ['unknown', 'Nelze zjistit', ''],
    ] },
  ];
  // [key, label, unit, sample]
  const VITALS = [['bp', 'TK', 'mmHg', '120/80'], ['hr', 'P', '/min', '80'], ['rr', 'DF', '/min', '16'], ['spo2', 'SpO₂', '%', '98'], ['gcs', 'GCS', '/15', '15'], ['glu', 'Glykémie', 'mmol/l', '5,5'], ['temp', 'TT', '°C', '36,6']];

  // ---------- injuries ----------
  // [key, label, how the record says it, MKN-10 column, penetrating (can reach a body cavity)]
  const INJURY_TYPES = [
    ['gunshot', 'Střelná rána', 'střelné poranění', 'wound', true],
    ['stab', 'Bodná rána', 'bodné poranění', 'wound', true],
    ['cut', 'Řezná rána', 'řezná rána', 'wound', false],
    ['laceration', 'Tržná rána', 'tržná rána', 'wound', false],
    ['fracture', 'Zlomenina (podezření)', 'suspektní zlomenina', 'fracture', false],
    ['contusion', 'Zhmoždění / modřina', 'kontuze', 'contusion', false],
    ['graze', 'Odřenina', 'oděrka', 'superficial', false],
    ['burn', 'Popálenina', 'popálenina', 'burn', false],
    ['internal', 'Vnitřní krvácení (podezření)', 'suspektní vnitřní krvácení', 'internal', false],
    ['other', 'Jiné poranění', 'poranění', 'other', false],
  ];
  // [key, label, genitive, zone]
  const BODY_PARTS = [
    ['head', 'Hlava', 'hlavy', 'head'], ['face', 'Obličej', 'obličeje', 'face'], ['neck', 'Krk', 'krku', 'neck'],
    ['chest', 'Hrudník', 'hrudníku', 'chest'], ['back', 'Záda (hrudní)', 'zad', 'back'], ['belly', 'Břicho', 'břicha', 'belly'], ['pelvis', 'Pánev / třísla', 'pánve', 'pelvis'],
    ['armL', 'Levá paže', 'levé paže', 'arm'], ['armR', 'Pravá paže', 'pravé paže', 'arm'],
    ['handL', 'Levá ruka', 'levé ruky', 'hand'], ['handR', 'Pravá ruka', 'pravé ruky', 'hand'],
    ['thighL', 'Levé stehno', 'levého stehna', 'thigh'], ['thighR', 'Pravé stehno', 'pravého stehna', 'thigh'],
    ['legL', 'Levý bérec', 'levého bérce', 'leg'], ['legR', 'Pravý bérec', 'pravého bérce', 'leg'],
    ['footL', 'Levá noha (chodidlo)', 'levé nohy', 'foot'], ['footR', 'Pravá noha (chodidlo)', 'pravé nohy', 'foot'],
  ];
  const LIMB = new Set(['arm', 'hand', 'thigh', 'leg', 'foot']);
  const JUNCTION = new Set(['neck', 'pelvis']);
  const CAVITY = new Set(['chest', 'back']);
  // MKN-10 per zone: wound, fracture, contusion, superficial, burn, other, internal bleeding (null = not offered)
  const ZONE_DX = {
    head: ['S01.0', 'S02.0', 'S00.0', 'S00.0', 'T20.0', 'S09.9', null],
    face: ['S01.8', 'S02.9', 'S00.8', 'S00.8', 'T20.0', 'S09.9', null],
    neck: ['S11.9', 'S12.9', 'S10.9', 'S10.9', 'T20.0', 'S19.9', null],
    chest: ['S21.1', 'S22.3', 'S20.2', 'S20.8', 'T21.0', 'S29.9', 'S27.1'],
    back: ['S21.2', 'S22.0', 'S20.2', 'S20.8', 'T21.0', 'S29.9', 'S27.1'],
    belly: ['S31.1', null, 'S30.1', 'S30.8', 'T21.0', 'S39.9', 'S36.9'],
    pelvis: ['S31.0', 'S32.8', 'S30.0', 'S30.8', 'T21.0', 'S39.9', 'S37.9'],
    arm: ['S41.1', 'S42.3', 'S40.0', 'S40.8', 'T22.0', 'S49.9', null],
    hand: ['S61.9', 'S62.8', 'S60.2', 'S60.8', 'T23.0', 'S69.9', null],
    thigh: ['S71.1', 'S72.3', 'S70.1', 'S70.8', 'T24.0', 'S79.9', null],
    leg: ['S81.9', 'S82.2', 'S80.1', 'S80.8', 'T24.0', 'S89.9', null],
    foot: ['S91.3', 'S92.9', 'S90.3', 'S90.8', 'T25.0', 'S99.9', null],
  };
  const GROUP_COLUMN = { wound: 0, fracture: 1, contusion: 2, superficial: 3, burn: 4, other: 5, internal: 6 };
  // the official names (ÚZIS), so the record never paraphrases a diagnosis
  const DX_NAMES = {
    'S01.0': 'Otevřená rána vlasové části hlavy', 'S01.8': 'Otevřená rána jiných částí hlavy', 'S11.9': 'Otevřená rána krku, část NS',
    'S21.1': 'Otevřená rána přední stěny hrudníku', 'S21.2': 'Otevřená rána zadní stěny hrudníku', 'S31.1': 'Otevřená rána břišní stěny',
    'S31.0': 'Otevřená rána dolní části zad a pánve', 'S41.1': 'Otevřená rána paže (nadloktí)', 'S61.9': 'Otevřená rána zápěstí a ruky, část NS',
    'S71.1': 'Otevřená rána stehna', 'S81.9': 'Otevřená rána bérce, část NS', 'S91.3': 'Otevřená rána jiných částí nohy pod kotníkem',
    'S02.0': 'Zlomenina lebeční klenby [fractura calvae]', 'S02.9': 'Zlomenina kostí lebky nebo obličeje, část NS', 'S12.9': 'Zlomenina krku, část NS',
    'S22.3': 'Zlomenina žebra [fractura costae]', 'S22.0': 'Zlomenina hrudního obratle', 'S32.8': 'Zlomenina jiných a neurčených částí bederní páteře a pánve',
    'S42.3': 'Zlomenina diafýzy pažní kosti (humeru)', 'S62.8': 'Zlomenina jiných a neurčených částí zápěstí a ruky', 'S72.3': 'Zlomenina diafýzy kosti stehenní',
    'S82.2': 'Zlomenina diafýzy holenní kosti', 'S92.9': 'Zlomenina nohy pod kotníkem NS',
    'S00.0': 'Povrchní poranění vlasové části hlavy', 'S00.8': 'Povrchní poranění jiných částí hlavy', 'S10.9': 'Povrchní poranění krku, část NS',
    'S20.2': 'Zhmoždění (kontuze) hrudníku', 'S20.8': 'Povrchní poranění jiných a neurčených částí hrudníku', 'S30.1': 'Zhmoždění (kontuze) břišní stěny',
    'S30.0': 'Zhmoždění (kontuze) dolní části zad a pánve', 'S30.8': 'Jiná povrchní poranění břicha, dolní části zad a pánve',
    'S40.0': 'Zhmoždění (kontuze) ramene a paže (nadloktí)', 'S40.8': 'Jiná povrchní poranění ramene a paže (nadloktí)',
    'S60.2': 'Zhmoždění (kontuze) jiných částí zápěstí a ruky', 'S60.8': 'Jiná povrchní poranění zápěstí a ruky',
    'S70.1': 'Zhmoždění stehna', 'S70.8': 'Jiná povrchní poranění kyčle a stehna', 'S80.1': 'Zhmoždění (kontuze) jiných a neurčených částí bérce',
    'S80.8': 'Jiná povrchní poranění bérce', 'S90.3': 'Zhmoždění jiných a neurčených částí nohy pod kotníkem', 'S90.8': 'Jiná povrchní poranění kotníku a nohy pod ním',
    'T20.0': 'Popálenina neurčeného stupně hlavy a krku', 'T21.0': 'Popálenina neurčeného stupně trupu', 'T22.0': 'Popálenina neurčeného stupně ramene a horní končetiny, kromě zápěstí a ruky',
    'T23.0': 'Popálenina neurčeného stupně zápěstí a ruky', 'T24.0': 'Popálenina neurčeného stupně kyčelní krajiny a dolní končetiny, kromě kotníku a nohy pod ním', 'T25.0': 'Popálenina neurčeného stupně kotníku a nohy pod ním',
    'S09.9': 'Neurčené poranění hlavy', 'S19.9': 'Neurčené poranění krku', 'S29.9': 'Neurčené poranění hrudníku', 'S39.9': 'Neurčené poranění břicha, dolní části zad a pánve',
    'S49.9': 'Neurčené poranění ramene a paže (nadloktí)', 'S69.9': 'Neurčené poranění zápěstí a ruky', 'S79.9': 'Neurčené poranění kyčle a stehna', 'S89.9': 'Neurčená poranění bérce', 'S99.9': 'Neurčené poranění kotníku a nohy pod ním',
    'S06.0': 'Otřes mozku', 'S06.9': 'Nitrolební poranění NS', 'S27.0': 'Úrazový pneumotorax', 'S36.9': 'Poranění neurčeného nitrobřišního orgánu', 'S27.1': 'Úrazový hemotorax', 'S37.9': 'Poranění neurčeného pánevního orgánu', 'T79.4': 'Úrazový šok',
    'I46.9': 'Srdeční zástava NS', 'R40.2': 'Bezvědomí (kóma) NS', 'R55': 'Mdloba (synkopa) a zhroucení (kolaps)', 'T50.9': 'Otrava léčivy - jiné a neurčené léky, léčiva, návykové a biologické látky',
    'R56.8': 'Jiné a neurčené křeče', 'R07.4': 'Bolest hrudi NS', 'R06.0': 'Dušnost [dyspnoe]', 'R69': 'Neznámé a neurčené příčiny nemocnosti', 'T75.1': 'Tonutí a utonutí', 'T65.9': 'Toxický účinek neurčené látky', 'E16.2': 'Hypoglykemie NS',
  };

  // ---------- care, grouped along XABCDE: [key, label, how the record says it] ----------
  const CARE = [
    { group: 'X · Zástava krvácení', items: [
      ['tourniquet', 'Turniket', 'aplikace turniketu'],
      ['pressure', 'Tlakový obvaz', 'tlakový obvaz'],
      ['packing', 'Tamponáda rány (packing)', 'tamponáda rány hemostatickým obvazem'],
      ['pelvic', 'Pánevní pás', 'stabilizace pánve pánevním pásem'],
    ] },
    { group: 'A · Dýchací cesty', items: [
      ['suction', 'Odsátí', 'odsátí z dutiny ústní'],
      ['airway', 'Vzduchovod', 'zavedení vzduchovodu'],
      ['sga', 'Supraglotická pomůcka (i-gel)', 'zajištění dýchacích cest supraglotickou pomůckou'],
      ['intubation', 'Intubace', 'orotracheální intubace'],
    ] },
    { group: 'B · Dýchání', items: [
      ['bvm', 'Dýchání vakem (AMBU)', 'ventilace samorozpínacím vakem'],
      ['chestseal', 'Okluzivní krytí hrudníku', 'okluzivní krytí rány hrudníku (chest seal)'],
      ['decompression', 'Dekomprese hrudníku jehlou', 'jehlová dekomprese hrudníku'],
    ] },
    { group: 'C · Oběh', items: [
      ['iv', 'Žilní vstup (kanyla)', 'zajištění periferního žilního vstupu'],
      ['io', 'Vstup do kosti (IO)', 'zajištění intraoseálního vstupu'],
      ['cpr', 'Resuscitace (KPR)', 'kardiopulmonální resuscitace'],
      ['aed', 'Defibrilace', 'defibrilace'],
      ['shockpos', 'Protišoková poloha', 'protišoková poloha'],
      ['monitor', 'Monitorace (EKG, SpO₂, TK)', 'monitorace vitálních funkcí'],
    ] },
    { group: 'D · Neurologie a páteř', items: [
      ['collar', 'Krční límec', 'fixace krční páteře límcem'],
      ['vacuum', 'Vakuová matrace', 'imobilizace ve vakuové matraci'],
      ['scoop', 'Scoop rám / páteřní deska', 'přesun na scoop rámu'],
      ['headup', 'Zvýšená poloha hlavy (30°)', 'poloha se zvýšenou horní polovinou těla'],
      ['recovery', 'Zotavovací poloha', 'zotavovací poloha'],
      ['glucose', 'Změření glykémie', 'měření glykémie'],
    ] },
    { group: 'E · Rány, zlomeniny, prostředí', items: [
      ['dressing', 'Sterilní krytí rány', 'sterilní krytí rány'],
      ['moist', 'Vlhké sterilní krytí (břicho)', 'krytí rány břicha vlhkým sterilním obvazem'],
      ['splint', 'Dlaha', 'fixace končetiny dlahou'],
      ['cooling', 'Chlazení popáleniny', 'chlazení popálených ploch vodou'],
      ['burndressing', 'Krytí popálenin', 'sterilní krytí popálenin'],
      ['thermal', 'Izotermická fólie', 'ochrana před podchlazením izotermickou fólií'],
    ] },
  ];
  const CARE_TEXT = Object.fromEntries(CARE.flatMap((g) => g.items.map(([key, , text]) => [key, text])));
  const CARE_LABEL = Object.fromEntries(CARE.flatMap((g) => g.items.map(([key, label]) => [key, label])));

  // [name, default dose, route]
  const MEDS = [
    ['Kyslík', '15 l/min', 'maskou'], ['Fentanyl', '100 µg', 'i.v.'], ['Morfin', '5 mg', 'i.v.'], ['Ketamin', '25 mg', 'i.v.'], ['Paracetamol', '1 g', 'i.v.'],
    ['Kyselina tranexamová', '1 g', 'i.v.'], ['Ringerův roztok', '500 ml', 'i.v.'], ['Fyziologický roztok', '500 ml', 'i.v.'],
    ['Adrenalin', '1 mg', 'i.v.'], ['Amiodaron', '300 mg', 'i.v.'], ['Naloxon', '0,4 mg', 'i.v.'], ['Glukóza 40 %', '40 ml', 'i.v.'],
    ['Midazolam', '5 mg', 'i.m.'], ['Ondansetron', '4 mg', 'i.v.'], ['Kyselina acetylsalicylová', '324 mg', 'p.o. (rozkousat)'], ['Nitroglycerin', '0,4 mg', 's.l.'],
    ['Salbutamol', '2,5 mg', 'inhalačně'], ['Aktivní uhlí', '50 g', 'p.o.'],
  ];

  const OUTCOMES = [
    ['transport', 'Převezen do nemocnice'], ['scene', 'Ošetřen na místě'], ['refused', 'Odmítl převoz'],
    ['police', 'Předán policii'], ['fire', 'Předán hasičům'], ['deceased', 'Zemřel'],
  ];
  const PRIORITY = [['normal', 'Bez výstražného zařízení', ''], ['urgent', 'S výstražným zařízením (Code 3)', ' s použitím výstražného zařízení']];
  const HANDOVER = [['better', 'Zlepšený', 'zlepšeném'], ['stable', 'Stabilizovaný', 'stabilizovaném'], ['same', 'Nezměněný', 'nezměněném'], ['worse', 'Zhoršený', 'zhoršeném']];
  const TRIAGE = {
    red: 'I · Kritický stav (červená)', yellow: 'II · Závažný stav (žlutá)', green: 'III · Lehké poranění / onemocnění (zelená)', black: 'Bez známek života (černá)',
  };

  const find = (list, key) => list.find((item) => (Array.isArray(item) ? item[0] : item.key) === key);
  const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} a ${items[items.length - 1]}`);
  const typeOf = (key) => find(INJURY_TYPES, key);
  const partOf = (key) => find(BODY_PARTS, key);
  const zoneOf = (key) => partOf(key)?.[3] || '';
  // a body part where this kind of injury makes sense (no fracture of the belly)
  const allowed = (type, part) => { const t = typeOf(type); const z = zoneOf(part); return Boolean(t && z && ZONE_DX[z][GROUP_COLUMN[t[3]]]); };
  const injuriesOf = (a) => (a.injuries || []).filter((i) => allowed(i.type, i.part));
  const num = (value) => { const n = parseFloat(String(value || '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
  const penetrating = (i) => Boolean(typeOf(i.type)[4]);
  const isWound = (i) => typeOf(i.type)[3] === 'wound';
  // each injury may say how much it bleeds; the overall X answer stands in only
  // while no injury says it (otherwise one heavy bleed would spill onto the rest)
  const bleedOf = (i, s = {}, all = []) => (isWound(i) || (i.type === 'fracture' && i.open) ? i.bleed || (all.some((x) => x.bleed) ? '' : s.x || '') : '');
  const BLEED_WORDS = { mild: 's mírným krvácením', heavy: 'se silným krvácením', massive: 's masivním krvácením' };
  const injuryText = (i) => (i.type === 'internal' ? `suspektní vnitřní krvácení v oblasti ${partOf(i.part)[2]}` : `${i.type === 'fracture' && i.open ? 'suspektní otevřená zlomenina' : typeOf(i.type)[2]} ${partOf(i.part)[2]}`);
  const injuryFull = (i) => `${injuryText(i)}${i.bleed && BLEED_WORDS[i.bleed] && bleedOf(i) ? ` ${BLEED_WORDS[i.bleed]}` : ''}`;

  // ---------- what to do, and why ----------
  function recommend(a = {}) {
    const s = a.survey || {};
    const v = a.vitals || {};
    const reason = find(REASONS, a.reason);
    const care = new Map();
    const meds = new Map();
    const add = (map, key, why) => { if (!map.has(key)) map.set(key, []); if (why && !map.get(key).includes(why)) map.get(key).push(why); };
    const injuries = injuriesOf(a);
    const heavy = (i) => ['heavy', 'massive'].includes(bleedOf(i, s, injuries));
    // suspected internal bleeding (chest, back, belly, pelvis) is treated as heavy bleeding that can't be stopped on the spot
    const internal = injuries.filter((i) => i.type === 'internal');
    const bleeding = ['heavy', 'massive'].includes(s.x) || injuries.some((i) => ['heavy', 'massive'].includes(i.bleed) && bleedOf(i)) || internal.length > 0;
    const noPulse = s.c === 'none';
    const sys = num(String(v.bp || '').split('/')[0]);
    const shock = s.c === 'weak' || s.skin === 'pale' || (sys !== null && sys < 90);
    const spo2 = num(v.spo2);
    const trauma = Boolean(reason?.trauma) || injuries.length > 0;
    const reduced = ['confused', 'voice', 'pain', 'none'].includes(s.d);

    // no pulse: resuscitation first
    if (noPulse || reason?.key === 'arrest') {
      add(care, 'cpr', 'zástava oběhu – nehmatný puls');
      add(care, 'aed', 'analýza rytmu, výboj při defibrilovatelném rytmu');
      add(care, 'sga', 'zajištění dýchacích cest při KPR');
      add(care, 'bvm', 'ventilace při KPR');
      add(care, 'io', 'rychlý cévní přístup při KPR');
      add(meds, 'Adrenalin', 'KPR – 1 mg každých 3–5 minut');
      if ((a.care || []).includes('aed')) add(meds, 'Amiodaron', 'po 3. výboji při defibrilovatelném rytmu');
    }
    // X: where it bleeds decides how to stop it
    for (const i of injuries) {
      const zone = zoneOf(i.part);
      const openFracture = i.type === 'fracture' && i.open;
      if (!isWound(i) && !openFracture) continue;
      const strong = heavy(i);
      const lvl = BLEED_WORDS[bleedOf(i, s, injuries)];
      const injuryFull = () => `${injuryText(i)}${lvl ? ` ${lvl}` : ''}`; // with the overall X when the injury itself doesn't say
      if (openFracture) add(care, strong ? 'pressure' : 'dressing', `${injuryFull()} – kostní úlomky nezatlačovat`);
      else if (LIMB.has(zone)) add(care, strong ? 'tourniquet' : 'pressure', injuryFull());
      else if (JUNCTION.has(zone)) {
        if (strong) add(care, 'packing', `${injuryFull()} – turniket zde přiložit nelze`);
        add(care, 'pressure', injuryFull());
      } else if (zone === 'belly') add(care, 'moist', `${injuryFull()} – nic nevytahovat, nic ústy`);
      else if (CAVITY.has(zone) && penetrating(i)) {
        add(care, 'chestseal', `penetrující poranění ${partOf(i.part)[2]}`);
        if (['fast', 'slow', 'none'].includes(s.b) || (spo2 !== null && spo2 < 90)) add(care, 'decompression', 'penetrující poranění hrudníku se zhoršeným dýcháním – podezření na tenzní pneumotorax');
      } else add(care, strong ? 'pressure' : 'dressing', injuryFull());
    }
    // A
    if (s.a === 'risk') add(care, 'suction', 'krev nebo zvratky v dýchacích cestách');
    if (s.a === 'risk' || s.a === 'blocked' || (['pain', 'none'].includes(s.d) && !noPulse)) add(care, 'airway', s.a === 'blocked' ? 'neprůchodné dýchací cesty' : 'porucha vědomí – riziko zapadnutí jazyka');
    // B
    if (s.b === 'none' && !noPulse) add(care, 'bvm', 'nedýchá');
    if (!noPulse && (['fast', 'slow'].includes(s.b) || (spo2 !== null && spo2 < 94) || s.skin === 'blue' || shock)) add(meds, 'Kyslík', spo2 !== null && spo2 < 94 ? `SpO₂ ${spo2} %` : shock ? 'známky šoku' : 'zhoršené dýchání');
    if (s.b === 'slow' && ['voice', 'pain', 'none'].includes(s.d) && (reason?.key === 'overdose' || !trauma)) add(meds, 'Naloxon', 'porucha vědomí s pomalým dýcháním – podezření na opioidy');
    // C
    if ((shock || bleeding) && !noPulse) {
      add(care, 'iv', internal.length ? 'podezření na vnitřní krvácení – náhrada objemu' : bleeding ? 'krvácení – náhrada objemu' : 'známky šoku');
      if (trauma && bleeding) add(meds, 'Kyselina tranexamová', internal.length ? 'podezření na vnitřní krvácení – do 3 hodin od úrazu' : 'úraz se silným krvácením – do 3 hodin od úrazu');
      add(meds, 'Ringerův roztok', trauma ? 'permisivní hypotenze – cíl TK sys. 80–90 mmHg' : 'známky šoku');
      add(care, 'thermal', 'prevence podchlazení při krvácení / šoku');
      if (!injuries.some((i) => ['head', 'face', 'neck', 'chest', 'back'].includes(zoneOf(i.part)))) add(care, 'shockpos', 'známky šoku bez poranění hlavy a hrudníku');
    }
    for (const i of internal) {
      if (zoneOf(i.part) === 'pelvis') add(care, 'pelvic', 'podezření na krvácení do pánve – pánevní pás i bez jisté zlomeniny');
      add(care, 'monitor', 'podezření na vnitřní krvácení – sledovat tlak a puls, rychlý transport k operačnímu řešení');
    }
    // D: the spine, the head, the sugar
    const headHit = injuries.some((i) => ['head', 'face'].includes(zoneOf(i.part)));
    if (reason?.energy) { add(care, 'collar', 'vysokoenergetický mechanismus úrazu'); add(care, 'vacuum', 'vysokoenergetický mechanismus úrazu'); add(care, 'scoop', 'šetrný přesun při podezření na poranění páteře'); }
    if (headHit && reduced) { add(care, 'collar', 'poranění hlavy s poruchou vědomí – riziko poranění krční páteře'); if (!noPulse) add(care, 'headup', 'poranění hlavy – prevence nitrolebního otoku'); }
    for (const i of injuries) {
      if (i.type !== 'fracture') continue;
      const zone = zoneOf(i.part);
      if (LIMB.has(zone)) add(care, 'splint', injuryText(i));
      if (zone === 'pelvis') add(care, 'pelvic', 'podezření na zlomeninu pánve');
      if (['neck', 'back'].includes(zone)) { add(care, 'collar', injuryText(i)); add(care, 'vacuum', injuryText(i)); add(care, 'scoop', injuryText(i)); }
    }
    if (!trauma && ['pain', 'none'].includes(s.d) && ['normal', 'fast', 'slow'].includes(s.b) && !noPulse) add(care, 'recovery', 'bezvědomí se zachovaným dýcháním');
    if (!trauma && !noPulse && (reduced || ['unconscious', 'seizure'].includes(reason?.key))) add(care, 'glucose', 'porucha vědomí – vyloučit hypoglykémii');
    const glu = num(v.glu);
    if (glu !== null && glu < 3.5) add(meds, 'Glukóza 40 %', `glykémie ${String(v.glu).trim()} mmol/l`);
    if (reason?.key === 'seizure') add(meds, 'Midazolam', 'křeče trvající déle než 5 minut');
    if (reason?.key === 'overdose' && s.d === 'alert') add(meds, 'Aktivní uhlí', 'perorální intoxikace u pacienta při vědomí');
    if (reason?.key === 'chestpain') {
      add(care, 'monitor', 'bolest na hrudi – EKG');
      add(meds, 'Kyselina acetylsalicylová', 'bolest na hrudi – podezření na akutní koronární syndrom');
      if (!shock) add(meds, 'Nitroglycerin', 'bolest na hrudi při TK sys. nad 90 mmHg');
    }
    if (reason?.key === 'dyspnea') { add(meds, 'Kyslík', 'dušnost'); add(meds, 'Salbutamol', 'dušnost s pískoty – astma / CHOPN'); }
    // E: burns, warmth, pain
    if (injuries.some((i) => i.type === 'burn')) { add(care, 'cooling', 'popálenina – chladit vodou max. 10 minut'); add(care, 'burndressing', 'popálenina'); add(care, 'thermal', 'popálenina – riziko podchlazení'); }
    if (reason?.key === 'drowning') { add(care, 'thermal', 'tonutí – podchlazení'); if (!noPulse) add(meds, 'Kyslík', 'tonutí'); }
    if (s.pain === 'strong' && !noPulse && ['alert', 'confused'].includes(s.d)) add(meds, shock ? 'Ketamin' : 'Fentanyl', shock ? 'silná bolest při známkách šoku – ketamin nesnižuje tlak' : 'silná bolest');
    if (s.pain === 'mild' && !noPulse) add(meds, 'Paracetamol', 'mírná bolest');
    if ((trauma || reduced || shock) && !noPulse) add(care, 'monitor', 'kontrola vitálních funkcí během transportu');
    return {
      care: [...care].map(([key, why]) => ({ key, label: CARE_LABEL[key], why: why.join('; ') })),
      meds: [...meds].map(([name, why]) => ({ name, why: why.join('; ') })),
    };
  }

  // ---------- working diagnoses (MKN-10) ----------
  function diagnoses(a = {}) {
    const s = a.survey || {};
    const out = [];
    const add = (code, note = '') => { if (DX_NAMES[code] && !out.some((d) => d.code === code)) out.push({ code, name: DX_NAMES[code], note }); };
    const injuries = injuriesOf(a);
    for (const i of injuries) add(ZONE_DX[zoneOf(i.part)][GROUP_COLUMN[typeOf(i.type)[3]]], injuryFull(i));
    for (const i of injuries) {
      const zone = zoneOf(i.part);
      if (CAVITY.has(zone) && penetrating(i) && ['fast', 'slow', 'none'].includes(s.b)) add('S27.0', 'suspektní');
      if (zone === 'belly' && penetrating(i)) add('S36.9', 'suspektní');
      if (['head', 'face'].includes(zone) && ['confused', 'voice'].includes(s.d)) add('S06.0', 'suspektní');
      if (['head', 'face'].includes(zone) && ['pain', 'none'].includes(s.d)) add('S06.9', 'suspektní');
    }
    if (injuries.length && (['heavy', 'massive'].includes(s.x) || injuries.some((i) => i.type === 'internal' || ['heavy', 'massive'].includes(bleedOf(i, s, injuries)))) && (s.c === 'weak' || s.skin === 'pale')) add('T79.4');
    const reasonDx = (find(REASONS, a.reason)?.dx || []).map((code) => (code === 'R40.2' && ['alert', 'confused'].includes(s.d) ? 'R55' : code));
    for (const code of reasonDx) add(code);
    const glu = num(a.vitals?.glu);
    if (glu !== null && glu < 3.5) add('E16.2');
    return out;
  }

  // ---------- triage ----------
  function triage(a = {}) {
    const s = a.survey || {};
    if (a.outcome === 'deceased') return 'black';
    const injuries = injuriesOf(a);
    const sys = num(String(a.vitals?.bp || '').split('/')[0]);
    const spo2 = num(a.vitals?.spo2);
    const shock = s.c === 'weak' || (s.skin === 'pale' && (s.c === 'fast' || ['heavy', 'massive'].includes(s.x))) || (sys !== null && sys < 90);
    if (s.c === 'none' || ['none', 'slow'].includes(s.b) || shock || ['pain', 'none'].includes(s.d) || s.x === 'massive' || injuries.some((i) => bleedOf(i, s, injuries) === 'massive') || ['risk', 'blocked'].includes(s.a) || (spo2 !== null && spo2 < 90) || a.reason === 'arrest') return 'red';
    if (s.x === 'heavy' || injuries.some((i) => bleedOf(i, s, injuries) === 'heavy') || s.b === 'fast' || s.c === 'fast' || s.skin === 'pale' || ['confused', 'voice'].includes(s.d)
      || injuries.some((i) => penetrating(i) && ['head', 'neck', 'chest', 'back', 'belly', 'pelvis'].includes(zoneOf(i.part)))
      || injuries.some((i) => i.type === 'fracture' && ['thigh', 'pelvis', 'neck', 'back'].includes(zoneOf(i.part)))
      || injuries.some((i) => i.type === 'burn' || i.type === 'internal') || ['chestpain', 'dyspnea', 'overdose', 'seizure', 'drowning', 'unconscious'].includes(a.reason)) return 'yellow';
    return 'green';
  }

  // ---------- the description ----------
  // a = { sex, location, occurredAt, times: { arrived, handed }, reason, reasonOther,
  //       survey, vitals, injuries, care, meds: [{ name, dose, route }], medsOther, outcome, priority, handover }
  function describeLegacy(a = {}) {
    const woman = a.sex === 'žena';
    const g = (text) => text.replace(/\{ý\}/g, woman ? 'á' : 'ý');
    const P = woman ? 'Pacientka' : 'Pacient';
    const end = (base) => `${base}${woman ? 'a' : ''}`; // transportován → transportována
    const s = a.survey || {};
    const v = a.vitals || {};
    const out = [];
    const reason = find(REASONS, a.reason);
    const why = a.reason === 'other' && a.reasonOther ? `k události (${a.reasonOther})` : reason ? reason.text : '';
    const callAt = /T(\d{2}:\d{2})/.exec(a.occurredAt || '')?.[1];
    const head = [why && `výjezd ${why}`, a.location && `místo zásahu ${a.location}`].filter(Boolean).join(', ');
    const times = [callAt && `výzva v ${callAt}`, a.times?.arrived && `na místě v ${a.times.arrived}`].filter(Boolean).join(', ');
    if (head || times) out.push(`${cap([head, times].filter(Boolean).join('; '))}.`);

    const said = (key) => { const q = find(SURVEY, key); const o = q && find(q.options, s[key]); return o ? g(o[2]) : ''; };
    if (s.d) out.push(`Při příjezdu posádky nalezen${woman ? 'a' : ''} ${woman ? 'žena' : 'muž'}, ${said('d')}.`);
    const survey = [
      said('x') && `X – ${said('x')}`, said('a') && `A – ${said('a')}`, said('b') && `B – ${said('b')}`,
      (said('c') || said('skin')) && `C – ${[said('c'), said('skin')].filter(Boolean).join(', ')}`,
    ].filter(Boolean);
    if (survey.length) out.push(`Primární vyšetření: ${survey.join('; ')}.`);
    const vitals = VITALS.filter(([key]) => String(v[key] || '').trim()).map(([key, label, unit]) => `${label} ${String(v[key]).trim()}${key === 'gcs' ? '' : unit.startsWith('/') ? unit : ` ${unit}`}`);
    if (vitals.length) out.push(`Vitální funkce: ${vitals.join(', ')}.`);
    const injuries = injuriesOf(a).map(injuryFull);
    const pain = said('pain');
    if (injuries.length) out.push(`E – zjištěno: ${list(injuries)}${pain ? `; ${pain}` : ''}.`);
    else if (pain) out.push(`${P} ${pain}.`);

    const care = (a.care || []).map((key) => CARE_TEXT[key]).filter(Boolean);
    if (care.length) out.push(`Ošetření: ${list(care)}.`);
    const meds = [...(a.meds || []).filter((m) => m && m.name).map((m) => [m.name, m.dose, m.route].filter(Boolean).join(' ')), ...String(a.medsOther || '').split(',').map((x) => x.trim()).filter(Boolean)];
    if (meds.length) out.push(`Farmakoterapie: ${meds.join(', ')}.`);

    const at = a.times?.handed ? ` v ${a.times.handed}` : '';
    const state = find(HANDOVER, a.handover);
    const priority = find(PRIORITY, a.priority);
    const after = state ? `; stav při ukončení ${state[1].toLowerCase()}` : '';
    switch (a.outcome) {
      case 'transport': out.push(`${P} ${end('transportován')} do Pillbox Medical Centre${priority?.[2] || ''}, ${end('předán')} na urgentním příjmu${at}${state ? ` ve stavu ${state[2]}` : ''}.`); break;
      case 'scene': out.push(`${P} ${end('ošetřen')} na místě, transport nebyl indikován${after}.`); break;
      case 'refused': out.push(`${P} transport ${woman ? 'odmítla' : 'odmítl'}, ${end('poučen')} o možných následcích, sepsán negativní reverz${after}.`); break;
      case 'police': out.push(`${P} po ošetření ${end('předán')} hlídce SASP${at}${state ? ` ve stavu ${state[2]}` : ''}.`); break;
      case 'fire': out.push(`${P} ${end('předán')} jednotce SAFR${at}${state ? ` ve stavu ${state[2]}` : ''}.`); break;
      case 'deceased': out.push((a.care || []).includes('cpr') ? `Přes zahájenou resuscitaci se nepodařilo obnovit známky života, smrt konstatována${at}.` : `Na místě konstatována smrt${at}.`); break;
      default: break;
    }
    return out.join(' ').replace(/\.\./g, '.'); // a dose like "i.v." ends a sentence on its own
  }

  // ---------- the description, written as a clinician would (prose, no checklist letters) ----------
  // care that belongs to a place on the body: [care key, phrase, which injuries it was done on]
  const SITE_CARE = {
    tourniquet: ['aplikace turniketu', (i) => ['heavy', 'massive'].includes(i.bleed) && LIMB.has(zoneOf(i.part))],
    pressure: ['tlakový obvaz', (i) => Boolean(i.bleed) && i.bleed !== 'none'],
    packing: ['tamponáda rány hemostatickým obvazem', (i) => ['heavy', 'massive'].includes(i.bleed) && isWound(i)],
    dressing: ['sterilní krytí rány', (i) => isWound(i) || i.type === 'graze' || (i.type === 'fracture' && i.open)],
    moist: ['vlhké sterilní krytí rány', (i) => isWound(i) && zoneOf(i.part) === 'belly'],
    chestseal: ['okluzivní krytí rány', (i) => penetrating(i) && CAVITY.has(zoneOf(i.part))],
    splint: ['fixace dlahou', (i) => i.type === 'fracture' && LIMB.has(zoneOf(i.part))],
    cooling: ['chlazení popálenin', (i) => i.type === 'burn'],
    burndressing: ['sterilní krytí popálenin', (i) => i.type === 'burn'],
  };
  // each care done, in clinical wording, with where it was done when that follows from the injuries
  function careLines(a = {}) {
    const injuries = injuriesOf(a);
    const order = Object.keys(CARE_TEXT);
    return [...new Set(a.care || [])].filter((key) => CARE_TEXT[key]).sort((x, y) => order.indexOf(x) - order.indexOf(y)).map((key) => {
      const site = SITE_CARE[key];
      const parts = site ? [...new Set(injuries.filter(site[1]).map((i) => partOf(i.part)[2]))] : [];
      return parts.length ? `${site[0]} v oblasti ${list(parts)}` : CARE_TEXT[key];
    });
  }
  const medLines = (a = {}) => [
    ...(a.meds || []).filter((m) => m && m.name).map((m) => [m.name, m.dose, m.route].filter(Boolean).join(' ')),
    ...String(a.medsOther || '').split(',').map((x) => x.trim()).filter(Boolean),
  ];

  function narrativeParts(a = {}) {
    const woman = a.sex === 'žena';
    const g = (text) => text.replace(/\{ý\}/g, woman ? 'á' : 'ý');
    const P = woman ? 'Pacientka' : 'Pacient';
    const end = (base) => `${base}${woman ? 'a' : ''}`; // transportován → transportována
    const s = a.survey || {};
    const v = a.vitals || {};
    const said = (key) => { const q = find(SURVEY, key); const o = q && find(q.options, s[key]); return o ? g(o[2]) : ''; };
    const reason = find(REASONS, a.reason);
    const conscious = ['alert', 'confused'].includes(s.d);

    // 1) the call and what the crew found
    const why = a.reason === 'other' && a.reasonOther ? `k události (${a.reasonOther})` : reason ? reason.text : '';
    const callAt = /T(\d{2}:\d{2})/.exec(a.occurredAt || '')?.[1];
    const dispatch = why || callAt || a.location ? `Posádka vyslána${callAt ? ` v ${callAt}` : ''}${why ? ` ${why}` : ''}${a.location ? `, místo zásahu ${a.location}` : ''}.` : '';
    const found = s.d ? `Na místě${a.times?.arrived ? ` v ${a.times.arrived}` : ''} ${end('nalezen')} ${woman ? 'žena' : 'muž'}, ${said('d').replace(/ \(AVPU: (\w)\)/, ', AVPU $1')}.` : a.times?.arrived ? `Na místě v ${a.times.arrived}.` : '';

    // 2) the examination: airway, breathing, circulation as one sentence, bleeding, then the injuries
    const exam = [];
    const abc = [said('a'), said('b'), [said('c'), said('skin')].filter(Boolean).join(', ')].filter(Boolean);
    const stable = s.a === 'open' && s.b === 'normal' && s.c === 'normal' && (!s.skin || s.skin === 'normal');
    if (abc.length) exam.push(`Primárním vyšetřením ${abc.join(', ')}.`);
    if (stable && conscious) exam.push('Základní životní funkce stabilní.');
    const injuries = injuriesOf(a);
    if (s.x === 'none') exam.push('Bez zevního krvácení.');
    else if (said('x') && !injuries.some((i) => i.bleed)) exam.push(`${cap(said('x'))}.`);
    if (injuries.length) exam.push(`Vyšetřením celého těla zjištěno: ${list(injuries.map(injuryFull))}.`);
    const pain = conscious ? said('pain') : '';
    if (pain) exam.push(`${cap(pain)}.`);
    const vitals = VITALS.filter(([key]) => String(v[key] || '').trim()).map(([key, label, unit]) => `${label} ${String(v[key]).trim()}${key === 'gcs' ? '' : unit.startsWith('/') ? unit : ` ${unit}`}`);
    if (vitals.length) exam.push(`Vitální funkce: ${vitals.join(', ')}.`);


    // 3) what was done
    const care = careLines(a);
    const meds = medLines(a);
    const medText = meds.map((m) => m.charAt(0).toLowerCase() + m.slice(1)).join(', ');

    // 4) how it ended
    const at = a.times?.handed ? ` v ${a.times.handed}` : '';
    const state = find(HANDOVER, a.handover);
    const inState = state ? ` ve stavu ${state[2]}` : '';
    const priority = find(PRIORITY, a.priority);
    let last = '';
    switch (a.outcome) {
      case 'transport': last = `${P} ${end('transportován')} do Pillbox Medical Centre${priority?.[2] || ''}, na urgentním příjmu ${end('předán')}${at}${inState}.`; break;
      case 'scene': last = `${P} ${end('ošetřen')} na místě, transport nebyl indikován.${state ? ` Stav při ukončení ${state[1].toLowerCase()}.` : ''}`; break;
      case 'refused': last = `${P} transport ${woman ? 'odmítla' : 'odmítl'}. ${end('Poučen')} o možných následcích, sepsán negativní reverz.${state ? ` Stav při ukončení ${state[1].toLowerCase()}.` : ''}`; break;
      case 'police': last = `${P} po ošetření ${end('předán')} hlídce SASP${at}${inState}.`; break;
      case 'fire': last = `${P} ${end('předán')} jednotce SAFR${at}${inState}.`; break;
      case 'deceased': last = (a.care || []).includes('cpr') ? `Přes zahájenou resuscitaci se nepodařilo obnovit známky života, smrt konstatována${at}.` : `Na místě konstatována smrt${at}.`; break;
      default: break;
    }
    return { woman, P, end, dispatch, found, exam: exam.join(' '), care, medText, last, at, inState, priority };
  }
  const tidy = (paras) => paras.filter(Boolean).join('\n\n').replace(/\.\./g, '.'); // a dose like "i.v." ends a sentence on its own

  function describe(a = {}) {
    const n = narrativeParts(a);
    return tidy([
      [n.dispatch, n.found].filter(Boolean).join(' '),
      n.exam,
      [n.care.length && `Na místě provedeno: ${list(n.care)}.`, n.medText && `Podáno: ${n.medText}.`].filter(Boolean).join(' '),
      n.last,
    ]);
  }

  // the same call as the history in the hospital's medical report: told from the receiving doctor's side
  function hospitalHistory(a = {}) {
    const n = narrativeParts(a);
    const urgent = a.outcome === 'transport' ? n.priority?.[2] || '' : '';
    const found = n.found ? `Dle záznamu posádky ${n.found.charAt(0).toLowerCase()}${n.found.slice(1)}` : '';
    return tidy([
      [`${n.P} ${n.end('přivezen')} posádkou EMS${urgent}${a.location ? `, místo zásahu ${a.location}` : ''}.`, found].filter(Boolean).join(' '),
      n.exam,
      [n.care.length && `Přednemocniční ošetření: ${list(n.care)}.`, n.medText && `Přednemocničně podáno: ${n.medText}.`].filter(Boolean).join(' '),
      a.outcome === 'transport' ? `Na urgentním příjmu ${n.end('předán')}${n.at}${n.inState}.` : '',
    ]);
  }

  root.EMS_CALL_BUILDER = { injuryFull, REASONS, SURVEY, VITALS, INJURY_TYPES, BODY_PARTS, CARE, MEDS, OUTCOMES, PRIORITY, HANDOVER, TRIAGE, DX_NAMES, allowed, recommend, diagnoses, triage, describe, describeLegacy, hospitalHistory, careLines, medLines };
})(typeof window !== 'undefined' ? window : globalThis); // the worker imports it too, for the sheet

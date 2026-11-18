/* Lékařské záznamy — předvolby. A doctor picks a common situation (gunshot
   wound, fracture, appendectomy…), answers a few questions (where exactly,
   bleeding, which structures were hit, state on arrival…) and the record's
   text writes itself in the usual clinical wording. Everything stays editable.

   A preset: { key, label, params, build(p, c) → { field: value } }.
   A param: { key, label, options: [[value, label]] or (p) => options,
   type: 'checks' for several answers, showIf: (p) => boolean, shared: true for
   the patient's state (GCS, breathing, circulation, disposition) — asked once
   per record, not for every injury } — a question is asked only when it makes
   sense for the answers above it.
   c offers c.g('přijat', 'přijata') for the patient's sex, c.P ('Pacient' /
   'Pacientka'), c.dx(code) (the official MKN-10 name) and c.has(code). */
(function () {
  'use strict';

  const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const sentences = (...parts) => parts.filter(Boolean).join(' ');
  const SIDE = { key: 'side', label: 'Strana', options: [['l', 'vlevo'], ['r', 'vpravo'], ['', 'bez strany']] };
  const sideText = (p) => (p.side === 'l' ? ' vlevo' : p.side === 'r' ? ' vpravo' : '');

  // ---------- where: region → exact part, with the structures that can be hit there ----------
  const A = (key, label, code, major) => ({ key, kind: 'artery', label, code, major });
  const V = (key, label, code) => ({ key, kind: 'vein', label, code });
  const N = (key, label, code) => ({ key, kind: 'nerve', label, code });
  const T = (key, label, code) => ({ key, kind: 'tendon', label, code });
  const B = (gen, code) => ({ key: 'bone', kind: 'bone', label: `kost – zlomenina ${gen}`, gen, code });
  const O = (key, kind, label, code, extra = {}) => ({ key, kind, label, code, ...extra });
  const LUNG = [O('ptx', 'lung', 'plíce – pneumotorax', 'S27.0', { major: true, lung: 'pneumotorax' }), O('htx', 'lung', 'plíce – hemotorax', 'S27.1', { major: true, lung: 'hemotorax' }), O('hptx', 'lung', 'plíce – hemopneumotorax', 'S27.2', { major: true, lung: 'hemopneumotorax' })];
  const REGIONS = {
    lower: { label: 'dolní končetina', limb: 'lower', parts: {
      kycel: { label: 'kyčel', gen: 'kyčle', wound: 'S71.0', many: 'S71.7', burn: 'T24', structures: [A('art', 'a. femoralis communis', 'S75.0', true), V('vein', 'v. femoralis', 'S75.1'), N('nerve', 'n. femoralis', 'S74.1'), T('tendon', 'm. quadriceps femoris', 'S76.1'), B('krčku kosti stehenní', 'S72.0')] },
      stehno: { label: 'stehno', gen: 'stehna', wound: 'S71.1', many: 'S71.7', burn: 'T24', structures: [A('art', 'a. femoralis superficialis', 'S75.0', true), V('vein', 'v. femoralis', 'S75.1'), N('nerve', 'n. ischiadicus', 'S74.0'), T('tendon', 'm. quadriceps femoris', 'S76.1'), B('diafýzy kosti stehenní', 'S72.3')] },
      koleno: { label: 'koleno', gen: 'kolena', wound: 'S81.0', many: 'S81.7', burn: 'T24', structures: [A('art', 'a. poplitea', 'S85.0', true), V('vein', 'v. poplitea', 'S85.5'), N('nerve', 'n. peroneus', 'S84.1'), T('tendon', 'šlacha m. quadriceps femoris', 'S76.1'), B('čéšky', 'S82.0')] },
      lytko: { label: 'lýtko / bérec', gen: 'bérce', wound: 'S81.8', many: 'S81.7', burn: 'T24', structures: [A('art', 'a. tibialis', 'S85.1'), V('vein', 'v. saphena magna', 'S85.3'), N('nerve', 'n. tibialis', 'S84.0'), T('tendon', 'Achillova šlacha', 'S86.0'), B('diafýzy kosti holenní', 'S82.2')] },
      kotnik: { label: 'kotník', gen: 'kotníku', wound: 'S91.0', many: 'S91.7', burn: 'T25', structures: [A('art', 'a. dorsalis pedis', 'S95.0'), V('vein', 'hřbetní žíla nohy', 'S95.2'), N('nerve', 'n. plantaris medialis', 'S94.1'), T('tendon', 'Achillova šlacha', 'S86.0'), B('zevního kotníku', 'S82.6')] },
      chodidlo: { label: 'chodidlo / nárt', gen: 'nohy pod kotníkem', wound: 'S91.3', many: 'S91.7', burn: 'T25', structures: [A('art', 'a. dorsalis pedis', 'S95.0'), V('vein', 'hřbetní žíla nohy', 'S95.2'), N('nerve', 'n. plantaris medialis', 'S94.1'), T('tendon', 'šlachy extenzorů prstů', 'S96.1'), B('nártní kosti', 'S92.3')] },
      prstyNohy: { label: 'prsty nohy', gen: 'prstů nohy', wound: 'S91.1', many: 'S91.7', burn: 'T25', structures: [T('tendon', 'šlachy extenzorů prstů', 'S96.1'), B('prstu nohy', 'S92.5')] },
    } },
    upper: { label: 'horní končetina', limb: 'upper', parts: {
      rameno: { label: 'rameno', gen: 'ramene', wound: 'S41.0', many: 'S41.7', burn: 'T22', structures: [A('art', 'a. axillaris', 'S45.0', true), V('vein', 'v. axillaris', 'S45.2'), N('nerve', 'n. radialis', 'S44.2'), T('tendon', 'rotátorová manžeta', 'S46.0'), B('horního konce kosti pažní', 'S42.2')] },
      paze: { label: 'paže / nadloktí', gen: 'paže', wound: 'S41.1', many: 'S41.7', burn: 'T22', structures: [A('art', 'a. brachialis', 'S45.1', true), V('vein', 'v. brachialis', 'S45.2'), N('nerve', 'n. radialis', 'S44.2'), T('tendon', 'm. biceps brachii', 'S46.2'), B('diafýzy kosti pažní', 'S42.3')] },
      loket: { label: 'loket', gen: 'lokte', wound: 'S51.0', many: 'S51.7', burn: 'T22', structures: [A('art', 'a. brachialis', 'S45.1', true), V('vein', 'v. cubitalis', 'S55.2'), N('nerve', 'n. ulnaris', 'S54.0'), T('tendon', 'šlacha m. biceps brachii', 'S46.2'), B('horního konce kosti loketní', 'S52.0')] },
      predlokti: { label: 'předloktí', gen: 'předloktí', wound: 'S51.8', many: 'S51.7', burn: 'T22', structures: [A('art', 'a. radialis', 'S55.1'), A('art2', 'a. ulnaris', 'S55.0'), V('vein', 'žíly předloktí', 'S55.2'), N('nerve', 'n. medianus', 'S54.1'), T('tendon', 'šlachy flexorů prstů', 'S56.1'), B('diafýz kostí předloktí', 'S52.4')] },
      zapesti: { label: 'zápěstí', gen: 'zápěstí', wound: 'S61.9', many: 'S61.7', burn: 'T23', structures: [A('art', 'a. radialis', 'S65.1'), A('art2', 'a. ulnaris', 'S65.0'), N('nerve', 'n. medianus', 'S64.1'), T('tendon', 'šlachy flexorů prstů', 'S66.1'), B('distálního konce kosti vřetenní', 'S52.5')] },
      ruka: { label: 'ruka (dlaň / hřbet)', gen: 'ruky', wound: 'S61.8', many: 'S61.7', burn: 'T23', structures: [N('nerve', 'prstní nervy', 'S64.4'), T('tendon', 'šlachy flexorů prstů', 'S66.1'), B('záprstní kosti', 'S62.3')] },
      prstyRuky: { label: 'prsty ruky', gen: 'prstů ruky', wound: 'S61.0', many: 'S61.7', burn: 'T23', structures: [A('art', 'prstní tepny', 'S65.5'), N('nerve', 'prstní nervy', 'S64.4'), T('tendon', 'šlachy flexorů prstů', 'S66.1'), B('článku prstu ruky', 'S62.6')] },
    } },
    head: { label: 'hlava a krk', parts: {
      hlava: { label: 'vlasatá část hlavy', gen: 'vlasaté části hlavy', wound: 'S01.0', many: 'S01.7', burn: 'T20', structures: [O('skull', 'skull', 'lebka – zlomenina klenby', 'S02.0'), O('brain', 'brain', 'mozek – kontuze', 'S06.3', { major: true, find: 'kontuze mozku' }), O('edh', 'brain', 'epidurální hematom', 'S06.4', { major: true, find: 'epidurální hematom' }), O('sdh', 'brain', 'subdurální hematom', 'S06.5', { major: true, find: 'subdurální hematom' })] },
      oblicej: { label: 'obličej / tvář', gen: 'tváře', wound: 'S01.4', many: 'S01.7', burn: 'T20', structures: [O('zygoma', 'facebone', 'lícní kost / horní čelist – zlomenina', 'S02.4', { find: 'zlomenina lícní kosti a horní čelisti' }), O('jaw', 'facebone', 'dolní čelist – zlomenina', 'S02.6', { find: 'zlomenina dolní čelisti' })] },
      oko: { label: 'oční víčko a okolí oka', gen: 'očního víčka', wound: 'S01.1', many: 'S01.7', burn: 'T20', structures: [O('eye', 'eye', 'oční bulbus – penetrující poranění', 'S05.6', { major: true })] },
      nos: { label: 'nos', gen: 'nosu', wound: 'S01.2', many: 'S01.7', burn: 'T20', structures: [O('nose', 'facebone', 'nosní kosti – zlomenina', 'S02.2', { find: 'zlomenina nosních kostí' })] },
      ucho: { label: 'ucho', gen: 'ucha', wound: 'S01.3', many: 'S01.7', burn: 'T20', structures: [] },
      usta: { label: 'rty a ústa', gen: 'rtu a dutiny ústní', wound: 'S01.5', many: 'S01.7', burn: 'T20', structures: [O('jaw', 'facebone', 'dolní čelist – zlomenina', 'S02.6', { find: 'zlomenina dolní čelisti' })] },
      krk: { label: 'krk', gen: 'krku', wound: 'S11.9', many: 'S11.7', burn: 'T20', structures: [A('art', 'a. carotis', 'S15.0', true), V('vein', 'v. jugularis', 'S15.2'), O('airway', 'airway', 'hrtan a průdušnice', 'S11.0', { major: true })] },
    } },
    chest: { label: 'hrudník a záda', trunk: 'chest', parts: {
      hrudnik: { label: 'přední stěna hrudníku', gen: 'přední stěny hrudníku', wound: 'S21.1', many: 'S21.7', burn: 'T21', structures: [...LUNG, O('heart', 'heart', 'srdce (hemoperikard)', 'S26.0', { major: true }), O('rib', 'rib', 'žebro – zlomenina', 'S22.3')] },
      zada: { label: 'záda (hrudní část)', gen: 'zadní stěny hrudníku', wound: 'S21.2', many: 'S21.7', burn: 'T21', structures: [LUNG[0], LUNG[1], O('rib', 'rib', 'žebro – zlomenina', 'S22.3'), O('spine', 'spine', 'hrudní obratel – zlomenina', 'S22.0', { find: 'zlomenina hrudního obratle' }), O('cord', 'cord', 'hrudní mícha', 'S24.1', { major: true, find: 'poranění hrudní míchy' })] },
    } },
    abdomen: { label: 'břicho a pánev', trunk: 'abdomen', parts: {
      bricho: { label: 'břišní stěna', gen: 'břišní stěny', wound: 'S31.1', many: 'S31.7', burn: 'T21', structures: [O('spleen', 'organ', 'slezina', 'S36.0', { major: true, organ: 'sleziny' }), O('liver', 'organ', 'játra', 'S36.1', { major: true, organ: 'jater' }), O('small', 'bowel', 'tenké střevo', 'S36.4', { major: true, organ: 'tenkého střeva' }), O('colon', 'bowel', 'tlusté střevo', 'S36.5', { major: true, organ: 'tlustého střeva' }), O('kidney', 'organ', 'ledvina', 'S37.0', { major: true, organ: 'ledviny' }), O('bladder', 'organ', 'močový měchýř', 'S37.2', { major: true, organ: 'močového měchýře' })] },
      bedra: { label: 'bedra / dolní část zad', gen: 'dolní části zad', wound: 'S31.0', many: 'S31.7', burn: 'T21', structures: [O('kidney', 'organ', 'ledvina', 'S37.0', { major: true, organ: 'ledviny' }), O('spine', 'spine', 'bederní obratel – zlomenina', 'S32.0', { find: 'zlomenina bederního obratle' }), O('cord', 'cord', 'bederní mícha', 'S34.1', { major: true, find: 'poranění bederní míchy' })] },
      hyzde: { label: 'hýždě / pánev', gen: 'hýžďové krajiny', wound: 'S31.0', many: 'S31.7', burn: 'T21', structures: [O('pelvis', 'pelvis', 'pánev – zlomenina', 'S32.8'), O('bladder', 'organ', 'močový měchýř', 'S37.2', { major: true, organ: 'močového měchýře' }), O('colon', 'bowel', 'konečník / tlusté střevo', 'S36.5', { major: true, organ: 'tlustého střeva' })] },
    } },
  };
  const REGION = { key: 'region', label: 'Oblast', options: Object.entries(REGIONS).map(([key, r]) => [key, r.label]) };
  const regionOf = (p) => REGIONS[p.region] || REGIONS.lower;
  const PART = { key: 'place', label: 'Část', options: (p) => Object.entries(regionOf(p).parts).map(([part, x]) => [part, x.label]) };
  function placeOf(p) {
    const region = regionOf(p);
    const part = region.parts[p.place] || Object.values(region.parts)[0];
    return { ...part, limb: Boolean(region.limb), lowerLimb: region.limb === 'lower', trunk: region.trunk || '', head: !region.limb && !region.trunk };
  }
  const structuresOf = (p) => {
    const chosen = Array.isArray(p.struct) ? p.struct : [];
    return placeOf(p).structures.filter((s) => chosen.includes(s.key));
  };
  // what the doctor ticks (everyday words); the record keeps the clinical name
  const LAY = {
    'a. femoralis communis': 'tepna v třísle', 'a. femoralis superficialis': 'stehenní tepna', 'a. poplitea': 'podkolenní tepna', 'a. tibialis': 'tepna v bérci', 'a. dorsalis pedis': 'tepna na nártu',
    'a. axillaris': 'podpažní tepna', 'a. brachialis': 'pažní tepna', 'a. radialis': 'tepna na palcové straně (vřetenní)', 'a. ulnaris': 'tepna na malíkové straně (loketní)', 'prstní tepny': 'tepny prstů', 'a. carotis': 'krční tepna',
    'v. femoralis': 'stehenní žíla', 'v. poplitea': 'podkolenní žíla', 'v. saphena magna': 'povrchová žíla bérce', 'hřbetní žíla nohy': 'žíla na nártu', 'v. axillaris': 'podpažní žíla', 'v. brachialis': 'pažní žíla',
    'v. cubitalis': 'žíla v loketní jamce', 'žíly předloktí': 'žíly předloktí', 'v. jugularis': 'krční žíla',
    'n. femoralis': 'stehenní nerv', 'n. ischiadicus': 'sedací nerv', 'n. peroneus': 'lýtkový nerv (zvedá nohu)', 'n. tibialis': 'holenní nerv', 'n. plantaris medialis': 'nerv chodidla',
    'n. radialis': 'vřetenní nerv (narovnává zápěstí)', 'n. ulnaris': 'loketní nerv (malíček)', 'n. medianus': 'střední nerv (palec, ukazovák)', 'prstní nervy': 'nervy prstů',
    'm. quadriceps femoris': 'velký sval stehna (čtyřhlavý)', 'šlacha m. quadriceps femoris': 'šlacha nad čéškou', 'Achillova šlacha': 'Achillova šlacha', 'šlachy extenzorů prstů': 'šlachy prstů nohy',
    'rotátorová manžeta': 'šlachy ramene (rotátorová manžeta)', 'm. biceps brachii': 'biceps', 'šlacha m. biceps brachii': 'šlacha bicepsu', 'šlachy flexorů prstů': 'šlachy, které ohýbají prsty',
    'lebka – zlomenina klenby': 'lebka (zlomenina)', 'mozek – kontuze': 'pohmožděný mozek', 'epidurální hematom': 'krvácení do hlavy nad plenou (epidurální)', 'subdurální hematom': 'krvácení do hlavy pod plenou (subdurální)',
    'lícní kost / horní čelist – zlomenina': 'lícní kost / horní čelist (zlomenina)', 'dolní čelist – zlomenina': 'dolní čelist (zlomenina)', 'oční bulbus – penetrující poranění': 'oko (poraněná oční koule)',
    'nosní kosti – zlomenina': 'zlomený nos', 'hrtan a průdušnice': 'hrtan a průdušnice (dýchací cesty)',
    'plíce – pneumotorax': 'splasklá plíce (vzduch v hrudníku)', 'plíce – hemotorax': 'krev v hrudníku', 'plíce – hemopneumotorax': 'krev i vzduch v hrudníku', 'srdce (hemoperikard)': 'srdce (krev kolem srdce)',
    'žebro – zlomenina': 'zlomené žebro', 'hrudní obratel – zlomenina': 'páteř – hrudní obratel', 'hrudní mícha': 'mícha (hrudní část)', 'bederní obratel – zlomenina': 'páteř – bederní obratel', 'bederní mícha': 'mícha (bederní část)',
    'pánev – zlomenina': 'pánev (zlomenina)', 'konečník / tlusté střevo': 'konečník / tlusté střevo',
  };
  const layLabel = (s) => (s.kind === 'bone' ? 'kost (zlomenina)' : LAY[s.label] || s.label);
  const STRUCT = { key: 'struct', label: 'Poraněné struktury', type: 'checks', options: (p) => placeOf(p).structures.map((s) => [s.key, layLabel(s)]), showIf: (p) => placeOf(p).structures.length > 0 };
  const structureCode = (s, c) => (s.kind === 'bone' && c.has(`${s.code}1`) ? `${s.code}1` : s.code); // a hit bone = open fracture

  // ---------- bleeding, first aid on the scene, state on arrival ----------
  const BLEED = { key: 'bleed', label: 'Krvácení', options: [['none', 'nekrvácí'], ['capillary', 'mírně prosakuje'], ['venous', 'stále teče tmavá krev (žilní)'], ['arterial', 'stříká / pulzuje jasně červená (tepenné)'], ['massive', 'masivní krvácení – pacient v šoku']] };
  const FIELD = { key: 'field', label: 'Ošetření na místě (EMS)', options: (p) => [['none', 'nic'], ['compression', 'tlak rukou na ránu'], ['pressure', 'tlakový obvaz'], ['hemostatic', 'obvaz se zastavujícím účinkem (hemostatický)'], ...(placeOf(p).limb ? [['tourniquet', 'turniket']] : [])], showIf: (p) => p.bleed && p.bleed !== 'none' };
  const TQ = { key: 'tq', label: 'Turniket naložen', options: [['15', '15 min'], ['30', '30 min'], ['60', '60 min'], ['90', '90 min']], showIf: (p) => p.bleed && p.bleed !== 'none' && p.field === 'tourniquet' };
  const GCS = { key: 'gcs', shared: true, label: 'Vědomí při přijetí', options: [['15', 'plně při vědomí, orientovaný (GCS 15)'], ['13', 'ospalý nebo zmatený (GCS 13–14)'], ['10', 'reaguje jen na oslovení či bolest (GCS 9–12)'], ['6', 'v bezvědomí (GCS 8 a méně)']] };
  const BREATH = { key: 'breath', shared: true, label: 'Dýchání', options: [['ok', 'dýchá normálně'], ['dyspnea', 'těžko se mu dýchá (dušnost)'], ['vent', 'nedýchá dostatečně – nutná intubace']] };
  const CIRC = { key: 'circ', shared: true, label: 'Oběh', options: [['stable', 'v pořádku (tlak a tep normální)'], ['unstable', 'nízký tlak, rychlý tep']], showIf: (p) => p.bleed !== 'massive' };
  const COUNT = { key: 'count', label: 'Počet ran', options: [['1', '1'], ['2', '2'], ['3', '3 a více']] };
  const CONTAM = { key: 'contam', label: 'Rána', options: [['clean', 'čistá'], ['dirty', 'špinavá'], ['foreign', 'je v ní cizí předmět']] };
  const DISPO = { key: 'dispo', shared: true, label: 'Po ošetření', options: [['auto', 'podle nálezu (doporučeno)'], ['home', 'propuštění domů'], ['admit', 'hospitalizace'], ['icu', 'na JIP / ICU']] };
  const COMPLICATIONS = { key: 'compl', label: 'Peroperační komplikace', options: [['no', 'bez komplikací'], ['yes', 's komplikacemi']] };
  const TRANSFUSION = { key: 'transf', label: 'Podána krev', options: [['none', 'ne'], ['2', '2 dávky krve + 2 plazmy'], ['4', '4 dávky krve + 4 plazmy']] };
  const LOSS = { key: 'loss', label: 'Krevní ztráta', options: [['50', 'skoro žádná'], ['300', 'malá (cca 300 ml)'], ['800', 'větší (cca 800 ml)'], ['1500', 'velká (cca 1,5 l)']] };

  const shocked = (p) => p.bleed === 'massive' || p.circ === 'unstable';
  const intubated = (p) => p.gcs === '6' || p.breath === 'vent';
  const gcsValue = (gcs) => ({ 15: '15', 13: '14', 10: '10', 6: '6' })[gcs] || '15';
  const consciousnessOf = (gcs) => ({ 15: 'Při vědomí', 13: 'Somnolence', 10: 'Sopor', 6: 'Bezvědomí' })[gcs] || 'Při vědomí';
  const orientationOf = (gcs) => (gcs === '15' || !gcs ? ['Osobou', 'Místem', 'Časem', 'Situací'] : gcs === '13' ? ['Osobou', 'Místem'] : []);
  function vitalsOf(p) {
    const massive = p.bleed === 'massive';
    const v = shocked(p) ? { bp: massive ? '78/42' : '92/55', hr: massive ? '138' : '118', rr: '24', spo2: '94' } : { bp: '128/82', hr: '88', rr: '16', spo2: '98' };
    if (p.breath === 'dyspnea') Object.assign(v, { rr: '28', spo2: '89' });
    if (intubated(p)) Object.assign(v, { rr: '14 (UPV)', spo2: '97 (UPV)' });
    return { ...v, temp: massive ? '35,8' : '36,6', gcs: gcsValue(p.gcs) };
  }
  const arrivalSentence = (p, c) => (p.gcs === '6' ? `Při přijetí v bezvědomí, GCS ${gcsValue(p.gcs)}.`
    : p.gcs === '10' ? `Při přijetí soporózní, GCS ${gcsValue(p.gcs)}.`
      : p.gcs === '13' ? `Při přijetí somnolentní, GCS ${gcsValue(p.gcs)}, orientovan${c.g('ý', 'á')} osobou a místem.`
        : `Při přijetí při vědomí, orientovan${c.g('ý', 'á')}, udává bolest v místě poranění.`);
  const fieldSentence = (p) => (p.bleed === 'none' ? '' : ({
    compression: 'Krvácení na místě zastaveno přímou kompresí.', pressure: 'Na místě naložen tlakový obvaz.', hemostatic: 'Rána na místě tamponována hemostatickým obvazem.',
    tourniquet: `Na místě naložen turniket proximálně od rány (${p.tq} min před přijetím).`, none: 'Na místě bez ošetření krvácení.',
  })[p.field] || '');
  const bleedSentence = (p) => ({ none: 'Bez aktivního krvácení.', capillary: 'Mírné kapilární krvácení z okrajů rány.', venous: 'Trvalé žilní krvácení tmavé krve.', arterial: 'Pulzující tepenné krvácení jasně červené krve.', massive: 'Masivní krvácení s klinickými známkami hemoragického šoku – bledost, opocení, prodloužený kapilární návrat nad 3 s.' })[p.bleed] || '';
  function airwayParts(p) {
    if (!intubated(p)) return { proc: p.breath === 'dyspnea' ? 'Oxygenoterapie maskou.' : '', meds: p.breath === 'dyspnea' ? [{ name: 'Kyslík', dose: '10 l/min', route: 'inhalačně' }] : [] };
    return { proc: 'Zajištění dýchacích cest – rychlý úvod do anestezie (RSI), orotracheální intubace, napojení na UPV.', meds: [{ name: 'Ketamin', dose: '150 mg', route: 'IV' }, { name: 'Rokuronium', dose: '100 mg', route: 'IV' }] };
  }
  function bleedMeds(p) {
    const meds = [];
    if (['arterial', 'massive'].includes(p.bleed) || shocked(p)) meds.push({ name: 'Kyselina tranexamová', dose: '1 g', route: 'IV' }, { name: 'Ringerův roztok', dose: '1000 ml', route: 'IV' });
    if (p.bleed === 'massive') meds.push({ name: 'Erymasa (krevní skupina 0 Rh−)', dose: '2 TU', route: 'IV' }, { name: 'Čerstvě zmražená plazma', dose: '2 TU', route: 'IV' });
    return meds;
  }

  // ---------- what each hit structure adds to the record ----------
  const OPERATIONS = {
    spleen: 'Ruptura sleziny v oblasti hilu, provedena splenektomie s podvazem cév hilu.', liver: 'Lacerace jater, ošetřena suturou parenchymu a hemostatickými prostředky, dočasný packing.',
    small: 'Perforace tenkého střeva, provedena resekce postiženého úseku s anastomózou end-to-end.', colon: 'Perforace tlustého střeva, provedena sutura, vzhledem ke kontaminaci protektivní stomie.',
    kidney: 'Poranění ledviny s perirenálním hematomem, provedena sutura parenchymu.', bladder: 'Ruptura močového měchýře, sutura stěny ve dvou vrstvách, zavedena permanentní močová cévka.',
  };
  function structureTexts(list, place) {
    const out = { find: [], tests: [], results: [], proc: [], op: [], neuro: [], major: false, bone: false };
    const test = (name) => { if (!out.tests.includes(name)) out.tests.push(name); };
    const organs = []; // several hit organs → one indication sentence
    for (const s of list) {
      if (s.major) out.major = true;
      switch (s.kind) {
        case 'artery':
          out.find.push(`poranění ${s.label}`); test('CT angiografie'); out.results.push(`CT angiografie prokazuje poranění ${s.label} s extravazací kontrastní látky.`);
          out.proc.push(`Dočasné stavění krvácení, indikace k cévní rekonstrukci ${s.label}.`);
          out.op.push(`Preparace a kontrola ${s.label} proximálně i distálně od poranění, nasazení cévních svorek. ${s.major ? 'Rekonstrukce interpozicí štěpu z v. saphena magna kontralaterální končetiny.' : 'Sutura defektu cévní stěny.'} Po uvolnění svorek obnovena pulzace distálně.`);
          break;
        case 'vein':
          out.find.push(`poranění ${s.label}`); out.results.push(`Zjištěno poranění ${s.label}.`); out.op.push(`Ošetření poranění ${s.label} – laterální sutura žilní stěny.`);
          break;
        case 'nerve':
          out.find.push(`poranění ${s.label}`); out.neuro.push(`porucha citlivosti a hybnosti v inervační oblasti ${s.label}`); out.proc.push(`Podezření na poranění ${s.label}, indikace k revizi a sutuře nervu.`);
          out.op.push(`Revize ${s.label}, nalezeno jeho částečné přerušení, provedena epineurální sutura.`);
          break;
        case 'tendon':
          out.find.push(`přerušení – ${s.label}`); out.results.push(`Klinicky přerušení: ${s.label}, s výpadkem funkce.`); out.proc.push(`Přerušení (${s.label}), indikace k sutuře šlachy.`);
          out.op.push(`Revize a sutura (${s.label}) jádrovým stehem s epitendinózní suturou.`);
          break;
        case 'bone':
          out.bone = true; out.find.push(`otevřená zlomenina ${s.gen}`); test(`RTG ${place.gen} ve dvou projekcích`); out.results.push(`RTG prokazuje tříštivou zlomeninu ${s.gen}.`);
          out.proc.push('Otevřená zlomenina – dočasná imobilizace dlahou, indikace k chirurgickému ošetření.');
          out.op.push(`Debridement lomné linie, odstranění volných úlomků, stabilizace zlomeniny ${s.gen} zevním fixátorem.`);
          break;
        case 'lung':
          out.find.push(s.lung); test('eFAST'); test('RTG hrudníku'); out.results.push(`Na RTG hrudníku a eFAST ${s.lung} na straně poranění.`);
          out.proc.push(`Zavedena hrudní drenáž (28 F) pro ${s.lung}${s.lung !== 'pneumotorax' ? ', odvedeno cca 500 ml krve' : ''}.`);
          out.op.push(`Zavedení hrudního drénu 28 F v 5. mezižebří ve střední axilární čáře${s.lung !== 'pneumotorax' ? ', evakuace hemotoraxu' : ''}, rozvinutí plíce.`);
          break;
        case 'heart':
          out.find.push('poranění srdce s hemoperikardem'); test('eFAST'); out.results.push('eFAST prokazuje tekutinu v perikardu – hemoperikard.');
          out.proc.push('Hemoperikard – indikace k akutní torakotomii.'); out.op.push('Levostranná anterolaterální torakotomie, perikardiotomie, evakuace hemoperikardu, sutura rány srdeční stěny pledgetovanými stehy.');
          break;
        case 'rib':
          out.find.push('zlomenina žebra'); test('RTG hrudníku'); out.results.push('Zlomenina žebra bez dislokace.');
          break;
        case 'organ': case 'bowel':
          out.find.push(`poranění ${s.organ}`); test('FAST'); test('CT břicha a pánve s kontrastem');
          out.results.push(s.kind === 'bowel' ? `CT prokazuje volný vzduch a tekutinu v dutině břišní – poranění ${s.organ}.` : `FAST pozitivní, CT prokazuje poranění ${s.organ} s hemoperitoneem.`);
          organs.push(s.organ); out.op.push(OPERATIONS[s.key] || `Ošetření poranění ${s.organ}.`);
          break;
        case 'skull':
          out.find.push('zlomenina klenby lební'); test('CT mozku'); out.results.push('CT prokazuje zlomeninu klenby lební.'); out.proc.push('Neurochirurgické konzilium.');
          out.op.push('Revize zlomeniny klenby lební, odstranění volných úlomků, plastika dury.');
          break;
        case 'brain':
          out.find.push(s.find); test('CT mozku'); out.results.push(`CT mozku prokazuje ${s.find}.`); out.proc.push('Neurochirurgické konzilium, indikace k neurochirurgickému výkonu.');
          out.op.push(s.key === 'brain' ? 'Kraniotomie, ošetření kontuzního ložiska, hemostáza.' : 'Kraniotomie, evakuace hematomu, hemostáza, plastika dury.');
          break;
        case 'facebone':
          out.find.push(s.find); test('CT obličejového skeletu'); out.results.push(`CT prokazuje: ${s.find}.`); out.proc.push('Konzilium maxilofaciální chirurgie.');
          out.op.push('Repozice a osteosyntéza zlomeniny obličejového skeletu miniplatkami.');
          break;
        case 'eye':
          out.find.push('penetrující poranění očního bulbu'); test('oftalmologické vyšetření'); out.results.push('Oftalmologicky penetrující poranění bulbu.');
          out.proc.push('Krytí oka pevným krytem, oftalmologické konzilium k akutnímu ošetření.'); out.op.push('Ošetření penetrujícího poranění bulbu oftalmologem.');
          break;
        case 'airway':
          out.find.push('poranění hrtanu a průdušnice'); test('CT krku'); out.results.push('CT prokazuje poranění dýchacích cest s podkožním emfyzémem.');
          out.proc.push('Zajištění průchodnosti dýchacích cest, ORL konzilium.'); out.op.push('Revize krku, sutura poranění průdušnice, tracheostomie.');
          break;
        case 'spine':
          out.find.push(s.find); test('CT páteře'); out.results.push(`CT prokazuje: ${s.find}.`); out.proc.push('Imobilizace páteře, spinální konzilium.');
          out.op.push('Stabilizace zlomeniny páteře transpedikulární fixací.');
          break;
        case 'cord':
          out.find.push(s.find); test('CT a MR páteře'); out.neuro.push('porucha hybnosti a citlivosti dolních končetin pod úrovní poranění');
          out.results.push('MR prokazuje poranění míchy.'); out.proc.push('Imobilizace páteře, neurochirurgické konzilium.'); out.op.push('Dekomprese a stabilizace páteře.');
          break;
        case 'pelvis':
          out.find.push('zlomenina pánve'); test('CT pánve'); out.results.push('CT prokazuje zlomeninu pánve.'); out.proc.push('Pánevní pás, ortopedické konzilium.');
          out.op.push('Stabilizace pánve zevním fixátorem.');
          break;
        default: break;
      }
    }
    if (organs.length) out.proc.push(`Poranění ${organs.length > 1 ? `${organs.slice(0, -1).join(', ')} a ${organs.at(-1)}` : organs[0]} – indikace k akutní laparotomii.`);
    return out;
  }
  const dispoAuto = (p, s) => (p.dispo && p.dispo !== 'auto' ? p.dispo : (p.bleed === 'massive' || intubated(p) || s.major ? 'icu' : (s.find.length || shocked(p) || Number(p.count) > 1 || p.bleed === 'arterial' ? 'admit' : 'home')));
  const dispoValue = (d) => ({ home: 'Propuštění do domácí péče (Discharged Home)', admit: 'Hospitalizace (Hospital Admission)', icu: 'Překlad na ICU (Intensive Care Unit)' })[d] || '';
  const dispoSentence = (d, c) => ({
    home: `${c.P} ${c.g('propuštěn', 'propuštěna')} do domácího ošetřování.`, admit: 'Indikována hospitalizace k observaci a další léčbě.', icu: `${c.P} ${c.g('přeložen', 'přeložena')} na jednotku intenzivní péče.`,
  })[d] || '';
  const homeAdvice = (extra) => `${extra ? `${extra} ` : ''}Při zhoršení stavu, horečce, zarudnutí, otoku nebo krvácení z rány, při poruše citlivosti či prokrvení se neprodleně dostavte na urgentní příjem nebo volejte 911.`;
  const woundCare = 'Převazy rány 1× denně a při prosáknutí, rána v suchu a čistotě, kontrola na chirurgické ambulanci za 3–5 dní, extrakce stehů za 10–14 dní.';
  const injuryParams = (extra) => [REGION, PART, SIDE, COUNT, ...extra, CONTAM, BLEED, FIELD, TQ, STRUCT, GCS, BREATH, CIRC];
  const complSentence = (p, ok = 'Výkon proběhl bez peroperačních komplikací.') => (p.compl === 'yes' ? 'Výkon byl komplikován (viz výše).' : ok);

  // ---------- a penetrating injury (gunshot / stab) in the medical report ----------
  function penetratingReport(p, c, mech) {
    const place = placeOf(p); const where = `${place.gen}${sideText(p)}`;
    const many = Number(p.count) > 1;
    const list = structuresOf(p); const s = structureTexts(list, place);
    const dispo = dispoAuto(p, s); const air = airwayParts(p);
    const gun = mech === 'gunshot';
    const what = gun ? (many ? 'mnohočetná střelná poranění' : 'střelné poranění') : (many ? 'mnohočetná bodná poranění' : 'bodné poranění');
    const whatGen = gun ? (many ? 'mnohočetných střelných poraněních' : 'střelném poranění') : (many ? 'mnohočetných bodných poraněních' : 'bodném poranění');
    const weapon = gun ? ({ pistol: 'z krátké palné zbraně', rifle: 'z dlouhé palné zbraně', shotgun: 'z brokovnice' })[p.weapon] || '' : '';
    const canal = !gun ? `bodn${many ? 'é rány' : 'á rána'} s hladkými okraji` : ({ through: 'vstřel a výstřel střelného kanálu s nepravidelnými okraji', retained: 'vstřel bez výstřelu, projektil uložen v hloubce tkání', graze: 'tangenciální střelná rána bez průniku do hlubších struktur' })[p.canal] || '';
    const causeText = { assault: gun ? ' při napadení' : ' ostrým předmětem při napadení', accident: ' při nehodě', self: `, které si způsobil${c.g('', 'a')} sám${c.g('', 'a')}` }[p.cause] || '';
    const tests = [gun ? `RTG ${place.gen} ve dvou projekcích` : '', place.trunk === 'abdomen' ? 'FAST' : '', place.trunk === 'chest' ? 'eFAST' : '', ...s.tests, 'krevní obraz, krevní skupina a koagulace'].filter((t, i, a) => t && a.indexOf(t) === i);
    const extDx = { assault: gun ? 'X95' : 'X99', accident: gun ? 'W34' : '', self: 'X78' }[p.cause];
    const otherDx = [...list.map((x) => structureCode(x, c)), shocked(p) && p.bleed !== 'none' ? 'R57.1' : '', p.bleed === 'massive' ? 'D62' : '', extDx].filter(Boolean).map((code) => c.dx(code));
    const meds = [...air.meds, shocked(p) ? { name: 'Ketamin', dose: '25 mg', route: 'IV' } : { name: 'Fentanyl', dose: '100 µg', route: 'IV' }, ...bleedMeds(p), { name: 'Cefazolin', dose: '2 g', route: 'IV' },
      ...(p.contam !== 'clean' ? [{ name: 'Metronidazol', dose: '500 mg', route: 'IV' }] : []), { name: 'Tetanový anatoxin', dose: '0,5 ml', route: 'IM' }];
    const surgery = s.major || s.bone || s.find.length > 0;
    const repair = `Revize a výplach rány, excize nekrotických okrajů${p.contam === 'foreign' ? ', odstranění cizího tělesa' : ''}${gun && p.canal === 'retained' && !surgery ? ', extrakce projektilu' : ''}, kontrola hemostázy, ${surgery ? 'dočasné sterilní krytí' : 'sutura s ponecháním drenáže, sterilní krytí'}. Profylaxe tetanu.`;
    const tourniquet = p.bleed !== 'none' && p.field === 'tourniquet';
    return {
      admission: 'EMS', chief: `${cap(what)} ${where}.`,
      hpi: sentences(`${c.P} ${c.g('přivezen', 'přivezena')} posádkou EMS po ${whatGen} ${where}${weapon ? ` ${weapon}` : ''}${causeText}.`, fieldSentence(p), arrivalSentence(p, c)),
      condition: p.bleed === 'massive' || intubated(p) ? 'Kritický' : shocked(p) ? 'Nestabilní' : 'Stabilní', consciousness: consciousnessOf(p.gcs), orientation: orientationOf(p.gcs), vitals: vitalsOf(p),
      local: sentences(`V oblasti ${where} ${many ? `${p.count === '3' ? 'tři a více ran' : 'dvě rány'} – ` : ''}${canal}.`, bleedSentence(p), p.contam === 'dirty' ? 'Rána výrazně znečištěná.' : p.contam === 'foreign' ? 'V ráně patrné cizí těleso.' : '', s.find.length ? `Klinicky podezření na: ${s.find.join(', ')}.` : 'Okolí rány s hematomem a otokem.'),
      neuro: place.limb ? `Periferie ${place.lowerLimb ? 'dolní' : 'horní'} končetiny ${list.some((x) => x.kind === 'artery') ? 'chladná a bledá, distální pulzace nehmatné' : 'prokrvená, kapilární návrat do 2 s, distální pulzace hmatné'}, ${s.neuro.length ? s.neuro.join(', ') : `citlivost a hybnost ${place.lowerLimb ? 'prstů nohy' : 'prstů ruky'} zachována`}.`
        : place.head ? (intubated(p) ? 'Zornice izokorické, fotoreakce výbavná, hodnocení limitováno sedací.' : 'Zornice izokorické, fotoreakce výbavná, bez lateralizace.') : (s.neuro.length ? `${cap(s.neuro.join(', '))}.` : 'Bez neurologického deficitu, periferie končetin prokrvená.'),
      tests: `${tests.join(', ')}.`,
      results: s.results.length ? s.results.join(' ') : `Bez traumatických změn skeletu${gun && p.canal === 'retained' ? ', projektil zobrazen v měkkých tkáních' : ''}. Bez známek poranění velkých cév a orgánů.`,
      mainDx: c.dx(many ? place.many : place.wound), otherDx,
      procedures: sentences(air.proc, shocked(p) ? 'Zajištění dvou periferních žilních vstupů, tekutinová resuscitace, permisivní hypotenze.' : '', tourniquet ? `Turniket ponechán do chirurgické kontroly krvácení (celkem ${Number(p.tq) + 20} min).` : '', ...s.proc, repair, surgery ? 'Indikována akutní operace – viz operační protokol.' : ''),
      meds, anesthesia: intubated(p) || surgery ? 'Celková' : 'Lokální',
      course: shocked(p) ? `Po tekutinové resuscitaci${p.bleed === 'massive' ? ' a podání krevních derivátů' : ''} částečná stabilizace oběhu.` : `Ošetření ${c.g('pacient', 'pacientka')} snesl${c.g('', 'a')} dobře, oběhově stabilní, bolest zvládnuta analgezií.`,
      plan: surgery ? 'Akutní operační revize, poté monitorace na lůžku intenzivní nebo standardní péče dle průběhu, kontrola krevního obrazu.' : woundCare,
      outcome: surgery ? 'Předán k akutní operaci'.replace('Předán', c.g('Předán', 'Předána')) : c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(dispo),
      summary: sentences(`${c.P} ${c.g('přijat', 'přijata')} pro ${what} ${where}${s.find.length ? ` (${s.find.join(', ')})` : ' bez poranění velkých cév, nervů a skeletu'}.`,
        shocked(p) ? 'Při přijetí v hemoragickém šoku, provedena tekutinová resuscitace.' : '', air.proc && intubated(p) ? 'Zajištěny dýchací cesty.' : '',
        surgery ? 'Indikována akutní operační revize.' : 'Provedena revize a chirurgické ošetření rány, podána analgezie, ATB a profylaxe tetanu.', dispoSentence(dispo, c)),
      advice: dispo === 'home' ? homeAdvice('Klidový režim, poraněnou část šetřit, analgetika dle potřeby.') : 'Další doporučení budou součástí propouštěcí zprávy.',
    };
  }

  // ---------- operation for a penetrating injury (gunshot / stab / wound) ----------
  function penetratingOperation(p, c, mech) {
    const place = placeOf(p); const where = `${place.gen}${sideText(p)}`;
    const list = structuresOf(p); const s = structureTexts(list, place);
    const label = { gunshot: 'střelné', stab: 'bodné', wound: '' }[mech];
    const laparotomy = place.trunk === 'abdomen' && list.some((x) => ['organ', 'bowel'].includes(x.kind));
    const opening = laparotomy ? 'Střední laparotomie. V dutině břišní krev a koagula, odsáta. Systematická revize dutiny břišní.' : 'Po dezinfekci a sterilním zarouškování revize rány.';
    const heavy = s.major || p.bleed === 'massive';
    const extDx = { gunshot: 'X95', stab: 'X99' }[mech];
    return {
      urgency: heavy ? 'Neodkladná (emergentní)' : 'Akutní',
      preDx: c.dx(place.wound), preOther: [...list.map((x) => structureCode(x, c)), p.bleed === 'massive' ? 'R57.1' : '', extDx].filter(Boolean).map((code) => c.dx(code)),
      indication: sentences(`${mech === 'wound' ? 'Rozsáhlá' : cap(label)} ${mech === 'wound' ? `${p.contam && p.contam !== 'clean' ? 'znečištěná ' : ''}rána` : 'poranění'} ${where}${s.find.length ? ` (${s.find.join(', ')})` : ''}.`, p.bleed === 'massive' ? 'Hemoragický šok neodpovídající na tekutinovou resuscitaci.' : p.bleed === 'arterial' ? 'Tepenné krvácení.' : '', 'Indikována chirurgická revize.'),
      procedure: `${mech === 'wound' ? 'Chirurgické ošetření rány' : `Revize ${label} rány`} ${where}${laparotomy ? ', laparotomie' : ''}${list.length ? ` s ošetřením: ${list.map((x) => x.label.replace(/ – .*/, '')).join(', ')}` : ''}${mech === 'gunshot' && p.bullet === 'removed' ? ', extrakce projektilu' : ''}`,
      anesthesia: place.trunk || place.head || s.major ? 'Celková' : place.limb && (list.length || mech !== 'wound') ? 'Regionální (svodná)' : 'Lokální', position: place.trunk === 'chest' ? 'na boku' : 'na zádech', atb: 'Cefazolin 2 g IV',
      technique: [sentences(opening, mech === 'wound' ? `Excize okrajů, odstranění nečistot${p.contam === 'foreign' ? ' a cizího tělesa' : ''}.` : `Sledování ${mech === 'gunshot' ? 'střelného' : 'bodného'} kanálu, excize devitalizovaných tkání${mech === 'gunshot' && p.bullet === 'removed' ? ', nalezen a extrahován projektil' : ''}.`), ...s.op,
        `Kontrola hemostázy, výplach fyziologickým roztokem. ${laparotomy ? 'Drén do dutiny břišní, sutura laparotomie po vrstvách' : 'Rána uzavřena po vrstvách s ponecháním drénu'}, sterilní krytí.`].join('\n\n'),
      findings: s.find.length ? `${cap(s.find.join(', '))}.` : `Rána ${where} bez poranění velkých cév, nervů a skeletu.`,
      complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: p.loss ? `${p.loss} ml` : 'minimální', transfusion: { 2: '2 TU erymasy, 2 TU plazmy', 4: '4 TU erymasy, 4 TU plazmy' }[p.transf] || '',
      drains: place.trunk === 'chest' && list.some((x) => x.kind === 'lung') ? '1× hrudní drén 28 F' : laparotomy ? '1× drén v dutině břišní' : '1× Redon', specimen: mech === 'gunshot' && p.bullet === 'removed' ? 'Projektil předán Policii (SASP)' : '',
      transferTo: heavy ? 'JIP / ICU' : mech === 'wound' && !list.length ? 'Ambulantní propuštění' : 'Dospávací pokoj (PACU)',
      meds: [{ name: 'Morfin', dose: '5 mg', route: 'IV' }, { name: 'Cefazolin', dose: '1 g', route: 'IV' }, ...(heavy ? [{ name: 'Enoxaparin', dose: '40 mg', route: 'SC' }] : [])],
      plan: sentences(mech === 'wound' && !list.length ? woundCare : 'Kontrola rány a drénu, extrakce drénu za 24–48 hodin, ATB 24 hodin.', list.some((x) => x.kind === 'artery') ? 'Hodinová kontrola periferního prokrvení.' : '', laparotomy ? 'Nasogastrická sonda, nic per os, kontrola krevního obrazu za 6 hodin.' : ''),
      summary: sentences(`Provedena ${mech === 'wound' ? 'chirurgické ošetření' : 'revize'} ${mech === 'wound' ? 'rány' : `${label} rány`} ${where}${s.find.length ? ` s ošetřením (${s.find.join(', ')})` : ''}.`.replace('Provedena chirurgické', 'Provedeno chirurgické'), complSentence(p),
        `${c.P} ${c.g('předán', 'předána')} ${heavy ? 'na JIP' : 'na dospávací pokoj'} ve stabilizovaném stavu.`),
    };
  }

  // ---------- fractures ----------
  const BONES = {
    upper: { label: 'horní končetina', bones: {
      clavicle: { label: 'klíční kost', gen: 'klíční kosti', code: 'S42.0' }, humerusTop: { label: 'rameno (horní konec kosti pažní)', gen: 'horního konce kosti pažní', code: 'S42.2' },
      humerus: { label: 'nadloktí (kost pažní)', gen: 'diafýzy kosti pažní', code: 'S42.3' }, olecranon: { label: 'loket', gen: 'horního konce kosti loketní', code: 'S52.0' },
      forearm: { label: 'předloktí (obě kosti)', gen: 'diafýz obou kostí předloktí', code: 'S52.4' }, radius: { label: 'zápěstí (konec kosti vřetenní)', gen: 'distálního konce kosti vřetenní', code: 'S52.5' },
      scaphoid: { label: 'kostička v zápěstí (člunková)', gen: 'člunkové kosti ruky', code: 'S62.0' }, metacarpal: { label: 'dlaň (záprstní kost)', gen: 'záprstní kosti', code: 'S62.3' }, finger: { label: 'prst ruky', gen: 'článku prstu ruky', code: 'S62.6' },
    } },
    lower: { label: 'dolní končetina', bones: {
      hip: { label: 'kyčel (krček stehenní kosti)', gen: 'krčku kosti stehenní', code: 'S72.0' }, femur: { label: 'stehno (kost stehenní)', gen: 'diafýzy kosti stehenní', code: 'S72.3' },
      femurLow: { label: 'těsně nad kolenem', gen: 'dolního konce kosti stehenní', code: 'S72.4' }, patella: { label: 'čéška', gen: 'čéšky', code: 'S82.0' },
      tibiaTop: { label: 'těsně pod kolenem', gen: 'horního konce kosti holenní', code: 'S82.1' }, tibia: { label: 'holeň / bérec', gen: 'diafýzy kosti holenní', code: 'S82.2' },
      tibiaLow: { label: 'těsně nad kotníkem', gen: 'dolního konce kosti holenní', code: 'S82.3' }, ankleIn: { label: 'kotník – vnitřní strana', gen: 'vnitřního kotníku', code: 'S82.5' },
      ankle: { label: 'kotník – vnější strana', gen: 'zevního kotníku', code: 'S82.6' }, heel: { label: 'pata (patní kost)', gen: 'patní kosti', code: 'S92.0' },
      metatarsal: { label: 'nárt', gen: 'nártní kosti', code: 'S92.3' }, toe: { label: 'prst nohy', gen: 'prstu nohy', code: 'S92.5' },
    } },
    trunk: { label: 'trup a hlava', bones: {
      rib: { label: 'žebro', gen: 'žebra', code: 'S22.3' }, ribs: { label: 'více žeber', gen: 'více žeber', code: 'S22.4' }, pelvis: { label: 'pánev', gen: 'pánve', code: 'S32.8' },
      nose: { label: 'nosní kosti', gen: 'nosních kostí', code: 'S02.2' }, jaw: { label: 'dolní čelist', gen: 'dolní čelisti', code: 'S02.6' },
    } },
  };
  const BONE_REGION = { key: 'boneRegion', label: 'Oblast', options: Object.entries(BONES).map(([key, r]) => [key, r.label]) };
  const FRACTURE = { key: 'bone', label: 'Kost', options: (p) => Object.entries((BONES[p.boneRegion] || BONES.upper).bones).map(([bone, x]) => [bone, x.label]) };
  function boneOf(p) {
    const region = BONES[p.boneRegion] || BONES.upper;
    const bone = region.bones[p.bone] || Object.values(region.bones)[0];
    return { ...bone, limb: p.boneRegion === 'lower' ? 'dolní končetiny' : p.boneRegion === 'upper' ? 'horní končetiny' : '' };
  }
  // the Czech 5th character of a fracture code: …0 closed, …1 open
  const fractureCode = (f, p, c) => { const code = `${f.code}${p.open === 'open' ? '1' : '0'}`; return c.has(code) ? code : f.code; };
  const OPEN = { key: 'open', label: 'Kůže nad zlomeninou', options: [['closed', 'neporušená (zavřená zlomenina)'], ['open', 'rána, kost může být vidět (otevřená)']] };

  // ---------- several injuries in one record ----------
  // The first injury is the main one (its diagnosis stays the main diagnosis);
  // the others' diagnoses become secondary. Texts are joined without repeating a
  // sentence; the state of the patient follows the worst injury.
  const RANKS = {
    condition: ['Stabilní', 'Nestabilní', 'Kritický'], consciousness: ['Při vědomí', 'Somnolence', 'Sopor', 'Bezvědomí'],
    anesthesia: ['Neprovedena', 'Lokální', 'Analgosedace', 'Regionální (svodná)', 'Celková'], urgency: ['Plánovaná (elektivní)', 'Akutní', 'Neodkladná (emergentní)'],
    transferTo: ['Ambulantní propuštění', 'Standardní oddělení', 'Dospávací pokoj (PACU)', 'JIP / ICU'],
    opUrgency: ['Plánovaná (elektivní)', 'Akutní', 'Neodkladná (emergentní)'], opTransfer: ['Ambulantní propuštění', 'Standardní oddělení', 'Dospávací pokoj (PACU)', 'JIP / ICU'],
    treatment: ['Ambulantně (bez nutnosti operace)', 'Operativně'],
    disposition: [dispoValue('home'), dispoValue('admit'), dispoValue('icu')],
  };
  const LISTS = ['bloodloss', 'transfusion', 'drains', 'specimen', 'complications', 'atb', 'position', 'opBloodloss', 'opTransfusion', 'opDrains', 'opSpecimen', 'opComplications', 'opAtb', 'opPosition', 'opDuration'];
  const DISPO_SENTENCE = /(propuštěna? do domácího ošetřování|Indikována hospitalizace k observaci|přeložena? na jednotku intenzivní péče)/;
  const rank = (key, value) => (RANKS[key] || []).indexOf(value);
  // a new sentence starts with a capital letter — so "a. femoralis" or "cca 300 ml." don't split
  const splitSentences = (text) => String(text || '').split(/(?<=[.!?])\s+(?=[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ0-9])/).map((part) => part.trim()).filter(Boolean);
  const joinSentences = (texts) => { const seen = new Set(); return texts.flatMap(splitSentences).filter((x) => !seen.has(x) && seen.add(x)).join(' '); };
  const dxCode = (dx) => (dx && (dx.code || dx.name) ? dx.code || dx.name : '');
  function mergeInjuries(outputs) {
    const list = outputs.filter(Boolean);
    if (list.length < 2) return list[0] || {};
    const out = {};
    const keys = [...new Set(list.flatMap((o) => Object.keys(o)))];
    const worstBy = (key) => list.reduce((best, o) => (rank(key, o[key]) > rank(key, best[key]) ? o : best), list[0]);
    const finalDispo = worstBy('disposition').disposition;
    const topDispo = list.filter((o) => rank('disposition', o.disposition) === rank('disposition', finalDispo));
    for (const key of keys) {
      const values = list.map((o) => o[key]).filter((v) => v != null && v !== '' && !(Array.isArray(v) && !v.length));
      if (!values.length) continue;
      if (key === 'mainDx' || key === 'preDx') out[key] = values[0];
      else if (key === 'otherDx' || key === 'preOther') continue; // below, with the other injuries' main diagnoses
      else if (RANKS[key]) out[key] = worstBy(key)[key] ?? values[0];
      else if (key === 'orientation') out[key] = values.reduce((acc, v) => acc.filter((x) => v.includes(x)));
      else if (key === 'vitals') out[key] = worstBy('condition').vitals || values[0];
      else if (key === 'meds') { const seen = new Set(); out[key] = values.flat().filter((m) => m && !seen.has(m.name) && seen.add(m.name)); }
      else if (key === 'technique' || key === 'opTechnique') { const seen = new Set(); out[key] = values.flatMap((v) => v.split(/\n{2,}/)).filter((x) => !seen.has(x) && seen.add(x)).join('\n\n'); }
      else if (key === 'procedure' || key === 'opProcedure') out[key] = [...new Set(values)].join('; ');
      else if (LISTS.includes(key)) out[key] = [...new Set(values)].join(', ');
      else if (key === 'outcome') out[key] = values.find((v) => /^Předán/.test(v)) || values[0];
      else if (key === 'summary') out[key] = joinSentences(list.map((o) => (topDispo.includes(o) ? o.summary : splitSentences(o.summary).filter((x) => !DISPO_SENTENCE.test(x)).join(' '))));
      else if (key === 'advice') out[key] = joinSentences(topDispo.map((o) => o.advice));
      else if (typeof values[0] === 'string' && /[.!?]$/.test(values[0].trim())) out[key] = joinSentences(values);
      else if (Array.isArray(values[0])) out[key] = [...new Set(values.flat())];
      else out[key] = values[0];
    }
    // secondary diagnoses: every other injury's main one + everyone's secondary ones, each once
    for (const [mainKey, otherKey] of [['mainDx', 'otherDx'], ['preDx', 'preOther']]) {
      if (!list.some((o) => o[mainKey] || o[otherKey])) continue;
      const main = dxCode(out[mainKey]);
      const seen = new Set(main ? [main] : []);
      out[otherKey] = [...list.slice(1).map((o) => o[mainKey]), ...list.flatMap((o) => o[otherKey] || [])].filter((dx) => dxCode(dx) && !seen.has(dxCode(dx)) && seen.add(dxCode(dx)));
    }
    return out;
  }
  window.EMS_MR_MERGE = mergeInjuries;

  // ---------- the operation inside the medical report ----------
  // "Řešeno" is asked once per record; when operated on, the injuries also fill
  // the report's Operační výkon section (the former operation report)
  const TREATMENT_VALUE = { ambulant: 'Ambulantně (bez nutnosti operace)', operative: 'Operativně' };
  const TREAT = { key: 'treat', shared: true, label: 'Řešeno', options: [['ambulant', 'ambulantně (bez operace)'], ['operative', 'operativně – pacient byl operován']] };
  const operated = (p) => p.treat === 'operative';
  const whenOperated = (param) => ({ ...param, showIf: (p) => operated(p) && (!param.showIf || param.showIf(p)) });
  const OP_PARAMS = [whenOperated(TRANSFUSION), whenOperated(COMPLICATIONS), whenOperated(LOSS)];
  // an operation preset's output → the report's Operační výkon fields
  const toReportOp = (op) => ({
    mainDx: op.preDx, otherDx: op.preOther, opUrgency: op.urgency, opIndication: op.indication, opProcedure: op.procedure, anesthesia: op.anesthesia,
    opPosition: op.position, opAtb: op.atb, opTechnique: op.technique, opFindings: op.findings, opComplications: op.complications, opBloodloss: op.bloodloss,
    opTransfusion: op.transfusion, opDrains: op.drains, opSpecimen: op.specimen, opTransfer: op.transferTo, meds: op.meds, plan: op.plan, summary: op.summary,
  });
  function withOperation(report, op, c) {
    if (!op) return { ...report, treatment: TREATMENT_VALUE.ambulant };
    const out = mergeInjuries([report, toReportOp(op)]);
    out.treatment = TREATMENT_VALUE.operative;
    out.procedures = splitSentences(out.procedures).map((x) => (/^Indikována akutní operace/.test(x) ? 'Provedena operace – viz oddíl Operační výkon.' : x)).join(' ');
    out.disposition = op.transferTo === 'JIP / ICU' ? dispoValue('icu') : op.transferTo === 'Ambulantní propuštění' ? report.disposition : (rank('disposition', report.disposition) > 0 ? report.disposition : dispoValue('admit'));
    // the admission part without "operation indicated" / where the patient went — the operation tells that
    out.summary = joinSentences([splitSentences(report.summary).filter((x) => !/^Indikována akutní operační revize/.test(x) && !DISPO_SENTENCE.test(x)).join(' '), op.summary]);
    out.outcome = c.g('Operován', 'Operována');
    out.advice = 'Další doporučení budou součástí propouštěcí zprávy.';
    return out;
  }

  window.EMS_MR_PRESETS = {
    report: [
      {
        key: 'gunshot', label: 'Střelné poranění',
        params: [...injuryParams([{ key: 'weapon', label: 'Zbraň', options: [['pistol', 'pistole'], ['rifle', 'puška'], ['shotgun', 'brokovnice']] },
          { key: 'canal', label: 'Kulka', options: [['through', 'kulka prošla skrz (vstup i výstup)'], ['retained', 'kulka zůstala v těle'], ['graze', 'jen škrábnutí kulkou']] }]),
          { key: 'cause', label: 'Okolnosti', options: [['assault', 'napadení'], ['accident', 'nehoda'], ['', 'neuvedeno']] }, DISPO, TREAT, ...OP_PARAMS],
        build: (p, c) => withOperation(penetratingReport(p, c, 'gunshot'), operated(p) ? penetratingOperation({ ...p, bullet: p.canal === 'retained' ? 'removed' : 'none' }, c, 'gunshot') : null, c),
      },
      {
        key: 'stab', label: 'Bodné / řezné poranění',
        params: [...injuryParams([]), { key: 'cause', label: 'Okolnosti', options: [['assault', 'napadení'], ['accident', 'nehoda / pracovní úraz'], ['self', 'sebepoškození']] }, DISPO, TREAT, ...OP_PARAMS],
        build(p, c) {
          const out = penetratingReport(p, c, 'stab');
          if (p.cause === 'self') out.plan = `${out.plan} Před propuštěním psychiatrické konzilium.`;
          return withOperation(out, operated(p) ? penetratingOperation(p, c, 'stab') : null, c);
        },
      },
      {
        key: 'fracture', label: 'Zlomenina',
        params: [BONE_REGION, FRACTURE, SIDE, OPEN, { key: 'disl', label: 'Kost', options: [['no', 'na svém místě'], ['yes', 'posunutá, končetina je zdeformovaná']] },
          { key: 'nv', label: 'Prsty / končetina pod zlomeninou', options: [['no', 'teplé, citlivé, hýbe s nimi'], ['yes', 'studené, bledé nebo necitlivé']], showIf: (p) => p.boneRegion !== 'trunk' },
          { key: 'comp', label: 'Otok', options: [['no', 'běžný'], ['yes', 'tvrdý, napjatý, silně bolí (kompartment)']], showIf: (p) => p.boneRegion !== 'trunk' },
          { key: 'care', label: 'Ošetření', options: (p) => [['cast', 'sádra / dlaha'], ...(p.disl === 'yes' ? [['reduction', 'narovnání kosti + sádra']] : []), ['surgery', 'nutná operace']], showIf: (p) => !operated(p) }, DISPO, TREAT,
          whenOperated({ key: 'implant', label: 'Čím byla kost spojena', options: [['plate', 'destička a šrouby'], ['nail', 'hřeb do kosti'], ['wires', 'dráty'], ['external', 'vnější fixátor (tyče zvenku)']] }), whenOperated(COMPLICATIONS)],
        build(p, c) {
          if (operated(p)) return withOperation(this.reportOnly({ ...p, care: 'surgery' }, c), window.EMS_MR_PRESETS.surgery.find((x) => x.key === 'osteosynthesis').build(p, c), c);
          return this.reportOnly(p, c);
        },
        reportOnly(p, c) {
          const f = boneOf(p); const where = `${f.gen}${sideText(p)}`;
          const open = p.open === 'open'; const nv = f.limb && p.nv === 'yes'; const comp = f.limb && p.comp === 'yes';
          const surgery = open || p.care === 'surgery' || comp || nv;
          const reduction = p.care === 'reduction' && !surgery;
          const care = surgery ? `Dočasná imobilizace dlahou${open ? ', sterilní krytí rány, ATB a profylaxe tetanu' : ''}, indikace k operačnímu řešení${comp ? ' (fasciotomie)' : ' (osteosyntéza)'}.`
            : reduction ? 'Zavřená repozice v analgosedaci, kontrolní RTG s dobrým postavením úlomků, imobilizace sádrovou dlahou.' : 'Imobilizace sádrovou dlahou, elevace, chlazení.';
          const dispo = p.dispo && p.dispo !== 'auto' ? p.dispo : surgery ? 'admit' : 'home';
          return {
            chief: `Bolest a deformita po úrazu, ${open ? 'otevřená zlomenina' : 'podezření na zlomeninu'} ${where}.`,
            hpi: `${c.P} ${c.g('utrpěl', 'utrpěla')} úraz pádem, od té doby bolest, otok a omezená hybnost${f.limb ? ` ${f.limb}` : ''}. Bez bezvědomí.`,
            condition: 'Stabilní', consciousness: 'Při vědomí', orientation: ['Osobou', 'Místem', 'Časem', 'Situací'],
            local: sentences(`V oblasti ${where} otok, palpační bolestivost${p.disl === 'yes' ? ', patrná deformita' : ''}, omezená hybnost pro bolest.`, open ? 'Rána komunikující se zlomeninou, v ráně patrný kostní úlomek.' : 'Kůže intaktní.', comp ? 'Napjatý otok svalového kompartmentu, bolest při pasivním protažení.' : ''),
            neuro: f.limb ? (nv ? `Periferie ${f.limb} chladnější, oslabené pulzace, porucha citlivosti prstů.` : `Periferie ${f.limb} prokrvená, citlivost a hybnost prstů zachována, pulzace hmatné.`) : 'Bez neurologického deficitu.',
            tests: `RTG ve dvou projekcích${reduction ? ', kontrolní RTG po repozici' : ''}${nv ? ', CT angiografie' : ''}${comp ? ', měření tlaku v kompartmentu' : ''}.`,
            results: sentences(`${open ? 'Otevřená' : 'Zavřená'} zlomenina ${where}${p.disl === 'yes' ? ' s dislokací úlomků' : ' bez významné dislokace'}${reduction ? ', po repozici postavení vyhovující' : ''}.`, comp ? 'Zvýšený tlak v kompartmentu.' : ''),
            mainDx: c.dx(fractureCode(f, p, c)), otherDx: comp ? [c.dx('T79.6')] : [],
            procedures: care,
            meds: [{ name: 'Metamizol', dose: '1 g', route: 'IV' }, ...(reduction ? [{ name: 'Midazolam', dose: '2 mg', route: 'IV' }, { name: 'Fentanyl', dose: '50 µg', route: 'IV' }] : []), ...(open ? [{ name: 'Cefazolin', dose: '2 g', route: 'IV' }, { name: 'Tetanový anatoxin', dose: '0,5 ml', route: 'IM' }] : [])],
            anesthesia: reduction ? 'Analgosedace' : 'Neprovedena', course: 'Po ošetření ústup bolesti, periferie bez známek útlaku.',
            plan: surgery ? 'Příprava k operaci, nalačno, předoperační vyšetření.' : 'Kontrolní RTG za 7 dní, kontrola na ortopedické ambulanci, fixace celkem 4–6 týdnů.',
            outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(dispo),
            summary: sentences(`${c.P} ${c.g('vyšetřen', 'vyšetřena')} pro ${open ? 'otevřenou' : 'zavřenou'} zlomeninu ${where}${p.disl === 'yes' ? ' s dislokací' : ''}.`, care, surgery ? `${c.g('Přijat', 'Přijata')} k operačnímu řešení.` : dispoSentence(dispo, c)),
            advice: dispo === 'home' ? homeAdvice('Končetinu držet ve zvýšené poloze, sádru nenamáčet, při otoku prstů, brnění nebo zhoršení bolesti přijít ihned na kontrolu.') : 'Další doporučení budou součástí propouštěcí zprávy.',
          };
        },
      },
      {
        key: 'concussion', label: 'Otřes mozku',
        params: [{ key: 'mech', label: 'Mechanismus', options: [['fall', 'pád'], ['traffic', 'dopravní nehoda'], ['assault', 'napadení']] }, { key: 'loc', label: 'Bezvědomí', options: [['no', 'bez bezvědomí'], ['yes', 'krátké bezvědomí']] },
          { key: 'amnesia', label: 'Paměť', options: [['no', 'pamatuje si úraz'], ['yes', 'nepamatuje si úraz']] }, { key: 'vomit', label: 'Zvracení', options: [['no', 'nezvracel/a'], ['once', '1×'], ['more', 'opakovaně']] },
          GCS, { key: 'anticoag', label: 'Léky na ředění krve', options: [['no', 'ne'], ['yes', 'ano']] }, DISPO],
        build(p, c) {
          const mech = { fall: 'pádu', traffic: 'dopravní nehodě', assault: 'napadení' }[p.mech];
          const risk = p.vomit === 'more' || p.anticoag === 'yes' || (p.gcs && p.gcs !== '15') || p.loc === 'yes';
          const dispo = p.dispo && p.dispo !== 'auto' ? p.dispo : risk ? 'admit' : 'home';
          return {
            admission: 'EMS', chief: `Poranění hlavy po ${mech}.`,
            hpi: sentences(`${c.P} ${c.g('přivezen', 'přivezena')} po ${mech} s úderem do hlavy, ${p.loc === 'yes' ? 's krátkým bezvědomím' : 'bez bezvědomí'}${p.amnesia === 'yes' ? ' a s amnézií na úraz' : ''}.`, `Udává bolest hlavy a nauzeu, ${p.vomit === 'no' ? `nezvracel${c.g('', 'a')}` : p.vomit === 'once' ? `zvracel${c.g('', 'a')} 1×` : `opakovaně zvracel${c.g('', 'a')}`}.`, p.anticoag === 'yes' ? 'Dlouhodobě užívá antikoagulancia.' : ''),
            condition: 'Stabilní', consciousness: consciousnessOf(p.gcs), orientation: orientationOf(p.gcs), vitals: { bp: '135/85', hr: '84', rr: '16', spo2: '98', temp: '36,6', gcs: gcsValue(p.gcs) },
            local: 'Na hlavě bez otevřeného poranění, palpačně bez krepitace, drobný hematom.',
            neuro: 'Zornice izokorické, fotoreakce výbavná, bez lateralizace, bez meningeálních příznaků, koordinace v normě.',
            tests: `CT mozku a krční páteře${p.anticoag === 'yes' ? ', koagulace (INR)' : ''}.`, results: 'Bez známek intrakraniálního krvácení a bez zlomeniny lebky či krční páteře.',
            mainDx: c.dx('S06.0'), otherDx: [c.dx({ fall: 'W19', traffic: 'V89.2', assault: 'Y04' }[p.mech]), ...(p.anticoag === 'yes' ? [c.dx('Z92.1')] : [])],
            procedures: `Klinické a neurologické vyšetření, observace${risk ? ' s kontrolami vědomí po 1 hodině' : ''}.`,
            meds: [{ name: 'Paracetamol', dose: '1 g', route: 'IV' }, ...(p.vomit !== 'no' ? [{ name: 'Ondansetron', dose: '4 mg', route: 'IV' }] : [])],
            anesthesia: 'Neprovedena', course: 'Během observace stabilní neurologický nález, ústup nauzey.',
            plan: risk ? `Neurologická observace 24 hodin${p.anticoag === 'yes' ? ', kontrolní CT mozku za 24 hodin' : ''}.` : 'Klidový režim, observace doma s doprovodem.',
            outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(dispo),
            summary: sentences(`${c.P} ${c.g('vyšetřen', 'vyšetřena')} pro otřes mozku po ${mech}.`, 'CT bez traumatických změn, neurologický nález v normě.', risk ? 'Vzhledem k rizikovým faktorům indikována observace.' : '', dispoSentence(dispo, c)),
            advice: homeAdvice('Klidový režim 7 dní, bez alkoholu a řízení vozidla, doprovod další osoby 24 hodin. Při zvracení, zhoršení bolesti hlavy, ospalosti nebo poruše vědomí volejte 911.'),
          };
        },
      },
      {
        key: 'laceration', label: 'Tržná rána – sutura',
        params: [REGION, PART, SIDE, { key: 'bleed', label: 'Krvácení', options: [['none', 'nekrvácí'], ['capillary', 'mírně prosakuje'], ['venous', 'stále teče tmavá krev (žilní)']] }, CONTAM, { key: 'stitches', label: 'Počet stehů', options: [['3', '3'], ['5', '5'], ['8', '8'], ['12', '12']] }, TREAT, whenOperated(COMPLICATIONS)],
        build(p, c) {
          return withOperation(this.reportOnly(p, c), operated(p) ? penetratingOperation(p, c, 'wound') : null, c);
        },
        reportOnly(p, c) {
          const place = placeOf(p); const where = `${place.gen}${sideText(p)}`;
          return {
            admission: 'Samostatný příchod', chief: `Tržná rána ${where}.`,
            hpi: `${c.P} se ${c.g('dostavil', 'dostavila')} s tržnou ranou ${where} po úrazu, krvácení zastaveno tlakem.`,
            condition: 'Stabilní', consciousness: 'Při vědomí', orientation: ['Osobou', 'Místem', 'Časem', 'Situací'], vitals: { bp: '125/80', hr: '82', rr: '14', spo2: '99', temp: '36,6', gcs: '15' },
            local: sentences(`V oblasti ${where} tržná rána s nerovnými okraji.`, bleedSentence(p), p.contam === 'dirty' ? 'Rána znečištěná.' : p.contam === 'foreign' ? 'V ráně cizí těleso.' : 'Bez cizího tělesa.'),
            neuro: 'Bez neurovaskulárního deficitu.', tests: p.contam === 'foreign' ? `RTG ${place.gen} (cizí těleso).` : '', results: p.contam === 'foreign' ? 'Zobrazeno cizí těleso v měkkých tkáních.' : '',
            mainDx: c.dx(place.wound),
            procedures: `Výplach a dezinfekce rány${p.contam === 'foreign' ? ', odstranění cizího tělesa' : ''}${p.contam !== 'clean' ? ', excize znečištěných okrajů' : ''}, revize, sutura ${p.stitches} stehy, sterilní krytí. Profylaxe tetanu.`,
            meds: [{ name: 'Trimekain 1%', dose: '5 ml', route: 'lokálně' }, { name: 'Tetanový anatoxin', dose: '0,5 ml', route: 'IM' }, ...(p.contam !== 'clean' ? [{ name: 'Amoxicilin/klavulanát', dose: '1 g', route: 'PO' }] : [])],
            anesthesia: 'Lokální', course: 'Ošetření bez komplikací.', plan: woundCare, outcome: c.g('Ošetřen', 'Ošetřena'), disposition: dispoValue('home'),
            summary: `${c.P} ${c.g('ošetřen', 'ošetřena')} pro tržnou ránu ${where}, provedena sutura a profylaxe tetanu. ${c.g('Propuštěn', 'Propuštěna')} do domácího ošetřování.`,
            advice: homeAdvice(`Ránu nenamáčet 48 hodin.${p.contam !== 'clean' ? ' Antibiotika užívat 5 dní.' : ''}`),
          };
        },
      },
      {
        key: 'intox', label: 'Intoxikace (alkohol / drogy)',
        params: [{ key: 'agent', label: 'Látka', options: [['alcohol', 'alkohol'], ['opioid', 'opioidy'], ['cocaine', 'kokain'], ['cannabis', 'kanabinoidy'], ['unknown', 'neznámá látka']] },
          GCS,
          { key: 'vomit', label: 'Zvracení', options: [['no', 'ne'], ['yes', 'zvracel/a'], ['aspiration', 'vdechl/a zvratky']] },
          { key: 'aggr', label: 'Chování', options: [['calm', 'klidný/á'], ['aggressive', 'agresivní – musel/a být připoután/a']] },
          { key: 'decon', label: 'Aktivní uhlí', options: [['no', 'nepodáno'], ['charcoal', 'podáno']], showIf: (p) => p.agent === 'unknown' },
          { key: 'naloxone', label: 'Naloxon (protilátka na opioidy)', options: [['no', 'nepodán'], ['yes', 'podán']], showIf: (p) => p.agent === 'opioid' }, DISPO],
        build(p, c) {
          const agent = { alcohol: ['alkoholem', 'F10.0'], opioid: ['opioidy', 'T40.2'], cocaine: ['kokainem', 'T40.5'], cannabis: ['kanabinoidy', 'T40.7'], unknown: ['neznámou látkou', 'T65.9'] }[p.agent];
          const severe = p.gcs === '6' || p.vomit === 'aspiration';
          const dispo = p.dispo && p.dispo !== 'auto' ? p.dispo : severe ? 'icu' : p.gcs === '10' ? 'admit' : 'home';
          const air = airwayParts({ gcs: p.gcs });
          const naloxone = p.agent === 'opioid' && p.naloxone === 'yes'; const charcoal = p.agent === 'unknown' && p.decon === 'charcoal';
          return {
            admission: 'EMS', chief: `Intoxikace ${agent[0]}.`,
            hpi: sentences(`${c.P} ${c.g('nalezen', 'nalezena')} na veřejném prostranství ve stavu zjevné intoxikace ${agent[0]}, ${c.g('přivezen', 'přivezena')} posádkou EMS.`, naloxone ? 'Pro útlum dýchání podán posádkou naloxon s odezvou.' : '', p.vomit === 'aspiration' ? `Na místě zvracel${c.g('', 'a')} s podezřením na aspiraci.` : p.vomit === 'yes' ? `Na místě zvracel${c.g('', 'a')}.` : '', p.aggr === 'aggressive' ? 'Agresivní, ohrožující sebe i okolí.' : ''),
            condition: severe ? 'Kritický' : 'Stabilní', consciousness: consciousnessOf(p.gcs), orientation: orientationOf(p.gcs),
            vitals: { bp: '115/70', hr: p.agent === 'cocaine' ? '128' : '96', rr: p.agent === 'opioid' && !naloxone ? '8' : '16', spo2: p.vomit === 'aspiration' ? '88' : '95', temp: '36,2', gcs: gcsValue(p.gcs) },
            local: 'Bez známek zevního poranění.', neuro: `Zornice ${p.agent === 'opioid' ? 'miotické' : p.agent === 'cocaine' ? 'mydriatické' : 'izokorické'}, fotoreakce výbavná, bez lateralizace.`,
            tests: `Glykemie, toxikologické vyšetření moči, hladina alkoholu v krvi, EKG${p.vomit === 'aspiration' ? ', RTG hrudníku, astrup' : ''}.`,
            results: sentences('Toxikologie potvrzuje uvedenou látku, EKG sinusový rytmus.', p.vomit === 'aspiration' ? 'RTG hrudníku s infiltrací v pravém dolním plicním poli – aspirace.' : ''),
            mainDx: c.dx(agent[1]), otherDx: p.vomit === 'aspiration' ? [c.dx('J69.0')] : [],
            procedures: sentences(air.proc, 'Monitorace vitálních funkcí, zajištění žilního vstupu, infuzní terapie.', charcoal ? 'Podáno aktivní uhlí.' : '', p.aggr === 'aggressive' ? 'Pro agresivitu použity omezovací prostředky (popruhy) dle indikace lékaře, pravidelná kontrola.' : ''),
            meds: [...air.meds, { name: 'Fyziologický roztok', dose: '1000 ml', route: 'IV' }, ...(naloxone ? [{ name: 'Naloxon', dose: '0,4 mg', route: 'IV' }] : []), ...(p.aggr === 'aggressive' ? [{ name: 'Midazolam', dose: '5 mg', route: 'IM' }] : []), ...(charcoal ? [{ name: 'Aktivní uhlí', dose: '50 g', route: 'PO' }] : []), ...(p.vomit === 'aspiration' ? [{ name: 'Amoxicilin/klavulanát', dose: '1,2 g', route: 'IV' }] : [])],
            anesthesia: p.gcs === '6' ? 'Celková' : 'Neprovedena',
            course: severe ? `${c.P} ${c.g('zajištěn', 'zajištěna')}, oběhově ${c.g('stabilizován', 'stabilizována')}, ${c.g('přeložen', 'přeložena')} k další intenzivní péči.` : `Postupné zlepšení stavu vědomí, ${c.g('pacient', 'pacientka')} na konci observace orientovan${c.g('ý', 'á')}.`,
            plan: 'Observace do odeznění intoxikace, doporučena adiktologická konzultace.', outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(dispo),
            summary: sentences(`${c.P} ${c.g('přijat', 'přijata')} pro intoxikaci ${agent[0]}${p.vomit === 'aspiration' ? ' komplikovanou aspirací' : ''}.`, severe ? 'Zajištěny dýchací cesty, zahájena intenzivní péče.' : 'Po observaci a symptomatické léčbě stav stabilizován.', dispoSentence(dispo, c)),
            advice: homeAdvice('Abstinence, doporučena konzultace adiktologa.'),
          };
        },
      },
      {
        key: 'chemical', label: 'Zasažení chemickou látkou (bojová / průmyslová)',
        params: [
          { key: 'agent', label: 'Látka', options: [['lewisite', 'lewisit (zpuchýřující, arzen)'], ['mustard', 'yperit (zpuchýřující)'], ['nerve', 'nervově paralytická (sarin, VX)'], ['chlorine', 'chlor / dráždivý plyn'], ['cyanide', 'kyanidy'], ['teargas', 'slzný plyn / pepřový sprej'], ['unknown', 'neznámá látka']] },
          { key: 'route', label: 'Cesta zasažení', options: [['combined', 'kůže a vdechnutí'], ['skin', 'kůže'], ['inhal', 'vdechnutí'], ['eyes', 'oči']] },
          { key: 'sev', label: 'Závažnost', options: [['mild', 'lehká (dráždění, kašel)'], ['moderate', 'střední (dušnost, puchýře)'], ['severe', 'těžká (selhávání dýchání / oběhu)']] },
          { key: 'decon', label: 'Dekontaminace', options: [['field', 'provedena na místě'], ['hospital', 'provedena na příjmu'], ['none', 'neprovedena']] },
          { key: 'end', label: 'Výsledek', options: [['auto', 'podle závažnosti (doporučeno)'], ['home', 'propuštění domů'], ['admit', 'hospitalizace'], ['icu', 'na JIP / ICU'], ['died', 'zemřel/a během resuscitace']] },
        ],
        build(p, c) {
          const AGENTS = {
            lewisite: { name: 'lewisitem', code: 'T57.0', what: 'zpuchýřující bojovou látkou s obsahem arzenu (lewisit)', antidote: { name: 'Dimerkaprol (BAL)', dose: '3 mg/kg', route: 'IM' }, local: 'okamžitá bolest a pálení kůže, erytém, tvorba puchýřů' },
            mustard: { name: 'yperitem', code: 'T65.8', what: 'zpuchýřující bojovou látkou (yperit)', antidote: null, local: 'erytém a puchýře s opožděným nástupem' },
            nerve: { name: 'nervově paralytickou látkou', code: 'T60.0', what: 'nervově paralytickou látkou', antidote: { name: 'Atropin', dose: '2 mg opakovaně do vysušení sekretů', route: 'IV' }, local: 'bez kožních změn, výrazná hypersekrece' },
            chlorine: { name: 'chlorem', code: 'T59.4', what: 'plynným chlorem', antidote: null, local: 'podráždění očí a sliznic' },
            cyanide: { name: 'kyanidy', code: 'T65.0', what: 'kyanidy', antidote: { name: 'Hydroxokobalamin', dose: '5 g', route: 'IV' }, local: 'třešňově červená barva kůže' },
            teargas: { name: 'slzným plynem', code: 'T59.3', what: 'slzným plynem / pepřovým sprejem', antidote: null, local: 'překrvení spojivek, slzení, pálení kůže obličeje' },
            unknown: { name: 'neznámou chemickou látkou', code: 'T65.9', what: 'neznámou chemickou látkou', antidote: null, local: 'podráždění kůže a sliznic' },
          };
          const a = AGENTS[p.agent] || AGENTS.unknown;
          const sev = p.sev || 'moderate';
          const died = p.end === 'died';
          const severe = sev === 'severe' || died;
          const lungs = ['inhal', 'combined'].includes(p.route);
          const dispo = p.end && !['auto', 'died'].includes(p.end) ? p.end : severe ? 'icu' : sev === 'moderate' ? 'admit' : 'home';
          const decon = { field: 'Dekontaminace provedena na místě zásahu.', hospital: 'Na příjmu provedena dekontaminace – odložení oděvu, oplach kůže a očí velkým množstvím vody.', none: '' }[p.decon] || '';
          const meds = [
            { name: 'Kyslík', dose: severe ? '15 l/min' : '5 l/min', route: 'inhalačně' },
            ...(a.antidote && sev !== 'mild' ? [a.antidote] : []),
            ...(p.agent === 'nerve' && sev !== 'mild' ? [{ name: 'Pralidoxim', dose: '2 g', route: 'IV' }, { name: 'Diazepam', dose: '10 mg', route: 'IV' }] : []),
            ...(lungs && !severe ? [{ name: 'Salbutamol', dose: '5 mg', route: 'inhalačně' }] : []),
            ...(['lewisite', 'mustard'].includes(p.agent) || sev !== 'mild' ? [{ name: 'Morfin', dose: '5 mg', route: 'IV' }] : []),
            ...(died ? [{ name: 'Adrenalin', dose: '1 mg á 4 min', route: 'IV' }] : []),
          ];
          const fields = {
            admission: 'EMS', chief: `Zasažení ${a.name}.`,
            hpi: sentences(`${c.P} ${c.g('zasažen', 'zasažena')} ${a.what} – ${{ combined: 'kontakt s kůží a vdechnutí', skin: 'kontakt s kůží', inhal: 'vdechnutí', eyes: 'zasažení očí' }[p.route] || 'kontakt s kůží'}, ${c.g('přivezen', 'přivezena')} posádkou EMS.`, decon, severe ? 'Při přijetí výrazná dušnost a oběhová nestabilita.' : sev === 'moderate' ? 'Při přijetí dušný/á, bolest a pálení zasažených míst.' : 'Při přijetí dráždivý kašel a pálení očí.'),
            condition: severe ? 'Kritický' : sev === 'moderate' ? 'Nestabilní' : 'Stabilní',
            consciousness: severe ? 'Sopor' : 'Při vědomí', orientation: severe ? [] : ['Osobou', 'Místem', 'Časem', 'Situací'],
            vitals: { bp: severe ? '80/45' : '135/85', hr: severe ? '138' : '104', rr: severe ? '32' : lungs ? '24' : '18', spo2: severe ? '78' : lungs ? '90' : '97', temp: '36,9', gcs: severe ? '9' : '15' },
            local: sentences(`${a.local[0].toLocaleUpperCase('cs')}${a.local.slice(1)}.`, lungs ? `Poslechově ${severe ? 'difuzní chrůpky a pískoty, známky plicního edému' : 'pískoty a vrzoty'}.` : '', p.route === 'eyes' ? 'Spojivky překrvené, slzení, blefarospasmus.' : ''),
            neuro: p.agent === 'nerve' ? 'Zornice miotické, svalové záškuby, hypersalivace.' : severe ? 'Útlum vědomí, zornice izokorické.' : 'Bez ložiskové neurologické symptomatologie.',
            tests: sentences('Astrup, krevní obraz, minerály, ledvinné a jaterní funkce, EKG.', lungs ? 'RTG hrudníku.' : '', p.agent === 'nerve' ? 'Aktivita cholinesterázy.' : '', p.agent === 'cyanide' ? 'Laktát.' : ''),
            results: sentences(severe ? 'Těžká hypoxemie a metabolická acidóza.' : lungs ? 'Lehká hypoxemie.' : 'Bez závažných odchylek.', lungs && sev !== 'mild' ? 'RTG hrudníku s oboustrannými infiltráty – chemická pneumonitida.' : ''),
            mainDx: c.dx(a.code), otherDx: [...(lungs && sev !== 'mild' ? [c.dx('J68.0')] : []), ...(p.route === 'eyes' ? [c.dx('T26.4')] : []), ...(died ? [c.dx('I46.9')] : [])],
            treatment: 'Ambulantně (bez nutnosti operace)',
            procedures: sentences(decon ? '' : 'Dekontaminace – odložení oděvu, oplach kůže a očí.', 'Zajištění žilního vstupu, monitorace vitálních funkcí, oxygenoterapie.', severe ? 'Orotracheální intubace a umělá plicní ventilace.' : '', ['lewisite', 'mustard'].includes(p.agent) ? 'Ošetření puchýřů a kožních lézí, sterilní krytí.' : ''),
            meds,
            anesthesia: severe ? 'Celková' : 'Neprovedena',
            course: died ? `Přes zahájenou léčbu došlo k progresi respiračního a oběhového selhání a k zástavě oběhu. Zahájena kardiopulmonální resuscitace, která byla neúspěšná.` : severe ? `${c.P} ${c.g('zajištěn', 'zajištěna')} a ${c.g('přeložen', 'přeložena')} k intenzivní péči.` : 'Po léčbě postupné zlepšení dechových obtíží.',
            plan: died ? '' : severe ? 'Intenzivní péče, opakované podání antidota dle klinického stavu.' : 'Observace pro riziko opožděného plicního edému (24 h).',
            outcome: died ? 'Exitus letalis' : c.g('Stabilizován', 'Stabilizována'),
            summary: sentences(`${c.P} ${c.g('přijat', 'přijata')} po zasažení ${a.name}.`, died ? 'Navzdory léčbě a resuscitaci zemřel' + c.g('', 'a') + '.' : severe ? 'Zajištěny dýchací cesty, zahájena intenzivní péče a antidotní léčba.' : 'Po dekontaminaci a symptomatické léčbě stav stabilizován.', died ? '' : dispoSentence(dispo, c)),
            advice: died ? '' : homeAdvice('Při zhoršení dechu, kašli nebo bolesti na hrudi i za několik hodin po zasažení se ihned vraťte.'),
          };
          if (died) Object.assign(fields, { disposition: 'Úmrtí pacienta (Death)', deathPlace: 'Urgentní příjem', deathCircumstance: 'Během neúspěšné resuscitace', deathCause: `srdeční zástava při zasažení ${a.name}`, deathBody: 'Předáno koronerovi k ohledání a pitvě' });
          else fields.disposition = dispoValue(dispo);
          return fields;
        },
      },
      {
        key: 'burn', label: 'Popálenina / poleptání',
        params: [{ key: 'mech', label: 'Mechanismus', options: [['flame', 'plamen'], ['scald', 'opaření'], ['chemical', 'chemikálie (poleptání)'], ['electric', 'elektrický proud']] }, REGION, PART, SIDE,
          { key: 'degree', label: 'Stupeň', options: [['1', 'zarudnutí (I. stupeň)'], ['2', 'puchýře (II. stupeň)'], ['3', 'bílá nebo zuhelnatělá kůže (III. stupeň)']] }, { key: 'tbsa', label: 'Rozsah (dlaň pacienta ≈ 1 %)', options: [['2', 'do 5 %'], ['10', 'cca 10 %'], ['20', 'cca 20 %'], ['40', 'cca 40 %']] },
          { key: 'inhal', label: 'Nadýchal/a se kouře', options: [['no', 'ne'], ['yes', 'ano (chrapot, saze v puse)']], showIf: (p) => p.mech === 'flame' }, DISPO],
        build(p, c) {
          const place = placeOf(p); const where = `${place.gen}${sideText(p)}`;
          const chem = p.mech === 'chemical'; const word = chem ? 'Poleptání' : 'Popálenina'; const inhal = p.mech === 'flame' && p.inhal === 'yes';
          const tbsa = Number(p.tbsa);
          const special = ['oblicej', 'oko', 'nos', 'usta', 'ucho', 'ruka', 'prstyRuky', 'zapesti'].includes(p.place);
          const centre = p.degree === '3' || tbsa >= 20 || inhal || special || p.mech === 'electric';
          const dispo = p.dispo && p.dispo !== 'auto' ? p.dispo : inhal || tbsa >= 20 ? 'icu' : centre ? 'admit' : 'home';
          const mechText = { flame: 'plamenem', scald: 'opařením horkou tekutinou', chemical: 'chemickou látkou', electric: 'elektrickým proudem' }[p.mech];
          return {
            chief: `${word} ${where}.`,
            hpi: sentences(`${c.P} ${c.g('utrpěl', 'utrpěla')} ${chem ? 'poleptání' : 'popálení'} ${where} ${mechText}.`, chem ? 'Na místě oplachováno proudem vody 20 minut.' : 'Na místě chlazeno vodou.', inhal ? 'Pobyt v zakouřeném prostoru, chrapot, kašel.' : ''),
            condition: inhal || tbsa >= 20 ? 'Nestabilní' : 'Stabilní', consciousness: 'Při vědomí', orientation: ['Osobou', 'Místem', 'Časem', 'Situací'],
            vitals: { bp: '130/80', hr: tbsa >= 20 ? '118' : '92', rr: inhal ? '26' : '16', spo2: inhal ? '91' : '98', temp: '36,8', gcs: '15' },
            local: sentences(`${word} ${p.degree}. stupně v oblasti ${where}, rozsah cca ${p.tbsa} % povrchu těla, ${p.degree === '1' ? 'erytém' : p.degree === '2' ? 'puchýře a ztráta epidermis' : 'hluboká nekróza, ztráta kůže v plné tloušťce'}.`, inhal ? 'Ožehnuté nosní chloupky, saze v dutině ústní.' : '', p.mech === 'electric' ? 'Patrné vstupní a výstupní místo proudu.' : ''),
            neuro: 'Periferie prokrvená, citlivost zachována.',
            tests: sentences(p.mech === 'electric' ? 'EKG, monitorace srdečního rytmu, CK, myoglobin.' : '', inhal ? 'Astrup s COHb, RTG hrudníku, bronchoskopie.' : '', tbsa >= 10 ? 'Krevní obraz, minerály, ledvinné funkce.' : ''),
            results: sentences(p.mech === 'electric' ? 'EKG bez arytmie.' : '', inhal ? 'Zvýšený COHb, bronchoskopicky saze a edém sliznice.' : ''),
            mainDx: c.dx(`${place.burn}.${chem ? Number(p.degree) + 4 : p.degree}`), otherDx: [...(inhal ? [c.dx('T27.3')] : []), ...(p.mech === 'electric' ? [c.dx('T75.4')] : [])],
            procedures: sentences(inhal ? 'Časná intubace pro inhalační trauma, oxygenoterapie 100% kyslíkem.' : '', chem ? 'Pokračování v oplachu, neutralizace se neprovádí.' : 'Chlazení.', 'Šetrné očištění, ošetření puchýřů, krytí hydrogelovým obvazem.', tbsa >= 10 ? 'Tekutinová resuscitace dle Parklandova vzorce.' : ''),
            meds: [{ name: 'Morfin', dose: '5 mg', route: 'IV' }, ...(tbsa >= 10 ? [{ name: 'Ringerův roztok', dose: `${tbsa * 4 * 80 / 2} ml za 8 h`, route: 'IV' }] : []), ...(inhal ? [{ name: 'Kyslík', dose: '15 l/min', route: 'inhalačně' }] : [])],
            anesthesia: inhal ? 'Celková' : 'Neprovedena', course: 'Po ošetření ústup bolesti.',
            plan: centre ? 'Překlad do popáleninového centra / konzultace popáleninového chirurga.' : 'Převazy každé 2 dny, kontrola na ambulanci popáleninové péče.',
            outcome: c.g('Ošetřen', 'Ošetřena'), disposition: dispoValue(dispo),
            summary: sentences(`${c.P} ${c.g('ošetřen', 'ošetřena')} pro ${chem ? 'poleptání' : 'popáleninu'} ${p.degree}. stupně ${where} v rozsahu cca ${p.tbsa} % povrchu těla.`, inhal ? 'Přidruženo inhalační trauma.' : '', centre ? 'Splňuje kritéria pro péči popáleninového centra.' : '', dispoSentence(dispo, c)),
            advice: homeAdvice('Obvaz nenamáčet, popálené místo nevystavovat slunci.'),
          };
        },
      },
    ],
    surgery: [
      {
        key: 'gunshot', label: 'Ošetření střelného poranění',
        params: [REGION, PART, SIDE, { key: 'bullet', label: 'Kulka', options: [['removed', 'kulka vyndána'], ['none', 'kulka prošla skrz']] }, BLEED, STRUCT, TRANSFUSION, COMPLICATIONS, LOSS],
        build: (p, c) => penetratingOperation(p, c, 'gunshot'),
      },
      {
        key: 'stab', label: 'Ošetření bodného poranění',
        params: [REGION, PART, SIDE, BLEED, STRUCT, TRANSFUSION, COMPLICATIONS, LOSS],
        build: (p, c) => penetratingOperation(p, c, 'stab'),
      },
      {
        key: 'appendectomy', label: 'Laparoskopická apendektomie',
        params: [{ key: 'stage', label: 'Nález', options: [['phlegm', 'zanícené slepé střevo'], ['gangren', 'odumírající slepé střevo'], ['perf', 'prasklé slepé střevo, zánět v břiše']] }, COMPLICATIONS],
        build(p, c) {
          const stage = { phlegm: 'flegmonózní apendix bez perforace', gangren: 'gangrenózní apendix bez perforace', perf: 'perforovaný apendix s lokalizovanou peritonitidou' }[p.stage];
          return {
            urgency: 'Akutní', preDx: c.dx(p.stage === 'perf' ? 'K35.3' : 'K35.8'),
            indication: 'Klinicky a sonograficky akutní apendicitida, bolest v pravém podbřišku, elevace zánětlivých parametrů.',
            procedure: 'Laparoskopická apendektomie', anesthesia: 'Celková', position: 'na zádech', atb: 'Cefuroxim 1,5 g + Metronidazol 500 mg IV',
            technique: 'Kapnoperitoneum Veressovou jehlou, zavedení 3 portů. Apendix vyhledán, mezoapendix přerušen harmonickým skalpelem, báze apendixu ošetřena 2 klipy. Apendix extrahován v extrakčním sáčku.\n\nVýplach pravé jámy kyčelní, kontrola hemostázy, desuflace, sutura portů.',
            findings: `${cap(stage)}${p.stage === 'perf' ? ', hnisavý exsudát v pravé jámě kyčelní odsán' : ''}.`,
            complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: 'do 50 ml', drains: p.stage === 'perf' ? '1× drén v pravé jámě kyčelní' : '', specimen: 'Apendix k histologii',
            transferTo: 'Standardní oddělení', meds: [{ name: 'Paracetamol', dose: '1 g', route: 'IV' }, { name: 'Enoxaparin', dose: '40 mg', route: 'SC' }],
            plan: 'Postupná realimentace, mobilizace týž den, kontrola ran, ATB dle nálezu.',
            summary: sentences(`Provedena laparoskopická apendektomie pro ${stage}.`, complSentence(p), `${c.P} ${c.g('přeložen', 'přeložena')} na standardní oddělení ve stabilizovaném stavu.`),
          };
        },
      },
      {
        key: 'splenectomy', label: 'Laparotomie se splenektomií (trauma)',
        params: [{ key: 'cause', label: 'Příčina', options: [['blunt', 'náraz / úder (tupé poranění)'], ['stab', 'bodnutí'], ['gunshot', 'střelba']] }, TRANSFUSION, COMPLICATIONS, { key: 'loss', label: 'Krevní ztráta', options: [['800', 'cca 800 ml'], ['1500', 'cca 1,5 l'], ['2500', 'cca 2,5 l']] }],
        build(p, c) {
          const cause = { blunt: 'tupém poranění břicha', stab: 'bodném poranění břicha', gunshot: 'střelném poranění břicha' }[p.cause];
          return {
            urgency: 'Neodkladná (emergentní)', preDx: c.dx('S36.0'), preOther: p.cause === 'blunt' ? [] : [c.dx(p.cause === 'stab' ? 'X99' : 'X95')],
            indication: `Hemoperitoneum po ${cause}, FAST pozitivní, hemodynamická nestabilita i přes tekutinovou resuscitaci.`,
            procedure: 'Explorativní laparotomie, splenektomie', anesthesia: 'Celková', position: 'na zádech', atb: 'Cefazolin 2 g IV',
            technique: 'Horní střední laparotomie. V dutině břišní krev a koagula, odsáta. Zdrojem krvácení ruptura sleziny v oblasti hilu, krvácení neovladatelné. Provedena splenektomie s podvazem cév hilu.\n\nRevize dutiny břišní bez dalšího poranění orgánů. Výplach, drén do lůžka sleziny, sutura laparotomie po vrstvách.',
            findings: 'Ruptura sleziny v oblasti hilu, ostatní nitrobřišní orgány bez poranění.',
            complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: `${p.loss} ml`, transfusion: { 2: '2 TU erymasy, 2 TU plazmy', 4: '4 TU erymasy, 4 TU plazmy' }[p.transf] || '', drains: '1× drén v lůžku sleziny', specimen: 'Slezina k histologii',
            transferTo: 'JIP / ICU', meds: [{ name: 'Morfin', dose: '5 mg', route: 'IV' }, { name: 'Enoxaparin', dose: '40 mg', route: 'SC' }],
            plan: 'Monitorace na JIP, kontrola krevního obrazu za 6 hodin, očkování po splenektomii (pneumokok, meningokok, Haemophilus).',
            summary: sentences(`Provedena akutní explorativní laparotomie se splenektomií pro rupturu sleziny po ${cause}.`, complSentence(p), `${c.P} ${c.g('přeložen', 'přeložena')} na JIP.`),
          };
        },
      },
      {
        key: 'osteosynthesis', label: 'Repozice a osteosyntéza zlomeniny',
        params: [BONE_REGION, FRACTURE, SIDE, OPEN, { key: 'implant', label: 'Implantát', options: [['plate', 'destička a šrouby'], ['nail', 'hřeb do kosti'], ['wires', 'dráty'], ['external', 'vnější fixátor (tyče zvenku)']] }, COMPLICATIONS],
        build(p, c) {
          const f = boneOf(p); const where = `${f.gen}${sideText(p)}`; const open = p.open === 'open';
          const implant = { plate: 'úhlově stabilní dlahou a šrouby', nail: 'nitrodřeňovým hřebem', wires: 'Kirschnerovými dráty', external: 'zevním fixátorem' }[p.implant];
          const name = p.implant === 'external' ? 'Stabilizace' : 'Otevřená repozice a osteosyntéza';
          return {
            urgency: open ? 'Neodkladná (emergentní)' : 'Akutní', preDx: c.dx(fractureCode(f, p, c)),
            indication: `${open ? 'Otevřená' : 'Dislokovaná'} zlomenina ${where} nevhodná ke konzervativní léčbě.`,
            procedure: `${name} zlomeniny ${where} ${implant}`, anesthesia: 'Celková', position: 'na zádech', atb: 'Cefazolin 2 g IV',
            technique: [open ? 'Debridement rány a lomné linie, odstranění devitalizovaných tkání a volných úlomků, pulzní laváž.' : 'Turniket. Standardní přístup k místu zlomeniny, šetrná preparace s ochranou nervově-cévních struktur.',
              `Repozice úlomků a dočasná fixace. Definitivní stabilizace ${implant}. Kontrola skiaskopem — postavení a délka implantátu vyhovující.`, 'Výplach, hemostáza, sutura po vrstvách, sterilní krytí.'].join('\n\n'),
            findings: `${open ? 'Otevřená' : 'Zavřená'} zlomenina ${where} s dislokací úlomků.`, complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: 'cca 100 ml', drains: p.implant === 'plate' ? '1× Redon' : '',
            transferTo: 'Standardní oddělení', meds: [{ name: 'Morfin', dose: '5 mg', route: 'SC' }, { name: 'Enoxaparin', dose: '40 mg', route: 'SC' }],
            plan: 'Elevace končetiny, kontrola periferie, kontrolní RTG, rehabilitace dle ortopeda, extrakce stehů za 14 dní.',
            summary: sentences(`Provedena ${name.toLowerCase()} ${open ? 'otevřené ' : ''}zlomeniny ${where} ${implant}.`, complSentence(p), 'Pooperačně periferie bez známek útlaku.'),
          };
        },
      },
      {
        key: 'chestdrain', label: 'Hrudní drenáž',
        params: [{ key: 'kind', label: 'Indikace', options: [['ptx', 'vzduch v hrudníku (pneumotorax)'], ['htx', 'krev v hrudníku (hemotorax)'], ['hptx', 'krev i vzduch v hrudníku']] }, SIDE, COMPLICATIONS],
        build(p, c) {
          const label = { ptx: 'traumatický pneumotorax', htx: 'traumatický hemotorax', hptx: 'traumatický hemopneumotorax' }[p.kind];
          return {
            urgency: 'Neodkladná (emergentní)', preDx: c.dx({ ptx: 'S27.0', htx: 'S27.1', hptx: 'S27.2' }[p.kind]),
            indication: `${cap(label)}${sideText(p)}, dušnost, pokles saturace.`, procedure: `Hrudní drenáž${sideText(p)}`, anesthesia: 'Lokální', position: 'polosed', atb: '',
            technique: 'Po dezinfekci a lokální anestezii incize v 5. mezižebří ve střední axilární čáře, tupá preparace nad horním okrajem žebra, pronik do pleurální dutiny, zavedení hrudního drénu 28 F. Drén fixován stehem, napojen na podtlakovou drenáž.',
            findings: p.kind === 'ptx' ? 'Po zavedení únik vzduchu, rozvinutí plíce.' : 'Po zavedení odtok krve, rozvinutí plíce.',
            complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: p.kind === 'ptx' ? 'minimální' : 'odvedeno cca 400 ml krve', drains: '1× hrudní drén 28 F',
            transferTo: 'JIP / ICU', meds: [{ name: 'Trimekain 1%', dose: '10 ml', route: 'lokálně' }, { name: 'Morfin', dose: '5 mg', route: 'IV' }],
            plan: 'Kontrolní RTG hrudníku, sledování odvodu z drénu, extrakce drénu po rozvinutí plíce a poklesu odvodu.',
            summary: sentences(`Zavedena hrudní drenáž pro ${label}${sideText(p)}.`, complSentence(p, 'Výkon proběhl bez komplikací.'), 'Plíce rozvinuta.'),
          };
        },
      },
      {
        key: 'wound', label: 'Chirurgické ošetření rány',
        params: [REGION, PART, SIDE, CONTAM, BLEED, STRUCT, COMPLICATIONS],
        build: (p, c) => penetratingOperation(p, c, 'wound'),
      },
    ],
    discharge: [
      {
        key: 'postop', label: 'Po operaci (nekomplikovaný průběh)',
        params: [{ key: 'days', label: 'Délka hospitalizace', options: [['1', '1 den'], ['3', '3 dny'], ['5', '5 dní'], ['7', '7 dní']] }, { key: 'course', label: 'Průběh', options: [['ok', 'bez komplikací'], ['compl', 's komplikacemi']] }],
        build(p, c) {
          return {
            course: `${c.P} ${c.g('přijat', 'přijata')} k operačnímu řešení. Výkon proběhl ${p.course === 'ok' ? 'bez komplikací' : 's komplikacemi (doplňte)'}. Pooperační průběh ${p.course === 'ok' ? 'nekomplikovaný' : 'komplikovaný (doplňte)'}, rány se hojí per primam, ${c.g('pacient', 'pacientka')} afebrilní, mobilní, příjem stravy bez obtíží. Hospitalizace trvala ${p.days} ${p.days === '1' ? 'den' : Number(p.days) < 5 ? 'dny' : 'dní'}.`,
            condition: p.course === 'ok' ? 'Zlepšený' : 'Stabilní', status: `Při propuštění ${c.g('pacient', 'pacientka')} kardiopulmonálně kompenzovan${c.g('ý', 'á')}, afebrilní, rány klidné.`,
            regime: 'Šetřící režim, bez zvedání břemen 4 týdny, převazy ran, sprchování povoleno.', followup: 'Kontrola na chirurgické ambulanci za 7 dní, extrakce stehů za 10–14 dní.',
            warning: 'Horečka, zarudnutí nebo výtok z rány, bolest břicha, zvracení — ihned se dostavit na urgentní příjem.',
            disposition: dispoValue('home'), incapacity: 'Ano – vystaveno potvrzení',
          };
        },
      },
      {
        key: 'headinjury', label: 'Po observaci pro poranění hlavy',
        params: [{ key: 'days', label: 'Délka hospitalizace', options: [['1', '1 den'], ['2', '2 dny'], ['3', '3 dny']] }],
        build(p, c) {
          return {
            mainDx: c.dx('S06.0'), reason: 'Poranění hlavy s otřesem mozku, observace neurologického stavu.',
            course: `${c.P} ${c.g('hospitalizován', 'hospitalizována')} k neurologické observaci. Po celou dobu stabilní neurologický nález, bez zvracení a bez poruchy vědomí. CT mozku bez traumatických změn. Postupný ústup bolesti hlavy. Hospitalizace trvala ${p.days} ${p.days === '1' ? 'den' : 'dny'}.`,
            procedures: 'Neprovedeny', tests: 'CT mozku a krční páteře — bez traumatických změn.', condition: 'Zlepšený', status: 'Neurologicky bez deficitu, GCS 15.',
            regime: 'Klidový režim 7 dní, bez alkoholu, bez řízení vozidla 7 dní, omezit práci s obrazovkou.', followup: 'Kontrola u ošetřujícího lékaře za 7 dní.',
            warning: 'Zvracení, zhoršení bolesti hlavy, ospalost, porucha řeči nebo hybnosti — ihned volat 911.',
            disposition: dispoValue('home'), incapacity: 'Ano – vystaveno potvrzení',
          };
        },
      },
      {
        key: 'fracture', label: 'Po ošetření zlomeniny',
        params: [BONE_REGION, FRACTURE, SIDE, { key: 'care', label: 'Léčba', options: [['surgery', 'operace (kov do kosti)'], ['cast', 'sádra bez operace']] }],
        build(p, c) {
          const f = boneOf(p); const where = `${f.gen}${sideText(p)}`;
          return {
            mainDx: c.dx(f.code), reason: `Zlomenina ${where} po úrazu.`,
            course: `${c.P} ${c.g('přijat', 'přijata')} pro zlomeninu ${where}. ${p.care === 'surgery' ? 'Provedena otevřená repozice a osteosyntéza bez komplikací, pooperační průběh nekomplikovaný.' : 'Ošetřeno konzervativně repozicí a sádrovou fixací.'} Periferie bez známek útlaku, bolest zvládnuta analgezií, ${c.g('pacient', 'pacientka')} mobilní.`,
            procedures: p.care === 'surgery' ? `Otevřená repozice a osteosyntéza zlomeniny ${where}.` : 'Zavřená repozice, sádrová fixace.',
            tests: 'RTG po výkonu — postavení úlomků vyhovující.', condition: 'Zlepšený', status: 'Periferie prokrvená, citlivost a hybnost zachována.',
            regime: 'Končetinu nezatěžovat, elevace, fixace 4–6 týdnů, rehabilitace dle ortopeda.', followup: 'Kontrolní RTG a kontrola na ortopedické ambulanci za 7 dní.',
            warning: 'Otok, brnění nebo zblednutí prstů, zhoršení bolesti — ihned na kontrolu.',
            disposition: dispoValue('home'), incapacity: 'Ano – vystaveno potvrzení',
          };
        },
      },
    ],
    sickleave: [
      { key: 'injury', label: 'Po úrazu', params: [{ key: 'work', label: 'Pracovní úraz', options: [['no', 'ne'], ['yes', 'ano']] }], build: (p) => ({ cause: p.work === 'yes' ? 'Pracovní úraz' : 'Úraz', outings: 'Nepovoleny', regime: 'Klidový režim, šetřit poraněnou část těla, bez fyzické zátěže a řízení vozidla.' }) },
      { key: 'postop', label: 'Po operaci', params: [], build: () => ({ cause: 'Nemoc', outings: 'Povoleny', regime: 'Šetřící režim po operaci, bez zvedání břemen nad 5 kg, převazy ran dle doporučení.' }) },
      { key: 'illness', label: 'Akutní onemocnění', params: [], build: () => ({ cause: 'Nemoc', outings: 'Povoleny', regime: 'Klidový režim, dostatek tekutin, léčba dle doporučení lékaře.' }) },
    ],
  };

  // operations that are not an injury (appendicitis, ruptured spleen, chest drain) — in the
  // medical report with a short admission part; the operation preset writes Operační výkon
  const surgeryPreset = (key) => window.EMS_MR_PRESETS.surgery.find((x) => x.key === key);
  const admission = (c, extra) => ({ consciousness: 'Při vědomí', orientation: ['Osobou', 'Místem', 'Časem', 'Situací'], ...extra });
  window.EMS_MR_PRESETS.report.push(
    {
      key: 'appendicitis', label: 'Zánět slepého střeva (operace)', params: [...surgeryPreset('appendectomy').params, DISPO],
      build(p, c) {
        return withOperation(admission(c, {
          admission: 'Samostatný příchod', chief: 'Bolest břicha v pravém podbřišku.',
          hpi: `${c.P} udává bolest břicha trvající od včerejška, zpočátku kolem pupku, nyní v pravém podbřišku, nechutenství, nauzea, teplota do 38 °C.`,
          condition: 'Stabilní', vitals: { bp: '125/80', hr: '96', rr: '18', spo2: '98', temp: '38,1', gcs: '15' },
          local: 'Břicho měkké, palpačně citlivé v pravém podbřišku, McBurneyův bod bolestivý, Blumbergův příznak pozitivní.',
          tests: 'Krevní obraz, CRP, SONO břicha.', results: 'Leukocytóza, elevace CRP, sonograficky ztluštělý nestlačitelný apendix.',
          course: 'Pooperační průběh bez komplikací.', disposition: dispoValue('admit'),
        }), surgeryPreset('appendectomy').build(p, c), c);
      },
    },
    {
      key: 'spleen', label: 'Poranění sleziny (laparotomie)', params: [...surgeryPreset('splenectomy').params, DISPO],
      build(p, c) {
        const cause = { blunt: 'tupém poranění břicha', stab: 'bodném poranění břicha', gunshot: 'střelném poranění břicha' }[p.cause];
        return withOperation(admission(c, {
          admission: 'EMS', chief: `Poranění břicha po ${cause}.`,
          hpi: `${c.P} ${c.g('přivezen', 'přivezena')} posádkou EMS po ${cause}, udává bolest levého podžebří, při přijetí bledost a tachykardie.`,
          condition: 'Nestabilní', vitals: { bp: '88/52', hr: '124', rr: '24', spo2: '95', temp: '36,2', gcs: '15' },
          local: 'Břicho v levém podžebří bolestivé, défense musculaire.', tests: 'FAST, krevní obraz, krevní skupina, CT břicha.',
          results: 'FAST pozitivní, volná tekutina v levém subfreniu, CT prokazuje rupturu sleziny s hemoperitoneem.', course: 'Po operaci a podání krevních derivátů stabilizace oběhu.',
          disposition: dispoValue('icu'),
        }), surgeryPreset('splenectomy').build(p, c), c);
      },
    },
    {
      key: 'chestdrain', label: 'Pneumotorax / hemotorax (hrudní drenáž)', params: [...surgeryPreset('chestdrain').params, DISPO],
      build(p, c) {
        const label = { ptx: 'pneumotorax', htx: 'hemotorax', hptx: 'hemopneumotorax' }[p.kind];
        return withOperation(admission(c, {
          admission: 'EMS', chief: `Dušnost, podezření na ${label}${sideText(p)}.`,
          hpi: `${c.P} ${c.g('přivezen', 'přivezena')} pro náhle vzniklou dušnost a bolest na hrudi po úrazu hrudníku.`,
          condition: 'Nestabilní', vitals: { bp: '118/74', hr: '112', rr: '28', spo2: '88', temp: '36,6', gcs: '15' },
          local: `Oslabené dýchání${sideText(p)}, ${p.kind === 'ptx' ? 'hypersonorní' : 'zkrácený'} poklep.`, tests: 'eFAST, RTG hrudníku.',
          results: `eFAST a RTG potvrzují ${label}${sideText(p)}.`, course: 'Po zavedení drénu ústup dušnosti, zlepšení saturace.', disposition: dispoValue('admit'),
        }), surgeryPreset('chestdrain').build(p, c), c);
      },
    },
  );
  // ---------- krvácení do mozku: tepenné / žilní, povrchové / hloubkové, úraz / bez úrazu ----------
  // trauma or not × surface (between skull and brain) or deep (in the brain) × artery or vein
  const BRAIN_BLEEDS = {
    trauma: {
      surface: {
        arterial: { code: 'S06.4', name: 'epidurální hematom', gen: 'epidurálního hematomu', src: 'z poranění a. meningea media', ct: 'bikonvexní hyperdenzní kolekce mezi lebkou a tvrdou plenou' },
        venous: { code: 'S06.5', name: 'akutní subdurální hematom', gen: 'akutního subdurálního hematomu', src: 'z přetržených přemosťujících žil', ct: 'srpkovitá hyperdenzní kolekce pod tvrdou plenou' },
      },
      deep: {
        arterial: { code: 'S06.3', name: 'traumatický intracerebrální hematom', gen: 'traumatického intracerebrálního hematomu', src: 'z poraněných drobných tepen mozkové tkáně', ct: 'hyperdenzní ložisko v mozkové tkáni s perifokálním edémem' },
        venous: { code: 'S06.3', name: 'kontuzní krvácení do mozkové tkáně', gen: 'kontuzního krvácení', src: 'z poraněných žil mozkové tkáně', ct: 'smíšená kontuzní ložiska s prokrvácením' },
      },
    },
    spont: {
      surface: {
        arterial: { code: 'I60.9', name: 'subarachnoidální krvácení', gen: 'subarachnoidálního krvácení', src: 'z ruptury aneuryzmatu mozkové tepny', ct: 'krev v bazálních cisternách a mozkových rýhách', aneurysm: true },
        venous: { code: 'I62.0', name: 'neúrazový subdurální hematom', gen: 'subdurálního hematomu', src: 'z přemosťujících žil', ct: 'srpkovitá kolekce pod tvrdou plenou' },
      },
      deep: {
        arterial: { code: 'I61.0', name: 'intracerebrální (nitromozkové) krvácení', gen: 'intracerebrálního hematomu', src: 'z drobných perforujících tepen při vysokém krevním tlaku', ct: 'hyperdenzní ložisko v oblasti bazálních ganglií', hypertension: true },
        venous: { code: 'I61.9', name: 'žilní nitromozkové krvácení', gen: 'žilního nitromozkového krvácení', src: 'při trombóze nitrolebních žilních splavů', ct: 'ložiskové prokrvácení mozkové tkáně, trombóza žilního splavu', thrombosis: true },
      },
    },
  };
  const BB_CAUSE = { key: 'cause', label: 'Příčina', options: [['trauma', 'úraz hlavy'], ['spont', 'bez úrazu (mozková příhoda)']] };
  const BB_MECH = { key: 'mech', label: 'Jak se to stalo', options: [['fall', 'pád'], ['traffic', 'dopravní nehoda'], ['assault', 'napadení / úder do hlavy']], showIf: (p) => p.cause === 'trauma' };
  const BB_VESSEL = { key: 'vessel', label: 'Co krvácí', options: [['arterial', 'tepna – rychle se zhoršuje'], ['venous', 'žíla – zhoršuje se pomaleji']] };
  const BB_DEPTH = { key: 'depth', label: 'Kde', options: [['surface', 'povrchově – mezi lebkou a mozkem'], ['deep', 'hluboko – přímo v mozkové tkáni']] };
  const BB_SIZE = { key: 'size', label: 'Velikost', options: [['small', 'malé – mozek neutlačuje'], ['medium', 'střední – mírně utlačuje okolí'], ['large', 'velké – utlačuje mozek, posouvá ho do strany']] };
  const BB_PUPILS = { key: 'pupils', label: 'Zornice', options: [['equal', 'stejně velké, reagují na světlo'], ['dilated', 'jedna rozšířená, nereaguje']] };
  const BB_ANTICOAG = { key: 'anticoag', label: 'Léky na ředění krve', options: [['no', 'ne'], ['yes', 'ano']] };
  const sideAdj = (side, fem) => (side === 'l' ? (fem ? 'levostranná' : 'levostranný') : side === 'r' ? (fem ? 'pravostranná' : 'pravostranný') : '');
  const otherSide = (side) => (side === 'l' ? 'r' : side === 'r' ? 'l' : '');
  // a closed head/trunk injury: the "neotevřená rána" 5th character when the code has one
  const closedCode = (code, c) => (c.has(`${code}0`) ? `${code}0` : code);

  function brainBleed(p) {
    const b = BRAIN_BLEEDS[p.cause === 'spont' ? 'spont' : 'trauma'][p.depth === 'deep' ? 'deep' : 'surface'][p.vessel === 'venous' ? 'venous' : 'arterial'];
    const herniation = p.size === 'large' || p.pupils === 'dilated';
    const surgery = herniation || b.aneurysm || (p.depth !== 'deep' && p.vessel === 'arterial' && p.size !== 'small') || (p.depth !== 'deep' && p.size === 'medium' && p.cause === 'trauma');
    return { b, herniation, surgery };
  }

  function brainBleedReport(p, c) {
    const { b, herniation, surgery } = brainBleed(p);
    const trauma = p.cause !== 'spont';
    const side = sideAdj(p.side, false); const opposite = otherSide(p.side);
    const air = airwayParts(p);
    const mech = { fall: 'pádu', traffic: 'dopravní nehodě', assault: 'napadení s úderem do hlavy' }[p.mech] || 'úrazu hlavy';
    const dispo = p.dispo && p.dispo !== 'auto' ? p.dispo : herniation || surgery || intubated(p) || p.size !== 'small' ? 'icu' : 'admit';
    const vitals = herniation ? { bp: '185/95', hr: '52', rr: '10', spo2: '93', temp: '36,6' } : b.hypertension ? { bp: '205/110', hr: '88', rr: '18', spo2: '96', temp: '36,7' } : { bp: '150/90', hr: '84', rr: '16', spo2: '97', temp: '36,6' };
    if (intubated(p)) Object.assign(vitals, { rr: '14 (UPV)', spo2: '98 (UPV)' });
    const hemiparesis = (p.size !== 'small' || p.depth === 'deep') && opposite ? `${sideAdj(opposite, true)} hemiparéza` : (p.size !== 'small' || p.depth === 'deep') ? 'hemiparéza' : '';
    const sizeText = p.size === 'large' ? ' s útlakem mozku a přesunem středočarových struktur o 8 mm' : p.size === 'medium' ? ' s mírným útlakem okolní mozkové tkáně' : ' bez útlaku mozku a bez přesunu středočarových struktur';
    const extDx = trauma ? { fall: 'W19', traffic: 'V89.2', assault: 'Y04' }[p.mech] : '';
    const hpi = trauma
      ? sentences(`${c.P} ${c.g('přivezen', 'přivezena')} posádkou EMS po ${mech}.`,
        p.depth !== 'deep' && p.vessel === 'arterial' ? `Po úrazu krátce při vědomí (lucidní interval), poté rychlé zhoršení vědomí.` : p.vessel === 'venous' ? 'Stav se po úrazu postupně zhoršoval, narůstající bolest hlavy a ospalost.' : 'Od úrazu bolest hlavy, nauzea a zvracení.',
        p.anticoag === 'yes' ? 'Dlouhodobě užívá antikoagulancia.' : '', arrivalSentence(p, c))
      : sentences(b.aneurysm ? `${c.P} ${c.g('přivezen', 'přivezena')} pro náhle vzniklou, nejhorší bolest hlavy v životě, nauzeu a zvracení.`
        : b.thrombosis ? `${c.P} ${c.g('přivezen', 'přivezena')} pro několik dní narůstající bolest hlavy, nyní s epileptickým záchvatem.`
          : `${c.P} ${c.g('přivezen', 'přivezena')} pro náhle vzniklou slabost končetin${opposite ? ` ${opposite === 'l' ? 'vlevo' : 'vpravo'}` : ''} a poruchu řeči.`,
      b.hypertension ? 'V anamnéze neléčená hypertenze.' : '', p.anticoag === 'yes' ? 'Dlouhodobě užívá antikoagulancia.' : '', arrivalSentence(p, c));
    const tests = ['CT mozku', trauma ? 'CT krční páteře' : '', !trauma && p.vessel === 'arterial' ? 'CT angiografie mozkových tepen' : '', b.thrombosis ? 'CT venografie' : '', 'krevní obraz, krevní skupina a koagulace (INR)'].filter(Boolean);
    const meds = [...air.meds,
      ...(trauma ? [{ name: 'Kyselina tranexamová', dose: '1 g', route: 'IV' }] : []),
      ...(herniation ? [{ name: 'Manitol 20%', dose: '250 ml', route: 'IV' }] : []),
      ...(b.hypertension ? [{ name: 'Urapidil', dose: '25 mg', route: 'IV' }] : []),
      ...(b.aneurysm ? [{ name: 'Nimodipin', dose: '60 mg', route: 'PO' }] : []),
      ...(b.thrombosis ? [{ name: 'Enoxaparin', dose: '80 mg', route: 'SC' }] : []),
      ...(p.anticoag === 'yes' && !b.thrombosis ? [{ name: 'Koncentrát protrombinového komplexu', dose: '2000 IU', route: 'IV' }, { name: 'Vitamin K', dose: '10 mg', route: 'IV' }] : []),
      { name: 'Levetiracetam', dose: '1000 mg', route: 'IV' }, intubated(p) ? { name: 'Fentanyl', dose: '100 µg', route: 'IV' } : { name: 'Paracetamol', dose: '1 g', route: 'IV' }];
    const otherDx = [herniation ? 'G93.5' : '', b.hypertension ? 'I10' : '', b.thrombosis ? 'I67.6' : '', p.anticoag === 'yes' ? 'Z92.1' : '', extDx].filter(Boolean).map((code) => c.dx(code));
    return {
      admission: 'EMS', chief: trauma ? `Porucha vědomí po ${mech}, ${b.name}.` : b.aneurysm ? 'Náhle vzniklá prudká bolest hlavy.' : `Náhle vzniklá porucha hybnosti a řeči, ${b.name}.`,
      hpi,
      condition: herniation || intubated(p) || p.gcs === '10' ? 'Kritický' : p.size === 'medium' || p.gcs === '13' ? 'Nestabilní' : 'Stabilní',
      consciousness: consciousnessOf(p.gcs), orientation: orientationOf(p.gcs), vitals: { ...vitals, gcs: gcsValue(p.gcs) },
      local: trauma ? `Na hlavě${side ? ` ${p.side === 'l' ? 'vlevo' : 'vpravo'}` : ''} podkožní hematom a otok, bez otevřeného poranění, bez likvorey.` : 'Na hlavě bez známek poranění.',
      neuro: sentences(p.pupils === 'dilated' ? `Anizokorie – zornice ${p.side === 'r' ? 'vpravo' : p.side === 'l' ? 'vlevo' : 'na straně krvácení'} rozšířená, fotoreakce nevýbavná.` : 'Zornice izokorické, fotoreakce výbavná.',
        hemiparesis ? `${cap(hemiparesis)}.` : 'Bez lateralizace.', b.aneurysm ? 'Meningeální příznaky pozitivní (opozice šíje).' : '', intubated(p) ? 'Hodnocení limitováno sedací.' : ''),
      tests: `${tests.join(', ')}.`,
      results: sentences(`CT mozku prokazuje ${b.name}${side ? ` ${p.side === 'l' ? 'vlevo' : 'vpravo'}` : ''} – ${b.ct}${sizeText}.`, `Krvácení ${b.src}.`,
        b.aneurysm ? 'CT angiografie prokazuje aneuryzma mozkové tepny.' : '', b.thrombosis ? 'CT venografie prokazuje trombózu žilního splavu.' : '', trauma ? 'Krční páteř bez traumatických změn.' : ''),
      mainDx: c.dx(trauma ? closedCode(b.code, c) : b.code), otherDx,
      procedures: sentences(air.proc, 'Elevace hlavy o 30°, monitorace vědomí a zornic po 1 hodině.', herniation ? 'Osmoterapie manitolem pro známky nitrolebního útlaku.' : '',
        b.hypertension ? 'Snižování krevního tlaku (cíl systolický tlak pod 140 mmHg).' : '', p.anticoag === 'yes' && !b.thrombosis ? 'Antagonizace antikoagulační léčby (koncentrát protrombinového komplexu, vitamin K).' : '',
        b.thrombosis ? 'Zahájena antikoagulační léčba nízkomolekulárním heparinem.' : '',
        surgery ? `Neurochirurgické konzilium – indikována akutní ${b.aneurysm ? 'neurochirurgická léčba aneuryzmatu' : 'kraniotomie s evakuací hematomu'}.` : 'Neurochirurgické konzilium – konzervativní postup, kontrolní CT mozku za 6 hodin.'),
      meds, anesthesia: intubated(p) ? 'Celková' : 'Neprovedena',
      course: surgery ? 'Před operací oběhově stabilizován, bez dalšího zhoršení vědomí.'.replace('stabilizován', c.g('stabilizován', 'stabilizována')) : 'Během observace stabilní neurologický nález, kontrolní CT bez progrese krvácení.',
      plan: surgery ? 'Akutní neurochirurgický výkon, poté monitorace na JIP, kontrolní CT mozku za 24 hodin.' : `Neurologická observace${dispo === 'icu' ? ' na JIP' : ''}, kontrolní CT mozku za 6–24 hodin, kontrola krevního tlaku a koagulace.`,
      outcome: surgery ? c.g('Předán', 'Předána') + ' k akutní operaci' : c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(dispo),
      summary: sentences(`${c.P} ${c.g('přijat', 'přijata')} pro ${b.name}${side ? ` ${p.side === 'l' ? 'vlevo' : 'vpravo'}` : ''} (${p.vessel === 'venous' ? 'žilní' : 'tepenné'} krvácení ${b.src})${trauma ? ` po ${mech}` : ''}.`,
        herniation ? 'Při přijetí známky nitrolebního útlaku.' : '', intubated(p) ? 'Zajištěny dýchací cesty.' : '',
        surgery ? 'Indikována akutní operační revize.' : 'Zvolen konzervativní postup s neurologickou observací.', dispoSentence(dispo, c)),
      advice: dispo === 'home' ? homeAdvice('Klidový režim, bez alkoholu a řízení vozidla. Při bolesti hlavy, zvracení, ospalosti, slabosti končetin nebo poruše řeči volejte ihned 911.') : 'Další doporučení budou součástí propouštěcí zprávy.',
    };
  }

  function brainBleedOperation(p, c) {
    const { b } = brainBleed(p);
    const trauma = p.cause !== 'spont';
    const where = p.side === 'l' ? 'levostranná' : p.side === 'r' ? 'pravostranná' : '';
    const large = p.size === 'large';
    const deep = p.depth === 'deep';
    const technique = b.aneurysm
      ? ['Zavedení zevní komorové drenáže pro hydrocefalus.', `${cap(where ? `${where} ` : '')}pterionální kraniotomie, mikrochirurgická preparace, nalezeno rupturované aneuryzma mozkové tepny, aneuryzma zaklipováno, kontrola průchodnosti nosné tepny.`, 'Sutura tvrdé pleny, reimplantace kostní ploténky, sutura rány po vrstvách.']
      : [`${cap(where ? `${where} ` : '')}${large ? 'dekompresivní kraniektomie' : 'kraniotomie'} v místě krvácení.`,
        deep ? `Kortikotomie, evakuace ${b.gen}, ošetření zdroje krvácení (${b.src.replace(/^z |^při /, '')}), hemostáza bipolární koagulací.`
          : `${p.vessel === 'arterial' ? 'Pod lebkou koagula s aktivním tepenným krvácením' : 'Po otevření tvrdé pleny koagula, pomalé žilní krvácení'}, evakuace ${b.gen}, ${p.vessel === 'arterial' ? 'koagulace a podvaz krvácející tepny' : 'hemostáza přemosťujících žil'}.`,
        large ? 'Pro edém mozku kostní ploténka nereimplantována (uložena), plastika tvrdé pleny.' : 'Sutura tvrdé pleny, reimplantace kostní ploténky.', 'Subgaleální drén, sutura rány po vrstvách, sterilní krytí.'];
    return {
      urgency: large || p.pupils === 'dilated' ? 'Neodkladná (emergentní)' : 'Akutní',
      preDx: c.dx(trauma ? closedCode(b.code, c) : b.code), preOther: [large || p.pupils === 'dilated' ? 'G93.5' : '', b.hypertension ? 'I10' : ''].filter(Boolean).map((code) => c.dx(code)),
      indication: sentences(`${cap(b.name)}${p.size === 'large' ? ' s útlakem mozku' : ''}.`, p.pupils === 'dilated' ? 'Anizokorie – hrozící herniace mozku.' : '', 'Indikován akutní neurochirurgický výkon.'),
      procedure: b.aneurysm ? 'Kraniotomie a zaklipování aneuryzmatu, zevní komorová drenáž' : `${large ? 'Dekompresivní kraniektomie' : 'Kraniotomie'} s evakuací ${b.gen}`,
      anesthesia: 'Celková', position: 'na zádech, hlava ve fixaci', atb: 'Cefazolin 2 g IV',
      technique: technique.join('\n\n'),
      findings: `${cap(b.name)}${p.side === 'l' ? ' vlevo' : p.side === 'r' ? ' vpravo' : ''}, krvácení ${b.src}.`,
      complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: p.loss ? `${p.loss} ml` : 'minimální', transfusion: { 2: '2 TU erymasy, 2 TU plazmy', 4: '4 TU erymasy, 4 TU plazmy' }[p.transf] || '',
      drains: b.aneurysm ? '1× zevní komorová drenáž, 1× subgaleální drén' : '1× subgaleální drén', specimen: '', transferTo: 'JIP / ICU',
      meds: [{ name: 'Fentanyl', dose: '100 µg', route: 'IV' }, { name: 'Levetiracetam', dose: '1000 mg', route: 'IV' }],
      plan: sentences('Analgosedace, monitorace nitrolebního tlaku a neurologického stavu na JIP.', 'Kontrolní CT mozku za 24 hodin.', large ? 'Reimplantace kostní ploténky za 6–12 týdnů.' : '', b.aneurysm ? 'Nimodipin, prevence vazospazmů, péče o komorovou drenáž.' : ''),
      summary: sentences(`Provedena ${b.aneurysm ? 'kraniotomie se zaklipováním aneuryzmatu' : `${large ? 'dekompresivní kraniektomie' : 'kraniotomie'} s evakuací ${b.gen}`}.`, complSentence(p), `${c.P} ${c.g('předán', 'předána')} na JIP.`),
    };
  }

  // ---------- vnitřní krvácení bez rány (tupé poranění): orgán, nebo jen tepna / žíla ----------
  const INTERNAL_AREAS = {
    abdomen: { label: 'břicho', gen: 'břicha', loc: 'v dutině břišní', sources: [
      { key: 'spleen', kind: 'organ', label: 'slezina', name: 'sleziny', code: 'S36.0' },
      { key: 'liver', kind: 'organ', label: 'játra', name: 'jater', code: 'S36.1' },
      { key: 'kidney', kind: 'organ', label: 'ledvina', name: 'ledviny', code: 'S37.0' },
      { key: 'art', kind: 'artery', label: 'tepna – střevní závěs (mezenterium)', name: 'větve a. mesenterica superior', code: 'S35.2' },
      { key: 'vein', kind: 'vein', label: 'žíla – velká břišní žíla (slezinná / portální)', name: 'v. lienalis', code: 'S35.3' },
    ] },
    chest: { label: 'hrudník', gen: 'hrudníku', loc: 'v hrudní dutině', side: true, sources: [
      { key: 'lung', kind: 'organ', label: 'plíce (krev v pohrudnici – hemotorax)', name: 'plíce s hemotoraxem', code: 'S27.1' },
      { key: 'art', kind: 'artery', label: 'tepna – mezižeberní', name: 'a. intercostalis', code: 'S25.5' },
      { key: 'vein', kind: 'vein', label: 'žíla – hrudní (v. azygos)', name: 'v. azygos', code: 'S25.8' },
    ] },
    pelvis: { label: 'pánev', gen: 'pánve', loc: 'v pánvi (retroperitoneálně)', side: true, sources: [
      { key: 'art', kind: 'artery', label: 'tepna – pánevní (a. iliaca interna)', name: 'větve a. iliaca interna', code: 'S35.5' },
      { key: 'vein', kind: 'vein', label: 'žíla – pánevní žilní pleteně', name: 'pánevních žilních plexů', code: 'S35.5' },
    ] },
    thigh: { label: 'stehno', gen: 'stehna', loc: 've stehně', side: true, limb: true, sources: [
      { key: 'art', kind: 'artery', label: 'tepna – stehenní (a. femoralis)', name: 'a. femoralis', code: 'S75.0' },
      { key: 'vein', kind: 'vein', label: 'žíla – stehenní (v. femoralis)', name: 'v. femoralis', code: 'S75.1' },
      { key: 'muscle', kind: 'muscle', label: 'svaly – velká modřina ve svalu', name: 'svalů stehna', code: 'S70.1' },
    ] },
    arm: { label: 'paže / rameno', gen: 'paže', loc: 'v paži', side: true, limb: true, sources: [
      { key: 'art', kind: 'artery', label: 'tepna – pažní (a. brachialis)', name: 'a. brachialis', code: 'S45.1' },
      { key: 'vein', kind: 'vein', label: 'žíla – pažní / podpažní', name: 'v. brachialis', code: 'S45.2' },
      { key: 'muscle', kind: 'muscle', label: 'svaly – velká modřina ve svalu', name: 'svalů paže', code: 'S40.0' },
    ] },
  };
  const IB_MECH = { key: 'mech', label: 'Jak se to stalo', options: [['traffic', 'dopravní nehoda'], ['fall', 'pád z výšky'], ['assault', 'napadení – úder, kop'], ['crush', 'přimáčknutí / zavalení']] };
  const IB_AREA = { key: 'area', label: 'Kde krvácí', options: Object.entries(INTERNAL_AREAS).map(([key, a]) => [key, a.label]) };
  const IB_SIDE = { ...SIDE, showIf: (p) => Boolean(INTERNAL_AREAS[p.area]?.side) };
  const IB_SOURCE = { key: 'source', label: 'Co krvácí', options: (p) => (INTERNAL_AREAS[p.area] || INTERNAL_AREAS.abdomen).sources.map((s) => [s.key, s.label]) };
  const IB_PELVFX = { key: 'pelvfx', label: 'Zlomenina pánve', options: [['no', 'ne'], ['yes', 'ano – pánev je nestabilní']], showIf: (p) => p.area === 'pelvis' };
  const IB_GRADE = { key: 'grade', label: 'Rozsah krvácení', options: [['small', 'malé – tlak a tep v pořádku'], ['moderate', 'střední – rychlý tep, nižší tlak'], ['massive', 'masivní – pacient v šoku']] };
  const IB_MANAGE = { key: 'manage', label: 'Ošetření bez operace', options: [['observe', 'sledování (konzervativně)'], ['embolize', 'embolizace – uzavření cévy katetrem']], showIf: (p) => !operated(p) };

  function internalOf(p) {
    const area = INTERNAL_AREAS[p.area] || INTERNAL_AREAS.abdomen;
    const source = area.sources.find((s) => s.key === p.source) || area.sources[0];
    return { area, source };
  }
  const internalShock = (p) => ({ ...p, bleed: p.grade === 'massive' ? 'massive' : 'none', circ: p.grade === 'moderate' ? 'unstable' : 'stable' });

  function internalReport(p, c) {
    const { area, source } = internalOf(p);
    const sideWord = area.side && p.side ? (p.side === 'l' ? ' vlevo' : ' vpravo') : '';
    const where = `${area.gen}${sideWord}`;
    const shock = internalShock(p); const air = airwayParts(p);
    const mech = { traffic: 'dopravní nehodě', fall: 'pádu z výšky', assault: 'napadení (údery, kopy)', crush: 'přimáčknutí' }[p.mech] || 'úrazu';
    const vessel = source.kind === 'artery' || source.kind === 'vein';
    const bleedWord = source.kind === 'artery' ? 'tepenné' : source.kind === 'vein' ? 'žilní' : source.kind === 'muscle' ? 'svalové' : '';
    const what = vessel ? `poranění ${source.name}` : source.kind === 'muscle' ? `rozsáhlý hematom ${source.name}` : source.key === 'lung' ? 'úrazový hemotorax' : `poranění ${source.name}`;
    const dispo = p.dispo && p.dispo !== 'auto' ? p.dispo : p.grade === 'massive' || intubated(p) ? 'icu' : p.grade === 'moderate' || source.kind !== 'muscle' ? 'admit' : 'home';
    const local = sentences(`V oblasti ${where} kůže bez porušení, ${p.mech === 'traffic' && ['abdomen', 'chest'].includes(p.area) ? 'otisk bezpečnostního pásu a ' : ''}podkožní hematom, palpační bolestivost.`,
      p.area === 'abdomen' ? (p.grade === 'small' ? 'Břicho měkké, citlivé v místě poranění.' : 'Břicho napjaté, difuzně bolestivé, défense musculaire.') : '',
      p.area === 'chest' ? 'Oslabené dýchání a zkrácený poklep na straně poranění.' : '',
      p.area === 'pelvis' ? (p.pelvfx === 'yes' ? 'Pánev při kompresi nestabilní (vyšetřeno jednou, neopakovat).' : 'Pánev při kompresi stabilní, bolestivá.') : '',
      area.limb ? `Objemný napjatý otok ${area.gen}${source.kind === 'artery' ? ', periferie chladná a bledá, distální pulzace oslabené' : ', periferie prokrvená, distální pulzace hmatné'}.` : '');
    const tests = [p.area === 'abdomen' ? 'FAST, CT břicha a pánve s kontrastem' : p.area === 'chest' ? 'eFAST, RTG hrudníku, CT hrudníku s kontrastem' : p.area === 'pelvis' ? 'RTG pánve, CT pánve s kontrastem' : source.kind === 'artery' ? 'CT angiografie' : source.kind === 'vein' ? 'duplexní sonografie žil' : 'sonografie měkkých tkání',
      'krevní obraz, krevní skupina, koagulace, laktát'];
    const results = sentences(
      source.kind === 'organ' && source.key !== 'lung' ? `FAST pozitivní, CT prokazuje poranění ${source.name} s krvácením ${area.loc}${p.grade === 'small' ? ' bez aktivní extravazace' : ' s aktivní extravazací kontrastní látky'}.` : '',
      source.key === 'lung' ? `eFAST a RTG prokazují hemotorax${sideWord}, CT kontuzi plíce.` : '',
      source.kind === 'artery' ? `${area.limb ? 'CT angiografie' : 'CT s kontrastem'} prokazuje poranění ${source.name} s extravazací kontrastní látky – aktivní tepenné krvácení ${area.loc}.` : '',
      source.kind === 'vein' ? (area.limb ? `Duplexní sonografie prokazuje hematom ${area.loc} z poranění ${source.name}, tepny bez poranění – žilní krvácení.` : `CT prokazuje hematom ${area.loc} z poranění ${source.name}, v tepenné fázi bez extravazace – žilní krvácení.`) : '',
      source.kind === 'muscle' ? `Sonograficky rozsáhlý hematom ${source.name}, bez poranění velkých cév.` : '',
      p.pelvfx === 'yes' && p.area === 'pelvis' ? 'Nestabilní zlomenina pánevního kruhu.' : '', 'Bez zevního poranění kůže.',
      p.grade === 'small' ? '' : `Hemoglobin ${p.grade === 'massive' ? '68' : '94'} g/l.`);
    const extDx = { traffic: 'V89.2', fall: 'W17', assault: 'Y04', crush: 'W23' }[p.mech];
    const otherDx = [p.area === 'pelvis' && p.pelvfx === 'yes' ? closedCode('S32.8', c) : '', p.grade === 'massive' ? 'R57.1' : '', p.grade !== 'small' ? 'D62' : '', extDx].filter(Boolean).map((code) => c.dx(code));
    const embolize = !operated(p) && p.manage === 'embolize';
    const meds = [...air.meds, shock.bleed === 'massive' || shock.circ === 'unstable' ? { name: 'Ketamin', dose: '25 mg', route: 'IV' } : { name: 'Fentanyl', dose: '100 µg', route: 'IV' },
      ...bleedMeds({ bleed: p.grade === 'massive' ? 'massive' : p.grade === 'moderate' ? 'arterial' : 'none' })];
    const field = sentences(p.area === 'pelvis' && p.pelvfx === 'yes' ? 'Na místě naložen pánevní pás.' : '', area.limb && source.kind !== 'muscle' ? 'Na místě komprese a imobilizace končetiny.' : '');
    return {
      admission: 'EMS', chief: `Tupé poranění ${where} po ${mech}, bez zevní rány, ${bleedWord ? `${bleedWord} ` : ''}vnitřní krvácení.`,
      hpi: sentences(`${c.P} ${c.g('přivezen', 'přivezena')} posádkou EMS po ${mech}.`, `Na těle bez otevřeného poranění, udává bolest ${where}.`,
        p.grade === 'small' ? '' : `Během transportu narůstající bledost, opocení a tachykardie.`, field, arrivalSentence(p, c)),
      condition: p.grade === 'massive' || intubated(p) ? 'Kritický' : p.grade === 'moderate' ? 'Nestabilní' : 'Stabilní',
      consciousness: consciousnessOf(p.gcs), orientation: orientationOf(p.gcs), vitals: vitalsOf(shock), local,
      neuro: area.limb ? `${source.kind === 'artery' ? 'Porucha citlivosti prstů, prokrvení periferie snížené.' : 'Citlivost a hybnost prstů zachována.'}` : 'Bez neurologického deficitu.',
      tests: `${tests.join(', ')}.`, results,
      mainDx: c.dx(closedCode(source.code, c)), otherDx,
      procedures: sentences(air.proc, p.grade !== 'small' ? 'Zajištění dvou periferních žilních vstupů, tekutinová resuscitace, permisivní hypotenze.' : 'Zajištění žilního vstupu, monitorace vitálních funkcí.',
        p.grade === 'massive' ? 'Aktivován protokol masivní transfuze.' : '', p.area === 'pelvis' && p.pelvfx === 'yes' ? 'Pánevní pás ponechán do definitivní stabilizace.' : '',
        source.key === 'lung' ? `Zavedena hrudní drenáž 28 F${sideWord}, odvedeno ${p.grade === 'massive' ? '1500' : p.grade === 'moderate' ? '800' : '300'} ml krve.` : '',
        area.limb && source.kind !== 'artery' ? 'Komprese, elevace a chlazení končetiny, sledování napětí svalových kompartmentů.' : '',
        operated(p) ? 'Indikována akutní operace – viz operační protokol.' : embolize ? `Angiografie s embolizací zdroje krvácení (${source.name}) – krvácení zastaveno.` : 'Konzervativní postup – klid na lůžku, sériové kontroly krevního obrazu a sonografie.'),
      meds, anesthesia: intubated(p) ? 'Celková' : embolize ? 'Lokální' : 'Neprovedena',
      course: p.grade === 'massive' ? 'Po resuscitaci a podání krevních derivátů částečná stabilizace oběhu.' : embolize ? 'Po embolizaci stabilizace oběhu, bez známek pokračujícího krvácení.' : 'Během observace oběhově stabilní, hemoglobin bez dalšího poklesu.',
      plan: embolize ? 'Monitorace na lůžku intenzivní péče, kontrola krevního obrazu za 6 a 12 hodin, kontrola místa vpichu.'
        : `Klid na lůžku, kontrola krevního obrazu za 6 a 12 hodin, kontrolní ${p.area === 'chest' ? 'RTG hrudníku' : 'sonografie'}. Při poklesu hemoglobinu nebo oběhové nestabilitě operační revize.`,
      outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(dispo),
      summary: sentences(`${c.P} ${c.g('přijat', 'přijata')} pro tupé poranění ${where} po ${mech} bez zevní rány – ${what}${bleedWord ? ` (${bleedWord} krvácení)` : ''}.`,
        p.grade === 'massive' ? 'Při přijetí v hemoragickém šoku, provedena resuscitace a podány krevní deriváty.' : p.grade === 'moderate' ? 'Při přijetí známky hypovolemie, provedena tekutinová resuscitace.' : '',
        operated(p) ? 'Indikována akutní operační revize.' : embolize ? 'Zdroj krvácení embolizován.' : 'Zvolen konzervativní postup s observací.', dispoSentence(dispo, c)),
      advice: dispo === 'home' ? homeAdvice('Klidový režim, chlazení, bez fyzické zátěže 2 týdny. Při závrati, slabosti, bledosti nebo narůstající bolesti volejte ihned 911.')
        : p.source === 'spleen' && !operated(p) ? 'Po propuštění vyhýbat se fyzické zátěži a kontaktním sportům 6 týdnů. Další doporučení budou součástí propouštěcí zprávy.' : 'Další doporučení budou součástí propouštěcí zprávy.',
    };
  }

  const INTERNAL_OPS = {
    abdomen: { spleen: OPERATIONS.spleen, liver: OPERATIONS.liver, kidney: OPERATIONS.kidney,
      art: 'Krvácení z větve a. mesenterica superior v mezenteriu, cíleně podvázáno, kontrola vitality střeva – střevo prokrvené.', vein: 'Poranění v. lienalis, provedena laterální sutura žíly, hemostáza.' },
    chest: { lung: 'Evakuace hemotoraxu, nalezena lacerace plicního parenchymu, sutura plíce.', art: 'Krvácení z a. intercostalis, podvaz tepny proximálně i distálně.', vein: 'Poranění v. azygos, laterální sutura žíly.' },
    pelvis: { art: 'Preperitoneální tamponáda pánve, krvácení z větví a. iliaca interna ošetřeno podvazem.', vein: 'Preperitoneální tamponáda pánve pro krvácení z pánevních žilních plexů.' },
    thigh: { art: 'Preparace a. femoralis, nalezena intimální ruptura s trombózou, resekce a rekonstrukce interpozicí štěpu z v. saphena magna. Po uvolnění svorek obnovena pulzace distálně.', vein: 'Preparace v. femoralis, laterální sutura žilní stěny.', muscle: 'Evakuace rozsáhlého intramuskulárního hematomu, hemostáza, pro napětí kompartmentu fasciotomie.' },
    arm: { art: 'Preparace a. brachialis, rekonstrukce interpozicí žilního štěpu. Po uvolnění svorek obnovena pulzace a. radialis.', vein: 'Preparace v. brachialis, laterální sutura žilní stěny.', muscle: 'Evakuace rozsáhlého hematomu paže, hemostáza.' },
  };

  function internalOperation(p, c) {
    const { area, source } = internalOf(p);
    const sideWord = area.side && p.side ? (p.side === 'l' ? ' vlevo' : ' vpravo') : '';
    const opening = { abdomen: 'Střední laparotomie, v dutině břišní krev a koagula, odsáta, systematická revize dutiny břišní.', chest: `Anterolaterální torakotomie${sideWord}, evakuace krve a koagul z hrudní dutiny.`,
      pelvis: `${p.pelvfx === 'yes' ? 'Stabilizace pánve zevním fixátorem. ' : ''}Dolní střední incize, otevření preperitoneálního prostoru.`, thigh: `Podélná incize na stehně${sideWord}, revize hematomu.`, arm: `Podélná incize na paži${sideWord}, revize hematomu.` }[p.area] || '';
    const heavy = p.grade === 'massive';
    const procedure = { abdomen: 'Laparotomie', chest: 'Torakotomie', pelvis: 'Preperitoneální tamponáda pánve', thigh: 'Revize stehna', arm: 'Revize paže' }[p.area] || 'Revize';
    return {
      urgency: heavy ? 'Neodkladná (emergentní)' : 'Akutní',
      preDx: c.dx(closedCode(source.code, c)), preOther: [p.area === 'pelvis' && p.pelvfx === 'yes' ? closedCode('S32.8', c) : '', heavy ? 'R57.1' : ''].filter(Boolean).map((code) => c.dx(code)),
      indication: sentences(`Vnitřní krvácení po tupém poranění ${area.gen}${sideWord} – poranění ${source.name}.`, heavy ? 'Hemoragický šok neodpovídající na resuscitaci.' : 'Pokračující krvácení s poklesem hemoglobinu.', 'Indikována akutní operační revize.'),
      procedure: `${procedure} s ošetřením zdroje krvácení (${source.name})`,
      anesthesia: 'Celková', position: p.area === 'chest' ? 'na boku' : 'na zádech', atb: 'Cefazolin 2 g IV',
      technique: [opening, (INTERNAL_OPS[p.area] || {})[source.key] || `Ošetření zdroje krvácení (${source.name}).`, `Kontrola hemostázy, výplach. ${p.area === 'abdomen' ? 'Drén do dutiny břišní, sutura laparotomie po vrstvách' : p.area === 'chest' ? 'Hrudní drén 28 F, sutura torakotomie po vrstvách' : 'Drén, sutura rány po vrstvách'}, sterilní krytí.`].filter(Boolean).join('\n\n'),
      findings: `Poranění ${source.name}${source.kind === 'artery' ? ' s aktivním tepenným krvácením' : source.kind === 'vein' ? ' s žilním krvácením' : ''}, bez zevní rány.`,
      complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: p.loss ? `${p.loss} ml` : 'minimální', transfusion: { 2: '2 TU erymasy, 2 TU plazmy', 4: '4 TU erymasy, 4 TU plazmy' }[p.transf] || '',
      drains: p.area === 'chest' ? '1× hrudní drén 28 F' : p.area === 'abdomen' ? '1× drén v dutině břišní' : '1× Redon', specimen: source.key === 'spleen' ? 'Slezina k histologickému vyšetření' : '',
      transferTo: heavy || ['abdomen', 'chest', 'pelvis'].includes(p.area) ? 'JIP / ICU' : 'Standardní oddělení',
      meds: [{ name: 'Morfin', dose: '5 mg', route: 'IV' }, { name: 'Cefazolin', dose: '1 g', route: 'IV' }, ...(heavy ? [{ name: 'Enoxaparin', dose: '40 mg', route: 'SC' }] : [])],
      plan: sentences('Kontrola krevního obrazu za 6 hodin, sledování odvodu z drénu.', source.kind === 'artery' && area.limb ? 'Hodinová kontrola periferního prokrvení.' : '', p.area === 'abdomen' ? 'Nasogastrická sonda, nic per os.' : ''),
      summary: sentences(`Provedena ${procedure.toLowerCase()} s ošetřením zdroje vnitřního krvácení (${source.name}).`, complSentence(p), `${c.P} ${c.g('předán', 'předána')} ${heavy || ['abdomen', 'chest', 'pelvis'].includes(p.area) ? 'na JIP' : 'na standardní oddělení'} ve stabilizovaném stavu.`),
    };
  }

  window.EMS_MR_PRESETS.report.push(
    {
      key: 'brainbleed', label: 'Krvácení do mozku',
      params: [BB_CAUSE, BB_MECH, BB_VESSEL, BB_DEPTH, SIDE, BB_SIZE, BB_PUPILS, BB_ANTICOAG, GCS, BREATH, DISPO, TREAT, whenOperated(COMPLICATIONS), whenOperated(LOSS)],
      build: (p, c) => withOperation(brainBleedReport(p, c), operated(p) ? brainBleedOperation(p, c) : null, c),
    },
    {
      key: 'internal', label: 'Vnitřní krvácení bez rány (tupé poranění)',
      params: [IB_MECH, IB_AREA, IB_SIDE, IB_SOURCE, IB_PELVFX, IB_GRADE, GCS, BREATH, DISPO, TREAT, IB_MANAGE, ...OP_PARAMS],
      build: (p, c) => withOperation(internalReport(p, c), operated(p) ? internalOperation(p, c) : null, c),
    },
  );
  // ---------- běžné úrazy a nemoci (vykloubení, zhmoždění, pokousání, odřeniny, tonutí, KPR, infarkt, anafylaxe, epilepsie, cukrovka) ----------
  const FULL_ORIENT = ['Osobou', 'Místem', 'Časem', 'Situací'];
  const normalVitals = (extra = {}) => ({ bp: '128/80', hr: '84', rr: '16', spo2: '98', temp: '36,6', gcs: '15', ...extra });
  const autoDispo = (p, fallback) => (p.dispo && p.dispo !== 'auto' ? p.dispo : fallback);
  const where2 = (gen, p) => `${gen}${sideText(p)}`;

  // vykloubení
  const JOINTS = {
    shoulder: { label: 'rameno', gen: 'ramenního kloubu', code: 'S43.0', limb: 'horní končetiny', fx: ['S42.2', 'odlomení velkého hrbolu kosti pažní'], immob: 'ortéza (Desault) na 3 týdny', nerve: 'n. axillaris' },
    elbow: { label: 'loket', gen: 'loketního kloubu', code: 'S53.1', limb: 'horní končetiny', fx: ['S52.0', 'zlomenina výběžku kosti loketní'], immob: 'sádrová dlaha na 2 týdny', nerve: 'n. ulnaris' },
    finger: { label: 'prst ruky', gen: 'prstu ruky', code: 'S63.1', limb: 'prstu', fx: ['S62.6', 'odlomení úlomku článku prstu'], immob: 'dlaha prstu na 3 týdny', nerve: 'prstní nervy' },
    patella: { label: 'čéška', gen: 'čéšky', code: 'S83.0', limb: 'dolní končetiny', fx: ['S82.0', 'odlomení úlomku čéšky'], immob: 'ortéza kolena v natažení na 3 týdny', nerve: 'n. peroneus' },
    hip: { label: 'kyčel', gen: 'kyčelního kloubu', code: 'S73.0', limb: 'dolní končetiny', fx: ['S72.0', 'zlomenina okraje jamky / krčku'], immob: 'klid na lůžku, poté chůze o berlích', nerve: 'n. ischiadicus' },
    jaw: { label: 'čelist', gen: 'čelistního kloubu', code: 'S03.0', limb: '', fx: ['S02.6', 'zlomenina dolní čelisti'], immob: 'kašovitá strava 2 týdny, omezit otevírání úst', nerve: '' },
  };
  const dislocationReport = (p, c) => {
    const j = JOINTS[p.joint] || JOINTS.shoulder; const where = where2(j.gen, p);
    const fx = p.fx === 'yes'; const nv = p.nv === 'yes';
    const sedation = p.joint !== 'finger' && p.joint !== 'jaw';
    const failed = p.reduce === 'failed';
    const dispo = autoDispo(p, fx || nv || failed || p.joint === 'hip' ? 'admit' : 'home');
    const mech = { fall: 'pádu', sport: 'sportovním úrazu', traffic: 'dopravní nehodě', assault: 'napadení' }[p.mech];
    return {
      admission: p.joint === 'hip' ? 'EMS' : 'Samostatný příchod', chief: `Bolest a deformita ${where} po ${mech}.`,
      hpi: sentences(`${c.P} ${c.g('utrpěl', 'utrpěla')} úraz při ${mech}, od té doby silná bolest a nemožnost pohybu ${where}.`, p.recur === 'yes' ? 'Vykloubení se opakuje, v minulosti již opakovaně.' : 'Vykloubení poprvé.'),
      condition: 'Stabilní', consciousness: 'Při vědomí', orientation: FULL_ORIENT, vitals: normalVitals({ hr: '96', bp: '138/86' }),
      local: `V oblasti ${where} patrná deformita, kloub v nucené poloze, pružný odpor při pokusu o pohyb, výrazná bolestivost.`,
      neuro: j.limb ? (nv ? `Periferie ${j.limb} chladnější, porucha citlivosti v oblasti ${j.nerve}.` : `Periferie ${j.limb} prokrvená, citlivost a hybnost zachována, pulzace hmatné.`) : 'Bez neurologického deficitu.',
      tests: `RTG ${j.gen} ve dvou projekcích před repozicí a po ní${nv ? ', CT angiografie' : ''}.`,
      results: sentences(`RTG potvrzuje vykloubení ${where}${fx ? ` s přidruženým nálezem: ${j.fx[1]}` : ' bez zlomeniny'}.`, failed ? 'Zavřená repozice neúspěšná.' : 'Po repozici kloub v anatomickém postavení.'),
      mainDx: c.dx(j.code), otherDx: [fx ? j.fx[0] : '', { fall: 'W19', sport: 'W03', traffic: 'V89.2', assault: 'Y04' }[p.mech]].filter((x) => x && x !== 'W03').map((code) => c.dx(code)),
      procedures: sentences(failed ? `Pokus o zavřenou repozici${sedation ? ' v analgosedaci' : ''} neúspěšný, indikována repozice na operačním sále.` : `Zavřená repozice ${where}${sedation ? ' v analgosedaci' : ' v lokální anestezii'}, kontrolní RTG.`, failed ? '' : `Imobilizace: ${j.immob}.`),
      meds: [{ name: 'Metamizol', dose: '1 g', route: 'IV' }, ...(sedation ? [{ name: 'Midazolam', dose: '2 mg', route: 'IV' }, { name: 'Fentanyl', dose: '100 µg', route: 'IV' }] : [{ name: 'Trimekain 1%', dose: '5 ml', route: 'lokálně' }])],
      anesthesia: sedation ? 'Analgosedace' : 'Lokální', course: failed ? 'Po analgezii zmírnění bolesti, končetina ve fixaci.' : 'Po repozici okamžitá úleva od bolesti, periferie bez poruchy.',
      plan: failed || fx ? 'Repozice / ošetření na operačním sále, poté imobilizace a rehabilitace.' : `Kontrola na ortopedické ambulanci za 7 dní, ${j.immob}, poté rehabilitace.`,
      outcome: c.g('Ošetřen', 'Ošetřena'), disposition: dispoValue(dispo),
      summary: sentences(`${c.P} ${c.g('ošetřen', 'ošetřena')} pro vykloubení ${where}${fx ? ` s přidruženým nálezem (${j.fx[1]})` : ''}.`, failed ? 'Zavřená repozice neúspěšná, indikována repozice na sále.' : 'Provedena zavřená repozice s dobrým výsledkem.', dispoSentence(dispo, c)),
      advice: dispo === 'home' ? homeAdvice(`${cap(j.immob)}. Kloub nepřetěžovat, analgetika dle potřeby. Při brnění, necitlivosti nebo opětovném vykloubení přijďte ihned.`) : 'Další doporučení budou součástí propouštěcí zprávy.',
    };
  };
  const dislocationOperation = (p, c) => {
    const j = JOINTS[p.joint] || JOINTS.shoulder; const where = where2(j.gen, p); const fx = p.fx === 'yes';
    return {
      urgency: 'Akutní', preDx: c.dx(j.code), preOther: fx ? [c.dx(j.fx[0])] : [],
      indication: `Vykloubení ${where}${fx ? ` s přidruženým nálezem (${j.fx[1]})` : ''}, zavřená repozice neúspěšná nebo nestabilní.`,
      procedure: fx ? `Otevřená repozice ${where} a osteosyntéza úlomku` : `Repozice ${where} v celkové anestezii`,
      anesthesia: 'Celková', position: 'na zádech', atb: fx ? 'Cefazolin 2 g IV' : '',
      technique: (fx ? [`Přístup ke kloubu, odstranění interponovaných měkkých tkání, repozice ${where}.`, `Repozice a fixace úlomku (${j.fx[1]}) šrouby.`, 'Kontrola stability kloubu, sutura po vrstvách, sterilní krytí.'] : [`V celkové anestezii a plné relaxaci šetrná zavřená repozice ${where}.`, 'Kontrola stability kloubu a skiaskopická kontrola postavení.']).join('\n\n'),
      findings: `Vykloubení ${where}${fx ? `, ${j.fx[1]}` : ''}.`, complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: fx ? '100 ml' : 'minimální', transfusion: '',
      drains: fx ? '1× Redon' : '', specimen: '', transferTo: 'Standardní oddělení',
      meds: [{ name: 'Morfin', dose: '5 mg', route: 'IV' }], plan: `Imobilizace (${j.immob}), kontrolní RTG za 7 dní, rehabilitace.`,
      summary: sentences(`Provedena ${fx ? 'otevřená repozice s osteosyntézou' : 'repozice v celkové anestezii'} ${where}.`, complSentence(p), `${c.P} ${c.g('předán', 'předána')} na standardní oddělení.`),
    };
  };

  // zhmoždění / podvrtnutí
  const SOFT = {
    ankle: { label: 'kotník', gen: 'kotníku', sprain: 'S93.4', bruise: 'S90.0', ligament: 'zevní postranní vaz hlezna', support: 'ortéza kotníku', xray: 'RTG hlezna' },
    knee: { label: 'koleno', gen: 'kolena', sprain: 'S83.6', bruise: 'S80.0', ligament: 'postranní vaz kolena', support: 'ortéza kolena', xray: 'RTG kolena' },
    wrist: { label: 'zápěstí / ruka', gen: 'zápěstí', sprain: 'S63.5', bruise: 'S60.2', ligament: 'vazy zápěstí', support: 'ortéza zápěstí', xray: 'RTG zápěstí' },
    shoulder: { label: 'rameno / paže', gen: 'ramene', sprain: 'S43.4', bruise: 'S40.0', ligament: 'vazy ramenního kloubu', support: 'šátkový závěs', xray: 'RTG ramene' },
    neck: { label: 'krk (šlehnutí při nehodě)', gen: 'krční páteře', sprain: 'S13.4', bruise: 'S13.4', ligament: 'vazy krční páteře', support: 'měkký krční límec na několik dní', xray: 'CT krční páteře', noSide: true },
    chest: { label: 'hrudník', gen: 'hrudníku', sprain: 'S20.2', bruise: 'S20.2', ligament: '', support: 'dechová rehabilitace', xray: 'RTG hrudníku', noSide: true, bruiseOnly: true },
  };
  const softReport = (p, c) => {
    const s = SOFT[p.area] || SOFT.ankle; const sprain = p.kind === 'sprain' && !s.bruiseOnly; const severe = p.grade === 'severe';
    const where = `${s.gen}${s.noSide ? '' : sideText(p)}`;
    const mech = { fall: 'pádu', sport: 'sportu', traffic: 'dopravní nehodě', assault: 'napadení' }[p.mech];
    const dispo = autoDispo(p, 'home');
    const word = sprain ? 'podvrtnutí (distorze)' : 'zhmoždění (kontuze)';
    return {
      admission: 'Samostatný příchod', chief: `Bolest a otok ${where} po ${mech}.`,
      hpi: `${c.P} ${c.g('utrpěl', 'utrpěla')} úraz při ${mech}${sprain ? ', při kterém si podvrtl'.replace('podvrtl', c.g('podvrtl', 'podvrtla')) + ` ${s.label.split(' ')[0]}` : ', úder do oblasti ' + s.gen}. Od té doby bolest a otok, ${severe ? 'nemůže zatížit / pohybovat' : 'pohyb omezený bolestí'}.`,
      condition: 'Stabilní', consciousness: 'Při vědomí', orientation: FULL_ORIENT, vitals: normalVitals(),
      local: sentences(`V oblasti ${where} otok${severe ? ' výrazný, rozsáhlý hematom' : ' mírný, drobný hematom'}, palpační bolestivost.`, sprain ? `${severe ? 'Patrná instabilita' : 'Bez instability'} při vyšetření vazů.` : '', p.area === 'chest' ? 'Dýchání oboustranně slyšitelné, bolest při hlubokém nádechu.' : 'Kůže intaktní.'),
      neuro: p.area === 'neck' ? 'Bez neurologického deficitu, citlivost a hybnost končetin zachována.' : p.area === 'chest' ? 'Bez neurologického deficitu.' : 'Periferie prokrvená, citlivost a hybnost zachována.',
      tests: `${s.xray}${severe && sprain && p.area !== 'neck' ? ', sonografie vazů' : ''}.`,
      results: sentences(`${s.xray} bez zlomeniny${p.area === 'chest' ? ' žeber, bez pneumotoraxu' : ''}.`, severe && sprain && s.ligament ? `Sonograficky částečné natržení – ${s.ligament}.` : ''),
      mainDx: c.dx(sprain ? s.sprain : s.bruise), otherDx: [{ fall: 'W19', traffic: 'V89.2', assault: 'Y04' }[p.mech]].filter(Boolean).map((code) => c.dx(code)),
      procedures: p.area === 'chest' ? 'Analgezie, poučení o dechové rehabilitaci.' : p.area === 'neck' ? `Analgezie, ${s.support}.` : `Chlazení, elevace, ${severe ? s.support : sprain ? `elastická bandáž / ${s.support}` : 'elastická bandáž'}.`,
      meds: [{ name: 'Ibuprofen', dose: '400 mg', route: 'PO' }, ...(severe ? [{ name: 'Metamizol', dose: '1 g', route: 'IV' }] : [])],
      anesthesia: 'Neprovedena', course: 'Po ošetření zmírnění bolesti.',
      plan: `Klidový režim, chlazení 3–4× denně, ${sprain || severe ? `${s.support} ${severe ? '3 týdny' : '1–2 týdny'}` : 'postupné zatěžování dle bolesti'}${severe ? ', kontrola na ortopedii za 7 dní' : ''}.`,
      outcome: c.g('Ošetřen', 'Ošetřena'), disposition: dispoValue(dispo),
      summary: sentences(`${c.P} ${c.g('vyšetřen', 'vyšetřena')} pro ${word} ${where}${severe && sprain ? ' s částečným natržením vazů' : ''}, zlomenina vyloučena.`, dispoSentence(dispo, c)),
      advice: homeAdvice(`Končetinu šetřit a držet ve zvýšené poloze, chladit, ibuprofen 400 mg až 3× denně po jídle.${p.area === 'chest' ? ' Zhluboka dýchat i přes bolest, při dušnosti nebo vykašlávání krve přijďte ihned.' : ''}`),
    };
  };

  // pokousání zvířetem
  const BITE_ANIMALS = { dog: ['psem', 'W54'], k9: ['služebním psem (K9)', 'W54'], cat: ['kočkou', 'W55'], wild: ['divokým zvířetem', 'W55'] };
  const biteReport = (p, c) => {
    const place = placeOf(p); const where = `${place.gen}${sideText(p)}`;
    const [animal, ext] = BITE_ANIMALS[p.animal] || BITE_ANIMALS.dog;
    const deep = p.depth !== 'superficial'; const torn = p.depth === 'torn';
    const face = place.head;
    const rabiesRisk = p.animal === 'wild' || p.vacc === 'unknown';
    const list = deep ? structuresOf(p) : []; const s = structureTexts(list, place);
    const dispo = autoDispo(p, torn || s.major || list.length ? 'admit' : 'home');
    return {
      admission: p.animal === 'k9' ? 'Policie / jiná složka' : deep ? 'EMS' : 'Samostatný příchod', chief: `Pokousání ${animal} – ${where}.`,
      hpi: sentences(`${c.P} ${c.g('byl pokousán', 'byla pokousána')} ${animal}${p.animal === 'k9' ? ' při zákroku SASP' : ''}.`, p.animal === 'k9' ? 'Pes je dle psovoda řádně očkován proti vzteklině.' : p.vacc === 'yes' ? 'Zvíře je dle majitele očkováno proti vzteklině, majitel znám.' : p.animal !== 'wild' ? 'Očkování zvířete proti vzteklině neznámé.' : 'Zvíře uteklo, nelze vyšetřit.'),
      condition: torn || s.major ? 'Nestabilní' : 'Stabilní', consciousness: 'Při vědomí', orientation: FULL_ORIENT, vitals: normalVitals(torn ? { hr: '108', bp: '112/70' } : {}),
      local: sentences(`V oblasti ${where} ${torn ? 'rozsáhlé tržně zhmožděné rány s odtržením měkkých tkání' : deep ? 'hluboké bodné rány po zubech s okolním zhmožděním' : 'povrchové oděrky a drobné vpichy po zubech'}.`, s.find.length ? `Klinicky podezření na: ${s.find.join(', ')}.` : '', 'Okolí zarudlé, oteklé.'),
      neuro: place.limb ? (s.neuro.length ? `${cap(s.neuro.join(', '))}.` : 'Periferie prokrvená, citlivost a hybnost zachována.') : 'Bez neurologického deficitu.',
      tests: `${deep ? `RTG ${place.gen} (zuby, poranění kosti)` : 'Klinické vyšetření'}${s.tests.length ? `, ${s.tests.join(', ')}` : ''}.`,
      results: deep ? (s.results.length ? s.results.join(' ') : 'Bez poranění skeletu a cizího tělesa.') : 'Povrchové poranění bez postižení hlubších struktur.',
      mainDx: c.dx(place.wound), otherDx: [...list.map((x) => structureCode(x, c)), rabiesRisk ? 'Z20.3' : '', ext].filter(Boolean).map((code) => c.dx(code)),
      procedures: sentences(`Důkladný výplach rány fyziologickým roztokem a dezinfekce${deep ? ', excize zhmožděných okrajů' : ''}.`,
        face && deep ? 'Rána v obličeji primárně suturována z kosmetických důvodů.' : deep ? 'Rána ponechána otevřená / volně adaptována (kousnutí se nešije těsně pro riziko infekce).' : 'Sterilní krytí.',
        ...s.proc, 'Profylaxe tetanu.', rabiesRisk ? 'Zahájeno očkování proti vzteklině, hlášeno hygienické stanici.' : p.animal === 'k9' ? '' : 'Zvíře předáno k veterinárnímu pozorování 10 dní.'),
      meds: [{ name: 'Amoxicilin/klavulanát', dose: deep ? '1,2 g' : '1 g', route: deep ? 'IV' : 'PO' }, { name: 'Tetanový anatoxin', dose: '0,5 ml', route: 'IM' }, ...(deep ? [{ name: 'Metamizol', dose: '1 g', route: 'IV' }] : [{ name: 'Ibuprofen', dose: '400 mg', route: 'PO' }]), ...(rabiesRisk ? [{ name: 'Vakcína proti vzteklině', dose: '1 dávka', route: 'IM' }] : [])],
      anesthesia: deep ? 'Lokální' : 'Neprovedena', course: 'Ošetření bez komplikací.',
      plan: sentences(`Antibiotika 5–7 dní, převazy denně, kontrola rány za 48 hodin${s.find.length ? ', chirurgická revize poraněných struktur' : ''}.`, rabiesRisk ? 'Pokračovat v očkování proti vzteklině dle schématu (dny 3, 7, 14).' : ''),
      outcome: c.g('Ošetřen', 'Ošetřena'), disposition: dispoValue(dispo),
      summary: sentences(`${c.P} ${c.g('ošetřen', 'ošetřena')} pro ${deep ? 'hluboké' : 'povrchové'} pokousání ${animal} v oblasti ${where}${s.find.length ? ` (${s.find.join(', ')})` : ''}.`, 'Proveden výplach rány, nasazena antibiotika, profylaxe tetanu.', rabiesRisk ? 'Zahájena profylaxe vztekliny.' : '', dispoSentence(dispo, c)),
      advice: homeAdvice('Antibiotika užívat celou dobu. Při zarudnutí, otoku, hnisání rány nebo horečce přijďte ihned.'),
    };
  };

  // odřeniny
  const RASH_AREAS = { leg: ['dolní končetiny', 'S80.8'], arm: ['horní končetiny', 'S50.8'], back: ['zad a hýždí', 'S30.8'], chest: ['hrudníku', 'S20.8'], face: ['obličeje', 'S00.8'], many: ['více částí těla', 'T00.8'] };
  const roadRashReport = (p, c) => {
    const [gen, code] = RASH_AREAS[p.area] || RASH_AREAS.leg; const big = p.extent !== 'small'; const deep = p.depth === 'deep';
    const mech = { moto: 'pádu z motocyklu', bike: 'pádu z kola', drag: 'vlečení po vozovce', fall: 'pádu' }[p.mech];
    const dispo = autoDispo(p, p.extent === 'large' && deep ? 'admit' : 'home');
    return {
      admission: p.mech === 'moto' || p.mech === 'drag' ? 'EMS' : 'Samostatný příchod', chief: `Odřeniny ${gen} po ${mech}.`,
      hpi: `${c.P} ${c.g('utrpěl', 'utrpěla')} plošné odřeniny po ${mech}${p.mech === 'moto' ? ', bez ochranného oblečení' : ''}. Bez bezvědomí.`,
      condition: 'Stabilní', consciousness: 'Při vědomí', orientation: FULL_ORIENT, vitals: normalVitals(),
      local: sentences(`V oblasti ${gen} ${p.extent === 'large' ? 'rozsáhlé (nad 10 % povrchu těla)' : big ? 'větší (cca 5 % povrchu těla)' : 'drobné'} plošné odřeniny, ${deep ? 'hluboké, se zanesenými nečistotami (štěrk, asfalt)' : 'povrchové, mírně prosakující'}.`, 'Bez poranění hlubších struktur.'),
      neuro: 'Bez neurovaskulárního deficitu.', tests: deep ? 'RTG postižené oblasti (cizí tělesa).' : '', results: deep ? 'Bez zlomeniny, drobná cizí tělesa v kůži.' : '',
      mainDx: c.dx(code), otherDx: [{ moto: 'V28.4', bike: '', drag: 'V89.2', fall: 'W19' }[p.mech]].filter(Boolean).map((x) => c.dx(x)),
      procedures: `Důkladné omytí a výplach, ${deep ? 'mechanické odstranění nečistot kartáčkem v lokální anestezii, ' : ''}dezinfekce, krytí neadherentním obvazem s mastí. Profylaxe tetanu.`,
      meds: [{ name: 'Tetanový anatoxin', dose: '0,5 ml', route: 'IM' }, { name: 'Ibuprofen', dose: '400 mg', route: 'PO' }, ...(deep ? [{ name: 'Trimekain 1%', dose: '10 ml', route: 'lokálně' }] : [])],
      anesthesia: deep ? 'Lokální' : 'Neprovedena', course: 'Ošetření bez komplikací.',
      plan: `Převazy každý den až obden, kontrola za 3 dny${deep ? ', při zanesených nečistotách hrozí trvalé „tetování“ kůže' : ''}.`,
      outcome: c.g('Ošetřen', 'Ošetřena'), disposition: dispoValue(dispo),
      summary: sentences(`${c.P} ${c.g('ošetřen', 'ošetřena')} pro ${deep ? 'hluboké' : 'povrchové'} odřeniny ${gen} po ${mech}.`, 'Provedeno vyčištění, krytí a profylaxe tetanu.', dispoSentence(dispo, c)),
      advice: homeAdvice('Rány udržovat v čistotě a vlhku pod obvazem, nestrhávat strupy, chránit před sluncem několik měsíců.'),
    };
  };

  // tonutí
  const drowningReport = (p, c) => {
    const cpr = p.rescue === 'cpr'; const cold = p.water === 'cold';
    const dispo = autoDispo(p, cpr || p.gcs === '6' || p.breath === 'vent' ? 'icu' : 'admit');
    const air = airwayParts(p);
    return {
      admission: 'EMS', chief: `Tonutí${cold ? ' ve studené vodě' : ''}.`,
      hpi: sentences(`${c.P} ${c.g('vytažen', 'vytažena')} z vody (${{ pool: 'bazén', sea: 'moře', lake: 'jezero / řeka', cold: 'studená voda' }[p.water]}) po ${p.time === 'long' ? 'delší době pod hladinou (několik minut)' : 'krátké době pod hladinou'}.`,
        cpr ? 'Na místě bez dechu, zahájena KPR svědky / posádkou, po resuscitaci obnoven oběh.' : p.rescue === 'breath' ? 'Na místě dýchal, kašlal, vykašlával vodu.' : 'Na místě dýchal spontánně.', arrivalSentence(p, c)),
      condition: cpr || intubated(p) ? 'Kritický' : p.breath === 'dyspnea' ? 'Nestabilní' : 'Stabilní', consciousness: consciousnessOf(p.gcs), orientation: orientationOf(p.gcs),
      vitals: { bp: cpr ? '95/55' : '118/72', hr: cold ? '52' : '104', rr: intubated(p) ? '14 (UPV)' : p.breath === 'dyspnea' ? '28' : '20', spo2: intubated(p) ? '94 (UPV)' : p.breath === 'dyspnea' ? '86' : '95', temp: cold ? '33,2' : '35,9', gcs: gcsValue(p.gcs) },
      local: 'Bez známek zevního poranění, kůže chladná, promodralá.', neuro: intubated(p) ? 'Zornice izokorické, hodnocení limitováno sedací.' : 'Zornice izokorické, bez lateralizace.',
      tests: `RTG hrudníku, astrup, krevní obraz, minerály, EKG${p.mech === 'dive' ? ', CT krční páteře' : ''}.`,
      results: sentences(p.breath === 'ok' && !cpr ? 'RTG hrudníku bez infiltrací.' : 'RTG hrudníku s oboustrannými infiltráty po aspiraci vody.', cold ? 'Středně těžká hypotermie.' : '', p.mech === 'dive' ? 'CT krční páteře bez traumatických změn.' : ''),
      mainDx: c.dx('T75.1'), otherDx: [cold ? 'T68' : '', cpr ? 'I46.0' : '', p.breath !== 'ok' || cpr ? 'J69.8' : '', p.water === 'pool' ? 'W67' : 'W69'].filter(Boolean).map((code) => c.dx(code)),
      procedures: sentences(air.proc, 'Svléknutí mokrého oblečení, aktivní ohřev (teplé infuze, vyhřívaná přikrývka).', !intubated(p) && p.breath !== 'ok' ? 'Neinvazivní ventilace (CPAP).' : '', 'Monitorace vitálních funkcí.'),
      meds: [...air.meds, { name: 'Ohřátý fyziologický roztok', dose: '1000 ml', route: 'IV' }, ...(cpr ? [{ name: 'Noradrenalin', dose: '0,05 µg/kg/min', route: 'IV' }] : []), ...(p.breath !== 'ok' && !intubated(p) ? [{ name: 'Kyslík', dose: '15 l/min', route: 'inhalačně' }] : [])],
      anesthesia: intubated(p) ? 'Celková' : 'Neprovedena',
      course: cpr ? 'Po zajištění a ohřevu oběhově stabilizován na nízké dávce noradrenalinu.'.replace('stabilizován', c.g('stabilizován', 'stabilizována')) : 'Po ohřevu a oxygenoterapii zlepšení saturace a stavu vědomí.',
      plan: 'Observace minimálně 24 hodin (riziko pozdního plicního otoku), kontrolní RTG hrudníku.', outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(dispo),
      summary: sentences(`${c.P} ${c.g('přijat', 'přijata')} po tonutí${cold ? ' s hypotermií' : ''}${cpr ? ' a srdeční zástavě s úspěšnou resuscitací' : ''}.`, p.breath !== 'ok' || cpr ? 'Aspirace vody s respirační insuficiencí.' : '', 'Provedeno zajištění, ohřev a monitorace.', dispoSentence(dispo, c)),
      advice: 'Ani při dobrém stavu není možné propuštění dříve než za 24 hodin – hrozí pozdní plicní otok.',
    };
  };

  // srdeční zástava a KPR
  const cprReport = (p, c) => {
    const rosc = p.rosc === 'yes'; const shockable = p.rhythm === 'vf';
    const cause = { heart: 'onemocnění srdce – podezření na infarkt', trauma: 'úraz', overdose: 'předávkování', drowning: 'tonutí', unknown: 'nezjištěná příčina' }[p.cause];
    const minutes = { 10: 10, 20: 20, 40: 40 }[p.duration] || 20;
    const adr = Math.max(1, Math.floor(minutes / 4));
    const shocks = shockable ? { 10: 2, 20: 4, 40: 7 }[p.duration] || 3 : 0;
    const time = new Date(); const hhmm = `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;
    return {
      admission: 'EMS', chief: rosc ? 'Stav po srdeční zástavě s úspěšnou resuscitací.' : 'Srdeční zástava, neúspěšná resuscitace.',
      hpi: sentences(`${c.P} ${c.g('nalezen', 'nalezena')} v bezvědomí bez dechu, zahájena KPR${p.witness === 'yes' ? ' svědky ihned' : ' posádkou EMS po příjezdu'}.`, `Vstupní rytmus ${shockable ? 'komorová fibrilace (defibrilovatelný)' : 'asystolie / bezpulzová elektrická aktivita (nedefibrilovatelný)'}.`, `Pravděpodobná příčina: ${cause}.`),
      condition: 'Kritický', consciousness: 'Bezvědomí', orientation: [],
      vitals: rosc ? { bp: '92/58', hr: '112', rr: '14 (UPV)', spo2: '95 (UPV)', temp: '35,8', gcs: '3' } : { bp: '0/0', hr: '0', rr: '0', spo2: '', temp: '35,4', gcs: '3' },
      local: p.cause === 'trauma' ? 'Známky závažného úrazu.' : 'Bez známek zevního poranění.', neuro: rosc ? 'Zornice izokorické, fotoreakce výbavná, GCS 3 v sedaci.' : 'Zornice široké, nereagují na světlo.',
      tests: rosc ? `EKG, astrup, krevní obraz, troponin, minerály${p.cause === 'heart' ? ', koronarografie' : ''}${p.cause === 'overdose' ? ', toxikologie' : ''}.` : 'EKG – asystolie ve všech svodech.',
      results: rosc ? sentences(p.cause === 'heart' ? 'EKG s elevacemi ST – akutní infarkt myokardu.' : 'EKG sinusová tachykardie.', 'Astrup s metabolickou acidózou.') : `Asystolie navzdory ${minutes} minutám rozšířené resuscitace.`,
      mainDx: c.dx(rosc ? 'I46.0' : 'I46.9'), otherDx: [shockable ? 'I49.0' : '', rosc && p.cause === 'heart' ? 'I21.9' : '', p.cause === 'drowning' ? 'T75.1' : ''].filter(Boolean).map((code) => c.dx(code)),
      procedures: sentences(`Rozšířená neodkladná resuscitace (KPR) po dobu ${minutes} minut, nepřímá masáž srdce, ventilace, orotracheální intubace.`, shockable ? `Defibrilace celkem ${shocks}× (200 J).` : '', `Adrenalin 1 mg IV celkem ${adr}×.`,
        rosc ? `Po ${minutes} minutách obnoven spontánní oběh (ROSC). Napojení na UPV, cílená teplotní kontrola.` : `Resuscitace ukončena bez obnovení oběhu, smrt konstatována v ${hhmm}.`),
      meds: [{ name: 'Adrenalin', dose: `1 mg (${adr}×)`, route: 'IV' }, ...(shockable ? [{ name: 'Amiodaron', dose: '300 mg', route: 'IV' }] : []), ...(p.cause === 'overdose' ? [{ name: 'Naloxon', dose: '0,4 mg', route: 'IV' }] : []), ...(rosc ? [{ name: 'Noradrenalin', dose: '0,1 µg/kg/min', route: 'IV' }] : [])],
      anesthesia: 'Celková', course: rosc ? 'Po ROSC oběhově stabilizován na noradrenalinu, napojen na UPV.'.replace('stabilizován', c.g('stabilizován', 'stabilizována')).replace('napojen', c.g('napojen', 'napojena')) : 'Resuscitace neúspěšná.',
      plan: rosc ? `Intenzivní péče, cílená teplotní kontrola 24 hodin${p.cause === 'heart' ? ', akutní koronarografie' : ''}, neurologické zhodnocení za 72 hodin.` : 'Konstatování smrti, informování rodiny, vyplnění listu o prohlídce zemřelého, ohledání / pitva dle rozhodnutí lékaře.',
      outcome: rosc ? c.g('Stabilizován', 'Stabilizována') : `Exitus letalis (${hhmm})`, disposition: rosc ? dispoValue('icu') : '',
      summary: rosc ? sentences(`${c.P} ${c.g('přijat', 'přijata')} po srdeční zástavě (${shockable ? 'komorová fibrilace' : 'nedefibrilovatelný rytmus'}), pravděpodobná příčina: ${cause}.`, `Po ${minutes} minutách KPR obnoven oběh.`, dispoSentence('icu', c))
        : sentences(`${c.P} v srdeční zástavě, pravděpodobná příčina: ${cause}. Přes ${minutes} minut rozšířené resuscitace bez obnovení oběhu.`, `Smrt konstatována v ${hhmm}.`),
      advice: rosc ? 'Další doporučení budou součástí propouštěcí zprávy.' : '',
    };
  };

  // infarkt
  const miReport = (p, c) => {
    const stemi = p.type === 'stemi'; const shock = p.compl === 'shock'; const arr = p.compl === 'arrhythmia';
    const code = stemi ? (p.wall === 'inferior' ? 'I21.1' : 'I21.0') : 'I21.4';
    const wall = p.wall === 'inferior' ? 'spodní stěny' : 'přední stěny';
    return {
      admission: 'EMS', chief: 'Svíravá bolest na hrudi.',
      hpi: sentences(`${c.P} udává náhle vzniklou svíravou bolest za hrudní kostí trvající ${p.onset === 'long' ? 'přes 3 hodiny' : 'asi 1 hodinu'}, s vyzařováním do levé paže a čelisti, opocení, nauzea.`, p.risk === 'yes' ? c.g('Kuřák, léčený pro vysoký krevní tlak.', 'Kuřačka, léčená pro vysoký krevní tlak.') : ''),
      condition: shock ? 'Kritický' : arr ? 'Nestabilní' : 'Stabilní', consciousness: shock ? 'Somnolence' : 'Při vědomí', orientation: shock ? ['Osobou', 'Místem'] : FULL_ORIENT,
      vitals: shock ? { bp: '82/50', hr: '118', rr: '26', spo2: '88', temp: '36,2', gcs: '14' } : arr ? { bp: '105/65', hr: '168', rr: '22', spo2: '93', temp: '36,6', gcs: '15' } : { bp: '152/94', hr: '96', rr: '20', spo2: '95', temp: '36,6', gcs: '15' },
      local: 'Kůže bledá, opocená.', neuro: 'Bez neurologického deficitu.',
      tests: 'EKG (12 svodů), troponin, krevní obraz, minerály, koagulace, ECHO srdce, koronarografie.',
      results: sentences(stemi ? `EKG s elevacemi ST – STEMI ${wall}.` : 'EKG s depresemi ST, troponin pozitivní – NSTEMI.', arr ? 'Komorová tachykardie, kardiovertována.' : '', `Koronarografie: uzávěr ${p.wall === 'inferior' ? 'pravé koronární tepny' : 'ramus interventricularis anterior'}.`, shock ? 'ECHO: těžká porucha stažlivosti levé komory.' : ''),
      mainDx: c.dx(code), otherDx: [shock ? 'R57.0' : '', arr ? 'I47.2' : '', p.risk === 'yes' ? 'I10' : ''].filter(Boolean).map((x) => c.dx(x)),
      procedures: sentences('Monitorace EKG, dva žilní vstupy.', arr ? 'Elektrická kardioverze (synchronizovaný výboj) v analgosedaci.' : '', `${stemi ? 'Primární' : 'Akutní'} koronarografie s PCI – zprůchodnění tepny a implantace stentu.`, shock ? 'Podpora oběhu noradrenalinem a dobutaminem.' : ''),
      meds: [{ name: 'Kyselina acetylsalicylová', dose: '324 mg (rozkousat)', route: 'PO' }, { name: 'Heparin', dose: '5000 IU', route: 'IV' }, { name: 'Tikagrelor', dose: '180 mg', route: 'PO' }, { name: 'Morfin', dose: '5 mg', route: 'IV' },
        ...(shock ? [{ name: 'Noradrenalin', dose: '0,1 µg/kg/min', route: 'IV' }] : [{ name: 'Nitroglycerin', dose: '0,4 mg', route: 'SL' }]), ...(arr ? [{ name: 'Amiodaron', dose: '300 mg', route: 'IV' }] : [])],
      anesthesia: arr ? 'Analgosedace' : 'Lokální', course: 'Po zprůchodnění tepny ústup bolesti na hrudi.',
      plan: 'Monitorace na koronární jednotce, kontrola troponinu, duální protidestičková léčba 12 měsíců, statin, betablokátor, kardiorehabilitace.',
      outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(autoDispo(p, 'icu')),
      summary: sentences(`${c.P} ${c.g('přijat', 'přijata')} pro akutní infarkt myokardu (${stemi ? `STEMI ${wall}` : 'NSTEMI'}).`, shock ? 'Komplikován kardiogenním šokem.' : arr ? 'Komplikován komorovou arytmií.' : '', 'Provedena koronarografie s implantací stentu.', dispoSentence(autoDispo(p, 'icu'), c)),
      advice: 'Další doporučení budou součástí propouštěcí zprávy. Nekouřit, pravidelně užívat léky, nevysazovat protidestičkovou léčbu.',
    };
  };

  // anafylaxe
  const anaphylaxisReport = (p, c) => {
    const cause = { food: ['potravinu', 'T78.0', ''], insect: ['bodnutí hmyzem', 'T78.2', 'W57'], drug: ['lék', 'T88.6', ''], unknown: ['neznámou látku', 'T78.2', ''] }[p.cause];
    const sev = p.severity; const shock = sev === 'shock';
    const dispo = autoDispo(p, shock ? 'icu' : sev === 'airway' ? 'admit' : 'home');
    const main = sev === 'skin' ? 'T78.4' : sev === 'airway' ? (p.cause === 'drug' ? 'T88.6' : 'T78.3') : cause[1];
    return {
      admission: 'EMS', chief: `Alergická reakce na ${cause[0]}.`,
      hpi: sentences(`Do několika minut po ${{ food: 'jídle', insect: 'bodnutí hmyzem', drug: 'podání léku', unknown: 'kontaktu s neznámou látkou' }[p.cause]} vznikla svědivá vyrážka${sev !== 'skin' ? ', otok rtů a jazyka, pocit staženého hrdla a dušnost' : ''}${shock ? ', poté slabost a kolaps' : ''}.`, p.epi === 'yes' ? 'Na místě aplikován adrenalin autoinjektorem.' : ''),
      condition: shock ? 'Kritický' : sev === 'airway' ? 'Nestabilní' : 'Stabilní', consciousness: shock ? 'Somnolence' : 'Při vědomí', orientation: shock ? ['Osobou'] : FULL_ORIENT,
      vitals: shock ? { bp: '70/40', hr: '134', rr: '28', spo2: '88', temp: '36,6', gcs: '13' } : sev === 'airway' ? { bp: '110/70', hr: '112', rr: '24', spo2: '92', temp: '36,6', gcs: '15' } : normalVitals({ hr: '96' }),
      local: sentences('Generalizovaná kopřivka, zarudnutí kůže.', sev !== 'skin' ? 'Otok rtů, jazyka a víček, poslechově pískoty.' : ''), neuro: 'Bez neurologického deficitu.',
      tests: 'Monitorace vitálních funkcí, krevní obraz, tryptáza.', results: sev === 'skin' ? 'Bez známek postižení dýchacích cest.' : 'Tryptáza zvýšená.',
      mainDx: c.dx(main), otherDx: [cause[2], shock && main !== cause[1] ? cause[1] : ''].filter(Boolean).map((x) => c.dx(x)),
      procedures: sentences(sev !== 'skin' ? 'Adrenalin 0,5 mg IM do stehna, opakováno po 5 minutách.' : '', shock ? 'Rychlá infuze krystaloidů, poloha vleže s elevací dolních končetin.' : '', sev !== 'skin' ? 'Oxygenoterapie, inhalace salbutamolu.' : '', 'Observace.'),
      meds: [...(sev !== 'skin' ? [{ name: 'Adrenalin', dose: '0,5 mg', route: 'IM' }, { name: 'Salbutamol', dose: '5 mg', route: 'inhalačně' }, { name: 'Kyslík', dose: '15 l/min', route: 'inhalačně' }] : []),
        { name: 'Bisulepin', dose: '2 mg', route: 'IV' }, { name: 'Hydrokortizon', dose: '200 mg', route: 'IV' }, ...(shock ? [{ name: 'Fyziologický roztok', dose: '1000 ml', route: 'IV' }] : [])],
      anesthesia: 'Neprovedena', course: 'Po léčbě rychlý ústup otoku a vyrážky, oběhově stabilní.',
      plan: sev === 'skin' ? 'Observace 2 hodiny, antihistaminika 3 dny.' : 'Observace 12–24 hodin (riziko druhé vlny reakce), alergologické vyšetření, předepsán adrenalinový autoinjektor.',
      outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(dispo),
      summary: sentences(`${c.P} ${c.g('ošetřen', 'ošetřena')} pro ${sev === 'skin' ? 'alergickou kožní reakci' : shock ? 'anafylaktický šok' : 'anafylaxi s otokem dýchacích cest'} po ${cause[0]}.`, sev !== 'skin' ? 'Podán adrenalin s dobrou odezvou.' : 'Podána antihistaminika a kortikoid.', dispoSentence(dispo, c)),
      advice: homeAdvice('Vyhýbat se vyvolávající látce. Adrenalinový autoinjektor nosit stále u sebe, při otoku rtů nebo dušnosti ho ihned použijte a volejte 911.'),
    };
  };

  // epileptický záchvat
  const seizureReport = (p, c) => {
    const status = p.duration === 'status'; const known = p.history === 'known';
    const cause = { meds: 'vynechání antiepileptik', alcohol: 'odvykání alkoholu', none: '', unknown: '' }[p.trigger];
    const dispo = autoDispo(p, status ? 'icu' : known ? 'home' : 'admit');
    return {
      admission: 'EMS', chief: status ? 'Opakované křeče bez návratu vědomí.' : 'Záchvat křečí.',
      hpi: sentences(`${c.P} podle svědků ${c.g('upadl', 'upadla')} a měl${c.g('', 'a')} generalizované křeče celého těla${status ? ' trvající přes 5 minut, opakující se bez nabytí vědomí' : ' trvající asi 2 minuty'}.`, known ? 'Léčí se s epilepsií.' : 'Záchvat poprvé v životě.', cause ? `Pravděpodobný spouštěč: ${cause}.` : '', p.tongue === 'yes' ? `Při záchvatu se ${c.g('pokousal', 'pokousala')} do jazyka.` : ''),
      condition: status ? 'Kritický' : 'Stabilní', consciousness: status ? 'Bezvědomí' : 'Somnolence', orientation: status ? [] : ['Osobou'],
      vitals: { bp: '145/90', hr: '108', rr: status ? '14 (UPV)' : '18', spo2: status ? '96 (UPV)' : '95', temp: '37,2', gcs: status ? '6' : '13' },
      local: p.tongue === 'yes' ? 'Kousnutí na boku jazyka, bez masivního krvácení.' : 'Bez zevního poranění.', neuro: status ? 'Zornice izokorické, hodnocení limitováno sedací.' : 'Postparoxyzmální zmatenost, bez ložiskového neurologického nálezu.',
      tests: `Glykemie, minerály, krevní obraz${p.trigger === 'alcohol' ? ', hladina alkoholu' : ''}${known ? ', hladina antiepileptik' : ''}, CT mozku${known ? '' : ', EEG'}.`,
      results: sentences('Glykemie v normě, CT mozku bez akutních změn.', known && p.trigger === 'meds' ? 'Snížená hladina antiepileptik.' : ''),
      mainDx: c.dx(status ? 'G41.9' : known ? 'G40.9' : 'R56.8'), otherDx: [p.tongue === 'yes' ? 'S01.5' : '', p.trigger === 'alcohol' ? 'F10.3' : ''].filter(Boolean).map((x) => c.dx(x)),
      procedures: sentences(status ? 'Zajištění dýchacích cest, rychlý úvod do anestezie, intubace, napojení na UPV.' : 'Stabilizovaná poloha na boku, zajištění žilního vstupu.', 'Monitorace vitálních funkcí.'),
      meds: [{ name: 'Midazolam', dose: '10 mg', route: 'IM' }, { name: 'Levetiracetam', dose: '2000 mg', route: 'IV' }, ...(status ? [{ name: 'Propofol', dose: '150 mg', route: 'IV' }] : []), ...(p.trigger === 'alcohol' ? [{ name: 'Thiamin', dose: '100 mg', route: 'IV' }] : [])],
      anesthesia: status ? 'Celková' : 'Neprovedena', course: status ? 'Po léčbě záchvaty ustaly, na UPV.' : `Bez dalšího záchvatu, postupné nabytí plného vědomí.`,
      plan: known ? 'Pokračovat v léčbě, úprava dávky antiepileptik, kontrola u neurologa.' : 'Neurologické vyšetření, EEG, MR mozku, do vyšetření nařídit zákaz řízení.',
      outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(dispo),
      summary: sentences(`${c.P} ${c.g('přijat', 'přijata')} pro ${status ? 'status epilepticus' : known ? 'epileptický záchvat u známé epilepsie' : 'první záchvat křečí'}${cause ? ` (${cause})` : ''}.`, status ? 'Zajištěny dýchací cesty, záchvaty přerušeny.' : 'Po léčbě bez dalšího záchvatu.', dispoSentence(dispo, c)),
      advice: homeAdvice('Neřídit motorové vozidlo, nekoupat se sám, pravidelně užívat léky a spát, bez alkoholu. Při záchvatu delším než 5 minut volejte 911.'),
    };
  };

  // cukrovka: nízký / vysoký cukr
  const diabetesReport = (p, c) => {
    const hypo = p.kind === 'hypo'; const type1 = p.dtype === '1';
    const unconscious = p.gcs === '6' || p.gcs === '10';
    const dispo = autoDispo(p, hypo ? (unconscious || p.cause === 'tablets' ? 'admit' : 'home') : 'icu');
    const code = hypo ? (unconscious ? (type1 ? 'E10.0' : 'E11.0') : 'E16.0') : (type1 ? 'E10.1' : unconscious ? 'E11.0' : 'E11.6');
    return {
      admission: 'EMS', chief: hypo ? 'Porucha vědomí při nízké hladině cukru.' : 'Zvracení, dehydratace a ospalost při vysoké hladině cukru.',
      hpi: hypo ? sentences(`${c.P} s diabetem ${type1 ? '1.' : '2.'} typu ${c.g('nalezen', 'nalezena')} ${unconscious ? 'v poruše vědomí' : `zmaten${c.g('ý', 'á')}`}, opocen${c.g('ý', 'á')}.`, `Příčina: ${{ skipped: 'po aplikaci inzulinu nejedl/a'.replace('nejedl/a', c.g('nejedl', 'nejedla')), sport: 'fyzická zátěž bez úpravy dávky', tablets: 'předávkování tabletami na cukrovku', alcohol: 'alkohol' }[p.cause]}.`)
        : sentences(`${c.P} s diabetem ${type1 ? '1.' : '2.'} typu, několik dní žízeň, časté močení, nyní zvracení, bolest břicha a ospalost.`, `Příčina: ${{ skipped: 'vynechaný inzulin', infection: 'infekce', newdx: 'dosud neznámá cukrovka', alcohol: 'alkohol' }[p.cause2]}.`),
      condition: unconscious || !hypo ? 'Nestabilní' : 'Stabilní', consciousness: consciousnessOf(p.gcs), orientation: orientationOf(p.gcs),
      vitals: hypo ? { bp: '135/85', hr: '104', rr: '16', spo2: '98', temp: '36,4', gcs: gcsValue(p.gcs) } : { bp: '98/60', hr: '118', rr: '30 (Kussmaulovo dýchání)', spo2: '98', temp: '36,9', gcs: gcsValue(p.gcs) },
      local: hypo ? 'Kůže opocená, chladná.' : 'Kůže a sliznice suché, dech páchne po acetonu.', neuro: 'Bez ložiskového neurologického nálezu.',
      tests: hypo ? 'Glykemie, minerály.' : 'Glykemie, astrup, ketolátky, minerály (draslík), krevní obraz, CRP.',
      results: hypo ? `Glykemie ${unconscious ? '1,6' : '2,4'} mmol/l, po léčbě 6,8 mmol/l.` : `Glykemie 32 mmol/l, ${type1 ? 'metabolická acidóza (pH 7,12), ketolátky v moči' : 'výrazná hyperosmolarita'}, draslík 5,8 mmol/l.`,
      mainDx: c.dx(code), otherDx: [hypo && !unconscious ? (type1 ? 'E10.9' : 'E11.9') : ''].filter(Boolean).map((x) => c.dx(x)),
      procedures: hypo ? sentences(unconscious ? 'Glukóza 40% nitrožilně, poté infuze 10% glukózy.' : 'Podán sladký nápoj a glukóza.', 'Kontroly glykemie po 30 minutách.')
        : 'Rehydratace, kontinuální infuze inzulinu, náhrada draslíku dle hodnot, hodinové kontroly glykemie a minerálů.',
      meds: hypo ? [unconscious ? { name: 'Glukóza 40%', dose: '40 ml', route: 'IV' } : { name: 'Glukóza', dose: '20 g', route: 'PO' }, ...(unconscious ? [{ name: 'Glukóza 10%', dose: '500 ml', route: 'IV' }] : [])]
        : [{ name: 'Fyziologický roztok', dose: '1000 ml', route: 'IV' }, { name: 'Inzulin', dose: '0,1 IU/kg/h', route: 'IV' }, { name: 'Chlorid draselný', dose: '20 mmol', route: 'IV' }],
      anesthesia: 'Neprovedena', course: hypo ? `Po podání glukózy rychlé nabytí vědomí, ${c.g('pacient', 'pacientka')} orientovan${c.g('ý', 'á')}, najedl${c.g('', 'a')} se.` : 'Postupná úprava glykemie a acidózy.',
      plan: hypo ? (p.cause === 'tablets' ? 'Observace 24 hodin (riziko opakované hypoglykemie), úprava léčby.' : 'Edukace, úprava dávky inzulinu, pravidelná strava, kontrola u diabetologa.') : 'Intenzivní péče, inzulin a rehydratace, hledání a léčba vyvolávající příčiny, edukace.',
      outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(dispo),
      summary: sentences(`${c.P} ${c.g('ošetřen', 'ošetřena')} pro ${hypo ? 'hypoglykemii' : type1 ? 'diabetickou ketoacidózu' : 'hyperglykemický stav'} u diabetu ${type1 ? '1.' : '2.'} typu.`, hypo ? 'Po podání glukózy úprava stavu.' : 'Zahájena rehydratace a inzulinová léčba.', dispoSentence(dispo, c)),
      advice: homeAdvice(hypo ? 'Pravidelně jíst, při inzulinu vždy mít u sebe cukr, glukometr, kontrola u diabetologa do týdne. Neřídit, dokud se léčba neupraví.' : 'Neplánovaně nevynechávat inzulin, při nemoci měřit cukr častěji.'),
    };
  };

  window.EMS_MR_PRESETS.report.push(
    {
      key: 'dislocation', label: 'Vykloubení',
      params: [{ key: 'joint', label: 'Kloub', options: Object.entries(JOINTS).map(([key, j]) => [key, j.label]) }, { ...SIDE, showIf: (p) => p.joint !== 'jaw' },
        { key: 'mech', label: 'Jak se to stalo', options: [['fall', 'pád'], ['sport', 'sport'], ['traffic', 'dopravní nehoda'], ['assault', 'napadení']] },
        { key: 'recur', label: 'Vykloubení', options: [['no', 'poprvé'], ['yes', 'opakovaně']] },
        { key: 'fx', label: 'Na RTG', options: [['no', 'jen vykloubení'], ['yes', 'i odlomená kost']] },
        { key: 'nv', label: 'Končetina pod kloubem', options: [['no', 'teplá, citlivá'], ['yes', 'studená nebo necitlivá']], showIf: (p) => p.joint !== 'jaw' },
        { key: 'reduce', label: 'Vrácení kloubu', options: [['ok', 'povedlo se na příjmu'], ['failed', 'nepovedlo se – nutný sál']], showIf: (p) => !operated(p) }, DISPO, TREAT, whenOperated(COMPLICATIONS)],
      build: (p, c) => withOperation(dislocationReport(p, c), operated(p) ? dislocationOperation(p, c) : null, c),
    },
    {
      key: 'sprain', label: 'Zhmoždění / podvrtnutí',
      params: [{ key: 'area', label: 'Kde', options: Object.entries(SOFT).map(([key, s]) => [key, s.label]) }, { ...SIDE, showIf: (p) => !(SOFT[p.area] || {}).noSide },
        { key: 'kind', label: 'Co se stalo', options: [['sprain', 'podvrtnutí (vyvrtnutí kloubu)'], ['bruise', 'zhmoždění (úder, náraz)']], showIf: (p) => !(SOFT[p.area] || {}).bruiseOnly },
        { key: 'mech', label: 'Jak se to stalo', options: [['fall', 'pád'], ['sport', 'sport'], ['traffic', 'dopravní nehoda'], ['assault', 'napadení']] },
        { key: 'grade', label: 'Jak moc', options: [['mild', 'lehce – může chodit / hýbat'], ['severe', 'výrazně – nemůže zatížit']] }, DISPO],
      build: (p, c) => softReport(p, c),
    },
    {
      key: 'bite', label: 'Pokousání zvířetem',
      params: [{ key: 'animal', label: 'Zvíře', options: [['dog', 'pes'], ['k9', 'služební pes (K9)'], ['cat', 'kočka'], ['wild', 'divoké zvíře']] },
        { key: 'vacc', label: 'Očkování zvířete proti vzteklině', options: [['yes', 'očkováno, majitel znám'], ['unknown', 'neznámé']], showIf: (p) => p.animal === 'dog' || p.animal === 'cat' },
        REGION, PART, SIDE, { key: 'depth', label: 'Rána', options: [['superficial', 'povrchové škrábance'], ['deep', 'hluboké vpichy po zubech'], ['torn', 'roztržená tkáň']] },
        { ...STRUCT, showIf: (p) => p.depth !== 'superficial' && STRUCT.showIf(p) }, DISPO],
      build: (p, c) => biteReport(p, c),
    },
    {
      key: 'roadrash', label: 'Odřeniny (pád z motorky, vlečení)',
      params: [{ key: 'mech', label: 'Jak se to stalo', options: [['moto', 'pád z motorky'], ['bike', 'pád z kola'], ['drag', 'vlečení po vozovce'], ['fall', 'pád']] },
        { key: 'area', label: 'Kde', options: [['leg', 'nohy'], ['arm', 'ruce'], ['back', 'záda a hýždě'], ['chest', 'hrudník'], ['face', 'obličej'], ['many', 'více míst']] },
        { key: 'extent', label: 'Rozsah', options: [['small', 'malé'], ['medium', 'větší (cca 5 %)'], ['large', 'rozsáhlé (nad 10 %)']] },
        { key: 'depth', label: 'Hloubka', options: [['surface', 'povrchové'], ['deep', 'hluboké, se štěrkem a nečistotami']] }, DISPO],
      build: (p, c) => roadRashReport(p, c),
    },
    {
      key: 'drowning', label: 'Tonutí',
      params: [{ key: 'water', label: 'Kde', options: [['pool', 'bazén'], ['sea', 'moře'], ['lake', 'jezero / řeka'], ['cold', 'studená voda']] },
        { key: 'mech', label: 'Jak', options: [['swim', 'při plavání'], ['dive', 'skok do vody (riziko krční páteře)'], ['car', 'auto ve vodě']] },
        { key: 'time', label: 'Pod vodou', options: [['short', 'krátce'], ['long', 'několik minut']] },
        { key: 'rescue', label: 'Po vytažení', options: [['ok', 'dýchal/a'], ['breath', 'kašlal/a, vykašlával/a vodu'], ['cpr', 'nedýchal/a – resuscitace']] }, GCS, BREATH, DISPO],
      build: (p, c) => drowningReport(p, c),
    },
    {
      key: 'cpr', label: 'Srdeční zástava – resuscitace (KPR)',
      params: [{ key: 'cause', label: 'Pravděpodobná příčina', options: [['heart', 'srdce (infarkt)'], ['trauma', 'úraz'], ['overdose', 'předávkování'], ['drowning', 'tonutí'], ['unknown', 'nezjištěno']] },
        { key: 'witness', label: 'KPR zahájena', options: [['yes', 'ihned svědky'], ['no', 'až posádkou EMS']] },
        { key: 'rhythm', label: 'Rytmus na monitoru', options: [['vf', 'fibrilace – šlo defibrilovat'], ['asys', 'asystolie / bez pulzu – nešlo defibrilovat']] },
        { key: 'duration', label: 'Délka resuscitace', options: [['10', 'do 10 minut'], ['20', 'asi 20 minut'], ['40', 'přes 30 minut']] },
        { key: 'rosc', label: 'Výsledek', options: [['yes', 'obnoven oběh (ROSC)'], ['no', 'neúspěšná – úmrtí']] }],
      build: (p, c) => cprReport(p, c),
    },
    {
      key: 'mi', label: 'Infarkt myokardu',
      params: [{ key: 'type', label: 'Na EKG', options: [['stemi', 'STEMI – zvednuté ST'], ['nstemi', 'NSTEMI – bez zvednutí ST']] },
        { key: 'wall', label: 'Postižená stěna', options: [['anterior', 'přední'], ['inferior', 'spodní']] },
        { key: 'onset', label: 'Bolest trvá', options: [['short', 'asi hodinu'], ['long', 'přes 3 hodiny']] },
        { key: 'compl', label: 'Komplikace', options: [['none', 'žádné'], ['arrhythmia', 'poruchy rytmu'], ['shock', 'šok (nízký tlak)']] },
        { key: 'risk', label: 'Kuřák / vysoký tlak', options: [['no', 'ne'], ['yes', 'ano']] }, DISPO],
      build: (p, c) => miReport(p, c),
    },
    {
      key: 'anaphylaxis', label: 'Alergická reakce / anafylaxe',
      params: [{ key: 'cause', label: 'Na co', options: [['food', 'jídlo'], ['insect', 'bodnutí hmyzem'], ['drug', 'lék'], ['unknown', 'neznámo']] },
        { key: 'severity', label: 'Jak těžká', options: [['skin', 'jen vyrážka a svědění'], ['airway', 'otok rtů / jazyka, dušnost'], ['shock', 'šok – nízký tlak, kolaps']] },
        { key: 'epi', label: 'Adrenalin (pero) na místě', options: [['no', 'ne'], ['yes', 'ano']] }, DISPO],
      build: (p, c) => anaphylaxisReport(p, c),
    },
    {
      key: 'seizure', label: 'Epileptický záchvat',
      params: [{ key: 'history', label: 'Epilepsie', options: [['known', 'léčí se s epilepsií'], ['first', 'záchvat poprvé']] },
        { key: 'duration', label: 'Záchvat', options: [['short', 'krátký, sám přestal'], ['status', 'přes 5 minut / opakovaně (status)']] },
        { key: 'trigger', label: 'Spouštěč', options: [['none', 'žádný'], ['meds', 'nevzal/a léky'], ['alcohol', 'odvykání alkoholu'], ['unknown', 'nezjištěn']] },
        { key: 'tongue', label: 'Pokousaný jazyk', options: [['no', 'ne'], ['yes', 'ano']] }, DISPO],
      build: (p, c) => seizureReport(p, c),
    },
    {
      key: 'diabetes', label: 'Cukrovka – nízký / vysoký cukr',
      params: [{ key: 'kind', label: 'Cukr', options: [['hypo', 'nízký (hypoglykemie)'], ['hyper', 'vysoký (ketoacidóza)']] },
        { key: 'dtype', label: 'Typ cukrovky', options: [['1', '1. typ (inzulin)'], ['2', '2. typ']] },
        { key: 'cause', label: 'Příčina', options: [['skipped', 'po inzulinu nejedl/a'], ['sport', 'fyzická zátěž'], ['tablets', 'předávkování tabletami'], ['alcohol', 'alkohol']], showIf: (p) => p.kind === 'hypo' },
        { key: 'cause2', label: 'Příčina', options: [['skipped', 'vynechal/a inzulin'], ['infection', 'infekce'], ['newdx', 'cukrovka dosud nezjištěná'], ['alcohol', 'alkohol']], showIf: (p) => p.kind === 'hyper' }, GCS, DISPO],
      build: (p, c) => diabetesReport(p, c),
    },
  );
})();

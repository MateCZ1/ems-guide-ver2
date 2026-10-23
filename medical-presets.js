/* Lékařské záznamy — předvolby. A doctor picks a common situation (gunshot
   wound, forearm fracture, appendectomy…), answers a few questions (where,
   which side, any complications?) and the record's text writes itself in the
   usual clinical wording. Everything stays editable afterwards.
   Each preset: { key, label, params: [{ key, label, options: [[value, label]] }],
   build(p, c) → { field: value } } where c offers grammar for the patient's sex
   (c.g('přijat', 'přijata')), c.P ('Pacient'/'Pacientka') and c.dx(code) (the
   official MKN-10 name for a code). */
(function () {
  'use strict';

  const SIDE = { key: 'side', label: 'Strana', options: [['l', 'vlevo'], ['r', 'vpravo'], ['', 'bez strany']] };
  const sideText = (p) => (p.side === 'l' ? ' vlevo' : p.side === 'r' ? ' vpravo' : '');

  // Where a wound / burn is: first the region, then the exact part. Each part has
  // its genitive for sentences ("střelné poranění stehna vlevo") and its MKN-10
  // codes (open wound, burn group).
  const REGIONS = {
    lower: { label: 'dolní končetina', limb: 'lower', parts: {
      kycel: { label: 'kyčel', gen: 'kyčle', wound: 'S71.0', burn: 'T24' },
      stehno: { label: 'stehno', gen: 'stehna', wound: 'S71.1', burn: 'T24' },
      koleno: { label: 'koleno', gen: 'kolena', wound: 'S81.0', burn: 'T24' },
      lytko: { label: 'lýtko / bérec', gen: 'bérce', wound: 'S81.8', burn: 'T24' },
      kotnik: { label: 'kotník', gen: 'kotníku', wound: 'S91.0', burn: 'T25' },
      chodidlo: { label: 'chodidlo / nárt', gen: 'nohy pod kotníkem', wound: 'S91.3', burn: 'T25' },
      prstyNohy: { label: 'prsty nohy', gen: 'prstů nohy', wound: 'S91.1', burn: 'T25' },
    } },
    upper: { label: 'horní končetina', limb: 'upper', parts: {
      rameno: { label: 'rameno', gen: 'ramene', wound: 'S41.0', burn: 'T22' },
      paze: { label: 'paže / nadloktí', gen: 'paže', wound: 'S41.1', burn: 'T22' },
      loket: { label: 'loket', gen: 'lokte', wound: 'S51.0', burn: 'T22' },
      predlokti: { label: 'předloktí', gen: 'předloktí', wound: 'S51.8', burn: 'T22' },
      zapesti: { label: 'zápěstí', gen: 'zápěstí', wound: 'S61.9', burn: 'T23' },
      ruka: { label: 'ruka (dlaň / hřbet)', gen: 'ruky', wound: 'S61.8', burn: 'T23' },
      prstyRuky: { label: 'prsty ruky', gen: 'prstů ruky', wound: 'S61.0', burn: 'T23' },
    } },
    head: { label: 'hlava a krk', parts: {
      hlava: { label: 'vlasatá část hlavy', gen: 'vlasaté části hlavy', wound: 'S01.0', burn: 'T20' },
      oblicej: { label: 'obličej / tvář', gen: 'tváře', wound: 'S01.4', burn: 'T20' },
      oko: { label: 'oční víčko a okolí oka', gen: 'očního víčka', wound: 'S01.1', burn: 'T20' },
      nos: { label: 'nos', gen: 'nosu', wound: 'S01.2', burn: 'T20' },
      ucho: { label: 'ucho', gen: 'ucha', wound: 'S01.3', burn: 'T20' },
      usta: { label: 'rty a ústa', gen: 'rtu a dutiny ústní', wound: 'S01.5', burn: 'T20' },
      krk: { label: 'krk', gen: 'krku', wound: 'S11.9', burn: 'T20' },
    } },
    chest: { label: 'hrudník a záda', trunk: true, parts: {
      hrudnik: { label: 'přední stěna hrudníku', gen: 'přední stěny hrudníku', wound: 'S21.1', burn: 'T21' },
      zada: { label: 'záda (hrudní část)', gen: 'zadní stěny hrudníku', wound: 'S21.2', burn: 'T21' },
    } },
    abdomen: { label: 'břicho a pánev', trunk: true, parts: {
      bricho: { label: 'břišní stěna', gen: 'břišní stěny', wound: 'S31.1', burn: 'T21' },
      bedra: { label: 'bedra / dolní část zad', gen: 'dolní části zad', wound: 'S31.0', burn: 'T21' },
      hyzde: { label: 'hýždě / pánev', gen: 'hýžďové krajiny', wound: 'S31.0', burn: 'T21' },
    } },
  };
  const REGION = { key: 'region', label: 'Oblast', options: Object.entries(REGIONS).map(([key, r]) => [key, r.label]) };
  // the second question offers only the parts of the region chosen above
  const PART = { key: 'place', label: 'Část', dependsOn: 'region', optionsBy: Object.fromEntries(Object.entries(REGIONS).map(([key, r]) => [key, Object.entries(r.parts).map(([part, x]) => [part, x.label])])) };
  function placeOf(p, fallbackRegion = 'lower', fallbackPart = 'stehno') {
    const region = REGIONS[p.region] || REGIONS[fallbackRegion];
    const part = region.parts[p.place] || region.parts[fallbackPart] || Object.values(region.parts)[0];
    return { ...part, limb: region.limb ? true : false, lowerLimb: region.limb === 'lower', trunk: Boolean(region.trunk) };
  }

  const BONES = {
    upper: { label: 'horní končetina', bones: {
      clavicle: { label: 'klíční kost', gen: 'klíční kosti', code: 'S42.0' },
      humerusTop: { label: 'kost pažní – horní konec (rameno)', gen: 'horního konce kosti pažní', code: 'S42.2' },
      humerus: { label: 'kost pažní – diafýza (nadloktí)', gen: 'diafýzy kosti pažní', code: 'S42.3' },
      olecranon: { label: 'loket (loketní kost)', gen: 'horního konce kosti loketní', code: 'S52.0' },
      forearm: { label: 'obě kosti předloktí', gen: 'diafýz obou kostí předloktí', code: 'S52.4' },
      radius: { label: 'distální radius (zápěstí)', gen: 'distálního konce kosti vřetenní', code: 'S52.5' },
      scaphoid: { label: 'člunková kost ruky', gen: 'člunkové kosti ruky', code: 'S62.0' },
      metacarpal: { label: 'záprstní kost', gen: 'záprstní kosti', code: 'S62.3' },
      finger: { label: 'prst ruky', gen: 'článku prstu ruky', code: 'S62.6' },
    } },
    lower: { label: 'dolní končetina', bones: {
      hip: { label: 'krček kosti stehenní (kyčel)', gen: 'krčku kosti stehenní', code: 'S72.0' },
      femur: { label: 'kost stehenní – diafýza', gen: 'diafýzy kosti stehenní', code: 'S72.3' },
      femurLow: { label: 'kost stehenní – dolní konec (nad kolenem)', gen: 'dolního konce kosti stehenní', code: 'S72.4' },
      patella: { label: 'čéška', gen: 'čéšky', code: 'S82.0' },
      tibiaTop: { label: 'kost holenní – horní konec (pod kolenem)', gen: 'horního konce kosti holenní', code: 'S82.1' },
      tibia: { label: 'kost holenní – diafýza (bérec)', gen: 'diafýzy kosti holenní', code: 'S82.2' },
      tibiaLow: { label: 'kost holenní – dolní konec', gen: 'dolního konce kosti holenní', code: 'S82.3' },
      ankleIn: { label: 'vnitřní kotník', gen: 'vnitřního kotníku', code: 'S82.5' },
      ankle: { label: 'zevní kotník', gen: 'zevního kotníku', code: 'S82.6' },
      heel: { label: 'pata (patní kost)', gen: 'patní kosti', code: 'S92.0' },
      metatarsal: { label: 'nártní kost', gen: 'nártní kosti', code: 'S92.3' },
      toe: { label: 'prst nohy', gen: 'prstu nohy', code: 'S92.5' },
    } },
    trunk: { label: 'trup a hlava', bones: {
      rib: { label: 'žebro', gen: 'žebra', code: 'S22.3' },
      ribs: { label: 'více žeber', gen: 'více žeber', code: 'S22.4' },
      pelvis: { label: 'pánev', gen: 'pánve', code: 'S32.8' },
      nose: { label: 'nosní kosti', gen: 'nosních kostí', code: 'S02.2' },
      jaw: { label: 'dolní čelist', gen: 'dolní čelisti', code: 'S02.6' },
    } },
  };
  const BONE_REGION = { key: 'boneRegion', label: 'Oblast', options: Object.entries(BONES).map(([key, r]) => [key, r.label]) };
  const FRACTURE = { key: 'bone', label: 'Kost', dependsOn: 'boneRegion', optionsBy: Object.fromEntries(Object.entries(BONES).map(([key, r]) => [key, Object.entries(r.bones).map(([bone, x]) => [bone, x.label])])) };
  function boneOf(p) {
    const region = BONES[p.boneRegion] || BONES.upper;
    const bone = region.bones[p.bone] || Object.values(region.bones)[0];
    return { ...bone, limb: p.boneRegion === 'lower' ? 'dolní končetiny' : p.boneRegion === 'upper' ? 'horní končetiny' : '' };
  }

  const DISPO = { key: 'dispo', label: 'Po ošetření', options: [['home', 'propuštění domů'], ['admit', 'hospitalizace'], ['icu', 'překlad na ICU']] };
  const dispoValue = (p) => ({ home: 'Propuštění do domácí péče (Discharged Home)', admit: 'Hospitalizace (Hospital Admission)', icu: 'Překlad na ICU (Intensive Care Unit)' })[p.dispo] || '';
  const dispoSentence = (p, c) => ({
    home: `${c.P} ${c.g('propuštěn', 'propuštěna')} do domácího ošetřování.`,
    admit: 'Indikována hospitalizace k observaci a další léčbě.',
    icu: `${c.P} ${c.g('přeložen', 'přeložena')} na jednotku intenzivní péče.`,
  })[p.dispo] || '';
  const COMPLICATIONS = { key: 'compl', label: 'Komplikace', options: [['no', 'bez komplikací'], ['yes', 's komplikacemi']] };

  const homeAdvice = (extra) => `${extra ? `${extra} ` : ''}Při zhoršení stavu, horečce, zarudnutí, otoku nebo krvácení z rány, při poruše citlivosti či prokrvení se neprodleně dostavte na urgentní příjem nebo volejte 911.`;
  const woundCare = 'Převazy rány 1× denně a při prosáknutí, rána v suchu a čistotě, kontrola na chirurgické ambulanci za 3–5 dní, extrakce stehů za 10–14 dní.';

  window.EMS_MR_PRESETS = {
    report: [
      {
        key: 'gunshot', label: 'Střelné poranění',
        params: [REGION, PART, SIDE, { key: 'canal', label: 'Střelný kanál', options: [['through', 'průstřel (vstřel i výstřel)'], ['retained', 'zástřel (projektil v těle)'], ['graze', 'tangenciální (škrábnutí)']] },
          { key: 'cause', label: 'Okolnosti', options: [['assault', 'napadení'], ['accident', 'nehoda'], ['', 'neuvedeno']] }, DISPO],
        build(p, c) {
          const place = placeOf(p); const where = `${place.gen}${sideText(p)}`;
          const canal = { through: 'vstřel a výstřel střelného kanálu, okraje ran nepravidelné', retained: 'vstřel bez výstřelu, projektil uložen v měkkých tkáních', graze: 'povrchová tangenciální střelná rána bez průniku do hlubších struktur' }[p.canal] || '';
          return {
            admission: 'EMS', chief: `Střelné poranění ${where}.`,
            hpi: `${c.P} ${c.g('přivezen', 'přivezena')} posádkou EMS po střelném poranění ${where}${p.cause === 'assault' ? ' při napadení' : p.cause === 'accident' ? ' při nehodě' : ''}. Na místě ošetřen${c.g('', 'a')} kompresivním obvazem, podána analgezie. Při přijetí při vědomí, orientovan${c.g('ý', 'á')}, udává bolest v místě poranění.`,
            condition: 'Stabilní', consciousness: 'Při vědomí', orientation: ['Osobou', 'Místem', 'Časem', 'Situací'],
            local: `V oblasti ${where} ${canal}. Bez známek aktivního tepenného krvácení, okolí rány s hematomem a otokem.`,
            neuro: place.limb ? `Periferie ${place.lowerLimb ? 'dolní' : 'horní'} končetiny prokrvená, kapilární návrat do 2 s, citlivost a hybnost ${place.lowerLimb ? 'prstů nohy' : 'prstů ruky'} zachována, periferní pulzace hmatné.` : place.trunk ? 'Bez neurologického deficitu, periferie končetin prokrvená.' : 'Bez lateralizace, zornice izokorické, fotoreakce výbavná.',
            tests: `RTG ${place.gen} ve dvou projekcích, krevní obraz, krevní skupina, koagulace.`,
            results: `Bez traumatických změn skeletu${p.canal === 'retained' ? ', projektil zobrazen v měkkých tkáních' : ''}. Bez známek poranění velkých cév. Laboratorně bez významné anemie.`,
            mainDx: c.dx(place.wound), otherDx: p.cause === 'assault' ? [c.dx('X95')] : p.cause === 'accident' ? [c.dx('W34')] : [],
            procedures: `Revize a výplach rány fyziologickým roztokem, excize nekrotických okrajů${p.canal === 'retained' ? ', extrakce projektilu' : ''}, kontrola krvácení, ${p.canal === 'graze' ? 'adaptační sutura' : 'primární sutura s ponecháním drenáže'}, sterilní krytí. Profylaxe tetanu.`,
            meds: [{ name: 'Fentanyl', dose: '100 µg', route: 'IV' }, { name: 'Cefazolin', dose: '2 g', route: 'IV' }, { name: 'Tetanový anatoxin', dose: '0,5 ml', route: 'IM' }],
            anesthesia: 'Lokální', course: `Výkon ${c.g('pacient', 'pacientka')} snesl${c.g('', 'a')} dobře, po ošetření oběhově stabilní, bolest zvládnuta analgezií.`,
            plan: woundCare, outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(p),
            summary: `${c.P} ${c.g('přijat', 'přijata')} se střelným poraněním ${where} bez poranění skeletu a velkých cév. Provedena revize a chirurgické ošetření rány, podána analgezie, ATB profylaxe a profylaxe tetanu. ${dispoSentence(p, c)}`,
            advice: homeAdvice('Klidový režim, končetinu šetřit, analgetika dle potřeby.'),
          };
        },
      },
      {
        key: 'stab', label: 'Bodné / řezné poranění',
        params: [REGION, PART, SIDE, { key: 'cause', label: 'Okolnosti', options: [['assault', 'napadení'], ['accident', 'nehoda / pracovní úraz'], ['self', 'sebepoškození']] }, DISPO],
        build(p, c) {
          const place = placeOf(p); const where = `${place.gen}${sideText(p)}`;
          return {
            admission: 'EMS', chief: `Bodné poranění ${where}.`,
            hpi: `${c.P} ${c.g('přivezen', 'přivezena')} posádkou EMS s bodným poraněním ${where}${p.cause === 'assault' ? ' ostrým předmětem při napadení' : p.cause === 'self' ? ', které si ' + c.g('způsobil', 'způsobila') + ' sám' + c.g('', 'a') : ' při nehodě'}. Krvácení na místě zastaveno kompresí.`,
            condition: 'Stabilní', consciousness: 'Při vědomí', orientation: ['Osobou', 'Místem', 'Časem', 'Situací'],
            local: `V oblasti ${where} bodná rána o délce cca 3 cm s hladkými okraji, bez aktivního krvácení${place.trunk ? ', bez známek penetrace do tělní dutiny' : ''}.`,
            neuro: place.limb ? `Periferie prokrvená, citlivost a hybnost ${place.lowerLimb ? 'prstů nohy' : 'prstů ruky'} zachována, šlachy funkční.` : 'Bez neurologického deficitu.',
            tests: place.trunk ? 'FAST, RTG hrudníku, krevní obraz.' : `RTG ${place.gen} (cizí těleso).`,
            results: place.trunk ? 'FAST negativní, bez volné tekutiny, bez pneumotoraxu.' : 'Bez cizího tělesa a bez poranění skeletu.',
            mainDx: c.dx(place.wound), otherDx: p.cause === 'assault' ? [c.dx('X99')] : p.cause === 'self' ? [c.dx('X78')] : [],
            procedures: 'Revize rány, výplach, kontrola hemostázy, sutura po vrstvách, sterilní krytí. Profylaxe tetanu.',
            meds: [{ name: 'Trimekain 1%', dose: '10 ml', route: 'lokálně' }, { name: 'Tetanový anatoxin', dose: '0,5 ml', route: 'IM' }],
            anesthesia: 'Lokální', course: 'Ošetření bez komplikací, stav stabilní.',
            plan: woundCare + (p.cause === 'self' ? ' Před propuštěním psychiatrické konzilium.' : ''), outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(p),
            summary: `${c.P} ${c.g('ošetřen', 'ošetřena')} pro bodné poranění ${where} bez poranění hlubších struktur. Provedena revize a sutura rány, profylaxe tetanu. ${dispoSentence(p, c)}`,
            advice: homeAdvice('Ránu šetřit, nenamáčet, analgetika dle potřeby.'),
          };
        },
      },
      {
        key: 'fracture', label: 'Zlomenina (zavřená)',
        params: [BONE_REGION, FRACTURE, SIDE, { key: 'care', label: 'Ošetření', options: [['cast', 'fixace sádrovou dlahou'], ['reduction', 'repozice + fixace'], ['surgery', 'indikace k operaci']] }, DISPO],
        build(p, c) {
          const f = boneOf(p); const where = `${f.gen}${sideText(p)}`;
          const care = { cast: 'Imobilizace sádrovou dlahou, elevace, chlazení.', reduction: 'Zavřená repozice v analgosedaci, kontrolní RTG s dobrým postavením úlomků, imobilizace sádrovou dlahou.', surgery: 'Dočasná imobilizace dlahou, indikace k operačnímu řešení (osteosyntéza).' }[p.care];
          return {
            chief: `Bolest a deformita po úrazu, podezření na zlomeninu ${where}.`,
            hpi: `${c.P} ${c.g('utrpěl', 'utrpěla')} úraz pádem, od té doby bolest, otok a omezená hybnost${f.limb ? ' ' + f.limb : ''}. Bez bezvědomí.`,
            condition: 'Stabilní', consciousness: 'Při vědomí', orientation: ['Osobou', 'Místem', 'Časem', 'Situací'],
            local: `V oblasti ${where} otok, palpační bolestivost, ${p.care === 'reduction' ? 'patrná deformita, ' : ''}omezená hybnost pro bolest. Kůže intaktní.`,
            neuro: f.limb ? `Periferie ${f.limb} prokrvená, citlivost a hybnost prstů zachována, pulzace hmatné.` : 'Bez neurologického deficitu.',
            tests: `RTG ve dvou projekcích${p.care === 'reduction' ? ', kontrolní RTG po repozici' : ''}.`,
            results: `Zlomenina ${where}${p.care === 'reduction' ? ' s dislokací úlomků, po repozici postavení vyhovující' : ' bez významné dislokace'}.`,
            mainDx: c.dx(f.code), procedures: care,
            meds: [{ name: 'Metamizol', dose: '1 g', route: 'IV' }].concat(p.care === 'reduction' ? [{ name: 'Midazolam', dose: '2 mg', route: 'IV' }, { name: 'Fentanyl', dose: '50 µg', route: 'IV' }] : []),
            anesthesia: p.care === 'reduction' ? 'Analgosedace' : 'Neprovedena', course: 'Po ošetření ústup bolesti, periferie bez známek útlaku.',
            plan: p.care === 'surgery' ? 'Příprava k operaci, nalačno, předoperační vyšetření.' : 'Kontrolní RTG za 7 dní, kontrola na ortopedické ambulanci, fixace celkem 4–6 týdnů.',
            outcome: c.g('Stabilizován', 'Stabilizována'), disposition: p.care === 'surgery' ? 'Hospitalizace (Hospital Admission)' : dispoValue(p),
            summary: `${c.P} ${c.g('vyšetřen', 'vyšetřena')} pro zlomeninu ${where}. ${care} ${p.care === 'surgery' ? `${c.g('Přijat', 'Přijata')} k operačnímu řešení.` : dispoSentence(p, c)}`,
            advice: homeAdvice('Končetinu držet ve zvýšené poloze, sádru nenamáčet, při otoku prstů, brnění nebo zhoršení bolesti přijít ihned na kontrolu.'),
          };
        },
      },
      {
        key: 'concussion', label: 'Otřes mozku',
        params: [{ key: 'mech', label: 'Mechanismus', options: [['fall', 'pád'], ['traffic', 'dopravní nehoda'], ['assault', 'napadení']] }, { key: 'loc', label: 'Bezvědomí', options: [['yes', 'krátké bezvědomí'], ['no', 'bez bezvědomí']] }, DISPO],
        build(p, c) {
          const mech = { fall: 'pádu', traffic: 'dopravní nehodě', assault: 'napadení' }[p.mech];
          return {
            admission: 'EMS', chief: `Poranění hlavy po ${mech}.`,
            hpi: `${c.P} ${c.g('přivezen', 'přivezena')} po ${mech} s úderem do hlavy${p.loc === 'yes' ? ', s krátkým bezvědomím a amnézií na úraz' : ', bez bezvědomí'}. Udává bolest hlavy a nauzeu, nezvracel${c.g('', 'a')}.`,
            condition: 'Stabilní', consciousness: 'Při vědomí', orientation: ['Osobou', 'Místem', 'Časem', 'Situací'],
            vitals: { gcs: '15' }, local: 'Na hlavě bez otevřeného poranění, palpačně bez krepitace, drobný hematom.',
            neuro: 'Zornice izokorické, fotoreakce výbavná, bez lateralizace, bez meningeálních příznaků, koordinace v normě.',
            tests: 'CT mozku a krční páteře.', results: 'Bez známek intrakraniálního krvácení a bez zlomeniny lebky či krční páteře.',
            mainDx: c.dx('S06.0'), otherDx: [c.dx({ fall: 'W19', traffic: 'V89.2', assault: 'Y04' }[p.mech])],
            procedures: 'Klinické a neurologické vyšetření, observace.', meds: [{ name: 'Paracetamol', dose: '1 g', route: 'IV' }, { name: 'Ondansetron', dose: '4 mg', route: 'IV' }],
            anesthesia: 'Neprovedena', course: 'Během observace stabilní neurologický nález, ústup nauzey.',
            plan: 'Neurologická observace 24 hodin, poté klidový režim.', outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(p),
            summary: `${c.P} ${c.g('vyšetřen', 'vyšetřena')} pro otřes mozku po ${mech}. CT bez traumatických změn, neurologický nález v normě. ${dispoSentence(p, c)}`,
            advice: homeAdvice('Klidový režim 7 dní, bez alkoholu a řízení vozidla, doprovod další osoby 24 hodin. Při zvracení, zhoršení bolesti hlavy, ospalosti nebo poruše vědomí volejte 911.'),
          };
        },
      },
      {
        key: 'laceration', label: 'Tržná rána – sutura',
        params: [REGION, PART, SIDE, { key: 'stitches', label: 'Počet stehů', options: [['3', '3'], ['5', '5'], ['8', '8'], ['12', '12']] }],
        build(p, c) {
          const place = placeOf(p); const where = `${place.gen}${sideText(p)}`;
          return {
            admission: 'Samostatný příchod', chief: `Tržná rána ${where}.`,
            hpi: `${c.P} se ${c.g('dostavil', 'dostavila')} s tržnou ranou ${where} po úrazu, krvácení zastaveno tlakem.`,
            condition: 'Stabilní', consciousness: 'Při vědomí', orientation: ['Osobou', 'Místem', 'Časem', 'Situací'],
            local: `V oblasti ${where} tržná rána s nerovnými okraji, mírně krvácející, bez cizího tělesa.`, neuro: 'Bez neurovaskulárního deficitu.',
            tests: '', results: '', mainDx: c.dx(place.wound),
            procedures: `Výplach a dezinfekce rány, revize, sutura ${p.stitches} stehy, sterilní krytí. Profylaxe tetanu.`,
            meds: [{ name: 'Trimekain 1%', dose: '5 ml', route: 'lokálně' }, { name: 'Tetanový anatoxin', dose: '0,5 ml', route: 'IM' }],
            anesthesia: 'Lokální', course: 'Ošetření bez komplikací.', plan: woundCare, outcome: c.g('Ošetřen', 'Ošetřena'), disposition: 'Propuštění do domácí péče (Discharged Home)',
            summary: `${c.P} ${c.g('ošetřen', 'ošetřena')} pro tržnou ránu ${where}, provedena sutura a profylaxe tetanu. ${c.g('Propuštěn', 'Propuštěna')} do domácího ošetřování.`,
            advice: homeAdvice('Ránu nenamáčet 48 hodin.'),
          };
        },
      },
      {
        key: 'intox', label: 'Intoxikace (alkohol / drogy)',
        params: [{ key: 'agent', label: 'Látka', options: [['alcohol', 'alkohol'], ['opioid', 'opioidy'], ['cocaine', 'kokain'], ['cannabis', 'kanabinoidy'], ['unknown', 'neznámá látka']] }, { key: 'naloxone', label: 'Naloxon', options: [['no', 'nepodán'], ['yes', 'podán']] }, DISPO],
        build(p, c) {
          const agent = { alcohol: ['alkoholem', 'F10.0'], opioid: ['opioidy', 'T40.2'], cocaine: ['kokainem', 'T40.5'], cannabis: ['kanabinoidy', 'T40.7'], unknown: ['neznámou látkou', 'T65.9'] }[p.agent];
          return {
            admission: 'EMS', chief: `Intoxikace ${agent[0]}.`,
            hpi: `${c.P} ${c.g('nalezen', 'nalezena')} na veřejném prostranství ve stavu zjevné intoxikace ${agent[0]}, ${c.g('přivezen', 'přivezena')} posádkou EMS.${p.naloxone === 'yes' ? ' Pro útlum dýchání podán posádkou naloxon s dobrou odezvou.' : ''}`,
            condition: 'Stabilní', consciousness: 'Somnolence', orientation: ['Osobou'],
            local: 'Bez známek zevního poranění.', neuro: 'Zornice ' + (p.agent === 'opioid' ? 'mióza' : 'izokorické') + ', bez lateralizace.',
            tests: 'Glykemie, toxikologické vyšetření moči, hladina alkoholu v krvi, EKG.', results: 'Toxikologie potvrzuje uvedenou látku, EKG sinusový rytmus.',
            mainDx: c.dx(agent[1]),
            procedures: 'Monitorace vitálních funkcí, zajištění žilního vstupu, infuzní terapie.',
            meds: [{ name: 'Fyziologický roztok', dose: '1000 ml', route: 'IV' }].concat(p.naloxone === 'yes' ? [{ name: 'Naloxon', dose: '0,4 mg', route: 'IV' }] : []),
            anesthesia: 'Neprovedena', course: `Postupné zlepšení stavu vědomí, ${c.g('pacient', 'pacientka')} na konci observace orientovan${c.g('ý', 'á')}.`,
            plan: 'Observace do odeznění intoxikace, doporučena adiktologická konzultace.', outcome: c.g('Stabilizován', 'Stabilizována'), disposition: dispoValue(p),
            summary: `${c.P} ${c.g('přijat', 'přijata')} pro intoxikaci ${agent[0]}. Po observaci a symptomatické léčbě stav stabilizován. ${dispoSentence(p, c)}`,
            advice: homeAdvice('Abstinence, doporučena konzultace adiktologa.'),
          };
        },
      },
      {
        key: 'burn', label: 'Popálenina',
        params: [REGION, PART, SIDE, { key: 'degree', label: 'Stupeň', options: [['1', 'I. stupeň'], ['2', 'II. stupeň'], ['3', 'III. stupeň']] }, { key: 'tbsa', label: 'Rozsah', options: [['2', 'do 5 %'], ['10', 'cca 10 %'], ['20', 'cca 20 %']] }, DISPO],
        build(p, c) {
          const place = placeOf(p); const where = `${place.gen}${sideText(p)}`;
          return {
            chief: `Popálenina ${where}.`,
            hpi: `${c.P} ${c.g('utrpěl', 'utrpěla')} popálení ${where}. Na místě chlazeno vodou.`,
            condition: 'Stabilní', consciousness: 'Při vědomí', orientation: ['Osobou', 'Místem', 'Časem', 'Situací'],
            local: `Popálenina ${p.degree}. stupně v oblasti ${where}, rozsah cca ${p.tbsa} % povrchu těla, ${p.degree === '1' ? 'erytém' : p.degree === '2' ? 'puchýře a ztráta epidermis' : 'hluboká nekróza'}.`,
            neuro: 'Periferie prokrvená.', tests: '', results: '',
            mainDx: c.dx(`${place.burn}.${p.degree}`),
            procedures: 'Chlazení, šetrné očištění, ošetření puchýřů, krytí hydrogelovým obvazem.',
            meds: [{ name: 'Morfin', dose: '5 mg', route: 'IV' }].concat(Number(p.tbsa) >= 10 ? [{ name: 'Ringerův roztok', dose: '1000 ml', route: 'IV' }] : []),
            anesthesia: 'Neprovedena', course: 'Po ošetření ústup bolesti.',
            plan: 'Převazy každé 2 dny, kontrola na ambulanci popáleninové péče.', outcome: c.g('Ošetřen', 'Ošetřena'), disposition: dispoValue(p),
            summary: `${c.P} ${c.g('ošetřen', 'ošetřena')} pro popáleninu ${p.degree}. stupně ${where} v rozsahu cca ${p.tbsa} % povrchu těla. ${dispoSentence(p, c)}`,
            advice: homeAdvice('Obvaz nenamáčet, popálené místo nevystavovat slunci.'),
          };
        },
      },
    ],
    surgery: [
      {
        key: 'gunshot', label: 'Ošetření střelného poranění',
        params: [REGION, PART, SIDE, { key: 'bullet', label: 'Projektil', options: [['removed', 'extrahován'], ['none', 'průstřel – bez projektilu']] }, COMPLICATIONS, { key: 'loss', label: 'Krevní ztráta', options: [['50', 'minimální (do 100 ml)'], ['300', 'cca 300 ml'], ['800', 'cca 800 ml']] }],
        build(p, c) {
          const place = placeOf(p); const where = `${place.gen}${sideText(p)}`;
          return {
            urgency: 'Akutní', preDx: c.dx(place.wound), preOther: [c.dx('X95')],
            indication: `Střelné poranění ${where}${p.bullet === 'removed' ? ' s projektilem uloženým v měkkých tkáních' : ''}, nutnost chirurgické revize a ošetření rány.`,
            procedure: `Revize a chirurgické ošetření střelné rány ${where}${p.bullet === 'removed' ? ', extrakce projektilu' : ''}`,
            anesthesia: place.trunk ? 'Celková' : 'Regionální (svodná)', position: 'na zádech', atb: 'Cefazolin 2 g IV',
            technique: `Po dezinfekci a sterilním zarouškování revize vstřelu${p.bullet === 'none' ? ' a výstřelu' : ''}. Excize nekrotických okrajů, sledování střelného kanálu, ${p.bullet === 'removed' ? 'nalezen a extrahován projektil, ' : ''}odstranění devitalizovaných tkání a cizích těles. Kontrola hemostázy, výplach fyziologickým roztokem.\n\nRána uzavřena po vrstvách s ponecháním drénu, sterilní krytí.`,
            findings: `Střelný kanál v měkkých tkáních ${where} bez poranění velkých cév, nervů a skeletu.`,
            complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: `${p.loss} ml`, drains: '1× Redon', specimen: p.bullet === 'removed' ? 'Projektil předán Policii (LSPD)' : '',
            transferTo: 'Dospávací pokoj (PACU)', meds: [{ name: 'Morfin', dose: '5 mg', route: 'IV' }, { name: 'Cefazolin', dose: '1 g', route: 'IV' }],
            plan: 'Kontrola rány a drénu, extrakce drénu za 24–48 hodin, převazy denně, ATB 24 hodin.',
            summary: `Provedena revize a chirurgické ošetření střelného poranění ${where}${p.bullet === 'removed' ? ' s extrakcí projektilu' : ''}. ${p.compl === 'yes' ? 'Výkon byl komplikován (viz výše).' : 'Výkon proběhl bez peroperačních komplikací.'} ${c.P} ${c.g('předán', 'předána')} na dospávací pokoj ve stabilizovaném stavu.`,
          };
        },
      },
      {
        key: 'appendectomy', label: 'Laparoskopická apendektomie',
        params: [{ key: 'stage', label: 'Nález', options: [['phlegm', 'flegmonózní apendicitida'], ['gangren', 'gangrenózní apendicitida'], ['perf', 'perforace s lokální peritonitidou']] }, COMPLICATIONS],
        build(p, c) {
          const stage = { phlegm: 'flegmonózní apendix bez perforace', gangren: 'gangrenózní apendix bez perforace', perf: 'perforovaný apendix s lokalizovanou peritonitidou' }[p.stage];
          return {
            urgency: 'Akutní', preDx: c.dx(p.stage === 'perf' ? 'K35.3' : 'K35.8'),
            indication: 'Klinicky a sonograficky akutní apendicitida, bolest v pravém podbřišku, elevace zánětlivých parametrů.',
            procedure: 'Laparoskopická apendektomie', anesthesia: 'Celková', position: 'na zádech', atb: 'Cefuroxim 1,5 g + Metronidazol 500 mg IV',
            technique: 'Kapnoperitoneum Veressovou jehlou, zavedení 3 portů. Apendix vyhledán, mezoapendix přerušen harmonickým skalpelem, báze apendixu ošetřena 2 klipy. Apendix extrahován v extrakčním sáčku.\n\nVýplach pravé jámy kyčelní, kontrola hemostázy, desuflace, sutura portů.',
            findings: `${stage.charAt(0).toUpperCase() + stage.slice(1)}${p.stage === 'perf' ? ', hnisavý exsudát v pravé jámě kyčelní odsán' : ''}.`,
            postDx: '', complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: 'do 50 ml', drains: p.stage === 'perf' ? '1× drén v pravé jámě kyčelní' : '', specimen: 'Apendix k histologii',
            transferTo: 'Standardní oddělení', meds: [{ name: 'Paracetamol', dose: '1 g', route: 'IV' }, { name: 'Enoxaparin', dose: '40 mg', route: 'SC' }],
            plan: 'Postupná realimentace, mobilizace týž den, kontrola ran, ATB dle nálezu.',
            summary: `Provedena laparoskopická apendektomie pro ${stage}. ${p.compl === 'yes' ? 'Výkon byl komplikován (viz výše).' : 'Výkon proběhl bez peroperačních komplikací.'} ${c.P} ${c.g('přeložen', 'přeložena')} na standardní oddělení ve stabilizovaném stavu.`,
          };
        },
      },
      {
        key: 'splenectomy', label: 'Laparotomie se splenektomií (trauma)',
        params: [{ key: 'cause', label: 'Příčina', options: [['blunt', 'tupé poranění'], ['stab', 'bodné poranění'], ['gunshot', 'střelné poranění']] }, COMPLICATIONS, { key: 'loss', label: 'Krevní ztráta', options: [['800', 'cca 800 ml'], ['1500', 'cca 1500 ml'], ['2500', 'cca 2500 ml']] }],
        build(p, c) {
          const cause = { blunt: 'tupém poranění břicha', stab: 'bodném poranění břicha', gunshot: 'střelném poranění břicha' }[p.cause];
          return {
            urgency: 'Neodkladná (emergentní)', preDx: c.dx('S36.0'), preOther: p.cause === 'blunt' ? [] : [c.dx(p.cause === 'stab' ? 'X99' : 'X95')],
            indication: `Hemoperitoneum po ${cause}, FAST pozitivní, hemodynamická nestabilita i přes tekutinovou resuscitaci.`,
            procedure: 'Explorativní laparotomie, splenektomie', anesthesia: 'Celková', position: 'na zádech', atb: 'Cefazolin 2 g IV',
            technique: `Horní střední laparotomie. V dutině břišní krev a koagula, odsáta. Zdrojem krvácení ruptura sleziny v oblasti hilu, krvácení neovladatelné. Provedena splenektomie s podvazem cév hilu.\n\nRevize dutiny břišní bez dalšího poranění orgánů. Výplach, drén do lůžka sleziny, sutura laparotomie po vrstvách.`,
            findings: 'Ruptura sleziny v oblasti hilu, ostatní nitrobřišní orgány bez poranění.',
            complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: `${p.loss} ml`, transfusion: Number(p.loss) >= 1500 ? '2 TU erymasy, 2 TU plazmy' : '', drains: '1× drén v lůžku sleziny', specimen: 'Slezina k histologii',
            transferTo: 'JIP / ICU', meds: [{ name: 'Morfin', dose: '5 mg', route: 'IV' }, { name: 'Enoxaparin', dose: '40 mg', route: 'SC' }],
            plan: 'Monitorace na JIP, kontrola krevního obrazu za 6 hodin, očkování po splenektomii (pneumokok, meningokok, Haemophilus).',
            summary: `Provedena akutní explorativní laparotomie se splenektomií pro rupturu sleziny po ${cause}. ${p.compl === 'yes' ? 'Výkon byl komplikován (viz výše).' : 'Výkon proběhl bez peroperačních komplikací.'} ${c.P} ${c.g('přeložen', 'přeložena')} na JIP.`,
          };
        },
      },
      {
        key: 'osteosynthesis', label: 'Repozice a osteosyntéza zlomeniny',
        params: [BONE_REGION, FRACTURE, SIDE, { key: 'implant', label: 'Implantát', options: [['plate', 'dlaha a šrouby'], ['nail', 'nitrodřeňový hřeb'], ['wires', 'K-dráty']] }, COMPLICATIONS],
        build(p, c) {
          const f = boneOf(p); const where = `${f.gen}${sideText(p)}`;
          const implant = { plate: 'úhlově stabilní dlahou a šrouby', nail: 'nitrodřeňovým hřebem', wires: 'Kirschnerovými dráty' }[p.implant];
          return {
            urgency: 'Akutní', preDx: c.dx(f.code),
            indication: `Dislokovaná zlomenina ${where} nevhodná ke konzervativní léčbě.`,
            procedure: `Otevřená repozice a osteosyntéza zlomeniny ${where} ${implant}`, anesthesia: 'Celková', position: 'na zádech', atb: 'Cefazolin 2 g IV',
            technique: `Turniket. Standardní přístup k místu zlomeniny, šetrná preparace s ochranou nervově-cévních struktur. Vyčištění lomné linie, anatomická repozice úlomků a dočasná fixace. Definitivní osteosyntéza ${implant}. Kontrola skiaskopem — postavení a délka implantátu vyhovující.\n\nVýplach, hemostáza, sutura po vrstvách, sterilní krytí, sádrová dlaha.`,
            findings: `Zlomenina ${where} s dislokací úlomků.`, complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: 'cca 100 ml', drains: p.implant === 'plate' ? '1× Redon' : '',
            transferTo: 'Standardní oddělení', meds: [{ name: 'Morfin', dose: '5 mg', route: 'SC' }, { name: 'Enoxaparin', dose: '40 mg', route: 'SC' }],
            plan: 'Elevace končetiny, kontrola periferie, kontrolní RTG, rehabilitace dle ortopeda, extrakce stehů za 14 dní.',
            summary: `Provedena otevřená repozice a osteosyntéza zlomeniny ${where} ${implant}. ${p.compl === 'yes' ? 'Výkon byl komplikován (viz výše).' : 'Výkon proběhl bez peroperačních komplikací.'} Pooperačně periferie bez známek útlaku.`,
          };
        },
      },
      {
        key: 'chestdrain', label: 'Hrudní drenáž',
        params: [{ key: 'kind', label: 'Indikace', options: [['ptx', 'pneumotorax'], ['htx', 'hemotorax'], ['hptx', 'hemopneumotorax']] }, SIDE, COMPLICATIONS],
        build(p, c) {
          const label = { ptx: 'traumatický pneumotorax', htx: 'traumatický hemotorax', hptx: 'traumatický hemopneumotorax' }[p.kind];
          return {
            urgency: 'Neodkladná (emergentní)', preDx: c.dx({ ptx: 'S27.0', htx: 'S27.1', hptx: 'S27.2' }[p.kind]),
            indication: `${label.charAt(0).toUpperCase() + label.slice(1)}${sideText(p)}, dušnost, pokles saturace.`,
            procedure: `Hrudní drenáž${sideText(p)}`, anesthesia: 'Lokální', position: 'polosed', atb: '',
            technique: 'Po dezinfekci a lokální anestezii incize v 5. mezižebří ve střední axilární čáře, tupá preparace nad horním okrajem žebra, pronik do pleurální dutiny, zavedení hrudního drénu 28 F. Drén fixován stehem, napojen na podtlakovou drenáž.',
            findings: p.kind === 'ptx' ? 'Po zavedení únik vzduchu, rozvinutí plíce.' : 'Po zavedení odtok krve, rozvinutí plíce.',
            complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: p.kind === 'ptx' ? 'minimální' : 'odvedeno cca 400 ml krve', drains: '1× hrudní drén 28 F',
            transferTo: 'JIP / ICU', meds: [{ name: 'Trimekain 1%', dose: '10 ml', route: 'lokálně' }, { name: 'Morfin', dose: '5 mg', route: 'IV' }],
            plan: 'Kontrolní RTG hrudníku, sledování odvodu z drénu, extrakce drénu po rozvinutí plíce a poklesu odvodu.',
            summary: `Zavedena hrudní drenáž pro ${label}${sideText(p)}. ${p.compl === 'yes' ? 'Výkon byl komplikován (viz výše).' : 'Výkon proběhl bez komplikací.'} Plíce rozvinuta.`,
          };
        },
      },
      {
        key: 'wound', label: 'Chirurgické ošetření rány',
        params: [REGION, PART, SIDE, COMPLICATIONS],
        build(p, c) {
          const place = placeOf(p); const where = `${place.gen}${sideText(p)}`;
          return {
            urgency: 'Akutní', preDx: c.dx(place.wound), indication: `Rozsáhlá rána ${where} nevhodná k ambulantnímu ošetření.`,
            procedure: `Chirurgické ošetření rány ${where}`, anesthesia: 'Lokální', position: 'na zádech',
            technique: 'Dezinfekce, sterilní zarouškování, revize rány, excize okrajů, odstranění nečistot, výplach, hemostáza. Sutura po vrstvách, sterilní krytí.',
            findings: 'Rána bez poranění šlach, nervů a cév.', complications: p.compl === 'yes' ? 'Ano – doplňte' : '', bloodloss: 'minimální',
            transferTo: 'Ambulantní propuštění', plan: woundCare,
            summary: `Provedeno chirurgické ošetření rány ${where}. ${p.compl === 'yes' ? 'Výkon byl komplikován (viz výše).' : 'Výkon proběhl bez komplikací.'}`,
          };
        },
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
            disposition: 'Propuštění do domácí péče (Discharged Home)', incapacity: 'Ano – vystaveno potvrzení',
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
            procedures: 'Neprovedeny', tests: 'CT mozku a krční páteře — bez traumatických změn.',
            condition: 'Zlepšený', status: 'Neurologicky bez deficitu, GCS 15.',
            regime: 'Klidový režim 7 dní, bez alkoholu, bez řízení vozidla 7 dní, omezit práci s obrazovkou.', followup: 'Kontrola u ošetřujícího lékaře za 7 dní.',
            warning: 'Zvracení, zhoršení bolesti hlavy, ospalost, porucha řeči nebo hybnosti — ihned volat 911.',
            disposition: 'Propuštění do domácí péče (Discharged Home)', incapacity: 'Ano – vystaveno potvrzení',
          };
        },
      },
      {
        key: 'fracture', label: 'Po ošetření zlomeniny',
        params: [BONE_REGION, FRACTURE, SIDE, { key: 'care', label: 'Léčba', options: [['surgery', 'osteosyntéza'], ['cast', 'konzervativně (sádra)']] }],
        build(p, c) {
          const f = boneOf(p); const where = `${f.gen}${sideText(p)}`;
          return {
            mainDx: c.dx(f.code), reason: `Zlomenina ${where} po úrazu.`,
            course: `${c.P} ${c.g('přijat', 'přijata')} pro zlomeninu ${where}. ${p.care === 'surgery' ? 'Provedena otevřená repozice a osteosyntéza bez komplikací, pooperační průběh nekomplikovaný.' : 'Ošetřeno konzervativně repozicí a sádrovou fixací.'} Periferie bez známek útlaku, bolest zvládnuta analgezií, ${c.g('pacient', 'pacientka')} mobilní.`,
            procedures: p.care === 'surgery' ? `Otevřená repozice a osteosyntéza zlomeniny ${where}.` : 'Zavřená repozice, sádrová fixace.',
            tests: 'RTG po výkonu — postavení úlomků vyhovující.', condition: 'Zlepšený', status: 'Periferie prokrvená, citlivost a hybnost zachována.',
            regime: 'Končetinu nezatěžovat, elevace, fixace 4–6 týdnů, rehabilitace dle ortopeda.', followup: 'Kontrolní RTG a kontrola na ortopedické ambulanci za 7 dní.',
            warning: 'Otok, brnění nebo zblednutí prstů, zhoršení bolesti — ihned na kontrolu.',
            disposition: 'Propuštění do domácí péče (Discharged Home)', incapacity: 'Ano – vystaveno potvrzení',
          };
        },
      },
    ],
    sickleave: [
      {
        key: 'injury', label: 'Po úrazu',
        params: [{ key: 'work', label: 'Pracovní úraz', options: [['no', 'ne'], ['yes', 'ano']] }],
        build(p) {
          return { cause: p.work === 'yes' ? 'Pracovní úraz' : 'Úraz', outings: 'Nepovoleny', regime: 'Klidový režim, šetřit poraněnou část těla, bez fyzické zátěže a řízení vozidla.' };
        },
      },
      {
        key: 'postop', label: 'Po operaci',
        params: [],
        build() {
          return { cause: 'Nemoc', outings: 'Povoleny', regime: 'Šetřící režim po operaci, bez zvedání břemen nad 5 kg, převazy ran dle doporučení.' };
        },
      },
      {
        key: 'illness', label: 'Akutní onemocnění',
        params: [],
        build() {
          return { cause: 'Nemoc', outings: 'Povoleny', regime: 'Klidový režim, dostatek tekutin, léčba dle doporučení lékaře.' };
        },
      },
    ],
  };
})();

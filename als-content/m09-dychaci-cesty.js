import { P, CAP, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'dychaci-cesty', title: 'Pokročilé dýchací cesty a ventilace', summary: 'Obtížné dýchací cesty, preoxygenace, RSI, intubace, supraglotické pomůcky, koniotomie, ventilátor a CPAP.',
  lessons: [
    L('dc-hodnoceni', 'Hodnocení a příprava', 14, 'Předvídat obtížnou intubaci a vyhnout se „zabijákům“ v okolí intubace.', [
      T(['LEMON', 'Hledáš'], [
        ['L – Look (pohled)', 'Trauma obličeje, vousy, obezita, malá brada, velký jazyk, krev'],
        ['E – Evaluate 3-3-2', '3 prsty mezi řezáky, 3 prsty brada–jazylka, 2 prsty jazylka–štítná chrupavka'],
        ['M – Mallampati', 'Kolik je vidět z hrdla při otevřených ústech'],
        ['O – Obstrukce', 'Otok, cizí těleso, epiglotitida, krvácení, popálení'],
        ['N – Neck (krk)', 'Imobilizace páteře, omezená hybnost krku'],
      ], 'Obtížná laryngoskopie – LEMON'),
      T(['Fyziologický zabiják', 'Co hrozí', 'Než začneš'], [
        ['Hypoxie', 'Desaturace během pokusu', 'Preoxygenace 3 min, apnoická oxygenace, cíl SpO₂ ≥ 94 % (ideálně přes 95 %)'],
        ['Hypotenze', 'Zástava po indukci (léky + přetlaková ventilace)', 'Tekutiny, vazopresor připravený (push-dose adrenalin), šetrné dávky indukce, ketamin'],
        ['Metabolická acidóza', 'Pacient kompenzuje rychlým dýcháním – po intubaci CO₂ vyletí', 'Nastavit vysokou ventilaci po intubaci, zvážit, jestli intubovat vůbec'],
        ['Pravostranné selhání', 'PE, plicní hypertenze – kolaps po přetlaku', 'Minimální dávky, vazopresor'],
      ], '„Resuscitate before you intubate“'),
      S('Preoxygenace a apnoická oxygenace', [
        'Pozice: **ucho na úrovni hrudní kosti** (u obézních polštáře pod ramena), hlava 20–30° výš, pokud to páteř dovolí.',
        'Kyslíková maska s rezervoárem 15 l/min (lépe „flush“ rychlost) **+ nosní kanyla 15 l/min** na celou dobu, minimálně 3 minuty nebo 8 vitálních dechů.',
        'Nedostatečně dýchající pacient → vak s maskou s PEEP ventilem 5–10 cmH₂O, šetrně.',
        'Nosní kanyla zůstává **i během laryngoskopie** – apnoická oxygenace prodlouží čas do desaturace.',
      ]),
      B('tip', 'Plán A–B–C–D vždy nahlas', 'A: intubace (max. 2–3 pokusy). B: supraglotická pomůcka. C: vak + maska ve dvou lidech s pomůckami. D: chirurgická koniotomie. Řekni ho týmu **dřív**, než začneš.'),
    ], [
      Q('Co znamená „resuscitate before you intubate“?', ['Nejdřív KPR', 'Upravit hypoxii a hypotenzi dřív, než podáš indukci', 'Intubovat co nejrychleji', 'Nepreoxygenovat'], 1, 'Indukce a přetlak zhorší oběh i oxygenaci.'),
      Q('K čemu je nosní kanyla 15 l/min během laryngoskopie?', ['K ničemu', 'Apnoická oxygenace – oddálí desaturaci', 'Ke zvlhčení', 'K měření EtCO₂'], 1, 'Kyslík difunduje do alveolů i bez dýchání.'),
      Q('Co patří do hodnocení LEMON?', ['Glykemie', 'Pravidlo 3-3-2', 'Tlak krve', 'Teplota'], 1, 'Anatomie krku a úst.'),
    ]),

    L('dc-rsi', 'RSI – léky a postup', 18, 'Rychlý úvod do anestezie v terénu krok za krokem.', [
      S('7 P (RSI)', [
        '**Příprava:** pomůcky (laryngoskop / videolaryngoskop, kanyly 7,0–8,0, bougie, odsávačka, SGA, set na koniotomii), léky natažené a popsané, monitor, kapnografie, plán A–D nahlas.',
        '**Preoxygenace** 3 min + apnoická oxygenace.',
        '**Před-optimalizace:** tekutiny, vazopresor, pozice.',
        '**Paralýza s indukcí:** indukční lék a hned relaxans.',
        '**Poloha a průchod:** 45–60 s počkat na nástup relaxace, laryngoskopie, kanyla za hlasivky.',
        '**Potvrzení:** **kapnografie s křivkou**, poslech, zvedání hrudníku; zafixovat, zapsat hloubku (u zubů obvykle 21–23 cm).',
        '**Péče po intubaci:** sedace a analgezie, ventilátor, tlak, 12svod, opakovaně EtCO₂.',
      ]),
      D([
        ['Ketamin', '1–2 mg/kg i.v. (u šoku 0,5–1 mg/kg)', 'Indukce – drží tlak, bronchodilatace; první volba u šoku a astmatu'],
        ['Etomidát', '0,3 mg/kg i.v. (u šoku 0,15)', 'Indukce – hemodynamicky stabilní'],
        ['Propofol', '1–2 mg/kg i.v.', 'Jen u stabilního pacienta – výrazně snižuje tlak'],
        ['Rokuronium', '1–1,2 mg/kg i.v.', 'Relaxace ~45–60 s, trvá 45–60 min'],
        ['Sukcinylcholin', '1,5 mg/kg i.v.', 'Relaxace ~45 s, trvá ~10 min; kontraindikace viz níže'],
        ['Fentanyl', '1–3 µg/kg i.v.', 'Analgezie, utlumení reakce na laryngoskopii (pozor u šoku)'],
      ], 'RSI – léky (dospělý)'),
      T(['Sukcinylcholin NE', 'Proč'], [
        ['Hyperkalémie (dialýza, crush, rhabdomyolýza)', 'Zvýší draslík o 0,5 mmol/l a víc – zástava'],
        ['Popáleniny a crush **starší než 24 hodin**, dlouhá imobilizace, denervace (míšní léze)', 'Masivní uvolnění draslíku'],
        ['Nervosvalová onemocnění, maligní hypertermie v anamnéze', 'Riziko život ohrožující reakce'],
      ]),
      S('Péče po intubaci (sedace)', [
        'Ketamin 1–2 mg/kg/h nebo bolusy, **fentanyl** 25–100 µg bolusy, **midazolam** 2–5 mg (pozor na tlak), propofol jen u stabilních.',
        'Po rokuroniu pacient zůstává ochrnutý – **musí** mít sedaci (jinak je vzhůru a nemůže to dát najevo).',
      ]),
      B('danger', 'Pokus o intubaci', 'Každý pokus max. **30 s nebo do poklesu SpO₂ pod 93 %**. Pak ventilovat vakem / SGA a znovu oxygenovat. Po 2–3 neúspěšných pokusech plán B.'),
    ], [
      Q('Pacient v šoku potřebuje RSI. Indukční lék první volby?', ['Propofol 2 mg/kg', 'Ketamin ve snížené dávce', 'Midazolam 15 mg', 'Žádný'], 1, 'Ketamin podporuje tlak.'),
      Q('Dávka rokuronia pro RSI?', ['0,1 mg/kg', '1–1,2 mg/kg', '5 mg/kg', '50 mg vždy'], 1, 'Vyšší dávka = rychlejší nástup.'),
      Q('Crush syndrom po 2 dnech zavalení. Relaxans?', ['Sukcinylcholin', 'Rokuronium', 'Oba stejně', 'Žádné'], 1, 'Sukcinylcholin by zvedl draslík.'),
      Q('Jak dlouho může trvat jeden pokus o intubaci?', ['2 minuty', 'Max. 30 s nebo do SpO₂ pod 93 %', 'Dokud se nepovede', '5 minut'], 1, 'Pak reoxygenovat.'),
      Q('Proč musí ochrnutý pacient po rokuroniu dostávat sedaci?', ['Kvůli tlaku', 'Jinak může být při vědomí a ochrnutý', 'Kvůli EKG', 'Není potřeba'], 1, 'Awareness – vědomí v paralýze je trauma.'),
    ]),

    L('dc-pomucky', 'Intubace, SGA a potvrzení', 14, 'Videolaryngoskop, bougie, i-gel / King LT a kontrola polohy.', [
      T(['Pomůcka', 'Kdy', 'Pozor'], [
        ['Videolaryngoskop', 'První volba většiny protokolů, trauma krku, obtížné DC', 'Krev a zvratky zakryjí kameru – odsávat (SALAD technika)'],
        ['Bougie (zavaděč)', 'Vidíš jen zadní část hlasivek', 'Cítíš „drncání“ po prstencích průdušnice, kanylu navlékni po bougie'],
        ['i-gel / supraglotické pomůcky', 'Plán B, KPR (stejně dobré jako intubace), neúspěšná intubace', 'Nechrání 100 % před aspirací'],
        ['King LT (laryngeální tubus)', 'Alternativa SGA', 'Nafouknout manžety podle návodu'],
      ]),
      CAP('normal', 'Správná poloha kanyly: stálá kapnografická křivka.'),
      CAP('esophageal', 'Kanyla v jícnu: křivka zmizí – vytáhnout a ventilovat.'),
      S('Potvrzení a zajištění', [
        '**Kapnografie s křivkou** – minimálně 6 dechů se stálou křivkou.',
        'Poslech: obě plíce, nad žaludkem ticho. Oslabené vlevo → kanyla v pravém bronchu, povytáhnout o 1–2 cm.',
        'Fixace (držák), zapsat hloubku u zubů.',
        'Při **každém přesunu** pacienta znovu zkontroluj kapnografii.',
      ]),
      B('rp', 'V RP', '/me zavádí kanylu pod kontrolou videolaryngoskopu a napojuje kapnometr  →  /do Ukazuje kapnometr pravidelnou křivku?'),
    ], [
      Q('Po intubaci slyšíš dýchání jen vpravo. Pravděpodobně:', ['Kanyla v jícnu', 'Kanyla v pravém bronchu – povytáhnout', 'Pneumotorax vpravo', 'Normál'], 1, 'Pravý bronchus je přímější.'),
      Q('Jaká pomůcka je vhodná při KPR místo intubace?', ['Žádná', 'Supraglotická pomůcka (i-gel)', 'Jen nosní kanyla', 'Tracheostomie'], 1, 'SGA umožní nepřerušované komprese.'),
    ]),

    L('dc-cico', 'Nelze intubovat, nelze ventilovat – koniotomie', 12, 'Poslední krok plánu: chirurgický přístup přes krikotyreoidní membránu.', [
      P('**CICO** (cannot intubate, cannot oxygenate) = selhal plán A, B i C a saturace klesá. Rozhodnutí musí přijít **včas**, ne až při zástavě.'),
      S('Skalpel – bougie – kanyla', [
        'Hlava v záklonu (pokud možno), nedominantní ruka fixuje hrtan (štítnou chrupavku).',
        'Nahmatej **krikotyreoidní membránu** (prohlubeň mezi štítnou a prstencovou chrupavkou). Když ji nenahmatáš (obezita, otok) → **svislý řez kůží 8–10 cm**, prsty roztáhnout a nahmatat.',
        '**Příčný bodný řez** membránou skalpelem (ostří k sobě), otočit skalpel o 90° (ostří ke straně nohou).',
        'Podél skalpelu zavést **bougie** do průdušnice.',
        'Po bougie zasunout **kanylu 6,0** s manžetou, nafouknout, ventilovat, **potvrdit kapnografií**.',
      ]),
      B('danger', 'Jehlová koniotomie', 'Jehlová koniotomie u dospělých má vysoké selhání; u dětí do ~10 let se dává přednost jehle (chirurgická je kontraindikovaná). Postupuj podle protokolu.'),
    ], [
      Q('Kdy přistoupit ke koniotomii?', ['Až po zástavě', 'Když nejde intubace ani oxygenace jinými prostředky a saturace klesá', 'Vždy jako první', 'Nikdy v terénu'], 1, 'CICO situace.'),
      Q('Co zavádíš po řezu membránou jako první vodič?', ['Prst', 'Bougie', 'Žaludeční sondu', 'Nic'], 1, 'Technika skalpel–bougie–kanyla.'),
      Q('Kde je krikotyreoidní membrána?', ['Nad štítnou chrupavkou', 'Mezi štítnou a prstencovou chrupavkou', 'Pod hrudní kostí', 'Na zátylku'], 1, 'Prohlubeň pod „ohryzkem“.'),
    ]),

    L('dc-ventilator', 'Ventilátor a CPAP v terénu', 16, 'Výchozí nastavení, bezpečné objemy a neinvazivní ventilace.', [
      T(['Parametr', 'Výchozí nastavení (dospělý)'], [
        ['Režim', 'Objemově řízený (AC/VC) nebo tlakově řízený podle přístroje'],
        ['Dechový objem', '**6–8 ml/kg ideální hmotnosti** (muž ~180 cm ≈ 450–550 ml)'],
        ['Frekvence', '12–16/min, upravit podle EtCO₂ (cíl 35–45 mmHg)'],
        ['PEEP', '5 cmH₂O, při hypoxii zvyšovat (8–10)'],
        ['FiO₂', 'Začít 100 %, pak titrovat na SpO₂ 92–98 %'],
        ['Tlak plató', 'Pod 30 cmH₂O'],
      ]),
      T(['Situace', 'Úprava'], [
        ['Astma / CHOPN na ventilátoru', 'Nízká frekvence (8–10), dlouhý výdech (I:E 1:4), nízký PEEP – riziko „air trappingu“; při kolapsu tlaku **odpojit a stlačit hrudník**'],
        ['Metabolická acidóza (DKA, otrava aspirinem)', 'Vysoká minutová ventilace – udržet předchozí kompenzaci'],
        ['Poranění mozku', 'EtCO₂ 35–40, krátká mírná hyperventilace (30–35) jen při známkách herniace'],
      ]),
      S('CPAP / BiPAP (neinvazivní)', [
        'Indikace: plicní edém, exacerbace CHOPN, astma (opatrně), pneumonie s hypoxií – pacient při vědomí a spolupracuje.',
        'Začni **CPAP 5 cmH₂O**, zvyšuj po 2–3 do 10.',
        'Těsná maska, vysvětlit pacientovi, zvážit malou dávku anxiolytika (midazolam 1 mg).',
        'Selhání (zhoršení vědomí, únava, SpO₂ klesá) → intubace.',
      ]),
      CAP('cleft', 'Pacient „bojuje“ s ventilátorem – sedace.'),
    ], [
      Q('Dechový objem pro ventilovaného dospělého?', ['10–15 ml/kg', '6–8 ml/kg ideální hmotnosti', '2 ml/kg', '1000 ml vždy'], 1, 'Ochrana plic.'),
      Q('Astmatik na ventilátoru, náhle klesne tlak a stoupají tlaky v okruhu. Co uděláš?', ['Zvýšíš frekvenci', 'Odpojíš od ventilátoru a necháš vydechnout (stlačíš hrudník)', 'Podáš furosemid', 'Nic'], 1, 'Dynamická hyperinflace (auto-PEEP).'),
      Q('Startovní CPAP u plicního edému?', ['5 cmH₂O', '25 cmH₂O', '0', '50 cmH₂O'], 0, 'Postupně do 10.'),
    ]),
  ],
};

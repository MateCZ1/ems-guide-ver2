import { P, CAP, T, S, B, Q, L } from './_h.js';

export default {
  id: 'kapnografie', title: 'Kapnografie', summary: 'Křivka EtCO₂: potvrzení intubace, kvalita KPR, ROSC, astma, hypoventilace a metabolické stavy.',
  lessons: [
    L('cap-zaklad', 'Normální kapnogram a co měří', 12, 'Čtyři fáze křivky a proč je EtCO₂ „ventilace, perfuze a metabolismus v jednom“.', [
      P('Kapnografie měří CO₂ ve vydechovaném vzduchu. Hodnota na konci výdechu (**EtCO₂**) je normálně **35–45 mmHg**. Aby se CO₂ objevil v dechu, musí ho tělo **vyrobit** (metabolismus), krev ho musí **přinést do plic** (perfuze) a plíce ho musí **vydechnout** (ventilace). Když se jedno pokazí, změní se křivka.'),
      CAP('normal', 'Normální kapnogram: rychlý vzestup, téměř vodorovné plató, prudký pokles při nádechu na nulu.'),
      T(['Fáze', 'Co se děje'], [
        ['I – základní linie (0)', 'Nádech / mrtvý prostor bez CO₂'],
        ['II – vzestup', 'Začátek výdechu, mísení vzduchu z cest a alveolů'],
        ['III – plató', 'Vzduch z alveolů; konec plató = EtCO₂'],
        ['IV – pokles', 'Nádech – CO₂ klesá na nulu'],
      ]),
      P('U spontánně dýchajícího pacienta měříš nosní kanylou s odběrem CO₂, u intubovaného nebo s supraglotickou pomůckou adaptérem mezi kanylou a vakem / ventilátorem.'),
      B('tip', 'Rychlé čtení', '**Výška** = kolik CO₂ (ventilace × perfuze). **Šířka a frekvence** = dýchání. **Tvar** = průchodnost dýchacích cest. **Základní linie** = zpětné vdechování.'),
    ], [
      Q('Normální EtCO₂ je:', ['10–20 mmHg', '35–45 mmHg', '60–80 mmHg', '95–100 %'], 1, 'Odpovídá normálnímu pCO₂ v krvi (o 2–5 mmHg vyšší).'),
      Q('Co musí fungovat, aby byl CO₂ v dechu?', ['Jen plíce', 'Metabolismus, krevní oběh a ventilace', 'Jen srdce', 'Jen ledviny'], 1, 'Proto kapnografie ukazuje i kvalitu KPR.'),
    ]),

    L('cap-airway', 'Dýchací cesty a ventilace', 14, 'Potvrzení intubace, dislokace kanyly, bronchospasmus, hypo- a hyperventilace.', [
      P('**Kontinuální kapnografie s křivkou je zlatý standard potvrzení polohy endotracheální kanyly** (AHA). Poslech ani zamlžení kanyly nestačí.'),
      CAP('esophageal', 'Intubace do jícnu: po pár dechech nulová křivka. Kanylu ihned vytáhnout.'),
      CAP('dislodged', 'Dislokace kanyly během transportu: křivka náhle zmizí.'),
      CAP('shark', 'Bronchospasmus (astma, CHOPN, anafylaxe): „žraločí ploutev“ – pomalý šikmý vzestup bez plató.'),
      CAP('hyper', 'Hyperventilace: nízké EtCO₂ a vysoká frekvence (panika, bolest, kompenzace acidózy, nebo příliš rychlá ruční ventilace).'),
      CAP('hypo', 'Hypoventilace: vysoké EtCO₂, pomalé dýchání (opioidy, sedativa, únava při astmatu).'),
      CAP('rebreath', 'Zvýšená základní linie: zpětné vdechování CO₂ (vadný ventil, příliš malý průtok).'),
      CAP('cleft', 'Zářez v plató: intubovaný pacient se probouzí a dýchá „proti“ ventilátoru – potřebuje sedaci.'),
      S('Náhlé zhoršení intubovaného pacienta – DOPE', [
        '**D**islokace kanyly (kapnografie zmizela?)',
        '**O**bstrukce (hlen, krev, zalomená kanyla – odsát)',
        '**P**neumotorax (tenzní – jednostranně oslabené dýchání, hypotenze)',
        '**E**quipment – vybavení (kyslík, ventilátor, vak, konektory)',
        'Pokud nevíš: **odpoj ventilátor a ventiluj vakem**.',
      ]),
      B('danger', 'Hyperventilace zabíjí', 'Při ruční ventilaci záchranáři skoro vždy ventilují moc rychle. U poranění mozku a při KPR to snižuje průtok krve mozkem a srdcem. Cíl u intubovaného: **10 dechů/min, EtCO₂ 35–45 mmHg**.'),
    ], [
      Q('Jak podle AHA nejlépe potvrdíš polohu endotracheální kanyly?', ['Poslechem', 'Kontinuální kapnografií s křivkou', 'Zamlžením kanyly', 'Saturací'], 1, 'Křivka EtCO₂ dokazuje, že kanyla je v dýchacích cestách.'),
      Q('Křivka vypadá jako „žraločí ploutev“. Co to znamená?', ['Intubace do jícnu', 'Bronchospasmus', 'ROSC', 'Hyperventilace'], 1, 'Obstrukce dolních cest dýchacích.', { capno: 'shark' }),
      Q('Intubovanému pacientovi během transportu náhle zmizí křivka EtCO₂ a klesá saturace. První myšlenka?', ['Je to v pořádku', 'Dislokace kanyly', 'Hyperkalémie', 'Hypoglykémie'], 1, 'DOPE – D jako dislokace.'),
      Q('Pacient po heroinu: EtCO₂ 65 mmHg, dechová frekvence 6/min. Diagnóza?', ['Hyperventilace', 'Hypoventilace', 'Bronchospasmus', 'Normál'], 1, 'Útlum dýchání – naloxon a ventilace.'),
    ]),

    L('cap-kpr', 'Kapnografie při resuscitaci a u metabolických stavů', 12, 'Kvalita kompresí, ROSC, kdy ukončit KPR a co říká nízké EtCO₂ u spontánně dýchajícího.', [
      CAP('cpr', 'Během kvalitní KPR je EtCO₂ obvykle 10–20 mmHg.'),
      CAP('rosc', 'ROSC: náhlý vzestup EtCO₂ (často nad 35–40 mmHg) – často dřív, než nahmatáš pulz.'),
      T(['EtCO₂ při KPR', 'Význam'], [
        ['Pod 10 mmHg', 'Nekvalitní komprese (vystřídat, hlouběji, rychleji) nebo velmi špatná prognóza'],
        ['10–20 mmHg', 'Kvalitní KPR'],
        ['Náhlý vzestup nad 35–40', 'Pravděpodobný ROSC – zkontroluj pulz při další kontrole rytmu'],
        ['Pod 10 mmHg po 20 min ALS', 'Jeden z faktorů pro rozhodnutí o ukončení resuscitace (nikdy ne jediný)'],
      ]),
      CAP('kussmaul', 'Kussmaulovo dýchání u diabetické ketoacidózy: nízké EtCO₂, hluboké rychlé dechy (kompenzace acidózy).'),
      T(['Spontánně dýchající pacient s nízkým EtCO₂', 'Na co myslet'], [
        ['Rychlé dýchání, panika', 'Hyperventilace z úzkosti – ale vylučovat jiné příčiny'],
        ['Rychlé hluboké dýchání, aceton, vysoká glykemie', 'DKA'],
        ['Horečka, hypotenze, tachykardie', 'Sepse (EtCO₂ pod 25 mmHg koreluje se zvýšeným laktátem)'],
        ['Náhlá dušnost, tachykardie, normální plíce', 'Plicní embolie (mrtvý prostor)'],
        ['Šok, krvácení', 'Nízká perfuze'],
      ]),
      B('tip', 'Nepřerušuj kvůli pulzu', 'Když během KPR EtCO₂ vyletí nahoru, dokonči 2minutový cyklus a pak zkontroluj rytmus a pulz. Nepřerušuj komprese jen kvůli číslu.'),
    ], [
      Q('Během KPR klesne EtCO₂ na 8 mmHg. Co uděláš?', ['Nic', 'Zkontroluješ kvalitu kompresí, vystřídáš komprimujícího', 'Ukončíš KPR', 'Podáš atropin'], 1, 'Nízké EtCO₂ = málo průtoku – lepší komprese.'),
      Q('EtCO₂ během KPR náhle stoupne z 15 na 42 mmHg. Pravděpodobně:', ['Dislokace kanyly', 'ROSC', 'Hypoventilace', 'Chyba přístroje'], 1, 'Obnovený oběh přinese do plic hodně CO₂.', { capno: 'rosc' }),
      Q('Rychlé hluboké dýchání, glykemie 30 mmol/l, EtCO₂ 18 mmHg:', ['Hypoventilace', 'Kussmaulovo dýchání u DKA', 'Astma', 'Opioidy'], 1, 'Respirační kompenzace metabolické acidózy.'),
    ]),
  ],
};

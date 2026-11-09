import { P, ECG, T, S, B, Q, L } from './_h.js';

export default {
  id: 'ekg-cteni', title: 'Čtení EKG krok za krokem', summary: 'Papír a kalibrace, systematický postup v 6 krocích, intervaly a rozlišení úzkého a širokého komplexu.',
  lessons: [
    L('ekg-zaklad', 'Elektrická cesta srdce a EKG papír', 12, 'Odkud se bere každá vlna a jak měřit čas na papíře.', [
      P('Vzruch vzniká v **SA uzlu** (pravá síň), šíří se síněmi (**vlna P**), zdrží se v **AV uzlu** (úsek PR – čas na naplnění komor), projde Hisovým svazkem a Tawarovými raménky do komor (**komplex QRS**) a komory se zotaví (**vlna T**).'),
      T(['Část křivky', 'Co znamená', 'Normál'], [
        ['Vlna P', 'Depolarizace síní', 'Pozitivní ve II, před každým QRS'],
        ['Interval PR', 'Od začátku P po začátek QRS – průchod AV uzlem', '0,12–0,20 s (3–5 malých čtverečků)'],
        ['Komplex QRS', 'Depolarizace komor', 'Do 0,12 s (méně než 3 malé čtverečky)'],
        ['Úsek ST', 'Komory jsou celé depolarizované', 'Na izolinii'],
        ['Vlna T', 'Repolarizace komor', 'Souhlasná s QRS'],
        ['Interval QT', 'Celá elektrická systola komor', 'QTc pod ~450 ms (muž), ~460 ms (žena)'],
      ]),
      T(['Na papíře (25 mm/s, 10 mm/mV)', 'Hodnota'], [
        ['1 malý čtvereček (1 mm)', '0,04 s / 0,1 mV'],
        ['1 velký čtvereček (5 mm)', '0,20 s / 0,5 mV'],
        ['5 velkých čtverců', '1 sekunda'],
        ['Kalibrační obdélník', '10 mm vysoký = 1 mV'],
      ]),
      ECG('nsr', 'Normální sinusový rytmus: každé P následuje QRS, PR stejné, frekvence 60–100/min.'),
      B('tip', 'Kardiostimulační hierarchie', 'Když vypadne vyšší „pacemaker“, převezme ho nižší s pomalejší frekvencí: SA uzel 60–100/min → AV junkce 40–60/min → komory 20–40/min. Podle frekvence únikového rytmu poznáš, odkud pochází.'),
    ], [
      Q('Co znázorňuje komplex QRS?', ['Depolarizaci síní', 'Depolarizaci komor', 'Repolarizaci komor', 'Průchod AV uzlem'], 1, 'QRS = komory se aktivují.'),
      Q('Jak dlouhý je normální interval PR?', ['0,04–0,08 s', '0,12–0,20 s', '0,20–0,40 s', 'Nad 0,40 s'], 1, '3–5 malých čtverečků.'),
      Q('Kolik sekund odpovídá jednomu velkému čtverci při 25 mm/s?', ['0,04 s', '0,10 s', '0,20 s', '1 s'], 2, '5 mm × 0,04 s = 0,20 s.'),
      Q('Jakou frekvenci má typicky únikový rytmus z komor?', ['60–100/min', '40–60/min', '20–40/min', '150/min'], 2, 'Čím níž pacemaker, tím pomalejší.'),
    ]),

    L('ekg-6-kroku', 'Systematický postup: 6 otázek', 14, 'Každý pásek čti stejně – a nic nepřehlédneš.', [
      P('Nejčastější chyba je „poznat rytmus od oka“. Profesionál projde pásek **vždy stejně**, i když mu to připadá jasné.'),
      S('6 kroků čtení rytmu', [
        '**Pacient:** má pulz? Je stabilní? (Monitor léčí člověka, ne obrázek.)',
        '**Frekvence:** pravidelný rytmus = 300 ÷ počet velkých čtverců mezi R. Nepravidelný = počet QRS na 6s pásku × 10.',
        '**Pravidelnost:** jsou vzdálenosti R–R stejné? Pravidelně nepravidelné (skupiny), nebo zcela nepravidelné?',
        '**Vlny P:** jsou? Vypadají stejně? Je před každým QRS jedna P? Jsou P bez QRS?',
        '**Interval PR:** normální, prodloužený, prodlužující se, nebo bez vztahu k QRS?',
        '**QRS:** úzký (pod 0,12 s), nebo široký? Pak teprve ST, T a QT.',
      ]),
      T(['Velkých čtverců mezi R', 'Frekvence'], [['1', '300'], ['2', '150'], ['3', '100'], ['4', '75'], ['5', '60'], ['6', '50']], 'Rychlé počítání frekvence („300–150–100–75–60–50“)'),
      ECG('afib', 'Zcela nepravidelný rytmus bez P vln, úzké QRS → fibrilace síní.'),
      ECG('avb1', 'Pravidelný rytmus, P před každým QRS, ale PR přes 0,20 s → AV blokáda I. stupně.'),
      B('rp', 'V RP', '/me sleduje monitor a počítá komplexy na šestisekundovém pásku  →  /do Je rytmus pravidelný? Jsou vidět vlny P?'),
    ], [
      Q('Mezi dvěma R kmity jsou přesně 3 velké čtverce. Jaká je frekvence?', ['60/min', '75/min', '100/min', '150/min'], 2, '300 ÷ 3 = 100.'),
      Q('Jak spočítáš frekvenci u nepravidelného rytmu?', ['300 ÷ velké čtverce', 'Počet QRS na 6s pásku × 10', 'Odhadem', 'Podle SpO₂'], 1, 'Metoda 6 sekund funguje i u nepravidelných rytmů.'),
      Q('Který krok je vždy první?', ['Změřit QRS', 'Podívat se na pacienta a pulz', 'Spočítat frekvenci', 'Najít vlny P'], 1, 'Stejný obrázek u pacienta s pulzem a bez pulzu znamená úplně jinou léčbu.'),
      Q('Co vidíš na pásku?', ['Sinusový rytmus', 'Fibrilace síní', 'AV blokáda III. stupně', 'Komorová tachykardie'], 1, 'Nepravidelně nepravidelný rytmus bez P vln, úzké QRS.', { ecg: 'afib' }),
    ]),

    L('ekg-intervaly', 'Osa, intervaly a QTc', 12, 'Elektrická osa ze dvou svodů a proč hlídat QT.', [
      P('**Elektrická osa** (směr šíření vzruchu komorami) se v terénu určuje rychle ze svodů **I a aVF**:'),
      T(['Svod I', 'Svod aVF', 'Osa', 'Typické příčiny'], [
        ['+ (nahoru)', '+ (nahoru)', 'Normální', '—'],
        ['+', '− (dolů)', 'Doleva', 'Blokáda předního svazku LBBB, spodní infarkt, hypertrofie LK'],
        ['−', '+', 'Doprava', 'Plicní embolie, CHOPN, hypertrofie PK, otrava TCA'],
        ['−', '−', 'Extrémní („severozápadní“)', 'Komorová tachykardie, hyperkalémie'],
      ]),
      P('**QT interval** se mění s frekvencí, proto se koriguje (**QTc**, Bazettův vzorec: QT ÷ √RR). Orientačně: když je QT **delší než polovina vzdálenosti R–R**, je pravděpodobně prodloužené.'),
      ECG('longqt', 'Prodloužený QT: vlna T daleko od QRS. Riziko torsades de pointes.'),
      T(['Prodlužuje QT', 'Příklady'], [
        ['Elektrolyty', 'Nízký draslík, hořčík, vápník'],
        ['Léky', 'Antiarytmika (amiodaron, sotalol), antipsychotika (haloperidol), některá antibiotika (azitromycin), metadon, ondansetron'],
        ['Stavy', 'Hypotermie, zvýšený nitrolební tlak, vrozený syndrom dlouhého QT'],
      ]),
      B('danger', 'Pozor při podávání léků', 'U pacienta s dlouhým QT se vyhni dalším lékům, které ho prodlužují (ondansetron, haloperidol). Torsades de pointes léčíš **hořčíkem 2 g i.v.**'),
    ], [
      Q('Svod I pozitivní, aVF negativní. Jaká je osa?', ['Normální', 'Doleva', 'Doprava', 'Extrémní'], 1, 'I + / aVF − = deviace doleva.'),
      Q('Pacient s pravou osou, tachykardií a náhlou dušností po dlouhém letu. Co tě napadne?', ['Plicní embolie', 'Spodní infarkt', 'Hypoglykémie', 'Hyperventilace'], 0, 'Pravostranné přetížení srdce typicky u PE.'),
      Q('Čím léčíš torsades de pointes?', ['Adenosin 6 mg', 'Hořčík 2 g i.v.', 'Atropin 1 mg', 'Ondansetron'], 1, 'Magnesium sulfát je lék první volby, nestabilní pacient bez pulzu → defibrilace.'),
    ]),

    L('ekg-siroky', 'Široký komplex: komorová tachykardie, nebo SVT?', 14, 'Jak rozhodnout pod tlakem – a proč „ber to jako VT“.', [
      P('Tachykardie se širokými QRS (≥ 0,12 s) je buď **komorová tachykardie (VT)**, nebo **supraventrikulární tachykardie s aberací** (blokáda raménka, WPW). V terénu se pravidlo AHA dá shrnout: **pokud si nejsi jistý, léč to jako VT**.'),
      T(['Svědčí pro VT', 'Svědčí pro SVT s aberací'], [
        ['Věk nad 50, ischemická choroba / prodělaný infarkt', 'Mladý pacient, známá blokáda raménka nebo WPW'],
        ['AV disociace (P vlny „pochodují“ nezávisle)', 'P vlna před každým QRS'],
        ['Fúzní a záchytné stahy', 'Stejný tvar QRS jako na starém EKG'],
        ['Velmi široké QRS (nad 0,16 s), extrémní osa', 'Typický tvar blokády raménka'],
        ['Konkordance – ve V1–V6 všechny QRS stejným směrem', '—'],
      ]),
      ECG('vt', 'Monomorfní komorová tachykardie: pravidelné, široké, stejně vypadající komplexy ~175/min.'),
      S('Rozhodovací postup (AHA)', [
        '**Má pulz?** Ne → algoritmus zástavy, defibrilace.',
        '**Je nestabilní?** (hypotenze, porucha vědomí, bolest na hrudi, šok, akutní srdeční selhání) → **synchronizovaná kardioverze 100 J**.',
        '**Stabilní, pravidelná, monomorfní** → zvaž adenosin (6 mg rychle, jen pokud je pravidelná a monomorfní), antiarytmikum **amiodaron 150 mg za 10 min**, konzultace.',
        '**Nepravidelná široká** → může jít o fibrilaci síní s WPW – **žádné blokátory AV uzlu** (adenosin, verapamil, betablokátor, digoxin), řeš kardioverzí / prokainamidem.',
      ]),
      B('danger', 'Verapamil u VT = katastrofa', 'Podat blokátor kalciových kanálů pacientovi s VT „protože to vypadalo jako SVT“ může způsobit těžkou hypotenzi a zástavu. Proto pravidlo: **když nevíš, je to VT**.'),
    ], [
      Q('Pravidelná tachykardie se širokými QRS, nejistá diagnóza. Jak ji podle AHA bereš?', ['Jako SVT, podám verapamil', 'Jako VT', 'Jako sinusovou tachykardii', 'Ignoruji ji'], 1, 'Bezpečnější je léčit širokokomplexovou tachykardii jako VT.'),
      Q('Co silně svědčí pro komorovou tachykardii?', ['P vlna před každým QRS', 'AV disociace', 'Mladý věk', 'Známá blokáda raménka'], 1, 'P vlny nezávislé na QRS = komory jedou samy.'),
      Q('Nestabilní pacient s pulzem a pravidelnou širokou tachykardií. Léčba?', ['Synchronizovaná kardioverze 100 J', 'Adenosin 6 mg', 'Defibrilace 360 J bez synchronizace', 'Atropin'], 0, 'Monomorfní VT s pulzem a nestabilitou → kardioverze.'),
      Q('Co vidíš?', ['SVT', 'Komorová tachykardie', 'Flutter síní', 'Sinusová tachykardie'], 1, 'Pravidelné široké bizarní komplexy bez P vln.', { ecg: 'vt' }),
      Q('Nepravidelná tachykardie se širokými, měnícími se QRS u mladého muže. Čeho se vyvaruješ?', ['Kardioverze', 'Blokátorů AV uzlu (adenosin, verapamil)', 'Kyslíku', 'Monitorace'], 1, 'Fibrilace síní s WPW – blokáda AV uzlu pustí vzruchy přídatnou drahou a hrozí VF.'),
    ]),
  ],
};

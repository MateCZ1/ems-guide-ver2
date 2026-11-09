import { T, S, B, Q, LX } from '../_h.js';

export default {
  id: 'n1-prijem', title: 'Příjem pacienta', summary: 'Anamnéza, fyzikální vyšetření, varovné skóre a jak přemýšlet o diagnóze.',
  lessons: [
    LX('n1-anamneza', 'Anamnéza: co se ptát a proč', 12, 'Rozhovor, ze kterého pochází většina diagnóz.', {
      intro: 'Anamnéza je rozhovor s pacientem o jeho potížích a zdraví. Zkušení lékaři říkají, že dobrá anamnéza dá diagnózu ve většině případů dřív než jakékoli vyšetření.',
      vyklad: `### Proč na rozhovoru tolik záleží

Laboratoř a přístroje jen potvrzují nebo vyvracejí to, co tě napadne. A co tě napadne, záleží na tom, co ti pacient řekl. Bolest na hrudi při námaze, která odezní v klidu, je jiná nemoc než bolest na hrudi při nádechu po pádu ze schodů – ačkoli obě jsou „bolest na hrudi“.

### Postup rozhovoru

1. **Hlavní potíž** – vlastními slovy pacienta: „Co vás k nám přivádí?“
2. **Současné onemocnění** – kdy to začalo, jak rychle, co tomu předcházelo, jak se to vyvíjí. U bolesti použij **OPQRST**: začátek, co ji zhoršuje či zlepšuje, jaká je, kam vystřeluje, jak silná (0–10), jak dlouho trvá.
3. **Osobní anamnéza** – předchozí nemoci, operace, úrazy, hospitalizace.
4. **Léky** – všechny, včetně těch „jen na spaní“, bylinek a antikoncepce. Zvlášť se zeptej na **léky na ředění krve**.
5. **Alergie** – na co a jak se projevila (vyrážka je jiná alergie než otok hrdla).
6. **Rodinná anamnéza** – infarkty, mrtvice, rakovina, cukrovka u rodičů a sourozenců.
7. **Sociální anamnéza** – kouření, alkohol, drogy, práce, s kým žije, kdo se o něj postará po propuštění.
8. **Přehled systémů** – rychlé otázky na ostatní orgány: horečka, hubnutí, kašel, stolice, močení.

### Jak se ptát

Začni **otevřenými otázkami** („Povězte mi o té bolesti“) a nech pacienta mluvit. Teprve pak se doptávej **uzavřenými** („Vystřeluje to do ruky?“). Nepřerušuj první minutu. Shrň, co jsi slyšel – pacient tě opraví, pokud jsi něco pochopil špatně.

### Varovné znaky (red flags)

Některé odpovědi musí okamžitě zvednout pozornost: nejhorší bolest hlavy v životě, bolest na hrudi s pocením, krev ve stolici nebo zvratcích, náhlá slabost poloviny těla, nevysvětlitelné hubnutí, horečka s třesavkou a zmateností.`,
      blocks: [
        S('Osnova anamnézy', ['Hlavní potíž.', 'Současné onemocnění (OPQRST).', 'Osobní anamnéza.', 'Léky (ředění krve!).', 'Alergie – jak se projevila.', 'Rodinná a sociální anamnéza.', 'Přehled systémů.']),
        B('tip', 'Otevřené otázky', 'První minutu nech pacienta mluvit. Uzavřené otázky až potom.'),
      ],
      quiz: [
        Q('Na které léky se u anamnézy ptáš vždy zvlášť?', ['Vitamíny', 'Léky na ředění krve', 'Kapky do nosu', 'Na nic zvlášť'], 1, 'Mění riziko krvácení i postup u operací.'),
        Q('Jak začneš rozhovor o potížích?', ['Uzavřenou otázkou ano/ne', 'Otevřenou otázkou a necháš pacienta mluvit', 'Rovnou vyšetřením', 'Čtením dokumentace nahlas'], 1, 'Otevřené otázky přinesou nejvíc informací.'),
        Q('Která odpověď je varovný znak?', ['Lehká rýma', 'Nejhorší bolest hlavy v životě', 'Únava po práci', 'Svědění po komárovi'], 1, 'Může jít o krvácení do mozku.'),
      ],
    }),

    LX('n1-vysetreni', 'Fyzikální vyšetření', 14, 'Pohled, pohmat, poklep, poslech – srdce, plíce, břicho.', {
      intro: 'Fyzikální vyšetření je vyšetření rukama, očima a fonendoskopem. Dělá se systematicky, aby ti nic neuteklo – vždy stejně, u každého pacienta.',
      vyklad: `### Čtyři základní techniky

- **Pohled (inspekce)** – barva kůže, dýchání, otoky, jizvy, poloha pacienta. Hodně řekne už to, jak pacient leží.
- **Pohmat (palpace)** – bolestivost, rezistence (bulka), teplota, pulzy.
- **Poklep (perkuse)** – poklepem prstem na prst poznáš, co je pod kůží: plíce s vzduchem znějí jasně, tekutina nebo orgán temně (ztemnění), nafouklé střevo bubínkově.
- **Poslech (auskultace)** – fonendoskopem srdce, plíce, střeva.

### Srdce

Poslouchej čtyři místa (aortální vpravo u hrudní kosti ve 2. mezižebří, plicnicové vlevo ve 2. mezižebří, trikuspidální vlevo dole u hrudní kosti, mitrální pod levou bradavkou). Normálně slyšíš dvě ozvy – „lub-dub“. **Šelest** je zvuk proudící krve přes poškozenou chlopeň. Nepravidelný rytmus porovnej s pulzem na zápěstí.

### Plíce

Porovnávej vždy **vlevo a vpravo** ve stejné výšce, vpředu i vzadu. Normální je čisté sklípkové dýchání. **Chrůpky** (praskání jako tření vlasů u ucha) znamenají tekutinu – zápal plic, srdeční selhání. **Pískoty** zúžené průdušky – astma, CHOPN. **Oslabené dýchání** s ztemnělým poklepem je výpotek, s jasným až bubínkovým poklepem pneumotorax.

### Břicho

Nejdřív pohled, pak **poslech** (než břicho zmáčkneš – pohmat mění zvuky střev), pak pohmat ve všech čtyřech kvadrantech, **začni od místa, které nebolí**. Hledej **peritoneální dráždění**: břicho tvrdé jako prkno, bolest při otřesu nebo při náhlém uvolnění tlaku. To je znak zánětu pobřišnice a obvykle patří k chirurgovi.

### Ostatní

Otoky dolních končetin (zatlač palcem nad kotníkem – zůstane důlek?), pulzy na končetinách, orientační neurologické vyšetření (zornice, síla rukou a nohou, řeč), kůže (vyrážka, krvácení, žloutenka).`,
      blocks: [
        T(['Nález na plicích', 'Co znamená'], [['Chrůpky', 'Tekutina v plicních sklípcích (zápal plic, srdeční selhání)'], ['Pískoty', 'Zúžené průdušky (astma, CHOPN)'], ['Oslabené dýchání + ztemnělý poklep', 'Výpotek'], ['Oslabené dýchání + bubínkový poklep', 'Pneumotorax']]),
        B('tip', 'Břicho', 'Poslech před pohmatem. Pohmat začni tam, kde to nebolí.'),
      ],
      quiz: [
        Q('Co znamenají chrůpky při poslechu plic?', ['Normální nález', 'Tekutinu v plicních sklípcích', 'Zlomené žebro', 'Pneumotorax'], 1, 'Zápal plic nebo srdeční selhání.'),
        Q('Proč se břicho poslouchá před pohmatem?', ['Je to rychlejší', 'Pohmat mění zvuky střev', 'Kvůli hygieně', 'Nemá to důvod'], 1, 'Pořadí pohled–poslech–pohmat.'),
        Q('Břicho tvrdé jako prkno a bolest při uvolnění tlaku znamenají:', ['Zácpu', 'Dráždění pobřišnice – obvykle chirurgický problém', 'Plný močový měchýř', 'Normální nález'], 1, 'Peritoneální dráždění.'),
      ],
    }),

    LX('n1-news', 'Vitální funkce a varovné skóre NEWS2', 10, 'Jak včas poznat, že se pacient na oddělení zhoršuje.', {
      intro: 'Pacienti se na oddělení většinou nezhorší „najednou“. Hodiny předem se mění vitální funkce. Skóre NEWS2 sečte drobné odchylky do jednoho čísla, které řekne, jak rychle musí přijít lékař.',
      vyklad: `### Proč skóre

Jedna mírně zvýšená hodnota – tep 105 – sama nic neznamená. Když se ale přidá rychlejší dýchání, nižší saturace a mírná zmatenost, je to pacient, který se zhoršuje. Skóre NEWS2 (National Early Warning Score) dá každé hodnotě body podle toho, jak daleko je od normálu, a body se sečtou.

### Co se hodnotí

1. **Dechová frekvence** – nejcitlivější a nejčastěji neměřená. Nad 24/min je vážné.
2. **Saturace kyslíkem.**
3. **Kyslík navíc** – pacient na kyslíku dostává body už jen za to.
4. **Systolický tlak.**
5. **Tep.**
6. **Vědomí** – podle ACVPU: bdělý, nově zmatený, reaguje na oslovení, na bolest, nereaguje. Nová zmatenost je vždy 3 body.
7. **Teplota.**

### Jak reagovat

- **0–4 body:** běžné sledování (sestra měří podle rozpisu).
- **Jedna hodnota za 3 body:** lékař se na pacienta podívá co nejdřív.
- **5–6 bodů:** urgentně lékař, častější měření (aspoň každou hodinu).
- **7 a víc:** okamžitě lékař, zvaž přeložení na JIP, informuj staršího lékaře.

### Tvoje role jako Intern Doctor

Když tě sestra volá kvůli skóre, **přijdi a pacienta vyšetři** – nikdy jen neordinuj po telefonu. Hledej příčinu (infekce, krvácení, plicní embolie, srdce, léky). Pokud skóre neklesá, nebo si nejsi jistý, **volej staršího lékaře** – to je správné rozhodnutí, ne slabost.`,
      blocks: [
        T(['Skóre', 'Reakce'], [['0–4', 'Běžné sledování'], ['Jedna hodnota za 3', 'Lékař co nejdřív'], ['5–6', 'Urgentně lékař, měření každou hodinu'], ['7 a víc', 'Okamžitě lékař + starší lékař, zvážit JIP']]),
        B('danger', 'Dechová frekvence', 'Rychlé dýchání bývá první známka zhoršení – a nejčastěji se zapomíná změřit.'),
      ],
      quiz: [
        Q('NEWS2 pacienta je 7. Co uděláš?', ['Kontrola za 12 hodin', 'Okamžitě vyšetříš, voláš staršího lékaře, zvážíš JIP', 'Nic', 'Pošleš ho domů'], 1, '7 a víc je urgentní.'),
        Q('Která vitální funkce bývá nejčastěji neměřená, ač je nejcitlivější?', ['Teplota', 'Dechová frekvence', 'Tlak', 'Tep'], 1, 'Rychlé dýchání předchází zhoršení.'),
        Q('Sestra volá kvůli skóre 6. Správně:', ['Naordinuješ lék po telefonu', 'Přijdeš a pacienta vyšetříš', 'Řekneš, ať zavolá ráno', 'Zvýšíš kyslík a nepřijdeš'], 1, 'Pacienta je třeba vidět.'),
      ],
    }),

    LX('n1-diagnoza', 'Jak přemýšlet o diagnóze', 10, 'Diferenciální diagnóza, nebezpečné příčiny napřed a kdy se zeptat.', {
      intro: 'Lékař nehádá jednu diagnózu. Sestaví seznam možných příčin, seřadí je podle pravděpodobnosti a nebezpečnosti a vyšetřeními je postupně vyřazuje.',
      vyklad: `### Diferenciální diagnóza

Každý příznak má víc možných příčin. Bolest na hrudi může být infarkt, plicní embolie, protržení aorty, pneumotorax, zápal plic, pálení žáhy nebo naražené žebro. Seznam možných příčin se nazývá **diferenciální diagnóza**.

### Nejdřív vyloučit to, co zabíjí

U každého příznaku si polož otázku: **Co nejhoršího by to mohlo být?** Tyto příčiny musíš aktivně vyloučit, i když jsou méně pravděpodobné. Pálení žáhy je u bolesti na hrudi častější než infarkt, ale přehlédnutý infarkt zabíjí. Proto se natočí EKG a změří troponin i u pacienta, který „asi jen přejedl“.

### Jak postupovat

1. Z anamnézy a vyšetření sestav **3–5 nejpravděpodobnějších** a **nejnebezpečnějších** příčin.
2. Vyber vyšetření, která mezi nimi **rozliší** – ne „všechno“. Každé vyšetření by mělo odpovídat na otázku.
3. Léč to, co je jasné a nebezpečné, **ještě než máš všechny výsledky** (kyslík při nízké saturaci, tekutiny při šoku, antibiotika při sepsi).
4. Výsledky přehodnoť. Když nesedí, vrať se k pacientovi.

### Pasti

- **Zakotvení** – první nápad se drží, i když další údaje nesedí. Ptej se: „Co jiného by to mohlo být?“
- **Přehlédnutí léků** – mnoho potíží způsobují léky (pády po lécích na tlak, zmatenost po lécích na spaní).
- **Starší lidé** mají nemoci netypicky – infekce se projeví jen zmateností nebo pádem.

### Dozor

U nás platí, že **Intern Doctor rozhoduje o léčbě a výkonech pod dozorem staršího lékaře**. Dozor neznamená, že u všeho stojí vedle tebe – ale že víš, koho zavolat, a voláš včas: když si nejsi jistý, když se pacient zhoršuje, nebo před každým výkonem.`,
      blocks: [
        S('Postup', ['Seznam možných příčin.', 'Nejnebezpečnější vyloučit aktivně.', 'Cílená vyšetření.', 'Léčit jasné a nebezpečné hned.', 'Přehodnotit.']),
        B('tip', 'Otázka navíc', 'Než uzavřeš diagnózu, zeptej se: „Co jiného by to mohlo být?“'),
      ],
      quiz: [
        Q('Mladý pacient s bolestí na hrudi, nejspíš pálení žáhy. Proč přesto EKG a troponin?', ['Kvůli pojišťovně', 'Nejnebezpečnější příčiny se musí aktivně vyloučit', 'Je to zvyk', 'Nemá to smysl'], 1, 'Přehlédnutý infarkt zabíjí.'),
        Q('Kdy začneš léčit sepsi antibiotiky?', ['Až po všech výsledcích', 'Hned, jakmile ji podezříváš', 'Za 24 hodin', 'Po propuštění'], 1, 'Jasné a nebezpečné se léčí hned.'),
        Q('Co znamená dozor pro Intern Doctora?', ['Nesmí nic dělat', 'Rozhoduje pod dohledem a včas volá staršího lékaře, před výkonem vždy', 'Nemusí nikoho volat', 'Jen píše zprávy'], 1, 'Pravidlo nemocnice.'),
      ],
    }),
  ],
};

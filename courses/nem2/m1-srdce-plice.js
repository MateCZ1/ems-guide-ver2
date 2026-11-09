import { T, S, B, Q, D, TW, ECG, LX } from '../_h.js';

export default {
  id: 'n2-srdce-plice', title: 'Akutní interna: srdce a plíce', summary: 'Akutní koronární syndrom, srdeční selhání, fibrilace síní, plicní embolie, zápal plic a zhoršení CHOPN.',
  lessons: [
    LX('n2-acs', 'Akutní koronární syndrom v nemocnici', 14, 'STEMI, NSTEMI a nestabilní angina – co rozhodne a co podat.', {
      intro: 'Akutní koronární syndrom je souhrnný název pro stavy, kdy se v tepně srdce náhle vytvoří sraženina. Podle EKG a troponinu se rozlišují tři skupiny a každá se léčí trochu jinak.',
      vyklad: `### Tři skupiny

- **STEMI** – elevace ST na EKG. Tepna je úplně ucpaná. Potřebuje **okamžité otevření** na katetrizačním sále (koronarografie a balónek se stentem) – ideálně do 90–120 minut od prvního kontaktu.
- **NSTEMI** – bez elevace ST, ale troponin stoupá. Tepna je zúžená nebo částečně ucpaná. Koronarografie obvykle do 24 hodin, u nestabilních pacientů hned.
- **Nestabilní angina** – bolest typická pro srdce, ale troponin nestoupá.

### Co uděláš hned

1. EKG do 10 minut, opakovat při změně bolesti. Troponin v 0 a za 1–3 hodiny.
2. **Kyselina acetylsalicylová** 150–300 mg (rozkousat), pokud ji pacient nemá.
3. **Druhý lék proti destičkám** (ticagrelor nebo clopidogrel) – podle domluvy s kardiologem, protože ovlivní výkon.
4. **Antikoagulace** – heparin nebo enoxaparin podle protokolu kardiologie.
5. **Nitrát** při bolesti a vyšším tlaku (ne při tlaku pod 90 a infarktu spodní stěny s pravou komorou).
6. **Kyslík** jen při saturaci pod 90 %.
7. Opioid na bolest, která nepovolí po nitrátu.
8. **Monitorace** – riziko komorových arytmií je nejvyšší první hodiny.

### Na co nezapomenout

- **Jiné příčiny bolesti**, které se léčí úplně jinak: **disekce aorty** (bolest trhavá do zad, rozdílný tlak na rukou) – tam jsou léky proti srážení smrtelné; plicní embolie; tenzní pneumotorax.
- Druhý den: statin ve vysoké dávce, betablokátor, léky na ochranu srdce, kontrola cukru a tuků, zákaz kouření.
- Komplikace: arytmie, srdeční selhání, kardiogenní šok, protržení srdeční stěny (náhlý kolaps několik dní po infarktu).`,
      blocks: [
        TW('inferior', 'STEMI spodní stěny – okamžitě kardiolog a katetrizace.'),
        D([
          ['Kyselina acetylsalicylová', '150–300 mg p.o. rozkousat', 'Všem, pokud nejsou kontraindikace'],
          ['Ticagrelor / clopidogrel', '180 mg / 300–600 mg p.o.', 'Po domluvě s kardiologem'],
          ['Heparin', 'podle protokolu (např. 70 j/kg i.v.)', 'Antikoagulace'],
          ['Nitroglycerin', '0,4 mg s.l. nebo infuze', 'NE při TK pod 90, pravá komora'],
        ], 'Akutní koronární syndrom'),
        B('danger', 'Disekce aorty', 'Trhavá bolest do zad a rozdílný tlak na pažích: nedávej léky proti srážení – CT a cévní chirurg.'),
      ],
      quiz: [
        Q('Elevace ST ve dvou sousedních svodech. Co je cílem?', ['Kontrola za týden', 'Okamžité otevření tepny na katetrizačním sále', 'Jen tablety', 'Propuštění'], 1, 'STEMI = co nejdřív koronarografie.'),
        Q('Bolest na hrudi vystřelující mezi lopatky, tlak 160/90 vpravo a 110/70 vlevo. Na co myslíš?', ['Pálení žáhy', 'Disekce aorty', 'Zápal plic', 'Úzkost'], 1, 'Léky proti srážení by byly smrtelné.'),
        Q('Kdy u akutního koronárního syndromu podáš kyslík?', ['Vždy na maximum', 'Při saturaci pod 90 %', 'Nikdy', 'Jen v noci'], 1, 'Zbytečný kyslík nepomáhá.'),
      ],
    }),

    LX('n2-selhani', 'Akutní srdeční selhání', 12, 'Plíce plné vody: posadit, kyslík, diuretikum, nitrát.', {
      intro: 'Při akutním srdečním selhání srdce nestíhá přečerpávat krev a ta se hromadí v plicích. Pacient se dusí, je opocený a musí sedět. Léčba ulehčí srdci a vyžene tekutinu.',
      vyklad: `### Jak ho poznat

Dušnost vleže (pacient musí sedět), chrčivé dýchání, **chrůpky** na obou plicích, otoky nohou, rozšířené krční žíly, někdy růžový zpěněný hlen. Na RTG městnání a výpotky, v krvi vysoký **NT-proBNP** (hormon, který srdce uvolňuje při přetížení).

### Proč vzniká

Často se zhorší známé selhání: pacient nebere léky, snědl moc soli, přidala se **infekce**, **fibrilace síní**, **infarkt** nebo vysoký tlak. Vždy hledej spouštěč – bez něj se stav vrátí.

### Léčba (pacient s normálním nebo vysokým tlakem)

1. **Posadit**, nohy dolů.
2. **Kyslík** při saturaci pod 90 %. Při těžké dušnosti **neinvazivní ventilace** (maska s přetlakem, CPAP) – rychle uleví; o nastavení se domluv s JIP nebo anesteziologií.
3. **Furosemid** do žíly – 40 mg, nebo u pacientů, kteří ho berou doma, 1–2,5násobek domácí dávky. Sleduj moč (zavést katetr), draslík a kreatinin.
4. **Nitráty** při systolickém tlaku nad 110 – rozšíří cévy a uleví srdci.
5. Léčba spouštěče (antibiotika, kontrola frekvence u fibrilace, kardiolog u infarktu).

### Nízký tlak = kardiogenní šok

Pokud má pacient se selháním **systolický tlak pod 90** a známky šoku (studený, zmatený, málo moči, vysoký laktát), nejde jen o vodu v plicích – srdce nepumpuje. Nitráty a velké dávky diuretik by ho zabily. Patří **na JIP**: léky podporující srdce (dobutamin), noradrenalin, kardiolog. To je náplň Nemocnice III.

### Po zlepšení

Denní vážení, bilance tekutin, omezení soli a tekutin, nasazení nebo úprava léků, které prodlužují život (betablokátor, léky na srdce podle kardiologa).`,
      blocks: [
        S('Akutní selhání, TK v normě nebo vysoký', ['Posadit.', 'Kyslík / CPAP.', 'Furosemid i.v.', 'Nitrát při TK sys nad 110.', 'Hledat spouštěč.', 'Katetr, bilance, ionty.']),
        B('danger', 'Nízký tlak', 'Selhání s TK pod 90 a známkami šoku je kardiogenní šok – žádné nitráty, JIP.'),
      ],
      quiz: [
        Q('Pacient s akutním selháním, TK 170/100. Který lék kromě furosemidu uleví nejrychleji?', ['Betablokátor i.v.', 'Nitrát', 'Infuze 1 litr', 'Paracetamol'], 1, 'Rozšíří cévy.'),
        Q('Selhání, TK 80/50, studené končetiny, laktát 5. Správně:', ['Nitrát a furosemid ve velké dávce', 'Kardiogenní šok – JIP, podpora srdce', 'Propustit', 'Jen kyslík'], 1, 'Nitrát by tlak dál snížil.'),
        Q('Proč hledat spouštěč selhání?', ['Kvůli statistice', 'Bez jeho léčby se stav vrátí', 'Nemá to význam', 'Pro pojišťovnu'], 1, 'Infekce, arytmie, infarkt, léky.'),
      ],
    }),

    LX('n2-fibrilace', 'Fibrilace síní a další arytmie na oddělení', 12, 'Zpomalit, nebo převést? A proč ředit krev.', {
      intro: 'Fibrilace síní je nejčastější arytmie v nemocnici. Síně se chvějí, komory tlučou nepravidelně a často rychle. Léčba má tři otázky: je pacient stabilní, jak zpomalit tep a jak zabránit mrtvici.',
      vyklad: `### 1. Je pacient stabilní?

Nestabilní (tlak pod 90, šok, akutní selhání, ischemie, porucha vědomí) potřebuje **elektrickou kardioverzi** – synchronizovaný výboj. Pacienta pro ni krátce uspí anesteziologie. Do té doby kyslík, monitor, elektrody.

### 2. Kontrola frekvence

U stabilního pacienta je cílem tep v klidu **pod 110**:
- **Betablokátor** (metoprolol) – první volba u většiny.
- **Diltiazem / verapamil** – ne u srdečního selhání.
- **Digoxin** – u selhání a nízkého tlaku, nástup pomalý.
- **Amiodaron** – u těžkého selhání, kde ostatní nejdou.

Nejdřív ale hledej, **proč je tep rychlý**: infekce, horečka, krvácení, dehydratace, bolest, štítná žláza, alkohol. Zpomalení tepu u pacienta v septickém šoku ho může zabít – srdce tam zrychluje, aby udrželo tlak.

### 3. Převést na normální rytmus?

Pokud fibrilace trvá prokazatelně **méně než 48 hodin**, lze ji převést (léky nebo výbojem). Pokud déle nebo neznámo dlouho, hrozí, že se v síni vytvořila sraženina – převedení by ji vystřelilo do mozku. Pak se nejdřív **3 týdny ředí krev**, nebo se sraženina vyloučí jícnovým ultrazvukem.

### 4. Prevence mrtvice

Skóre **CHA₂DS₂-VASc** sečte rizika (srdeční selhání, vysoký tlak, věk, cukrovka, prodělaná mrtvice, cévní nemoc, ženské pohlaví). Muž se 2 a víc body, žena se 3 a víc potřebuje **trvalé ředění krve** (nejčastěji novější antikoagulancia). Riziko krvácení zvaž, ale samo o sobě ředění nevylučuje.

### Další arytmie

- **Pravidelná úzká tachykardie (SVT)** – vagový manévr, **adenosin 6 mg** rychle i.v., pak 12 mg.
- **Komorová tachykardie s pulzem** – stabilní: amiodaron, nestabilní: kardioverze.
- **Pomalý tep se symptomy** – atropin 1 mg (až 3 mg), adrenalin v infuzi, zevní stimulace, kardiolog.`,
      blocks: [
        ECG('afib', 'Fibrilace síní s rychlou odpovědí komor.'),
        T(['Situace', 'Postup'], [['Nestabilní', 'Elektrická kardioverze (anesteziologie uspí)'], ['Stabilní, rychlá', 'Hledat příčinu + betablokátor/diltiazem/digoxin'], ['Méně než 48 h', 'Lze převést'], ['Více než 48 h / neznámo', 'Nejdřív 3 týdny ředění nebo jícnový ultrazvuk']]),
      ],
      quiz: [
        Q('Fibrilace síní neznámé délky, pacient stabilní. Převést hned výbojem?', ['Ano', 'Ne – riziko vystřelení sraženiny; nejdřív ředit krev nebo jícnový ultrazvuk', 'Ano, dvakrát', 'Jen v noci'], 1, 'Pravidlo 48 hodin.'),
        Q('Septický pacient, fibrilace 140/min, tlak 85/50. Dáš hned betablokátor?', ['Ano, velkou dávku', 'Ne – nejdřív léčíš sepsi, rychlý tep udržuje tlak', 'Ano, i.v. rychle', 'Ano, a digoxin'], 1, 'Léčit příčinu.'),
        Q('Úvodní dávka adenosinu u SVT?', ['6 mg rychle i.v.', '100 mg', '0,5 mg', '1 g'], 0, 'Pak 12 mg.'),
      ],
    }),

    LX('n2-embolie', 'Plicní embolie a hluboká žilní trombóza', 12, 'Jak ji podezřívat, potvrdit a léčit.', {
      intro: 'Plicní embolie je sraženina, která se utrhla obvykle z žil nohou a ucpala tepny v plicích. Snadno se přehlédne, protože příznaky jsou nespecifické – a přehlédnutá velká embolie zabíjí.',
      vyklad: `### Kdy na ni myslet

Náhlá **dušnost**, bolest na hrudi při nádechu, rychlý tep, nízká saturace bez jasné příčiny, vykašlávání krve, omdlení. Rizika: **operace a úraz**, upoutání na lůžko, nádor, předchozí trombóza, těhotenství a antikoncepce, dlouhá cesta.

**Hluboká žilní trombóza**: jednostranný otok, bolest a teplo lýtka nebo stehna.

### Postup podle pravděpodobnosti

1. Odhadni pravděpodobnost (Wellsovo skóre – známky trombózy, embolie nejpravděpodobnější diagnóza, tep nad 100, nedávná operace, předchozí trombóza, krev v hlenu, nádor).
2. **Nízká pravděpodobnost** → **D-dimery**. Normální = embolie vyloučena. Zvýšené = CT.
3. **Vysoká pravděpodobnost** → rovnou **CT angiografie plic**. Léčbu proti srážení zahaj už před CT, pokud nehrozí krvácení.
4. Trombóza nohou → **kompresní ultrazvuk** žil.

### Léčba

- **Stabilní pacient:** antikoagulace – enoxaparin 1 mg/kg pod kůži každých 12 hodin, nebo rovnou novější tabletová antikoagulancia. Délka obvykle aspoň 3 měsíce.
- **Masivní embolie se šokem** (tlak pod 90): hrozí zástava. **Trombolýza** – lék, který sraženinu rozpustí (alteplasa 100 mg během 2 hodin; při zástavě rychleji). Riziko velkého krvácení, proto jen u šoku. Alternativa: odstranění sraženiny katetrem nebo chirurgicky.
- **Mezi tím** (stabilní tlak, ale přetížená pravá komora na ultrazvuku a zvýšený troponin) – antikoagulace a pečlivé sledování na JIP, trombolýza při zhoršení.

### Prevence

Každý hospitalizovaný pacient se má zhodnotit na riziko trombózy: **co nejdřív vstát**, dostatek tekutin, **preventivní dávka heparinu** (např. enoxaparin 40 mg 1× denně) u rizikových, elastické punčochy. Po velkých operacích a zlomeninách kyčle je prevence nutná i několik týdnů.`,
      blocks: [
        S('Podezření na embolii', ['Odhad pravděpodobnosti.', 'Nízká → D-dimery.', 'Vysoká / pozitivní D-dimery → CT angiografie.', 'Léčba proti srážení (i před CT, pokud není riziko krvácení).', 'Šok → trombolýza.']),
        D([
          ['Enoxaparin (léčba)', '1 mg/kg s.c. à 12 h', 'Upravit při selhání ledvin'],
          ['Enoxaparin (prevence)', '40 mg s.c. 1× denně', 'Rizikoví pacienti'],
          ['Alteplasa', '100 mg i.v. během 2 h', 'Jen masivní embolie se šokem'],
        ], 'Plicní embolie'),
      ],
      quiz: [
        Q('Nízká pravděpodobnost embolie a normální D-dimery:', ['Nutné CT', 'Embolie vyloučena', 'Trombolýza', 'Opakovat za týden'], 1, 'D-dimery vylučují.'),
        Q('Masivní embolie s tlakem 75/40. Léčba?', ['Jen tablety', 'Trombolýza', 'Furosemid', 'Nic'], 1, 'Šok = rozpustit sraženinu.'),
        Q('Nejjednodušší prevence trombózy na oddělení?', ['Ležet', 'Co nejdřív vstát a preventivní heparin u rizikových', 'Omezit pití', 'Antibiotika'], 1, 'Pohyb a prevence.'),
      ],
    }),

    LX('n2-pneumonie', 'Zápal plic a zhoršení CHOPN', 12, 'Jak posoudit závažnost a co podat.', {
      intro: 'Zápal plic je infekce plicních sklípků, CHOPN chronická nemoc kuřáků, která se při infekci náhle zhorší. Obojí patří k nejčastějším důvodům přijetí na interní oddělení.',
      vyklad: `### Zápal plic

Kašel, horečka, dušnost, bolest na hrudi při nádechu, chrůpky, na RTG zastínění. U starších jen zmatenost nebo pád.

**Závažnost – CURB-65** (po bodu za každé):
- **C** – zmatenost,
- **U** – urea nad 7 mmol/l,
- **R** – dechová frekvence 30 a víc,
- **B** – tlak pod 90 systolický nebo 60 diastolický,
- **65** – věk 65 a víc.

0–1 bod: lze léčit doma; 2: přijmout; 3 a víc: těžký zápal, zvaž JIP.

**Léčba:** antibiotika **co nejdřív** (při sepsi do hodiny, po odběru hemokultur). U běžného zápalu z domova amoxicilin s kyselinou klavulanovou, u těžkého k tomu makrolid (klaritromycin) na atypické bakterie. Kyslík k cílové saturaci, tekutiny, léky na horečku, dechová rehabilitace. Pokud se do 48–72 hodin nelepší, hledej výpotek, absces nebo jinou bakterii.

### Zhoršení CHOPN

Víc dušnosti, víc hlenu, změna barvy hlenu. Postup:
1. **Kyslík opatrně – cíl 88–92 %.** Příliš kyslíku u těchto pacientů utlumí dýchání a hromadí se CO₂ (ospalost, bolest hlavy, zmatenost).
2. **Bronchodilatancia** – salbutamol a ipratropium nebulizací, opakovaně.
3. **Kortikoid** – prednison 40 mg ústy 5 dní.
4. **Antibiotika** při hnisavém hlenu nebo zápalu plic.
5. **Krevní plyny** – pokud je pH pod 7,35 a CO₂ vysoké (respirační acidóza), potřebuje **neinvazivní ventilaci**. Domluv se s JIP / anesteziologií.

### Astma

Těžký záchvat: nemluví v celých větách, tep nad 120, saturace pod 92 %, „tichý hrudník“. Kyslík, salbutamol opakovaně (i kontinuálně), ipratropium, kortikoid, **magnesium** 2 g i.v. během 20 minut. Zhoršující se, unavený pacient s normálním nebo stoupajícím CO₂ je před zástavou – okamžitě anesteziologie.`,
      blocks: [
        T(['CURB-65', 'Postup'], [['0–1', 'Léčba doma'], ['2', 'Přijmout'], ['3–5', 'Těžký zápal, zvážit JIP']]),
        B('danger', 'Kyslík u CHOPN', 'Cíl 88–92 %. Ospalý pacient s CHOPN na vysokém kyslíku = hromadí CO₂, udělej krevní plyny.'),
      ],
      quiz: [
        Q('Pacient 72 let, zmatený, dech 32/min, tlak 85/50. CURB-65?', ['1', '4 a víc – těžký zápal', '0', '2'], 1, 'Zmatenost, dech, tlak, věk.'),
        Q('Cílová saturace u zhoršení CHOPN?', ['100 %', '88–92 %', '75 %', '96–100 %'], 1, 'Riziko hromadění CO₂.'),
        Q('Těžké astma nereaguje na salbutamol. Co přidáš i.v.?', ['Furosemid', 'Magnesium 2 g', 'Betablokátor', 'Heparin'], 1, 'Uvolní průdušky.'),
      ],
    }),
  ],
};

import { T, S, B, Q, D, LX } from '../_h.js';

export default {
  id: 'n1-sal', title: 'Sál, rány a malé výkony', summary: 'Sterilita, role a nástroje na sále, místní znecitlivění, ošetření a šití ran, malé výkony a péče po operaci.',
  lessons: [
    LX('n1-sterilita', 'Sterilita a příprava na sál', 12, 'Mytí rukou, oblékání, sterilní pole – proč na každém detailu záleží.', {
      intro: 'Infekce rány je jedna z nejčastějších komplikací operace. Bakterie se do rány dostanou z rukou, kůže pacienta nebo nesterilních předmětů. Sterilní postup jim v tom brání.',
      vyklad: `### Čisté, nebo sterilní

- **Čisté** – omyté, bez viditelné špíny, ale s bakteriemi (rukavice z krabice, čisté prádlo).
- **Sterilní** – bez jakýchkoli živých mikroorganismů (nástroje z balení, sterilní rukavice a plášť).

Do rány a do těla smí jen to, co je **sterilní**.

### Chirurgické mytí rukou

Před každou operací: sundat šperky a hodinky, nehty krátké. Umýt ruce a předloktí mýdlem, osušit, pak **dezinfekce alkoholovým přípravkem** po dobu, kterou uvádí výrobce (obvykle 1,5–3 minuty), od konečků prstů po lokty. Ruce drž **nad úrovní loktů**, aby stékalo od prstů pryč.

### Oblékání

Čepice a rouška se nasazují před mytím. Po dezinfekci se obléká **sterilní plášť** (podává ho instrumentářka nebo se bere tak, aby se nedotkl ničeho nesterilního), pak **sterilní rukavice** – často dvoje. Sterilní je jen **přední strana pláště od hrudníku po pás a rukávy** – záda a vše pod pasem se považuje za nesterilní.

### Příprava pacienta

Kůže v místě řezu se omyje a **dezinfikuje** (alkoholový roztok s chlorhexidinem nebo jódem) od místa řezu ven, nechá se zaschnout. Chlupy se, pokud je třeba, **zastřihnou**, neholí žiletkou (drobná poranění zvyšují infekce). Pacient se zakryje **sterilními rouškami** tak, aby zůstalo volné jen operační pole.

### Pravidla během výkonu

- Sterilní se dotýká jen sterilního.
- Ruce drž před sebou nad pasem; nikdy je nedávej do podpaží ani za záda.
- Když se něčeho nesterilního dotkneš, **řekni to nahlas** a vyměň rukavici nebo nástroj. Není to ostuda – ostuda je zatajit to.
- Kdo není umytý, nechodí blíž než asi 30 cm ke sterilnímu poli.

### Antibiotika před operací

U většiny operací se podá jedna dávka antibiotika **do 60 minut před řezem**, aby bylo v tkáních v okamžiku, kdy se otevírá kůže. Po čistých operacích se antibiotika obvykle dál nepodávají.`,
      blocks: [
        S('Před výkonem', ['Šperky pryč, čepice, rouška.', 'Mytí a dezinfekce rukou.', 'Sterilní plášť a rukavice.', 'Dezinfekce kůže pacienta, zaschnout.', 'Sterilní roušky.', 'Antibiotikum do 60 min před řezem (pokud indikováno).']),
        B('danger', 'Porušení sterility', 'Řekni to nahlas a vyměň rukavici nebo nástroj. Nikdy nic netaj.'),
      ],
      quiz: [
        Q('Která část sterilního pláště je sterilní?', ['Celý plášť', 'Přední strana od hrudníku po pás a rukávy', 'Záda', 'Jen kapsy'], 1, 'Záda a vše pod pasem jsou nesterilní.'),
        Q('Jak odstraníš chlupy v místě řezu?', ['Oholit žiletkou', 'Zastřihnout strojkem', 'Vytrhat', 'Nijak, nikdy'], 1, 'Žiletka zvyšuje riziko infekce.'),
        Q('Kdy se podává antibiotikum před operací?', ['Den předem', 'Do 60 minut před řezem', 'Po operaci', 'Týden po'], 1, 'V tkáních při otevření kůže.'),
      ],
    }),

    LX('n1-sal-tym', 'Role na sále a základní nástroje', 10, 'Kdo co dělá a jak se jmenují nástroje, které budeš podávat i používat.', {
      intro: 'Operace je týmová práce. Každý má jasnou roli a domluva se drží pevných pravidel. Jako Intern Doctor budeš nejčastěji asistovat – a musíš znát nástroje, které potřebuješ.',
      vyklad: `### Role

- **Operatér** – vede výkon a odpovídá za něj.
- **Asistent** – drží háky, odsává, stříhá stehy, podává tah na tkáni. Jako Intern Doctor jsi nejčastěji tady.
- **Instrumentářka** – sterilní sestra, připravuje a podává nástroje, počítá roušky a jehly.
- **Obíhající sestra** – nesterilní, podává věci z balení, obsluhuje přístroje, zapisuje.
- **Anesteziologický tým** – samostatné oddělení: uspává pacienta a hlídá jeho životní funkce. Operatér se s ním domlouvá na začátku a při každé důležité změně (krvácení, konec výkonu).

### Bezpečnostní kontrola (time-out)

Před řezem se celý tým zastaví a nahlas potvrdí: **správný pacient, správný výkon, správná strana**, alergie, očekávaná ztráta krve, antibiotika podána, nástroje a přístroje připravené. Na konci se **spočítají roušky, jehly a nástroje** – nic nesmí zůstat v pacientovi.

### Základní nástroje

- **Skalpel** – řezání kůže a tkání. Podává se rukojetí napřed, čepel směrem dolů.
- **Pinzety** – chirurgická (se zoubky, drží kůži a fascii), anatomická (bez zoubků, na jemné tkáně a cévy).
- **Nůžky** – preparační (jemné, zahnuté) a na stehy (rovné, silné).
- **Peány a Kocherovy svorky** – svorky na cévy a tkáně, Kocher má zoubky.
- **Jehelec** – drží jehlu při šití.
- **Háky** – rozevírají ránu, aby operatér viděl.
- **Odsávačka** – odsává krev a tekutinu z rány.
- **Elektrokoagulace** – „elektrický nůž“, řeže a zastavuje drobné krvácení teplem.

### Domluva

Mluví se krátce a jasně: „Peán.“ „Odsávat.“ „Stehy stříhat.“ Instrumentářka podává nástroj do dlaně tak, aby ho operatér mohl hned použít. Hlášení „krvácí“ nebo „nevidím“ se říká hned a nahlas.`,
      blocks: [
        T(['Nástroj', 'K čemu'], [['Skalpel', 'Řez'], ['Chirurgická pinzeta', 'Drží kůži a pevné tkáně'], ['Anatomická pinzeta', 'Jemné tkáně, cévy'], ['Peán / Kocher', 'Svorka na cévu nebo tkáň'], ['Jehelec', 'Drží jehlu'], ['Háky', 'Rozevírají ránu'], ['Elektrokoagulace', 'Řez a zastavení drobného krvácení']]),
        S('Time-out před řezem', ['Pacient, výkon, strana.', 'Alergie.', 'Očekávaná ztráta krve.', 'Antibiotika podána?', 'Vše připraveno?']),
      ],
      quiz: [
        Q('Co se kontroluje při time-outu před řezem?', ['Počasí', 'Správný pacient, výkon a strana, alergie, antibiotika', 'Jen jméno operatéra', 'Nic'], 1, 'WHO bezpečnostní kontrola.'),
        Q('Na čem se spočítají roušky, jehly a nástroje?', ['Na začátku i na konci operace', 'Nikdy', 'Jen jednou týdně', 'Po propuštění'], 0, 'Nic nesmí zůstat v pacientovi.'),
        Q('Kdo uspává pacienta a hlídá jeho funkce během operace?', ['Asistent', 'Anesteziologický tým', 'Instrumentářka', 'Operatér sám'], 1, 'Samostatné oddělení.'),
      ],
    }),

    LX('n1-lokalni', 'Místní znecitlivění', 10, 'Lidokain, maximální dávky a jak poznat otravu.', {
      intro: 'U šití ran a malých výkonů znecitlivíš místo sám injekcí místního anestetika. Je to bezpečné, pokud znáš maximální dávku a víš, jak vypadá otrava.',
      vyklad: `### Jak to funguje

Místní anestetikum na chvíli zablokuje nervy v okolí vpichu, takže z místa nejde do mozku signál bolesti. Dotek a tlak pacient cítit může, bolest ne. Nejčastěji se používá **lidokain** (nástup za 2–5 minut, účinek asi 1–2 hodiny), na delší výkony **bupivakain** (nástup pomalejší, účinek 4–8 hodin).

### Koncentrace a výpočet dávky

**1% roztok = 10 mg v 1 ml.** 2% roztok = 20 mg v 1 ml.

Maximální dávka lidokainu u dospělého:
- **bez adrenalinu: 4,5 mg/kg** (nejvýš 300 mg),
- **s adrenalinem: 7 mg/kg** (nejvýš 500 mg).

Příklad: pacient 70 kg, 1% lidokain bez adrenalinu → 4,5 × 70 = 315 mg, tedy maximum 300 mg = **30 ml**. Většina ran potřebuje 5–10 ml.

### S adrenalinem

Adrenalin stáhne cévy: méně krvácení a anestetikum vydrží déle. Tradičně se nepoužívá v místech s jednou koncovou tepnou (prsty, nos, ucho, penis). **U nás pro prsty používej lidokain bez adrenalinu.**

### Techniky

- **Infiltrace** – tenkou jehlou se vpíchne do okrajů rány zevnitř rány (méně bolí než přes kůži) a postupně se pokračuje dál, vždy vpichem do už znecitlivělého místa.
- **Prstový blok** – vpich z obou stran kořene prstu u kosti, 1–2 ml na každou stranu. Znecitliví celý prst.
- Před vstříknutím vždy **nasaj** – pokud se objeví krev, jsi v cévě, posuň jehlu.
- Počkej pár minut a ověř účinek (píchnutí jehlou).

### Otrava místním anestetikem

Nastane při předávkování nebo vstříknutí do cévy. Příznaky postupně: **brnění kolem úst, kovová chuť, hučení v uších, závrať**, neklid, pak **křeče**, bezvědomí a **arytmie až zástava**.

Postup: **okamžitě přestaň**, volej pomoc (staršího lékaře a anesteziologii), kyslík, zajisti dýchání, křeče léčí benzodiazepin (midazolam). Specifický protilék je **20% tuková emulze** do žíly (1,5 ml/kg). Při zástavě resuscitace.`,
      blocks: [
        D([
          ['Lidokain 1 % (10 mg/ml)', 'max 4,5 mg/kg (300 mg)', 'Bez adrenalinu – i na prsty'],
          ['Lidokain s adrenalinem', 'max 7 mg/kg (500 mg)', 'Méně krvácení; ne na prsty u nás'],
          ['Bupivakain 0,5 % (5 mg/ml)', 'max 2 mg/kg (150 mg)', 'Pomalý nástup, dlouhý účinek'],
        ], 'Místní anestetika (dospělý)'),
        B('danger', 'Otrava', 'Brnění kolem úst, kovová chuť, hučení v uších → přestaň, volej pomoc, kyslík; křeče midazolam; protilék tuková emulze.'),
      ],
      quiz: [
        Q('Kolik mg lidokainu je v 1 ml 1% roztoku?', ['1 mg', '10 mg', '100 mg', '0,1 mg'], 1, '1 % = 10 mg/ml.'),
        Q('Maximální dávka lidokainu bez adrenalinu u 60 kg pacienta?', ['27 mg', '270 mg', '2 700 mg', '600 mg'], 1, '4,5 × 60 = 270 mg.'),
        Q('Během infiltrace pacient hlásí kovovou chuť a brnění rtů. Co uděláš?', ['Dopíchneš zbytek', 'Okamžitě přestaneš a voláš pomoc', 'Nic, je to normální', 'Dáš adrenalin'], 1, 'Počínající otrava.'),
      ],
    }),

    LX('n1-rany', 'Ošetření a šití ran', 14, 'Kdy šít, jak ránu připravit, druhy stehů a kdy stehy vytáhnout.', {
      intro: 'Šití rány je první chirurgický výkon, který budeš dělat sám (pod dozorem). Dobrá rána se zahojí tenkou jizvou; špatně ošetřená se zanítí nebo rozejde.',
      vyklad: `### Zhodnocení rány

- **Mechanismus** – řezná (čistá), tržná (rozdrcené okraje), bodná (hluboká, může zasáhnout orgány), kousnutí (vysoké riziko infekce), střelná (samostatná lekce ve vyšším stupni).
- **Hloubka a co je pod ní** – šlachy, nervy, cévy, klouby. Vyšetři **hybnost a citlivost** prstů **před** znecitlivěním.
- **Stáří rány** – obvykle se šije do **6–8 hodin** (obličej a hlava až do 24 hodin, mají dobré prokrvení). Starší a znečištěné rány se nechávají hojit otevřené nebo se šijí odloženě.
- **Cizí těleso** – sklo, štěrk; u podezření RTG.

### Kdy nešít

Kousnutí (kromě obličeje), silně znečištěné a staré rány, bodné rány s podezřením na poranění hlubších struktur (ty patří na sál), rány s infekcí.

### Příprava

1. Znecitlivění (místní anestetikum).
2. **Výplach** – hodně tekutiny pod tlakem (stříkačkou), čistí lépe než dezinfekce. Fyziologický roztok nebo pitná voda.
3. **Revize** – podívej se do celé hloubky; odstraň cizí tělesa a odumřelé okraje.
4. Sterilní rouška kolem rány.

### Stehy

- **Jednotlivý steh** – nejběžnější. Vpich asi 3–5 mm od okraje, stejně hluboko na obou stranách, okraje se mají lehce **vyvrátit ven** (rovná jizva po zhojení). Uzel na stranu, ne přímo nad ránu. Neutahuj – rána otéká.
- **Matracový steh (Donati)** – u napjatých ran, dobře vyvrací okraje.
- **Pokračovací steh** – rychlý, u dlouhých ran bez napětí.
- **Podkožní (intradermální) steh** – na obličeji, kosmeticky nejlepší.
- **Lepení a náplasťové stehy** – malé povrchní rány bez napětí, děti.

Materiál: na kůži **nevstřebatelné** vlákno (obličej tenké 5-0 až 6-0, trup a končetiny 3-0 až 4-0); do hloubky **vstřebatelné** vlákno.

### Po ošetření

Krytí, poučení (udržovat v suchu 24–48 h, známky infekce), **tetanus** – ověř očkování; pokud poslední dávka byla před více než 10 lety (u znečištěné rány 5 lety), přeočkovat.

**Vytažení stehů:** obličej 5 dní, hlava 7–10 dní, trup a paže 10 dní, nohy 10–14 dní, přes klouby 14 dní.`,
      blocks: [
        S('Šití rány', ['Vyšetři hybnost a citlivost.', 'Znecitlivění.', 'Výplach pod tlakem.', 'Revize do hloubky.', 'Steh 3–5 mm od okraje, okraje vyvrátit.', 'Krytí, tetanus, poučení.']),
        T(['Místo', 'Stehy ven'], [['Obličej', '5 dní'], ['Hlava', '7–10 dní'], ['Trup, paže', '10 dní'], ['Nohy', '10–14 dní'], ['Přes klouby', '14 dní']]),
      ],
      quiz: [
        Q('Kdy vyšetříš citlivost a hybnost prstů u rány na ruce?', ['Po znecitlivění', 'Před znecitlivěním', 'Vůbec ne', 'Až po zhojení'], 1, 'Po znecitlivění už to nepoznáš.'),
        Q('Kousnutí psem do předloktí, 10 hodin staré. Šít?', ['Ano, pevně', 'Spíš ne – vysoké riziko infekce, nechat otevřené', 'Lepit', 'Vždy'], 1, 'Kousnutí se kromě obličeje nešijí.'),
        Q('Kdy vytáhneš stehy z obličeje?', ['Po 5 dnech', 'Po 21 dnech', 'Po 1 dni', 'Nikdy'], 0, 'Obličej se hojí rychle.'),
      ],
    }),

    LX('n1-male-vykony', 'Malé výkony: absces a cizí těleso', 10, 'Otevření hnisavého ložiska a vyjmutí cizího tělesa.', {
      intro: 'Absces je ohraničené ložisko hnisu. Antibiotika do něj špatně proniknou – léčí se tím, že se otevře a hnis vyteče. Cizí těleso se vyjímá, když je vidět nebo nahmatat a nehrozí poškození hlubokých struktur.',
      vyklad: `### Absces

Bolestivý, zarudlý, teplý otok, který **fluktuuje** (pod prsty se přelévá tekutina). Často po vpichu, zarostlém chlupu, drobné ráně.

**Postup:**
1. Znecitlivění – infiltrace kolem a nad ložiskem (v hnisu anestetikum působí špatně, nečekej úplnou bezbolestnost).
2. **Řez** skalpelem přes nejvyšší místo, dostatečně dlouhý (aby se rána hned nezavřela), ve směru kožních linií.
3. **Vypuštění hnisu**, rozrušení přepážek uvnitř (pinzetou nebo prstem v rukavici).
4. **Výplach.**
5. **Volná drenáž** – pruh gázy nebo drén, aby se rána nezavřela dřív, než se vyčistí. Rána se **nešije**.
6. Převaz a kontrola za 24–48 hodin.

**Antibiotika** jen pokud je kolem velké zarudnutí (celulitida), horečka, pacient s cukrovkou nebo oslabenou imunitou, nebo absces v obličeji.

**Pozor:** absces na krku, v tříslech nebo u konečníku může být hluboký a těsně u velkých cév – ten patří staršímu lékaři nebo na sál. Pulzující bulka může být **výduť tepny**, ne absces – nikdy do ní neřež. Když si nejsi jistý, ultrazvuk.

### Cizí těleso

- **Třísky a sklo v kůži** – znecitlivit, malý řez nad tělesem, vyjmout pinzetou, vypláchnout. Sklo je na RTG vidět, dřevo ne (ultrazvuk).
- **Rybářský háček** – zatlačit hrot ven a odštípnout ostnatou část, nebo vytáhnout zpět po znecitlivění.
- **Hluboko zabodnuté těleso** (nůž, tyč) **se na oddělení nevytahuje!** Může ucpávat poraněnou cévu. Zafixovat a na sál.
- Vždy **tetanus**.

### Hlavní pravidlo

Výkon, u kterého nevíš, co je pod kůží, nedělej sám. **Zavolej staršího lékaře.**`,
      blocks: [
        S('Absces', ['Znecitlivit.', 'Dlouhý řez přes nejvyšší místo.', 'Vypustit, rozrušit přepážky.', 'Výplach.', 'Drenáž, nešít.', 'Kontrola za 24–48 h.']),
        B('danger', 'Nevytahovat', 'Zabodnutý nůž nebo tyč se nevytahuje na oddělení – zafixovat a na sál.'),
      ],
      quiz: [
        Q('Proč se absces otevírá a nestačí antibiotika?', ['Je to rychlejší', 'Antibiotika do hnisu špatně proniknou', 'Antibiotika jsou drahá', 'Nemá to důvod'], 1, 'Léčí drenáž.'),
        Q('Po otevření abscesu ránu:', ['Pevně zašiješ', 'Nešiješ a necháš drenáž', 'Zalepíš', 'Sešiješ a dáš sádru'], 1, 'Musí se vyčistit.'),
        Q('Pacientovi trčí z břicha nůž. Na oddělení:', ['Vytáhneš ho', 'Zafixuješ a pacient jde na sál', 'Zatlačíš ho', 'Ulomíš rukojeť a pustíš domů'], 1, 'Může ucpávat cévu.'),
      ],
    }),

    LX('n1-po-operaci', 'Péče o pacienta po operaci', 12, 'Co kontrolovat, varovné znaky a jak předcházet komplikacím.', {
      intro: 'Většina komplikací po operaci se dá zachytit včas, pokud víš, co a kdy sledovat. První dny rozhoduje pravidelná kontrola rány, tlaku, tepu, moči a bolesti.',
      vyklad: `### První hodiny

Pacient se z dospávacího pokoje vrací na oddělení. Zkontroluj: **vitální funkce** a NEWS2, vědomí, **bolest**, **ránu a drény** (kolik a co z nich teče), **moč**, infuze a ordinace od operatéra.

### Co hlídat první dny

- **Krvácení** – prosáklé krytí, hodně krve v drénu, rychlý tep, klesající tlak. Hemoglobin klesá se zpožděním.
- **Infekce rány** – zarudnutí, teplo, hnis, horečka obvykle **3.–5. den**. Otevřít a vypustit, odebrat výtěr.
- **Dýchání** – po operaci břicha a hrudníku pacient mělce dýchá kvůli bolesti → zápal plic. Prevence: tišení bolesti, **dechová cvičení**, kašel s oporou rány, brzké posazení.
- **Žilní trombóza a plicní embolie** – otok a bolest lýtka, náhlá dušnost. Prevence: **co nejdřív vstát**, injekce proti srážení (heparin) podle rizika, elastické punčochy.
- **Střeva** – po operaci břicha se střeva „probouzejí“ 1–3 dny. Zvracení a nafouklé břicho, které se nelepší, mohou znamenat neprůchodnost.
- **Únik ze střevního šití** (po operaci střeva) – horečka, rostoucí bolest, rychlý tep, zmatenost **kolem 3.–7. dne**. Vážné, volej operatéra.
- **Moč** – zadržování moči po operaci je časté; málo moči může být i krvácení nebo dehydratace.
- **Zmatenost (delirium)** u starších – hledej příčinu: bolest, infekce, léky, zadržená moč, nedostatek kyslíku.

### Horečka po operaci – podle dne (pomůcka)

- **1.–2. den:** reakce na operaci, dechové komplikace.
- **3.–5. den:** infekce močových cest, rány, zápal plic.
- **5.–7. den:** únik ze šití, absces v břiše.
- **Kdykoli:** trombóza, reakce na léky, infekce kanyly.

### Kdy volat operatéra nebo staršího lékaře

Krvácení, náhle zesílená bolest, horečka s rychlým tepem, NEWS2 5 a víc, málo moči přes tekutiny, zhoršené vědomí, dušnost. Volej včas – oprava malé komplikace je snazší než velké.`,
      blocks: [
        T(['Den', 'Horečka – myslet na'], [['1.–2.', 'Reakce na operaci, dýchání'], ['3.–5.', 'Moč, rána, zápal plic'], ['5.–7.', 'Únik ze šití, absces'], ['Kdykoli', 'Trombóza, léky, kanyla']]),
        S('Prevence komplikací', ['Tišit bolest.', 'Dechová cvičení, kašel.', 'Co nejdřív vstát.', 'Prevence trombózy.', 'Kontrola rány a drénů.', 'Bilance tekutin.']),
      ],
      quiz: [
        Q('4. den po operaci zarudlá, teplá rána s hnisem. Co uděláš?', ['Nic', 'Otevřeš a vypustíš, výtěr, informuješ operatéra', 'Zalepíš ji', 'Přidáš jen paracetamol'], 1, 'Infekce rány.'),
        Q('Nejlepší prevence trombózy a zápalu plic po operaci?', ['Ležet týden', 'Brzy vstát, dýchat zhluboka, tišit bolest', 'Nic nepít', 'Antibiotika všem'], 1, 'Pohyb a dýchání.'),
        Q('5. den po operaci střeva: horečka, rostoucí bolest, tep 120. Na co myslíš?', ['Normální stav', 'Únik ze střevního šití – volat operatéra', 'Únava', 'Chřipka'], 1, 'Vážná komplikace.'),
      ],
    }),
  ],
};

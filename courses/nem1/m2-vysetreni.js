import { T, S, B, Q, ECG, TW, LX } from '../_h.js';

export default {
  id: 'n1-vysetreni', title: 'Laboratoř, EKG a RTG', summary: 'Krevní obraz, biochemie, moč, EKG systematicky a RTG hrudníku.',
  lessons: [
    LX('n1-krevni-obraz', 'Krevní obraz', 10, 'Červené krvinky, bílé krvinky a destičky – co znamenají odchylky.', {
      intro: 'Krevní obraz spočítá buňky v krvi: červené krvinky (nesou kyslík), bílé krvinky (bojují s infekcí) a krevní destičky (srážení). Je to nejčastější krevní test v nemocnici.',
      vyklad: `### Hemoglobin (Hb)

Bílkovina v červených krvinkách, která váže kyslík. Normálně u mužů asi **135–175 g/l**, u žen **120–160 g/l**. Nízký hemoglobin je **anémie** (chudokrevnost). Příčiny: krvácení (náhlé nebo dlouhodobé – třeba z žaludku), nedostatek železa nebo vitamínů, nemoci kostní dřeně a ledvin.

Pozor: **při čerstvém krvácení je hemoglobin zpočátku normální.** Ztrácí se celá krev, takže poměr se nemění – klesne až po hodinách, když tělo doplní tekutinu. Krvácejícího pacienta posuzuj podle stavu, ne podle prvního hemoglobinu.

Transfuze se u stabilního pacienta obvykle zvažuje při hemoglobinu **pod 70 g/l** (u nemocí srdce pod 80). Krvácejícímu pacientovi se dává podle krvácení a stavu, ne podle čísla.

### Bílé krvinky (leukocyty)

Normálně **4–10 × 10⁹/l**. Zvýšené (leukocytóza) bývají při bakteriální infekci, zánětu, stresu, po kortikoidech. Snížené (leukopenie) po chemoterapii, u některých virových infekcí, nemocí kostní dřeně – takový pacient je ohrožen infekcí. Velmi vysoké hodnoty (desítky a stovky) mohou znamenat leukémii.

### Krevní destičky (trombocyty)

Normálně **150–400 × 10⁹/l**. Pod 50 roste riziko krvácení při operaci, pod 10–20 hrozí samovolné krvácení. Nízké destičky: krvácení s velkou spotřebou, sepse, některé léky, nemoci jater a kostní dřeně.

### Hematokrit a další

Hematokrit je podíl krvinek v krvi (asi 40–50 %). Velikost krvinek (MCV) pomáhá rozlišit příčinu anémie: malé krvinky = nedostatek železa nebo chronické krvácení, velké = nedostatek vitamínu B12 nebo kyseliny listové, alkohol.`,
      blocks: [
        T(['Hodnota', 'Normál', 'Na co myslet'], [['Hemoglobin', 'M 135–175, Ž 120–160 g/l', 'Nízký: krvácení, železo, ledviny'], ['Leukocyty', '4–10 × 10⁹/l', 'Vysoké: infekce, zánět; nízké: ohrožení infekcí'], ['Trombocyty', '150–400 × 10⁹/l', 'Pod 50: riziko krvácení při výkonu']], 'Krevní obraz – normy'),
        B('danger', 'Čerstvé krvácení', 'Hemoglobin je zpočátku normální. Posuzuj stav pacienta, ne první číslo.'),
      ],
      quiz: [
        Q('Pacient po postřelení, tep 130, tlak 85/50, hemoglobin 140 g/l. Jak to vyložíš?', ['Nekrvácí, Hb je normální', 'Hb je u čerstvého krvácení zpočátku normální – rozhoduje stav', 'Má málo krve v kostní dřeni', 'Chyba laboratoře'], 1, 'Hb klesne až po hodinách.'),
        Q('Normální počet trombocytů?', ['10–40 × 10⁹/l', '150–400 × 10⁹/l', '1000–2000 × 10⁹/l', '4–10 × 10⁹/l'], 1, 'Pod 50 roste riziko krvácení při výkonu.'),
        Q('Malé červené krvinky (nízké MCV) ukazují nejčastěji na:', ['Nedostatek B12', 'Nedostatek železa nebo chronické krvácení', 'Alkohol', 'Nic'], 1, 'Mikrocytární anémie.'),
      ],
    }),

    LX('n1-biochemie', 'Biochemie: ionty, ledviny, játra, srdce', 14, 'Nejčastější krevní hodnoty a které jsou urgentní.', {
      intro: 'Biochemie změří látky rozpuštěné v krvi: minerály (ionty), odpadní látky, které vylučují ledviny, enzymy z jater a srdce, cukr a zánět. Některé odchylky jsou životu nebezpečné a řeší se hned.',
      vyklad: `### Minerály (ionty)

- **Sodík (Na)** 135–145 mmol/l. Nízký (hyponatrémie) způsobuje zmatenost, křeče – častý u starších, po diureticích. Upravuje se **pomalu**, rychlá úprava poškodí mozek.
- **Draslík (K)** 3,5–5,1 mmol/l. **Nejnebezpečnější odchylka**: vysoký i nízký draslík vyvolá smrtelné arytmie. Nad 6,5 nebo se změnami na EKG je to akutní stav. Pozor na falešně vysoký draslík z rozbitých krvinek při špatném odběru – když nesedí, odeber znovu.

### Ledviny

- **Kreatinin** asi 60–110 µmol/l a **urea** 2,5–8 mmol/l. Rostou, když ledviny přestávají čistit krev. Rozhoduje **změna** oproti předchozí hodnotě – vzestup o polovinu je akutní poškození ledvin.
- Při zhoršených ledvinách **uprav dávky léků**, které ledviny vylučují (řada antibiotik, léky na ředění krve), a vyhni se lékům, které ledviny poškozují (protizánětlivé léky typu ibuprofen, kontrastní látka).

### Játra

**ALT a AST** (enzymy z poškozených jaterních buněk), **bilirubin** (žloutenka), **ALP a GGT** (překážka odtoku žluči). Vysoké ALT/AST: zánět jater, léky (paracetamol), šok. Vysoký bilirubin s ALP: kámen nebo nádor ve žlučovodu.

### Srdce a cévy

- **Troponin** – uvolní se z poškozeného srdečního svalu. Rozhoduje **vzestup** mezi dvěma odběry (obvykle 0 a 1–3 hodiny). Zvýšený je i při selhání ledvin, sepsi nebo plicní embolii – vždy hodnoť s EKG a příznaky.
- **D-dimery** – štěpy sraženin. **Normální D-dimery u pacienta s nízkou pravděpodobností plicní embolie embolii vylučují.** Zvýšené jsou ale u spousty jiných stavů (operace, úraz, těhotenství, stáří), takže samy nic nedokazují.

### Zánět, cukr, laktát

- **CRP** pod 5 mg/l. Vysoké při bakteriální infekci a zánětu; stoupá se zpožděním 12–24 hodin.
- **Glukóza** nalačno 3,9–5,6 mmol/l.
- **Laktát** pod 2 mmol/l. Vysoký znamená, že tkáně trpí nedostatkem kyslíku – šok, sepse. Nad 4 je vážné.`,
      blocks: [
        T(['Hodnota', 'Normál', 'Kdy urgentní'], [['Draslík', '3,5–5,1 mmol/l', 'Nad 6,5 nebo změny EKG; pod 2,5'], ['Sodík', '135–145 mmol/l', 'Pod 120 nebo s křečemi'], ['Kreatinin', '60–110 µmol/l', 'Rychlý vzestup, málo moči'], ['Glukóza', '3,9–5,6 mmol/l', 'Pod 3 nebo nad 20 s acidózou'], ['Laktát', 'pod 2 mmol/l', 'Nad 4 – šok, sepse'], ['CRP', 'pod 5 mg/l', 'Vysoké + známky sepse']], 'Biochemie – normy'),
        B('tip', 'Rozhoduje trend', 'U kreatininu i troponinu je důležitější změna mezi odběry než jedno číslo.'),
      ],
      quiz: [
        Q('Která odchylka iontů je nejrychleji smrtelná?', ['Chloridy', 'Draslík (vysoký i nízký)', 'Fosfor', 'Hořčík mírně snížený'], 1, 'Vyvolá arytmie.'),
        Q('Normální D-dimery u pacienta s nízkou pravděpodobností plicní embolie:', ['Embolii potvrzují', 'Embolii prakticky vylučují', 'Nemají význam', 'Znamenají infarkt'], 1, 'Vysoké ale samy nic nedokazují.'),
        Q('Jak rychle upravovat nízký sodík?', ['Co nejrychleji', 'Pomalu – rychlá úprava poškodí mozek', 'Vůbec ne', 'Jednou dávkou soli'], 1, 'Osmotická demyelinizace.'),
      ],
    }),

    LX('n1-moc', 'Moč a krevní plyny – základy', 8, 'Co prozradí vyšetření moči a k čemu je krevní plyn.', {
      intro: 'Vyšetření moči je levné a rychlé a prozradí infekci, krvácení z močových cest nebo cukrovku. Krevní plyny ukážou, jak pacient dýchá a jestli nemá v krvi kyselinu.',
      vyklad: `### Moč

Testovací proužek se ponoří do moči a změní barvy:

- **Leukocyty a nitrity** – infekce močových cest. Nitrity tvoří některé bakterie, takže pozitivní nitrity jsou pro infekci silný důkaz.
- **Krev** – kámen, infekce, úraz ledviny nebo měchýře, nádor. Po úrazu břicha nebo zad je krev v moči důvod k CT.
- **Glukóza** – cukr v moči při vysoké hladině v krvi (cukrovka).
- **Ketony** – tělo spaluje tuky místo cukru: hladovění, nebo u diabetika nebezpečná **ketoacidóza**.
- **Bílkovina** – poškozené ledviny.

U starších lidí bývají bakterie v moči často i bez infekce – **neléčí se, pokud nemají příznaky**.

### Množství moči

Moč je okno do oběhu. Dospělý by měl vyloučit aspoň **0,5 ml/kg za hodinu** (u 70 kg asi 35 ml/h). Méně znamená, že ledviny nedostávají dost krve (šok, dehydratace), nebo že selhávají. U vážně nemocného se proto zavádí močový katetr a měří se každou hodinu.

### Krevní plyny (ABR / ASTRUP)

Odběr z tepny (nebo žíly) změří:
- **pH** – 7,35–7,45. Pod 7,35 je krev kyselá (acidóza), nad 7,45 zásaditá (alkalóza).
- **pCO₂** – oxid uhličitý, 4,7–6,0 kPa. Vysoký = pacient málo dýchá.
- **pO₂** – kyslík v tepenné krvi.
- **Bikarbonát a BE** – zásoba zásad; nízké při metabolické acidóze (šok, ketoacidóza, selhání ledvin).
- **Laktát, draslík, hemoglobin** – výsledek do pár minut, rychleji než z laboratoře.

Podrobné čtení krevních plynů je v dalším stupni. Teď si zapamatuj: **nízké pH s nízkým bikarbonátem a vysokým laktátem je šok nebo sepse, dokud se neprokáže opak.**`,
      blocks: [
        T(['Proužek', 'Myslet na'], [['Leukocyty + nitrity', 'Infekce močových cest'], ['Krev', 'Kámen, úraz, infekce'], ['Glukóza + ketony', 'Cukrovka, ketoacidóza'], ['Bílkovina', 'Poškozené ledviny']]),
      ],
      quiz: [
        Q('Kolik moči by měl dospělý vylučovat minimálně?', ['5 ml/kg/h', '0,5 ml/kg/h', '50 ml/den', '2 litry za hodinu'], 1, 'Méně = ledviny nedostávají krev nebo selhávají.'),
        Q('Senior bez potíží, v moči bakterie. Léčit antibiotiky?', ['Ano vždy', 'Ne, bez příznaků se neléčí', 'Jen injekčně', 'Ano, dvojitou dávkou'], 1, 'Asymptomatická bakteriurie.'),
        Q('Normální pH krve?', ['6,8–7,0', '7,35–7,45', '7,8–8,0', '5,5'], 1, 'Pod 7,35 acidóza.'),
      ],
    }),

    LX('n1-ekg', 'EKG pro lékaře systematicky', 14, 'Postup čtení, který nic nevynechá.', {
      intro: 'Na oddělení budeš číst desítky EKG. Pokud je čteš vždy stejným postupem, nepřehlédneš nic důležitého – ani nečekaný nález u pacienta, který přišel s něčím úplně jiným.',
      vyklad: `### Postup v osmi krocích

1. **Údaje** – správný pacient, datum, rychlost papíru 25 mm/s.
2. **Rytmus** – je před každým QRS vlna P? Je pravidelný? Sinusový rytmus má P vlny pozitivní ve II.
3. **Frekvence** – 300 děleno počtem velkých čtverců mezi dvěma QRS (nebo počet QRS za 10 s × 6).
4. **Osa** – kam směřuje elektřina srdce. Pozitivní QRS v I a aVF = normální osa. Výrazná odchylka může ukázat blokádu nebo přetížení komory.
5. **PR interval** – 0,12–0,20 s. Delší = AV blokáda I. stupně; P bez QRS = vyšší blokáda.
6. **QRS** – do 0,12 s. Širší = blokáda raménka, komorový rytmus, vysoký draslík, předávkování některými léky.
7. **ST a T** – elevace (zvednutí) = čerstvý infarkt nebo zánět osrdečníku; deprese a inverze T = ischemie nebo přetížení.
8. **QT** – opravený QTc nad 470 ms (ženy) / 450 ms (muži) zvyšuje riziko nebezpečné arytmie. Častá příčina: léky (některá antibiotika, léky proti zvracení, psychiatrické léky), nízký draslík a hořčík.

### Nálezy, které nesmíš přehlédnout

- **Elevace ST** ve dvou sousedních svodech – infarkt, okamžitě kardiolog.
- **Nová blokáda levého raménka** s bolestí na hrudi – jednej jako u infarktu.
- **Vysoké hrotnaté T, široké QRS** – vysoký draslík.
- **Kompletní AV blokáda** – síně a komory nejdou spolu, pacient může omdlít nebo se zastavit.
- **Fibrilace síní** – nepravidelný rytmus bez P vln; řeší se frekvence a ředění krve proti mrtvici.
- **Prodloužené QT** – zkontroluj léky a ionty.

### Porovnávej

Vždy porovnej se **starším EKG** stejného pacienta, pokud existuje. Mnoho „děsivých“ nálezů je u pacienta roky stejných – a naopak malá nová změna může být to podstatné.`,
      blocks: [
        S('8 kroků', ['Údaje a rychlost.', 'Rytmus.', 'Frekvence.', 'Osa.', 'PR 0,12–0,20 s.', 'QRS do 0,12 s.', 'ST a T.', 'QTc.']),
        TW('anterior', 'Elevace ST ve V1–V4 – přední infarkt.'),
        ECG('hyperk', 'Vysoký draslík: hrotnaté T, rozšiřující se QRS.'),
        ECG('avb3', 'Kompletní AV blokáda.'),
        ECG('afib', 'Fibrilace síní.'),
      ],
      quiz: [
        Q('Hrotnatá vysoká T a rozšířené QRS ukazují na:', ['Nízký sodík', 'Vysoký draslík', 'Hypotermii', 'Normál'], 1, 'Hyperkalémie – akutní stav.'),
        Q('Normální délka PR intervalu?', ['0,02–0,05 s', '0,12–0,20 s', '0,40–0,60 s', 'Nad 1 s'], 1, 'Delší = AV blokáda I. stupně.'),
        Q('Co uděláš vždy, když máš k dispozici starší EKG?', ['Nic', 'Porovnáš – rozhoduje nová změna', 'Vyhodíš ho', 'Natočíš znovu to staré'], 1, 'Nový nález je podstatný.'),
      ],
    }),

    LX('n1-rtg', 'RTG hrudníku', 12, 'Systematické čtení a pět nálezů, které musíš poznat.', {
      intro: 'Rentgen hrudníku je nejčastější snímek v nemocnici. Na RTG je vzduch černý, kosti bílé a tekutina a orgány šedobílé. Čti ho vždy stejným postupem.',
      vyklad: `### Postup ABCDE

- **A – Airway (průdušnice)** – je uprostřed? Posunutá od strany ukazuje na tenzní pneumotorax nebo velký výpotek, ke straně na zkolabovanou plíci.
- **B – Breathing (plíce)** – porovnej obě strany shora dolů. Hledej bílá místa (tekutina, zápal), chybějící plicní kresbu (pneumotorax) a jestli jsou vidět ostré úhly mezi bránicí a žebry.
- **C – Cardiac (srdce)** – na zadopředním snímku má být srdce **užší než polovina hrudníku**. Širší = zvětšené srdce nebo tekutina v osrdečníku.
- **D – Diaphragm (bránice)** – pravá bránice je o něco výš. **Vzduch pod bránicí** = proděravělý žaludek nebo střevo – chirurgický problém.
- **E – Everything else** – žebra (zlomeniny), klíční kosti, hadičky a katetry (kde končí?), měkké tkáně (vzduch pod kůží).

### Pět nálezů, které musíš poznat

1. **Zápal plic** – bílé zastínění jedné části plíce, často se zřetelnými průduškami uvnitř (vzduchový bronchogram).
2. **Výpotek** – tekutina na spodině, zakrývá úhel bránice, horní okraj je obloukovitý.
3. **Pneumotorax** – tenká bílá čára okraje plíce a za ní černo bez plicní kresby. Tenzní pneumotorax se léčí **dřív, než je snímek** – je to klinická diagnóza.
4. **Srdeční selhání** – velké srdce, rozšířené cévy v horních polích, rozmazané plíce kolem plicních hilů („motýlí křídla“), tenké linie na periferii, výpotky.
5. **Vzduch pod bránicí** – srpek černi pod bránicí na snímku vestoje.

### Kde končí hadičky

Po zavedení kontroluj: **centrální žilní katetr** má končit v horní duté žíle nad srdcem; **sonda do žaludku** pod bránicí v žaludku (ne v plíci!); **drén v hrudníku** uvnitř hrudníku s otvory v pohrudnici.`,
      blocks: [
        T(['Nález', 'Jak vypadá'], [['Zápal plic', 'Bílé zastínění části plíce'], ['Výpotek', 'Tekutina na spodině, zakrytý úhel bránice'], ['Pneumotorax', 'Okraj plíce, za ním černo bez kresby'], ['Srdeční selhání', 'Velké srdce, městnání, výpotky'], ['Vzduch pod bránicí', 'Černý srpek pod bránicí']]),
        B('danger', 'Tenzní pneumotorax', 'Je to klinická diagnóza. Pacient se zhoršuje, průdušnice je posunutá – dekomprese, nečekej na snímek.'),
      ],
      quiz: [
        Q('Vzduch pod bránicí na RTG vestoje znamená:', ['Normál', 'Proděravělý žaludek nebo střevo', 'Zápal plic', 'Infarkt'], 1, 'Chirurgická náhlá příhoda.'),
        Q('Jak široké má být srdce na zadopředním snímku?', ['Užší než polovina hrudníku', 'Celý hrudník', 'Přesně dvě třetiny', 'Na tom nezáleží'], 0, 'Kardiotorakální index pod 0,5.'),
        Q('Sonda do žaludku má na RTG končit:', ['V průdušce', 'Pod bránicí v žaludku', 'V krku', 'V srdci'], 1, 'V plíci je nebezpečná.'),
      ],
    }),
  ],
};

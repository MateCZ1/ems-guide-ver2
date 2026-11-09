import { T, S, B, Q, D, ECG, LX } from '../_h.js';

export default {
  id: 'n2-interna', title: 'Akutní interna: infekce, ledviny, metabolismus, krev', summary: 'Sepse, selhání ledvin a ionty, cukrovka, krvácení do trávicího traktu, mrtvice a křeče, antikoagulace a transfuze, krevní plyny.',
  lessons: [
    LX('n2-sepse', 'Sepse: první hodina', 12, 'Rozpoznat, odebrat, podat antibiotika, doplnit tekutiny.', {
      intro: 'Sepse je infekce, na kterou tělo reaguje tak silně, že začnou selhávat orgány. Každá hodina zpoždění antibiotik zvyšuje úmrtnost. Proto se postupuje podle pevného balíčku úkonů.',
      vyklad: `### Jak sepsi poznat

Infekce (nebo podezření) a k tomu známky selhávání orgánů: **zmatenost**, **rychlé dýchání**, **nízký tlak**, málo moči, vysoký laktát, nízké destičky, žloutenka. Na oddělení pomůže **NEWS2 5 a víc** u pacienta s infekcí. Rychlé skóre qSOFA: zmatenost, dech 22 a víc, systolický tlak 100 a méně – dva body znamenají vysoké riziko.

**Septický šok**: nízký tlak, který nereaguje na tekutiny a potřebuje vazopresory, s laktátem nad 2.

### Balíček první hodiny

1. **Laktát** – změřit, opakovat do 2–4 hodin, pokud je vysoký.
2. **Hemokultury** (dvě sady) – **před** antibiotiky, ale nezdržovat je.
3. **Antibiotika širokého spektra do 1 hodiny.** Podle místa infekce: plíce, moč, břicho, kůže, neznámé. Na neznámé ložisko obvykle piperacilin/tazobaktam; u alergie jiné podle protokolu.
4. **Tekutiny 30 ml/kg** krystaloidu při nízkém tlaku nebo laktátu 4 a víc – po bolusech s přehodnocením (opatrně u srdečního selhání).
5. **Noradrenalin** při tlaku, který po tekutinách nestoupne – cíl **střední tlak 65 mmHg**. To už je JIP.

### Hledej a odstraň zdroj

Antibiotika nevyléčí absces, ucpanou žlučovou cestu, proděravělé střevo nebo infikovaný katetr. **Kontrola zdroje** do 6–12 hodin: drenáž, operace, výměna katetru. Proto u každé sepse hledej, odkud je – vyšetření, moč, RTG, ultrazvuk, CT.

### Další dny

Podle kultur **zúžit antibiotika** na cílené, sledovat laktát, moč, vědomí a orgány. Antibiotika obvykle 5–7 dní, déle u abscesů, infekcí kostí a srdečních chlopní.`,
      blocks: [
        S('Hodina 1', ['Laktát.', 'Hemokultury.', 'Antibiotika.', 'Tekutiny 30 ml/kg při hypotenzi / laktátu ≥ 4.', 'Noradrenalin, pokud tlak nestoupne.', 'Hledat zdroj.']),
        B('tip', 'Kontrola zdroje', 'Absces, ucpaný žlučovod, proděravělé střevo: antibiotika nestačí – drenáž nebo operace.'),
      ],
      quiz: [
        Q('Kdy podat antibiotika u septického šoku?', ['Do 24 h', 'Do 1 hodiny', 'Až po kulturách', 'Za 3 dny'], 1, 'Každá hodina zvyšuje úmrtnost.'),
        Q('Kolik tekutin v úvodu při hypotenzi u sepse?', ['5 ml/kg', '30 ml/kg po bolusech', '100 ml/kg najednou', 'Žádné'], 1, 'Opatrně u srdečního selhání.'),
        Q('Sepse ze žlučových cest s ucpaným žlučovodem. Stačí antibiotika?', ['Ano', 'Ne – nutná drenáž (kontrola zdroje)', 'Ano, dvojitá dávka', 'Jen tekutiny'], 1, 'Zdroj musí pryč.'),
      ],
    }),

    LX('n2-ledviny', 'Selhání ledvin a nebezpečné ionty', 14, 'Akutní poškození ledvin, vysoký draslík, nízký sodík.', {
      intro: 'Ledviny čistí krev a drží rovnováhu vody a minerálů. Když náhle selžou, hromadí se draslík, kyseliny a voda. Nejnebezpečnější je vysoký draslík, který zastaví srdce.',
      vyklad: `### Akutní poškození ledvin (AKI)

Kreatinin stoupne o 26,5 µmol/l za 48 hodin nebo na 1,5násobek, nebo pacient močí méně než 0,5 ml/kg za hodinu 6 hodin.

Příčiny hledej ve třech místech:
- **Před ledvinami** (nejčastější) – málo krve: dehydratace, krvácení, šok, srdeční selhání. Léčí se tekutinami a léčbou příčiny.
- **V ledvinách** – léky (protizánětlivé, některá antibiotika, kontrastní látka), rozpad svalů po úrazu nebo dlouhém ležení (rabdomyolýza), zánět.
- **Za ledvinami** – překážka odtoku: zvětšená prostata, kámen, nádor. **Ultrazvuk** ukáže rozšířené ledviny, **katetr** do močového měchýře často vyřeší.

Vysaď léky, které ledviny poškozují, uprav dávky ostatních, sleduj bilanci a ionty denně.

### Vysoký draslík (hyperkalémie)

Draslík nad 6,5 mmol/l nebo **změny na EKG** (hrotnaté T, rozšířené QRS) = akutní stav:
1. **Kalcium** do žíly – 10% kalcium glukonát 30 ml (nebo chlorid 10 ml) během 5–10 minut. Nesníží draslík, ale **ochrání srdce** během minut. Lze opakovat.
2. **Inzulin s glukózou** – 10 jednotek rychlého inzulinu + 25 g glukózy. Za 15–30 minut nažene draslík do buněk. Kontroluj cukr.
3. **Salbutamol** nebulizací 10–20 mg – také posune draslík do buněk.
4. **Odstranění draslíku z těla** – diuretika, pryskyřice, a při selhání ledvin **dialýza**.

### Nízký sodík (hyponatrémie)

Pod 125 s příznaky (zmatenost, zvracení, křeče) je nebezpečný. **Těžké příznaky** (křeče, bezvědomí): 3% NaCl 150 ml během 20 minut, opakovat podle sodíku. Jinak hledej příčinu (diuretika, zvracení, srdeční selhání, nadměrné pití, onemocnění plic a mozku) a uprav ji.

**Rychlost úpravy: nejvýš 8–10 mmol/l za 24 hodin.** Rychlejší úprava poškodí mozkový kmen nevratně (osmotická demyelinizace). Sodík měř každé 4–6 hodin.`,
      blocks: [
        ECG('hyperk', 'Hyperkalémie na EKG – kalcium hned.'),
        D([
          ['Kalcium glukonát 10 %', '30 ml i.v. během 5–10 min', 'Chrání srdce, opakovat dle EKG'],
          ['Inzulin + glukóza', '10 j rychlého inzulinu + 25 g glukózy i.v.', 'Kontroluj glykémii'],
          ['Salbutamol', '10–20 mg nebulizací', 'Doplněk'],
          ['3% NaCl', '150 ml během 20 min', 'Jen těžká symptomatická hyponatrémie'],
        ], 'Ionty'),
        B('danger', 'Sodík pomalu', 'Nejvýš 8–10 mmol/l za 24 hodin.'),
      ],
      quiz: [
        Q('Draslík 7,2 a široké QRS. První lék?', ['Furosemid', 'Kalcium i.v.', 'Draslík', 'Paracetamol'], 1, 'Ochrana srdce během minut.'),
        Q('Starší muž, málo moči, hmatný velký močový měchýř. První krok?', ['Dialýza', 'Zavést močový katetr', 'Furosemid', 'CT hlavy'], 1, 'Překážka za ledvinami.'),
        Q('Maximální rychlost zvýšení sodíku za 24 hodin?', ['30 mmol/l', '8–10 mmol/l', '1 mmol/l', 'Bez limitu'], 1, 'Jinak osmotická demyelinizace.'),
      ],
    }),

    LX('n2-diabetes', 'Diabetická ketoacidóza a hypoglykémie', 12, 'Inzulin, tekutiny a hlavně draslík.', {
      intro: 'U diabetika bez inzulinu tělo nemůže použít cukr, spaluje tuky a vznikají ketony, které okyselí krev. Ketoacidóza je život ohrožující, ale léčí se dobře – když se dodrží pořadí kroků.',
      vyklad: `### Diabetická ketoacidóza (DKA)

Pacient (často mladý diabetik 1. typu, nebo nově zjištěná cukrovka) zvrací, má bolesti břicha, je dehydratovaný, dýchá hluboce a rychle (**Kussmaulovo dýchání**), z dechu cítit aceton.

Diagnóza: **glukóza nad 11 mmol/l**, **ketony** v krvi nebo moči, **pH pod 7,3** nebo bikarbonát pod 15.

### Léčba v pořadí

1. **Tekutiny** – nejdůležitější a první: 1 litr krystaloidu během hodiny, pak postupně méně. Pacient obvykle ztratil 5–7 litrů.
2. **Draslík** – změř **před inzulinem**. Inzulin nažene draslík do buněk a hladina prudce klesne. **Pod 3,5 mmol/l inzulin nezačínej**, nejdřív doplň draslík. Mezi 3,5 a 5,5 přidávej draslík do infuzí.
3. **Inzulin** v infuzi pevnou rychlostí **0,1 jednotky/kg za hodinu**.
4. Když glukóza klesne pod 14 mmol/l, přidej **10% glukózu** – inzulin musí běžet dál, dokud nezmizí ketony. Cílem je vyčistit ketony, ne jen srazit cukr.
5. Sleduj glukózu každou hodinu, draslík a pH každé 2–4 hodiny.
6. Hledej spouštěč – infekce, vynechaný inzulin, infarkt.

### Hypoglykémie v nemocnici

Glukóza pod 4 mmol/l. Příznaky: pocení, třes, hlad, zmatenost, agresivita, křeče, bezvědomí.
- Při vědomí: **15–20 g rychlého cukru** ústy, kontrola za 15 minut, pak jídlo.
- Bez vědomí: **glukóza do žíly** (např. 100 ml 20% nebo 50 ml 40% glukózy), nebo glukagon 1 mg do svalu, pokud není žíla.
- Hledej příčinu: přeinzulinování, nenajedl se, léky na cukrovku při selhání ledvin (hromadí se – hypoglykémie se může vracet celé hodiny), alkohol, sepse.

### Hyperosmolární stav

U starších diabetiků 2. typu: velmi vysoký cukr (často nad 30), těžká dehydratace, zmatenost, bez velkých ketonů. Hlavní léčba jsou **tekutiny**, inzulin opatrně a v nižší dávce.`,
      blocks: [
        S('DKA – pořadí', ['Tekutiny 1 l za hodinu.', 'Draslík změřit – pod 3,5 nejdřív doplnit.', 'Inzulin 0,1 j/kg/h.', 'Glukóza pod 14 → přidat 10% glukózu, inzulin běží dál.', 'Hodinová glykémie, ionty, pH.', 'Spouštěč.']),
        B('danger', 'Draslík před inzulinem', 'Inzulin při nízkém draslíku vyvolá smrtelnou arytmii.'),
      ],
      quiz: [
        Q('DKA, draslík 3,1 mmol/l. Kdy začneš inzulin?', ['Hned', 'Až po doplnění draslíku nad 3,5', 'Nikdy', 'Za 24 h'], 1, 'Inzulin draslík dál sníží.'),
        Q('Glukóza klesla na 12 mmol/l, ketony trvají. Co uděláš s inzulinem?', ['Vypneš ho', 'Necháš běžet a přidáš 10% glukózu', 'Zdvojnásobíš', 'Dáš betablokátor'], 1, 'Cíl je vyčistit ketony.'),
        Q('Diabetik v bezvědomí, cukr 1,8, žíla nejde. Co podáš?', ['Cukr ústy', 'Glukagon 1 mg i.m.', 'Inzulin', 'Nic'], 1, 'Bez žíly glukagon.'),
      ],
    }),

    LX('n2-git', 'Krvácení do trávicího traktu', 12, 'Zvracení krve a černá stolice – stabilizace, léky, endoskopie.', {
      intro: 'Krvácení do trávicího traktu se projeví zvracením krve, „kávové sedliny“, černou dehtovitou stolicí nebo čerstvou krví z konečníku. Hlavní je stabilizovat pacienta a zajistit endoskopii.',
      vyklad: `### Odkud krvácí

- **Horní trávicí trakt** (jícen, žaludek, dvanáctník): zvracení krve, kávová sedlina, **černá stolice (meléna)**. Nejčastěji **vřed** (léky proti bolesti, aspirin, bakterie Helicobacter), u pacientů s cirhózou **jícnové varixy** (rozšířené žíly, krvácí masivně).
- **Dolní trávicí trakt**: čerstvá krev z konečníku – divertikly, hemoroidy, nádor, zánět. Masivní čerstvá krev s šokem může být i velké krvácení shora.

### Postup

1. **ABC** – u zvracení krve hrozí vdechnutí; pacient s poruchou vědomí potřebuje zajistit dýchací cesty (anesteziologie).
2. **Dva velké vstupy**, krevní obraz, srážení, **krevní skupina a zkouška kompatibility**, urea (u krvácení shora stoupá).
3. **Tekutiny** a **transfuze** – u stabilního pacienta při hemoglobinu pod 70 (u srdečních nemocí pod 80). U masivního krvácení podle stavu.
4. **Upravit srážení** – zjisti léky na ředění krve a zvrať jejich účinek (samostatná lekce).
5. **Inhibitor protonové pumpy** (pantoprazol 80 mg i.v.) – snižuje kyselost, sraženina na vředu lépe drží.
6. **Endoskopie do 24 hodin**, u nestabilních dřív – lékař ji vidí a zastaví (klipy, injekce, koagulace).

### Varixy u cirhózy

Pacient s nemocí jater (žloutenka, ascites – tekutina v břiše, alkoholismus) a masivním krvácením: k výše uvedenému **terlipresin** (sníží tlak v žilách jater) a **antibiotikum** (ceftriaxon – snižuje úmrtnost), endoskopie do 12 hodin. Při nezvladatelném krvácení tamponáda balónkovou sondou jako most.

### Skóre

**Glasgow-Blatchford** (urea, hemoglobin, tlak, tep, meléna, omdlení, nemoc jater, srdeční selhání) – pacient s 0–1 body může jít domů a na endoskopii ambulantně, ostatní přijmout.`,
      blocks: [
        S('Krvácení do GIT', ['Dýchací cesty – vdechnutí?', 'Dva velké vstupy, odběry, krevní skupina.', 'Tekutiny, transfuze podle stavu.', 'Zvrátit ředění krve.', 'Pantoprazol.', 'Endoskopie do 24 h (varixy 12 h).']),
        D([
          ['Pantoprazol', '80 mg i.v.', 'Vřed'],
          ['Terlipresin', '2 mg i.v. à 4 h', 'Jícnové varixy'],
          ['Ceftriaxon', '1 g i.v. denně', 'Cirhóza s krvácením'],
        ], 'Krvácení do trávicího traktu'),
      ],
      quiz: [
        Q('Černá dehtovitá stolice ukazuje nejčastěji na:', ['Hemoroidy', 'Krvácení z horního trávicího traktu', 'Zácpu', 'Infekci moči'], 1, 'Natrávená krev.'),
        Q('Pacient s cirhózou masivně zvrací krev. Co přidáš k běžnému postupu?', ['Ibuprofen', 'Terlipresin a antibiotikum', 'Heparin', 'Nic'], 1, 'Varixy.'),
        Q('Hranice pro transfuzi u stabilního pacienta bez srdeční nemoci?', ['Hb pod 70 g/l', 'Hb pod 130 g/l', 'Hb pod 30 g/l', 'Vždy'], 0, 'Restriktivní strategie.'),
      ],
    }),

    LX('n2-neuro', 'Mrtvice a křeče v nemocnici', 12, 'Rozpustit sraženinu včas a zastavit status epilepticus.', {
      intro: 'U mozkové mrtvice v nemocnici běží čas: rozpouštění sraženiny jde do 4,5 hodiny, vytažení sraženiny katetrem i později. U křečí, které nepřestávají, odumírají nervové buňky – léky se dávají rychle a po krocích.',
      vyklad: `### Mrtvice: první minuty

1. **Glukóza** (nízký cukr napodobí mrtvici).
2. **Čas, kdy byl pacient naposledy zdravý.**
3. **CT hlavy hned** – ukáže, jestli jde o **krvácení** (pak žádné rozpouštění sraženiny), nebo o ucpanou cévu. CT angiografie hledá velkou ucpanou tepnu.
4. **Neurolog** – rozhoduje o léčbě.

### Ucpaná céva (ischemická mrtvice)

- **Trombolýza** (alteplasa 0,9 mg/kg, max 90 mg; 10 % jako bolus, zbytek během hodiny) do **4,5 hodiny** od začátku, pokud nejsou kontraindikace (krvácení, nedávná operace nebo úraz hlavy, léky na ředění krve, tlak nad 185/110 – ten se před léčbou sníží).
- **Mechanická trombektomie** – katetrem se sraženina vytáhne z velké tepny, i do 24 hodin u vybraných pacientů.
- Po léčbě: tlak pod 180/105, polykání vyzkoušet před jídlem (riziko vdechnutí), prevence trombózy, rehabilitace.

### Krvácení do mozku

Snížit tlak (systolický kolem 140), **zvrátit ředění krve**, neurochirurg (operace u některých krvácení, hlavně v mozečku). Sledovat vědomí – zhoršení znamená růst krvácení nebo otok.

### Status epilepticus

Křeče trvající **přes 5 minut** nebo opakované bez návratu vědomí.

1. **0–5 min:** dýchací cesty, kyslík, glukóza, žilní vstup.
2. **5–10 min:** **benzodiazepin** – midazolam 10 mg do svalu, nebo lorazepam 4 mg / diazepam 10 mg do žíly. Lze jednou opakovat.
3. **10–30 min:** **druhá linie** – levetiracetam 60 mg/kg (max 4,5 g) nebo valproát 40 mg/kg i.v. během 10 minut.
4. **Nad 30 min:** celková anestezie a ventilace – **anesteziologie / JIP**.

Hledej příčinu: vysazené léky na epilepsii, alkohol, hypoglykémie, sodík, infekce mozku, úraz hlavy, nádor, otrava.`,
      blocks: [
        T(['Čas', 'Léčba ischemické mrtvice'], [['Do 4,5 h', 'Trombolýza (bez kontraindikací)'], ['Do 24 h (vybraní)', 'Mechanická trombektomie velké tepny'], ['Krvácení na CT', 'Žádná trombolýza – tlak, zvrátit ředění, neurochirurg']]),
        S('Status epilepticus', ['0–5 min: ABC, glukóza, vstup.', '5–10 min: benzodiazepin (opakovat 1×).', '10–30 min: levetiracetam / valproát.', 'Nad 30 min: anesteziologie.']),
      ],
      quiz: [
        Q('Co musí být před trombolýzou u mrtvice vždy?', ['MRI páteře', 'CT hlavy – vyloučit krvácení', 'Kolonoskopie', 'Nic'], 1, 'Krvácení je kontraindikace.'),
        Q('Křeče trvají 15 min po dvou dávkách benzodiazepinu. Další krok?', ['Další 3 dávky benzodiazepinu', 'Levetiracetam nebo valproát i.v.', 'Čekat', 'Paracetamol'], 1, 'Druhá linie.'),
        Q('Časové okno pro trombolýzu?', ['4,5 hodiny', '48 hodin', '30 minut', 'Kdykoli'], 0, 'Od posledního okamžiku, kdy byl zdravý.'),
      ],
    }),

    LX('n2-krev', 'Antikoagulace, její zvrat a transfuze', 12, 'Jak zastavit účinek léků na ředění krve a bezpečně podat krev.', {
      intro: 'Mnoho pacientů bere léky na ředění krve. Když začnou krvácet nebo potřebují akutní operaci, musíš vědět, který lék berou a čím jeho účinek zvrátit. A když dáváš krev, musíš ji podat bezpečně.',
      vyklad: `### Které léky a čím je zvrátit

- **Warfarin** – sleduje se **INR**. Při krvácení nebo akutní operaci: **vitamin K** 10 mg i.v. (účinek za hodiny) a **koncentrát protrombinového komplexu (PCC)** 25–50 j/kg (účinek za minuty).
- **Dabigatran** – protilátka **idarucizumab** 5 g i.v.
- **Rivaroxaban, apixaban, edoxaban** (inhibitory Xa) – specifický protilék andexanet, nebo **PCC** 50 j/kg.
- **Heparin** (do žíly) – **protamin**; účinek heparinu pod kůži (enoxaparin) zvrátí protamin jen částečně.
- **Léky proti destičkám** (aspirin, clopidogrel, ticagrelor) – protilék nemají; při život ohrožujícím krvácení transfuze destiček podle hematologa.

Vždy zjisti **kdy** byla poslední dávka – novější léky po 24–48 hodinách (při normálních ledvinách) většinou odezní samy.

### Před plánovanou operací

Warfarin se vysazuje asi 5 dní předem (cíl INR pod 1,5), novější antikoagulancia 1–2 dny (déle při selhání ledvin). U velmi rizikových pacientů (mechanická chlopeň) se mezi tím podává heparin – domluva s kardiologem.

### Transfuze bezpečně

1. **Krevní skupina a zkouška kompatibility** – vzorek s jasnou identifikací pacienta.
2. Před podáním **u lůžka** zkontroluj jméno, datum narození, krevní skupinu a číslo vaku – **dva lidé**.
3. První minuty pomalu a sleduj pacienta.
4. **Reakce**: horečka, třesavka, kopřivka, dušnost, bolest zad, pokles tlaku, tmavá moč. **Okamžitě zastavit**, zachovat vstup, podat podle závažnosti (antihistaminikum, adrenalin u anafylaxe, tekutiny), poslat vak a vzorek do laboratoře. Nejzávažnější je podání nesprávné skupiny – proto ta kontrola.
5. **Přetížení oběhu** u starších a srdečně nemocných – podávej pomaleji, zvaž furosemid.

### Kdy co

- **Erytrocyty** – anémie, krvácení.
- **Plazma** – krvácení s poruchou srážení, masivní krvácení.
- **Destičky** – nízké destičky s krvácením nebo před výkonem.
- **Fibrinogen / kryoprecipitát** – nízký fibrinogen při masivním krvácení.`,
      blocks: [
        T(['Lék', 'Zvrat'], [['Warfarin', 'Vitamin K 10 mg i.v. + PCC 25–50 j/kg'], ['Dabigatran', 'Idarucizumab 5 g i.v.'], ['Rivaroxaban, apixaban', 'Andexanet nebo PCC 50 j/kg'], ['Heparin i.v.', 'Protamin'], ['Aspirin, clopidogrel', 'Bez protiléku – destičky podle hematologa']]),
        B('danger', 'Kontrola u lůžka', 'Jméno, datum narození, skupina, číslo vaku – dva lidé. Nesprávná skupina zabíjí.'),
      ],
      quiz: [
        Q('Pacient na warfarinu, krvácení do mozku, INR 3,5. Co podáš?', ['Jen vitamin K', 'Vitamin K i.v. + PCC', 'Protamin', 'Heparin'], 1, 'PCC působí za minuty.'),
        Q('Protilék dabigatranu?', ['Protamin', 'Idarucizumab', 'Naloxon', 'Vitamin K'], 1, 'Specifická protilátka.'),
        Q('Během transfuze pacient dostane třesavku, bolest zad a tlak klesá. Co uděláš?', ['Zrychlíš transfuzi', 'Okamžitě zastavíš, zachováš vstup, léčíš a pošleš vak do laboratoře', 'Dáš paracetamol a pokračuješ', 'Nic'], 1, 'Možná reakce na nesprávnou krev.'),
      ],
    }),

    LX('n2-plyny', 'Čtení krevních plynů', 12, 'Čtyři kroky a aniontová mezera.', {
      intro: 'Krevní plyny řeknou, jestli je krev kyselá nebo zásaditá a proč – jestli za to mohou plíce (oxid uhličitý), nebo metabolismus (kyseliny a zásady). Čtou se vždy stejně ve čtyřech krocích.',
      vyklad: `### Normální hodnoty

pH 7,35–7,45; **pCO₂** 4,7–6,0 kPa (35–45 mmHg); **HCO₃⁻** 22–26 mmol/l; **BE** −2 až +2.

### Čtyři kroky

1. **pH** – acidóza (pod 7,35), nebo alkalóza (nad 7,45)?
2. **Kdo za to může?**
   - **Respirační**: pCO₂ jde stejným směrem jako problém – vysoké pCO₂ okyseluje (pacient málo dýchá: útlum po opioidech, CHOPN, únava), nízké pCO₂ zásaditost (hyperventilace).
   - **Metabolická**: bikarbonát nízký = acidóza, vysoký = alkalóza (zvracení, diuretika).
3. **Kompenzace** – druhý systém se snaží vyrovnat. U metabolické acidózy pacient zrychleně dýchá a snižuje pCO₂. Když nekompenzuje (pCO₂ je normální nebo vysoké), je to **smíšená porucha** – pacient se navíc unavuje.
4. **Aniontová mezera** u metabolické acidózy: **Na − (Cl + HCO₃)**, normálně asi 8–12.

### Aniontová mezera

- **Zvýšená** – v krvi je kyselina navíc:
  - **laktát** (šok, sepse, ischemie střeva),
  - **ketony** (diabetická nebo alkoholová ketoacidóza, hladovění),
  - **selhání ledvin**,
  - **otravy** (metanol, etylenglykol, salicyláty).
- **Normální** – ztráta bikarbonátu: průjem, píštěle, velké množství fyziologického roztoku.

### Kyslík

pO₂ hodnotíš vzhledem k tomu, kolik kyslíku pacient dýchá. Normálně 10–13 kPa na vzduchu. Pacient na kyslíku s pO₂ 9 kPa má vážnou poruchu výměny plynů.

### Příklad

pH 7,18, pCO₂ 3,1 kPa, HCO₃ 9, Na 138, Cl 102 → acidóza, nízký bikarbonát = metabolická, pacient kompenzuje rychlým dýcháním, mezera 138 − 111 = 27 → zvýšená → laktát, ketony, ledviny nebo otrava.`,
      blocks: [
        S('Čtení plynů', ['pH: acidóza / alkalóza.', 'Respirační (pCO₂) / metabolická (HCO₃).', 'Kompenzace?', 'Aniontová mezera = Na − (Cl + HCO₃).']),
        T(['Mezera', 'Příčiny'], [['Zvýšená (nad 12)', 'Laktát, ketony, ledviny, otravy (metanol, etylenglykol, salicyláty)'], ['Normální', 'Průjem, píštěle, hodně fyziologického roztoku']]),
      ],
      quiz: [
        Q('pH 7,25, pCO₂ 9 kPa, HCO₃ 26. Jaká porucha?', ['Metabolická acidóza', 'Respirační acidóza', 'Metabolická alkalóza', 'Normál'], 1, 'Vysoký CO₂, normální bikarbonát.'),
        Q('Na 140, Cl 100, HCO₃ 10. Aniontová mezera?', ['30', '10', '50', '250'], 0, '140 − 110 = 30, zvýšená.'),
        Q('Zvýšená aniontová mezera u diabetika s glykémií 30:', ['Průjem', 'Ketoacidóza', 'Hyperventilace', 'Zvracení'], 1, 'Ketony.'),
      ],
    }),
  ],
};

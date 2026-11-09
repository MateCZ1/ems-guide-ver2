import { T, D, S, B, Q, LX } from '../_h.js';

export default {
  id: 'a-leky', title: 'Léky Paramedika', summary: '18 léků, které Paramedic smí podat na výjezdu: kdy, kolik a kdy ne.',
  lessons: [
    LX('a-leky-zasady', 'Jak bezpečně podávat léky', 8, 'Pravidla, která chrání pacienta před chybou.', {
      intro: 'Většina chyb v lécích vzniká ve spěchu: špatný lék, špatná dávka, špatná cesta. Pár jednoduchých pravidel tomu předejde.',
      vyklad: `### Šest „správně“

Před každým podáním si v hlavě projdi:

1. **Správný pacient** – ten, komu lék opravdu patří.
2. **Správný lék** – přečti nahlas název na ampulce.
3. **Správná dávka** – u dětí a lehkých lidí podle hmotnosti.
4. **Správná cesta** – do žíly (i.v.), do svalu (i.m.), pod jazyk, ústy, inhalačně.
5. **Správný čas** – kdy byla poslední dávka?
6. **Správný zápis** – co, kolik, kdy, kudy a jak pacient zareagoval.

### Alergie a kontraindikace

Před lékem se vždy zeptej na **alergie** a zkontroluj **kontraindikace** – situace, kdy se lék nesmí dát (např. nitroglycerin při nízkém tlaku). Každý lék v této kapitole má uvedené, kdy NE.

### Dvě oči

Když je to možné, řekni kolegovi nahlas, co podáváš: „Fentanyl 50 mikrogramů do žíly.“ Kolega to zopakuje. Tahle drobnost odhalí spoustu chyb.

### Kde najdeš dávky

V intranetu v sekci **Léky na výjezdu** najdeš všechny léky a kalkulačku dávky podle hmotnosti. Nemusíš si pamatovat všechno – musíš ale vědět, kdy lék použít a kdy ne.

### Kdo smí

EMT a Advanced EMT nepodávají léky kromě kyslíku, cukru ústy a pomoci s pacientovým vlastním perem nebo inhalátorem. Ostatní léky podává Paramedic a výš.`,
      blocks: [
        S('Před podáním', ['Alergie?', 'Kontraindikace?', 'Lék + dávka nahlas, kolega opakuje.', 'Podat.', 'Zapsat a sledovat účinek.']),
      ],
      quiz: [
        Q('Co uděláš vždy před podáním léku?', ['Nic', 'Zeptáš se na alergie a zkontroluješ kontraindikace', 'Změříš teplotu', 'Zavoláš rodinu'], 1, 'Základ bezpečnosti.'),
        Q('Kde najdeš dávky a kalkulačku podle hmotnosti?', ['V kalendáři akcí', 'V intranetu – Léky na výjezdu', 'Nikde', 'Ve vozidlech'], 1, 'Sekce Léky na výjezdu.'),
      ],
    }),

    LX('a-leky-bolest', 'Bolest a nevolnost', 12, 'Fentanyl, morfin, ketamin, paracetamol, ondansetron.', {
      intro: 'Tišení bolesti je jedna z nejčastějších věcí, které Paramedic dělá. Důležité je vybrat lék podle toho, jaký má pacient tlak a vědomí.',
      vyklad: `### Jak silná je bolest

Zeptej se: „Na stupnici 0 až 10, kde 10 je nejhorší bolest, jakou si dovedete představit, kolik to je?“ Mírnou bolest (1–3) zvládne paracetamol nebo jen dlaha a poloha. Silnou (7–10) potřebuje silný lék.

### Opioidy: fentanyl a morfin

Silné léky proti bolesti. **Fentanyl** působí rychle a krátce, **morfin** pomaleji a déle. Oba mohou **utlumit dýchání** a snížit tlak. Proto:

- nedávej je při **nízkém tlaku** (systolický pod 90) ani pacientovi se **sníženým vědomím**,
- měj připravený **vak** a **naloxon** (protilátka),
- podávej po malých dávkách a sleduj dýchání a EtCO₂.

### Ketamin

Tiší bolest a **nesnižuje tlak** – proto je to lék volby u silné bolesti, když má pacient známky šoku (krvácení, nízký tlak). Při probouzení může způsobit halucinace a neklid – pacienta uklidni. Nedávej ho při bolesti na hrudi (infarkt) a velmi vysokém tlaku.

### Paracetamol

Na mírnou a střední bolest a horečku. Nedávat při onemocnění jater a těžkém alkoholismu.

### Ondansetron

Na nevolnost a zvracení, i tu po opioidech. Nedávat při prodlouženém QT na EKG.`,
      blocks: [
        D([
          ['Fentanyl', '1 µg/kg i.v. pomalu (obvykle 50–100 µg)', 'Opakovat po 5 min, max 3 µg/kg. NE: TK pod 90, porucha vědomí'],
          ['Morfin', '0,1 mg/kg i.v. po 2–3 mg', 'Max 10 mg. NE: TK pod 90, útlum dýchání, úraz hlavy s poruchou vědomí'],
          ['Ketamin', '0,1–0,3 mg/kg i.v. pomalu', 'Lék volby u bolesti se šokem. NE: bolest na hrudi, velmi vysoký tlak'],
          ['Paracetamol', '15 mg/kg (dospělý 1 g)', 'Další dávka za 6 h. NE: nemoc jater'],
          ['Ondansetron', '0,1 mg/kg (dospělý 4 mg)', 'Nevolnost. NE: prodloužené QT'],
        ], 'Bolest a nevolnost'),
        T(['Pacient', 'Lék'], [['Silná bolest, tlak normální', 'Fentanyl nebo morfin'], ['Silná bolest, nízký tlak / šok', 'Ketamin'], ['Mírná bolest', 'Paracetamol']]),
      ],
      quiz: [
        Q('Zlomené stehno, silná bolest, tlak 80/50. Který lék?', ['Morfin', 'Ketamin', 'Fentanyl', 'Nic'], 1, 'Ketamin nesnižuje tlak.'),
        Q('Co máš mít připravené při podání opioidu?', ['Dlahu', 'Vak a naloxon', 'Teploměr', 'Nic'], 1, 'Útlum dýchání.'),
        Q('Na co je ondansetron?', ['Bolest', 'Nevolnost a zvracení', 'Křeče', 'Alergie'], 1, 'Antiemetikum.'),
      ],
    }),

    LX('a-leky-srdce-dech', 'Srdce a dýchání', 10, 'Aspirin, nitroglycerin, kyslík, salbutamol.', {
      intro: 'U bolesti na hrudi a dušnosti máš čtyři léky. Každý pomáhá jinak a každý má situaci, kdy může škodit.',
      vyklad: `### Aspirin (kyselina acetylsalicylová)

Při podezření na **infarkt**. Brání shlukování krevních destiček, takže sraženina v tepně neroste. Pacient tabletu **rozkouše** (rychleji se vstřebá). Dávka **162–325 mg** (obvykle 4 tablety po 81 mg). Nedávat při alergii na aspirin, aktivním krvácení a úrazu hlavy.

### Nitroglycerin

Rozšíří cévy a uleví srdci od práce – bolest na hrudi často poleví. **0,4 mg pod jazyk**, lze opakovat po 5 minutách, nejvýš 3×. Před každou dávkou změř tlak.

Nedávat, když:
- systolický tlak je **pod 90**,
- tep je **pod 50**,
- pacient v posledních **48 hodinách** užil lék na erekci (tlak by spadl nebezpečně nízko),
- opatrně u spodního infarktu (II, III, aVF).

### Kyslík

Lék jako každý jiný. Podávej, když je saturace **pod 94 %**. Cíl **94–98 %**, u pacienta s CHOPN (chronická plicní nemoc kuřáků) **88–92 %**. Zbytečně vysoký kyslík u infarktu nepomáhá.

### Salbutamol

Inhalačně (nebulizace – lék se rozpráší na mlhu a pacient ji dýchá maskou). Uvolní stažené průdušky u **astmatu** a CHOPN. **2,5–5 mg**, lze opakovat po 20 minutách. Zrychlí tep a pacient se může třást – to je normální.`,
      blocks: [
        D([
          ['Kyselina acetylsalicylová', '162–325 mg rozkousat', 'NE: alergie, krvácení, úraz hlavy'],
          ['Nitroglycerin', '0,4 mg pod jazyk, max 3× po 5 min', 'NE: TK pod 90, tep pod 50, léky na erekci 48 h'],
          ['Kyslík', 'podle saturace', 'Cíl 94–98 % (CHOPN 88–92 %)'],
          ['Salbutamol', '2,5–5 mg nebulizací', 'Opakovat po 20 min'],
        ], 'Srdce a dýchání'),
      ],
      quiz: [
        Q('Bolest na hrudi, tlak 85/50. Nitroglycerin?', ['Ano, 2 dávky', 'Ne – tlak pod 90', 'Ano, i.v.', 'Jen polovinu'], 1, 'Kontraindikace.'),
        Q('Jak se podává aspirin při infarktu?', ['Spolknout celý s vodou', 'Rozkousat', 'Do žíly', 'Do nosu'], 1, 'Rychlejší vstřebání.'),
        Q('Cílová saturace u pacienta s CHOPN?', ['100 %', '88–92 %', '70 %', '94–98 %'], 1, 'Vysoký kyslík mu může utlumit dýchání.'),
      ],
    }),

    LX('a-leky-vedomi', 'Vědomí, křeče a otravy', 10, 'Glukóza, midazolam, naloxon, aktivní uhlí.', {
      intro: 'U pacienta, který je zmatený, má křeče nebo je předávkovaný, ti pomohou čtyři léky. Než sáhneš po kterémkoli z nich, změř cukr.',
      vyklad: `### Glukóza 40 %

Při **nízkém cukru** (pod 4 mmol/l), když pacient **nemůže polykat** nebo je v bezvědomí. **40 ml do žíly** (16 g cukru), nejlépe do větší žíly – mimo žílu poškozuje tkáň. Za 10 minut znovu změř cukr, pokud je pořád pod 3,5, opakuj. Pacient, který polyká, dostane cukr ústy.

### Midazolam

Zastavuje **křeče**, které trvají **přes 5 minut** nebo se opakují. Nejjednodušší je **do svalu** (stehno): 10 mg u dospělého nad 40 kg, 5 mg u dítěte 13–40 kg. Když křeče trvají, jednou zopakuj po 10 minutách. Může utlumit dýchání – měj vak.

### Naloxon

Protilátka proti **opioidům** (heroin, fentanyl, morfin). Pacient s úzkými zornicemi a pomalým nebo žádným dýcháním. **0,4 mg** do žíly nebo svalu (nebo 2 mg do nosu), opakuj po 2–3 minutách. Cíl je, aby **dýchal**, ne aby se úplně probudil – prudké probuzení může vyvolat agresi a abstinenční příznaky. Naloxon **působí kratší dobu** než opioid, pacient se může znovu utlumit – vždy převézt.

Nejdřív vždy **ventiluj vakem** – kyslík je důležitější než lék.

### Aktivní uhlí

Na některé **otravy tabletami** do 1 hodiny od spolknutí. Na sebe naváže jed v žaludku. **1 g/kg ústy** (dospělý 50 g). Nedávat: porucha vědomí (vdechne ho), poleptání kyselinou nebo louhem, benzín a ředidla.`,
      blocks: [
        D([
          ['Glukóza 40 %', '40 ml i.v.', 'Kontrola za 10 min'],
          ['Midazolam', '10 mg i.m. (nad 40 kg), 5 mg i.m. (13–40 kg)', 'Křeče přes 5 min; opakovat jednou po 10 min'],
          ['Naloxon', '0,4 mg i.v./i.m. (2 mg do nosu)', 'Opakovat po 2–3 min; cíl = dýchá'],
          ['Aktivní uhlí', '1 g/kg ústy (dospělý 50 g)', 'Do 1 h; NE při poruše vědomí, louhy, benzín'],
        ], 'Vědomí, křeče a otravy'),
      ],
      quiz: [
        Q('Pacient v bezvědomí, cukr 2,1. Co podáš?', ['Cukr ústy', 'Glukózu 40 % do žíly', 'Midazolam', 'Naloxon'], 1, 'Nepolyká – do žíly.'),
        Q('Křeče trvají 7 minut. Lék a cesta?', ['Naloxon do nosu', 'Midazolam do svalu', 'Paracetamol', 'Aktivní uhlí'], 1, 'Midazolam i.m.'),
        Q('Co je cílem při podání naloxonu?', ['Pacient se úplně probudí', 'Pacient začne dostatečně dýchat', 'Zornice se rozšíří na maximum', 'Usne'], 1, 'Prudké probuzení může vyvolat agresi.'),
      ],
    }),

    LX('a-leky-krev-zastava', 'Krvácení a zástava', 10, 'Kyselina tranexamová, infuzní roztoky, adrenalin, amiodaron.', {
      intro: 'U krvácení a zástavy jsou léky krátký seznam. Hlavní je znát dávky a jednu zrádnost: adrenalin má dvě různé dávky pro dvě různé situace.',
      vyklad: `### Kyselina tranexamová (TXA)

Zpomalí rozpouštění krevních sraženin, takže krvácení se snáz zastaví. Pro **úraz s velkým krvácením**: **1 g do žíly během 10 minut**. Jen do **3 hodin** od úrazu – později škodí. Nedává se u krvácení bez úrazu.

### Ringerův a fyziologický roztok

Doplní objem v cévách. Bolus **10 ml/kg** (obvykle 250–500 ml) a znovu posoudit. U krvácení po úrazu cíl systolický tlak **80–90** (u úrazu hlavy aspoň 110). Ringerův roztok je první volba, fyziologický je náhrada.

### Adrenalin – pozor na dvě dávky

- **Zástava oběhu:** **1 mg do žíly nebo kosti** každých 3–5 minut. Ředěný (1 mg v 10 ml).
- **Anafylaxe:** **0,5 mg do svalu** (stehno), u dítěte 0,01 mg/kg. Neředěný (1 mg v 1 ml). Lze opakovat po 5 minutách.

Záměna je smrtelná: 1 mg do žíly pacientovi s pulzem může vyvolat infarkt nebo fibrilaci. **Do žíly jen při zástavě.**

### Amiodaron

Jen při **fibrilaci komor / VT bez pulzu**: **300 mg po 3. výboji**, **150 mg po 5. výboji**. Při asystolii a PEA se nedává.`,
      blocks: [
        D([
          ['Kyselina tranexamová', '1 g i.v. během 10 min', 'Jen do 3 h od úrazu'],
          ['Ringerův / fyziologický roztok', 'bolus 10 ml/kg', 'Cíl TK 80–90 (hlava 110)'],
          ['Adrenalin – zástava', '1 mg i.v./i.o. každých 3–5 min', 'Ředěný'],
          ['Adrenalin – anafylaxe', '0,5 mg i.m. (dítě 0,01 mg/kg)', 'Neředěný, do stehna'],
          ['Amiodaron', '300 mg po 3. výboji, 150 mg po 5.', 'Jen VF / VT bez pulzu'],
        ], 'Krvácení a zástava'),
        B('danger', 'Adrenalin do žíly', 'Pacientovi s pulzem nikdy nedávej 1 mg adrenalinu do žíly. U anafylaxe vždy do svalu.'),
      ],
      quiz: [
        Q('Anafylaxe u dospělého. Dávka a cesta adrenalinu?', ['1 mg i.v.', '0,5 mg do svalu (stehno)', '5 mg do nosu', '0,1 mg pod jazyk'], 1, 'I.m. do stehna.'),
        Q('Úraz před 4 hodinami, krvácí. TXA?', ['Ano', 'Ne – po 3 hodinách už škodí', 'Ano, dvojitě', 'Jen ústy'], 1, 'Jen do 3 h.'),
        Q('Amiodaron se dává u:', ['Asystolie', 'Fibrilace komor po 3. výboji', 'PEA', 'Bolesti'], 1, 'Jen defibrilovatelné rytmy.'),
      ],
    }),
  ],
};

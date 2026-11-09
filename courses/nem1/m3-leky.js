import { T, S, B, Q, D, LX } from '../_h.js';

export default {
  id: 'n1-leky', title: 'Léky, dokumentace a komunikace', summary: 'Bezpečné předepisování, infuze, tišení bolesti na oddělení, lékařské zprávy a těžké rozhovory.',
  lessons: [
    LX('n1-predepisovani', 'Bezpečné předepisování', 12, 'Jak napsat ordinaci, která pacientovi neublíží.', {
      intro: 'Chyby v lécích jsou jedna z nejčastějších příčin poškození pacientů v nemocnici. Většině z nich předejdeš, když každou ordinaci napíšeš úplně a zkontroluješ ledviny, alergie a ostatní léky.',
      vyklad: `### Co musí mít každá ordinace

1. **Název léku** – nejlépe účinná látka, čitelně.
2. **Dávka** s jednotkou – mg, ne „1 tableta“ (tablety mají různou sílu). Nikdy nepiš desetinnou čárku bez nuly („,5 mg“) – snadno se přečte jako 5 mg. Piš „0,5 mg“.
3. **Cesta** – ústy, do žíly, do svalu, pod kůži.
4. **Frekvence a čas** – „à 8 h“, „ráno“, „při bolesti nejvýše 4× denně“.
5. **Délka** – zvlášť u antibiotik: od kdy do kdy.

### Před ordinací zkontroluj

- **Alergie** – a jakou reakci měl.
- **Ledviny** – při zhoršené funkci se mnoho léků hromadí (antibiotika, léky na ředění krve, léky na cukrovku). Dávku uprav podle kreatininu.
- **Játra** – opatrně s paracetamolem a léky na spaní.
- **Interakce** – nejčastější nebezpečné kombinace: dva léky na ředění krve, léky na ředění krve s protizánětlivými léky (krvácení do žaludku), více léků prodlužujících QT, léky zvyšující draslík u selhání ledvin.
- **Věk a hmotnost** – starší lidé potřebují často nižší dávky; léky na spaní a tlumivé léky u nich způsobují pády a zmatenost.
- **Těhotenství** u žen v plodném věku.

### Léky, na které je třeba zvlášť dávat pozor

- **Léky na ředění krve** (warfarin, novější antikoagulancia, heparin) – krvácení. Před každým výkonem zjisti, co pacient bere a kdy si naposledy vzal dávku.
- **Inzulin** – piš jednotky slovem „jednotek“, ne „j“ nebo „U“ (snadno se splete s nulou).
- **Draslík do žíly** – nikdy rychle, vždy ředěný.
- **Opioidy** – útlum dýchání, zácpa; u starších nižší dávky.

### Při převzetí pacienta

Udělej **srovnání léků**: co bral doma, co dostává v nemocnici, co se změnilo a proč. Při propuštění to samé – pacient musí vědět, které léky vysadit a které jsou nové.`,
      blocks: [
        S('Ordinace', ['Lék (účinná látka).', 'Dávka s jednotkou.', 'Cesta.', 'Frekvence a čas.', 'Délka podávání.']),
        B('danger', 'Desetinná čárka', 'Piš „0,5 mg“, nikdy „,5 mg“. A nikdy „5,0 mg“ – snadno se přečte 50 mg.'),
      ],
      quiz: [
        Q('Jak správně napíšeš půl miligramu?', ['.5 mg', ',5 mg', '0,5 mg', '5,0 mg'], 2, 'Bez úvodní nuly hrozí desetinásobná chyba.'),
        Q('Pacient má zhoršené ledviny. Co uděláš u antibiotik vylučovaných ledvinami?', ['Nic', 'Upravíš dávku podle funkce ledvin', 'Zdvojnásobíš dávku', 'Dáš je do svalu'], 1, 'Jinak se hromadí.'),
        Q('Nebezpečná kombinace:', ['Paracetamol a voda', 'Lék na ředění krve a protizánětlivý lék (ibuprofen)', 'Vitamín C a jídlo', 'Kyslík a infuze'], 1, 'Riziko krvácení do žaludku.'),
      ],
    }),

    LX('n1-infuze', 'Infuze a tekutiny', 10, 'Kdy jaký roztok a kolik.', {
      intro: 'Infuze nejsou „jen voda“. Každý roztok má jiné složení a jiný účel. Špatně zvolená nebo příliš velká infuze může pacientovi ublížit.',
      vyklad: `### Tři důvody pro infuzi

1. **Doplnit ztracený objem** (šok, krvácení, zvracení, průjem) – rychle podávané bolusy.
2. **Udržovat** pacienta, který nemůže pít – pomalá infuze po celý den.
3. **Jako nosič léků.**

### Roztoky

- **Ringerův roztok (balancovaný krystaloid)** – složením blízký krvi. První volba na doplnění objemu.
- **Fyziologický roztok (0,9% NaCl)** – také na doplnění objemu. Ve velkém množství okyseluje krev a zvyšuje chloridy.
- **Glukóza 5 %** – po vstřebání cukru je to vlastně čistá voda, která se rozptýlí do celého těla. **Nehodí se k doplnění objemu v cévách.** Používá se jako nosič léků a u udržovací léčby.
- **Krev a krevní deriváty** – při krvácení. Žádný roztok nenese kyslík jako krev.

### Kolik

- **Bolus** při nízkém tlaku: 250–500 ml rychle a pak **znovu posoudit** (tlak, tep, moč, laktát). Opakovat podle reakce.
- **Udržovací potřeba** dospělého: asi **25–30 ml/kg za den** vody (u 70 kg kolem 2 litrů) plus ztráty navíc (horečka, průjem, drény).

### Kdy opatrně

- **Srdeční selhání a selhání ledvin** – tekutina se hromadí v plicích a otocích. Menší bolusy (250 ml) a časté přehodnocení – poslech plic, saturace.
- **Krvácení po úrazu** – před zastavením krvácení drž tlak nízko (systolický 80–90 mmHg, u poranění hlavy aspoň 110). Velké množství roztoků ředí krev a zhoršuje srážení.
- **Starší lidé** – snadno je přelijete.

### Co sledovat

Bilanci tekutin (příjem a výdej), hmotnost, otoky, poslech plic, sodík a draslík. Pacient na infuzích dlouhodobě potřebuje kontrolu iontů aspoň jednou denně.`,
      blocks: [
        T(['Roztok', 'Použití', 'Pozor'], [['Ringerův roztok', 'Doplnění objemu, první volba', '—'], ['Fyziologický roztok', 'Doplnění objemu, ředění léků', 'Velké objemy okyselují krev'], ['Glukóza 5 %', 'Nosič léků, udržovací léčba', 'Nedoplní objem v cévách'], ['Krev', 'Krvácení', 'Krevní skupina, zkouška kompatibility']]),
      ],
      quiz: [
        Q('Který roztok se nehodí k doplnění objemu v cévách?', ['Ringerův roztok', 'Glukóza 5 %', 'Fyziologický roztok', 'Krev'], 1, 'Rozptýlí se jako voda do celého těla.'),
        Q('Po bolusu 500 ml u nízkého tlaku:', ['Pustíš dalších 5 litrů', 'Znovu posoudíš stav a podle reakce opakuješ', 'Nic dalšího', 'Dáš glukózu'], 1, 'Vždy přehodnotit.'),
        Q('Udržovací potřeba vody dospělého je asi:', ['5 ml/kg/den', '25–30 ml/kg/den', '100 ml/kg/den', '10 litrů denně'], 1, 'U 70 kg kolem 2 litrů.'),
      ],
    }),

    LX('n1-bolest', 'Tišení bolesti na oddělení', 10, 'Analgetický žebříček a jak léky kombinovat.', {
      intro: 'Bolest po operaci nebo úrazu zpomaluje uzdravení: pacient špatně dýchá, nehýbe se, hůř spí. Léky proti bolesti se kombinují tak, aby každý působil jinak a dávky mohly být menší.',
      vyklad: `### Jak bolest měřit

Ptej se pravidelně na stupnici **0–10**. Cíl není nula, ale aby pacient mohl **dýchat, kašlat a hýbat se**. Bolest měř i po podání léku – jinak nevíš, jestli zabral.

### Žebříček podle síly

1. **Mírná bolest:** paracetamol, k němu případně protizánětlivý lék (ibuprofen, diklofenak).
2. **Střední bolest:** k tomu slabší opioid (tramadol).
3. **Silná bolest:** silný opioid (morfin, oxykodon, piritramid) – a dál paracetamol, protože kombinace šetří opioidy.

### Jednotlivé skupiny

- **Paracetamol** – 1 g až 4× denně (u nízké hmotnosti nebo nemoci jater méně). Bezpečný, málo vedlejších účinků, základ každého režimu.
- **Protizánětlivé léky** (NSAID) – dobře na bolest kostí a po operacích. **Nedávat** při selhání ledvin, vředu nebo krvácení do žaludku, u léků na ředění krve a u těžkého srdečního selhání.
- **Metamizol** – silnější analgetikum i proti horečce; vzácně poškodí krvetvorbu.
- **Opioidy** – nejsilnější. Vedlejší účinky: útlum dýchání, ospalost, zácpa (vždy předepiš projímadlo), nevolnost, svědění. U starších a při selhání ledvin nižší dávky. Proti předávkování naloxon.

### Pravidla

- Bolest léčíme **pravidelně podle hodin**, ne jen „když už to bolí“ – a k tomu dávka navíc při průlomové bolesti.
- Bolest, která **neodpovídá** operaci nebo náhle zesílí, je varování: krvácení, únik ze střeva, utlačení končetiny v sádře (kompartment syndrom). Nepřebíjej ji jen dalšími léky – **vyšetři pacienta**.
- Při bolesti u drobného zákroku (šití, drén) použij místní znecitlivění – samostatná lekce.`,
      blocks: [
        D([
          ['Paracetamol', '1 g p.o./i.v. à 6 h, max 4 g/den', 'Méně u jaterních nemocí a nízké váhy'],
          ['Ibuprofen', '400 mg p.o. à 8 h', 'NE: ledviny, vřed, ředění krve'],
          ['Metamizol', '500–1000 mg p.o./i.v. à 6–8 h', 'Vzácně poškozuje krvetvorbu'],
          ['Tramadol', '50–100 mg à 6–8 h, max 400 mg/den', 'Nevolnost, křeče u předávkování'],
          ['Morfin', '2–5 mg i.v. titrovat / 5–10 mg s.c.', 'Útlum dechu, zácpa – projímadlo'],
        ], 'Léky proti bolesti (dospělý)'),
        B('danger', 'Bolest jako varování', 'Nepřiměřená nebo náhle zesílená bolest po operaci = vyšetři pacienta, nejen přidej lék.'),
      ],
      quiz: [
        Q('Co předepíšeš vždy k pravidelným opioidům?', ['Kávu', 'Projímadlo', 'Antibiotikum', 'Nic'], 1, 'Opioidy způsobují zácpu.'),
        Q('Pacient se selháním ledvin a bolestí. Kterému léku se vyhneš?', ['Paracetamolu', 'Ibuprofenu', 'Místnímu znecitlivění', 'Studenému obkladu'], 1, 'NSAID poškozují ledviny.'),
        Q('Den po operaci břicha náhle prudce zesílí bolest. Co uděláš?', ['Přidáš morfin a odejdeš', 'Vyšetříš pacienta – může jít o komplikaci', 'Nic', 'Pošleš ho domů'], 1, 'Bolest je varovný signál.'),
      ],
    }),

    LX('n1-dokumentace', 'Lékařská dokumentace a zprávy', 10, 'Co musí být ve zprávě, MKN-10 a propouštěcí zpráva.', {
      intro: 'Dokumentace je pro další lékaře mapa pacienta a pro tebe důkaz, co jsi udělal a proč. Co není zapsané, jako by se nestalo.',
      vyklad: `### Přijímací zpráva

Obsahuje anamnézu, nálezy při vyšetření, výsledky vyšetření, **pracovní diagnózu**, diferenciální diagnózu a plán: jaká vyšetření, jaké léky, jak často kontrolovat. Píše se tak, aby kolega, který pacienta nikdy neviděl, pochopil, co se děje a co má dělat.

### Denní záznam

Krátce a strukturovaně (SOAP):
- **S** – co říká pacient (potíže).
- **O** – co jsi zjistil (vitální funkce, vyšetření, výsledky).
- **A** – zhodnocení (jak se vyvíjí, co si myslíš).
- **P** – plán (co se mění).

### Diagnózy a MKN-10

Diagnózy se kódují podle **Mezinárodní klasifikace nemocí (MKN-10)** – každá nemoc má kód (např. I21 akutní infarkt myokardu, J18 zápal plic, S36.0 poranění sleziny). V naší nemocnici se lékařské záznamy vystavují v sekci **Lékařské záznamy**, kde najdeš kódy i hotové předvolby nejčastějších diagnóz a úrazů.

### Propouštěcí zpráva

Pro praktického lékaře a pacienta: proč byl přijat, co se zjistilo, co se dělalo (operace, výkony), **jaké léky a co se změnilo**, doporučení (kontroly, kdy přijít, omezení pohybu, péče o ránu, kdy vytáhnout stehy) a varovné příznaky, se kterými má přijít hned.

### Zásady

- Piš **pravdivě a hned** – ne zpětně ze vzpomínek. Opravy přeškrtni a podepiš, nikdy nemaž.
- Uváděj **časy** (podání léků, zhoršení, zavolání staršího lékaře).
- Zapiš i to, **co pacient odmítl** a že byl poučen o rizicích.
- Žádné domněnky o pacientovi, které nesouvisí s léčbou. Zpráva může být čtena pacientem, soudem i policií.
- Lékařské informace jsou **důvěrné** – jen pacientovi a těm, kdo ho léčí, nebo komu to pacient povolí nebo nařídí zákon.`,
      blocks: [
        T(['SOAP', 'Obsah'], [['S – subjektivně', 'Co říká pacient'], ['O – objektivně', 'Nálezy, funkce, výsledky'], ['A – zhodnocení', 'Vývoj, diagnóza'], ['P – plán', 'Co dál']]),
      ],
      quiz: [
        Q('Co musí být v propouštěcí zprávě?', ['Jen diagnóza', 'Proč byl přijat, co se dělalo, léky a změny, doporučení a varovné příznaky', 'Jen podpis', 'Nic, stačí ústně'], 1, 'Pro praktického lékaře i pacienta.'),
        Q('Pacient odmítl operaci. Co zapíšeš?', ['Nic', 'Že odmítl a byl poučen o rizicích', 'Že souhlasil', 'Jen datum'], 1, 'Chrání pacienta i tebe.'),
        Q('Kde v naší nemocnici vystavíš lékařský záznam s kódy MKN-10?', ['Na papíře', 'V sekci Lékařské záznamy', 'V kalendáři', 'Nikde'], 1, 'S předvolbami diagnóz.'),
      ],
    }),

    LX('n1-komunikace', 'Souhlas, odmítnutí a špatné zprávy', 10, 'Informovaný souhlas, svéprávnost a jak sdělit špatnou zprávu.', {
      intro: 'Pacient má právo vědět, co se s ním bude dít, a rozhodnout se. Lékař musí umět vysvětlit, získat souhlas, přijmout odmítnutí – a říct i to nejhorší tak, aby to pacient unesl.',
      vyklad: `### Informovaný souhlas

Před vyšetřením nebo výkonem s rizikem (operace, invazivní vstup, transfuze) musí pacient vědět:
- **co** se bude dělat a **proč**,
- jaká jsou **rizika** a **přínosy**,
- jaké jsou **jiné možnosti** včetně toho, nedělat nic,
- a musí mít možnost se zeptat.

Souhlas se zapíše a pacient ho podepíše. Souhlas může kdykoli **odvolat**.

### Kdy souhlas není potřeba

U pacienta v bezvědomí nebo ve stavu, kdy nemůže rozhodovat, se v **ohrožení života** jedná v jeho zájmu (předpokládaný souhlas). Zapiš, proč souhlas nešel získat.

### Odmítnutí

Svéprávný pacient při vědomí může odmítnout i život zachraňující léčbu. Tvoje povinnost: vysvětlit důsledky srozumitelně, ověřit, že rozumí (není zmatený, opilý, v šoku), nabídnout jiné možnosti, **zapsat odmítnutí** (ideálně podpis pacienta a svědka) a říct mu, že se může kdykoli vrátit. U pochybnosti o schopnosti rozhodovat volej staršího lékaře.

### Špatná zpráva (postup SPIKES)

1. **Prostředí** – soukromí, sednout si, vypnout rušení, případně blízká osoba.
2. **Co pacient ví** – „Co vám zatím řekli?“
3. **Kolik chce vědět** – někdo chce všechno, někdo jen to hlavní.
4. **Sdělení** – varování („Mám pro vás bohužel vážnou zprávu“), pak jednoduše, bez odborných slov, po malých částech.
5. **Emoce** – nech ticho, pojmenuj, co vidíš („Vidím, že vás to zasáhlo“).
6. **Plán** – co bude dál. Nikdy neodcházej bez dalšího kroku.

### U nás platí

Intern Doctor sděluje vážné zprávy (úmrtí, závažná diagnóza) **se starším lékařem** nebo po domluvě s ním. Souhlas s operací získává lékař, který výkon provádí nebo vede.`,
      blocks: [
        S('Špatná zpráva (SPIKES)', ['Soukromí, sednout si.', 'Co pacient ví?', 'Kolik chce vědět?', 'Varování, pak jednoduše.', 'Prostor pro emoce.', 'Plán.']),
      ],
      quiz: [
        Q('Pacient v bezvědomí po nehodě potřebuje okamžitou operaci. Souhlas?', ['Čekáme, až se probudí', 'Jedná se v jeho zájmu (předpokládaný souhlas), důvod se zapíše', 'Bez podpisu nelze', 'Musí souhlasit policie'], 1, 'Ohrožení života.'),
        Q('Svéprávný pacient při vědomí odmítá transfuzi. Co uděláš?', ['Podáš ji násilím', 'Vysvětlíš rizika, ověříš porozumění, zapíšeš odmítnutí', 'Odejdeš bez zápisu', 'Zavoláš rodinu, ať rozhodne'], 1, 'Má právo odmítnout.'),
        Q('Jak začneš sdělovat špatnou zprávu?', ['Rovnou diagnózou ve dveřích', 'Soukromí, zjistit, co pacient ví, varování', 'Odbornými termíny', 'Telefonicky'], 1, 'SPIKES.'),
      ],
    }),
  ],
};

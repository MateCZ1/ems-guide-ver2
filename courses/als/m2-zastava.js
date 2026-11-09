import { T, S, B, Q, CAP, LX } from '../_h.js';

export default {
  id: 'a-zastava', title: 'Zástava oběhu a dýchání', summary: 'Algoritmus zástavy jednoduše, kapnografie, vstupy do žíly a kosti, dýchací cesty bez intubace.',
  lessons: [
    LX('a-zastava', 'Algoritmus zástavy', 12, 'Dvouminutové cykly, výboj, adrenalin, amiodaron.', {
      intro: 'Resuscitace Paramedika je pořád hlavně kvalitní masáž. Přidáš k ní monitor, výboj, žilní vstup a dva léky – adrenalin a amiodaron. Všechno běží v pravidelných dvouminutových cyklech.',
      vyklad: `### Kostra

Masáž 100–120 za minutu, hloubka 5–6 cm. Každé **2 minuty** krátká pauza (do 10 vteřin): podívat se na rytmus, případně výboj, vystřídat masírujícího. Mezi tím zajistíš vstup, dýchání a léky.

### Větev s výbojem (fibrilace komor / VT bez pulzu)

1. Výboj → 2 minuty KPR, zajistit vstup.
2. Výboj → 2 minuty KPR, **adrenalin 1 mg** (dál každých 3–5 minut, tedy obvykle každý druhý cyklus).
3. Výboj → 2 minuty KPR, **amiodaron 300 mg**.
4. Další výboj → **amiodaron 150 mg** (po 5. výboji).

### Větev bez výboje (asystolie / PEA)

**Adrenalin 1 mg co nejdřív**, pak každých 3–5 minut. Masáž, dýchání, a hlavně **hledej příčinu** – co se dá v terénu napravit.

### Příčiny, které hledáš (zjednodušeně)

- **Málo krve / tekutin** – krvácení → zastavit, tekutiny.
- **Nedostatek kyslíku** – utonutí, udušení → dobře ventilovat.
- **Tenzní pneumotorax** (vzduch tlačí na srdce po úrazu hrudníku) → volat ALS+.
- **Předávkování** – opioidy → ventilovat, naloxon.
- **Nízký cukr, podchlazení** → cukr, zahřát.
- **Infarkt, embolie** → rychlý převoz po ROSC.

### Jak poznat, že se srdce rozběhlo (ROSC)

Pacient se hýbe, kašle, dýchá, nahmatáš pulz, nebo **prudce stoupne EtCO₂** na kapnografii. Po ROSC: kontrola dýchání (10 dechů za minutu), kyslík na saturaci 94–98 %, tlak alespoň 90 systolický, 12svodové EKG a převoz.`,
      blocks: [
        S('Cyklus 2 minuty', ['Masáž 100–120/min.', 'Kontrola rytmu do 10 s.', 'Výboj, pokud VF/VT.', 'Vystřídat masírujícího.', 'Léky podle větve.']),
        T(['Lék', 'Dávka', 'Kdy'], [['Adrenalin', '1 mg i.v./i.o.', 'Bez výboje hned; s výbojem po 2. výboji; pak každých 3–5 min'], ['Amiodaron', '300 mg, pak 150 mg', 'Po 3. a 5. výboji']]),
      ],
      quiz: [
        Q('Asystolie. Kdy podáš adrenalin?', ['Po 3. výboji', 'Co nejdřív', 'Nikdy', 'Po 20 minutách'], 1, 'U nedefibrilovatelných rytmů hned.'),
        Q('Fibrilace komor, po kolikátém výboji dáš amiodaron 300 mg?', ['1.', '3.', '10.', 'Před prvním'], 1, 'Po třetím výboji.'),
        Q('Jak dlouhý je jeden cyklus KPR mezi kontrolami rytmu?', ['30 s', '2 minuty', '10 minut', '5 minut'], 1, 'Dvě minuty.'),
      ],
    }),

    LX('a-kapno', 'Kapnografie jednoduše', 8, 'Co znamená číslo EtCO₂ a k čemu je dobré.', {
      intro: 'Kapnografie měří oxid uhličitý ve vydechovaném vzduchu. Řekne ti, jestli pacient dýchá, jestli tvoje masáž funguje a jestli se srdce rozběhlo.',
      vyklad: `### Co to je

Oxid uhličitý (CO₂) vzniká v těle a krev ho nosí do plic, kde se vydýchá. Čidlo mezi maskou nebo i-gelem a vakem (nebo nosní kanyla s odběrem) ho měří při každém výdechu. Monitor ukáže **číslo EtCO₂** a **křivku** – jeden „hrb“ za každý výdech.

### Normální hodnoty

- **35–45 mmHg** – normál.
- **Nízké číslo** – pacient dýchá moc rychle (hyperventilace), nebo je špatný oběh (šok, zástava).
- **Vysoké číslo** – pacient dýchá málo (útlum po opioidech, vyčerpání).
- **Žádná křivka** – nedýchá, nebo se odpojila / ucpala hadička nebo i-gel vyklouzl.

### Při resuscitaci

Během KPR je CO₂ nízké, protože masáž dodává jen část normálního oběhu. **Pod 10 mmHg** znamená, že masáž je slabá – zrychli, prohlub, vystřídej se. **Náhlý skok** nahoru (třeba z 15 na 40) je často první známka, že se srdce rozběhlo (ROSC) – zkontroluj pulz.

### U pacienta po opioidech nebo sedaci

Kapnografie pozná útlum dýchání dřív než saturace – stoupající EtCO₂ a řídnoucí křivky jsou varování.`,
      blocks: [
        CAP('normal', 'Normální křivka: 35–45 mmHg.'),
        CAP('cpr', 'Během KPR: nízké hodnoty, cíl nad 10 mmHg.'),
        CAP('rosc', 'Náhlý vzestup – pravděpodobně ROSC.'),
        CAP('apnea', 'Křivka zmizí – pacient nedýchá nebo se něco odpojilo.'),
      ],
      quiz: [
        Q('Během KPR je EtCO₂ 7 mmHg. Co uděláš?', ['Nic', 'Zlepšíš masáž – hloubka, rychlost, vystřídání', 'Ukončíš KPR', 'Dáš amiodaron'], 1, 'Pod 10 mmHg = slabá masáž.'),
        Q('Během KPR EtCO₂ náhle stoupne z 15 na 42. Co to pravděpodobně znamená?', ['Chyba přístroje', 'Návrat oběhu (ROSC)', 'Hyperventilace', 'Pneumotorax'], 1, 'Zkontroluj pulz.'),
      ],
    }),

    LX('a-vstupy', 'Žilní a kostní vstup, infuze', 12, 'Kdy a jak zavést kanylu nebo intraoseální vstup a kolik tekutin podat.', {
      intro: 'Žilní vstup je cesta, kterou se do těla dostanou léky a tekutiny. Když žílu nenajdeš, použiješ vstup do kosti – funguje stejně rychle.',
      vyklad: `### Periferní žilní kanyla (i.v.)

Tenká plastová trubička zavedená do žíly, nejčastěji na hřbetu ruky nebo v loketní jamce. Nad místem se stáhne škrtidlo, místo se dezinfikuje, kanyla se zavede pod malým úhlem, a když se v ní objeví krev, plastová část se posune do žíly a jehla vytáhne. Pak škrtidlo povolit, kanylu zajistit a propláchnout.

**Velikost:** u úrazu a krvácení co největší (zelená nebo šedá), na léky stačí menší (růžová, modrá).

### Intraoseální vstup (i.o.)

Speciální vrtačka zavede jehlu do kosti – nejčastěji **pod koleno na holenní kost** nebo do ramene. Kostní dřeň je napojená na oběh, takže léky působí stejně rychle jako do žíly. Použij ho, když se do žíly do **90 vteřin / dvou pokusů** nedostaneš, a vždy při zástavě, když žíla není hned. Nelze do zlomené kosti nebo místa s infekcí.

### Infuze (tekutiny)

Ringerův nebo fyziologický roztok. **Bolus 10 ml/kg** (obvykle 250–500 ml) a podívat se, jestli se tlak zlepšil.

- **Krvácení po úrazu:** nedoplňovat tlak na normál! Cíl je systolický tlak **80–90 mmHg** – víc tlaku by z rány vytlačilo sraženinu a krvácení obnovilo. U poranění hlavy ale potřebuje mozek tlak aspoň **110**.
- **Srdeční selhání:** opatrně, tekutiny by mohly zaplavit plíce.

### Zápis

Zapiš čas, místo a velikost kanyly a vše, co jsi jí podal.`,
      blocks: [
        T(['Situace', 'Cíl'], [['Krvácení po úrazu', 'TK sys. 80–90 mmHg'], ['Poranění hlavy', 'TK sys. aspoň 110 mmHg'], ['Šok bez úrazu', 'Bolus 10 ml/kg, znovu posoudit']]),
        B('tip', 'Žíla nejde?', 'Dva pokusy nebo 90 vteřin, pak intraoseální vstup. Neztrácej čas.'),
      ],
      quiz: [
        Q('Kdy přejdeš na intraoseální vstup?', ['Nikdy', 'Když se do žíly nedostaneš rychle (2 pokusy / 90 s) nebo při zástavě', 'Vždy jako první', 'Jen u seniorů'], 1, 'Stejně rychlý jako žíla.'),
        Q('Jaký tlak je cílem u krvácejícího pacienta po úrazu (bez poranění hlavy)?', ['140/90', 'Systolický 80–90 mmHg', '60', '200'], 1, 'Permisivní hypotenze.'),
        Q('Jakou kanylu u krvácení?', ['Co nejmenší', 'Co největší', 'Žádnou', 'Na tom nezáleží'], 1, 'Větší kanyla = rychlejší průtok.'),
      ],
    }),

    LX('a-dychaci-cesty', 'Dýchací cesty: vak, kyslík, i-gel', 10, 'Jak zajistit dýchání u pacienta v bezvědomí bez intubace.', {
      intro: 'Kvalitní dýchání vakem s maskou je pořád nejdůležitější dovednost. Paramedic k tomu přidává supraglotickou pomůcku i-gel, která drží dýchací cesty volné a umožní dýchat bez masky.',
      vyklad: `### Postupně od jednoduchého

1. **Záklon hlavy a zvednutí brady** (u úrazu jen předsunutí čelisti).
2. **Odsátí** krve a zvratků.
3. **Vzduchovod** ústní nebo nosní.
4. **Vak s maskou** a kyslík – ve dvou je to mnohem lepší.
5. **i-gel**, když dýchání maskou nejde dobře, při resuscitaci nebo když potřebuješ mít ruce volné.

### i-gel

Měkká gelová pomůcka, která se zasune ústy do hrdla a přisedne nad hrtan (supraglotická = „nad hlasivkami“). Nemá nafukovací manžetu. Velikost podle hmotnosti (je napsaná na obalu – pro dospělé obvykle 3, 4 nebo 5).

Postup: namazat gelem, pacient s hlavou v mírném záklonu, zasouvat podél tvrdého patra plynule dolů, dokud neucítíš odpor. Připojit vak a kapnograf, dýchat a podívat se, jestli se hrudník zvedá a je křivka EtCO₂. Zajistit páskou.

Jen u pacienta v **hlubokém bezvědomí** – pokud se dáví, nesnese ho.

### Kolik dýchat

- Při KPR s i-gelem: **1 dech každých 6 vteřin** (10/min), masáž běží bez přestávek.
- S maskou bez i-gelu: **30 stlačení : 2 vdechy**.
- Pacient s pulzem, ale nedýchá: 1 dech každých 6 vteřin.

**Nepřefukuj** – moc rychlé a silné dechy snižují návrat krve k srdci a plní žaludek.

### Intubace

Zavedení trubice do průdušnice je pokročilý výkon pro ALS+ – v tomto kurzu ho neděláš.`,
      blocks: [
        S('i-gel', ['Velikost podle hmotnosti.', 'Namazat, zasunout podél patra do odporu.', 'Připojit vak + kapnograf.', 'Hrudník se zvedá, je křivka?', 'Zajistit.']),
      ],
      quiz: [
        Q('Jak často dýcháš při KPR, když je zavedený i-gel?', ['30:2', '1 dech každých 6 vteřin bez přerušení masáže', '1 dech za minutu', '30 dechů/min'], 1, '10 dechů za minutu.'),
        Q('Jak ověříš, že i-gel funguje?', ['Podle barvy', 'Hrudník se zvedá a je křivka EtCO₂', 'Pacient mluví', 'Nijak'], 1, 'Kapnografie potvrzuje ventilaci.'),
      ],
    }),
  ],
};

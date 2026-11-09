import { T, S, B, Q, ECG, TW, LX } from '../_h.js';

export default {
  id: 'a-monitor', title: 'Monitor a EKG – jen to podstatné', summary: 'Napojení LIFEPAKu, bezpečný výboj, poznat normál, rytmy zástavy a kdy natočit 12svodové EKG.',
  lessons: [
    LX('a-monitor', 'LIFEPAK v praxi', 10, 'Jak napojit monitor, nalepit elektrody a bezpečně dát výboj.', {
      intro: 'Monitor (LIFEPAK) ti ukáže srdeční rytmus, saturaci, tlak a oxid uhličitý v dechu. Navíc umí dát výboj. Tady se naučíš ho správně napojit a bezpečně použít.',
      vyklad: `### Co monitor měří

- **EKG** – elektrickou činnost srdce. Pro sledování stačí 3–4 kabely (červená pravé rameno, žlutá levé rameno, zelená levá strana břicha, černá pravá strana břicha).
- **SpO₂** – saturaci kyslíkem (klip na prst).
- **NIBP** – krevní tlak manžetou (dá se nastavit, ať měří sám třeba každých 5 minut).
- **EtCO₂** – oxid uhličitý ve vydechovaném vzduchu (kapnografie, samostatná lekce).

### Defibrilační elektrody (pady)

Velké nalepovací elektrody slouží k výboji, ale zároveň přes ně monitor ukazuje rytmus. Lepí se **pod pravou klíční kost** a **na levý bok pod podpaží** (nebo jedna vpředu na hrudník a druhá na záda). Hrudník musí být suchý, hustě zarostlý se rychle oholí. Nelepí se přes náplasti s léky a ne přímo na kardiostimulátor (bulka pod klíční kostí) – posuň je o pár centimetrů.

### Ruční výboj bezpečně

LIFEPAK umí pracovat jako AED (sám rozhodne) nebo ručně – rytmus posoudíš ty. Při ručním výboji:

1. Zvol energii (u dospělého **200 J**, další výboje 300 a 360 J).
2. **Nabij** – během nabíjení se dál masíruje.
3. Zavelíš **„Všichni pryč!“**, rozhlédneš se (nikdo se nedotýká pacienta ani nosítek, kyslík od hrudníku).
4. **Výboj** a hned se pokračuje v masáži – nečeká se, jestli rytmus naskočil.

Nejčastější chyba je dlouhá pauza v masáži kolem výboje. Cíl: méně než 10 vteřin.`,
      blocks: [
        S('Výboj', ['Energie 200 J (dál 300, 360 J).', 'Nabít – masáž pokračuje.', '„Všichni pryč!“ + rozhlédnout se.', 'Výboj.', 'Hned masáž 2 minuty.']),
        B('danger', 'Bezpečnost', 'Při výboji se nikdo nedotýká pacienta. Kyslíkovou masku nebo vak odlož aspoň metr od hrudníku.'),
      ],
      quiz: [
        Q('Kam se lepí defibrilační elektrody?', ['Obě na břicho', 'Pod pravou klíční kost a na levý bok pod podpaží', 'Na ruce', 'Na záda obě'], 1, 'Proud musí jít přes srdce.'),
        Q('Co se děje během nabíjení defibrilátoru?', ['Všichni čekají', 'Pokračuje masáž', 'Odpojí se monitor', 'Měří se tlak'], 1, 'Každá pauza v masáži snižuje šanci na přežití.'),
        Q('Co uděláš hned po výboji?', ['Kontroluješ pulz 30 s', 'Pokračuješ v masáži', 'Čekáš na rytmus', 'Nabiješ znovu'], 1, 'Masáž 2 minuty, pak kontrola rytmu.'),
      ],
    }),

    LX('a-ekg-zaklady', 'EKG: normál, pomalu, rychle', 12, 'Nepotřebuješ umět všechno – stačí poznat normál, příliš pomalý, příliš rychlý a nepravidelný rytmus.', {
      intro: 'EKG je záznam elektřiny srdce. Nemusíš umět popsat každou vlnu. Stačí si odpovědět na čtyři otázky: Jak rychle? Pravidelně? Úzké, nebo široké kmity? A je tomu pacientovi dobře?',
      vyklad: `### Jak vypadá normální stah

Každý stah srdce má na EKG malou vlnku **P** (stah síní), pak velký ostrý kmit **QRS** (stah komor) a pak vlnu **T** (zotavení). Normálně jde po každé P jedno QRS, rytmus je pravidelný a frekvence je **60–100 za minutu**. Tomu se říká **sinusový rytmus**.

### Čtyři otázky

1. **Frekvence** – monitor ji ukazuje číslem. Pod 50 je pomalá, nad 150 velmi rychlá.
2. **Pravidelnost** – jsou mezery mezi kmity stejné?
3. **Šířka QRS** – úzký ostrý kmit znamená, že elektřina jde normální cestou. Široký „rozplizlý“ kmit vzniká v komorách a je nebezpečnější.
4. **Jak je na tom pacient** – to je nejdůležitější otázka ze všech.

### Rytmy, které stačí poznat

- **Sinusová tachykardie** – normální rytmus, jen rychlý (bolest, horečka, strach, krvácení). Léčí se příčina, ne srdce.
- **Sinusová bradykardie** – normální, jen pomalý. U sportovce ve spánku normální, u zmateného bledého pacienta problém.
- **Fibrilace síní** – úplně nepravidelný rytmus bez P vln. Častá u starších lidí. Nebezpečná hlavně, když je velmi rychlá.
- **Kompletní blokáda** – velmi pomalý rytmus, kdy síně a komory nejdou spolu. Pacient bývá slabý, motá se mu hlava, omdlévá.

### Nejdůležitější pravidlo

**Léčíš pacienta, ne monitor.** Pokud ukazuje monitor divný rytmus, ale pacient je v pořádku, nespěchej. Pokud je pacient bledý, zmatený, má nízký tlak nebo bolest na hrudi, je **nestabilní** a potřebuje rychlou pomoc – další lekce.`,
      blocks: [
        ECG('nsr', 'Normální sinusový rytmus: P – QRS – T, pravidelně, 60–100/min.'),
        ECG('sbrady', 'Sinusová bradykardie: stejný tvar, jen pomalu (pod 60/min).'),
        ECG('stach', 'Sinusová tachykardie: stejný tvar, rychle (nad 100/min).'),
        ECG('afib', 'Fibrilace síní: zcela nepravidelně, bez P vln.'),
        ECG('avb3', 'Kompletní blokáda: velmi pomalé komory, P vlny jdou samy po sobě.'),
        T(['Otázka', 'Normál'], [['Frekvence', '60–100/min'], ['Pravidelnost', 'Pravidelný'], ['QRS', 'Úzký'], ['Pacient', 'V pořádku']]),
      ],
      quiz: [
        Q('Monitor ukazuje rytmus 125/min, pravidelný, normální tvar. Pacient krvácí. Co to je a co léčíš?', ['Fibrilace komor – výboj', 'Sinusová tachykardie – léčíš příčinu (krvácení)', 'Blokáda – stimulace', 'Asystolie'], 1, 'Srdce zrychluje kvůli krvácení.'),
        Q('Úplně nepravidelný rytmus bez P vln je:', ['Sinusový rytmus', 'Fibrilace síní', 'Asystolie', 'Normál'], 1, 'Typický obraz fibrilace síní.'),
        Q('Co je na EKG nejdůležitější?', ['Barva křivky', 'Jak je na tom pacient', 'Velikost písma', 'Rychlost papíru'], 1, 'Léčíš pacienta, ne monitor.'),
      ],
    }),

    LX('a-ekg-zastava', 'Čtyři rytmy zástavy', 10, 'Fibrilace komor, komorová tachykardie bez pulzu, asystolie a PEA – které se defibrilují.', {
      intro: 'Při zástavě oběhu stačí rozhodnout jedinou věc: dá se rytmus defibrilovat, nebo ne? Existují jen čtyři rytmy zástavy a dva z nich na výboj reagují.',
      vyklad: `### Defibrilovatelné rytmy

- **Fibrilace komor (VF)** – na monitoru chaotická klikatá čára bez jakéhokoli tvaru. Komory se jen chvějí, nepumpují. Výboj elektřinu „restartuje“.
- **Komorová tachykardie bez pulzu (VT)** – rychlé, široké, pravidelné kmity. Komory tlučou tak rychle, že se nestihnou naplnit krví – pulz není cítit.

U obou platí: **výboj co nejdřív**. Každá minuta bez výboje snižuje šanci na přežití asi o 10 %.

### Nedefibrilovatelné rytmy

- **Asystolie** – rovná (nebo skoro rovná) čára. Srdce elektricky nepracuje. Výboj nepomůže. Vždy zkontroluj, že je čára opravdu rovná ve dvou svodech a kabely jsou připojené – volný kabel vypadá stejně.
- **PEA (bezpulzová elektrická aktivita)** – monitor ukazuje rytmus, který vypadá skoro normálně, ale pacient **nemá pulz**. Elektřina funguje, ale srdce nepumpuje – třeba kvůli krvácení, tenzi, tamponádě, embolii. Výboj nepomůže, musíš hledat a léčit příčinu.

### Pozor na komorovou tachykardii s pulzem

Stejný obraz VT může mít pacient, který je **při vědomí a má pulz**. To není zástava! Takovému pacientovi nedáváš normální výboj – volá se ALS+ a léčí se jinak. Proto vždy ověř pulz a stav pacienta, ne jen obrazovku.`,
      blocks: [
        ECG('vf', 'Fibrilace komor – výboj.'),
        ECG('vt', 'Komorová tachykardie – bez pulzu výboj, s pulzem není zástava.'),
        ECG('asystole', 'Asystolie – bez výboje, adrenalin a KPR.'),
        ECG('pea', 'PEA – rytmus na monitoru, ale bez pulzu. Bez výboje, hledat příčinu.'),
        T(['Rytmus', 'Výboj?'], [['Fibrilace komor', 'ANO'], ['VT bez pulzu', 'ANO'], ['Asystolie', 'NE'], ['PEA', 'NE']]),
      ],
      quiz: [
        Q('Které dva rytmy zástavy se defibrilují?', ['Asystolie a PEA', 'Fibrilace komor a VT bez pulzu', 'Sinusový rytmus a asystolie', 'Všechny'], 1, 'Jen VF a bezpulzová VT.'),
        Q('Monitor ukazuje normálně vypadající rytmus, ale pacient nemá pulz. Co to je?', ['Normál', 'PEA', 'Fibrilace komor', 'Chyba'], 1, 'Elektřina ano, pumpa ne.'),
        Q('Rovná čára na monitoru. Co zkontroluješ?', ['Nic', 'Že jsou připojené kabely a je rovná i v jiném svodu', 'Teplotu', 'Datum'], 1, 'Volný kabel vypadá jako asystolie.'),
      ],
    }),

    LX('a-12svod', '12svodové EKG: natočit a poznat infarkt', 12, 'Jak natočit 12svod, poznat elevace ST a co s tím.', {
      intro: '12svodové EKG ukazuje srdce z dvanácti úhlů. Hlavně v něm hledáš jednu věc: zvednutý úsek ST, který znamená čerstvý infarkt – ucpanou tepnu.',
      vyklad: `### Kdy natočit

Každému s **bolestí na hrudi**, dušností nejasného původu, omdlením, nepravidelným tepem a staršímu pacientovi s „divnou“ slabostí. Natočit má být do **10 minut** od kontaktu s pacientem.

### Jak natočit

Kromě 4 kabelů na končetiny se na hrudník lepí 6 elektrod V1–V6: V1 a V2 vedle hrudní kosti ve 4. mezižebří, V4 pod levou bradavkou (5. mezižebří), V3 mezi V2 a V4, V5 a V6 dál do strany ve stejné výšce. Pacient leží v klidu, nemluví, nehýbe se – jinak je záznam rozklepaný.

### Co hledat: elevace ST

Za kmitem QRS je normálně úsek ST na úrovni čáry. Když se tepna ucpe, ST se **zvedne nahoru** jako „náhrobek“ nebo „kopeček“. Rozhoduje, že je zvednutý **ve dvou sousedních svodech**:

- **II, III, aVF** – spodní stěna srdce.
- **V1–V4** – přední stěna (nejnebezpečnější).
- **I, aVL, V5, V6** – boční stěna.

Monitor sám často napíše „ACUTE MI“ – ber to vážně, ale nespoléhej jen na to.

### Co uděláš

1. **Pošli EKG / ohlas nemocnici** předem – ať připraví katetrizační sál, kde tepnu otevřou.
2. Podej léky podle lekce o lécích (aspirin, nitroglycerin, pokud nejsou kontraindikace).
3. Měj nalepené defibrilační elektrody – riziko fibrilace komor je vysoké.
4. Jeď do nemocnice, která umí tepnu otevřít.

U spodního infarktu (II, III, aVF) pozor na **nitroglycerin** – tlak může prudce spadnout.`,
      blocks: [
        TW('normal', 'Normální 12svod – ST na úrovni čáry.'),
        TW('inferior', 'Elevace ST ve II, III, aVF – spodní infarkt.'),
        TW('anterior', 'Elevace ST ve V1–V4 – přední infarkt.'),
        S('Infarkt (STEMI)', ['12svod do 10 minut.', 'Ohlásit nemocnici / poslat EKG.', 'Aspirin, nitroglycerin podle tlaku.', 'Elektrody nalepené.', 'Rychle do nemocnice.']),
      ],
      quiz: [
        Q('Co hledáš na 12svodu u bolesti na hrudi?', ['Delší P vlnu', 'Zvednutý úsek ST ve dvou sousedních svodech', 'Nic', 'Frekvenci 70'], 1, 'Elevace ST = čerstvý infarkt.'),
        Q('Elevace ST ve II, III, aVF. Na co si dáš pozor?', ['Na aspirin', 'Na nitroglycerin – může prudce spadnout tlak', 'Na kyslík', 'Na nic'], 1, 'Spodní infarkt často postihuje pravou komoru.'),
        Q('Do kolika minut natočit 12svod u bolesti na hrudi?', ['60', '10', '30', 'Až v nemocnici'], 1, 'Čas je sval.'),
      ],
    }),
  ],
};

import { T, S, B, Q, ECG, LX } from '../_h.js';

export default {
  id: 'a-situace', title: 'Typické situace', summary: 'Pomalý a rychlý tep, šok a krvácení, anafylaxe, porod a děti.',
  lessons: [
    LX('a-arytmie', 'Příliš pomalý a příliš rychlý tep', 10, 'Stabilní, nebo nestabilní – a kdy volat ALS+.', {
      intro: 'U pacienta s pomalým nebo rychlým tepem rozhoduje jediná otázka: je stabilní? Stabilního převezeš pod dohledem. Nestabilního musí rychle léčit ALS+ – výbojem nebo stimulací.',
      vyklad: `### Známky nestability

Pacient je **nestabilní**, když má kvůli tepu aspoň jedno z:

- **nízký tlak** (systolický pod 90) nebo známky šoku – bledý, studený, opocený,
- **poruchu vědomí** – zmatený, ospalý,
- **bolest na hrudi**,
- **dušnost** z městnání (selhání srdce).

### Pomalý tep (pod 50)

Častý u starších lidí, po lécích na srdce, u infarktu spodní stěny nebo u blokády. Co uděláš:

1. Kyslík podle saturace, žilní vstup, 12svodové EKG, nalepit elektrody.
2. Stabilní → převoz, sledovat.
3. Nestabilní → **volej ALS+** – potřebuje lék (atropin) nebo **zevní stimulaci** (monitor dává malé impulzy přes elektrody a „tahá“ srdce). Mezitím pacient vleže, tekutiny, pokud nemá městnání.

### Rychlý tep (nad 150)

- **Sinusová tachykardie** (pravidelná, normální tvar) – srdce reaguje na něco: bolest, krvácení, horečku, strach. Léčíš příčinu.
- **Jiná rychlá arytmie** (velmi pravidelná úzká kolem 180, nebo široká) – stabilnímu pacientovi zkus **vagový manévr**: ať zatlačí jako na stolici do stříkačky 15 vteřin, pak ho polož a zvedni mu nohy. Někdy rytmus „spadne“ na normál.
- Nestabilní → **volej ALS+** na **synchronizovaný výboj** (kardioverze). Mezitím elektrody, kyslík, vstup.

Pokud se pacient zastaví, jedeš podle algoritmu zástavy.`,
      blocks: [
        ECG('sbrady', 'Pomalý tep.'),
        ECG('svt', 'Pravidelná rychlá úzká tachykardie – stabilní: vagový manévr.'),
        T(['', 'Stabilní', 'Nestabilní'], [['Pomalý', 'Sledovat, převoz', 'Volat ALS+ (atropin, stimulace)'], ['Rychlý', 'Vagový manévr, převoz', 'Volat ALS+ (synchronizovaný výboj)']]),
      ],
      quiz: [
        Q('Tep 38, pacient zmatený, tlak 75/40. Co uděláš?', ['Nic', 'Volej ALS+ – nestabilní, potřebuje atropin nebo stimulaci', 'Amiodaron', 'Nitroglycerin'], 1, 'Nestabilní bradykardie.'),
        Q('Pravidelná úzká tachykardie 180, pacient stabilní. První krok?', ['Výboj 360 J', 'Vagový manévr', 'Adrenalin i.v.', 'Nic'], 1, 'Vagový manévr u stabilního.'),
        Q('Která je známka nestability?', ['Pacient mluví normálně', 'Bolest na hrudi nebo zmatenost', 'Teplota 37', 'Tep 80'], 1, 'Hypotenze, vědomí, bolest na hrudi, dušnost.'),
      ],
    }),

    LX('a-sok', 'Šok a velké krvácení', 10, 'Jak poznat šok včas a co udělá Paramedic.', {
      intro: 'Šok znamená, že orgány nedostávají dost krve a kyslíku. Nejčastější příčinou u nás je krvácení. Paramedic přidává k zastavení krvácení vstup, tekutiny a TXA.',
      vyklad: `### Jak poznat šok

Tělo se nejdřív brání: srdce zrychlí, cévy v kůži se stáhnou. Proto první známky jsou **zrychlený tep**, **bledá, studená, opocená kůže** a **prodloužený návrat kapilár** (stiskneš nehet, barva se vrací déle než 2 vteřiny). Tlak klesá **až pozdě** – normální tlak neznamená, že pacient není v šoku. Pak přijde zmatenost, neklid a ospalost.

### Postup při krvácení

1. **Zastav krvácení** – turniket, tlak, hemostatická gáza. Žádný lék nenahradí zastavené krvácení.
2. **Kyslík**, pacient vleže, **zahřát** (folie, deka) – chlad zhoršuje srážení krve.
3. **Vstup** – velká kanyla nebo kostní vstup.
4. **TXA 1 g** do 3 hodin od úrazu.
5. **Tekutiny** po bolusech 250–500 ml k cílovému tlaku **80–90** (u úrazu hlavy 110).
6. **Bolest** – ketamin (nesnižuje tlak).
7. **Rychlý převoz** – vnitřní krvácení (břicho, pánev, hrudník) se zastaví jen na sále.

### Jiné šoky (stručně)

- **Anafylaktický** – alergie → adrenalin do svalu.
- **Kardiogenní** – selhávající srdce po infarktu → opatrně s tekutinami, rychle do nemocnice.
- **Septický** – těžká infekce, horečka → tekutiny, rychle do nemocnice.`,
      blocks: [
        S('Krvácení – pořadí', ['Zastavit krvácení.', 'Kyslík, vleže, zahřát.', 'Vstup.', 'TXA do 3 h.', 'Bolusy k TK 80–90.', 'Ketamin na bolest.', 'Rychle na sál.']),
        B('tip', 'Normální tlak ≠ v pořádku', 'Tlak padá až po ztrátě asi třetiny krve. Sleduj tep, kůži a vědomí.'),
      ],
      quiz: [
        Q('Která známka šoku přichází nejpozději?', ['Rychlý tep', 'Bledá kůže', 'Pokles tlaku', 'Prodloužený návrat kapilár'], 2, 'Tlak se drží dlouho.'),
        Q('Co je u krvácejícího pacienta úplně první?', ['Kanyla', 'Zastavit krvácení', 'TXA', 'Infuze 2 litry'], 1, 'Žádný lék nenahradí zastavené krvácení.'),
      ],
    }),

    LX('a-anafylaxe', 'Anafylaxe – Paramedic', 8, 'Adrenalin do svalu, tekutiny, salbutamol.', {
      intro: 'Anafylaxi znáš z BLS. Paramedic navíc podá adrenalin sám, zajistí vstup a tekutiny a pomůže dýchání salbutamolem.',
      vyklad: `### Rozpoznání

Rychlý nástup po alergenu (bodnutí, jídlo, lék) a postižení **dýchání** (otok hrdla, chrapot, pískoty, dušnost) nebo **oběhu** (nízký tlak, kolaps), často s kopřivkou. Kopřivka sama bez dalších příznaků není anafylaxe.

### Postup

1. **Adrenalin 0,5 mg do svalu** (zevní strana stehna), dítě 0,01 mg/kg. Je to **první a nejdůležitější lék** – nečekej na nic jiného. Opakuj po 5 minutách, pokud se nezlepšuje.
2. **Poloha**: dušný vsedě, s nízkým tlakem vleže se zvednutýma nohama. Nestavět ho – může se zhroutit.
3. **Kyslík** vysokým průtokem.
4. **Vstup** a **bolus tekutin** 10 ml/kg (opakovat) při nízkém tlaku – cévy jsou roztažené a v oběhu „chybí“ objem.
5. **Salbutamol** nebulizací, pokud pacient píská (stažené průdušky).
6. Převoz – reakce se může vrátit i po hodinách.

### Pokud se nelepší

Po dvou dávkách adrenalinu do svalu a tekutinách, nebo když otéká hrdlo a hrozí udušení, **volej ALS+** – potřebuje adrenalin v infuzi nebo zajištění dýchacích cest.

Připomenutí: **1 mg adrenalinu do žíly je jen pro zástavu**, nikdy pro anafylaxi u pacienta s pulzem.`,
      blocks: [
        S('Anafylaxe', ['Adrenalin 0,5 mg i.m.', 'Poloha podle stavu.', 'Kyslík.', 'Vstup + bolus 10 ml/kg.', 'Salbutamol při pískotech.', 'Opakovat adrenalin po 5 min.', 'Nelepší se → ALS+.']),
      ],
      quiz: [
        Q('Co je první lék u anafylaxe?', ['Salbutamol', 'Adrenalin do svalu', 'Paracetamol', 'Kyslík'], 1, 'Adrenalin i.m. má přednost.'),
        Q('Po kolika minutách můžeš opakovat adrenalin i.m.?', ['60', '5', '30', 'Nikdy'], 1, 'Po 5 minutách.'),
      ],
    }),

    LX('a-porod', 'Porod v terénu', 10, 'Většina porodů proběhne sama – co dělat a co hlídat.', {
      intro: 'Porod není nemoc. Většina dětí se narodí sama a tvým úkolem je být u toho, podepřít, osušit a zahřát. Je ale pár varovných situací, které musíš znát.',
      vyklad: `### Jedeme, nebo rodíme?

Ptej se: Kolikáté dítě? Kdy jsou kontrakce (stahy) a jak často? Odtekla plodová voda? Má **tlak na konečník** a nutkání tlačit? Pokud **hlavička je vidět** v pochvě (koruna), na převoz je pozdě – rodí se na místě.

### Normální porod

1. Klid, soukromí, teplo. Rukavice. Rodička vleže nebo v polosedu.
2. Hlavičku **jemně podpírej**, netahej. Když vyjde, zkontroluj, jestli není pupečník kolem krku – pokud ano, opatrně ho přetáhni přes hlavičku.
3. Ramínka a tělo obvykle vyjdou s další kontrakcí. Dítě je kluzké – drž ho pevně.
4. **Osuš, zahřej** (ručník, čepička), polož matce na hruď kůží na kůži.
5. Pupečník **podvaž** dvakrát asi 10 a 15 cm od dítěte a přestřihni mezi tím (nespěchej, po minutě).
6. Placenta vyjde do 30 minut – netahej za pupečník. Vezmi ji s sebou do nemocnice.

### Novorozenec

Normální dítě pláče, je růžové (ruce a nohy mohou být chvíli modré) a hýbe se. Když **nedýchá**: osuš a stimuluj (třením zad, plosky nohou), a pokud nezačne dýchat, **5 vdechů vakem** s malou maskou, pak dál dýchat. Tep pod 60 → masáž **3 : 1** (tři stlačení, jeden vdech).

### Varovné situace → volej ALS+ / převoz

- **Krvácení po porodu** přes 500 ml – masíruj dělohu přes břicho (tvrdá koule pod pupkem), přilož dítě k prsu.
- Jako první se ukáže **zadeček, nožička nebo pupečník**.
- Porod před 37. týdnem, dítě nedýchá.`,
      blocks: [
        S('Po narození', ['Osušit, zahřát.', 'Dýchá, pláče?', 'Na hruď matce.', 'Pupečník po 1 min podvázat a přestřihnout.', 'Placenta – nechat vyjít samotnou.']),
        B('danger', 'Pupečník napřed', 'Když se jako první objeví pupečník, je dítě v ohrožení. Matka do polohy na kolenou a loktech, volej ALS+ a jeď.'),
      ],
      quiz: [
        Q('Je vidět hlavička. Co uděláš?', ['Rychle převoz', 'Porod na místě', 'Zatlačíš hlavičku zpět', 'Čekáš'], 1, 'Na převoz je pozdě.'),
        Q('Novorozenec po osušení a stimulaci nedýchá. Další krok?', ['Masáž 30:2', '5 vdechů vakem s malou maskou', 'Čekat 10 minut', 'Adrenalin'], 1, 'Novorozence zachraňuje hlavně dýchání.'),
        Q('Co uděláš s placentou?', ['Tahat za pupečník', 'Nechat vyjít samotnou a vzít do nemocnice', 'Vyhodit', 'Nic'], 1, 'Nemocnice ji zkontroluje.'),
      ],
    }),

    LX('a-deti', 'Děti: dávky podle hmotnosti', 10, 'Jak odhadnout váhu dítěte a spočítat dávku.', {
      intro: 'Dítě není malý dospělý. Léky a tekutiny se počítají podle hmotnosti, a protože ji často nevíš, musíš ji umět odhadnout. Pak ti pomůže kalkulačka v intranetu.',
      vyklad: `### Odhad hmotnosti

Zeptej se rodičů – většinou to vědí. Když ne, orientačně pro děti 1–10 let:

**Hmotnost (kg) = (věk + 4) × 2**

Dítě 5 let ≈ (5 + 4) × 2 = 18 kg. Novorozenec má asi 3,5 kg, roční dítě asi 10 kg.

### Dávky podle hmotnosti

V sekci **Léky na výjezdu** zadáš hmotnost a uvidíš dávku. Přesto si pamatuj ty nejdůležitější:

- **Adrenalin při zástavě:** 0,01 mg/kg do žíly nebo kosti.
- **Adrenalin při anafylaxi:** 0,01 mg/kg do svalu (max 0,5 mg).
- **Výboj:** první **2 J/kg**, další **4 J/kg**.
- **Tekutiny:** bolus **10–20 ml/kg**.
- **Midazolam na křeče:** 5 mg i.m. (13–40 kg).
- **Paracetamol:** 15 mg/kg.

### Proč jsou děti jiné

- Zástava u dětí je skoro vždy z **nedostatku kyslíku** (udušení, utonutí, dušnost), ne ze srdce. Proto u nich dýchání znamená ještě víc.
- Děti dlouho drží normální tlak, pak se náhle zhorší. **Rychlý tep, bledost a ospalost** jsou varování.
- Pozor na **podchlazení** – malé děti rychle ztrácejí teplo.

### Komunikace

Mluv s dítětem na jeho úrovni, nech rodiče u něj, vysvětli, co děláš. Klidné dítě se lépe vyšetřuje.`,
      blocks: [
        T(['Co', 'Dávka'], [['Odhad hmotnosti (1–10 let)', '(věk + 4) × 2'], ['Adrenalin KPR', '0,01 mg/kg i.v./i.o.'], ['Adrenalin anafylaxe', '0,01 mg/kg i.m. (max 0,5 mg)'], ['Výboj', '2 J/kg, pak 4 J/kg'], ['Bolus tekutin', '10–20 ml/kg']]),
      ],
      quiz: [
        Q('Odhadovaná hmotnost 6letého dítěte?', ['10 kg', '20 kg', '40 kg', '6 kg'], 1, '(6 + 4) × 2 = 20 kg.'),
        Q('První výboj u dítěte s fibrilací komor?', ['200 J', '2 J/kg', '10 J/kg', '50 J'], 1, 'Pak 4 J/kg.'),
        Q('Nejčastější příčina zástavy u dětí?', ['Infarkt', 'Nedostatek kyslíku', 'Alergie', 'Cukr'], 1, 'Proto je u dětí klíčové dýchání.'),
      ],
    }),
  ],
};

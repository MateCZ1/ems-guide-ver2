import { T, S, B, Q, LX } from '../_h.js';

export default {
  id: 'b-vybaveni', title: 'Vybavení a pomůcky', summary: 'Co je v batohu a v sanitce, kyslík a odsávání, vzduchovody a vak, přesun pacienta.',
  lessons: [
    LX('b-batoh', 'Batoh a sanitka', 8, 'Kde co najdeš a proč je dobré to znát nazpaměť.', {
      intro: 'V kritické chvíli není čas hledat. Proto musíš vědět, kde v batohu a v sanitce co je, a na začátku služby to zkontrolovat.',
      vyklad: `### Proč kontrola na začátku služby

Představ si, že u krvácejícího pacienta otevřeš batoh a turniket tam není, nebo je prázdná kyslíková láhev. Takové situace se dějí, když se vybavení nekontroluje. Proto se na začátku každé služby projde batoh i sanitka: je všechno na místě, je nabitý monitor, je plný kyslík, nemají léky prošlou dobu?

### Medicbag – kapsy podle XABCDE

Batoh je uspořádaný podle toho, co potřebuješ v jakém pořadí:

- **X / A – krvácení:** turnikety, hemostatická gáza, tlakové obvazy.
- **A / B – dýchací cesty a dýchání:** vzduchovody, odsávačka, vak s maskou, kyslíkové masky a kanyly.
- **C – oběh:** tlakoměr, (vstupy a infuze pro Paramedica).
- **D – krytí a dlahy:** obvazy, náplasti, dlahy, fólie.
- **E – ostatní:** glukometr, teploměr, nůžky, rukavice, roušky.

### Sanitka

V sanitce je větší zásoba všeho, monitor/defibrilátor LIFEPAK, kyslík, odsávačka, nosítka, vakuová matrace, páteřní deska a límce. Po výjezdu doplň, co jsi spotřeboval – další posádka na to spoléhá.

### Závada

Když něco nefunguje (vozidlo, přístroj), nahlas to v intranetu u vozidla jako závadu – údržba to opraví.`,
      blocks: [
        S('Na začátku služby', ['Batoh: turnikety, obvazy, vak, vzduchovody, rukavice.', 'Kyslík: plná láhev.', 'LIFEPAK / AED: nabitý, elektrody.', 'Odsávačka funkční.', 'Doplnit po každém výjezdu.']),
      ],
      quiz: [
        Q('Kdy kontroluješ vybavení?', ['Až když ho potřebuješ', 'Na začátku služby a doplňuješ po výjezdu', 'Jednou za měsíc', 'Nikdy'], 1, 'Předejdeš nepříjemným překvapením.'),
        Q('V sanitce nefunguje odsávačka. Co uděláš?', ['Nic', 'Nahlásíš závadu v intranetu u vozidla', 'Vyhodíš ji', 'Necháš to další směně'], 1, 'Údržba ji opraví.'),
      ],
    }),

    LX('b-kyslik', 'Kyslík, odsávání, vzduchovody a vak', 12, 'Jak zajistit, aby pacient dýchal, bez trubičky do průdušnice.', {
      intro: 'Většinu problémů s dýcháním vyřešíš jednoduchými pomůckami: kyslíkem, odsávačkou, vzduchovodem a vakem s maskou. Musíš je umět správně použít.',
      vyklad: `### Kyslík

Kyslík se podává, když je saturace nízká (pod 94 %) nebo je pacient dušný. Není to „všelék“ – zbytečný kyslík u infarktu nebo mrtvice může škodit.

- **Nosní kanyla** (1–6 l/min) – mírná potřeba, pacient může mluvit.
- **Maska s rezervoárem** (10–15 l/min) – vysoká potřeba (těžká dušnost, šok, otrava CO). Vak rezervoáru musí být naplněný, než masku nasadíš.

### Odsávání

Krev, zvratky nebo hlen v ústech brání dýchání a mohou se vdechnout. Odsávačkou je odsaješ – hadička do úst jen tak daleko, kam vidíš, odsávej krátce (do 10–15 vteřin), protože při odsávání pacient nedýchá.

### Vzduchovody

U pacienta v bezvědomí jazyk zapadá dozadu. **Ústní vzduchovod** (zahnutá plastová trubička) drží jazyk vpředu – jen u pacienta v hlubokém bezvědomí (když se dáví, vytáhni ho). Velikost změříš od koutku úst k ušnímu lalůčku. **Nosní vzduchovod** snese i pacient, který není v hlubokém bezvědomí (ne u úrazu obličeje a podezření na zlomeninu lebky).

### Vak s maskou

Když pacient nedýchá nebo dýchá nedostatečně, dýcháš za něj. Masku přitlač na obličej (palec a ukazovák tvoří „C“ na masce, ostatní prsty „E“ zvedají bradu), hlavu mírně zakloň. Stlač vak tak, aby se **hrudník zvedl** – nic víc. Ve dvou to jde lépe: jeden drží masku oběma rukama, druhý mačká vak. Kyslík připoj k vaku.`,
      blocks: [
        T(['Pomůcka', 'Kdy'], [['Nosní kanyla 1–6 l/min', 'Mírná potřeba kyslíku'], ['Maska s rezervoárem 10–15 l/min', 'Těžká dušnost, šok, otrava CO'], ['Ústní vzduchovod', 'Hluboké bezvědomí, nedáví se'], ['Nosní vzduchovod', 'Snížené vědomí, ne u úrazu obličeje'], ['Vak s maskou', 'Nedýchá nebo dýchá nedostatečně']]),
        B('rp', 'V RP', '/me přitiskne masku na obličej a začne dýchat vakem  →  /do Zvedá se hrudník při každém vdechu?'),
      ],
      quiz: [
        Q('Pacient s ústním vzduchovodem se začne dávit. Co uděláš?', ['Zatlačíš víc', 'Vytáhneš ho', 'Necháš ho', 'Dáš větší'], 1, 'Dávící se pacient ho nesnese – může zvracet.'),
        Q('Jak silně stlačuješ vak?', ['Co nejsilněji', 'Jen tak, aby se zvedl hrudník', 'Vůbec', 'Dvakrát za vteřinu'], 1, 'Víc vzduchu jde do žaludku.'),
        Q('Jak dlouho maximálně odsáváš najednou?', ['1 minutu', '10–15 sekund', '5 minut', 'Dokud je co'], 1, 'Pacient při odsávání nedýchá.'),
      ],
    }),

    LX('b-presun', 'Přesun a transport pacienta', 8, 'Nosítka, vakuová matrace a jak nikomu neublížit – ani sobě.', {
      intro: 'Přesun pacienta je chvíle, kdy se často něco pokazí: vypadne kanyla, zhorší se zranění, nebo si záchranář poraní záda. Správná technika tomu předejde.',
      vyklad: `### Proč na tom záleží

Při přesunu se pacient hýbe – zlomeniny se posunou, bolest stoupne a pacient s poraněnou páteří může utrpět další poškození. Záchranáři si zase často poraní záda zvedáním. Přesun se proto plánuje a dělá se v týmu na povel.

### Pomůcky

- **Nosítka (lehátko)** – standardní převoz.
- **Vakuová matrace** – po vyfouknutí ztuhne podle tvaru těla a drží celé tělo v klidu. Nejlepší pro zlomeniny pánve, stehna a páteře. Zároveň hřeje.
- **Scoop (lopatková nosítka)** – rozdělí se na dvě poloviny, zasunou se pod pacienta z obou stran, takže ho nemusíš otáčet. Ideální k přeložení na matraci.
- **Páteřní deska** – hlavně k vyproštění (z auta, z vody), ne k dlouhému převozu.
- **Transportní sedačka** – na schody, když pacient může sedět.

### Zásady

- Zvedej **nohama, ne zády**, náklad drž blízko těla.
- Jeden velí („na tři – raz, dva, tři“) a všichni se hýbou současně.
- Před přesunem zkontroluj, že nic nevisí a nezachytí se (kabely, kyslík).
- Pacienta na nosítkách vždy **připoutej**.
- Po přesunu znovu zkontroluj dýchání a stav.`,
      blocks: [
        B('tip', 'Vakuová matrace', 'Pro podezření na páteř, pánev nebo stehno je vakuová matrace lepší než tvrdá deska – drží celé tělo, nebolí a hřeje.'),
      ],
      quiz: [
        Q('Jak zvedat těžký náklad?', ['Zády', 'Nohama, náklad blízko těla, na povel', 'Rychle sám', 'Trhnutím'], 1, 'Ochrana zad.'),
        Q('Co je nejlepší pro převoz pacienta s podezřením na zlomeninu pánve?', ['Sedačka', 'Vakuová matrace', 'Chůze', 'Páteřní deska na hodinu'], 1, 'Drží celé tělo.'),
      ],
    }),
  ],
};

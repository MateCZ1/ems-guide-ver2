import { ECG, T, S, B, Q, LX } from '../_h.js';

export default {
  id: 'b-kpr', title: 'Resuscitace a AED', summary: 'Poznat zástavu, kvalitní komprese, dýchání vakem, AED, resuscitace dětí, dušení a zotavovací poloha.',
  lessons: [
    LX('b-kpr-dospely', 'Resuscitace dospělého', 12, 'Jak poznat zástavu a jak správně masírovat a dýchat.', {
      intro: 'Když se zastaví srdce, krev přestane proudit a mozek začne během minut odumírat. Masáž srdce (komprese) krev pohání, dokud se srdce nerozběhne – a ty ji umíš udělat.',
      vyklad: `### Jak poznat zástavu

Člověk v zástavě **nereaguje** (ani na hlasité oslovení a zatřesení ramenem) a **nedýchá normálně**. Pozor na **lapavé dechy** – občasné chrčivé nádechy, jako by lapal po vzduchu. Nejsou to normální dýchání, ale známka zástavy. Pulz hledej nejvýš 10 vteřin; když si nejsi jistý, začni masírovat. Masáž člověku, který srdce má, neublíží tolik jako to, že ji nedostane ten, kdo ji potřebuje.

### Proč komprese fungují

Srdce leží mezi hrudní kostí a páteří. Když stlačíš hrudník, srdce se zmáčkne a krev z něj vyteče do těla. Když povolíš, srdce se zase naplní. Masáž tak dokáže udržet zhruba třetinu normálního průtoku – dost na to, aby mozek přežil, dokud nepřijde výboj nebo se srdce nerozběhne.

### Jak masírovat

Pacient leží na zádech na tvrdé podložce. Klekni si vedle něj, dlaně polož na sebe doprostřed hrudníku (dolní polovina hrudní kosti), paže měj natažené a tlač celou vahou těla. **Hloubka 5–6 cm, rychlost 100–120 za minutu** (rytmus písničky „Stayin' Alive“). Po každém stlačení nech hrudník úplně povolit. Nepřerušuj zbytečně – každá pauza snižuje průtok.

### Dýchání

Po 30 stlačeních dej **2 vdechy** vakem s maskou – každý asi 1 vteřinu, jen tak silně, aby se zvedl hrudník. Víc není lepší: vzduch by šel do žaludku a pacient by zvracel. Kolegové se v masáži **střídají každé 2 minuty** – únava přichází dřív, než ji cítíš.`,
      blocks: [
        S('Postup', ['Bezpečnost, oslov a zatřes ramenem.', 'Nedýchá normálně → volej pomoc a AED / defibrilátor.', '30 kompresí: střed hrudníku, 5–6 cm, 100–120/min.', '2 vdechy vakem s maskou.', 'Pokračuj 30 : 2, střídejte se každé 2 minuty.', 'Jakmile je AED, nalep elektrody a postupuj podle něj.']),
        B('danger', 'Lapavé dechy', 'Chrčivé občasné nádechy nejsou dýchání. Pacient s lapavými dechy je v zástavě – masíruj.'),
        B('rp', 'V RP', '/me klekne k pacientovi a začne s nepřímou masáží srdce, hlasitě počítá  →  /do Zvedá se hrudník při vdechu?'),
      ],
      quiz: [
        Q('Jak hluboko stlačovat hrudník dospělého?', ['1–2 cm', '5–6 cm', '10 cm', 'Co nejméně'], 1, 'AHA: 5–6 cm.'),
        Q('Jakou rychlostí?', ['60/min', '100–120/min', '200/min', 'Jak to jde'], 1, 'Rytmus Stayin\' Alive.'),
        Q('Pacient nereaguje a občas chrčivě lapá po dechu. Co to je?', ['Normální dýchání', 'Lapavé dechy – zástava, začni masírovat', 'Spánek', 'Astma'], 1, 'Lapavé dechy nejsou dýchání.'),
        Q('Poměr kompresí a vdechů u dospělého?', ['15 : 2', '30 : 2', '5 : 1', '100 : 1'], 1, '30 : 2.'),
      ],
    }),

    LX('b-aed', 'AED – automatizovaný defibrilátor', 10, 'Jak AED funguje a jak ho bezpečně použít.', {
      intro: 'AED je přístroj, který sám rozpozná, jestli srdce potřebuje elektrický výboj, a hlasem tě provede. Čím dřív ho použiješ, tím větší šanci pacient má.',
      vyklad: `### Proč výboj

Nejčastější příčinou náhlé zástavy dospělých je **fibrilace komor** – srdce se jen chaoticky chvěje a nepumpuje. Jediné, co ji zastaví, je elektrický výboj. Za každou minutu bez výboje klesá šance na přežití asi o desetinu. Proto se AED nese k pacientovi okamžitě.

### Co AED dělá

Po nalepení elektrod přístroj „poslouchá“ srdce. Když najde rytmus, který jde výbojem zastavit, nabije se a řekne ti, ať stiskneš tlačítko (nebo vystřelí sám). Když výboj potřeba není, řekne ti, ať pokračuješ v masáži. Nemůžeš nic pokazit – přístroj výboj nedá, když ho srdce nepotřebuje.

### Jak na to

1. Zapni AED a poslouchej pokyny.
2. Odhal hrudník, osuš ho, když je mokrý.
3. Nalep elektrody podle obrázku – jednu pod pravou klíční kost, druhou na levý bok pod podpaží.
4. Když AED analyzuje, **nikdo se pacienta nedotýká**.
5. Když doporučí výboj: „**Všichni pryč!**“, rozhlédni se, stiskni tlačítko.
6. **Hned pokračuj v masáži** – srdce po výboji potřebuje chvíli, než začne pumpovat.

Na monitoru LIFEPAK je AED režim také. Paramedic ho umí ovládat ručně – ty používáš AED režim.`,
      blocks: [
        ECG('vf', 'Fibrilace komor – rytmus, při kterém AED doporučí výboj.'),
        B('danger', 'Bezpečnost', 'Při analýze a výboji se nikdo nedotýká pacienta. Kyslíkovou masku odlož stranou. Mokrý hrudník osuš.'),
      ],
      quiz: [
        Q('Co uděláš hned po výboji AED?', ['Kontroluješ pulz', 'Pokračuješ v masáži', 'Čekáš 2 minuty', 'Vypneš AED'], 1, 'Komprese hned po výboji.'),
        Q('Může AED dát výboj, když ho srdce nepotřebuje?', ['Ano, často', 'Ne, výboj doporučí jen u vhodného rytmu', 'Jen v noci', 'Vždy'], 1, 'AED sám vyhodnotí rytmus.'),
        Q('Kam se lepí elektrody AED?', ['Na břicho', 'Pod pravou klíční kost a na levý bok', 'Na záda a nohu', 'Na krk'], 1, 'Proud musí projít srdcem.'),
      ],
    }),

    LX('b-kpr-deti', 'Resuscitace dětí a kojenců', 10, 'Co je u dětí jinak a proč.', {
      intro: 'Děti se zastavují jinak než dospělí – obvykle proto, že přestanou dýchat. Proto má u nich velký význam dýchání a masáž se dělá jemněji.',
      vyklad: `### Proč jsou děti jiné

U dospělých se srdce zastaví většinou samo (infarkt, arytmie). U dětí obvykle nejdřív selže dýchání (dušení, utonutí, těžká infekce) a srdce se zastaví až z nedostatku kyslíku. Proto se u dítěte začíná **5 úvodními vdechy** a dýchání se dává větší váha.

### Jak

- **Kojenec (do 1 roku):** masíruj dvěma prsty (nebo oběma palci s dlaněmi kolem hrudníku) na dolní polovině hrudní kosti, hloubka asi **4 cm**. Hlavu nezakláněj moc – stačí neutrální poloha.
- **Dítě:** jednou nebo dvěma dlaněmi, hloubka asi **5 cm**.
- Rychlost stejná jako u dospělých: **100–120 za minutu**.
- Poměr: když jste dva záchranáři, **15 kompresí : 2 vdechy**; když jsi sám, 30 : 2.
- Vdechy jen tak silné, aby se hrudník zvedl – malé plíce, malý objem.

### AED u dětí

AED se používá i u dětí. U malých dětí se použijí dětské elektrody (nebo dětský režim), elektrody se mohou nalepit dopředu na hrudník a dozadu mezi lopatky, aby se nedotýkaly.`,
      blocks: [
        T(['', 'Dospělý', 'Dítě', 'Kojenec'], [['Začátek', '30 kompresí', '5 vdechů', '5 vdechů'], ['Čím', 'Dvě dlaně', '1–2 dlaně', '2 prsty / 2 palce'], ['Hloubka', '5–6 cm', '~5 cm', '~4 cm'], ['Poměr (2 záchranáři)', '30 : 2', '15 : 2', '15 : 2']]),
      ],
      quiz: [
        Q('Čím začínáš resuscitaci dítěte?', ['30 kompresemi', '5 úvodními vdechy', 'AED', 'Voláním rodičů'], 1, 'U dětí je příčinou obvykle nedostatek kyslíku.'),
        Q('Poměr kompresí a vdechů u dítěte, když jste dva:', ['30 : 2', '15 : 2', '5 : 1', '50 : 2'], 1, 'Dětské 15 : 2.'),
        Q('Jak masíruješ kojence?', ['Celou vahou těla', 'Dvěma prsty nebo palci, asi 4 cm', 'Pěstí', 'Vůbec'], 1, 'Malý hrudník.'),
      ],
    }),

    LX('b-duseni', 'Dušení cizím tělesem a zotavovací poloha', 8, 'Jak uvolnit zaseknuté sousto a jak uložit pacienta v bezvědomí, který dýchá.', {
      intro: 'Zaseknuté sousto může ucpat dýchací cesty během vteřin. A pacient v bezvědomí, který dýchá, potřebuje polohu, ve které se neudusí vlastním jazykem nebo zvratky.',
      vyklad: `### Dušení

Když člověk **kašle a mluví**, dýchací cesty nejsou úplně ucpané – povzbuzuj ho ke kašli, kašel je nejsilnější nástroj. Když **nemůže mluvit, dýchat ani kašlat** a drží se za krk, je cesta ucpaná:

- **Dospělý a dítě:** 5 úderů mezi lopatky (předkloněný pacient, dlaní), když nepomohou, 5 stlačení nadbřišku (**Heimlichův manévr** – stojíš za ním, pěst nad pupkem, druhou rukou ji obejmeš a prudce trhneš dovnitř a nahoru). Střídej.
- **Kojenec:** položíš ho na předloktí hlavou dolů, 5 úderů mezi lopatky, pak otočíš a 5 stlačení hrudníku dvěma prsty. Nikdy Heimlich u kojence.
- **Když ztratí vědomí:** polož ho a začni resuscitaci – komprese mohou těleso vytlačit. Před každými vdechy se podívej do úst; vidíš-li těleso, vytáhni ho.

### Zotavovací poloha

Pacient v bezvědomí, který **dýchá normálně**, má na zádech riziko, že mu zapadne jazyk nebo se udusí zvratky. Proto ho otočíš **na bok**: spodní ruka v pravém úhlu, horní ruka pod tvář, horní noha pokrčená, hlava mírně zakloněná, ústa směřují k zemi. Tak může volně dýchat a cokoli z úst vyteče ven. Pravidelně kontroluj, že dýchá.

Pozor: u podezření na poranění páteře otáčíš opatrně, ideálně ve více lidech.`,
      blocks: [
        S('Dušení – dospělý', ['Kašle? → povzbuď ke kašli.', 'Nekašle, nemluví → 5 úderů mezi lopatky.', 'Nepomohlo → 5 stlačení nadbřišku (Heimlich).', 'Střídej, dokud se neuvolní.', 'Ztratí vědomí → KPR, kontroluj ústa.']),
      ],
      quiz: [
        Q('Dusící se člověk silně kašle. Co uděláš?', ['Heimlich', 'Povzbudíš ke kašli', 'Údery do zad hned', 'Položíš ho'], 1, 'Kašel je nejúčinnější.'),
        Q('U kojence se Heimlichův manévr:', ['Dělá', 'Nedělá – údery mezi lopatky a stlačení hrudníku', 'Dělá dvakrát', 'Dělá vleže'], 1, 'Riziko poranění břicha.'),
        Q('Pacient v bezvědomí dýchá normálně. Poloha?', ['Na zádech', 'Zotavovací poloha na boku', 'V sedě', 'Na břiše'], 1, 'Volné dýchací cesty, zvratky vytečou.'),
      ],
    }),
  ],
};

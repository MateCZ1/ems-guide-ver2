import { T, S, B, Q, LX } from '../_h.js';

export default {
  id: 'b-vysetreni', title: 'Vyšetření pacienta', summary: 'XABCDE krok za krokem, životní funkce a jejich normální hodnoty, anamnéza SAMPLE, vyšetření od hlavy k patě.',
  lessons: [
    LX('b-xabcde', 'XABCDE – v jakém pořadí a proč', 12, 'Pořadí, které řeší nejdřív to, co zabíjí nejrychleji.', {
      intro: 'XABCDE je pořadí, ve kterém se pacient vyšetřuje. Každé písmeno je jedna oblast. Nejdřív řešíš to, co zabíjí nejrychleji – a teprve když je to v pořádku, jdeš dál.',
      vyklad: `### Proč pevné pořadí

Když přijedeš k vážně zraněnému, je těžké nepanikařit a nezačít tím, co je nejvíc vidět (třeba zlomená noha). Jenže zlomená noha nezabije za minutu – ucpané dýchací cesty nebo masivní krvácení ano. XABCDE tě vede tak, abys řešil problémy v pořadí, v jakém ohrožují život. A když něco najdeš, **hned to řešíš** a teprve pak pokračuješ.

### Písmena

- **X – masivní krvácení.** Stříká nebo rychle teče krev? Zastav ji hned (tlak, turniket). Člověk může vykrvácet za pár minut.
- **A – dýchací cesty.** Mluví? Pokud ano, cesty jsou průchodné. Pokud ne, podívej se do úst, zakloň hlavu, vyčisti zvratky.
- **B – dýchání.** Dýchá? Jak rychle? Zvedá se hrudník na obou stranách? Jaká je saturace? Když nedýchá dostatečně, dýchej za něj vakem.
- **C – oběh.** Má pulz? Jak rychlý? Jaká je barva a teplota kůže? Jak rychle se vrátí barva po stisknutí nehtu (kapilární návrat)? Krvácí někde jinde?
- **D – vědomí.** Je při vědomí, reaguje na oslovení, na bolest, nebo vůbec? Jaké má zornice? Jaký má cukr?
- **E – celkové vyšetření.** Odkryj a prohlédni celé tělo – najdeš zranění, která by jinak zůstala skrytá. Pak ho zase přikryj (chlad škodí).

### Opakuj

Stav pacienta se mění. Po každém zásahu a během převozu se k XABCDE vracíš.`,
      blocks: [
        T(['Písmeno', 'Otázka', 'Když je problém'], [
          ['X', 'Masivní krvácení?', 'Tlak, turniket'],
          ['A', 'Volné dýchací cesty?', 'Záklon hlavy, vyčistit ústa, poloha na boku'],
          ['B', 'Dýchá dostatečně?', 'Kyslík, dýchání vakem'],
          ['C', 'Pulz, kůže, krvácení?', 'Zastavit krvácení, poloha, teplo, volat PM'],
          ['D', 'Vědomí, zornice, cukr?', 'Cukr ústy při vědomí, poloha na boku'],
          ['E', 'Zranění po celém těle, teplota?', 'Ošetřit, přikrýt'],
        ]),
        B('tip', 'Průvodce XABCDE', 'V intranetu najdeš tlačítko „Průvodce výjezdem“ – provede tě XABCDE krok za krokem a pomůže se zápisem.'),
      ],
      quiz: [
        Q('Co znamená X v XABCDE?', ['Rentgen', 'Masivní krvácení', 'Extra kyslík', 'Exit'], 1, 'Krvácení zabíjí nejrychleji.'),
        Q('Pacient s tebou normálně mluví. Co to říká o dýchacích cestách?', ['Nic', 'Jsou průchodné', 'Jsou ucpané', 'Potřebuje intubaci'], 1, 'Kdo mluví, má průchodné cesty.'),
        Q('Při vyšetření najdeš problém v bodě B. Co uděláš?', ['Pokračuješ na C', 'Hned ho řešíš a pak pokračuješ', 'Počkáš na nemocnici', 'Ignoruješ ho'], 1, 'Najdi a hned řeš.'),
      ],
    }),

    LX('b-vitalni', 'Životní funkce a normální hodnoty', 10, 'Tep, dech, tlak, saturace, cukr a teplota – co je normál a co je poplach.', {
      intro: 'Životní funkce jsou čísla, která ukazují, jak tělo funguje. Když znáš normální hodnoty, okamžitě poznáš, že je něco špatně.',
      vyklad: `### Proč měřit

Pacient může vypadat dobře, a přitom mít nízký tlak nebo nízkou saturaci. Čísla ti dají objektivní obraz a hlavně **trend** – když je měříš opakovaně, vidíš, jestli se pacient zlepšuje, nebo zhoršuje.

### Jak měřit

- **Tep** – na zápěstí (palcová strana) nebo na krku, počítej 15 vteřin a vynásob čtyřmi. Všimni si, jestli je pravidelný a silný.
- **Dechová frekvence** – počítej, kolikrát se zvedne hrudník za 30 vteřin, vynásob dvěma. Nejlépe nenápadně, protože když to pacient ví, začne dýchat jinak.
- **Krevní tlak** – manžetou na paži (ručně nebo monitorem).
- **Saturace** – kolíček na prst. Ukáže, kolik kyslíku je v krvi.
- **Cukr (glykemie)** – kapka krve z prstu do glukometru. Měř u každého, kdo je zmatený nebo v bezvědomí.
- **Teplota** – teploměrem.

### Co je varovné

Rychlý tep a rychlé dýchání bývají první známkou, že něco není v pořádku (krvácení, bolest, nedostatek kyslíku). Nízký tlak a nízká saturace jsou vážné. Zapisuj čas každého měření.`,
      blocks: [
        T(['Funkce (dospělý)', 'Normál', 'Varování'], [
          ['Tep', '60–100 / min', 'Pod 50 nebo nad 120'],
          ['Dech', '12–20 / min', 'Pod 10 nebo nad 25'],
          ['Tlak (horní číslo)', '100–140 mmHg', 'Pod 90'],
          ['Saturace', '95–100 %', 'Pod 94 %'],
          ['Cukr', '4–7 mmol/l', 'Pod 4 nebo nad 15'],
          ['Teplota', '36–37,5 °C', 'Pod 35 nebo nad 38,5'],
        ]),
      ],
      quiz: [
        Q('Normální dechová frekvence dospělého je:', ['5–8', '12–20', '30–40', '50'], 1, 'Dospělý v klidu.'),
        Q('Saturace 88 % znamená:', ['Normál', 'Nedostatek kyslíku – varování', 'Vysoký tlak', 'Horečku'], 1, 'Pod 94 % je varování.'),
        Q('U koho vždy změříš cukr?', ['Jen u diabetiků', 'U každého zmateného nebo v bezvědomí', 'Nikdy', 'Jen u dětí'], 1, 'Nízký cukr umí napodobit mnoho stavů.'),
      ],
    }),

    LX('b-sample', 'Anamnéza SAMPLE', 8, 'Co se pacienta ptát, aby ti nic důležitého neuniklo.', {
      intro: 'Anamnéza je rozhovor o tom, co se stalo a jaký je pacient. Pomůcka SAMPLE ti připomene šest věcí, které se ptáš vždy.',
      vyklad: `### Proč se ptát

Spoustu informací nevyčteš z vyšetření: že pacient bere léky na ředění krve, že je alergický na penicilin, že má cukrovku nebo že ho bolest na hrudi pálí už dva dny. Tyto informace mohou změnit, co uděláš – a v nemocnici jsou zlaté. Pacient v bezvědomí je neřekne, proto se ptej rodiny a svědků a dívej se po lécích a náramcích.

### SAMPLE

- **S – Symptomy:** Co vás trápí? Kde to bolí, odkdy, jak silně (0–10)?
- **A – Alergie:** Jste na něco alergický (léky, jídlo)?
- **M – Medikace:** Jaké léky berete? (Zvlášť léky na ředění krve, na srdce, inzulin.)
- **P – Předchozí nemoci:** Jaké máte nemoci nebo operace?
- **L – Last meal:** Kdy jste naposledy jedl a pil? (Důležité před operací.)
- **E – Events:** Co se stalo těsně předtím?

### Bolest – OPQRST

U bolesti se ptáš podrobněji: kdy začala (**O**nset), co ji zhoršuje nebo zlepšuje (**P**rovokace), jaká je (**Q**uality – tlak, pálení, píchání), kam vystřeluje (**R**adiace), jak je silná (**S**everity 0–10) a jak dlouho trvá (**T**ime).`,
      blocks: [
        B('rp', 'V RP', '/me se ptá pacienta na alergie a léky, které užívá  →  /do Je pacient na něco alergický a jaké bere léky?'),
      ],
      quiz: [
        Q('Co znamená M v SAMPLE?', ['Mechanismus', 'Medikace – jaké léky bere', 'Monitor', 'Mozek'], 1, 'Léky ovlivňují léčbu (ředění krve, inzulin).'),
        Q('Pacient je v bezvědomí. Jak získáš anamnézu?', ['Nijak', 'Od rodiny a svědků, z léků a náramků', 'Počkáš, až se probudí', 'Hádáš'], 1, 'Ptej se okolí a dívej se.'),
      ],
    }),

    LX('b-hlava-pata', 'Vyšetření od hlavy k patě', 10, 'Systematická prohlídka, která najde skrytá zranění.', {
      intro: 'Po XABCDE se pacient prohlédne celý, systematicky od hlavy dolů. Tak najdeš zranění, která na první pohled nejsou vidět.',
      vyklad: `### Proč celé tělo

Pacient po nehodě si stěžuje na bolest nohy, ale zlomená žebra nebo krvácení do břicha si nemusí uvědomit – bolest jedné části „přehluší“ ostatní. Oblečení skryje rány i modřiny. Proto se u úrazu (a u pacienta, který nemůže mluvit) prohlédne celé tělo.

### Jak na to

Postupuj vždy stejně, shora dolů. **Dívej se** (rány, modřiny, deformity, otoky), **sahej** (bolestivost, nestabilita, praskání kostí) a **porovnávej strany** (jedna noha kratší a otočená = možná zlomenina kyčle).

- **Hlava a obličej:** rány, krev nebo čirá tekutina z nosu či uší (zlomenina lebky), zornice.
- **Krk:** bolest páteře, rány.
- **Hrudník:** zvedá se stejně na obou stranách? Bolí při stlačení? Rány?
- **Břicho:** měkké, nebo tvrdé a bolestivé (vnitřní krvácení)?
- **Pánev:** jen opatrně, nemačkat opakovaně.
- **Končetiny:** deformity, otoky, a pod zraněním hmatej pulz a zeptej se, jestli cítí doteky a hýbe prsty.
- **Záda:** při otočení pacienta (opatrně, pokud je podezření na páteř).

### Soukromí a teplo

Pacienta odkrývej jen tolik, kolik je potřeba, a pak ho zase přikryj. Chlad škodí hlavně zraněným.`,
      blocks: [
        S('Pořadí', ['Hlava a obličej', 'Krk', 'Hrudník', 'Břicho', 'Pánev (opatrně)', 'Končetiny (pulz, citlivost, hybnost pod zraněním)', 'Záda', 'Přikrýt']),
      ],
      quiz: [
        Q('Proč prohlížet celé tělo, když pacienta bolí jen noha?', ['Není to potřeba', 'Bolest jedné části může přehlušit jiná zranění', 'Kvůli zákonu', 'Kvůli fotkám'], 1, 'Skrytá zranění.'),
        Q('Co kontroluješ na končetině pod zraněním?', ['Barvu nehtů jen', 'Pulz, citlivost a hybnost', 'Nic', 'Teplotu vzduchu'], 1, 'Poškozená céva nebo nerv.'),
      ],
    }),
  ],
};

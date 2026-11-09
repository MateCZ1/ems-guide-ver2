import { T, S, B, Q, LX } from '../_h.js';

export default {
  id: 'b-trauma', title: 'Krvácení a úrazy', summary: 'Zastavení krvácení a turniket, zlomeniny a dlahy, hlava a páteř, popáleniny a šok.',
  lessons: [
    LX('b-krvaceni', 'Zastavení krvácení', 12, 'Tlak, tlakový obvaz, turniket a balení rány.', {
      intro: 'Z velké tepny může člověk vykrvácet za pár minut. Zastavit krvácení je proto první, co děláš – ještě před dýchacími cestami.',
      vyklad: `### Proč tak rychle

Dospělý má v těle asi 5 litrů krve. Když ztratí víc než třetinu, oběh se hroutí. Z poraněné tepny (stříká jasně červená krev v rytmu tepu) může tolik krve vytéct během pár minut. Žilní krvácení (tmavá krev teče plynule) je pomalejší, ale také nebezpečné.

### Krok 1: Tlak

Nejjednodušší a velmi účinné: přitlač na ránu rukou v rukavici, ideálně přes gázu, a **tlač silně a nepřetržitě**. Tlak stlačí poraněnou cévu a krev se začne srážet. Nepouštěj a nekontroluj každou chvíli – každé povolení sraženinu strhne.

### Krok 2: Tlakový obvaz nebo balení

Na menší krvácení stačí **tlakový obvaz** – gáza na ránu a pevně obvázat. Hlubokou ránu (třeba v třísle) **zabal**: gázu (ideálně s látkou podporující srážení) nacpi až na dno rány, ke krvácejícímu místu, a pak 3 minuty silně tlač.

### Krok 3: Turniket

Když krvácí končetina a tlak nestačí, nebo když je krvácení masivní od začátku, přilož **turniket** – pás, který končetinu sevře tak silně, že zastaví průtok krve. Dává se **5–8 cm nad ránu** (ne přes kloub), utahuje se, **dokud krvácení úplně nepřestane**. Bolí to – to je v pořádku. **Zapiš čas** (na turniket i do záznamu). Turniket už nepovoluješ – to udělá lékař v nemocnici. Když jeden nestačí, přilož druhý nad první.`,
      blocks: [
        S('Postup', ['Rukavice.', 'Silný přímý tlak na ránu.', 'Menší krvácení → tlakový obvaz.', 'Hluboká rána → zabalit gázou a 3 min tlačit.', 'Masivní krvácení z končetiny → turniket 5–8 cm nad ránu, utáhnout do zástavy krvácení.', 'Zapsat čas turniketu, volat Paramedica.']),
        B('rp', 'V RP', '/me utahuje turniket nad ránou na stehně, dokud krvácení neustane, a píše čas  →  /do Přestala rána krvácet?'),
      ],
      quiz: [
        Q('Jak poznáš tepenné krvácení?', ['Tmavá krev teče pomalu', 'Jasně červená krev stříká v rytmu tepu', 'Krev prosakuje', 'Žádná krev'], 1, 'Tepenné = pulzuje.'),
        Q('Kam přiložíš turniket?', ['Přímo na ránu', '5–8 cm nad ránu, ne přes kloub', 'Pod ránu', 'Na krk'], 1, 'Nad ránu, směrem k srdci.'),
        Q('Turniket je naložený. Co nesmíš zapomenout?', ['Povolit ho po 5 minutách', 'Zapsat čas naložení', 'Sundat ho v sanitce', 'Nic'], 1, 'Čas je pro nemocnici zásadní.'),
      ],
    }),

    LX('b-zlomeniny', 'Zlomeniny a dlahování', 10, 'Jak poznat zlomeninu a proč ji znehybnit.', {
      intro: 'Zlomenina bolí a může poškodit cévy a nervy kolem. Znehybnění dlahou zmírní bolest a zabrání dalšímu poškození.',
      vyklad: `### Jak zlomeninu poznat

Bolest v místě, otok, modřina, končetina je zdeformovaná nebo zkrácená, pacient s ní nemůže hýbat, někdy cítíš nebo slyšíš „vrzání“ úlomků. Při **otevřené zlomenině** je v kůži rána a může být vidět kost.

### Proč dlahovat

Úlomky kosti jsou ostré. Každý pohyb je posune – to bolí a mohou poranit cévu, nerv nebo propíchnout kůži. Dlaha drží končetinu v klidu. Platí pravidlo: **znehybni kloub nad a pod zlomeninou** (u zlomeniny předloktí zápěstí i loket).

### Postup

1. Než začneš, zkontroluj pod zraněním **pulz, citlivost a hybnost** prstů.
2. Otevřenou ránu nejdřív sterilně překryj, kost nezasouvej zpět.
3. Dlahu tvaruj podle zdravé končetiny, přilož ji a připevni – pevně, ale ne škrtivě.
4. Znovu zkontroluj pulz, citlivost a hybnost.
5. Chlazení a zvednutí končetiny zmírní otok.

### Kdy volat Paramedica

Když pod zlomeninou chybí pulz, končetina je studená a bledá, je otevřená zlomenina, zlomenina stehna nebo pánve (velké krvácení) nebo velká bolest (Paramedic může dát lék proti bolesti).`,
      blocks: [
        B('tip', 'Pravidlo', 'Dlaha musí znehybnit kloub nad i pod zlomeninou. Před a po dlahování zkontroluj pulz, citlivost a hybnost.'),
      ],
      quiz: [
        Q('Zlomenina předloktí – co znehybníš?', ['Jen předloktí', 'Zápěstí i loket', 'Celé tělo', 'Nic'], 1, 'Kloub nad a pod.'),
        Q('Z rány trčí kost. Co uděláš?', ['Zasuneš ji zpět', 'Sterilně překryješ a dlahuješ v poloze', 'Nic', 'Narovnáš končetinu silou'], 1, 'Nezasouvat – riziko infekce.'),
      ],
    }),

    LX('b-hlava-patere', 'Úraz hlavy a páteře', 10, 'Co hlídat u úrazu hlavy a kdy chránit páteř.', {
      intro: 'Úraz hlavy může vypadat nevinně, a přesto se stav může během hodin zhoršit. U podezření na zranění páteře chráníš krk a záda před dalším pohybem.',
      vyklad: `### Úraz hlavy

Po úderu do hlavy může mozek otéct nebo krvácet do lebky. Proto se nehodnotí jen rána na hlavě, ale hlavně **vědomí**. Varovné známky: bezvědomí (i krátké), zmatenost, opakované zvracení, silná bolest hlavy, ospalost, jedna rozšířená zornice, slabost jedné strany těla, křeče, čirá tekutina z nosu nebo uší. Zvlášť opatrný buď u lidí, kteří berou léky na ředění krve – mohou krvácet i po malém úderu.

Rány na hlavě hodně krvácejí – krvácení zastav tlakem (pozor při podezření na zlomeninu lebky – tlač jemně). Hlídej dýchání a vědomí a opakovaně je kontroluj.

### Páteř

Uvnitř páteře vede mícha – nervy, kterými mozek ovládá tělo. Zlomená páteř může míchu poranit a neopatrný pohyb ji může poškodit víc. Páteř chráníš (límec, vakuová matrace, opatrné otáčení ve více lidech), když:

- pacient je v bezvědomí, opilý nebo nespolehlivý (nemůže říct, co ho bolí),
- bolí ho krk nebo záda, nebo je páteř citlivá na pohmat,
- má poruchu citlivosti nebo hybnosti (brnění, slabost),
- má jiné silně bolestivé zranění, které „přehluší“ bolest páteře.

Když nic z toho nemá a je při vědomí, páteř chránit nemusíš. U bodných a střelných ran bez poruchy hybnosti se límec nedává.`,
      blocks: [
        T(['Varovné známky po úrazu hlavy', ''], [['Bezvědomí (i krátké)', 'Opakované zvracení'], ['Zmatenost, ospalost', 'Silná bolest hlavy'], ['Jedna rozšířená zornice', 'Slabost jedné strany, křeče'], ['Tekutina z nosu nebo uší', 'Léky na ředění krve']]),
      ],
      quiz: [
        Q('Pacient po úderu do hlavy opakovaně zvrací a je ospalý. Co to znamená?', ['Je unavený', 'Varovné známky – nemocnice, volat PM', 'Nic', 'Otravu'], 1, 'Možné krvácení nebo otok mozku.'),
        Q('Kdy chránit páteř?', ['Vždy u každého úrazu', 'Bezvědomí, bolest páteře, porucha citlivosti nebo hybnosti, opilost', 'Nikdy', 'Jen u dětí'], 1, 'Cíleně podle známek.'),
      ],
    }),

    LX('b-popaleniny', 'Popáleniny', 8, 'Chlazení, krytí a kdy je popálenina vážná.', {
      intro: 'Popálenina bolí, ničí kůži a u velkých ploch může pacient ztratit hodně tekutin. Správné první ošetření zmírní poškození.',
      vyklad: `### Stupně

- **I. stupeň:** zarudnutí a bolest (jako spálení od slunce).
- **II. stupeň:** puchýře, velká bolest.
- **III. stupeň:** kůže bílá, šedá, kožovitá nebo zuhelnatělá a **necitlivá** (zničené nervy).

### První ošetření

1. **Zastav hoření** – uhas, svlékni doutnající oblečení (co je přiškvařené ke kůži, nestrhávej).
2. **Chlaď** vlažnou tekoucí vodou **20 minut** – ochladí tkáň a zastaví další poškození. Ne ledem. Velké plochy nechlaď dlouho – hrozí podchlazení.
3. **Sundej prstýnky a hodinky** – končetina oteče.
4. **Kryj** suchým sterilním obvazem nebo čistou fólií. Puchýře nepropichuj.
5. **Udržuj v teple** zbytek těla.

### Kdy je to vážné

Velká plocha (dlaň pacienta je asi 1 % těla), popáleniny obličeje, rukou, genitálu nebo kloubů, III. stupeň, elektrický proud, chemikálie, děti a senioři. A hlavně **dýchací cesty**: chrapot, saze v ústech, ožehnuté chloupky v nose, pobyt v hořící místnosti – dýchací cesty mohou otékat a zavřít se. Volej Paramedica okamžitě.

### Chemikálie a proud

Chemikálii oplachuj velkým množstvím vody dlouho (20 minut i víc), suchý prášek nejdřív smeť. U proudu nejdřív vypnout proud – a pacienta vždy na monitor, proud může rozhodit srdce.`,
      blocks: [
        S('Postup', ['Zastav hoření.', 'Chlaď vlažnou vodou 20 minut.', 'Sundej šperky.', 'Kryj suchým sterilním obvazem.', 'Udržuj v teple, volej PM u vážné popáleniny.']),
      ],
      quiz: [
        Q('Jak dlouho chladit popáleninu?', ['10 sekund', '20 minut vlažnou vodou', 'Ledem 1 hodinu', 'Vůbec'], 1, 'Zastaví poškození.'),
        Q('Popálený z požáru v bytě má chraplavý hlas a saze v ústech. Co hrozí?', ['Nic', 'Otok dýchacích cest – volat PM okamžitě', 'Zlomenina', 'Rýma'], 1, 'Inhalační popálení.'),
      ],
    }),

    LX('b-sok', 'Šok – když tělu chybí krev a kyslík', 10, 'Jak šok poznat dřív, než klesne tlak, a co udělat.', {
      intro: 'Šok znamená, že orgány nedostávají dost krve a kyslíku. Nejčastěji po krvácení. Poznáš ho podle rychlého tepu a bledé studené kůže ještě dřív, než klesne tlak.',
      vyklad: `### Co se děje

Když tělo ztrácí krev, snaží se to vyrovnat: srdce zrychlí, cévy v kůži se stáhnou (kůže je bledá, studená a opocená) a krev se přesměruje do mozku a srdce. Díky tomu tlak dlouho zůstává normální. Když ale ztráta pokračuje, rezervy dojdou a tlak náhle klesne – to už je velmi vážné.

### Jak poznat šok včas

- **rychlý tep** (nad 100),
- **bledá, studená, opocená kůže**,
- **kapilární návrat** delší než 2 vteřiny (stiskni nehet, barva se vrací pomalu),
- rychlé dýchání, neklid, úzkost, žízeň,
- později zmatenost a pokles tlaku.

### Co uděláš

1. **Zastav krvácení** – to je nejdůležitější.
2. **Polož pacienta na záda** (pokud nemá dušnost nebo poranění, které to nedovolí).
3. **Kyslík**.
4. **Teplo** – přikryj ho, i v létě. Chlad zhoršuje srážení krve.
5. **Nic ústy** (může potřebovat operaci).
6. **Volej Paramedica** a jeď co nejrychleji – pacienta v šoku zachrání chirurg, ne dlouhé ošetřování na místě.
7. Opakovaně měř tep a tlak.

Šok nemusí být jen z krvácení – může ho způsobit i těžká alergie, infekce (sepse) nebo selhání srdce. První kroky jsou podobné.`,
      blocks: [
        B('danger', 'Normální tlak neznamená „v pořádku“', 'Mladý člověk udrží normální tlak, i když ztratil třetinu krve. Rychlý tep a studená bledá kůže po úrazu = šok, dokud se neprokáže opak.'),
      ],
      quiz: [
        Q('Která známka šoku se objeví nejdřív?', ['Nízký tlak', 'Rychlý tep a bledá studená kůže', 'Horečka', 'Pomalý tep'], 1, 'Tlak klesá až pozdě.'),
        Q('Proč pacienta v šoku přikryješ?', ['Kvůli soukromí', 'Chlad zhoršuje srážení krve a šok', 'Kvůli fotkám', 'Není potřeba'], 1, 'Teplo je léčba.'),
        Q('Co je u šoku z krvácení nejdůležitější?', ['Napít se', 'Zastavit krvácení a rychle do nemocnice', 'Dlouhé vyšetřování na místě', 'Masáž'], 1, 'Krvácení zastaví chirurg.'),
      ],
    }),
  ],
};

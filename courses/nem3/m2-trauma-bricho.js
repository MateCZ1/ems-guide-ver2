import { T, S, B, Q, D, LX } from '../_h.js';

export default {
  id: 'n3-trauma-bricho', title: 'Úrazová chirurgie: břicho', summary: 'Damage control, masivní transfuze, úrazová laparotomie a poranění sleziny, jater, střeva, ledvin a močového měchýře.',
  lessons: [
    LX('n3-damage', 'Damage control', 14, 'Zastavit krvácení a znečištění, zbytek až po stabilizaci.', {
      intro: 'U těžce zraněného pacienta může dlouhá „dokonalá“ operace zabít. Damage control znamená krátkou operaci, která zastaví jen to, co zabíjí – a definitivní opravu až za den nebo dva.',
      vyklad: `### Smrtící trojice

Těžce krvácející pacient upadá do bludného kruhu:
- **Podchlazení** – zhoršuje srážení krve.
- **Acidóza** – z nedostatku kyslíku v tkáních, zhoršuje srážení a práci srdce.
- **Porucha srážení (koagulopatie)** – krvácí z každé rány, krvácení se zhoršuje.

K nim se přidává **nízké kalcium** (z transfuzí). Každá z těchto poruch zhoršuje ostatní. Dlouhá operace kruh prohlubuje.

### Damage control resuscitace

Začíná už na příjmu:
- **Permisivní hypotenze** – systolický tlak 80–90 do zastavení krvácení (u poranění hlavy aspoň 110).
- **Málo krystaloidů**, **brzy krev** v poměru 1 : 1 : 1 (erytrocyty : plazma : destičky).
- **Kyselina tranexamová** do 3 hodin od úrazu.
- **Kalcium**, **zahřívání** (teplé infuze, deky, teplá místnost).
- **Rychle na sál** – krvácení zastaví jen operace nebo angiografie.

### Damage control operace

Cíl: **do 60–90 minut**.
1. **Zastavit krvácení** – podvaz, svorka, tamponáda rouškami (packing), dočasná trubička v tepně (shunt).
2. **Zastavit znečištění** – poraněné střevo uzavřít staplerem nebo podvazem, **nešít nové spojení**.
3. **Dočasně uzavřít břicho** – nenapínat stěnu (hrozí břišní kompartment syndrom); fólie, podtlaková terapie.
4. **Na JIP**: zahřát, upravit srážení a acidózu, doplnit objem.
5. **Návrat na sál za 24–48 hodin**: odstranit roušky, definitivní spojení střeva, uzavření břicha.

### Kdy přepnout na damage control

Teplota pod 35 °C, pH pod 7,2, laktát vysoký a neklesá, porucha srážení, víc než 10 transfuzí, nemožnost zastavit krvácení standardně, víc poraněných oblastí. **Rozhodni brzy** – ideálně na začátku operace, ne když pacient umírá.

### Komunikace s anesteziologií

Anesteziologie hlídá teplotu, srážení, kalcium a tlak. Operatér jí průběžně hlásí: „Mám to pod kontrolou“ / „Krvácí z jater, packuji“ / „Potřebuju 10 minut.“ Anesteziologie hlásí: „pH 7,1, teplota 34,5 – musíte skončit.“`,
      blocks: [
        S('Damage control operace', ['Zastavit krvácení (packing, podvaz, shunt).', 'Zastavit znečištění (staplerem, bez spojení).', 'Dočasné uzavření břicha.', 'JIP: teplo, srážení, acidóza.', 'Návrat za 24–48 h.']),
        B('danger', 'Smrtící trojice', 'Podchlazení + acidóza + koagulopatie (+ nízké kalcium). Rozhodni o damage control brzy.'),
      ],
      quiz: [
        Q('Co je smrtící trojice?', ['Bolest, horečka, zvracení', 'Podchlazení, acidóza, porucha srážení', 'Tep, tlak, saturace', 'Infekce, bolest, otok'], 1, 'Bludný kruh krvácení.'),
        Q('Při damage control operaci poraněné střevo:', ['Hned definitivně sešiješ', 'Uzavřeš staplerem a spojíš až později', 'Necháš otevřené do břicha', 'Odstraníš celé'], 1, 'Zastavit znečištění.'),
        Q('Cílová délka damage control operace?', ['6 hodin', '60–90 minut', '10 minut', 'Bez limitu'], 1, 'Krátce, pak JIP.'),
      ],
    }),

    LX('n3-transfuze', 'Masivní transfuze', 12, 'Aktivace protokolu, poměry, kalcium a cíle srážení.', {
      intro: 'Masivní krvácení potřebuje víc než erytrocyty. Krev ztrácí i srážecí faktory a destičky. Protokol masivní transfuze zajistí, že dostane všechno najednou a ve správném poměru.',
      vyklad: `### Kdy aktivovat

Pacient krvácí a předpokládáš potřebu **více než 4 jednotek erytrocytů během hodiny** (nebo 10 za 24 hodin). Pomůcka: penetrující úraz, systolický tlak pod 90, tep nad 120, pozitivní FAST – dva a víc z těchto znamenají vysoké riziko.

Aktivace protokolu = laboratoř a transfuzní služba chystají **balíčky** krve automaticky, dokud protokol nezrušíš.

### Co a v jakém poměru

- **Erytrocyty : plazma : destičky = 1 : 1 : 1** (balíček obvykle 4 : 4 : 1 dávka destiček).
- U neznámé skupiny zpočátku **0 negativní** erytrocyty (ženy v plodném věku) nebo 0 pozitivní, **AB plazma**. Přejít na skupinově shodné, jakmile je skupina známa.
- **Kyselina tranexamová** 1 g během 10 minut a 1 g během 8 hodin (do 3 h od úrazu).
- **Kalcium** – konzervační látka v krvi ho váže. Asi 10 ml 10% kalcium chloridu na každé 4 jednotky, podle ionizovaného kalcia (cíl nad 1,1 mmol/l).
- **Fibrinogen** – při hodnotě pod 1,5–2 g/l koncentrát fibrinogenu nebo kryoprecipitát.
- Všechno **ohřáté** přes ohřívač.

### Cíle

- Hemoglobin 70–90 g/l,
- destičky nad 50 (nad 100 u poranění mozku),
- fibrinogen nad 1,5–2 g/l,
- ionizované kalcium nad 1,1 mmol/l,
- teplota nad 35 °C, pH nad 7,2.

Kontrola krve každých 30–60 minut; kde je k dispozici, viskoelastické testy srážení (ROTEM/TEG) přesně ukážou, co chybí.

### Rizika

Přetížení oběhu, vysoký draslík, nízké kalcium, podchlazení, plicní poškození po transfuzi, reakce. A hlavně: **transfuze nezastaví krvácení**. Jen kupují čas, než ho zastaví chirurg.

### Ukončení

Když je krvácení zastaveno, **zrušit protokol** – nevyužité balíčky se vrátí a nevyplýtvají.`,
      blocks: [
        T(['Cíl', 'Hodnota'], [['Hemoglobin', '70–90 g/l'], ['Destičky', 'nad 50 (mozek nad 100)'], ['Fibrinogen', 'nad 1,5–2 g/l'], ['Ionizované Ca', 'nad 1,1 mmol/l'], ['Teplota', 'nad 35 °C'], ['pH', 'nad 7,2']], 'Cíle při masivní transfuzi'),
        D([
          ['Kyselina tranexamová', '1 g i.v. 10 min + 1 g během 8 h', 'Do 3 h od úrazu'],
          ['Kalcium chlorid 10 %', '10 ml na 4 jednotky krve', 'Podle ionizovaného Ca'],
          ['Fibrinogen', '3–4 g i.v.', 'Pod 1,5–2 g/l'],
        ], 'Masivní transfuze – léky'),
      ],
      quiz: [
        Q('Poměr krevních přípravků při masivní transfuzi?', ['Jen erytrocyty', '1 : 1 : 1 erytrocyty : plazma : destičky', '10 : 1 : 0', 'Jen plazma'], 1, 'Nahradit i srážení.'),
        Q('Proč se při masivní transfuzi podává kalcium?', ['Na kosti', 'Konzervační látka v krvi ho váže a nízké Ca zhoršuje srážení a srdce', 'Na bolest', 'Nemá to důvod'], 1, 'Citrát váže kalcium.'),
        Q('Krvácení zastaveno. Co s protokolem?', ['Nechat běžet', 'Zrušit', 'Zdvojnásobit', 'Nic'], 1, 'Aby se krev neplýtvala.'),
      ],
    }),

    LX('n3-laparotomie', 'Úrazová laparotomie', 14, 'Otevření břicha u krvácejícího pacienta krok za krokem.', {
      intro: 'Úrazová laparotomie je otevření břicha dlouhým řezem, aby chirurg našel a zastavil krvácení a znečištění. Postup je vždy stejný a systematický, aby se nic nepřehlédlo.',
      vyklad: `### Kdy

- **Nestabilní pacient s krví v břiše** (pozitivní FAST).
- **Dráždění pobřišnice** po úrazu.
- **Vyhřezlé orgány** nebo zabodnutý předmět.
- **Střelné poranění břicha** – většinou (zasáhne orgány ve velké většině případů).
- Bodné rány u stabilního pacienta bez dráždění: CT, sledování nebo laparoskopie.

### Příprava

Celé tělo od brady po kolena dezinfikovat a zarouškovat (možnost rozšíření na hrudník a odběru žíly z nohy), krev připravená, protokol masivní transfuze, antibiotika, zahřívání. Domluva s anesteziologií.

### Postup

1. **Řez ve střední čáře** od mečovitého výběžku hrudní kosti po stydkou kost.
2. **Odsát a vybrat krev a sraženiny.**
3. **Tamponáda všech čtyř kvadrantů** rouškami (pod játra, nad játra, kolem sleziny, do pánve) – dočasně zastaví krvácení a dá anesteziologii čas doplnit objem.
4. **Postupně roušky vyjímat** – začni tam, kde nejméně krvácí, ke krvácejícímu místu nakonec.
5. **Zastavit krvácení** – slezina, játra, cévy (viz další lekce).
6. **Zastavit znečištění** – poranění střeva dočasně uzavřít svorkou nebo staplerem.
7. **Systematická kontrola** celého břicha: žaludek (přední i zadní stěna), celé tenké střevo **od začátku po konec**, tlusté střevo, játra, žlučník, slezina, slinivka, ledviny, měchýř, bránice. U střelné rány musí mít každý vstupní otvor na střevě i výstupní – sudý počet otvorů.
8. Výplach, uzavření (nebo dočasné uzavření u damage control).

### Hematomy za pobřišnicí

- **Střed (zóna 1)** – kolem aorty a duté žíly: **vždy otevřít** a ošetřit (velké cévy, slinivka, dvanáctník).
- **Strana (zóna 2)** – kolem ledvin: u penetrujícího úrazu nebo rostoucího hematomu otevřít, u tupého a stabilního nechat.
- **Pánev (zóna 3)** – u **tupého** úrazu **neotevírat** (krvácení ze zlomené pánve se tím zhorší) – pánevní tamponáda mimo pobřišnici, zevní fixace pánve, angiografie s embolizací. U penetrujícího otevřít.`,
      blocks: [
        S('Laparotomie', ['Řez ve střední čáře.', 'Odsát krev.', 'Tamponáda 4 kvadrantů.', 'Postupně vyjímat roušky.', 'Zastavit krvácení.', 'Zastavit znečištění.', 'Systematicky celé břicho.', 'Uzavřít / dočasně.']),
        T(['Hematom za pobřišnicí', 'Postup'], [['Zóna 1 (střed)', 'Vždy otevřít'], ['Zóna 2 (ledviny)', 'Penetrující / rostoucí → otevřít'], ['Zóna 3 (pánev), tupý úraz', 'Neotevírat – pánevní tamponáda, fixace, angiografie']]),
      ],
      quiz: [
        Q('Co uděláš hned po otevření břicha plného krve?', ['Hledáš jednotlivé cévy naslepo', 'Tamponáda všech čtyř kvadrantů rouškami', 'Zavřeš břicho', 'Čekáš'], 1, 'Dočasně zastaví krvácení.'),
        Q('Pánevní hematom po pádu z výšky (tupý úraz). Otevřít?', ['Ano, vždy', 'Ne – pánevní tamponáda, fixace, angiografie', 'Ano, a vyčistit', 'Jen u žen'], 1, 'Otevření zhorší krvácení.'),
        Q('Proč se kontroluje celé tenké střevo od začátku po konec?', ['Pro statistiku', 'Aby se nepřehlédl žádný otvor', 'Kvůli délce operace', 'Nemá to význam'], 1, 'Přehlédnutý otvor = peritonitida.'),
      ],
    }),

    LX('n3-slezina-jatra', 'Poranění sleziny a jater', 14, 'Kdy sledovat, kdy embolizovat a kdy operovat.', {
      intro: 'Slezina a játra jsou nejčastěji poraněné orgány břicha. Obě hodně krvácejí. U stabilních pacientů se často operovat nemusí – u nestabilních rozhoduje rychlost.',
      vyklad: `### Slezina

Pod levými žebry, často poraněná po pádu nebo nárazu, se zlomenými žebry vlevo. Bolest vlevo nahoře, někdy do levého ramene.

- **Stabilní pacient**: CT. Většina poranění se zhojí **bez operace** – klid, sledování hemoglobinu a stavu na JIP. Krvácející céva na CT (únik kontrastu) → **angiografie s embolizací** (ucpání cévy katetrem).
- **Nestabilní**: **splenektomie**.

**Splenektomie:**
1. Laparotomie, tamponáda.
2. **Uvolnit slezinu** z jejích vazů (přetnout vazy k bránici a ledvině) a vytáhnout ji dopředu do rány.
3. **Svorky na stopku** (tepnu a žílu) – pozor na **ocas slinivky**, který k ní přiléhá.
4. Podvázat tepnu a žílu zvlášť, slezinu odstranit.
5. Kontrola krvácení, drén do lůžka.

**Po splenektomii**: vyšší riziko těžkých infekcí po celý život → **očkování** (pneumokok, meningokok, Haemophilus) za 2 týdny po operaci, poučení pacienta, že horečka znamená lékaře hned.

### Játra

Velký orgán vpravo nahoře, krvácí hodně a těžko se šije.

- **Stabilní pacient**: většina poranění **bez operace**, embolizace při úniku kontrastu.
- **Nestabilní – postup na sále:**
  1. **Stlačit** – ruce, pak **tamponáda** rouškami nad a pod játra (stlačit játra k sobě). Většina krvácení se zastaví.
  2. **Pringleův manévr** – svorka na **jaterní stopku** (vaz s tepnou, vrátnicovou žílou a žlučovodem). Pokud krvácení ustane, jde z jaterních cév; pokud ne, krvácí zezadu z jaterních žil nebo duté žíly. Svorku lze držet asi do 60 minut.
  3. Šití, koagulace, podvázání viditelných cév v ráně, hemostatické materiály.
  4. Velké resekce v úrazu **ne** – vysoká úmrtnost.
  5. **Krvácení za játry** (dutá žíla) – extrémně nebezpečné: **tamponáda a damage control**, ne pokus o opravu.

**Po operaci**: únik žluči (žluč v drénu), absces, opakované krvácení. Kontrolní CT, drenáž.`,
      blocks: [
        T(['Pacient', 'Slezina', 'Játra'], [['Stabilní', 'CT, sledování, embolizace při úniku', 'CT, sledování, embolizace'], ['Nestabilní', 'Splenektomie', 'Tamponáda, Pringle, šití; damage control']]),
        B('tip', 'Po splenektomii', 'Očkování (pneumokok, meningokok, Haemophilus) a poučení o horečce.'),
      ],
      quiz: [
        Q('Stabilní pacient s poraněnou slezinou a únikem kontrastu na CT. Postup?', ['Hned splenektomie', 'Angiografie s embolizací', 'Domů', 'Nic'], 1, 'Zachová slezinu.'),
        Q('Co je Pringleův manévr?', ['Šití sleziny', 'Svorka na jaterní stopku', 'Drén do hrudníku', 'Podvaz aorty'], 1, 'Zastaví přítok do jater.'),
        Q('Co pacient potřebuje po splenektomii?', ['Nic', 'Očkování a poučení o riziku infekcí', 'Dietu', 'Sádru'], 1, 'Doživotní riziko.'),
      ],
    }),

    LX('n3-strevo-ledviny', 'Poranění střeva, ledvin a močového měchýře', 14, 'Šít, vyříznout, nebo vyvést? A co s ledvinou.', {
      intro: 'Poraněné střevo znečistí břicho, poraněná ledvina krvácí, protržený močový měchýř unikne močí do břicha. Každý orgán má jasná pravidla, kdy šít a kdy postupovat jinak.',
      vyklad: `### Tenké střevo

- Malý otvor (méně než polovina obvodu): **zašít příčně** (podélné šití by střevo zúžilo).
- Velký otvor, více otvorů blízko sebe, poškozené prokrvení: **vyříznout úsek** a spojit konce (anastomóza).
- U damage control: konce uzavřít staplerem, spojit až při návratu na sál.

### Tlusté střevo

Obsahuje mnoho bakterií, únik je nebezpečnější.
- Stabilní pacient, malé znečištění: zašít nebo vyříznout a spojit.
- **Nestabilní, velké znečištění, mnoho transfuzí, pozdní operace**: vyříznout a **vyvést střevo na břicho (stomie)** – bezpečnější než spojení, které by mohlo prosakovat. Spojení se udělá za několik měsíců.
- Antibiotika proti střevním bakteriím.

### Žaludek a dvanáctník

Žaludek se dobře hojí, šije se ve dvou vrstvách (a kontroluje se i zadní stěna). Dvanáctník a slinivka jsou složité – drenáž a zkušený chirurg.

### Ledviny

Krev v moči po úrazu → CT s kontrastem.
- **Většina poranění se léčí bez operace** (i dost rozsáhlá), embolizace při krvácení.
- **Operace**: nestabilní pacient s krvácením z ledviny, rozbitá ledvina, poranění cév ledviny.
- **Než odstraníš ledvinu (nefrektomie), ověř, že má pacient druhou!** Pohmat druhé ledviny na sále nebo předchozí CT.
- Hematom kolem ledviny při tupém úrazu u stabilního pacienta neotevírat.

### Močový měchýř

- **Ruptura do břicha** (moč v dutině břišní – po nárazu na plný měchýř): **zašít operačně** ve dvou vrstvách, katetr.
- **Ruptura mimo břicho** (u zlomenin pánve): obvykle stačí **močový katetr 10–14 dní**.
- Diagnóza: CT cystografie (kontrast do měchýře).

### Močová trubice

**Krev v ústí močové trubice**, hematom na hrázi, vysoko položená prostata, zlomenina pánve → podezření na poranění trubice. **Nezavádět katetr naslepo** – urolog, zobrazení, případně katetr nad stydkou kostí.`,
      blocks: [
        T(['Orgán', 'Pravidlo'], [['Tenké střevo, malý otvor', 'Zašít příčně'], ['Tenké střevo, velké poškození', 'Vyříznout a spojit'], ['Tlusté střevo, nestabilní', 'Vyříznout a stomie'], ['Ledvina', 'Většinou bez operace; před nefrektomií ověřit druhou ledvinu'], ['Měchýř do břicha', 'Zašít'], ['Měchýř mimo břicho', 'Katetr 10–14 dní'], ['Krev v ústí uretry', 'Nezavádět katetr naslepo']]),
      ],
      quiz: [
        Q('Malý otvor v tenkém střevě. Jak šít?', ['Podélně', 'Příčně', 'Vůbec', 'Lepidlem'], 1, 'Aby se nezúžilo.'),
        Q('Co musíš ověřit před odstraněním poraněné ledviny?', ['Krevní skupinu', 'Že pacient má druhou funkční ledvinu', 'Tlak v oku', 'Nic'], 1, 'Jinak skončí na dialýze.'),
        Q('Krev v ústí močové trubice po zlomenině pánve. Zavedeš katetr?', ['Ano, silou', 'Ne naslepo – podezření na poranění trubice, urolog', 'Ano, dva', 'Ano, nejmenší'], 1, 'Mohl bys poranění zhoršit.'),
      ],
    }),
  ],
};

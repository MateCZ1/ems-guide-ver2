import { T, S, B, Q, D, LX } from '../_h.js';

export default {
  id: 'n2-urazy', title: 'Úrazy a komplikace', summary: 'Bodná a střelná poranění končetin, zlomeniny, hrudní drén, poranění obličeje a oka, komplikace po operacích.',
  lessons: [
    LX('n2-koncetiny', 'Bodná a střelná poranění končetin', 14, 'Cévy, nervy, projektil a kompartment syndrom.', {
      intro: 'Poranění končetin nožem nebo střelou je v naší nemocnici časté. Rozhoduje, jestli je zasažená velká céva – a co se stane s končetinou v dalších hodinách.',
      vyklad: `### První otázka: céva

**Jisté známky poranění tepny** → **na sál bez dalšího vyšetření**:
- pulzující krvácení,
- rostoucí krevní výron (hematom),
- chybějící pulz pod poraněním,
- vír nebo šelest nad ránou.

**Nejisté známky** (slabší pulz, malý stabilní hematom, poranění nervu vedle cévy, rána v blízkosti velké cévy) → změřit **index kotník/paže** (tlak na kotníku dělený tlakem na paži; pod 0,9 je podezřelý) a **CT angiografie**.

### Nervy a šlachy

Před znecitlivěním zkontroluj citlivost a hybnost pod ranou. Poraněný nerv a šlacha se šijí, obvykle na sále.

### Střelné rány

- Energie střely ničí tkáň i mimo samotný kanál. Rána je **znečištěná**: pečlivý **výplach** a odstranění odumřelé tkáně (debridement).
- Rány po střelách se **primárně nešijí** – nechávají se otevřené nebo se uzavírají odloženě za 3–5 dní.
- **Antibiotikum** (cefazolin 2 g i.v.) a **tetanus**.
- **RTG ve dvou rovinách** – zlomenina, poloha projektilu.

### Odstranění projektilu

Projektil se **nemusí vyjímat vždy** – hledání hluboko v tkáních může napáchat víc škody než projektil sám. Vyjímá se, když:
- je **povrchový** a hmatný (místní znecitlivění, polní blok, malý řez nad ním),
- je **v kloubu** (olovo poškozuje chrupavku a otravuje),
- **tlačí na nerv nebo cévu**,
- je **zdrojem infekce** nebo bolesti.

Hluboké projektily u stabilního pacienta se nechávají, nebo se vyjímají plánovaně na sále pod RTG kontrolou.

### Kompartment syndrom

Svaly v končetině jsou uzavřeny v pevných obalech. Otok po úrazu, zlomenině, obnovení průtoku po poranění cévy nebo těsné sádře zvýší tlak tak, že sval přestane dostávat krev.

Nejdřív: **bolest neúměrná úrazu**, **bolest při pasivním natažení prstů**, napjatá končetina. Pozdě: brnění, ochrnutí, bledost, chybějící pulz – to už je sval odumřelý.

Léčba: povolit sádru a obvazy, končetinu do výše srdce, a pokud trvá – **fasciotomie** (rozříznutí svalových obalů dlouhými řezy, rány zůstanou otevřené). Je to akutní výkon.`,
      blocks: [
        T(['Známky', 'Postup'], [['Pulzující krvácení, rostoucí hematom, chybí pulz, vír', 'Na sál'], ['Slabší pulz, rána u cévy, index kotník/paže pod 0,9', 'CT angiografie'], ['Bez známek', 'Ošetření rány, sledování']]),
        B('danger', 'Kompartment syndrom', 'Bolest neúměrná úrazu a při pasivním natažení prstů = zkontroluj hned, fasciotomie se nesmí zpozdit.'),
      ],
      quiz: [
        Q('Střelná rána stehna, rostoucí hematom a chybí pulz na noze. Postup?', ['CT a čekat', 'Na sál – jisté známky poranění tepny', 'Obvaz a domů', 'Odstranit projektil v ambulanci'], 1, 'Jisté známky = operace.'),
        Q('Hluboko uložený projektil u stabilního pacienta bez komplikací:', ['Vždy hned vyjmout', 'Lze ponechat nebo vyjmout plánovaně', 'Vyjmout bez znecitlivění', 'Amputovat'], 1, 'Hledání může uškodit víc.'),
        Q('Bolest při pasivním natažení prstů a napjaté lýtko po zlomenině. Na co myslíš?', ['Křeč', 'Kompartment syndrom', 'Trombóza', 'Normální stav'], 1, 'Fasciotomie.'),
      ],
    }),

    LX('n2-zlomeniny', 'Zlomeniny a vykloubení', 14, 'Vyšetření, repozice, znehybnění, otevřené zlomeniny.', {
      intro: 'Zlomenina je přerušení kosti. Kromě kosti vždy kontroluj, co je kolem – cévy, nervy a kůži. Otevřená zlomenina a zlomenina s poraněnou cévou jsou akutní stavy.',
      vyklad: `### Vyšetření

- **Pohled**: deformita, otok, rána (otevřená zlomenina?), barva.
- **Prokrvení a nervy pod zlomeninou**: pulz, návrat kapilár, citlivost a hybnost. **Před i po každé manipulaci.**
- **RTG ve dvou rovinách** a se zachycením **kloubu nad i pod** zlomeninou.

### Repozice (srovnání)

Posunutou zlomeninu nebo vykloubení srovnej co nejdřív – zvlášť **když chybí pulz** pod ní (tah a protitah obnoví průtok). Znecitlivění: blok hematomu, analgezie, u velkých kloubů (rameno, kyčel) domluva s anesteziologií na krátké sedaci. Po repozici **znovu pulz a nervy** a kontrolní RTG.

- **Vykloubené rameno**: nejčastěji dopředu, pacient drží ruku u těla; repozice tahem a vytočením (několik technik), před ní zkontroluj citlivost na zevní straně ramene (nerv).
- **Distální předloktí**: blok hematomu, tah, srovnání, sádrová dlaha.

### Znehybnění

**Sádrová dlaha** (ne celá sádra – otok by ji udělal škrtidlem) přes kloub nad a pod. Poučení: končetinu zvednout, hýbat prsty, **přijít hned při zhoršující se bolesti, brnění, modrání prstů** – kompartment syndrom.

### Otevřená zlomenina

Kost je spojená s ránou (i malou). Hrozí infekce kosti.
1. **Antibiotikum do 1 hodiny** (cefazolin 2 g; u velkého znečištění navíc gentamicin).
2. **Tetanus.**
3. Odstranit hrubé nečistoty, fotografovat, **sterilní krytí**, dlaha.
4. **Operační vyčištění** (debridement) a stabilizace kosti **do 24 hodin**.

### Specifické zlomeniny

- **Krček stehenní kosti u seniorů** – zkrácená a vytočená noha. Operace do 48 hodin snižuje úmrtnost. Pozor na dehydrataci, bolest (blok nervu – anesteziologie), delirium.
- **Stehenní kost** – velká ztráta krve (až 1–1,5 litru), trakční dlaha.
- **Pánev** – ztráta krve až několik litrů. Nestabilní pacient: **pánevní pás** přes velké trochantery, krev, sál nebo angiografie. Pozor na krev v ústí močové trubice – poranění, nezavádět katetr.`,
      blocks: [
        S('Zlomenina', ['Pulz, kapiláry, citlivost, hybnost.', 'RTG 2 roviny, kloub nad i pod.', 'Repozice (chybí pulz → hned).', 'Znovu pulz a nervy.', 'Dlaha, poučení.']),
        T(['Zlomenina', 'Pozor'], [['Otevřená', 'Antibiotika do 1 h, debridement do 24 h'], ['Krček u seniora', 'Operace do 48 h'], ['Stehenní kost', 'Ztráta 1–1,5 l krve'], ['Pánev', 'Pánevní pás, masivní krvácení']]),
      ],
      quiz: [
        Q('Otevřená zlomenina bérce. Kdy antibiotika?', ['Do 1 hodiny', 'Druhý den', 'Až při horečce', 'Nikdy'], 0, 'Prevence infekce kosti.'),
        Q('Posunutá zlomenina u lokte a chybí pulz na zápěstí. Co uděláš?', ['Pošleš na RTG a čekáš', 'Co nejdřív repozice tahem a znovu kontrola pulzu', 'Nic', 'Obklad'], 1, 'Obnovit průtok.'),
        Q('Proč se na čerstvou zlomeninu dává sádrová dlaha, ne celá sádra?', ['Je levnější', 'Otok by z celé sádry udělal škrtidlo', 'Je lehčí', 'Kvůli barvě'], 1, 'Riziko kompartment syndromu.'),
      ],
    }),

    LX('n2-dren', 'Hrudní drén', 14, 'Pneumotorax a krev v hrudníku – zavedení drénu krok za krokem.', {
      intro: 'Hrudní drén je hadička zavedená mezi plíci a hrudní stěnu. Odvádí vzduch nebo krev a umožní plíci znovu se rozvinout. Je to jeden ze základních život zachraňujících výkonů.',
      vyklad: `### Kdy

- **Pneumotorax** – velký, s příznaky, u ventilovaného pacienta, a vždy **po jehlové dekompresi tenzního pneumotoraxu**.
- **Hemotorax** – krev v hrudníku po úrazu.
- Velký výpotek nebo hnis (empyém).

### Kde: trojúhelník bezpečí

**5. mezižebří** (zhruba výška bradavky u mužů), **před střední axilární čárou**, za okrajem velkého prsního svalu, pod podpažní jamkou. Zde nejsou velké cévy ani orgány.

### Postup

1. Souhlas (pokud lze), poloha: paže za hlavou.
2. Sterilní příprava, **místní znecitlivění** kůže, svalů a hlavně **pohrudnice** (bolí nejvíc) – 20 ml 1% lidokainu.
3. **Řez 2–3 cm** podél žebra.
4. Tupá preparace nůžkami nebo peánem **po horním okraji žebra** – pod spodním okrajem každého žebra běží tepna, žíla a nerv.
5. Proniknout pohrudnicí (ucítíš „prasknutí“, vyjde vzduch nebo krev).
6. **Prstem** ověř, že jsi v hrudníku a plíce není přirostlá.
7. Zavést drén (na krev **28–32 Fr**, na vzduch stačí menší) **nahoru a dozadu**, všechny otvory uvnitř hrudníku.
8. Připojit na **podvodní sací systém** – při dýchání v něm hladina kolísá, vzduch probublává.
9. **Přišít a zajistit**, krytí, **kontrolní RTG**.

### Kdy na sál (torakotomie)

- Při zavedení odteče **více než 1500 ml krve**, nebo
- teče **více než 200 ml za hodinu** 2–4 hodiny, nebo
- pacient je přes transfuze nestabilní.

To je masivní krvácení v hrudníku – operace (Nemocnice III).

### Komplikace

Drén mimo hrudník (v podkoží), poranění plíce, jater nebo sleziny (příliš nízko), krvácení z mezižeberní tepny, infekce, ucpání drénu sraženinou. **Velký trvalý únik vzduchu** může znamenat poranění průdušky.

### Odstranění

Když plíce je rozvinutá, neuniká vzduch a odvod je malý (pod 200 ml/den): na konci výdechu nebo při zadržení dechu drén rychle vytáhnout a stáhnout připravený steh.`,
      blocks: [
        S('Hrudní drén', ['5. mezižebří před střední axilární čárou.', 'Znecitlivit včetně pohrudnice.', 'Řez 2–3 cm.', 'Tupě po horním okraji žebra.', 'Prst – ověřit hrudník.', 'Drén nahoru a dozadu.', 'Podvodní systém, přišít, RTG.']),
        B('danger', 'Masivní hemotorax', 'Nad 1500 ml při zavedení nebo nad 200 ml/h 2–4 hodiny = torakotomie.'),
      ],
      quiz: [
        Q('Proč se preparuje po horním okraji žebra?', ['Je to snazší', 'Pod spodním okrajem běží tepna, žíla a nerv', 'Kvůli plíci', 'Nemá to důvod'], 1, 'Prevence krvácení.'),
        Q('Při zavedení drénu odteče 1800 ml krve. Postup?', ['Uzavřít drén a čekat', 'Masivní hemotorax – torakotomie', 'Odstranit drén', 'Nic'], 1, 'Krvácení v hrudníku.'),
        Q('Kde je trojúhelník bezpečí?', ['2. mezižebří vpředu', '5. mezižebří před střední axilární čárou', 'Pod lopatkou', 'V podbřišku'], 1, 'Bez velkých struktur.'),
      ],
    }),

    LX('n2-oblicej', 'Poranění obličeje a oka', 12, 'Rány v obličeji, zlomenina nosu, chemické a pronikající poranění oka.', {
      intro: 'Obličej je dobře prokrvený: rány hodně krvácejí, ale dobře se hojí. Oko je naopak křehké – špatný první zásah může připravit pacienta o zrak.',
      vyklad: `### Rány v obličeji

- Šijí se **až 24 hodin** od úrazu (dobré prokrvení).
- Pečlivý výplach, ale okraje **nevyřezávej** víc, než je nutné – kůže v obličeji je vzácná.
- Vrstvy: sval (vstřebatelné), kůže tenkým vláknem **5-0 až 6-0**.
- **Ret**: první steh přesně na hranici červeně rtu – posun o milimetr je vidět celý život.
- **Obočí neholit** – nemusí dorůst a slouží jako vodítko.
- **Víčko, slzné cesty, ušní chrupavka** – složitější, konzultace specialisty.
- Stehy ven za **5 dní**.

### Zlomenina nosu

Deformita, otok, krvácení. RTG obvykle není nutné. **Prohlédni přepážku**: modrofialová vyklenutá bulka je **hematom přepážky** – nutno hned naříznout a vypustit, jinak chrupavka odumře (propadlý nos). Srovnání posunutého nosu do 7–10 dní, až splaskne otok.

### Zlomenina očnice a čelisti

Dvojité vidění, omezený pohled nahoru, necitlivá tvář → zlomenina spodiny očnice. Porucha skusu, bolest, krvácení z dásně → zlomenina čelisti. CT, specialista. Pozor na dýchací cesty u rozsáhlých zlomenin obličeje.

### Oko

- **Poleptání chemikálií** (hlavně zásady – louhy): **okamžitě vyplachovat** velkým množstvím tekutiny **aspoň 30 minut** (i před vyšetřením), znecitlivující kapky pomohou otevřít oko. Kontrola pH proužkem, cíl 7–7,5.
- **Pronikající poranění oka** (deformovaná zornice, vytékající obsah, cizí těleso v oku): **nic nevytahovat, netlačit**, chránit tuhým krytem (ne obvazem s tlakem), nic do oka, lék proti zvracení (zvracení zvyšuje tlak v oku), antibiotikum, tetanus, oční lékař.
- **Krev v přední komoře** (hladinka krve za rohovkou): poloha se zvednutou hlavou, klid, oční lékař.
- **Retrobulbární hematom** po úrazu: vystouplé tvrdé oko, ztráta zraku, nereagující zornice → **ohrožení zraku během desítek minut**; uvolnění řezem v zevním koutku oka (kantotomie) dělá zkušený lékař, okamžitě.`,
      blocks: [
        B('danger', 'Poleptání oka', 'Vyplachovat okamžitě a aspoň 30 minut – každá vteřina rozhoduje.'),
        B('danger', 'Pronikající poranění', 'Nic nevytahovat, netlačit, tuhý kryt, lék proti zvracení.'),
        B('tip', 'Ret', 'První steh na hranici červeně rtu.'),
      ],
      quiz: [
        Q('Poleptání oka louhem. První krok?', ['Vyšetření zrakové ostrosti', 'Okamžitý výplach aspoň 30 minut', 'Obvaz', 'Čekat na očního lékaře'], 1, 'Výplach hned.'),
        Q('Po zlomenině nosu vidíš fialovou bulku na přepážce. Co to je?', ['Polyp', 'Hematom přepážky – vypustit', 'Normál', 'Nádor'], 1, 'Jinak odumře chrupavka.'),
        Q('V oku trčí kovová tříska, zornice je deformovaná. Postup?', ['Vytáhnout pinzetou', 'Nevytahovat, tuhý kryt, lék proti zvracení, oční lékař', 'Promnout oko', 'Kapky a domů'], 1, 'Pronikající poranění.'),
      ],
    }),

    LX('n2-komplikace', 'Komplikace po operacích – řešení', 12, 'Krvácení, únik ze šití, absces, rozpad rány.', {
      intro: 'Poznat komplikaci umí Intern Doctor. Resident ji musí umět vyřešit: rozhodnout, jestli stačí léky, drenáž, nebo je nutné se vrátit na sál.',
      vyklad: `### Krvácení po operaci

Rychlý tep, klesající tlak, hodně krve v drénu, klesající hemoglobin, rostoucí břicho nebo hematom.
- Zvrátit ředění krve, krev a plazma, upravit srážení.
- **Nestabilní pacient nebo pokračující krvácení → zpět na sál** (revize). Nečekej, až dostane deset transfuzí.
- Stabilní, krvácení se zastavuje → sledovat, hemoglobin opakovaně.

### Únik ze střevního šití (anastomózy)

Obvykle **3.–7. den**: horečka, rostoucí bolest, rychlý tep, zmatenost, střevní obsah nebo hnis v drénu, vysoké CRP. CT s kontrastem.
- Malý ohraničený únik u stabilního pacienta: antibiotika, **drenáž pod CT**.
- **Zánět celé pobřišnice nebo sepse: na sál** – výplach, často vyvedení střeva ven (stomie) místo nového šití.

### Absces v břiše

Horečka 5.–10. den, bolest, CT ukáže ohraničenou tekutinu. **Drenáž pod CT nebo ultrazvukem** a antibiotika; operace jen když drenáž nejde.

### Infekce a rozpad rány

- **Infekce rány**: otevřít, vypustit, výplach, převazy, antibiotika jen při celulitidě nebo sepsi.
- **Rozpad rány (dehiscence)** – kolem 5.–8. dne, často nejdřív **růžová vodnatá sekrece** z rány. Při úplném rozpadu se střeva mohou vyhřeznout: **přikrýt sterilními vlhkými rouškami** a **na sál** k opětovnému uzavření.

### Ostatní

- **Ileus po operaci** – trvá-li déle než 3–5 dní, hledej příčinu (absces, únik, nízký draslík, opioidy).
- **Plicní embolie, zápal plic, selhání ledvin, delirium** – viz interní lekce.
- **Retence moči** – katetr.

### Pravidlo

Když se pacient po operaci **nelepší tak, jak by měl**, má komplikaci, dokud se neprokáže opak. Vrátit se na sál včas je bezpečnější než pozdě.`,
      blocks: [
        T(['Komplikace', 'Kdy', 'Řešení'], [['Krvácení', 'Hodiny – 1. den', 'Nestabilní → revize na sále'], ['Únik ze šití', '3.–7. den', 'Ohraničený → drenáž; peritonitida → sál'], ['Absces', '5.–10. den', 'Drenáž pod CT/UZ'], ['Rozpad rány', '5.–8. den', 'Vlhké sterilní krytí → sál']]),
      ],
      quiz: [
        Q('Den po operaci tep 125, TK 85/50, drén plný krve přes 2 transfuze. Co uděláš?', ['Další transfuze a čekat do rána', 'Zpět na sál – revize', 'Odstranit drén', 'Nic'], 1, 'Pokračující krvácení u nestabilního.'),
        Q('Ohraničený absces v břiše 7. den, pacient stabilní. Léčba?', ['Velká operace hned', 'Drenáž pod CT a antibiotika', 'Nic', 'Jen paracetamol'], 1, 'Méně invazivní.'),
        Q('Z rány teče růžová vodnatá tekutina 6. den. Na co myslíš?', ['Normál', 'Začínající rozpad rány', 'Alergie', 'Pocení'], 1, 'Varovný znak dehiscence.'),
      ],
    }),
  ],
};

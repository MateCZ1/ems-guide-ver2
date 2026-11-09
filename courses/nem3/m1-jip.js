import { T, S, B, Q, D, CAP, LX } from '../_h.js';

export default {
  id: 'n3-jip', title: 'Intenzivní péče', summary: 'Šoky a vazopresory, selhání dýchání, ultrazvuk u lůžka, zástava v nemocnici, otravy a protijedy, etika a omezení léčby.',
  lessons: [
    LX('n3-soky', 'Šoky a léky na tlak', 14, 'Čtyři typy šoku, noradrenalin a co sledovat.', {
      intro: 'Šok je stav, kdy tkáně nedostávají dost kyslíku. Má čtyři hlavní mechanismy a každý se léčí jinak. Na JIP k tomu přibývají léky, které tlak drží uměle – vazopresory.',
      vyklad: `### Čtyři typy

- **Hypovolemický** – málo krve nebo tekutin (krvácení, zvracení, popáleniny). Kůže studená, krční žíly prázdné. Léčba: zastavit ztráty, krev a tekutiny.
- **Distribuční** – cévy se roztáhnou (sepse, anafylaxe, poranění míchy). Kůže zpočátku teplá. Léčba: tekutiny, **noradrenalin**, u anafylaxe adrenalin, léčba příčiny.
- **Kardiogenní** – srdce nepumpuje (infarkt, selhání, arytmie). Studená kůže, plné krční žíly, městnání v plicích. Léčba: **dobutamin** (posílí stah), noradrenalin při nízkém tlaku, otevření tepny, opatrně s tekutinami.
- **Obstrukční** – něco brání toku krve: **tenzní pneumotorax, tamponáda srdce, masivní plicní embolie**. Léčba: odstranit překážku (dekomprese, punkce osrdečníku, trombolýza).

Ultrazvuk u lůžka (další lekce) typ často odhalí během minut.

### Cíle

**Střední arteriální tlak (MAP) aspoň 65 mmHg** (u poranění hlavy vyšší), **laktát klesá**, moč aspoň 0,5 ml/kg/h, zlepšuje se vědomí a prokrvení kůže.

### Vazopresory a inotropika

- **Noradrenalin** – první volba u většiny šoků (sepse, vazodilatace). 0,05–0,5 µg/kg/min (i výš), **nejlépe do centrální žíly**; krátkodobě lze do velké periferní žíly s častou kontrolou místa (únik poškozuje tkáň).
- **Adrenalin** – anafylaxe, druhá linie v septickém šoku, kardiogenní šok.
- **Vasopresin** – přidává se k noradrenalinu, když dávky stoupají.
- **Dobutamin** – posílí stah srdce, kardiogenní šok (může snížit tlak – často s noradrenalinem).

Vazopresory nenahradí objem: **prázdné cévy nejdřív naplň**, pak stahuj. A vždy měř tlak co nejpřesněji – na JIP **kanylou v tepně**.

### Hodnocení reakce na tekutiny

Než přidáš další litr: zvedni pacientovi nohy (pasivně, vrátí se krev z nohou) – zlepší-li se tlak nebo tep, pomůže i bolus. Na ultrazvuku malá kolabující dolní dutá žíla svědčí pro potřebu tekutin, široká nekolabující a městnání v plicích proti.`,
      blocks: [
        T(['Šok', 'Příklady', 'Léčba'], [['Hypovolemický', 'Krvácení, ztráty tekutin', 'Zastavit ztráty, krev, tekutiny'], ['Distribuční', 'Sepse, anafylaxe, mícha', 'Tekutiny + noradrenalin (anafylaxe adrenalin)'], ['Kardiogenní', 'Infarkt, selhání', 'Dobutamin ± noradrenalin, otevřít tepnu'], ['Obstrukční', 'Tenzní PNO, tamponáda, embolie', 'Odstranit překážku']]),
        D([
          ['Noradrenalin', '0,05–0,5 µg/kg/min', 'První volba; centrální žíla'],
          ['Adrenalin', '0,05–0,5 µg/kg/min', 'Anafylaxe, 2. linie'],
          ['Vasopresin', '0,03 j/min', 'Přidat k noradrenalinu'],
          ['Dobutamin', '2–20 µg/kg/min', 'Kardiogenní šok'],
        ], 'Vazopresory a inotropika (infuze)'),
      ],
      quiz: [
        Q('Cílový střední arteriální tlak u většiny šoků?', ['40 mmHg', 'Aspoň 65 mmHg', '120 mmHg', '200 mmHg'], 1, 'MAP ≥ 65.'),
        Q('Šok s plnými krčními žilami a tichým dýcháním vlevo po úrazu hrudníku. Typ a léčba?', ['Hypovolemický – tekutiny', 'Obstrukční (tenzní pneumotorax) – dekomprese', 'Distribuční – noradrenalin', 'Kardiogenní – dobutamin'], 1, 'Odstranit překážku.'),
        Q('První volba vazopresoru v septickém šoku?', ['Dobutamin', 'Noradrenalin', 'Atropin', 'Furosemid'], 1, 'Po naplnění objemu.'),
      ],
    }),

    LX('n3-dychani', 'Selhání dýchání', 12, 'Kyslík, high-flow, neinvazivní ventilace a kdy volat anesteziologii.', {
      intro: 'Selhání dýchání znamená, že plíce nestíhají okysličit krev, nebo vyvětrat oxid uhličitý. Lékař oddělení musí poznat, který typ to je, nasadit správnou podporu a včas zavolat anesteziologii k zajištění dýchacích cest.',
      vyklad: `### Dva typy

- **Typ 1 – málo kyslíku** (pO₂ pod 8 kPa, CO₂ normální nebo nízké): zápal plic, plicní edém, embolie, ARDS. Problém je výměna plynů.
- **Typ 2 – vysoké CO₂** (pCO₂ nad 6,5 kPa, často i nízký kyslík): pacient málo dýchá – únava, CHOPN, útlum po lécích, slabost svalů, poranění hrudníku.

### Stupně podpory

1. **Kyslík** nosní kanylou nebo maskou – podle cílové saturace (94–98 %, u CHOPN 88–92 %).
2. **Vysokoprůtoková nosní kanyla (high-flow)** – ohřátý zvlhčený kyslík až 60 l/min, přesná koncentrace, mírný přetlak. Dobře snášená, u typu 1.
3. **Neinvazivní ventilace (NIV)** – těsná maska s přetlakem:
   - **CPAP** (stálý přetlak) – plicní edém, otevírá sklípky.
   - **BiPAP** (dva tlaky – vyšší při nádechu) – **typ 2**, hlavně zhoršení CHOPN s acidózou. Pomáhá vydýchat CO₂.
4. **Intubace a umělá plicní ventilace** – zajišťuje **anesteziologie**.

### Kdy volat anesteziologii

- Pacient se **unavuje**, dýchání se zpomaluje, CO₂ stoupá navzdory NIV.
- **Porucha vědomí** (nechrání dýchací cesty, riziko vdechnutí).
- NIV nesnáší nebo do 1–2 hodin nepomáhá (pH a CO₂ se nezlepšují).
- **Saturace drží nízko** navzdory maximální podpoře.
- Hrozí ucpání dýchacích cest (otok, popálení, krvácení).

Raději dřív – intubace v klidu je bezpečnější než v poslední chvíli.

### ARDS

Akutní plicní selhání po sepsi, aspiraci, úrazu, transfuzích, zánětu slinivky: plíce „bílé“ na RTG, těžká hypoxie, ne z městnání srdce. Léčba na JIP: ventilace šetřící plíce (malé dechové objemy, PEEP), **poloha na břiše**, léčba příčiny. Vedou anesteziologie a JIP; tvoje úloha je ho poznat a pacienta včas přeložit.

### Kapnografie u pacienta na NIV a po sedaci

Rostoucí EtCO₂ a řídnoucí dechy jsou varování dřív, než klesne saturace.`,
      blocks: [
        T(['Typ', 'Krevní plyny', 'Příklady'], [['1 – hypoxemický', 'pO₂ nízký, CO₂ normální/nízký', 'Zápal plic, edém, embolie, ARDS'], ['2 – hyperkapnický', 'pCO₂ vysoký', 'CHOPN, útlum, únava, svaly']]),
        CAP('hypo', 'Hypoventilace: vysoké EtCO₂, pomalé dýchání.'),
        B('danger', 'Volat včas', 'Unavující se pacient, porucha vědomí, NIV bez efektu za 1–2 h → anesteziologie.'),
      ],
      quiz: [
        Q('Zhoršení CHOPN, pH 7,26, pCO₂ 8,5 kPa, pacient při vědomí. Podpora?', ['High-flow 60 l/min', 'BiPAP (neinvazivní ventilace)', 'Jen kyslík maskou 15 l', 'Nic'], 1, 'Typ 2 s acidózou.'),
        Q('Pacient na NIV, za 2 hodiny pH horší a je spavější. Co uděláš?', ['Zvýšíš kyslík a odejdeš', 'Voláš anesteziologii k intubaci', 'Vypneš NIV', 'Dáš sedativum'], 1, 'Selhání NIV.'),
        Q('Kdo u nás zajišťuje intubaci a umělou ventilaci?', ['Intern Doctor', 'Anesteziologie', 'Sestra', 'Chirurg sám'], 1, 'Samostatné oddělení.'),
      ],
    }),

    LX('n3-ultrazvuk', 'Ultrazvuk u lůžka', 14, 'eFAST, srdce, dolní dutá žíla, plíce a žíly nohou.', {
      intro: 'Ultrazvuk u lůžka (POCUS) odpovídá na jednoduché otázky: Je v břiše krev? Je kolem srdce tekutina? Je pneumotorax? Je pacient „prázdný“, nebo přelitý? Odpověď máš za pár minut bez převozu pacienta.',
      vyklad: `### eFAST (úraz)

Hledá **volnou tekutinu** (krev) a **pneumotorax**:
1. **Vpravo nahoře** – mezi játry a ledvinou (nejcitlivější místo).
2. **Vlevo nahoře** – mezi slezinou a ledvinou, a nad slezinou.
3. **Pánev** – za močovým měchýřem (u žen za dělohou).
4. **Srdce** (pod hrudní kostí) – tekutina v osrdečníku.
5. **Plíce vpravo a vlevo** – klouzání pohrudnice.

Krev je **černá** (bez ozvěn). Nestabilní pacient s krví v břiše jde **na sál**.

### Srdce

- **Tamponáda** – tekutina kolem srdce a pravá komora se při plnění zmáčkne.
- **Přetížená pravá komora** (větší než levá) – masivní plicní embolie.
- **Špatně se stahující levá komora** – kardiogenní šok.
- **Malá, hyperdynamická srdce** („stěny se dotýkají“) – málo objemu.
- Při zástavě: **je srdce v pohybu?** Pomáhá rozhodnout o prognóze a odhalí tamponádu.

### Dolní dutá žíla

Pod játry: **úzká a kolabující při nádechu** = pacient pravděpodobně potřebuje tekutiny. **Široká, nekolabující** = plný (nebo tamponáda, embolie, tenzní pneumotorax).

### Plíce

- **Klouzání pohrudnice** a „mořský břeh“ v M-módu = plíce přiléhá. **Chybí klouzání** + „čárový kód“ = pneumotorax (pokud je vidět bod plíce, je to jisté).
- **B-linie** (svislé paprsky jako světlomety) – mnoho na obou stranách = **plicní edém** (voda v plicích). Jednostranně – zápal plic.
- Tekutina nad bránicí – výpotek nebo krev.

### Žíly nohou

**Dvoubodová komprese**: v třísle a v podkolenní jamce sondou zmáčkni žílu. **Nezmáčkne se = trombóza.**

### Pravidlo

Ultrazvuk u lůžka odpovídá na **ano/ne otázky**. Nenahrazuje komplexní vyšetření radiologem. Negativní FAST u stabilního pacienta nevylučuje poranění – CT.`,
      blocks: [
        T(['Otázka', 'Kde', 'Nález'], [['Krev v břiše?', 'Játra–ledvina, slezina–ledvina, pánev', 'Černá tekutina'], ['Tamponáda?', 'Srdce pod hrudní kostí', 'Tekutina, zmáčknutá pravá komora'], ['Pneumotorax?', 'Hrudník vpředu', 'Chybí klouzání, čárový kód'], ['Plný / prázdný?', 'Dolní dutá žíla', 'Úzká kolabující = prázdný'], ['Edém?', 'Plíce', 'Mnoho B-linií oboustranně'], ['Trombóza?', 'Tříslo, podkolenní jamka', 'Žíla se nezmáčkne']]),
      ],
      quiz: [
        Q('Nejcitlivější místo pro krev v břiše na FAST?', ['Nad pupkem', 'Mezi játry a pravou ledvinou', 'Na stehně', 'Na krku'], 1, 'Morisonův prostor.'),
        Q('Chybí klouzání pohrudnice a M-mód ukazuje čárový kód. Nález?', ['Normál', 'Pneumotorax', 'Edém', 'Výpotek'], 1, 'Plíce nepřiléhá.'),
        Q('Úzká dolní dutá žíla kolabující při nádechu u hypotenze:', ['Pacient je přelitý', 'Pravděpodobně potřebuje tekutiny', 'Tamponáda', 'Embolie'], 1, 'Málo objemu.'),
      ],
    }),

    LX('n3-zastava', 'Zástava v nemocnici a péče po ní', 14, 'Vedení resuscitace, vratné příčiny, péče po ROSC a kdy skončit.', {
      intro: 'V nemocnici je zástava často předvídatelná – pacient se hodiny zhoršoval. Když už nastane, vedoucí lékař řídí tým, hledá vratnou příčinu a po návratu oběhu chrání mozek a srdce.',
      vyklad: `### Vedoucí týmu

Vedoucí **nemasíruje ani nedýchá** – stojí tak, aby viděl pacienta i monitor. Přiděluje role (masáž a střídání, dýchací cesty – anesteziologie, monitor a výboje, léky, zápis časů), hlídá **kvalitu masáže** (EtCO₂ nad 10–20 mmHg) a **dvouminutové cykly**. Komunikace v uzavřené smyčce: „Adrenalin 1 mg i.v.“ – „Adrenalin 1 mg podán.“

### Vratné příčiny (4 H a 4 T)

- **Hypoxie** – dýchací cesty, ventilace.
- **Hypovolémie** – krvácení → krev, zastavit.
- **Hypo/hyperkalémie** a jiné metabolické – draslík (kalcium!), cukr, acidóza.
- **Hypotermie** – zahřívat, resuscitovat déle.
- **Tenzní pneumotorax** – dekomprese.
- **Tamponáda** – ultrazvuk, punkce.
- **Toxiny** – protijedy.
- **Trombóza** – infarkt (koronarografie po ROSC), masivní embolie (**trombolýza během resuscitace** a pak pokračovat 60–90 minut).

### Péče po ROSC

- **Dýchání**: saturace 94–98 %, normální CO₂ (EtCO₂ 35–45) – nehyperventilovat.
- **Oběh**: MAP aspoň 65 (lépe 70–80), noradrenalin podle potřeby.
- **12svodové EKG** – elevace ST → okamžitá koronarografie.
- **Teplota**: aktivně bránit horečce (pod 37,5 °C) aspoň 72 hodin.
- Glykémie, ionty, CT hlavy podle situace, JIP.
- **Prognóza mozku** se neurčuje dřív než za 72 hodin.

### Kdy ukončit

Rozhoduje **vedoucí lékař** s týmem: trvající asystolie přes všechny vratné příčiny, dlouhá doba bez oběhu před zahájením, EtCO₂ trvale pod 10 mmHg po 20 minutách kvalitní KPR, závažné nemoci. Delší resuscitace: podchlazení, otravy, mladí pacienti, embolie po trombolýze.

### Nezahajovat resuscitaci

Pokud pacient předem odmítl resuscitaci nebo ji lékařský tým s pacientem/rodinou rozhodl nezahajovat (nemoc v konečném stadiu), musí být rozhodnutí **zapsané v dokumentaci** a známé všem, kdo se o pacienta starají. U nás toto rozhodnutí zapisuje Attending nebo vyšší pozice.`,
      blocks: [
        T(['H', 'T'], [['Hypoxie', 'Tenzní pneumotorax'], ['Hypovolémie', 'Tamponáda'], ['Hypo/hyperkalémie, metabolické', 'Toxiny'], ['Hypotermie', 'Trombóza (srdce, plíce)']], '4 H a 4 T'),
        S('Po ROSC', ['SpO₂ 94–98 %, normální CO₂.', 'MAP ≥ 65.', '12svod – STEMI → koronarografie.', 'Teplota pod 37,5 °C 72 h.', 'Glykémie, ionty, JIP.', 'Prognóza až po 72 h.']),
      ],
      quiz: [
        Q('Co dělá vedoucí resuscitace?', ['Masíruje', 'Řídí tým, hlídá kvalitu a čas, hledá příčinu', 'Zapisuje jen čas', 'Odchází'], 1, 'Nemá ruce na pacientovi.'),
        Q('Masivní plicní embolie během KPR, podána trombolýza. Jak dlouho pokračovat?', ['5 minut', '60–90 minut', 'Ihned ukončit', '10 sekund'], 1, 'Lék potřebuje čas.'),
        Q('Kdy nejdřív hodnotit prognózu mozku po zástavě?', ['Za hodinu', 'Za 72 hodin', 'Hned', 'Za rok'], 1, 'Dřívější hodnocení je nespolehlivé.'),
      ],
    }),

    LX('n3-otravy', 'Otravy a protijedy na JIP', 12, 'Nejdůležitější protijedy a kdy je použít.', {
      intro: 'U většiny otrav je hlavní léčbou podpora životních funkcí. U některých ale existuje protijed, který zachrání život – a musíš ho znát a vědět, kdy ho dát.',
      vyklad: `### Obecný postup

1. ABC, glukóza, EKG (prodloužené QT, rozšířené QRS), krevní plyny s aniontovou mezerou, hladiny (paracetamol, alkohol, salicyláty).
2. **Co, kolik, kdy** – obaly, svědci.
3. Snížit vstřebávání: **aktivní uhlí** do 1 hodiny u pacienta, který chrání dýchací cesty.
4. Protijed, kde existuje.
5. Odstranění: **dialýza** u metanolu, etylenglykolu, lithia, salicylátů.

### Hlavní protijedy

- **Paracetamol** – poškodí játra až za 1–3 dny, zpočátku bez příznaků! Hladina za 4 hodiny od požití a **acetylcystein** (NAC) podle hladiny, při velkém předávkování hned. Režim 150 mg/kg během 1 h, 50 mg/kg během 4 h, 100 mg/kg během 16 h.
- **Opioidy** – naloxon po 0,04–0,4 mg titrovat k dýchání. Působí kratší dobu – infuze nebo opakování.
- **Benzodiazepiny** – flumazenil jen výjimečně (riziko křečí u závislých a smíšených otrav).
- **Metanol, etylenglykol** – vysoká aniontová mezera, poruchy zraku (metanol): **fomepizol** (nebo etanol) a **dialýza**.
- **Betablokátory** – glukagon, vysoké dávky inzulinu s glukózou, kalcium.
- **Blokátory kalciových kanálů** – **kalcium**, vysoké dávky inzulinu, vazopresory.
- **Tricyklická antidepresiva** – široké QRS, arytmie: **bikarbonát sodný** 1–2 mmol/kg i.v.
- **Digoxin** – arytmie, vysoký draslík: protilátky **Fab** proti digoxinu.
- **Organofosfáty** (insekticidy) – slinění, slzení, průjem, úzké zornice, bradykardie: **atropin** ve velkých dávkách až do vysušení sekretů v plicích, oxim.
- **Oxid uhelnatý** – 100% kyslík, hyperbarická komora u těžkých.
- **Kyanid** (požáry) – **hydroxokobalamin** 5 g i.v.
- **Místní anestetika** – 20% tuková emulze.

### Psychiatrie

Po stabilizaci každý pacient po úmyslném předávkování potřebuje **psychiatrické vyšetření** dřív, než odejde.`,
      blocks: [
        T(['Jed', 'Protijed'], [['Paracetamol', 'Acetylcystein'], ['Opioidy', 'Naloxon'], ['Metanol, etylenglykol', 'Fomepizol / etanol + dialýza'], ['Betablokátory', 'Glukagon, inzulin + glukóza'], ['Blokátory Ca kanálů', 'Kalcium, inzulin'], ['Tricyklická antidepresiva', 'Bikarbonát sodný'], ['Digoxin', 'Fab protilátky'], ['Organofosfáty', 'Atropin + oxim'], ['Oxid uhelnatý', '100% O₂, hyperbarie'], ['Kyanid', 'Hydroxokobalamin'], ['Místní anestetika', 'Tuková emulze']], 'Protijedy'),
        B('danger', 'Paracetamol', 'Zpočátku bez příznaků – hladina za 4 hodiny a acetylcystein podle ní.'),
      ],
      quiz: [
        Q('Pacient vypil 20 tablet paracetamolu před 3 hodinami, je bez potíží. Postup?', ['Domů', 'Hladina za 4 h od požití a acetylcystein podle ní', 'Jen uhlí a domů', 'Naloxon'], 1, 'Játra se poškodí později.'),
        Q('Předávkování antidepresivem, QRS 140 ms. Lék?', ['Naloxon', 'Bikarbonát sodný', 'Atropin', 'Flumazenil'], 1, 'Tricyklika.'),
        Q('Hasič po požáru, nízký tlak, laktát 12. Na co myslíš a co podáš?', ['Opioidy – naloxon', 'Kyanid – hydroxokobalamin', 'Alergie – adrenalin', 'Nic'], 1, 'Kouř z požárů obsahuje kyanid.'),
      ],
    }),

    LX('n3-etika', 'Etika, omezení léčby a hromadná neštěstí', 12, 'Kdy léčbu nezačínat nebo omezit a jak třídit, když nestačí kapacita.', {
      intro: 'Ne každá léčba, kterou umíme, pacientovi pomůže. Attending musí umět rozhodnout, kdy léčbu omezit, a vysvětlit to rodině – a při hromadném neštěstí rozhodnout, kdo půjde na sál první.',
      vyklad: `### Omezení léčby

Léčba je **marná**, když nemůže dosáhnout cíle, který by pacient považoval za smysluplný (nevratné selhání orgánů, konečné stadium nemoci). Pak je správné:
- **nezahajovat** další (resuscitaci, umělou ventilaci, dialýzu, operaci),
- **nepokračovat** v léčbě, která jen prodlužuje umírání,
- a přejít na **paliativní péči**: tišení bolesti, dušnosti, úzkosti, důstojnost, přítomnost blízkých.

Omezení léčby **neznamená ukončení péče**.

### Jak rozhodovat

1. **Přání pacienta** – co chtěl, pokud to řekl (dříve vyslovené přání, rozhovor s rodinou o jeho hodnotách).
2. **Odborný názor** – prognóza, co léčba může přinést.
3. **Rozhodnutí týmu** – ne jednotlivce v noci; konzultace se starším lékařem nebo kolegou.
4. **Zápis** – co bylo rozhodnuto, proč, s kým se mluvilo, co se nebude dělat (nezahajovat resuscitaci, neintubovat, nepřekládat na JIP).

**U nás platí**: rozhodnutí o omezení léčby zapisuje **Attending nebo vyšší pozice**.

### Rozhovor s rodinou

Rodina **nerozhoduje** o tom, zda je léčba marná – to je odborný úsudek. Rodina pomáhá zjistit, **co by chtěl pacient**. Neříkej „chcete, abychom přestali?“ – přenášíš na ně vinu. Lépe: „Udělali jsme vše, co mohlo pomoci. Teď se postaráme, aby netrpěl.“

### Hromadné neštěstí v nemocnici

Když přijede víc zraněných, než nemocnice zvládne:
1. **Vyhlásit** stav hromadného neštěstí, svolat personál, uvolnit sály a lůžka (propuštění stabilních, odklad plánovaných operací).
2. **Třídění na příjmu** zkušeným lékařem:
   - **Červená** – ohrožení života, zachranitelný → hned (sál, JIP).
   - **Žlutá** – vážné, ale počká hodiny.
   - **Zelená** – lehká zranění, jinde a později.
   - **Černá/šedá** – zranění neslučitelná se životem při dané kapacitě → paliativní péče.
3. **Pořadí na sál**: nejdřív **krvácení, které nejde zastavit jinak** (břicho, hrudník, pánev) – damage control, krátké výkony. Definitivní operace až později.
4. Třídění se **opakuje** – stav pacientů se mění.
5. Jeden vedoucí, jasná komunikace, záznamy o každém pacientovi.

Cílem je **co nejvíc přeživších**, ne nejlepší péče o jednoho.`,
      blocks: [
        T(['Barva', 'Význam'], [['Červená', 'Život ohrožující, zachranitelné – hned'], ['Žlutá', 'Vážné, počká hodiny'], ['Zelená', 'Lehké'], ['Černá / šedá', 'Neslučitelné se životem při dané kapacitě – paliativní péče']], 'Třídění'),
        B('tip', 'Omezení léčby', 'Neznamená ukončení péče – bolest, dušnost a úzkost léčíme dál.'),
      ],
      quiz: [
        Q('Kdo u nás zapisuje rozhodnutí o omezení léčby?', ['Intern Doctor', 'Attending nebo vyšší pozice', 'Sestra', 'Rodina'], 1, 'Pravidlo nemocnice.'),
        Q('Rozhoduje rodina o tom, zda je léčba marná?', ['Ano, vždy', 'Ne – pomáhá zjistit přání pacienta, marnost je odborný úsudek', 'Ano, hlasováním', 'Rozhoduje soud'], 1, 'Nepřenášet vinu.'),
        Q('Při hromadném neštěstí jde na sál první:', ['Zlomený prst', 'Nezastavitelné krvácení do břicha u zachranitelného pacienta', 'Pacient s lehkými oděrkami', 'Neslučitelná zranění'], 1, 'Červená priorita.'),
      ],
    }),
  ],
};

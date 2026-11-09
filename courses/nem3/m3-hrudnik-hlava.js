import { T, S, B, Q, LX } from '../_h.js';

export default {
  id: 'n3-hrudnik-hlava', title: 'Úrazová chirurgie: hrudník, srdce, cévy, mozek a krk', summary: 'Torakotomie, poranění plic a srdce, velké cévy a amputace, krvácení do mozku a trepanace, poranění krku.',
  lessons: [
    LX('n3-hrudnik', 'Torakotomie a poranění plic', 14, 'Kdy a jak otevřít hrudník.', {
      intro: 'Většina poranění hrudníku se vyřeší hrudním drénem. Torakotomie – otevření hrudníku – je potřeba u masivního krvácení, poranění srdce a velkých cév a jako poslední pokus u zástavy po penetrujícím úrazu.',
      vyklad: `### Kdy na sál

- **Masivní hemotorax**: nad 1500 ml při zavedení drénu, nad 200 ml/h 2–4 hodiny, nestabilita.
- **Tamponáda** srdce po penetrujícím úrazu.
- Velký trvalý únik vzduchu (poranění průdušky).
- Poranění jícnu, velkých cév.

### Torakotomie na příjmu (resuscitační)

Pacient s **penetrujícím úrazem hrudníku** a zástavou, která trvá **krátce** (do asi 15 minut KPR), nebo těsně před zástavou. U tupých úrazů je úspěšnost velmi malá. Cíl: uvolnit tamponádu, zastavit krvácení ze srdce, zaklemovat aortu, aby zbylá krev šla do mozku a srdce.

### Postup (levostranná předozadní torakotomie)

1. Řez ve **4.–5. mezižebří** zleva od hrudní kosti až k podpaží (pod prsní žlázou).
2. Proniknout svaly a mezižebřím po horním okraji žebra, **rozpínač žeber**.
3. Odsunout plíci.
4. **Otevřít osrdečník** podélně **před bráničním nervem** (běží po boku osrdečníku), vybrat sraženiny.
5. Ošetřit ránu srdce (viz další lekce).
6. Masáž srdce oběma rukama, výboj vnitřními lopatkami (malá energie, asi 10–20 J).
7. **Zaklemovat sestupnou aortu** nad bránicí.
8. Rozšíření na pravou stranu přes hrudní kost (clamshell) pro lepší přístup.

### Poranění plic

- Povrchové rány se šijí nebo zastaplují.
- **Průstřel plicí** (kanál skrz tkáň): rozevřít kanál staplerem (traktotomie) a podvázat cévy a průdušky uvnitř – rychlejší a šetrnější než vyříznutí.
- Rozsáhlé vyříznutí plíce v úrazu má vysokou úmrtnost – jen když není jiná možnost.
- **Vzduchová embolie** (vzduch z poraněné plíce do cév, náhlý kolaps) – zasvorkovat plicní stopku.

### Po operaci

Drény, tišení bolesti (bolest omezí dýchání → zápal plic), dechová rehabilitace, kontrola úniku vzduchu.`,
      blocks: [
        S('Resuscitační torakotomie', ['4.–5. mezižebří vlevo.', 'Rozpínač žeber.', 'Osrdečník podélně před bráničním nervem.', 'Ošetřit srdce.', 'Masáž, vnitřní výboj 10–20 J.', 'Zaklemovat aortu.']),
        B('tip', 'Komu', 'Penetrující úraz, krátká doba zástavy. U tupého úrazu je šance velmi malá.'),
      ],
      quiz: [
        Q('Kde se otevírá osrdečník při torakotomii?', ['Napříč přes brániční nerv', 'Podélně před bráničním nervem', 'Zezadu', 'Neotevírá se'], 1, 'Ochrana nervu.'),
        Q('Komu má smysl resuscitační torakotomie?', ['Tupý úraz, 40 min KPR', 'Penetrující úraz hrudníku, krátká zástava', 'Každé zástavě', 'Nikomu'], 1, 'Nejlepší výsledky.'),
        Q('Průstřel plicí s krvácením z kanálu. Rychlý šetrný postup?', ['Odstranit celou plíci', 'Traktotomie – rozevřít kanál a podvázat cévy', 'Nic', 'Drén a čekat týden'], 1, 'Rychlejší než resekce.'),
      ],
    }),

    LX('n3-srdce', 'Poranění srdce a tamponáda', 12, 'Rozpoznat, uvolnit a sešít.', {
      intro: 'Bodná rána do srdce nemusí hned zabít. Krev se hromadí v osrdečníku a stlačuje srdce – tamponáda. Pacient má šanci, pokud se rychle dostane na sál.',
      vyklad: `### Rozpoznání tamponády

Rána mezi bradavkami nebo pod hrudní kostí, **nízký tlak**, **rozšířené krční žíly**, **tlumené ozvy** (Beckova trias – v praxi často neúplná), pokles tlaku při nádechu. **Ultrazvuk**: tekutina kolem srdce, stlačená pravá komora.

### Léčba

- Definitivní léčba je **chirurgická**: torakotomie nebo rozříznutí hrudní kosti (sternotomie), otevření osrdečníku, sešití rány.
- **Punkce osrdečníku** jehlou pod hrudní kostí pod kontrolou ultrazvuku je jen **most** – u úrazu je krev často srážená a jehlou neodteče. Odsátí i malého množství může tlak zlepšit.
- Tekutiny jen opatrně – udrží plnění srdce na chvíli.

### Šití rány srdce

1. Prst na ránu – zastaví krvácení.
2. Větší rána: dočasně **močový katetr** – zavést do rány, nafouknout balónek, jemně přitáhnout.
3. Šití stehy s **podložkami (pledgety)** – svalovina srdce je měkká, steh by bez podložky prořízl.
4. Rány u **věnčitých tepen**: steh vést **pod tepnou** (matracový), aby se tepna nepodvázala.
5. Síně jsou tenké – svorka na okraj a pokračovací steh.
6. Pozor na **vzduch** v srdci a na zadní stěnu (průstřel má dva otvory).

### Po operaci

Monitor (arytmie), ultrazvuk srdce (poranění chlopní, přepážky), opakovaná tekutina v osrdečníku, infekce.

### Tupé poranění srdce

Po nárazu do hrudníku (volant): arytmie, zvýšený troponin, vzácně ruptura. Monitor 24 hodin, EKG, ultrazvuk srdce při abnormálním EKG nebo nestabilitě.`,
      blocks: [
        T(['Tamponáda', 'Nález'], [['Tlak', 'Nízký'], ['Krční žíly', 'Rozšířené'], ['Ozvy', 'Tlumené'], ['Ultrazvuk', 'Tekutina, stlačená pravá komora']]),
        S('Rána srdce', ['Prst na ránu.', 'Velká rána: balónek katetru.', 'Stehy s podložkami.', 'U věnčité tepny steh pod ní.', 'Zkontrolovat zadní stěnu.']),
      ],
      quiz: [
        Q('Proč je punkce osrdečníku u úrazu jen most?', ['Je zbytečná', 'Krev bývá sražená a definitivní je operace', 'Je bolestivá', 'Je zakázaná'], 1, 'Sešít ránu musí chirurg.'),
        Q('Proč se stehy na srdci dávají s podložkami?', ['Kvůli barvě', 'Svalovina je měkká, steh by prořízl', 'Jsou levnější', 'Nemá to důvod'], 1, 'Pledgety.'),
        Q('Rána těsně vedle věnčité tepny. Jak šít?', ['Přes tepnu', 'Matracovým stehem pod tepnou', 'Nešít', 'Podvázat tepnu'], 1, 'Zachovat průtok.'),
      ],
    }),

    LX('n3-cevy', 'Poranění velkých cév a amputace', 14, 'Kontrola nad a pod poraněním, šití, shunt a kdy končetinu nezachránit.', {
      intro: 'Poranění velké tepny je nejrychlejší cesta k vykrvácení. Chirurg musí nejdřív krvácení zastavit, pak rozhodnout, jestli cévu hned opraví, dočasně přemostí, nebo podváže.',
      vyklad: `### Zásady

1. **Dočasná kontrola** – tlak prstem, turniket u končetiny, balónek.
2. **Kontrola nad a pod poraněním** (proximální a distální) – odkrýt cévu v nepoškozeném místě nad a pod ranou a dát svorky. Teprve pak otevřít hematom.
3. **Heparin lokálně** do konců cévy (proti sražení), vybrat sraženiny katetrem.
4. **Oprava**:
   - malá rána: **boční steh**;
   - přerušená céva s krátkým defektem: **spojení konců** bez napětí;
   - delší defekt: **přemostění žilou** odebranou z nohy (obrácená velká saféna), nebo protézou.
5. **Dočasný shunt** – u damage control nebo když je potřeba nejdřív stabilizovat kost: trubička vložená do obou konců tepny udrží průtok, definitivní oprava později.

### Co lze podvázat

- Většinu **žil** (i vnitřní krční žílu na jedné straně) – při damage control bez velkých následků.
- Některé tepny s dobrým náhradním oběhem (tepna předloktí, pokud je druhá v pořádku).
- **Nelze**: společnou a povrchovou stehenní tepnu, podkolenní tepnu, pažní tepnu, krkavici (u vědomého pacienta) – končetina nebo mozek by odumřely.

### Po obnovení průtoku

Po **více než 4–6 hodinách** bez krve končetina po obnovení průtoku oteče → **fasciotomie** preventivně (bérec: dva dlouhé řezy, čtyři svalové oddíly).

### Amputace

Když končetinu **nelze zachránit**: rozdrcená končetina s poškozenou tepnou, kostí, nervy a svaly, dlouhá doba bez krve, život ohrožující stav pacienta. Rozhodnutí dělají **dva zkušení lékaři** a zapíše se.
- U damage control **gilotinová amputace** (rychlé odříznutí na nejnižší možné úrovni) a definitivní úprava pahýlu později.
- Co **nejníže** – každý centimetr pahýlu zlepšuje chůzi s protézou. Zachovat koleno, když to jde.
- Rána zůstává otevřená, uzavírá se za několik dní.

### Velké cévy v břiše a hrudníku

Aorta a dutá žíla: kontrola nad poraněním (aorta pod bránicí), šití stehem; dutou žílu pod ledvinami lze v nouzi podvázat. Krvácení za játry – tamponáda.`,
      blocks: [
        S('Poranění tepny', ['Dočasně stlačit.', 'Svorky nad a pod.', 'Heparin lokálně, vybrat sraženiny.', 'Steh / spojení / žilní štěp – nebo shunt.', 'Ischemie nad 4–6 h → fasciotomie.']),
        T(['Céva', 'Podvázat v nouzi?'], [['Většina žil', 'Ano'], ['Stehenní, podkolenní, pažní tepna', 'Ne'], ['Krkavice', 'Ne (u vědomého)'], ['Dutá žíla pod ledvinami', 'V nouzi ano']]),
      ],
      quiz: [
        Q('Co uděláš před otevřením hematomu kolem poraněné tepny?', ['Rovnou otevřeš', 'Kontrola nad a pod poraněním', 'Podvážeš všechny cévy', 'Nic'], 1, 'Jinak masivní krvácení.'),
        Q('Damage control, poraněná stehenní tepna, zlomená kost. Řešení?', ['Podvaz tepny', 'Dočasný shunt, oprava později', 'Amputace vždy', 'Nic'], 1, 'Udrží průtok.'),
        Q('Končetina bez krve 7 hodin, průtok obnoven. Co přidáš?', ['Nic', 'Fasciotomii', 'Sádru', 'Elastický obvaz'], 1, 'Prevence kompartment syndromu.'),
      ],
    }),

    LX('n3-mozek', 'Krvácení do mozku a trepanace', 14, 'Epidurální a subdurální hematom, nitrolební tlak a kdy operovat.', {
      intro: 'Lebka je pevná krabice. Krvácení uvnitř nemá kam uniknout a tlačí na mozek. Když tlak roste, mozek se začne vtlačovat do otvoru lebky – a to zabíjí. Včasné vypuštění krve zachrání život.',
      vyklad: `### Typy krvácení

- **Epidurální** – mezi lebkou a tvrdou plenou, obvykle z **tepny pod spánkovou kostí** po zlomenině. Klasicky: úraz, krátké bezvědomí, **lucidní interval** (pacient je chvíli v pořádku), pak rychlé zhoršení. Na CT **čočkovitý** tvar. Rychlá operace = výborná prognóza.
- **Akutní subdurální** – pod tvrdou plenou, z žil, často s poraněním mozku. Na CT **srpkovitý** tvar. Horší prognóza.
- **Kontuze a krvácení v mozku** – zhmožděný mozek, může se zvětšovat.

### Známky rostoucího tlaku

Zhoršující se vědomí (pokles GCS o 2 a víc), **rozšířená nereagující zornice** na straně krvácení, slabost poloviny těla na druhé straně, **Cushingova trias** – vysoký tlak, pomalý tep, nepravidelné dýchání (pozdní známka).

### Ochrana mozku (do operace i po ní)

- **Hlava 30° nahoru**, rovně (krk neškrtit límcem).
- **Kyslík** – žádná hypoxie (saturace nad 94 %).
- **Tlak**: systolický aspoň 110 – mozek potřebuje průtok.
- **Normokapnie** – pCO₂ 4,5–5,0 kPa (35–40 mmHg). Krátká hyperventilace jen jako most u hrozícího vklínění.
- **Osmoterapie**: manitol 0,5–1 g/kg nebo hypertonický roztok (3% NaCl) – stáhne vodu z mozku.
- Ventilaci a sedaci zajišťuje **anesteziologie**.

### Kdy operovat

- **Epidurální hematom** nad asi 30 ml, nebo s posunem a zhoršeným vědomím.
- **Subdurální hematom** silnější než 10 mm nebo posun středních struktur nad 5 mm, nebo zhoršení.

### Operace

- **Kraniotomie** – vyříznutí kostní ploténky nad hematomem, vypuštění krve, zastavení zdroje (tepna, žíla), kost se vrátí nebo (při otoku) uschová – **dekompresivní kraniektomie**.
- **Trepanace (vývrt)** – otvor vrtákem nad hematomem. Jako **nouzové řešení** u rychle se zhoršujícího pacienta, kde kraniotomie není hned možná: na straně rozšířené zornice, nad spánkovou kostí (asi 2 cm před a 2 cm nad uchem). Vypustí část krve a koupí čas.

### U nás platí

Kraniotomie a trepanace jsou výkony pro **Attending a vyšší pozice**; Resident asistuje.`,
      blocks: [
        T(['Hematom', 'CT', 'Typicky'], [['Epidurální', 'Čočka', 'Lucidní interval, tepna, dobrá prognóza po operaci'], ['Subdurální akutní', 'Srpek', 'Žíly, poranění mozku, horší prognóza']]),
        S('Ochrana mozku', ['Hlava 30°, rovně.', 'SpO₂ nad 94 %.', 'TK sys aspoň 110.', 'pCO₂ 4,5–5,0 kPa.', 'Manitol nebo 3% NaCl.', 'Neurochirurgický zákrok.']),
      ],
      quiz: [
        Q('Úraz hlavy, chvíli v bezvědomí, pak v pořádku, za 2 hodiny upadá do bezvědomí. Co podezříváš?', ['Otřes mozku', 'Epidurální hematom', 'Migrénu', 'Opilost'], 1, 'Lucidní interval.'),
        Q('Rozšířená nereagující zornice vpravo po úrazu. Kde je pravděpodobně krvácení?', ['Vlevo', 'Vpravo', 'V břiše', 'V noze'], 1, 'Na straně zornice.'),
        Q('Cílová pCO₂ u poranění mozku?', ['2 kPa', '4,5–5,0 kPa (normokapnie)', '8 kPa', 'Na tom nezáleží'], 1, 'Hyperventilace jen krátce jako most.'),
      ],
    }),

    LX('n3-krk', 'Poranění krku', 12, 'Dýchací cesty, krkavice, jícen – tři zóny a jasné známky.', {
      intro: 'Na krku jsou na malém prostoru dýchací cesty, velké cévy k mozku, jícen a nervy. Poranění krku může zabít ucpáním dýchacích cest, vykrvácením nebo přehlédnutým jícnem.',
      vyklad: `### První: dýchací cesty

Rostoucí hematom, stridor (pískot při nádechu), chrapot, bublající vzduch z rány, krev v ústech → **zajistit dýchací cesty včas** – anesteziologie, připravit chirurgický přístup (koniotomie / tracheostomie), protože hematom může intubaci znemožnit.

### Pravidla

- **Ránu nesondovat** prstem ani nástrojem – můžeš uvolnit sraženinu.
- Nevytahovat zabodnutý předmět.
- Krvácení stlačit; u masivního krvácení lze zavést **močový katetr do rány** a nafouknout balónek.
- Pacient se vzduchem v ráně nesmí ležet hlavou dolů (vzduchová embolie).

### Prorazila rána podkožní sval (platysma)?

Pokud ne, jde o povrchovou ránu – ošetření. Pokud ano, hrozí poranění hlubokých struktur.

### Jasné známky → sál

Rostoucí nebo pulzující hematom, aktivní krvácení, šok, bublající vzduch z rány, stridor, ztráta hlasu, neurologický výpadek (mrtvice z poranění krkavice), krev zvracená nebo vykašlávaná.

### Bez jasných známek

**CT angiografie krku** (cévy), podle nálezu vyšetření **jícnu** (kontrastní polykání, endoskopie) a průdušnice. **Přehlédnuté poranění jícnu** se projeví za 1–2 dny zánětem v hrudníku (mediastinitida) – vysoká úmrtnost.

### Tři zóny

- **Zóna I** (od klíčních kostí k prstenčité chrupavce) – blízko velkých cév hrudníku; přístup může vyžadovat otevření hrudníku.
- **Zóna II** (střed krku) – nejlépe přístupná, řez podél předního okraje kývače.
- **Zóna III** (nad úhlem čelisti) – těžko přístupná, krvácení se často řeší embolizací.

### Operace

- **Krkavice**: kontrola nad a pod, šití nebo štěp; podvázat jen u pacienta v hlubokém bezvědomí, když oprava nejde.
- **Vnitřní krční žíla**: lze podvázat na jedné straně.
- **Průdušnice**: šití vstřebatelným stehem, někdy tracheostomie.
- **Jícen**: šití ve dvou vrstvách, drenáž, nic ústy, výživa sondou.`,
      blocks: [
        T(['Zóna', 'Hranice', 'Poznámka'], [['I', 'Klíční kosti – prstenčitá chrupavka', 'Může vyžadovat hrudní přístup'], ['II', 'Prstenčitá chrupavka – úhel čelisti', 'Nejlépe přístupná'], ['III', 'Nad úhlem čelisti', 'Často embolizace']]),
        B('danger', 'Nesondovat', 'Ránu na krku nesonduj – uvolníš sraženinu. Dýchací cesty zajistit včas.'),
      ],
      quiz: [
        Q('Bodná rána krku, rostoucí hematom a chrapot. První priorita?', ['CT', 'Zajistit dýchací cesty včas (anesteziologie, chirurgický přístup připraven)', 'Sondovat ránu', 'Obvaz a domů'], 1, 'Hematom může dýchací cesty ucpat.'),
        Q('Proč je nebezpečné přehlédnout poranění jícnu?', ['Bolí to', 'Za 1–2 dny vznikne zánět v hrudníku s vysokou úmrtností', 'Nic se nestane', 'Ztratí hlas'], 1, 'Mediastinitida.'),
        Q('Kterou cévu lze v nouzi podvázat na jedné straně?', ['Krkavici u vědomého', 'Vnitřní krční žílu', 'Aortu', 'Obě krkavice'], 1, 'Žíly mají náhradní odtok.'),
      ],
    }),
  ],
};

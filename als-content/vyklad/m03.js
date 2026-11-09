// Výklad – modul Rytmy na monitoru.
export default {
  'ry-sinus': `### Sinusový rytmus je „správný“ rytmus

Sinusový rytmus znamená, že srdce řídí jeho přirozený startér – SA uzel. Na EKG je před každým kmitem QRS jedna stejně vypadající vlna P a vzdálenost mezi nimi se nemění. Rytmus může být normálně rychlý (60–100), pomalý (**sinusová bradykardie**) nebo rychlý (**sinusová tachykardie**).

### Rychlý tep je často signál, ne nemoc

Tady je jedna z nejdůležitějších myšlenek celého kurzu. Když člověk krvácí, tělu chybí krev. Aby orgány dostaly dost kyslíku, srdce začne tlouct rychleji – každý stah pumpuje méně, tak jich musí být víc. Stejně reaguje tělo na bolest, strach, horečku, nedostatek kyslíku nebo dehydrataci. Sinusová tachykardie je tedy **poplašný zvonek**: něco se děje a tělo se brání.

Kdybys rychlý tep „srazil“ lékem, vypnul bys obranu a pacient s krvácením by se zhroutil. Proto se sinusová tachykardie nikdy neléčí sama o sobě – hledáš a léčíš příčinu (zastavíš krvácení, dáš tekutiny, utišíš bolest).

### Pomalý tep – kdy vadí

Trénovaný sportovec má v klidu klidně 45 tepů za minutu a je v pořádku – jeho srdce je silné a jedním stahem vypumpuje hodně krve. Pomalý tep vadí, až když pacientovi způsobuje potíže: točí se mu hlava, omdlévá, má nízký tlak. Příčinou bývá nedostatek kyslíku, infarkt spodní stěny srdce, léky na tlak nebo podchlazení. U úrazu hlavy může pomalý tep s vysokým tlakem znamenat, že mozek je pod tlakem.

### Sinusová arytmie

U mladých lidí se tep přirozeně zrychluje při nádechu a zpomaluje při výdechu. Na monitoru to vypadá nepravidelně, ale vlny P jsou normální. Je to neškodné.`,

  'ry-sine': `### Co se děje při fibrilaci síní

Při **fibrilaci síní** přestanou síně tlouct jako celek. V jejich stěně krouží stovky drobných vzruchů najednou a síně se jen chvějí – 400 až 600krát za minutu. AV uzel funguje jako vrátný: nepustí všechny vzruchy, jen náhodně některé. Proto komory tlučou **úplně nepravidelně** a na EKG chybí vlny P (místo nich je vlnitá čára).

Proč to vadí? Za prvé, když vrátný propouští vzruchy moc rychle (třeba 160 za minutu), komory se nestihnou naplnit a tlak klesá. Za druhé, v chvějící se síni krev stojí a sráží se. Kousek sraženiny se může utrhnout, odplout do mozku a způsobit **mrtvici**. Proto lidé s fibrilací síní berou léky na ředění krve – a proto se fibrilace trvající déle než 2 dny nemá v terénu „přerušovat“ výbojem: mohla by se tím uvolnit sraženina.

### Flutter síní

Při **flutteru** krouží v síni jeden velký vzruch pravidelně – asi 300krát za minutu. Na EKG vypadá základní čára jako pila. AV uzel obvykle pustí každý druhý vzruch, takže komory tlučou přesně kolem 150 za minutu. Když vidíš pravidelnou úzkou tachykardii přesně kolem 150, vzpomeň si na flutter – pila je často schovaná v kmitech.

### Multifokální síňová tachykardie

U lidí s těžkou nemocí plic vznikají vzruchy na různých místech síní – každá vlna P vypadá jinak a rytmus je nepravidelný. Tady nepomůže léčit srdce; je potřeba léčit plíce.

### Síňové extrasystoly

Jeden „předčasný“ stah, který vznikl v síni. Vypadá jako normální stah, jen přijde dřív a jeho vlna P je trochu jiná. Většinou neškodné – způsobuje ho kofein, stres, únava.`,

  'ry-svt': `### Vzruch, který krouží dokola

Většina **supraventrikulárních tachykardií (SVT)** vzniká tak, že u AV uzlu existují dvě „cestičky“ místo jedné. Za normálních okolností nevadí. Jenže když přijde předčasný stah ve špatnou chvíli, vzruch sejde dolů jednou cestičkou a vrátí se nahoru druhou – a začne kroužit v kruhu. Každé kolečko spustí jeden stah komor. Srdce najednou tluče 180–250krát za minutu, pravidelně jako metronom.

Pacient (často mladý) cítí náhlé bušení srdce, které začalo „jako vypínačem“, může mít závrať nebo tlak na hrudi.

### Jak kruh přerušit

Stačí kruh na zlomek vteřiny zablokovat – vzruch narazí na zavřené dveře a zanikne. AV uzel je velmi citlivý na **bloudivý nerv (vagus)**, který srdce zpomaluje. Proto první krok je **vagový manévr**: pacient se silně „natlačí“ (fouká do stříkačky, jako by chtěl pohnout pístem), a pak si rychle lehne se zvednutýma nohama. Prudká změna tlaku v hrudníku podráždí vagus. Funguje asi u každého třetího.

Když manévr nepomůže, dostane pacient **adenosin**. Ten na několik vteřin úplně zablokuje AV uzel. Monitor ukáže krátkou pauzu (někdy i rovnou čáru), pacient pocítí nepříjemný tlak na hrudi a „pocit konce světa“ – a pak se srdce obvykle rozběhne normálním rytmem. Adenosin působí jen pár vteřin, proto se musí vstříknout do žíly co nejrychleji a hned propláchnout, aby k srdci doputoval dřív, než se rozloží. Pacienta je potřeba předem varovat.

### WPW – přídatná cesta

Někteří lidé mají od narození navíc „zkratku“ mezi síněmi a komorami, která obchází AV uzel (**WPW syndrom**). Na EKG je krátký interval PR a pozvolný náběh kmitu (delta vlna). Nebezpečné je to, když takový člověk dostane fibrilaci síní: zkratka nemá „vrátného“ a pustí do komor vzruchy obrovskou rychlostí. Léky, které zavírají AV uzel (adenosin, verapamil), by pak poslaly všechno zkratkou – a hrozí fibrilace komor.`,

  'ry-junkce-komory': `### Záložní startéry

Když přirozený startér srdce (SA uzel) selže nebo když se vzruch ze síní nedostane dolů, srdce se nezastaví úplně – převezme ho nižší „záložní“ centrum. Oblast kolem AV uzlu (**junkce**) dokáže tlouct 40–60krát za minutu, komorové buňky 20–40krát. Tyto rytmy se nazývají **únikové**: srdce jimi „utíká“ před zástavou.

Junkční rytmus má úzké kmity (vzruch jde z junkce normální cestou do komor), ale vlna P chybí nebo je obrácená. Komorový (**idioventrikulární**) rytmus má kmity široké a pomalé.

### Proč únikový rytmus nikdy netlumit

Únikový rytmus je jako záložní generátor v nemocnici při výpadku proudu. Kdybys ho vypnul, zůstane tma. Lék proti arytmiím (například lidokain nebo amiodaron) by ten poslední záložní startér utlumil – a na monitoru by zbyla rovná čára. Pomalý únikový rytmus s potížemi se proto léčí naopak: zrychlením (atropin, kardiostimulace, adrenalin v infuzi).

### Extrasystoly

**Komorová extrasystola** je jeden předčasný stah, který vznikl v komoře. Je široká, „divně“ tvarovaná a po ní následuje delší pauza. Občasné extrasystoly mívá skoro každý. Když jsou ale velmi časté, jdou po dvou nebo mají různé tvary – hlavně u pacienta s bolestí na hrudi – je to varování, že srdce je podrážděné (nedokrvení, nízký draslík nebo hořčík) a může se rozjet do komorové tachykardie.

**Bigeminie** je pravidelné střídání normálního stahu a extrasystoly.

### AIVR – dobré znamení po infarktu

Po otevření ucpané tepny (katetrizací nebo lékem) se srdce „probouzí“ a krátce může tlouct širokým rytmem kolem 70 za minutu. Vypadá hrozivě, ale obvykle znamená, že tepna je znovu průchodná.`,

  'ry-vt-vf': `### Komorová tachykardie – komory se vzbouří

Při **komorové tachykardii (VT)** vzniká rychlý rytmus v jednom místě komory – často v jizvě po infarktu, kolem které vzruch krouží. Komory tlučou 150–250krát za minutu a mezi stahy se nestihnou naplnit. Podle toho, jak srdce zvládá, může mít pacient pulz a mluvit, nebo může být v bezvědomí bez pulzu. Rozhoduje právě pulz a stav pacienta:

- **bez pulzu** → je to zástava, léčí se jako fibrilace (výboj, KPR);
- **s pulzem, ale nestabilní** → synchronizovaná kardioverze;
- **s pulzem a stabilní** → lék (amiodaron) a transport, pady nalepené pro jistotu.

### Torsades de pointes – „stáčení hrotů“

Zvláštní druh VT, kdy se kmity postupně zvětšují a zmenšují, jako by se křivka točila kolem čáry. Vzniká u pacientů s prodlouženým QT (léky, nízký hořčík a draslík). Lékem je **hořčík**, který zklidní srdeční buňky. Protože kmity nemají stálý tvar, nedá se na ně synchronizovat – když pacient nemá pulz, defibruje se.

### Fibrilace komor – chaos

Při **fibrilaci komor** se srdce jen chvěje. Žádná krev neteče, pacient je v zástavě. Jediná léčba, která fibrilaci zastaví, je defibrilace – a čím dřív, tím lépe: po každé minutě bez výboje klesá šance na přežití asi o desetinu. Dokud defibrilátor není připraven, kvalitní komprese udržují v mozku a srdci alespoň trochu krve a zvyšují šanci, že výboj zabere.

Fibrilace začíná jako **hrubá** (velké vlny) a postupně, jak srdci dochází kyslík a energie, slábne na **jemnou**. Jemná fibrilace může na monitoru s malým zesílením vypadat jako rovná čára – proto se u „asystolie“ vždy kontroluje zesílení a druhý svod.`,

  'ry-asys-pea': `### Asystolie – elektrické ticho

**Asystolie** znamená, že v srdci není žádná elektrická aktivita – monitor ukazuje téměř rovnou čáru. Výboj tu nepomůže: defibrilace „vypíná“ chaos, ale tady není co vypnout. Srdce potřebuje kyslík a krev (komprese) a lék, který ho povzbudí (adrenalin). Asystolie je často konečná fáze dlouhé zástavy, a proto má špatnou prognózu – výjimkou jsou situace, kdy za ní stojí léčitelná příčina.

### PEA – elektrika bez pumpy

Při **PEA** monitor ukazuje rytmus, který by mohl vypadat normálně, ale pacient nemá pulz. Elektrický systém srdce funguje, jenže sval nepumpuje. Proč? Protože něco brání:

- v cévách není krev (masivní krvácení),
- srdce je stlačené zvenku (krev kolem srdce – tamponáda, vzduch v hrudníku – tenzní pneumotorax),
- krev se nemůže dostat přes plíce (velká plicní embolie),
- srdeční buňky nefungují kvůli jedu, nízkému kyslíku nebo poruše minerálů.

### Hledání příčiny – H a T

U PEA má největší smysl ptát se „proč?“. Lékaři používají pomůcku **5 H a 5 T** (hypovolémie, hypoxie, acidóza, draslík, podchlazení; tenzní pneumotorax, tamponáda, toxiny, embolie, infarkt). Když příčinu najdeš a odstraníš – uvolníš vzduch z hrudníku, doplníš krev, dáš protijed – srdce se často znovu rozběhne. Pokud ji neodstraníš, sebelepší komprese nepomohou.

Užitečná stopa: když je kmit při PEA úzký, příčina bývá „mechanická“ (krev, vzduch, tamponáda). Když je široký, spíš „chemická“ (draslík, otrava, kyselost krve).`,

  'ry-bloky': `### Co je AV blokáda

AV uzel je jediné místo, kudy vzruch ze síní projde do komor. Když je poškozený (infarkt, stáří, léky), vzruch prochází pomaleji nebo vůbec. Podle závažnosti rozlišujeme stupně:

### I. stupeň – jen zpoždění

Vzruch projde vždy, jen pomaleji – interval PR je delší než 5 malých čtverečků. Pacient o tom neví. Samo o sobě neškodné.

### II. stupeň Mobitz I (Wenckebach) – postupná únava

AV uzel se s každým stahem víc „unavuje“: PR je čím dál delší, až jeden vzruch neprojde vůbec (vlna P bez QRS). Uzel si odpočine a cyklus začne znovu. Bývá u spodního infarktu nebo po lécích, obvykle se dá zrychlit atropinem a nebývá nebezpečný.

### II. stupeň Mobitz II – náhlé výpadky

PR je pořád stejné, ale najednou jeden vzruch bez varování neprojde. Problém je tu níž, ve vodivých drahách pod AV uzlem. Je to nebezpečné, protože se to může kdykoli zhoršit na úplnou blokádu. Atropin (který působí na AV uzel) tu často nepomůže – připrav kardiostimulaci.

### III. stupeň – úplná blokáda

Ze síní neprojde nic. Síně tlučou svým tempem (vlny P pravidelně), komory si mezitím pustí vlastní pomalý záložní rytmus (široké kmity, 20–40 za minutu). Na EKG vypadá, že P a QRS „o sobě nevědí“. Pacient mívá závratě, omdlévá, má nízký tlak. Potřebuje kardiostimulaci – zvenku přes pady a v nemocnici trvalý kardiostimulátor.`,

  'ry-pacemaker': `### Kardiostimulátor

Kardiostimulátor je malá krabička (velká asi jako zápalky), kterou lékař voperuje pod kůži, obvykle pod levou klíční kost. Z ní vedou tenké dráty do srdce. Přístroj hlídá, jestli srdce tluče dost rychle, a když ne, pošle do něj malý impulz. Na EKG je každý impulz vidět jako úzký svislý **hrot** a hned za ním následuje široký stah komor (protože vzruch začíná ve svalu komory, ne v normálních drahách).

### ICD – defibrilátor v těle

**ICD** vypadá podobně, ale umí navíc rozpoznat komorovou tachykardii nebo fibrilaci a sám dát výboj. Pacient to popisuje jako silnou ránu do hrudi. Pokud se dotýkáš pacienta, když ICD vystřelí, ucítíš nanejvýš štípnutí – pro tebe to nebezpečné není.

### Když přístroj selže

- Hroty jsou vidět, ale za nimi chybí stah = impulzy „netrefí“ srdce (vysunutý drát, vybitá baterie). Pacient se chová jako při pomalém tepu – stimuluješ zvenku.
- ICD dává opakované výboje, i když pacient nemá nebezpečnou arytmii (třeba poškozený drát). Každý výboj bolí a vyčerpává. Magnet přiložený na přístroj vypne jeho defibrilační funkci – podle protokolu a konzultace.

### Defibrilace a KPR u pacienta s přístrojem

Postupuješ normálně, jen pady nelepíš přímo na krabičku, ale kousek vedle (nebo vpředu a vzadu). Proud jdoucí přímo přes přístroj by se rozptýlil a mohl ho poškodit.`,
};

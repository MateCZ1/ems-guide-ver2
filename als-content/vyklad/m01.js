// Výklad (učebnicový text) – modul Monitor LIFEPAK 15.
export default {
  'lp-prehled': `### Proč je monitor tak důležitý

Když přijedeš k pacientovi, vidíš jen to, co je venku: barvu kůže, jak dýchá, jestli mluví. Co se děje uvnitř – jak tluče srdce, kolik kyslíku je v krvi, jestli pacient dostatečně vydechuje oxid uhličitý – nevidíš. Monitor je „okno dovnitř“. Neměří ale nic sám od sebe: musíš na pacienta správně připojit čidla a pak rozumět tomu, co obrazovka ukazuje.

### Co se na obrazovce objeví

Nahoře běží **EKG křivka** – elektrický záznam srdce. Každý ostrý kmit je jeden stah komor. Pod ní mohou běžet další křivky: vlnovka **saturace** (každý tep krve v prstu) a „schodovitá“ křivka **kapnografie** (každý výdech). Vpravo jsou čísla – tep, saturace, CO₂ ve výdechu, dechová frekvence, krevní tlak a teplota. Čísla jsou užitečná, ale vždy se dívej i na křivku: číslo může být špatně, když je křivka rozházená.

### Proč záleží na pořadí připojení

U člověka v zástavě rozhodují vteřiny. Defibrilátor potřebuje velké lepicí elektrody (pady) – přes ně rytmus zároveň vidí i umí dát výboj. Proto se u zástavy nejdřív lepí pady a teprve potom ostatní čidla. U pacienta, který mluví a dýchá, je čas na pečlivé napojení: EKG kabel se čtyřmi elektrodami, saturační kolíček, nosní kanyla na CO₂ a manžeta na tlak.

Pacient, který je „na hraně“ (nízký tlak, velmi rychlý nebo pomalý tep, bolest na hrudi), má pady nalepené **preventivně**. Nic se tím nestane, a když se náhle zhorší, nemusíš je v panice hledat a lepit – stačí stisknout tlačítko.

### Co si zapamatovat

Monitor neléčí – léčíš ty. Když obrazovka ukazuje něco děsivého, ale pacient s tebou normálně mluví, je chyba téměř jistě v čidlech, ne v pacientovi.`,

  'lp-ekg-monitor': `### Jak EKG vůbec vzniká

Každý stah srdce je spuštěn drobným elektrickým proudem, který se šíří srdečním svalem. Ten proud je tak silný, že se dá zachytit i na kůži. Elektrody nalepené na hrudníku měří rozdíly napětí mezi sebou a přístroj z nich nakreslí křivku – to je EKG. Každá dvojice elektrod „kouká“ na srdce z jiného směru; tomu pohledu říkáme **svod**.

### Proč právě svod II

Elektrický signál v srdci jde shora zprava dolů doleva – od síní ke špičce srdce. Svod II leží přesně v tomto směru, takže v něm jsou vlny nejvýraznější, hlavně malá **vlna P** (stah síní). Podle ní se pozná, jestli srdce tluče normálním rytmem. Proto se rytmus sleduje ve svodu II.

### Kam elektrody a proč na tom záleží

Elektrody mají barvy a každá patří na své místo (pravá a levá strana, nahoře a dole). Když je přehodíš, křivka se otočí nebo změní a můžeš ji špatně vyložit. Lepí se na suchou kůži, ne přes kost a ne na velké svaly, které se hýbou.

### Artefakty – když monitor „lže“

Elektrody snímají všechno elektrické – i svaly. Když se pacient třese zimou, vrtí, kašle nebo když jede sanitka po rozbité silnici, objeví se na křivce šum. Ten může vypadat jako nebezpečná arytmie, například fibrilace komor. Uvolněná elektroda naopak udělá rovnou čáru, která vypadá jako zástava srdce.

Proto platí jednoduché pravidlo: **nejdřív pacient, pak monitor**. Když monitor ukazuje fibrilaci a pacient se na tebe dívá a mluví, nemá fibrilaci – má artefakt. Zkontroluj elektrody, přepni na jiný svod a teprve potom něco dělej.

### Proč se ST nehodnotí z monitoru

Monitor v běžném režimu křivku „vyhlazuje“ filtrem, aby byla hezčí. Ten filtr ale zkresluje přesně tu část, podle které se pozná infarkt (úsek ST). Na infarkt se proto vždy natáčí samostatné, podrobné 12svodové EKG.`,

  'lp-spo2': `### Co je saturace

Kyslík se v krvi neveze jen tak – nese ho krevní barvivo **hemoglobin** v červených krvinkách. Každá molekula hemoglobinu má čtyři „sedačky“ pro kyslík. Saturace říká, kolik procent těchto sedaček je obsazených. Zdravý člověk má 95–100 %. Když klesne pod 90 %, tkáně – hlavně mozek a srdce – začínají trpět nedostatkem kyslíku.

### Jak to kolíček na prstu změří

Okysličená krev je jasně červená, neokysličená tmavší. Kolíček na prstu svítí přes prst dvěma druhy světla (červeným a neviditelným infračerveným) a na druhé straně měří, kolik ho prošlo. Z poměru spočítá, kolik krve je okysličené. Aby měřil jen tepennou krev, sleduje „pulzování“ – změnu při každém tepu. Proto pod číslem běží vlnovka: když je pravidelná, přístroj měří dobře.

### Kdy saturace lže

Když má pacient studené ruce nebo je v šoku, do prstu skoro neteče krev a přístroj nemá co měřit. Přesuň čidlo na ucho nebo čelo. Mnohem nebezpečnější je **otrava oxidem uhelnatým (CO)** – například po požáru nebo z výfukových plynů. CO si sedne na hemoglobin místo kyslíku a drží se ho mnohem pevněji. Obyčejný kolíček ale rozliší jen „červenou“ a „tmavou“ krev – a hemoglobin s CO je také jasně červený. Ukáže tedy krásných 99 %, zatímco se pacient dusí.

### SpCO a SpMet – rozšířené měření

Lepší čidla (u LIFEPAKu 15 označená Masimo Rainbow) svítí více barvami světla, a tak dokážou rozlišit i hemoglobin obsazený CO (**SpCO**) a methemoglobin (**SpMet**) – pozměněné barvivo, které kyslík neunese (vzniká po některých lécích a chemikáliích). Připojíš je úplně stejně jako běžnou saturaci; monitor jen ukáže další čísla. U každého pacienta z požáru nebo uzavřeného prostoru s kamny proto myslíš na SpCO.

### Proč kyslíku nemá být „co nejvíc“

Zní to divně, ale přebytek kyslíku škodí – u infarktu a mrtvice zvětšuje poškození, u pacientů s chronickou nemocí plic (CHOPN) může utlumit dýchání. Kyslík je lék a dává se cíleně, na cílovou saturaci.`,

  'lp-defib': `### Co je fibrilace komor

Normálně se celé srdce stáhne najednou, jako jeden sval – a vypudí krev. Při **fibrilaci komor** se každá část srdečního svalu stahuje jindy, chaoticky. Srdce se „chvěje“ jako pytel červů a nevypudí žádnou krev. Mozek dostane kyslík naposledy během několika vteřin, člověk padá, nedýchá a nemá pulz. To je zástava oběhu.

### Jak výboj pomůže

Defibrilátor pošle přes hrudník silný proud, který v jednu chvíli „vypne“ elektricky všechny buňky srdce najednou. Chaos se zastaví. Srdce má vlastní přirozený startér (SA uzel) a ten má šanci po chvíli znovu převzít vedení a rozběhnout normální rytmus. Výboj tedy srdce „nenastartuje“ jako baterku auta – spíš ho vypne a restartuje.

### Proč hned pokračovat v masáži

Po úspěšném výboji srdce často několik desítek vteřin nepumpuje dostatečně – je unavené a bez kyslíku. Kdybys teď čekal a hledal pulz, mozek by zbytečně strádal. Proto se hned po výboji pokračuje 2 minuty v kompresích a teprve potom se kontroluje rytmus.

### Proč se nabíjí během kompresí

Nabití trvá několik vteřin. Kdyby se komprese zastavily, než se přístroj nabije, krev by v těle stála a tlak v tepnách srdce by spadl na nulu. Každá pauza znamená, že po obnovení kompresí trvá desítky vteřin, než se tlak znovu „nahoní“. Proto se nabíjí, zatímco kolega dál stlačuje hrudník, a ruce se zvednou až na povel těsně před výbojem.

### Bezpečnost

Proud jde celým tělem pacienta – kdo se ho dotýká, dostane ránu taky. Kyslík u hrudníku může při jiskře vzplanout. Proto nahlas „Všichni pryč, kyslík pryč!“ a rozhlédnutí kolem dokola, než stiskneš tlačítko.

### Kam pady

Proud musí projít srdcem. Proto jeden pad pod pravou klíční kost a druhý na levý bok – srdce leží mezi nimi. Když výboj opakovaně nefunguje, pomůže přelepit pady dopředu a dozadu (na hrudník a mezi lopatky), aby šel proud jiným směrem.`,

  'lp-sync-pace': `### Dva problémy, dvě elektrické léčby

Někdy srdce tluče nebezpečně **rychle** (například 200krát za minutu). Komory se nestihnou mezi stahy naplnit krví, takže i když tlučou, pumpují málo. Jindy tluče nebezpečně **pomalu** (například 30krát za minutu) a krve za minutu proteče tak málo, že pacient omdlévá. V obou případech pacient ještě má pulz – proto se nedělá obyčejná defibrilace.

### Synchronizovaná kardioverze – výboj ve správnou chvíli

Na EKG je po každém stahu komor vlna T. To je okamžik, kdy se srdeční buňky „dobíjejí“ a jsou mimořádně citlivé. Kdyby výboj dopadl přesně sem, může srdce rozkmitat do fibrilace – udělal bys z pacienta s pulzem pacienta v zástavě. Proto má defibrilátor režim **SYNC**: přístroj sleduje EKG, nad každý kmit QRS dá značku a výboj vystřelí přesně na kmit, nikdy na vlnu T. Proto také musíš tlačítko výboje **držet** – přístroj čeká na nejbližší vhodný okamžik.

Výboj bolí, takže pacient, který je při vědomí, dostane před ním lék na zklidnění a proti bolesti, pokud to jeho stav dovolí.

### Kardiostimulace – když je srdce líné

Pady se nalepí vpředu a vzadu a přístroj posílá do srdce pravidelné impulzy, například 70 za minutu. Každý impulz má srdce donutit k jednomu stahu. Proud se zvyšuje postupně, dokud za každým impulzem na monitoru neuvidíš stah komor – tomu se říká **zachycení**. Pak ještě ověříš, že stah skutečně pumpuje krev: nahmatáš pulz (na stehně, protože proud škube svaly na krku a mohl bys nahmatat jen záškuby).

Stimulace je nepříjemná – svaly hrudníku se při každém impulzu stahují. Pacient proto dostane analgezii.`,

  'lp-nibp-data': `### Krevní tlak a co znamená

Krevní tlak je síla, kterou krev tlačí na stěny tepen. Horní číslo (systolický tlak) je tlak při stahu srdce, dolní (diastolický) mezi stahy. Pro orgány je důležitý **střední tlak (MAP)** – jakýsi průměr, který skutečně „protlačí“ krev do mozku, ledvin a srdce. Když MAP klesne pod zhruba 65 mmHg, orgány začnou dostávat málo krve.

### Jak monitor tlak měří

Manžeta na paži se nafoukne, stlačí tepnu a pomalu povoluje. Přístroj sleduje drobné kmitání v manžetě, které vzniká, když krev začne znovu procházet. Z toho spočítá tlak. Měření se pokazí, když se pacient hýbe, třese, nebo je tlak tak nízký, že kmitání skoro není. Tehdy se nespoléhej na číslo – hmatej pulz a dívej se na pacienta.

### Proč nastavit automatické měření

Jedno měření je jen „fotka“. U nestabilního pacienta tě zajímá **trend** – jestli tlak klesá. Monitor proto nastavíš, aby měřil sám každých 3–5 minut, a ty máš ruce volné na léčbu.

### Proč je důležitá teplota

U zraněného chlad zhoršuje srážení krve – krvácení se pak těžko zastavuje. Proto se zranění zabalí do deky nebo fólie hned na začátku, i v létě.

### Záznam pro nemocnici

Monitor si pamatuje všechno – rytmy, výboje, léky, hodnoty – a na konci vytiskne souhrn. Lékař v nemocnici z něj přesně vidí, co se dělo, a nemusí spoléhat jen na tvoji paměť.`,
};

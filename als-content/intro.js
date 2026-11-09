// „Jednoduše“ – úvod každé lekce běžnou řečí (pro někoho, kdo není lékař):
// o co jde a proč na tom záleží. Server ho vloží jako první blok lekce.
export const ALS_INTRO = {
  // LIFEPAK
  'lp-prehled': 'LIFEPAK je kufr s obrazovkou, který na výjezdu „vidí do pacienta“: ukáže, jak tluče srdce, kolik má kyslíku v krvi, jak dýchá a jaký má tlak. Zároveň umí srdce elektrickým výbojem znovu nastartovat nebo ho zrychlit. V této lekci se naučíš, co na obrazovce najdeš a v jakém pořadí co připojit.',
  'lp-ekg-monitor': 'EKG je křivka elektrické činnosti srdce. Aby byla správná, musí být nalepené elektrody na správných místech – a musíš poznat, kdy křivku kazí pohyb nebo uvolněný kabel (artefakt). Jinak bys mohl „léčit“ přístroj místo pacienta.',
  'lp-spo2': 'Saturace (SpO₂) říká, kolik kyslíku nese krev. Měří ji kolíček na prstu, který prosvítí prst světlem. Naučíš se, kdy tomu číslu věřit a kdy lže – hlavně u otravy oxidem uhelnatým z požáru. Lepší přístroje umí na stejném prstu změřit i SpCO (otrava CO) a SpMet (methemoglobin).',
  'lp-defib': 'Když srdce jen chaoticky „vibruje“ (fibrilace komor), nepumpuje krev a člověk je v zástavě. Jediné, co to zastaví, je silný elektrický výboj – defibrilace. Lekce ukazuje, kam nalepit elektrody, jak výboj bezpečně dát a proč se po něm hned pokračuje v masáži.',
  'lp-sync-pace': 'Dvě další „elektrické“ léčby pro pacienty, kteří ještě mají pulz: kardioverze (výboj načasovaný na srdeční stah, když srdce tluče nebezpečně rychle) a kardiostimulace (pravidelné slabé impulzy, když tluče nebezpečně pomalu).',
  'lp-nibp-data': 'Monitor umí sám měřit tlak manžetou a ukládá všechno, co se dělo. Naučíš se, jaký tlak je ještě dostatečný pro orgány a jak data předat v nemocnici.',
  // EKG
  'ekg-zaklad': 'Srdce má vlastní „elektrické vedení“: signál vznikne nahoře v síních a projde dolů do komor, které pumpují krev. EKG to zapíše jako vlnky. Každá vlnka má svůj význam a na papíře se dá změřit, jak dlouho který krok trvá.',
  'ekg-6-kroku': 'Místo hádání „od oka“ se každý záznam čte stejně, v šesti otázkách: má pacient pulz, jak rychle srdce tluče, je to pravidelné, jsou tam vlny P, jak dlouhý je interval PR a jak široký je QRS. Tak nic nepřehlédneš.',
  'ekg-intervaly': 'Vzdálenosti mezi vlnami prozradí hodně: nemoc plic, poruchy minerálů nebo léky, které srdce ohrožují. Hlavně prodloužené QT může vyvolat smrtelnou arytmii.',
  'ekg-siroky': 'Když jsou kmity QRS široké a srdce tluče rychle, je to buď nebezpečná komorová tachykardie, nebo méně nebezpečný rytmus „oklikou“. V terénu je bezpečnější brát to vždy jako to horší – a naučíš se proč.',
  // rytmy
  'ry-sinus': 'Sinusový rytmus je normální rytmus srdce. Může být jen pomalejší nebo rychlejší. Klíčové je pochopit, že rychlý tep je často reakce těla (bolest, krvácení) – a léčí se příčina, ne tep.',
  'ry-sine': 'Síně (horní část srdce) se mohou chvět nebo „cvakat“ moc rychle. Komory pak tlučou nepravidelně nebo rychle. Naučíš se je poznat a kdy jsou nebezpečné – a proč hrozí mozková mrtvice.',
  'ry-svt': 'Někdy elektrický signál „krouží dokola“ a srdce najednou tluče 180krát za minutu. Často pomůže jednoduchý manévr nebo lék adenosin, který srdce na vteřinu zastaví a „restartuje“.',
  'ry-junkce-komory': 'Když hlavní startér srdce selže, naskočí záložní – pomalejší. Takový rytmus je záchrana, ne nemoc. Naučíš se ho poznat a proč se nesmí tlumit léky.',
  'ry-vt-vf': 'Komorová tachykardie a fibrilace komor jsou rytmy, na které lidé umírají. Srdce buď tluče tak rychle, že nestihne pumpovat, nebo se jen chvěje. Rozhoduje, jestli má pacient pulz.',
  'ry-asys-pea': 'Asystolie je „rovná čára“, PEA je stav, kdy monitor ukazuje rytmus, ale srdce nepumpuje. Na ani jedno nepomůže výboj – pomáhá masáž, adrenalin a hledání příčiny.',
  'ry-bloky': 'AV blokáda znamená, že signál ze síní se ke komorám dostává pozdě nebo vůbec. Některé blokády jsou neškodné, jiné vedou k velmi pomalému tepu a potřebují kardiostimulaci.',
  'ry-pacemaker': 'Mnoho lidí má pod kůží kardiostimulátor nebo defibrilátor (ICD). Naučíš se, jak vypadá jejich rytmus na monitoru a co dělat, když přístroj selže nebo dává výboje.',
  // 12svod
  'tw-porizeni': '12svodové EKG je „podrobná fotka“ srdce z dvanácti stran. Umí ukázat infarkt a v které části srdce je. Aby bylo správné, musí být elektrody na hrudníku na přesných místech.',
  'tw-stemi': 'STEMI je infarkt, při kterém je tepna úplně ucpaná a srdeční sval odumírá. Pozná se podle „zvednutého“ úseku ST. Každá minuta znamená kus mrtvého srdce, proto se pacient vozí rovnou na katetrizaci.',
  'tw-ekvivalenty': 'Některé infarkty nevypadají na EKG „učebnicově“, a přesto je tepna ucpaná. Naučíš se tyto skryté obrazy poznat, aby pacient neskončil ve špatné nemocnici.',
  'tw-mimiky': 'Existují stavy, které na EKG vypadají jako infarkt, ale nejsou – zánět osrdečníku, sportovní srdce a další. Lekce ukazuje, jak je odlišit (a že když si nejsi jistý, chováš se jako u infarktu).',
  'tw-elektrolyty': 'Minerály v krvi (hlavně draslík) a některé otravy mění vzhled EKG. Když je poznáš, můžeš podat lék, který srdce ochrání dřív, než se zastaví.',
  // kapnografie
  'cap-zaklad': 'Kapnografie měří oxid uhličitý ve vydechovaném vzduchu. Ukazuje, jestli pacient dýchá, jestli mu krev proudí plícemi a jestli tělo pracuje. Je to jedna z nejužitečnějších hodnot na monitoru.',
  'cap-airway': 'Podle tvaru křivky CO₂ poznáš, jestli je trubička v průdušnici (ne v jícnu), jestli se nevysunula, jestli má pacient astma nebo jestli dýchá málo.',
  'cap-kpr': 'Při resuscitaci ukazuje CO₂, jak dobře masíruješ – a náhlý skok nahoru často jako první prozradí, že se srdce znovu rozběhlo.',
  // zástava
  'kpr-algoritmus': 'Algoritmus zástavy je přesný postup, co dělat po minutách: masáž, kontrola rytmu, výboj, léky. Rozlišuje dvě cesty – rytmy, na které pomáhá výboj, a rytmy, na které ne.',
  'kpr-kvalita': 'O přežití nerozhoduje „dobrý lék“, ale hlavně kvalitní masáž srdce bez přestávek a dobře sehraný tým. Naučíš se, jak masírovat a jak resuscitaci řídit.',
  'kpr-ht': 'Srdce se často zastaví z konkrétní příčiny – krvácení, nedostatek kyslíku, vzduch v hrudníku, otrava. Když ji najdeš a odstraníš, šance na přežití výrazně stoupne.',
  'kpr-zvlastni': 'Těhotná žena, podchlazený člověk, utonulý nebo zraněný po nehodě – u každého se resuscitace v něčem liší. Lekce ukazuje, v čem.',
  'kpr-rosc': 'Když se srdce znovu rozběhne, práce nekončí. Prvních třicet minut se hlídá dýchání, tlak a kyslík, aby se mozek a srdce co nejméně poškodily a srdce se znovu nezastavilo.',
  'kpr-ukonceni': 'Ne každou resuscitaci jde vyhrát. Naučíš se, kdy ji nezačínat, kdy je rozumné ji ukončit a jak důstojně konstatovat smrt a mluvit s rodinou.',
  // arytmie
  'ar-stabilita': 'U poruchy rytmu je nejdůležitější otázka: dělá pacientovi potíže? Pokud ano (nízký tlak, zmatenost, bolest na hrudi), léčí se rychle elektřinou. Pokud ne, je čas na léky.',
  'ar-brady': 'Když srdce tluče příliš pomalu a pacient má potíže, pomůže lék atropin, a když ne, kardiostimulace nebo infuze adrenalinu.',
  'ar-tachy': 'Rychlé rytmy se dělí podle toho, jestli jsou kmity úzké nebo široké a jestli jsou pravidelné. Podle toho se volí lék nebo výboj.',
  // kardio
  'kd-acs': 'Infarkt a podobné stavy znamenají, že srdce dostává málo krve. Naučíš se, jak je poznat (i když nebolí „učebnicově“), jaké léky dát v sanitce a kdy je naopak nedat.',
  'kd-selhani': 'Když srdce nestačí pumpovat, voda se hromadí v plicích a pacient se „topí“. Pomáhá maska s přetlakem a léky, které srdci uleví. Když srdce selhává úplně, tlak padá – kardiogenní šok.',
  'kd-pe-disekce': 'Tři smrtelné stavy, které se snadno zamění s infarktem: sraženina v plicích, roztržení srdečnice a krev kolem srdce. Každý se léčí jinak – a u některých by běžná léčba infarktu uškodila.',
  'kd-synkopa': 'Omdlení bývá neškodné, ale někdy je to varování před smrtelnou arytmií. Naučíš se poznat, kdy je nebezpečné. A kdy vysoký tlak opravdu léčit a kdy ne.',
  // dýchací cesty
  'dc-hodnoceni': 'Zajistit dýchání přes trubičku (intubace) je jeden z nejnebezpečnějších úkonů. Než začneš, musíš odhadnout, jestli bude obtížná, a připravit pacienta tak, aby mu během ní nedošel kyslík ani nespadl tlak.',
  'dc-rsi': 'RSI je postup, kdy se pacient rychle uspí a ochromí, aby se dala zavést trubička do průdušnice. Lekce vysvětluje léky, pořadí kroků a co hlídat potom.',
  'dc-pomucky': 'Na zajištění dýchání existuje víc pomůcek – trubička do průdušnice, pomůcky nad hlasivky a pomocné zavaděče. A hlavně: jak ověřit, že je trubička na správném místě.',
  'dc-cico': 'Výjimečně nejde pacienta zaintubovat ani dýchat maskou a kyslík klesá. Pak zbývá jediné – řez na krku a trubička přímo do průdušnice. Lekce popisuje, jak to udělat.',
  'dc-ventilator': 'Ventilátor dýchá za pacienta. Naučíš se, jak ho nastavit, aby plíce nepoškodil, a jak funguje maska s přetlakem (CPAP) u pacientů, kteří ještě dýchají sami.',
  // dýchání
  'dy-astma': 'Těžký záchvat astmatu může zabít. Průdušky se stáhnou a vzduch nejde ven. Naučíš se poznat nebezpečné známky a léky, které průdušky uvolní.',
  'dy-ptx': 'Když se do hrudníku dostane vzduch pod tlakem (tenzní pneumotorax), stlačí plíci i srdce. Pomůže jen uvolnění jehlou nebo malým řezem – lekce ukazuje přesně kde.',
  'dy-pneumonie': 'Zápal plic, vdechnutí zvratků a „panické“ rychlé dýchání. Pozor: rychlé dýchání není vždy jen strach – může za ním být vážná nemoc.',
  // šok
  'sk-druhy': 'Šok znamená, že orgány nedostávají dost krve a kyslíku. Má několik příčin (krvácení, srdce, překážka, rozšířené cévy) a každá se léčí jinak. Tlak klesá až pozdě – je potřeba poznat šok dřív.',
  'sk-io': 'Když nejde najít žíla, zavede se jehla speciální vrtačkou do kosti. Kost je napojená na krevní oběh, takže léky působí stejně rychle. A kolik tekutin vlastně dát.',
  'sk-krev-txa': 'Krvácejícímu pomáhá hlavně zastavit krvácení a dát krev – ne „hodně vody“. Lék TXA pomáhá udržet sraženiny. A léky na zvednutí tlaku, když je potřeba.',
  'sk-sepse': 'Sepse je infekce, která „rozbije“ celý oběh. Je to stejně urgentní jako infarkt – rozhodují tekutiny, léky na tlak a co nejdřívější antibiotika.',
  // trauma
  'tr-march': 'U těžce zraněného se nejdřív zastaví velké krvácení – zabíjí nejrychleji. Pak dýchací cesty, dýchání, oběh a teplo. Naučíš se správně použít turniket a pánevní pás.',
  'tr-hrudnik': 'Poranění hrudníku může stlačit plíce nebo srdce. Lekce shrnuje šest nejnebezpečnějších a co s nimi zvládneš v terénu.',
  'tr-mozek': 'Mozek po úrazu nejvíc poškodí nedostatek kyslíku a nízký tlak. Naučíš se cíle, které musíš udržet, a známky, že se mozek „tlačí“ v lebce.',
  'tr-patere': 'Poranění páteře, šok z přerušené míchy a stav po dlouhém zavalení, kdy uvolnění pacienta může zastavit srdce.',
  'tr-popaleniny': 'U popálenin je důležité spočítat plochu, dát správně tekutiny a myslet na dýchací cesty a otravy z kouře (oxid uhelnatý a kyanid).',
  'tr-specialni': 'Výbuchy způsobují zranění, která nejsou vidět. Těhotná žena po úrazu může vypadat v pořádku, zatímco dítě trpí. A kdy u úrazu resuscitaci ukončit.',
  // ultrazvuk
  'us-zaklady': 'Ultrazvuk ukáže obraz uvnitř těla pomocí zvukových vln. V terénu odpovídá na jednoduché otázky: je v břiše krev? tluče srdce? Nenahrazuje nemocnici a nesmí zdržet převoz.',
  'us-efast': 'eFAST je rychlá prohlídka ultrazvukem u zraněného – na několika místech hledá krev v břiše, kolem srdce a vzduch nebo krev v hrudníku.',
  'us-rush-zastava': 'U šoku pomůže ultrazvuk najít příčinu (srdce, objem krve, velké cévy). Při resuscitaci ukáže, jestli se srdce hýbe – ale nesmí prodloužit pauzu v masáži.',
  // neuro
  'ne-cmp': 'Mozková mrtvice je ucpaná nebo prasklá céva v mozku. Rozhoduje čas a správná nemocnice. Naučíš se rychlý test a co je nejdůležitější zjistit od rodiny.',
  'ne-zachvat': 'Epileptický záchvat delší než 5 minut už sám nepřestane a poškozuje mozek. Lék do svalu (midazolam) ho obvykle zastaví – nečeká se na žílu.',
  'ne-vedomi': 'Bezvědomí má mnoho příčin – od nízkého cukru po otravu nebo zánět mozkových blan. Naučíš se je systematicky projít.',
  // toxikologie
  'tx-toxidromy': 'Každá skupina jedů a drog dělá typické příznaky (zornice, kůže, tep, dýchání). Když je poznáš, víš, jakou látku pacient pravděpodobně vzal, i bez obalu.',
  'tx-opioidy': 'Předávkování opioidy (heroin, fentanyl) zastaví dýchání; protilátka naloxon ho obnoví. Stimulancia jako kokain naopak přehřívají a ohrožují srdce.',
  'tx-kardiotoxicke': 'Některé otravy (léky na srdce a deprese, pesticidy, kouř) přímo ohrožují srdce. Každá má svou protilátku – naučíš se, kterou.',
  'tx-anafylaxe': 'Anafylaxe je prudká alergie celého těla. Otéká krk, padá tlak. Jediný lék, který ji zastaví, je adrenalin do svalu – a čím dřív, tím líp.',
  'tx-agitace': 'Extrémně agresivní a zmatený člověk (často po drogách) je v ohrožení života. Naučíš se ho bezpečně zklidnit léky a proč ho nikdy nepoutat na břiše.',
  // metabolické
  'mt-glukoza': 'Nízký cukr umí napodobit mrtvici i opilost a rychle se léčí glukózou. Vysoký cukr naopak způsobuje dehydrataci a překyselení krve.',
  'mt-hypotermie': 'Podchlazené srdce je velmi citlivé. S pacientem se manipuluje šetrně, ohřívá se a resuscitace trvá déle, protože chlad chrání mozek.',
  'mt-hypertermie': 'Úpal je přehřátí nad 40 °C se zmateností. Pomáhá jen rychlé ochlazení – nejdřív chladit, pak vozit.',
  'mt-potapeni-proud': 'Potápěč po výstupu může mít bublinky v krvi, člověk po zásahu proudem poškozené srdce a svaly. Obojí potřebuje specifickou péči.',
  // porod
  'po-komplikace': 'Většina porodů proběhne sama, ale některé se zkomplikují: zaseknutá ramínka, porod nožičkami napřed, vyhřezlý pupečník. Naučíš se, co v té chvíli udělat.',
  'po-krvaceni': 'Silné krvácení po porodu a záchvaty křečí v těhotenství (eklampsie) jsou nejčastější příčiny úmrtí matek. Obojí má jasnou léčbu.',
  'po-novorozenec': 'Většina novorozenců potřebuje jen osušit, zahřát a případně pomoct s prvními nádechy. Resuscitace novorozence je hlavně o dýchání, ne o masáži.',
  // děti
  'de-hodnoceni': 'Děti mají jiné normální hodnoty tepu, dechu a tlaku a dlouho se tváří „v pořádku“, než se náhle zhorší. Naučíš se je rychle zhodnotit.',
  'de-kpr': 'U dětí se všechno počítá podle hmotnosti – dávky léků i síla výboje. A zástava je u dětí obvykle následek nedostatku kyslíku, ne nemoci srdce.',
  'de-specifika': 'Nejčastější vážné stavy dětí: dušení, záněty hrtanu, dehydratace, horečnaté křeče. A jak poznat, že dítě může být týrané.',
  // analgezie
  'an-bolest': 'Tlumit bolest není luxus – bolest zhoršuje stav pacienta. Naučíš se, který lék kdy použít a na co si dát pozor (tlak, dýchání).',
  'an-sedace': 'Některé úkony (výboj, narovnání kloubu) se dělají v krátkém uspání. Lekce ukazuje léky a bezpečnost – hlavně hlídání dýchání.',
  // vedení
  've-mci': 'Když je zraněných víc, než kolik je zachránců, nejde ošetřit všechny najednou. Musí se třídit, kdo potřebuje pomoc nejdřív, a první posádka musí zásah řídit.',
  've-cbrn': 'U nehod s chemikáliemi nebo radiací je nejdůležitější nestát se další obětí. Zdravotníci pracují až v bezpečné zóně.',
  've-predani': 'Jak předat pacienta v nemocnici, aby se nic neztratilo. A co dělat, když pacient péči odmítá.',
  // léky
  'lk-prehled': 'Přehled všech léků z kurzu na jednom místě – k čemu jsou, kolik se dává a na co si dát pozor. Slouží jako tahák, ne jako náhrada lekcí.',
};

import { P, ECG, CAP, T, S, B, Q, L } from './_h.js';

export default {
  id: 'lifepak', title: 'Monitor LIFEPAK 15', summary: 'Co přístroj umí, jak ho napojit, jak číst obrazovku a jak bezpečně defibrilovat, kardiovertovat a stimulovat.',
  lessons: [
    L('lp-prehled', 'Přístroj a obrazovka', 12, 'Orientace na LIFEPAKu 15: co kde je a v jakém pořadí ho napojit.', [
      P('LIFEPAK 15 je monitor a defibrilátor v jednom. Na výjezdu ho používáš ke **sledování** (EKG, SpO₂, kapnografie, tlak, teplota), k **diagnostice** (12svodové EKG) a k **terapii** (defibrilace, synchronizovaná kardioverze, kardiostimulace). Všechno, co přístroj naměří, si ukládá a na konci vytiskne nebo odešle jako *Code Summary*.'),
      T(['Část obrazovky', 'Co ukazuje', 'Na co se dívat'], [
        ['Kanál 1 (nahoře)', 'EKG křivka – obvykle svod II, nebo pádla / elektrody při zástavě', 'Rytmus, frekvence, šířka QRS'],
        ['Kanál 2–3', 'Další svod, SpO₂ pletysmografie, EtCO₂ křivka, invazivní tlak', 'Tvar a kvalita signálu'],
        ['Číselná pole', 'HR, SpO₂ (+ SpCO, SpMet), EtCO₂ + dechová frekvence, NIBP, teplota', 'Trend, ne jedno číslo'],
        ['Stavový řádek', 'Čas, baterie, aktuální energie, režim (sync, pacing)', 'Jestli svítí SYNC a jaká je energie'],
        ['Hlášení / alarmy', 'Uvolněná elektroda, artefakt, mimo limity', 'Nejdřív pacient, pak přístroj'],
      ]),
      S('Pořadí napojení u vážného pacienta', [
        '**Zástava nebo bezvědomí bez dechu:** nejdřív terapeutické elektrody (pady) a analýza rytmu přes ně – nečekáš na 4svodový kabel.',
        '**Pacient s pulzem:** 4svodové EKG, SpO₂, kapnografie (nosní kanyla s odběrem CO₂ i u spontánně dýchajícího), automatické měření tlaku.',
        '**Bolest na hrudi, dušnost, synkopa, slabost:** do 10 minut 12svodové EKG.',
        '**Každý nestabilní pacient:** pady nalep preventivně – kdyby se zhoršil, máš okamžitě defibrilaci, kardioverzi i stimulaci.',
      ]),
      B('tip', 'Pady vs. 4svodový kabel', 'Pady umí monitorovat, defibrilovat i stimulovat, ale signál je hrubší. Pro **čtení rytmu a ST** používej 4svod nebo 12svod. Pro **terapii** vždy pady.'),
      B('rp', 'Jak to zahrát', '/me přikládá elektrody monitoru a nasazuje saturační čidlo  →  /do Co ukazuje monitor? (rytmus, frekvence, saturace)'),
    ], [
      Q('Pacient leží v bezvědomí, nedýchá. Co na LIFEPAK napojíš jako první?', ['4svodový EKG kabel', 'Terapeutické elektrody (pady) a analýza rytmu', 'Saturační čidlo', '12svodové EKG'], 1, 'U zástavy rozhoduje čas do výboje – pady umí rytmus ukázat i hned defibrilovat.'),
      Q('Proč nalepit pady i nestabilnímu pacientovi, který má pulz?', ['Kvůli lepšímu EKG', 'Aby šla okamžitě defibrilace, kardioverze i stimulace, kdyby se zhoršil', 'Protože to vyžaduje přístroj', 'Kvůli měření tlaku'], 1, 'Preventivně nalepené pady šetří drahocenné vteřiny.'),
      Q('Do kolika minut má mít pacient s bolestí na hrudi 12svodové EKG?', ['Do 10 minut', 'Do 30 minut', 'Až v nemocnici', 'Do 1 hodiny'], 0, 'AHA: 12svodové EKG co nejdřív, ideálně do 10 minut od prvního kontaktu.'),
    ]),

    L('lp-ekg-monitor', 'EKG monitorace a artefakty', 12, 'Umístění elektrod, volba svodu, filtry a jak poznat falešný rytmus.', [
      P('4svodový kabel (bílá, černá, červená, zelená – americké barvy) dává svody **I, II, III**. Pro monitoraci rytmu používej **svod II** – má nejlépe viditelné P vlny.'),
      T(['Elektroda (AHA barvy)', 'Kam'], [
        ['Bílá (RA)', 'Pod pravou klíční kostí'],
        ['Černá (LA)', 'Pod levou klíční kostí'],
        ['Červená (LL)', 'Levý dolní okraj hrudníku / levý podbřišek'],
        ['Zelená (RL)', 'Pravý dolní okraj hrudníku – „uzemnění“'],
      ], 'Rozmístění 4svodu („bílá vpravo nahoře, kouř nad ohněm“ – černá nad červenou)'),
      S('Než řekneš „to je komorová tachykardie“', [
        '**Podívej se na pacienta.** Mluví, má pulz, hýbe se? Artefakt z pohybu nebo třesu umí napodobit VT i VF.',
        '**Zkontroluj elektrody** – uvolněná elektroda dá rovnou čáru („asystolie“) nebo chaos.',
        '**Přepni svod** – skutečný rytmus je vidět ve více svodech, artefakt často jen v jednom.',
        '**Ověř pulz** – na karotidě nebo femorální tepně, max. 10 s.',
      ]),
      ECG('artifact', 'Artefakt z pohybu: mezi normálními QRS komplexy „šum“. Pacient je při vědomí – nejde o fibrilaci.'),
      B('danger', 'Asystolie? Nejdřív zkontroluj', 'Plochá čára = ověř **elektrody, zesílení (gain) a druhý svod**. Jemná fibrilace komor se při malém zesílení může tvářit jako asystolie – a ta se defibrilovat nemá.'),
      P('**Filtr:** monitorovací režim filtruje šum, ale zkresluje úsek ST. Pro hodnocení ischemie vždy pořiď **diagnostické 12svodové EKG** (bez monitorovacího filtru).'),
    ], [
      Q('Který svod je nejlepší na sledování rytmu a P vln?', ['aVR', 'Svod II', 'V1', 'Svod I'], 1, 'Svod II jde ve směru elektrické osy síní – P vlny jsou nejvýraznější. (V1 je také dobrý na P vlny a široké komplexy.)'),
      Q('Monitor ukazuje rovnou čáru, pacient se ale hýbe a mluví. Co dál?', ['Zahájit KPR', 'Podat adrenalin', 'Zkontrolovat elektrody a kabel – jde o technickou chybu', 'Defibrilovat'], 2, 'Klinika má vždy přednost před monitorem. Mluvící pacient nemá asystolii.'),
      Q('Proč nehodnotit ST elevace z monitorovacího pásku?', ['Monitorovací filtr zkresluje úsek ST', 'Monitor ST vůbec nezobrazuje', 'Ve svodu II nejsou ST vidět', 'Protože ST se hodnotí jen v nemocnici'], 0, 'Na ischemii používej diagnostický 12svod.'),
    ]),

    L('lp-spo2', 'SpO₂, karbonylhemoglobin a methemoglobin', 10, 'Pulzní oxymetrie: co měří, kdy lže a proč je důležitá křivka.', [
      P('Pulzní oxymetr měří, kolik hemoglobinu je nasyceno kyslíkem. Číslu věř, jen když je **pletysmografická křivka pěkná a pravidelná** a tep na oxymetru odpovídá EKG.'),
      T(['Situace', 'Co se stane se SpO₂', 'Co dělat'], [
        ['Studené ruce, šok, vazokonstrikce', 'Nečte nebo čte nízko', 'Čidlo na ušní lalůček / čelo, zahřát'],
        ['Otrava CO (požár, výfuk)', '**Falešně normální** – CO se váže na hemoglobin a oxymetr ho bere jako kyslík', 'Změř **SpCO** (LIFEPAK s Masimo Rainbow), dej 100% O₂'],
        ['Methemoglobinemie (dusičnany, některá anestetika)', 'Drží se kolem 85 % bez ohledu na O₂', 'Změř **SpMet**, antidotum methylenová modř'],
        ['Lak na nehtech, pohyb, světlo', 'Nestabilní hodnota', 'Přemístit čidlo'],
      ]),
      P('**Jak se SpCO a SpMet měří:** stejným kolíčkem na prst jako saturace, jen musí jít o rozšířené čidlo (u LIFEPAKu 15 technologie *Masimo Rainbow*, poznáš ho podle označení na čidle a kabelu). Obyčejné čidlo svítí dvěma barvami světla a rozliší jen okysličenou a neokysličenou krev; rozšířené svítí víc vlnovými délkami a pozná i hemoglobin obsazený oxidem uhelnatým (**SpCO**) a nefunkční methemoglobin (**SpMet**). Na monitoru se pak zobrazí jako další čísla v procentech vedle SpO₂. Normál: SpCO pod 3 % (kuřák do ~10 %), SpMet pod 2 %.'),
      P('**Cíle podle AHA:** obecně SpO₂ **94–98 %** (po ROSC 92–98 %). U CHOPN s chronickou retencí CO₂ **88–92 %**. U infarktu nebo CMP kyslík **jen při SpO₂ pod 90 %** – nadbytek kyslíku škodí.'),
      B('danger', 'Normální saturace ≠ dobré dýchání', 'Pacient na kyslíku může mít SpO₂ 98 % a přitom se dusit CO₂ (hypoventilace po opioidech). Na **ventilaci** se dívej kapnografií, na **oxygenaci** oxymetrem.'),
    ], [
      Q('Hasič po zásahu má SpO₂ 99 %, ale bolest hlavy a zvracení. Co tě má napadnout?', ['Je v pořádku, saturace je výborná', 'Otrava CO – oxymetr ukazuje falešně normální hodnotu', 'Hyperventilace', 'Hypoglykémie'], 1, 'Karbonylhemoglobin běžný oxymetr nerozliší od oxyhemoglobinu. Měř SpCO a dej 100% kyslík.'),
      Q('Jaký je cíl SpO₂ u pacienta s CHOPN a chronickou retencí CO₂?', ['100 %', '94–98 %', '88–92 %', 'Pod 85 %'], 2, 'Vysoký kyslík může u chronických retencí CO₂ zhoršit hypoventilaci.'),
      Q('Kdy podat kyslík pacientovi s podezřením na infarkt?', ['Vždy 15 l/min', 'Jen při SpO₂ pod 90 % nebo dušnosti', 'Nikdy', 'Jen po intubaci'], 1, 'AHA: rutinní kyslík u normoxemického ACS nepřináší prospěch.'),
    ]),

    L('lp-defib', 'Defibrilace: manuál a AED', 14, 'Bezpečná defibrilace krok za krokem, energie a umístění padů.', [
      P('Defibrilace je **jediná** léčba, která ukončí fibrilaci komor (VF) a bezpulzovou komorovou tachykardii (pVT). Každá minuta zdržení snižuje šanci na přežití o 7–10 %. LIFEPAK 15 je **bifázický** přístroj – výchozí energie podle protokolu obvykle **200 J, 300 J, 360 J** (stupňování).'),
      T(['Umístění padů', 'Kdy'], [
        ['Anterolaterální: pod pravou klíční kost + levý bok (pod podpaží, střední axilární čára)', 'Standard, nejrychlejší'],
        ['Anteroposteriorní: levý hrudník vpředu + mezi lopatky vzadu', 'Kardiostimulace, děti, kardioverze síní, „vector change“ u refrakterní VF'],
        ['Kardiostimulátor / ICD pod kůží', 'Pad alespoň 8 cm od přístroje'],
      ]),
      S('Manuální defibrilace (AHA)', [
        'KPR běží, nalep pady (kůže suchá, oholit hustý porost, sundat náplasti s léky).',
        '**Pauza v kompresích max. 10 s** – podívej se na rytmus.',
        'VF / pVT → pokračuj v kompresích, **zatímco nabíjíš** (CHARGE).',
        'Ohlas: „**Všichni pryč, kyslík pryč!**“ – zkontroluj, že se nikdo nedotýká pacienta ani nosítek.',
        'Výboj (SHOCK) a **okamžitě** pokračuj kompresemi 2 minuty – nekontroluj pulz hned po výboji.',
        'Po 2 minutách kontrola rytmu, střídání komprimujícího.',
      ]),
      ECG('vf', 'Hrubá fibrilace komor – defibrilovat.'),
      B('danger', 'Bezpečnost', 'Kyslíkovou masku nebo vak odpoj a odlož **aspoň 1 m** od hrudníku. Mokrý pacient – osušit hrudník. Kov (nosítka, zábradlí) se nesmí dotýkat pacienta ani tebe.'),
      B('aha', 'AED režim', 'LIFEPAK umí i AED režim – analyzuje sám a hlasem vede. Pro posádku ALS je rychlejší **manuální režim**: kratší pauzy v kompresích.'),
      P('**Refrakterní VF** (3 a více výbojů bez úspěchu): zkontroluj pady, zvaž **změnu vektoru** (přelepit na anteroposteriorní). AHA připouští i dvojitou sekvenční defibrilaci (dva přístroje) – podle místního protokolu.'),
    ], [
      Q('Kdy začít nabíjet defibrilátor?', ['Až po přerušení kompresí', 'Během kompresí, aby pauza byla co nejkratší', 'Po kontrole pulzu', 'Po podání adrenalinu'], 1, 'Nabíjení během KPR zkracuje „perišokovou pauzu“, která rozhoduje o přežití.'),
      Q('Co uděláš hned po výboji?', ['Zkontroluješ pulz', 'Podíváš se na monitor', 'Okamžitě pokračuješ v kompresích 2 minuty', 'Podáš amiodaron'], 2, 'Srdce po výboji často chvíli nepumpuje – komprese hned pokračují.'),
      Q('Rytmus na obrázku je:', ['Asystolie', 'Fibrilace komor', 'Sinusová tachykardie', 'Flutter síní'], 1, 'Chaotická křivka bez QRS komplexů = VF.', { ecg: 'vf' }),
      Q('Pad u pacienta s kardiostimulátorem pod klíční kostí dáš:', ['Přímo na přístroj', 'Aspoň 8 cm od přístroje nebo anteroposteriorně', 'Na břicho', 'Nedefibruješ vůbec'], 1, 'Přímo přes přístroj se energie odvede a přístroj se může poškodit.'),
    ]),

    L('lp-sync-pace', 'Synchronizovaná kardioverze a kardiostimulace', 15, 'Kdy a jak zapnout SYNC, jaké energie, jak nastavit transkutánní stimulaci.', [
      P('**Synchronizovaná kardioverze** je výboj načasovaný na vrchol R. Kdyby výboj dopadl do vlny T (zranitelná fáze), vyvolal by fibrilaci komor. Používá se u **nestabilních tachykardií s pulzem**.'),
      S('Kardioverze krok za krokem', [
        'Pady, kyslík, žilní vstup, připrav odsávačku.',
        '**Sedace a analgezie**, pokud to stav dovolí (např. midazolam + fentanyl / ketamin).',
        'Stiskni **SYNC** – nad každým QRS se objeví značka. Pokud značky sedí na T vlnách, změň svod nebo zesílení.',
        'Zvol energii, nabij, „všichni pryč“, **drž tlačítko výboje**, dokud přístroj nevystřelí na další R.',
        'Po každém výboji se SYNC na LIFEPAKu může vypnout – **znovu ho zapni** před dalším výbojem.',
        'Když rytmus přejde do VF → **vypni SYNC** a defibriluj.',
      ]),
      T(['Rytmus (AHA, bifázicky)', 'Počáteční energie'], [
        ['Úzký pravidelný (SVT, flutter)', '50–100 J'],
        ['Úzký nepravidelný (fibrilace síní)', '120–200 J'],
        ['Široký pravidelný (monomorfní VT s pulzem)', '100 J'],
        ['Široký nepravidelný / polymorfní VT', 'NE synchronizovat – defibrilační energie'],
      ], 'Energie kardioverze'),
      P('**Transkutánní kardiostimulace (pacing)** – u symptomatické bradykardie, která neodpoví na atropin nebo když atropin nepomůže (vysoký AV blok).'),
      S('Nastavení stimulace', [
        'Pady **anteroposteriorně**, 4svodový kabel musí být napojený (v režimu „demand“ přístroj vidí vlastní stahy).',
        'Analgezie / sedace – stimulace bolí.',
        'Frekvence **60–70/min**.',
        'Proud zvyšuj od 0 mA, dokud za každým hrotem nenásleduje široký QRS (**elektrické zachycení**, capture), pak +10 % rezerva. Obvykle 40–80 mA.',
        '**Ověř mechanické zachycení:** hmatný pulz na femorální tepně odpovídá nastavené frekvenci, zlepší se tlak.',
      ]),
      ECG('paced', 'Úspěšná stimulace: hrot (spike) a za ním široký QRS – elektrické zachycení.'),
      ECG('pacefail', 'Selhání zachycení: hrot bez QRS. Zvyš proud.'),
      B('tip', 'Pulz kontroluj na stehně', 'Svalové záškuby od stimulace na hrudníku a krku napodobují pulz na krkavici. Pulz hodnoť na **femorální tepně**.'),
    ], [
      Q('Proč musí být kardioverze synchronizovaná?', ['Aby byla méně bolestivá', 'Aby výboj nedopadl na vlnu T a nevyvolal fibrilaci komor', 'Aby šetřila baterii', 'Kvůli rychlejšímu nabíjení'], 1, 'Výboj ve zranitelné fázi (vlna T) může spustit VF.'),
      Q('Nestabilní pacient s fibrilací síní – počáteční energie kardioverze (bifázicky)?', ['50 J', '120–200 J', '360 J nesynchronizovaně', '10 J'], 1, 'AHA: nepravidelný úzký komplex 120–200 J.'),
      Q('Při stimulaci vidíš hroty bez následného QRS. Co uděláš?', ['Snížíš proud', 'Zvýšíš proud, dokud nezískáš zachycení', 'Vypneš stimulaci', 'Podáš adenosin'], 1, 'Hrot bez QRS = chybí elektrické zachycení – je potřeba víc mA.', { ecg: 'pacefail' }),
      Q('Kde nejlépe ověříš mechanické zachycení při stimulaci?', ['Na krkavici', 'Na femorální tepně', 'Na monitoru', 'Podle SpO₂'], 1, 'Záškuby svalů krku klamou – femorální pulz je spolehlivější.'),
      Q('Polymorfní komorová tachykardie, pacient bez pulzu. Jaký výboj?', ['Synchronizovaná kardioverze 100 J', 'Defibrilace (nesynchronizovaně)', 'Kardiostimulace', 'Žádný'], 1, 'Polymorfní VT nemá stálé R, na které by se dalo synchronizovat – defibrilace.'),
    ]),

    L('lp-nibp-data', 'Tlak, teplota, trendy a předání dat', 8, 'NIBP, invazivní tlak, teplota a Code Summary pro předání.', [
      P('**NIBP** (neinvazivní tlak) nastav na automatické měření – u nestabilního pacienta **každé 3–5 minut**. Měření selhává při třesu, pohybu sanitky a u velmi nízkého tlaku – tehdy hmatej pulz a hodnoť klinicky.'),
      T(['Pulz hmatný na', 'Orientační systolický tlak'], [
        ['A. radialis (zápěstí)', 'zhruba nad 80 mmHg'],
        ['A. femoralis (třísla)', 'zhruba nad 70 mmHg'],
        ['A. carotis (krk)', 'zhruba nad 60 mmHg'],
      ], 'Orientační odhad (není přesný – berme ho jen jako vodítko)'),
      P('**Střední arteriální tlak (MAP)** = (systolický + 2 × diastolický) / 3. Cíl u šoku a po ROSC je **MAP ≥ 65 mmHg**. LIFEPAK ho počítá sám.'),
      P('**Teplota:** hypotermie zhoršuje krvácení (koagulopatie) a mění léčbu zástavy. U traumatu chraň pacienta před chladem od první minuty.'),
      B('tip', 'Code Summary', 'Po zásahu vytiskni / odešli *Code Summary* – obsahuje časy výbojů, energie, rytmy a události. Při předání v nemocnici je to nejpřesnější záznam toho, co se dělo.'),
    ], [
      Q('Jak často měřit NIBP u nestabilního pacienta?', ['Jednou na začátku', 'Každé 3–5 minut', 'Každou hodinu', 'Jen v nemocnici'], 1, 'Trend tlaku je u nestabilního pacienta klíčový.'),
      Q('Jaký je cílový MAP u šoku a po ROSC?', ['Alespoň 45 mmHg', 'Alespoň 65 mmHg', 'Alespoň 100 mmHg', 'Na MAP nezáleží'], 1, 'MAP ≥ 65 mmHg zajišťuje prokrvení orgánů.'),
    ]),
  ],
};

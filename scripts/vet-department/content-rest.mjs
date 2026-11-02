// Hodnosti, postup, testy, druh záznamu, ceník a veřejný web veterinárního oddělení
export const RANKS = [
  { name: 'Veterinary Assistant', stage: 'Zácvik — příjem, fixace, vitální funkce' },
  { name: 'Veterinary Technician', stage: 'Ošetřovatelská péče, léky podle ordinace' },
  { name: 'Veterinarian', stage: 'Samostatný veterinář' },
  { name: 'Senior Veterinarian', stage: 'Složité případy, zácvik' },
];

// assignedTo: index hodnosti v RANKS
export const TASKS = [
  // Veterinary Assistant
  { rank: 0, stage: 'Veterinary Assistant', title: 'Přečetl/a materiály O oddělení a Příjem a bezpečná manipulace', description: 'Zná, koho oddělení ošetřuje, jak se pacient dostane na příjem a zásady bezpečnosti.' },
  { rank: 0, stage: 'Veterinary Assistant', title: 'Bezpečně zafixuje psa i kočku a nasadí psovi náhubek', description: 'Ví, kdy náhubek nasadit nelze (dušnost, zvracení, přehřátí, poranění tlamy).' },
  { rank: 0, stage: 'Veterinary Assistant', title: 'Změří vitální funkce psa a kočky a pozná odchylky', description: 'Srdeční a dechová frekvence, teplota, CRT, barva sliznic, hmotnost.' },
  { rank: 0, stage: 'Veterinary Assistant', title: 'Provede rychlou triáž a primární vyšetření ABCDE', description: '' },
  { rank: 0, stage: 'Veterinary Assistant', title: 'Asistoval/a u 3 vyšetření', description: 'Pod dohledem veterináře nebo technika.' },
  // Veterinary Technician
  { rank: 1, stage: 'Veterinary Technician', title: 'Zavede nitrožilní kanylu u psa i kočky', description: '' },
  { rank: 1, stage: 'Veterinary Technician', title: 'Spočítá dávku léku a šokový bolus podle hmotnosti', description: 'Bez chyby na 3 modelových příkladech.' },
  { rank: 1, stage: 'Veterinary Technician', title: 'Zvládá KPR podle RECOVER', description: 'Uložení, komprese 100–120/min, dýchání 10/min, cykly po 2 minutách, adrenalin.' },
  { rank: 1, stage: 'Veterinary Technician', title: 'Zná první pomoc u úpalu, otravy a kontaktu K9 s drogami', description: 'Včetně podání naloxonu a vlastní bezpečnosti.' },
  { rank: 1, stage: 'Veterinary Technician', title: 'Složil/a test oddělení — Základy a Akutní stavy', description: 'Úspěšnost aspoň 80 %.' },
  // Veterinarian
  { rank: 2, stage: 'Veterinarian', title: 'Samostatně vede vyšetření a píše Veterinární zprávu', description: 'Aspoň 3 kompletní zprávy schválené Senior Veterinarianem nebo Chiefem.' },
  { rank: 2, stage: 'Veterinarian', title: 'Pozná a stabilizuje torzi žaludku (GDV)', description: 'Modelová situace — příznaky, infuze, dekomprese, rozhodnutí o operaci.' },
  { rank: 2, stage: 'Veterinarian', title: 'Ošetří střelné poranění služebního psa', description: 'Modelová situace na místě zásahu i na oddělení.' },
  { rank: 2, stage: 'Veterinarian', title: 'Posoudí způsobilost K9 ke službě', description: 'Preventivní prohlídka nebo kontrola po zranění se zápisem do zprávy.' },
  { rank: 2, stage: 'Veterinarian', title: 'Složil/a test oddělení — Léky a K9', description: 'Úspěšnost aspoň 80 %.' },
  // Senior Veterinarian
  { rank: 3, stage: 'Senior Veterinarian', title: 'Zaškolil/a nového Veterinary Assistanta', description: 'Od prvního dne po splnění jeho postupu.' },
  { rank: 3, stage: 'Senior Veterinarian', title: 'Vede tým při KPR a složitém případu', description: '' },
  { rank: 3, stage: 'Senior Veterinarian', title: 'Udělal/a instruktáž první pomoci pro psovody K9', description: 'Krvácení, úpal, kontakt s drogami, co mít ve voze.' },
];

export const QUESTION_SECTIONS = [
  {
    title: 'Základy a bezpečnost',
    questions: [
      ['Kdy psovi NEnasadíš náhubek?', 'Při dušnosti, zvracení, přehřátí a poranění hlavy nebo tlamy.'],
      ['Jak bezpečně zafixuješ kočku?', 'Zabalím ji do ručníku („burrito“) — hlava ven, tlapky uvnitř.'],
      ['Jaká je normální srdeční frekvence velkého psa?', '60–100 za minutu.'],
      ['Jaká je normální srdeční frekvence kočky?', '140–220 za minutu.'],
      ['Jaká je normální teplota psa?', '38,0–39,2 °C (rektálně).'],
      ['Jaká je normální dechová frekvence psa?', '10–30 za minutu.'],
      ['Co je CRT a jaká je normální hodnota?', 'Doba návratu kapilárního plnění — po stlačení dásně se barva vrátí do 2 sekund.'],
      ['Co znamenají bledé sliznice?', 'Šok, krvácení nebo anémii.'],
      ['Co znamenají cihlově červené sliznice?', 'Přehřátí, sepsi nebo otravu oxidem uhelnatým.'],
      ['Proč je kočka dýchající s otevřenou tlamou vážný stav?', 'Kočky normálně dýchají nosem — dýchání tlamou znamená vážnou dušnost.'],
      ['Co zkontroluješ v primárním vyšetření ABCDE?', 'A dýchací cesty, B dýchání, C oběh (puls, CRT, krvácení), D vědomí a neurologii, E celkové vyšetření včetně teploty.'],
      ['Proč zvíře před podáním léků vážíš?', 'Léky a infuze se dávkují na kilogram hmotnosti.'],
      ['Které lidské léky proti bolesti nesmíš dát kočce?', 'Paracetamol (smrtelně jedovatý), ani ibuprofen nebo diklofenak.'],
      ['Jaké jsou kategorie rychlé triáže?', 'Akutní (hned), naléhavé (do 30 minut), stabilní.'],
    ],
  },
  {
    title: 'Akutní stavy a KPR',
    questions: [
      ['Jaká je frekvence kompresí při KPR u psa a kočky?', '100–120 za minutu.'],
      ['Jak hluboko stlačuješ hrudník?', 'O 1/3 až 1/2 šířky hrudníku a necháš ho úplně vrátit.'],
      ['Kam dáš ruce u psa s úzkým hlubokým hrudníkem a u kočky?', 'Přímo nad srdce (za loktem).'],
      ['Kolik dechů za minutu podáváš intubovanému zvířeti při KPR?', '10 dechů za minutu.'],
      ['Jak dlouhý je jeden cyklus KPR?', '2 minuty, pak krátké zhodnocení a výměna toho, kdo stlačuje.'],
      ['Jaká je dávka adrenalinu při KPR?', '0,01 mg/kg i.v. každý druhý cyklus (3–5 minut).'],
      ['Při jaké teplotě zastavíš chlazení psa s úpalem?', 'Při 39,4 °C.'],
      ['Proč nechladíme ledovou vodou?', 'Stáhne cévy v kůži, zhorší odvod tepla a hrozí podchlazení.'],
      ['Jaké jsou příznaky torze žaludku (GDV)?', 'Nafouklé bubnovité břicho, marné pokusy o zvracení, slintání, neklid, příznaky šoku.'],
      ['U kterých psů hrozí GDV nejvíc?', 'U velkých psů s hlubokým hrudníkem — německý ovčák, malinois, dogy, rotvajleři.'],
      ['Co uděláš s vyhřezlými orgány při ráně na břiše?', 'Netlačím je zpět, překryji je vlhkým sterilním obvazem.'],
      ['Proč zůstává zvíře po dopravní nehodě na pozorování, i když vypadá v pořádku?', 'Vnitřní krvácení a poranění se mohou projevit až později (12–24 hodin).'],
      ['Kdy nevyvoláš zvracení při otravě?', 'U zvířete v bezvědomí, u žíravin, ropných látek a ostrých předmětů, a obvykle po více než 1–2 hodinách.'],
      ['Které otravy jsou nebezpečné pro psy, a ne tolik pro lidi?', 'Čokoláda (teobromin), xylitol, hrozny a rozinky.'],
      ['Proč je nebezpečný jed na hlodavce?', 'Způsobuje krvácení, které se objeví až za několik dní; protilátka je vitamin K1.'],
    ],
  },
  {
    title: 'Léky a dávkování',
    questions: [
      ['Jaká je dávka naloxonu u psa?', '0,04 mg/kg i.v. nebo i.m., případně 4 mg intranazálně; lze opakovat.'],
      ['Proč může být nutné naloxon opakovat?', 'Účinek naloxonu trvá kratší dobu než účinek opioidu.'],
      ['Jaký je šokový bolus u psa a u kočky?', 'Pes 15–20 ml/kg, kočka 5–10 ml/kg krystaloidu během 15 minut.'],
      ['Jaká je dávka atropinu?', '0,04 mg/kg i.v.'],
      ['Kdy nepodáš meloxikam?', 'U dehydratovaného zvířete, v šoku, při poškození ledvin nebo krvácení do trávicího traktu.'],
      ['Který opioid je vhodný pro kočky?', 'Buprenorfin 0,01–0,02 mg/kg.'],
      ['Čím vyvoláš zvracení u psa a čím u kočky?', 'Pes apomorfin 0,03 mg/kg i.v.; kočka dexmedetomidin 7 µg/kg i.m.'],
      ['Čím zastavíš křeče, když nejde zavést kanyla?', 'Midazolam 0,2–0,5 mg/kg i.m. nebo do nosu (případně diazepam rektálně).'],
      ['Jaké antibiotikum podáš u střelné rány?', 'Cefazolin 22 mg/kg i.v.'],
      ['Spočítej šokový bolus pro psa vážícího 30 kg.', '450–600 ml krystaloidu během 15 minut (15–20 ml/kg).'],
      ['Spočítej dávku naloxonu i.v. pro psa vážícího 32 kg.', '1,28 mg (0,04 mg/kg).'],
      ['Proč nesmí kočka dostat antiparazitikum pro psy s permetrinem?', 'Permetrin je pro kočky jedovatý — svalový třes a křeče.'],
    ],
  },
  {
    title: 'Služební psi (K9)',
    questions: [
      ['Proč ošetřuješ služebního psa vždy s psovodem?', 'Psovod psa zná, uklidní ho a pomůže s fixací; zná i průběh zásahu.'],
      ['Na co se zeptáš psovoda po zranění psa?', 'Co se stalo a kdy, jak se pes choval, co dostal a jestli mohl něco spolknout (drogy, chemikálie).'],
      ['Jaké jsou příznaky kontaktu K9 s opioidy?', 'Útlum, potácení, zpomalené dýchání, pomalé srdce, malé zornice, bezvědomí.'],
      ['Jak se chráníš při ošetření psa po kontaktu s drogou?', 'Rukavice, nesahám na prášek na srsti, psa umyji.'],
      ['Co dělá veterinář s ranou na hrudníku na místě zásahu?', 'Přelepí ji neprodyšně a sleduje dýchání (riziko pneumotoraxu).'],
      ['Kdy použiješ turniket u psa?', 'Jen u končetiny při život ohrožujícím krvácení — a zapíšu čas přiložení.'],
      ['Jak často chodí služební pes na preventivní prohlídku?', 'Dvakrát ročně a vždy po zranění nebo nemoci před návratem do služby.'],
      ['Jaké jsou možnosti posudku způsobilosti ke službě?', 'Způsobilý, dočasně nezpůsobilý (s datem kontroly), nezpůsobilý.'],
      ['Co by měl mít psovod ve voze na první pomoc psovi?', 'Náhubek, obvazy, hemostatický obvaz, fyziologický roztok, naloxon, chlazení, deku nebo nosítka.'],
      ['Jak předejít torzi žaludku u K9?', 'Nekrmit těsně před zásahem a výcvikem, menší porce víckrát denně, zvážit preventivní gastropexi.'],
    ],
  },
];

// Veterinární zpráva jako klikačka: dlaždice a přepínače, psaní jen tam, kde je potřeba
export const RECORD_TYPE = {
  name: 'Veterinární zpráva',
  prefix: 'VET',
  subjectLabel: 'Pacient (jméno zvířete)',
  visibility: 'department',
  priceMode: 'optional',
  fields: [
    { type: 'heading', label: 'Pacient' },
    { type: 'tiles', label: 'Druh', options: ['Pes', 'Kočka', 'Jiné'], required: true },
    { type: 'yesno', label: 'Služební pes (K9)' },
    { type: 'registry', label: 'Číslo mikročipu', help: '15 číslic ze čtečky. Podle čísla se zpráva sama zařadí do kartotéky. Když zvíře čip nemá, nech prázdné.' },
    { type: 'tiles', label: 'Plemeno', options: ['Německý ovčák', 'Belgický ovčák (malinois)', 'Labradorský retrívr', 'Rotvajler', 'Dobrman', 'Bígl', 'Kříženec', 'Malé plemeno', 'Evropská krátkosrstá kočka', 'Perská kočka', 'Mainská mývalí kočka', 'Jiné'] },
    { type: 'tiles', label: 'Hmotnost', options: ['Do 5 kg', '5–10 kg', '10–20 kg', '20–30 kg', '30–40 kg', 'Nad 40 kg'] },
    { type: 'text', label: 'Majitel / psovod', required: true },
    { type: 'date', label: 'Datum vyšetření', required: true },
    { type: 'heading', label: 'Důvod návštěvy' },
    { type: 'tiles', label: 'Důvod', required: true, options: ['Úraz', 'Střelné / bodné poranění', 'Dopravní nehoda', 'Otrava / kontakt s drogou', 'Přehřátí', 'Nafouklé břicho (GDV)', 'Zvracení / průjem', 'Kulhání', 'Dušnost', 'Křeče', 'Preventivní prohlídka', 'Očkování / čipování', 'Kastrace', 'Jiné'] },
    { type: 'multi', label: 'Okolnosti', options: ['Při policejním zásahu', 'Při výcviku', 'Doma', 'Na ulici', 'V přírodě', 'Sražení autem', 'Pád z výšky', 'Napadení jiným zvířetem', 'Pozření neznámé látky', 'Zavřený v autě', 'Náhlé zhoršení', 'Plánovaná návštěva'] },
    { type: 'heading', label: 'Stav zvířete' },
    { type: 'choice', label: 'Vědomí', options: ['Při vědomí', 'Zmatené / apatické', 'Bezvědomí'] },
    { type: 'choice', label: 'Dýchání', options: ['Normální', 'Zrychlené', 'Dušnost', 'Nedýchá'] },
    { type: 'choice', label: 'Sliznice', options: ['Růžové', 'Bledé', 'Cihlově červené', 'Modré', 'Žluté'] },
    { type: 'choice', label: 'CRT', options: ['Pod 2 s', 'Nad 2 s'] },
    { type: 'choice', label: 'Bolest', options: ['Žádná', 'Mírná', 'Střední', 'Silná'] },
    { type: 'choice', label: 'Teplota', options: ['Pod 37 °C', '37–38 °C', '38–39,2 °C (norma)', '39,3–41 °C', 'Nad 41 °C'] },
    { type: 'choice', label: 'Srdeční frekvence', options: ['Pomalá', 'Normální', 'Zrychlená', 'Nehmatná'] },
    { type: 'choice', label: 'Dechová frekvence', options: ['Pomalá', 'Normální', 'Zrychlená'] },
    { type: 'multi', label: 'Nálezy', options: ['Bez nálezu', 'Rána', 'Krvácení', 'Zlomenina', 'Kulhání', 'Bolestivé břicho', 'Nafouklé břicho', 'Dehydratace', 'Popálenina', 'Poranění tlapky', 'Cizí těleso', 'Zvracení', 'Průjem', 'Šok', 'Neurologické příznaky'] },
    { type: 'heading', label: 'Ošetření' },
    { type: 'multi', label: 'Provedeno', options: ['Náhubek / fixace', 'Kanylace', 'Infuze', 'Kyslík', 'Analgezie', 'Sedace', 'Antibiotika', 'Ošetření rány', 'Šití', 'Dlaha / obvaz', 'Rentgen', 'Výplach', 'Vyvolání zvracení', 'Aktivní uhlí', 'Chlazení', 'KPR', 'Operace', 'Očkování', 'Čipování', 'Kastrace'] },
    { type: 'multi', label: 'Podané léky', help: 'Dávky podle stránky Léky a dávkování.', options: ['Metadon', 'Butorfanol', 'Buprenorfin', 'Meloxikam', 'Dexmedetomidin', 'Diazepam', 'Midazolam', 'Naloxon', 'Adrenalin', 'Atropin', 'Kyselina tranexamová', 'Maropitant', 'Apomorfin', 'Cefazolin', 'Amoxicilin s kys. klavulanovou', 'Furosemid', 'Vitamin K1', 'Infuze krystaloidů'] },
    { type: 'multi', label: 'Diagnóza', required: true, options: ['Střelné poranění', 'Bodné poranění', 'Tržná rána', 'Kousnutí jiným zvířetem', 'Zlomenina končetiny', 'Pohmoždění', 'Poranění tlapky', 'Popálenina', 'Úpal', 'Otrava', 'Intoxikace opioidy', 'Torze žaludku (GDV)', 'Gastroenteritida', 'Hemoragický šok', 'Poranění hrudníku', 'Zdravý (preventivní péče)', 'Jiné'] },
    { type: 'heading', label: 'Výsledek' },
    { type: 'tiles', label: 'Výsledek ošetření', required: true, options: ['Propuštěn domů', 'Vrácen do služby', 'Hospitalizace', 'Předán na operaci', 'Uhynul / eutanazie'] },
    { type: 'choice', label: 'Způsobilost ke službě (K9)', options: ['Neposuzuje se', 'Způsobilý', 'Dočasně nezpůsobilý', 'Nezpůsobilý'] },
    { type: 'multi', label: 'Doporučení', options: ['Klidový režim', 'Omezit pohyb na 2 týdny', 'Převaz rány', 'Ochranný límec', 'Léky podle předpisu', 'Dieta', 'Sledovat příjem vody a jídla', 'Při zhoršení ihned přijet', 'Dočasně mimo službu', 'Přeočkování podle plánu'] },
    { type: 'tiles', label: 'Kontrola', options: ['Není potřeba', 'Za 3 dny', 'Za týden', 'Za 2 týdny', 'Za měsíc'] },
    { type: 'textarea', label: 'Poznámka', help: 'Nepovinné — jen když je potřeba dopsat něco, co v nabídce není.' },
  ],
};

// Vstupní / pravidelná prohlídka služebního psa → osvědčení o zdravotní způsobilosti (klikací checklist)
const STATUS = ['Platné', 'Podáno dnes', 'Chybí'];
const OK = ['V pořádku', 'Nález'];
export const CERT_TYPE = {
  name: 'Osvědčení o zdravotní způsobilosti služebního psa',
  prefix: 'OSV',
  subjectLabel: 'Služební pes (jméno)',
  visibility: 'department',
  priceMode: 'optional',
  fields: [
    { type: 'heading', label: 'Identifikace psa' },
    { type: 'tiles', label: 'Druh prohlídky', required: true, options: ['Vstupní (nový pes)', 'Pravidelná (půlroční)', 'Po zranění / nemoci', 'Před vyřazením ze služby'] },
    { type: 'tiles', label: 'Plemeno', required: true, options: ['Německý ovčák', 'Belgický ovčák (malinois)', 'Holandský ovčák', 'Labradorský retrívr', 'Anglický špringršpaněl', 'Bloodhound', 'Jiné'] },
    { type: 'tiles', label: 'Pohlaví', options: ['Pes', 'Pes kastrovaný', 'Fena', 'Fena kastrovaná'] },
    { type: 'tiles', label: 'Věk', options: ['Do 1 roku', '1–2 roky', '2–4 roky', '4–6 let', '6–8 let', 'Nad 8 let'] },
    { type: 'multi', label: 'Specializace', options: ['Vyhledávání drog', 'Vyhledávání výbušnin', 'Pachové stopy', 'Pátrání po osobách', 'Zadržení osob (obrana)', 'Hlídkový pes'] },
    { type: 'text', label: 'Psovod', required: true },
    { type: 'choice', label: 'Mikročip', required: true, options: ['Načten — odpovídá', 'Chyběl — čipováno dnes', 'Nečitelný'] },
    { type: 'registry', label: 'Číslo mikročipu', help: '15 číslic ze čtečky (u nově čipovaného psa číslo nového čipu). Podle čísla se osvědčení zařadí do kartotéky.' },
    { type: 'date', label: 'Datum prohlídky', required: true },
    { type: 'heading', label: 'Očkování a prevence' },
    { type: 'choice', label: 'Vzteklina', required: true, options: STATUS },
    { type: 'choice', label: 'Kombinovaná vakcína (psinka, parvoviróza, hepatitida)', required: true, options: STATUS },
    { type: 'choice', label: 'Leptospiróza', required: true, options: STATUS },
    { type: 'choice', label: 'Psincový kašel', options: STATUS },
    { type: 'choice', label: 'Odčervení', options: STATUS },
    { type: 'choice', label: 'Ochrana proti blechám a klíšťatům', options: STATUS },
    { type: 'choice', label: 'Test na srdeční červy', options: ['Negativní', 'Pozitivní', 'Neprovedeno'] },
    { type: 'heading', label: 'Klinické vyšetření' },
    { type: 'tiles', label: 'Hmotnost', options: ['Do 20 kg', '20–25 kg', '25–30 kg', '30–35 kg', '35–40 kg', 'Nad 40 kg'] },
    { type: 'choice', label: 'Tělesná kondice', required: true, options: ['Podvyživený', 'Ideální', 'Nadváha', 'Obezita'] },
    { type: 'choice', label: 'Oči', options: OK },
    { type: 'choice', label: 'Uši', options: OK },
    { type: 'choice', label: 'Zuby a dutina ústní', options: OK },
    { type: 'choice', label: 'Srdce (poslech)', options: OK },
    { type: 'choice', label: 'Plíce (poslech)', options: OK },
    { type: 'choice', label: 'Kůže a srst', options: OK },
    { type: 'choice', label: 'Tlapky a drápy', options: OK },
    { type: 'choice', label: 'Břicho (pohmat)', options: OK },
    { type: 'choice', label: 'Mízní uzliny', options: OK },
    { type: 'multi', label: 'Nálezy', options: ['Zubní kámen', 'Zlomený zub', 'Zánět zevního zvukovodu', 'Zánět spojivek', 'Srdeční šelest', 'Kožní infekce / alergie', 'Prasklé polštářky', 'Nadváha', 'Zvětšené uzliny', 'Jiné'] },
    { type: 'heading', label: 'Pohybový aparát' },
    { type: 'choice', label: 'Chůze a postoj', options: OK },
    { type: 'choice', label: 'Kyčle (RTG)', required: true, options: ['Bez dysplazie', 'Mírná dysplazie', 'Těžká dysplazie', 'Neprovedeno'] },
    { type: 'choice', label: 'Lokty (RTG)', required: true, options: ['Bez dysplazie', 'Mírná dysplazie', 'Těžká dysplazie', 'Neprovedeno'] },
    { type: 'choice', label: 'Páteř', options: OK },
    { type: 'choice', label: 'Zátěžový test', required: true, options: ['Zvládl bez obtíží', 'Zvládl s obtížemi', 'Nezvládl'] },
    { type: 'heading', label: 'Laboratoř a prevence' },
    { type: 'choice', label: 'Krevní obraz', options: ['V normě', 'Odchylky', 'Neprovedeno'] },
    { type: 'choice', label: 'Biochemie krve', options: ['V normě', 'Odchylky', 'Neprovedeno'] },
    { type: 'choice', label: 'Vyšetření moči', options: ['V normě', 'Odchylky', 'Neprovedeno'] },
    { type: 'choice', label: 'Gastropexe (prevence torze žaludku)', options: ['Provedena', 'Doporučena', 'Není potřeba'] },
    { type: 'heading', label: 'Závěr' },
    { type: 'tiles', label: 'Zdravotní způsobilost ke službě', required: true, options: ['Způsobilý', 'Způsobilý s omezením', 'Dočasně nezpůsobilý', 'Nezpůsobilý'] },
    { type: 'multi', label: 'Omezení', options: ['Bez omezení', 'Jen lehká zátěž', 'Bez zadržení osob', 'Bez práce v horku', 'Do kontroly mimo výcvik', 'Po doočkování'] },
    { type: 'validity', label: 'Platnost osvědčení', required: true, options: ['6 měsíců', '12 měsíců', 'Do kontroly'] },
    { type: 'tiles', label: 'Další prohlídka', options: ['Za 6 měsíců', 'Za 12 měsíců', 'Po doléčení', 'Po doočkování'] },
    { type: 'textarea', label: 'Poznámka', help: 'Nepovinné — jen když je potřeba dopsat něco, co v nabídce není.' },
  ],
};

export const PRICE_SECTION = {
  name: 'Veterinární péče',
  items: [
    ['Vyšetření zvířete', 1, ''],
    ['Kontrolní vyšetření', 1, ''],
    ['Ošetření drobné rány', 1, ''],
    ['Ošetření hluboké rány se šitím', 1, ''],
    ['Ošetření střelného nebo bodného poranění', 1, ''],
    ['Rentgen', 1, ''],
    ['Ošetření zlomeniny (dlaha, obvaz)', 1, ''],
    ['Operace (velký zákrok)', 1, 'např. torze žaludku, operace zlomeniny'],
    ['Kastrace psa', 1, ''],
    ['Kastrace kočky', 1, ''],
    ['Očkování', 1, ''],
    ['Čipování', 1, ''],
    ['Léčba otravy', 1, ''],
    ['Hospitalizace (za den)', 1, ''],
    ['Posudek způsobilosti K9 ke službě', 1, ''],
  ],
};

export const PUBLIC_PAGE = {
  nameCs: 'Veterinární oddělení',
  summary: 'Péče o služební psy policejních složek i o domácí mazlíčky obyvatel Los Santos — úrazy, akutní stavy, prevence a očkování.',
  description: `## Kdo jsme
Veterinární oddělení Pillbox Hill Medical Center se stará o **služební psy (K9)** policejních složek a o **psy a kočky** obyvatel Los Santos.

## S čím vám pomůžeme
- **Úrazy a akutní stavy** — zranění, zlomeniny, otravy, přehřátí, nafouklé břicho u velkých psů.
- **Prevence** — očkování, odčervení, čipování, kastrace.
- **Služební psi** — ošetření po zásahu, preventivní prohlídky a posudky způsobilosti ke službě.

## Když se něco stane
- **Zvíře nedýchá, krvácí, má křeče nebo nafouklé břicho?** Přijeďte hned na urgentní příjem — zavoláme veterináře.
- **Pozřelo něco jedovatého** (čokoláda, žvýkačky s xylitolem, jed na hlodavce, lidské léky)? Nečekejte na příznaky.
- Zraněné zvíře může kousnout i vlastního majitele — manipulujte s ním opatrně.

## Užitečné rady
- **Nikdy nenechávejte psa v zavřeném autě** — i při mírném počasí hrozí přehřátí.
- **Lidské léky zvířatům nepodávejte.** Paracetamol je pro kočky smrtelný.
- Přípravky proti blechám pro psy **nepoužívejte u koček**.`,
};

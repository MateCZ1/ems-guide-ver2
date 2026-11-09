import { P, ECG, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'deti', title: 'Děti (PALS)', summary: 'Odlišnosti dětí, normy podle věku, dávkování podle hmotnosti, pediatrická resuscitace a arytmie.',
  lessons: [
    L('de-hodnoceni', 'Hodnocení dítěte a normy', 14, 'Pediatrický hodnotící trojúhelník a čísla, která potřebuješ.', [
      T(['Pediatrický trojúhelník (PAT)', 'Na co se díváš ode dveří'], [
        ['Vzhled', 'Tonus, interakce, utěšitelnost, pohled, řeč / pláč („TICLS“)'],
        ['Dýchání', 'Zvuky, zatahování, pozice (tripod), alární souhyby'],
        ['Barva kůže', 'Bledost, mramorování, cyanóza'],
      ]),
      T(['Věk', 'Tep / min', 'Dech / min', 'Min. systolický tlak'], [
        ['Novorozenec', '100–180', '30–60', '60'],
        ['Kojenec (do 1 roku)', '100–160', '30–53', '70'],
        ['Batole (1–3)', '98–140', '22–37', '70 + 2 × věk'],
        ['Předškolní (3–5)', '80–120', '20–28', '70 + 2 × věk'],
        ['Školní (6–12)', '75–118', '18–25', '70 + 2 × věk (do 10 let), pak 90'],
        ['Dospívající', '60–100', '12–20', '90'],
      ]),
      P('**Hmotnost** (1–10 let): (věk + 4) × 2 kg. Lepší: **Broselowova páska** nebo aplikace – délka těla → hmotnost a dávky. **Hypotenze u dítěte je pozdní a předzástavová známka.**'),
      B('danger', 'Děti dlouho kompenzují', 'Tachykardie a prodloužený kapilární návrat jsou první. Bradykardie u dítěte = hypoxie, dokud se neprokáže opak → ventilace.'),
    ], [
      Q('Odhad hmotnosti 5letého dítěte?', ['10 kg', '18 kg', '30 kg', '40 kg'], 1, '(5 + 4) × 2 = 18.'),
      Q('Minimální systolický tlak 4letého?', ['50', '78 mmHg', '100', '120'], 1, '70 + 2 × 4.'),
      Q('Bradykardie u dítěte je nejčastěji způsobená:', ['Srdeční vadou', 'Hypoxií', 'Strachem', 'Horečkou'], 1, 'Řešením je ventilace s kyslíkem.'),
    ]),

    L('de-kpr', 'Pediatrická resuscitace a léky', 16, 'KPR, energie a dávky podle AHA PALS.', [
      T(['', 'Dítě / kojenec'], [
        ['Komprese : dechy', '**15:2** (dva zachránci), 30:2 (jeden)'],
        ['Hloubka', '1/3 předozadního průměru (kojenec ~4 cm, dítě ~5 cm)'],
        ['Frekvence', '100–120/min'],
        ['Se zajištěnými DC', '1 dech každé **2–3 s** (20–30/min), komprese nepřetržitě'],
        ['Kdy KPR', 'Bez pulzu, nebo **tep pod 60/min se známkami špatné perfuze** přes ventilaci'],
      ]),
      D([
        ['Adrenalin (0,1 mg/ml)', '**0,01 mg/kg = 0,1 ml/kg** i.v./i.o., max. 1 mg, á 3–5 min', 'Zástava'],
        ['Amiodaron', '5 mg/kg i.v./i.o. (max. 300 mg), až 3×', 'Refrakterní VF/pVT'],
        ['Lidokain', '1 mg/kg', 'Alternativa'],
        ['Defibrilace', '**2 J/kg**, pak **4 J/kg**, další ≥ 4 J/kg (max. 10 J/kg / dávka dospělého)', 'VF / pVT'],
        ['Adenosin', '0,1 mg/kg (max. 6 mg), pak 0,2 mg/kg (max. 12 mg)', 'SVT'],
        ['Synchronizovaná kardioverze', '0,5–1 J/kg, pak 2 J/kg', 'Nestabilní SVT / VT s pulzem'],
        ['Atropin', '0,02 mg/kg (max. 0,5 mg)', 'Bradykardie z vagu / AV blokády (po ventilaci a adrenalinu)'],
        ['Tekutiny', '10–20 ml/kg bolus, přehodnotit', 'Šok'],
        ['Glukóza 10 %', '5 ml/kg', 'Hypoglykémie'],
        ['Midazolam', '0,2 mg/kg i.n./i.m. (max. 10 mg)', 'Křeče'],
      ], 'PALS – dávky podle hmotnosti'),
      ECG('svt', 'SVT u kojence bývá nad 220/min, u dítěte nad 180/min, bez variability.'),
      B('tip', 'Výpočet nahlas', '20kg dítě: adrenalin 0,2 mg = **2 ml** roztoku 0,1 mg/ml; defibrilace 40 J, pak 80 J. Řekni dávku i objem nahlas, druhý člověk zkontroluje.'),
    ], [
      Q('Poměr kompresí a dechů u dítěte se dvěma zachránci?', ['30:2', '15:2', '3:1', '5:1'], 1, 'PALS 15:2.'),
      Q('Adrenalin pro 20kg dítě v zástavě?', ['1 mg', '0,2 mg (2 ml roztoku 0,1 mg/ml)', '0,02 mg', '2 mg'], 1, '0,01 mg/kg.'),
      Q('První energie defibrilace u 15kg dítěte?', ['15 J', '30 J', '150 J', '360 J'], 1, '2 J/kg.'),
      Q('Kdy u dítěte zahájit KPR, i když má pulz?', ['Tep pod 100', 'Tep pod 60 se známkami špatné perfuze přes ventilaci', 'Nikdy', 'Tep pod 80'], 1, 'Pediatrická specifika.'),
    ]),

    L('de-specifika', 'Dýchací cesty, šok, křeče a týrání u dětí', 14, 'Nejčastější kritické stavy dětí v terénu.', [
      T(['Stav', 'Poznáš', 'Postup'], [
        ['Krup', 'Štěkavý kašel, stridor, horečka, noc', 'Klid, dexametazon 0,6 mg/kg p.o./i.m., při klidovém stridoru **adrenalin nebulizace**'],
        ['Epiglotitida / bakteriální tracheitida', 'Toxické dítě, slinění, sedí v předklonu, tichý hlas', '**Nerozrušovat**, nic do pusy, kyslík „z dálky“, rychlý transport'],
        ['Cizí těleso', 'Náhlé dušení při jídle / hře', 'Kojenec: 5 úderů mezi lopatky + 5 stlačení hrudníku; dítě: Heimlich; bezvědomí: KPR + kontrola úst'],
        ['Bronchiolitida', 'Kojenec, rýma, pískoty, zatahování', 'Odsát nos, kyslík, tekutiny'],
        ['Dehydratace / šok', 'Málo plenek, suchá ústa, vpadlé oči, tachykardie', 'Bolusy 10–20 ml/kg, glykemie'],
        ['Febrilní křeče', '6 měs.–5 let, horečka, krátké generalizované', 'Bezpečí, při trvání nad 5 min midazolam; hledat infekci'],
      ]),
      T(['Varovné známky týrání', ''], [
        ['Nesouhlasí mechanismus s úrazem / vývojem dítěte', 'Modřiny u nechodícího kojence'],
        ['Modřiny na uších, krku, trupu, hýždích (TEN-4)', 'Popáleniny ve tvaru předmětů / „ponožky“'],
        ['Opožděné vyhledání pomoci', 'Měnící se příběh'],
      ]),
      B('danger', 'Hlášení', 'Při podezření na týrání dítě vezmi do nemocnice, zdokumentuj přesně (citace, nálezy) a předej informaci podle postupu – SASP / sociální služby. Neobviňuj na místě.'),
    ], [
      Q('Dítě slintá, sedí v předklonu, vypadá toxicky. Co NEdělat?', ['Kyslík z dálky', 'Prohlížet krk lžičkou', 'Transport', 'Uklidnit rodiče'], 1, 'Může vyvolat úplnou obstrukci.'),
      Q('Kojenec se dusí cizím tělesem, je při vědomí. Postup?', ['Heimlich', '5 úderů mezi lopatky + 5 stlačení hrudníku', 'Prstem naslepo do krku', 'Nic'], 1, 'U kojenců bez břišních stlačení.'),
      Q('Modřiny na hrudníku a uších u 6měsíčního kojence:', ['Normální', 'Podezření na týrání (TEN-4)', 'Alergie', 'Vrozená vada'], 1, 'Nechodící kojenec nemá mít modřiny.'),
    ]),
  ],
};

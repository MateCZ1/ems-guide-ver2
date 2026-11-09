import { P, ECG, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'arytmie', title: 'Arytmie s pulzem', summary: 'Algoritmy AHA pro bradykardii a tachykardii: kdy léky, kdy elektřina.',
  lessons: [
    L('ar-stabilita', 'Stabilní, nebo nestabilní?', 8, 'Jediná otázka, která rozhoduje o léčbě arytmie.', [
      P('U každé arytmie s pulzem se ptáš: **způsobuje tahle arytmie pacientovi potíže?** AHA označuje za nestabilitu:'),
      T(['Známka nestability', 'Příklad'], [
        ['Hypotenze', 'Systolický tlak pod 90 mmHg, studená periferie'],
        ['Akutní porucha vědomí', 'Zmatenost, somnolence, synkopa'],
        ['Známky šoku', 'Bledost, opocení, prodloužený kapilární návrat'],
        ['Ischemická bolest na hrudi', 'Svíravá bolest v souvislosti s arytmií'],
        ['Akutní srdeční selhání', 'Dušnost, chrůpky, plicní edém'],
      ]),
      B('tip', 'Frekvence a souvislost', 'U tachykardie pod 150/min je méně pravděpodobné, že je příčinou nestability (spíš je to kompenzace jiného problému – šok, sepse). U bradykardie se ptej, jestli frekvence vysvětluje příznaky.'),
      S('Obecně', [
        '**Nestabilní** → elektřina: synchronizovaná kardioverze (tachy) / stimulace (brady), léky jen jako most.',
        '**Stabilní** → čas na 12svod, konzultaci a léky.',
      ]),
    ], [
      Q('Co z toho je známka nestability podle AHA?', ['Bušení srdce', 'Akutní zmatenost a hypotenze', 'Úzkost', 'Frekvence 105/min'], 1, 'Hypoperfuze mozku a hypotenze.'),
      Q('Sinusová tachykardie 125/min u pacienta s horečkou a sepsí. Je arytmie příčinou nestability?', ['Ano, kardioverze', 'Ne, je to kompenzace – léčím sepsi', 'Ano, adenosin', 'Ano, amiodaron'], 1, 'Tachykardie pod 150/min je spíš reakce.'),
    ]),

    L('ar-brady', 'Bradykardie (AHA)', 14, 'Atropin, stimulace, adrenalin a dopamin.', [
      ECG('avb3', 'Kompletní AV blokáda – typická nebezpečná bradykardie.'),
      S('Symptomatická bradykardie (pod 50/min a nestabilita)', [
        'Hledej příčinu: hypoxie (dýchací cesty, kyslík), infarkt (12svod), léky (betablokátory, blokátory Ca, digoxin), hyperkalémie, hypotermie, nitrolební tlak.',
        '**Atropin 1 mg i.v.**, opakovat každé 3–5 min, **max. 3 mg**.',
        'Když atropin nepomůže (nebo nebude fungovat – Mobitz II, III. stupeň se širokými QRS): **transkutánní stimulace** a/nebo **infuze**:',
        '**Adrenalin 2–10 µg/min** nebo **dopamin 5–20 µg/kg/min**, titrovat podle odpovědi.',
        'Konzultace kardiologa, transport (dočasná transvenózní stimulace v nemocnici).',
      ]),
      D([
        ['Atropin', '1 mg i.v. každé 3–5 min, max. 3 mg', 'První volba u symptomatické bradykardie'],
        ['Adrenalin infuze', '2–10 µg/min', 'Když atropin nestačí'],
        ['Dopamin infuze', '5–20 µg/kg/min', 'Alternativa adrenalinu'],
        ['Push-dose adrenalin', '10–20 µg i.v. bolus', 'Most, než naběhne stimulace / infuze (podle protokolu)'],
      ], 'Léky u bradykardie'),
      T(['Specifická příčina', 'Léčba navíc'], [
        ['Předávkování betablokátorem', 'Glukagon 3–5 mg i.v. pomalu, vysoké dávky inzulinu (nemocnice), kalcium'],
        ['Předávkování blokátorem Ca kanálů', 'Kalcium chlorid 1 g / glukonát 3 g i.v., opakovat'],
        ['Hyperkalémie', 'Kalcium, bikarbonát, salbutamol'],
        ['Transplantované srdce', 'Atropin nefunguje (srdce bez nervů) → adrenalin / stimulace'],
      ]),
      B('danger', 'Malé dávky atropinu', 'Dřív se psalo „0,5 mg“ – AHA od roku 2020 doporučuje **1 mg**. Příliš malá dávka může paradoxně bradykardii prohloubit.'),
    ], [
      Q('Úvodní dávka atropinu u symptomatické bradykardie (AHA)?', ['0,1 mg', '0,5 mg', '1 mg', '3 mg'], 2, '1 mg, max. 3 mg celkem.'),
      Q('Kompletní AV blokáda se širokými QRS, tlak 70/40. Atropin nepomohl. Další krok?', ['Další atropin 3 mg', 'Transkutánní stimulace nebo infuze adrenalinu', 'Amiodaron', 'Adenosin'], 1, 'Blokáda je pod AV uzlem – potřebuje stimulaci.'),
      Q('Pacient po transplantaci srdce, bradykardie. Atropin:', ['Bude fungovat dvojnásobně', 'Obvykle nebude fungovat – adrenalin / stimulace', 'Je kontraindikovaný', 'Podává se intramuskulárně'], 1, 'Denervované srdce na atropin nereaguje.'),
      Q('Dávkování adrenalinu v infuzi u bradykardie?', ['2–10 µg/min', '1 mg každé 3 min', '0,5 mg i.m.', '50 µg/kg/min'], 0, 'Titruje se podle odpovědi.'),
    ]),

    L('ar-tachy', 'Tachykardie (AHA)', 16, 'Úzká vs. široká, pravidelná vs. nepravidelná – a co komu.', [
      T(['', 'Úzký QRS (< 0,12 s)', 'Široký QRS (≥ 0,12 s)'], [
        ['Pravidelný', 'SVT, flutter, sinusová tachykardie → vagové manévry, **adenosin 6 / 12 mg**', 'VT, SVT s aberací → **adenosin jen pokud monomorfní**, amiodaron / prokainamid / sotalol'],
        ['Nepravidelný', 'Fibrilace síní, flutter s variabilním převodem, MAT → kontrola frekvence (diltiazem, betablokátor)', 'AF s blokádou raménka, **AF s WPW**, polymorfní VT → žádné AV blokátory; polymorfní VT → defibrilace, Mg'],
      ]),
      ECG('svt', 'Pravidelná úzká tachykardie.'),
      ECG('vt', 'Pravidelná široká tachykardie.'),
      S('Nestabilní tachykardie s pulzem', [
        'Kyslík při hypoxii, pady, žilní vstup (nečekat, když je pacient kriticky nestabilní).',
        'Sedace, pokud to stav dovolí.',
        '**Synchronizovaná kardioverze**: úzká pravidelná 50–100 J, úzká nepravidelná 120–200 J, široká pravidelná 100 J, stupňovat při neúspěchu.',
        'Široká nepravidelná / polymorfní → **defibrilace** (nesynchronizovaně).',
      ]),
      D([
        ['Adenosin', '6 mg rychle i.v. + proplach, pak 12 mg', 'Pravidelná úzká, pravidelná monomorfní široká'],
        ['Amiodaron', '150 mg i.v. za 10 min, opakovat při potřebě; pak infuze 1 mg/min', 'Stabilní široká tachykardie'],
        ['Prokainamid', '20–50 mg/min do potlačení arytmie, max. 17 mg/kg', 'Stabilní široká (vyhnout se u dlouhého QT, srdečního selhání)'],
        ['Sotalol', '100 mg (1,5 mg/kg) za 5 min', 'Stabilní monomorfní VT (ne při dlouhém QT)'],
        ['Diltiazem', '0,25 mg/kg i.v. za 2 min (cca 15–20 mg)', 'Kontrola frekvence u AF/flutteru, ne u srdečního selhání / WPW'],
        ['Metoprolol', '5 mg i.v., opakovat po 5 min (max. 15 mg)', 'Kontrola frekvence, ne u astmatu / akutního selhání'],
        ['Hořčík', '2 g i.v. za 5–20 min', 'Torsades de pointes'],
      ], 'Léky u tachykardie'),
      B('danger', 'Fibrilace síní s WPW', 'Nepravidelná široká tachykardie s frekvencí i přes 250/min u mladého pacienta. **Adenosin, diltiazem, verapamil, betablokátory a digoxin jsou zakázané** – mohou vyvolat VF. Nestabilní → kardioverze, stabilní → prokainamid / konzultace.'),
    ], [
      Q('Stabilní pravidelná úzká tachykardie 190/min, Valsalva nepomohl. Další krok?', ['Adenosin 6 mg rychle', 'Amiodaron 300 mg', 'Defibrilace', 'Atropin'], 0, 'SVT – adenosin.'),
      Q('Stabilní monomorfní VT. Lék podle AHA?', ['Verapamil', 'Amiodaron 150 mg za 10 min (nebo prokainamid / sotalol)', 'Atropin', 'Digoxin'], 1, 'Antiarytmika pro širokou tachykardii.'),
      Q('Nestabilní pacient s fibrilací síní 170/min. Energie kardioverze?', ['50 J', '120–200 J synchronizovaně', '360 J nesynchronizovaně', 'Kardioverze se nedělá'], 1, 'Nepravidelná úzká: 120–200 J.'),
      Q('Nepravidelná široká tachykardie 260/min u 22letého. Čemu se vyhneš?', ['Kardioverzi', 'Blokátorům AV uzlu (adenosin, diltiazem, betablokátory)', 'Monitoraci', 'Kyslíku'], 1, 'AF s WPW.'),
    ]),
  ],
};

import { P, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'neuro', title: 'Neurologické stavy', summary: 'Cévní mozková příhoda a výběr nemocnice, status epilepticus, porucha vědomí a meningitida.',
  lessons: [
    L('ne-cmp', 'Cévní mozková příhoda', 16, 'Čas, poslední „normální“ okamžik a správná nemocnice.', [
      T(['BE-FAST', 'Hledáš'], [
        ['B – Balance', 'Náhlá porucha rovnováhy, chůze'],
        ['E – Eyes', 'Náhlá ztráta / dvojité vidění'],
        ['F – Face', 'Pokleslý koutek'],
        ['A – Arm', 'Pokles paže'],
        ['S – Speech', 'Porucha řeči'],
        ['T – Time', 'Čas – zjisti **„last known well“** (kdy byl naposledy zdravý)'],
      ]),
      P('**Velký uzávěr tepny (LVO)** se dá ošetřit **mechanickou trombektomií** až do 24 hodin – ale jen v komplexním cerebrovaskulárním centru. Škály jako **RACE / LAMS** pomáhají odhadnout LVO (hluboká hemiparéza, pohled stočený na stranu, afázie nebo neglekt).'),
      S('Postup (AHA)', [
        'ABC, SpO₂ (kyslík jen pod 94 %), **glykemie** (hypoglykémie napodobuje CMP!).',
        'Čas „last known well“, svědek s telefonem s sebou, seznam léků (antikoagulancia).',
        'Škála (BE-FAST, LAMS / RACE) → podle protokolu do centra s trombolýzou, při podezření na LVO do centra s trombektomií.',
        'Tlak: v terénu **nesnižovat**, pokud není nad 220/120 (podle protokolu).',
        'Předhlásit „stroke alert“, poloha s hlavou 30°, nic ústy (polykání).',
      ]),
      B('danger', 'Krvácení vs. ischemie', 'V terénu je nerozlišíš – rozhodne CT. Nepodávej aspirin ani antikoagulancia. Prudká bolest hlavy „nejhorší v životě“ → podezření na subarachnoidální krvácení.'),
      B('rp', 'V RP', '/me požádá pacienta, aby se usmál a předpažil obě ruce  →  /do Klesá jeden koutek nebo jedna ruka? Mluví srozumitelně?'),
    ], [
      Q('Co je u CMP nejdůležitější zjistit od rodiny?', ['Krevní skupinu', 'Kdy byl naposledy zdravý (last known well)', 'Jméno praktického lékaře', 'Pojišťovnu'], 1, 'Rozhoduje o trombolýze a trombektomii.'),
      Q('Co vyloučíš jako první u příznaků CMP?', ['Infarkt', 'Hypoglykémii', 'Zlomeninu', 'Astma'], 1, 'Nízký cukr umí napodobit hemiparézu.'),
      Q('Tlak 190/100 u akutní CMP v terénu:', ['Rychle snížit', 'Nesnižovat (pokud není nad 220/120)', 'Podat nitroglycerin', 'Betablokátor'], 1, 'Mozek potřebuje perfuzi kolem ischemie.'),
    ]),

    L('ne-zachvat', 'Status epilepticus', 12, 'Záchvat nad 5 minut nebo opakované bez nabytí vědomí.', [
      D([
        ['Midazolam', '**10 mg i.m.** (nad 40 kg) / 5 mg i.m. (13–40 kg); i.n. 0,2 mg/kg; i.v. 0,1–0,2 mg/kg', 'První volba v terénu – i.m. je stejně účinné a rychlé'],
        ['Lorazepam', '4 mg i.v., opakovat 1×', 'Pokud je i.v. vstup'],
        ['Diazepam', '10 mg i.v. / rektálně', 'Alternativa'],
        ['Levetiracetam', '60 mg/kg i.v. (max. 4500 mg)', 'Druhá linie, když benzodiazepiny nestačí'],
        ['Glukóza', 'Podle glykemie', 'Vždy změř cukr'],
        ['Hořčík', '4–6 g i.v.', 'Eklampsie (těhotná / do 6 týdnů po porodu)'],
      ], 'Léky u status epilepticus (dospělý)'),
      S('Postup', [
        'Chraň před poraněním, nic do úst, poloha na boku po záchvatu.',
        'Kyslík, odsávání, glykemie, čas začátku.',
        '**Benzodiazepin při záchvatu nad 5 minut** – neodkládej kvůli i.v. vstupu (i.m. midazolam).',
        'Druhá dávka benzodiazepinu po 5–10 min, pak druhá linie, zajištění DC při útlumu.',
        'Myslet na příčiny: hypoglykémie, alkohol / abstinence, otrava, trauma, eklampsie, hyponatrémie, infekce.',
      ]),
    ], [
      Q('Záchvat trvá 6 minut, nemáš žílu. Co podáš?', ['Nic, počkám', 'Midazolam 10 mg i.m.', 'Adrenalin', 'Glukagon'], 1, 'I.m. midazolam je první volba.'),
      Q('Křeče u ženy ve 36. týdnu s vysokým tlakem:', ['Midazolam a nic víc', 'Eklampsie – magnesium sulfát', 'Hypoglykémie', 'Panika'], 1, 'Hořčík je lék eklampsie.'),
    ]),

    L('ne-vedomi', 'Porucha vědomí a meningitida', 12, 'Systematické hledání příčiny a infekce, které nesmíš minout.', [
      T(['AEIOU-TIPS', 'Příčina'], [
        ['A', 'Alkohol, acidóza'], ['E', 'Epilepsie, elektrolyty, endokrinní'], ['I', 'Inzulin (hypo/hyperglykémie)'], ['O', 'Opioidy, otravy, kyslík (hypoxie)'], ['U', 'Urémie'],
        ['T', 'Trauma, teplota'], ['I', 'Infekce (sepse, meningitida)'], ['P', 'Psychiatrie, otravy (poisoning)'], ['S', 'Stroke (CMP), šok, krvácení do mozku'],
      ]),
      P('**Meningitida:** horečka, bolest hlavy, ztuhlá šíje, fotofobie, porucha vědomí, případně petechiální vyrážka. Ochranné prostředky (rouška), antibiotika co nejdřív, hlásit.'),
      S('Pacient v bezvědomí – minimální sada', [
        'ABC, kapnografie, SpO₂, **glykemie**, teplota, zornice.',
        'GCS, lateralizace, známky traumatu, obaly od léků, vpichy.',
        'Naloxon při podezření na opioidy a útlumu dýchání.',
        'Zajistit DC, pokud nechrání (GCS ≤ 8 je orientační, rozhoduje reflexy a ventilace).',
      ]),
    ], [
      Q('Co měříš u každého pacienta s poruchou vědomí?', ['Jen tlak', 'Glykemii', 'Jen teplotu', 'Nic'], 1, 'Hypoglykémie je rychle léčitelná.'),
      Q('Horečka, ztuhlá šíje, vyrážka, která nevybledne:', ['Chřipka', 'Meningitida / meningokoková sepse', 'Alergie', 'Úpal'], 1, 'Minuty rozhodují.'),
    ]),
  ],
};

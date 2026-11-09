import { P, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'analgezie', title: 'Analgezie, sedace a antiemetika', summary: 'Tlumení bolesti podle situace, procedurální sedace a léčba nevolnosti.',
  lessons: [
    L('an-bolest', 'Tlumení bolesti v terénu', 14, 'Kdo, co a kolik – a kdy být opatrný.', [
      D([
        ['Fentanyl', '**1 µg/kg** i.v./i.o. (max. ~100 µg / dávku), opakovat á 5–10 min; i.n. 1,5 µg/kg', 'Silná bolest, trauma; málo ovlivní tlak'],
        ['Morfin', '0,1 mg/kg i.v. (2–5 mg dávky), titrovat', 'Silná bolest; může snížit tlak, uvolňuje histamin'],
        ['Ketamin (analgetická dávka)', '**0,1–0,3 mg/kg** i.v. pomalu / 0,5 mg/kg i.n.', 'Trauma, šok, opioidní tolerance; neutlumí dýchání'],
        ['Paracetamol', '1 g i.v. za 15 min (nad 50 kg)', 'Lehká–střední bolest, kombinace'],
        ['Ketorolak / ibuprofen', '15 mg i.v. / 400 mg p.o.', 'Ledvinová kolika, muskuloskeletální; ne u krvácení, těhotných, ledvin'],
        ['Metoxyfluran (inhalačně)', '3 ml', 'Rychlá krátká analgezie (podle dostupnosti)'],
      ], 'Analgetika (dospělý)'),
      S('Postup', [
        'Změř bolest (škála 0–10), zapiš.',
        'Nefarmakologicky: dlaha, poloha, chlazení, uklidnění.',
        'Lék podle situace: **šok / hypotenze → fentanyl v nižší dávce nebo ketamin**, ne morfin.',
        'Titrovat, přehodnotit po 5–10 minutách (bolest, dýchání, tlak, EtCO₂).',
        'Antidotum připravené: naloxon.',
      ]),
      B('danger', 'Opioid + benzodiazepin', 'Kombinace výrazně tlumí dýchání. U seniorů a opilých nižší dávky a kapnografie.'),
      B('tip', 'Ketamin a „zážitky“', 'Analgetická dávka (0,1–0,3 mg/kg) pomalu za 10–15 min zřídka vyvolá disociaci. Vysvětli pacientovi, co může cítit.'),
    ], [
      Q('Dávka fentanylu pro 80kg dospělého s bolestí?', ['8 µg', '80 µg (1 µg/kg)', '800 µg', '8 mg'], 1, '1 µg/kg, titrovat.'),
      Q('Pacient s hypotenzí a zlomeninou stehna. Analgezie?', ['Morfin 10 mg', 'Ketamin 0,1–0,3 mg/kg nebo nízká dávka fentanylu', 'Ketorolak', 'Nic'], 1, 'Šetrné k tlaku.'),
      Q('NSAID (ketorolak) nepodáš u:', ['Ledvinové koliky', 'Aktivního krvácení', 'Bolesti zad', 'Výronu'], 1, 'Zhoršují srážlivost.'),
    ]),

    L('an-sedace', 'Procedurální sedace a antiemetika', 12, 'Bezpečná sedace ke kardioverzi, repozici nebo stimulaci.', [
      D([
        ['Midazolam', '1–2 mg i.v. titrovat (senioři 0,5–1 mg)', 'Anxiolýza, sedace ke kardioverzi'],
        ['Ketamin', '0,5–1 mg/kg i.v.', 'Disociativní sedace k repozici (drží dýchání)'],
        ['Etomidát', '0,1–0,15 mg/kg i.v.', 'Krátká sedace ke kardioverzi (stabilní tlak)'],
        ['Propofol', '0,5–1 mg/kg i.v.', 'Jen stabilní pacient, tým připravený na DC'],
        ['Ondansetron', '4 mg i.v./p.o. (rozpustná)', 'Nevolnost (pozor na dlouhé QT)'],
        ['Metoklopramid', '10 mg i.v. pomalu', 'Nevolnost (ne u střevní obstrukce, riziko dyskineze)'],
      ]),
      S('Bezpečnost sedace', [
        'Monitor, **kapnografie**, SpO₂, kyslík, odsávačka, vak a maska u hlavy.',
        'Vždy dvě osoby: jedna dělá výkon, druhá sleduje dýchání.',
        'Malé dávky a čekat na nástup – „start low, go slow“.',
      ]),
    ], [
      Q('Co musí být připraveno při sedaci ke kardioverzi?', ['Jen monitor', 'Kapnografie, odsávačka, vak s maskou', 'Nic', 'Jen kyslík'], 1, 'Sedace může zastavit dýchání.'),
      Q('Ondansetron opatrně u:', ['Bolesti hlavy', 'Prodlouženého QT', 'Zlomeniny', 'Hypoglykémie'], 1, 'Prodlužuje QT.'),
    ]),
  ],
};

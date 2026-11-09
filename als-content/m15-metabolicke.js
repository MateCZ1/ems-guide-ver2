import { P, ECG, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'metabolicke', title: 'Metabolické stavy a prostředí', summary: 'Hypo- a hyperglykémie, elektrolyty, podchlazení, úpal, potápěčské nehody a úraz elektřinou.',
  lessons: [
    L('mt-glukoza', 'Hypoglykémie, DKA a hyperosmolární stav', 14, 'Cukr měř u každého zmateného nebo v bezvědomí.', [
      D([
        ['Glukóza 10 %', '**25 g = 250 ml i.v.**, titrovat po 100 ml podle glykemie', 'Hypoglykémie (šetrnější než 50 %)'],
        ['Glukóza 50 % / 40 %', '25 g (50 ml 50 %) i.v. do velké žíly', 'Alternativa, dráždí žílu'],
        ['Glukagon', '1 mg i.m.', 'Bez žilního vstupu; nefunguje u vyčerpaného glykogenu (alkoholik, hladovění)'],
        ['Perorální glukóza', '15–20 g', 'Pacient při vědomí, umí polykat'],
        ['Fyziologický roztok', '1 l za první hodinu', 'DKA / hyperosmolární stav'],
      ]),
      T(['', 'DKA', 'Hyperosmolární hyperglykemický stav (HHS)'], [
        ['Kdo', 'Diabetes 1. typu, mladší', 'Diabetes 2. typu, senioři'],
        ['Glykemie', 'Obvykle 15–35 mmol/l', 'Často nad 35–50 mmol/l'],
        ['Typické', 'Kussmaulovo dýchání, aceton, bolest břicha, zvracení', 'Těžká dehydratace, porucha vědomí, křeče'],
        ['Terén', 'Tekutiny, monitor (draslík – hrotnaté T / ploché T), žádný inzulin bez protokolu', 'Tekutiny opatrně u srdečně nemocných'],
      ]),
      B('danger', 'Hypoglykémie po tabletách', 'Sulfonylurea (glibenklamid, gliklazid) působí až 24–72 h – po korekci cukru se hypoglykémie vrací. Takový pacient do nemocnice, ne domů.'),
      B('tip', 'Pacient po korekci a odmítá transport', 'U inzulinem léčeného s jasnou příčinou (nejedl), který je plně orientovaný, se najedl a má s sebou dospělého, protokoly odmítnutí obvykle připouštějí. Vždy zdokumentuj glykemii po 15 minutách a poučení.'),
    ], [
      Q('Dávka 10% glukózy u dospělého s hypoglykémií?', ['10 ml', '25 g = 250 ml, titrovat', '1 l', '5 g'], 1, 'Titrovat podle glykemie.'),
      Q('Hypoglykémie po předávkování gliklazidem. Propustit doma po korekci?', ['Ano', 'Ne – hypoglykémie se může vracet desítky hodin', 'Ano, s glukagonem', 'Ano, pokud se najedl'], 1, 'Dlouhodobě působící sulfonylurea.'),
      Q('Glukagon nebude fungovat u:', ['Mladého diabetika 1. typu', 'Chronického alkoholika / hladovějícího', 'Diabetika po námaze', 'Nikoho'], 1, 'Chybí zásoba glykogenu v játrech.'),
    ]),

    L('mt-hypotermie', 'Podchlazení a omrzliny', 12, 'Šetrná manipulace, ohřev a prodloužená resuscitace.', [
      T(['Stupeň', 'Teplota jádra', 'Obraz'], [
        ['Lehká', '32–35 °C', 'Třes, zmatenost, tachykardie'],
        ['Střední', '28–32 °C', 'Třes ustává, ospalost, bradykardie, Osbornova vlna (J vlna) na EKG'],
        ['Těžká', 'pod 28 °C', 'Bezvědomí, velmi pomalý tep, riziko VF při manipulaci'],
      ]),
      S('Postup', [
        '**Šetrně** – vodorovně, bez prudkých pohybů (riziko VF).',
        'Svléknout mokré, izolace (folie, deka, vyhřívaná přikrývka), teplé infuze 38–42 °C.',
        'Puls hledej **až 60 s** (pomalý a slabý).',
        'Nekontaktní / neúspěšná KPR u hypotermie → prodloužená resuscitace a transport do centra s **ECMO**.',
        'Neohřívat třením končetin, žádný alkohol.',
      ]),
      P('**Omrzliny:** neohřívat, pokud hrozí opětovné zmrznutí. Rozmrazit ve vodě 37–39 °C, analgezie, sterilní krytí, puchýře nepropichovat.'),
    ], [
      Q('Jak dlouho hledat pulz u těžce podchlazeného?', ['5 s', 'Až 60 s', '10 s', 'Vůbec'], 1, 'Bradykardie může být velmi pomalá.'),
      Q('Proč s podchlazeným manipulovat šetrně?', ['Kvůli bolesti', 'Hrozí vyvolání fibrilace komor', 'Kvůli omrzlinám', 'Nezáleží'], 1, 'Chladný myokard je dráždivý.'),
    ]),

    L('mt-hypertermie', 'Úpal a přehřátí', 10, 'Nejdřív chladit, pak vozit.', [
      T(['', 'Vyčerpání z horka', 'Úpal (heat stroke)'], [
        ['Teplota', 'Do ~40 °C', '**Nad 40 °C**'],
        ['Vědomí', 'Normální, slabost, bolest hlavy', '**Porucha vědomí, zmatenost, křeče**'],
        ['Kůže', 'Pocení', 'Pocení nebo suchá'],
        ['Léčba', 'Stín, tekutiny, chlazení', '**Okamžité agresivní chlazení** (ponoření do studené vody) do 39 °C, pak transport'],
      ]),
      B('danger', '„Cool first, transport second“', 'U úpalu (sportovec, kokain, horko) rozhoduje, za jak dlouho klesne teplota pod 39 °C. Ponoření do ledové vody je nejúčinnější; jinak mokré prostěradlo + ventilátor, led do třísel a podpaží.'),
    ], [
      Q('Běžec, 41 °C, zmatený. Priorita?', ['Rychlý transport bez chlazení', 'Okamžité chlazení ponořením / agresivně', 'Paracetamol', 'Jen tekutiny p.o.'], 1, 'Úpal – chladit hned.'),
      Q('Pomůže paracetamol u úpalu?', ['Ano, hodně', 'Ne – nejde o horečku z infekce', 'Ano, 2 g', 'Jen u seniorů'], 1, 'Termoregulace není „přenastavená“.'),
    ]),

    L('mt-potapeni-proud', 'Potápění, úraz elektřinou a blesk', 10, 'Dekompresní nemoc, arteriální plynová embolie, proud.', [
      T(['Potápěčská nehoda', 'Obraz', 'Postup'], [
        ['Dekompresní nemoc', 'Bolest kloubů, svědění, mramorování, neurologické příznaky do hodin po výstupu', '**100 % kyslík**, vodorovně, tekutiny, transport k **hyperbarické komoře**'],
        ['Arteriální plynová embolie', 'Náhlé bezvědomí / CMP příznaky hned po výstupu', '100 % O₂, vodorovně, hyperbarická komora'],
        ['Barotrauma plic', 'Dušnost, pneumotorax', 'Dekomprese PNO, O₂'],
      ]),
      T(['Úraz elektřinou', ''], [
        ['Bezpečnost', 'Vypnout proud, nepřibližovat se k vysokému napětí'],
        ['Srdce', 'Střídavý proud → VF; monitor EKG, 12svod'],
        ['Tkáně', 'Malé vstupní a výstupní rány, ale svaly zničené → rhabdomyolýza, kompartment, hyperkalémie'],
        ['Blesk', 'Asystolie / apnoe – **obrácená triáž**, ventilace je klíč'],
      ]),
    ], [
      Q('Potápěč po výstupu: bolest kloubů a brnění. Léčba?', ['Ibuprofen a domů', '100 % kyslík a transport k hyperbarické komoře', 'Masáž', 'Vrátit pod vodu'], 1, 'Dekompresní nemoc.'),
      Q('Proč monitorovat EKG po úrazu proudem?', ['Kvůli popáleninám', 'Riziko arytmií (VF)', 'Kvůli cukru', 'Není potřeba'], 1, 'Proud dráždí myokard.'),
    ]),
  ],
};

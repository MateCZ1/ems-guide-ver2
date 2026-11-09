import { P, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'sok', title: 'Šok, oběh a cévní přístupy', summary: 'Rozpoznání a druhy šoku, intraoseální přístup, tekutiny, krev a TXA, vazopresory, sepse.',
  lessons: [
    L('sk-druhy', 'Rozpoznání šoku a jeho druhy', 14, 'Šok je nedostatečná dodávka kyslíku tkáním – tlak klesá až pozdě.', [
      T(['Druh šoku', 'Příčiny', 'Kůže / krční žíly', 'Léčba v terénu'], [
        ['Hypovolemický / hemoragický', 'Krvácení, popáleniny, dehydratace', 'Bledá, studená / prázdné', 'Zastavit krvácení, krev / tekutiny, TXA'],
        ['Kardiogenní', 'Infarkt, arytmie, myokarditida', 'Studená, opocená / plné, chrůpky', 'Noradrenalin, PCI, léčba arytmie'],
        ['Obstrukční', 'Tenzní PNO, tamponáda, plicní embolie', 'Studená / **plné krční žíly**', 'Uvolnit příčinu (dekomprese)'],
        ['Distribuční – septický', 'Infekce', 'Zpočátku teplá, zarudlá', 'Tekutiny 30 ml/kg, noradrenalin, ATB'],
        ['Distribuční – anafylaktický', 'Alergen', 'Kopřivka, otoky', 'Adrenalin i.m., tekutiny'],
        ['Distribuční – neurogenní', 'Poranění krční / hrudní míchy', 'Teplá, suchá, **bradykardie**', 'Tekutiny, noradrenalin, atropin'],
      ]),
      T(['Časné známky (kompenzace)', 'Pozdní známky'], [
        ['Tachykardie, prodloužený kapilární návrat (> 2 s)', 'Hypotenze'],
        ['Úzkost, neklid', 'Zmatenost, somnolence'],
        ['Rychlé dýchání, nízké EtCO₂', 'Bradykardie (předzástava)'],
        ['Shock index (tep ÷ systolický tlak) > 1', 'Oligurie, mramorování kůže'],
      ]),
      B('danger', 'Normální tlak neznamená „bez šoku“', 'Mladý zdravý člověk udrží tlak, dokud neztratí 30 % krve. Senior na betablokátorech nebude mít tachykardii. Sleduj **trend** a celkový obraz.'),
    ], [
      Q('Tep 120, tlak 110/80, studená bledá kůže, neklid po nehodě. Je v šoku?', ['Ne, tlak je normální', 'Ano – kompenzovaný šok', 'Je to jen strach', 'Jen bolest'], 1, 'Shock index 1,1 a periferie = hypoperfuze.'),
      Q('Hypotenze, bradykardie a teplá suchá kůže po pádu na hlavu:', ['Hemoragický šok', 'Neurogenní šok', 'Sepse', 'Anafylaxe'], 1, 'Ztráta sympatiku.'),
      Q('Plné krční žíly a hypotenze ukazují na:', ['Hypovolémii', 'Obstrukční nebo kardiogenní šok', 'Neurogenní šok', 'Dehydrataci'], 1, 'Krev se nedostane do / ze srdce.'),
    ]),

    L('sk-io', 'Intraoseální přístup a tekutiny', 12, 'Rychlý vstup, když žíla nejde – a kolik tekutin dávat.', [
      P('Když periferní žíla nejde **do 90 s nebo na 2 pokusy** u kritického pacienta, zaveď **intraoseální (i.o.) vstup**. Všechny léky a tekutiny jdou i.o. ve stejné dávce jako i.v.'),
      T(['Místo', 'Jak najít', 'Výhoda'], [
        ['Proximální humerus', 'Ruka na břiše, hrbol velkého hrbolu kosti pažní, jehla 45 mm', 'Nejvyšší průtok, blízko srdci'],
        ['Proximální tibie', '2 cm pod čéškou a 2 cm mediálně (na ploše kosti)', 'Nejsnazší, nejčastější'],
        ['Distální tibie', '3 cm nad vnitřním kotníkem', 'Alternativa'],
      ]),
      S('Postup', [
        'Vyloučit kontraindikace: zlomenina té kosti, předchozí i.o. v posledních 48 h, infekce, protéza.',
        'Dezinfekce, vrtačka kolmo (humerus pod úhlem 45°), po proniknutí kortikální kostí ucítíš „propadnutí“.',
        'Aspirace (dřeň potvrzuje polohu), **proplach 10 ml** FR (u pacienta při vědomí nejdřív **lidokain 2% 40 mg** pomalu – i.o. infuze bolí).',
        'Tekutiny pod tlakem (tlaková manžeta 300 mmHg), sleduj otok končetiny.',
      ]),
      T(['Situace', 'Tekutinová strategie'], [
        ['Krvácení (bez poranění mozku)', '**Permisivní hypotenze**: cíl systolický tlak 80–90 mmHg / hmatný radiální pulz, malé bolusy 250 ml, **krev je lepší než krystaloid**'],
        ['Krvácení + poranění mozku', 'Cíl **systolický tlak ≥ 110 mmHg** (mozek potřebuje perfuzi)'],
        ['Sepse', '30 ml/kg krystaloidů v prvních 3 hodinách (hodnotit odpověď, plíce)'],
        ['Dehydratace', 'Bolusy 500 ml a přehodnocení'],
      ]),
      B('danger', 'Čím víc vody, tím víc krvácení', 'Velké objemy krystaloidů naředí krev, ochladí pacienta a rozbijí sraženiny („smrtící trias“: hypotermie, acidóza, koagulopatie).'),
    ], [
      Q('Kdy zavést i.o. vstup u kriticky nemocného?', ['Nikdy', 'Když periferní žíla nejde do 90 s / na 2 pokusy', 'Vždy jako první', 'Až v nemocnici'], 1, 'Rychlý a spolehlivý vstup.'),
      Q('Cílový systolický tlak u krvácejícího pacienta bez poranění hlavy?', ['120–140', '80–90 mmHg', '60', 'Nad 160'], 1, 'Permisivní hypotenze.'),
      Q('Pacient při vědomí s i.o. ve tibii – co před proplachem?', ['Nic', 'Lidokain 2% 40 mg pomalu i.o.', 'Morfin i.m.', 'Adrenalin'], 1, 'Infuze do kosti velmi bolí.'),
    ]),

    L('sk-krev-txa', 'Krev v terénu, TXA a vazopresory', 14, 'Co skutečně zachraňuje krvácejícího, a jak podpořit tlak.', [
      D([
        ['Kyselina tranexamová (TXA)', '1 g i.v. za 10 min, pak 1 g za 8 h (nebo 2 g bolus podle protokolu)', 'Trauma s krvácením **do 3 hodin** od úrazu; poporodní krvácení'],
        ['Krev (erymasa 0 neg / plná krev)', 'Podle protokolu', 'Hemoragický šok – lepší než krystaloidy'],
        ['Kalcium (chlorid 1 g / glukonát 3 g)', 'Po podání krve', 'Krev obsahuje citrát, který váže vápník'],
        ['Noradrenalin', '0,05–0,5 µg/kg/min', 'Distribuční / kardiogenní šok, po ROSC'],
        ['Adrenalin push-dose', '10–20 µg i.v. á 2–5 min', 'Krátkodobá hypotenze (peri-intubace) podle protokolu'],
        ['Adrenalin infuze', '0,05–0,5 µg/kg/min (2–10 µg/min)', 'Šok s bradykardií, anafylaxe'],
      ], 'Krev a léky na oběh'),
      S('Push-dose adrenalin (příprava 10 µg/ml)', [
        'Natáhni 1 ml adrenalinu 0,1 mg/ml (10 ml stříkačka „cardiac“ = 100 µg/10 ml).',
        'Doplň do 10 ml fyziologickým roztokem → **10 µg/ml**.',
        'Podávej **1–2 ml (10–20 µg)** každé 2–5 minut podle tlaku.',
        'Stříkačku **jasně označ** – omylem podaný „cardiac“ adrenalin pacientovi s pulzem je smrtelný.',
      ]),
      B('danger', 'TXA po 3 hodinách škodí', 'Podání TXA později než 3 hodiny po úrazu zvyšuje riziko smrti z krvácení. Zapiš čas úrazu.'),
      B('tip', 'Vazopresor u hemoragického šoku?', 'Ne jako náhrada krve. „Prázdná nádrž se nezvedne vazopresorem.“ Zastav krvácení a dej objem; vazopresor jen krátce jako most podle protokolu.'),
    ], [
      Q('Do kdy po úrazu podat TXA?', ['Do 3 hodin', 'Do 24 hodin', 'Kdykoli', 'Do 12 hodin'], 0, 'Později je škodlivá.'),
      Q('Jak připravíš push-dose adrenalin 10 µg/ml?', ['1 mg do 10 ml', '1 ml adrenalinu 0,1 mg/ml + 9 ml FR', '1 ml adrenalinu 1 mg/ml do 1 l', 'Nelze'], 1, '100 µg v 10 ml.'),
      Q('Proč podat kalcium při masivní transfuzi?', ['Kvůli kostem', 'Citrát v krvi váže vápník – hrozí hypokalcémie', 'Proti bolesti', 'Kvůli horečce'], 1, 'Hypokalcémie zhoršuje srážlivost i srdce.'),
    ]),

    L('sk-sepse', 'Sepse a septický šok', 12, 'Infekce, která rozbíjí oběh – čas jako u infarktu.', [
      T(['Vodítka sepse (qSOFA a terén)', ''], [
        ['Dechová frekvence ≥ 22', 'Porucha vědomí (zmatenost)'],
        ['Systolický tlak ≤ 100 mmHg', 'Horečka nebo **podchlazení**'],
        ['EtCO₂ pod 25 mmHg', 'Zdroj infekce (plíce, močové cesty, kůže, břicho)'],
        ['Laktát nad 2 (pokud ho máš)', 'Senioři a imunosuprimovaní mohou být bez horečky'],
      ]),
      S('Postup', [
        'Kyslík na SpO₂ 94–98 %, monitor, glykemie.',
        '**Tekutiny 30 ml/kg** krystaloidů (bolusy 500 ml, kontrola plic a odpovědi).',
        'Přetrvávající hypotenze (MAP pod 65) → **noradrenalin**.',
        '**Předhlásit „sepsi“** do nemocnice – antibiotika do 1 hodiny (pokud protokol dovoluje odběr kultur a ATB v terénu, podle něj).',
      ]),
      B('danger', 'Meningokoková sepse', 'Horečka + nevybledávající tečkovitá vyrážka (petechie, purpura) u mladého člověka = minuty rozhodují. Ochranné prostředky, antibiotika co nejdřív, hlásit.'),
    ], [
      Q('Kolik tekutin podle AHA/SSC u septického šoku v první fázi?', ['500 ml celkem', '30 ml/kg krystaloidů', '5 litrů hned', 'Žádné'], 1, 'S průběžným hodnocením.'),
      Q('Septický pacient po 2 l tekutin má MAP 55. Další krok?', ['Další 3 litry', 'Noradrenalin', 'Furosemid', 'Nic'], 1, 'Vazopresor.'),
    ]),
  ],
};

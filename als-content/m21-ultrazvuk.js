import { P, T, S, B, Q, L } from './_h.js';

export default {
  id: 'ultrazvuk', title: 'Ultrazvuk v terénu (POCUS)', summary: 'eFAST u traumatu, RUSH protokol u šoku, ultrazvuk při zástavě a plicní ultrazvuk.',
  lessons: [
    L('us-zaklady', 'Základy a sondy', 10, 'Co ultrazvuk v terénu umí, co ne, a jak číst obraz.', [
      P('**POCUS** (point-of-care ultrasound) odpovídá na **jednoduché otázky ano/ne**: je volná tekutina v břiše? klouže plíce? je tekutina kolem srdce? stahuje se srdce? Nenahrazuje CT a **nikdy nesmí zdržet** transport nebo život zachraňující zákrok.'),
      T(['Sonda', 'Na co'], [
        ['Konvexní (nízká frekvence, hluboko)', 'Břicho, FAST, dolní dutá žíla'],
        ['Sektorová / kardiální (malá ploška)', 'Srdce mezi žebry, plíce'],
        ['Lineární (vysoká frekvence, mělce)', 'Pneumotorax (klouzání pleury), cévy, cévní vstupy, nervy'],
      ]),
      T(['Na obrazovce', 'Znamená'], [
        ['Černá (anechogenní)', 'Tekutina – krev, moč, výpotek'],
        ['Bílá (hyperechogenní)', 'Kost, vzduch, pleura, bránice'],
        ['Šedá', 'Orgány, svaly'],
        ['Značka na sondě', 'Odpovídá značce (tečce) na obrazovce – obvykle k hlavě pacienta nebo k jeho pravé straně'],
      ]),
      B('danger', 'Negativní nález nevylučuje', 'Negativní FAST v terénu **nevylučuje** krvácení (málo krve, brzy po úrazu, retroperitoneum). Klinika a mechanismus rozhodují.'),
    ], [
      Q('Jak vypadá krev / tekutina na ultrazvuku?', ['Bílá', 'Černá', 'Šedá s tečkami', 'Barevná'], 1, 'Tekutina je anechogenní.'),
      Q('Negativní FAST u pacienta v šoku po nehodě znamená:', ['Žádné krvácení – můžu zůstat na místě', 'Krvácení nevylučuje – léčím podle kliniky', 'Pneumotorax', 'Je stabilní'], 1, 'FAST má v terénu omezenou citlivost.'),
      Q('Kterou sondou nejlépe uvidíš klouzání pleury?', ['Konvexní', 'Lineární', 'Žádnou', 'Rektální'], 1, 'Vysoká frekvence pro povrchové struktury.'),
    ]),

    L('us-efast', 'eFAST u traumatu', 14, 'Šest oken, která najdou krev v břiše, v perikardu a vzduch nebo krev v hrudníku.', [
      T(['Okno', 'Kde', 'Hledáš'], [
        ['Pravý horní kvadrant (Morisonův prostor)', 'Pravý bok, střední axilární čára, 8.–11. mezižebří', 'Černý proužek mezi játry a ledvinou – **nejcitlivější místo**'],
        ['Levý horní kvadrant', 'Levý bok, výš a víc dozadu', 'Tekutina mezi slezinou a ledvinou / pod bránicí'],
        ['Nad sponou (pánev)', 'Nad sponou, příčně i podélně', 'Tekutina kolem močového měchýře'],
        ['Subxifoidální (srdce)', 'Pod hrudní kostí, sonda míří k levému rameni', 'Černý lem kolem srdce – **hemoperikard**'],
        ['Pravý a levý hrudník (rozšířené „e“)', 'Lineární sonda, 2.–3. mezižebří vpředu', '**Klouzání pleury** (chybí = pneumotorax), tekutina nad bránicí (hemotorax)'],
      ]),
      S('Postup na místě / v sanitce', [
        'Nejdřív MARCH – turniket a dekomprese nečekají na ultrazvuk.',
        'eFAST během transportu nebo při přípravě, **max. 2–3 minuty**.',
        'Pozitivní nález okamžitě předhlásit traumacentru („pozitivní FAST v Morisonu“).',
        'U nestabilního pacienta s pozitivním FAST = chirurgie, ne CT.',
      ]),
      P('**Pneumotorax na ultrazvuku:** chybí klouzání pleury, chybí „B-linie“; v M-módu „čárový kód“ místo „mořského pobřeží“. Místo, kde se klouzání zase objevuje, je „lung point“ – potvrzuje pneumotorax.'),
      B('rp', 'V RP', '/me přikládá sondu na pravý bok mezi játra a ledvinu  →  /do Je mezi játry a ledvinou černý proužek tekutiny?'),
    ], [
      Q('Nejcitlivější místo pro volnou tekutinu v břiše při FAST:', ['Nad sponou', 'Pravý horní kvadrant (Morisonův prostor)', 'Pupek', 'Levé podbřišek'], 1, 'Tekutina tam steká u ležícího pacienta.'),
      Q('Na lineární sondě chybí klouzání pleury a v M-módu je „čárový kód“:', ['Normál', 'Pneumotorax', 'Hemotorax', 'Plicní edém'], 1, 'Vzduch mezi pleurami.'),
      Q('Nestabilní pacient po bodnutí, pozitivní subxifoidální okno:', ['Hemoperikard – tamponáda, rychle k chirurgii', 'Normál', 'Plicní embolie', 'Pneumonie'], 0, 'Tekutina kolem srdce + šok.'),
    ]),

    L('us-rush-zastava', 'RUSH u šoku a ultrazvuk při zástavě', 14, 'Hledání příčiny šoku a PEA bez prodlužování pauzy v KPR.', [
      T(['RUSH – „pumpa, nádrž, trubky“', 'Co hledáš', 'Typ šoku'], [
        ['Pumpa – srdce', 'Tekutina v perikardu, slabé stahy, rozšířená pravá komora', 'Tamponáda, kardiogenní, plicní embolie'],
        ['Nádrž – objem', 'Dolní dutá žíla (úzká a kolabuje = prázdná; široká a nekolabuje = plná), volná tekutina (FAST), plíce (B-linie = edém), pneumotorax', 'Hypovolemický, obstrukční'],
        ['Trubky – cévy', 'Aneuryzma břišní aorty (nad 3 cm), trombóza hlubokých žil nohy', 'Ruptura aneuryzmatu, PE'],
      ]),
      S('Ultrazvuk během zástavy (AHA: nesmí prodloužit pauzu)', [
        'Sondu přilož **před** kontrolou rytmu (subxifoidálně), obraz zaznamenej během max. 10s pauzy.',
        'Žádný pohyb srdce + asystolie / PEA po dlouhé KPR → velmi špatná prognóza (jeden z faktorů).',
        '**Pseudo-PEA**: srdce se stahuje, ale pulz nehmatáš → velmi nízký tlak, ne skutečná zástava – adrenalin, tekutiny, hledat příčinu.',
        'Tamponáda, rozšířená pravá komora (PE), pneumotorax → konkrétní zásah.',
        'Fibrilace komor vypadající na monitoru jako asystolie se na ultrazvuku projeví chvěním stěny.',
      ]),
      B('danger', 'Pauza v kompresích', 'Studie ukazují, že s ultrazvukem se pauzy prodlužují. Pravidlo: **natáčí jeden, hodnotí se až po obnovení kompresí**, nikdy přes 10 sekund.'),
    ], [
      Q('Úzká dolní dutá žíla, která se s nádechem úplně zavírá, u pacienta v šoku:', ['Přetížení tekutinou', 'Hypovolémie – potřebuje objem', 'Tamponáda', 'Normál'], 1, 'Prázdná nádrž.'),
      Q('PEA, na ultrazvuku se srdce stahuje. Jde o:', ['Asystolii', 'Pseudo-PEA – extrémně nízký tlak', 'VF', 'Artefakt'], 1, 'Léčit hypotenzi a příčinu.'),
      Q('Jak dlouho smí trvat ultrazvuk při kontrole rytmu během KPR?', ['30 s', 'Max. 10 s', '1 minutu', 'Neomezeně'], 1, 'Komprese mají přednost.'),
    ]),
  ],
};

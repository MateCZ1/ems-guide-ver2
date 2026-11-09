import { P, T, S, B, Q, L } from './_h.js';

export default {
  id: 'vedeni', title: 'Vedení zásahu, hromadná neštěstí a předání', summary: 'Velení na místě, třídění START/SALT, CBRN, předání pacienta, dokumentace, souhlas a odmítnutí péče.',
  lessons: [
    L('ve-mci', 'Hromadné neštěstí a třídění', 16, 'Když je pacientů víc než rukou.', [
      S('První posádka na místě (METHANE)', [
        '**M**ajor incident – vyhlásit hromadné neštěstí (v intranetu tlačítko SOS).',
        '**E**xact location – přesné místo.',
        '**T**ype – co se stalo.',
        '**H**azards – nebezpečí (oheň, střelba, chemie).',
        '**A**ccess – příjezdové trasy, kde je shromaždiště.',
        '**N**umber – počet a závažnost zraněných.',
        '**E**mergency services – které složky jsou na místě a které potřebuješ.',
      ]),
      T(['START (dospělí)', 'Kategorie'], [
        ['Chodí', '**Zelená** – odložitelné'],
        ['Nedýchá ani po uvolnění DC', '**Černá** – mrtvý / neodvratně'],
        ['Nedýchá, po uvolnění DC začne', '**Červená** – okamžitě'],
        ['Dech nad 30/min', 'Červená'],
        ['Kapilární návrat nad 2 s / chybí radiální pulz', 'Červená (zastavit masivní krvácení na místě)'],
        ['Neplní jednoduché příkazy', 'Červená'],
        ['Ostatní', '**Žlutá** – odkladné'],
      ]),
      P('**SALT** (Sort – Assess – Lifesaving interventions – Treatment/Transport) přidává rychlé život zachraňující zákroky během třídění: turniket, uvolnění DC, dekomprese, autoinjektor antidota.'),
      B('tip', 'Velitel nezachraňuje', 'První zdravotník na místě je velitel zdravotní části, dokud ho někdo nevystřídá: nelze ošetřovat a zároveň řídit. Žilní vstupy čekají.'),
    ], [
      Q('Pacient při třídění START nedýchá, po uvolnění DC začne dýchat. Kategorie?', ['Černá', 'Červená', 'Žlutá', 'Zelená'], 1, 'Okamžité ošetření.'),
      Q('Co patří mezi zákroky během třídění SALT?', ['Intubace', 'Turniket a uvolnění dýchacích cest', 'Zavedení katetru', 'Nic'], 1, 'Jen rychlé život zachraňující zákroky.'),
      Q('Nechodící pacient, dýchá 24/min, radiální pulz hmatný, plní příkazy. Kategorie START?', ['Červená', 'Žlutá', 'Zelená', 'Černá'], 1, 'Splňuje všechna kritéria kromě chůze – odkladné ošetření.'),
    ]),

    L('ve-cbrn', 'Nebezpečné látky (CBRN) a bezpečnost', 10, 'Chemie, radiace a ochrana posádky.', [
      T(['Zóna', 'Kdo a co'], [
        ['Horká (kontaminovaná)', 'Jen hasiči (SAFR) v ochranných oblecích'],
        ['Teplá (dekontaminace)', 'Dekontaminace, zachraňující zákroky v ochraně'],
        ['Studená (bezpečná)', 'Zdravotníci, třídění, ošetření, transport'],
      ]),
      S('Zásady', [
        '**Vlastní bezpečí** – nepřibližovat se, přijíždět proti větru a do kopce.',
        'Svléknutí oblečení odstraní velkou část kontaminace.',
        'Nervově paralytické látky: atropin + pralidoxim (autoinjektory), benzodiazepiny na křeče.',
        'Radiace: život zachraňující péče má přednost před dekontaminací.',
      ]),
    ], [
      Q('Kde pracují zdravotníci při chemické nehodě?', ['V horké zóně', 'Ve studené zóně (po dekontaminaci)', 'Kdekoli', 'Uvnitř budovy'], 1, 'Bez ochrany do kontaminace nikdy.'),
    ]),

    L('ve-predani', 'Předání, dokumentace, souhlas a odmítnutí', 14, 'Strukturované předání a právní stránka péče.', [
      T(['MIST (trauma)', 'Obsah'], [
        ['M – Mechanism', 'Mechanismus úrazu'],
        ['I – Injuries', 'Zjištěná poranění'],
        ['S – Signs', 'Vitální funkce a jejich trend'],
        ['T – Treatment', 'Co bylo provedeno a kdy (turniket, léky, výboje)'],
      ]),
      P('U netraumatických pacientů **SBAR** (situace, anamnéza, hodnocení, doporučení). Předávej **v klidu, jednou, celému týmu**, pak teprve přesun na lůžko.'),
      S('Souhlas a odmítnutí péče', [
        'Pacient **při vědomí a schopný rozhodovat** (orientovaný, chápe informace, rozumí rizikům, dokáže vyjádřit rozhodnutí) může péči odmítnout.',
        'Vysvětli rizika srozumitelně, nabídni alternativy, zapoj rodinu.',
        'Sepiš **revers** (jméno, čas, co odmítá, jaká rizika byla vysvětlena, podpis / svědek).',
        'Pacient v bezvědomí nebo neschopný úsudku → **krajní nouze** – ošetřit v nezbytném rozsahu.',
        'Pacienta proti vůli nedržet ani nepřevážet – při ohrožení sebe / okolí přivolat SASP.',
      ]),
      B('tip', 'Dokumentace', 'Co není zapsáno, nestalo se. Časy, dávky, výboje, změny stavu, kdo rozhodl. U úmrtí a zásahů se SASP i čas a jména přítomných.'),
    ], [
      Q('Co obsahuje předání MIST?', ['Jen jméno', 'Mechanismus, poranění, vitální funkce, ošetření', 'Pojištění', 'Adresu'], 1, 'Strukturované předání traumatu.'),
      Q('Orientovaný pacient s bolestí na hrudi odmítá převoz. Postup?', ['Odvézt násilím', 'Vysvětlit rizika, nabídnout alternativy, sepsat revers', 'Odejít bez zápisu', 'Zavolat SASP, ať ho zatkne'], 1, 'Schopný pacient může odmítnout – po informování.'),
    ]),
  ],
};

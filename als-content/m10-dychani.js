import { P, CAP, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'dychani', title: 'Dýchací tísně', summary: 'Těžké astma, CHOPN, pneumonie, tenzní pneumotorax a jeho dekomprese.',
  lessons: [
    L('dy-astma', 'Těžké astma a CHOPN', 16, 'Od inhalací po ketamin a ventilaci.', [
      T(['Známky život ohrožujícího astmatu', ''], [
        ['Nedokáže mluvit ve větách', 'Únava, schvácenost'],
        ['„Tichý hrudník“ (téměř bez pískotů)', 'Velmi málo vzduchu proudí'],
        ['SpO₂ pod 92 %, cyanóza', 'Hypoxie'],
        ['**Normální nebo stoupající EtCO₂**', 'Únava – blíží se respirační selhání'],
        ['Bradykardie, porucha vědomí', 'Předzástava'],
      ]),
      CAP('shark', 'Bronchospasmus na kapnografii.'),
      D([
        ['Salbutamol (albuterol)', '2,5–5 mg nebulizace, opakovat / kontinuálně', 'Základ'],
        ['Ipratropium', '0,5 mg nebulizace (s prvními 3 dávkami salbutamolu)', 'Přídavek u těžkého'],
        ['Kortikoid', 'Methylprednisolon 125 mg i.v. / dexamethason 10 mg', 'Nástup za hodiny – podat brzy'],
        ['Magnesium sulfát', '2 g i.v. za 15–20 min', 'Těžké astma bez odpovědi'],
        ['Adrenalin', '0,3–0,5 mg i.m. (1 mg/ml)', 'Nehybný pacient, nejde inhalovat, anafylaxe'],
        ['Ketamin', '1–2 mg/kg (RSI), 0,5–1 mg/kg pro sedaci na NIV', 'Bronchodilatace'],
      ], 'Léky u astmatu'),
      P('**CHOPN:** podobně – salbutamol + ipratropium, kortikoid, cíl **SpO₂ 88–92 %**, včas **NIV/BiPAP**. Antibiotika podle protokolu při infekci.'),
      B('danger', 'Intubace astmatika', 'Nejrizikovější intubace vůbec. Ketamin, velký průměr kanyly, **nízká frekvence a dlouhý výdech**. Hypotenze po intubaci = vzduch uvězněný v plicích → odpojit, stlačit hrudník, vyloučit pneumotorax.'),
    ], [
      Q('Astmatik s „tichým hrudníkem“ a stoupajícím EtCO₂. Co to znamená?', ['Zlepšení', 'Hrozící respirační selhání', 'Hyperventilace', 'Nic'], 1, 'Málo vzduchu proudí a pacient se unavuje.'),
      Q('Dávka magnesia u těžkého astmatu?', ['2 g i.v. za 15–20 min', '10 g bolus', '0,5 g i.m.', 'Nepodává se'], 0, 'Bronchodilatační účinek.'),
      Q('Cílová SpO₂ u CHOPN s retencí CO₂?', ['100 %', '88–92 %', '94–98 %', '80 %'], 1, 'Vyhnout se hyperkapnii z kyslíku.'),
    ]),

    L('dy-ptx', 'Tenzní pneumotorax a dekomprese', 14, 'Poznat ho klinicky a uvolnit jehlou nebo prstovou torakostomií.', [
      T(['Známky tenzního PNO', ''], [
        ['Dušnost, tachykardie, hypotenze', 'Rozšířené krční žíly (u hypovolémie chybí)'],
        ['Jednostranně oslabené / chybějící dýchání', 'Hypersonorní poklep'],
        ['Ventilovaný pacient: stoupají tlaky, klesá saturace a tlak', 'Úchylka trachey je pozdní a nespolehlivá'],
        ['Traumatická zástava', 'Vždy oboustranná dekomprese'],
      ]),
      S('Jehlová dekomprese (dospělý)', [
        'Místo: **4.–5. mezižebří před střední axilární čárou** (výšky bradavky / laterálně od prsu) – vyšší úspěšnost než 2. mezižebří v medioklavikulární čáře (alternativa).',
        'Jehla **aspoň 8 cm** (14G / 10G), kolmo, **nad horním okrajem žebra** (pod žebrem vede céva a nerv).',
        'Syčení, zlepšení tlaku a ventilace = úspěch. Kanylu nech, fixuj, sleduj – může se ucpat.',
        'Neúspěch / opakování → **prstová torakostomie** (podle oprávnění): řez 3–4 cm ve stejném místě, tupá preparace nad žebrem, prst do pohrudniční dutiny.',
      ]),
      B('tip', 'Otevřený pneumotorax', 'Nasávající rána hrudníku → **ventilovaný hrudní obvaz** (chest seal s ventilem). Zhoršení po krytí = vzniká tenzní PNO → odlepit okraj / dekomprese.'),
      B('rp', 'V RP', '/me vyhmatá 5. mezižebří před střední axilární čárou a zavádí dekompresní jehlu nad horní okraj žebra  →  /do Ozvalo se syčení? Zlepšil se tlak a dýchání?'),
    ], [
      Q('Doporučené místo jehlové dekomprese u dospělého?', ['2. mezižebří u sterna', '4.–5. mezižebří před střední axilární čárou', 'Pod žebro v 8. mezižebří', 'Do břicha'], 1, 'Tenčí hrudní stěna, vyšší úspěšnost.'),
      Q('Proč zavádět jehlu nad horní okraj žebra?', ['Je to snazší', 'Pod dolním okrajem žebra vede céva a nerv', 'Kvůli bolesti', 'Nezáleží'], 1, 'Mezižeberní svazek.'),
      Q('Ventilovaný pacient po nehodě: tlaky v okruhu stoupají, SpO₂ a tlak klesají, vlevo neslyšíš dýchání.', ['Bronchospasmus', 'Tenzní pneumotorax vlevo', 'Hypoglykémie', 'Dislokace do jícnu'], 1, 'Okamžitá dekomprese.'),
    ]),

    L('dy-pneumonie', 'Pneumonie, aspirace a hyperventilace', 10, 'Infekce a „falešná“ dušnost, kterou nesmíš podcenit.', [
      P('**Pneumonie:** horečka, kašel, dušnost, chrůpky na jedné straně, bolest při nádechu. Hlídej **sepsi** (viz modul Šok). Kyslík na SpO₂ 94–98 %, tekutiny při hypotenzi, včasná antibiotika v nemocnici.'),
      P('**Aspirace:** bezvědomí, opilost, křeče, zvracení → dušnost, hypoxie, pískoty. Odsávat, poloha, kyslík, zvaž zajištění DC.'),
      T(['„Hyperventilace z úzkosti“ – diagnóza vyloučením', 'Co vyloučit'], [
        ['Plicní embolie', 'Tachykardie, hypoxie, rizikové faktory'],
        ['DKA', 'Glykemie, aceton, Kussmaulovo dýchání'],
        ['Otrava salicyláty', 'Hučení v uších, zvracení'],
        ['ACS, pneumotorax, astma', 'EKG, poslech'],
      ]),
      B('danger', 'Nedýchat do sáčku', 'Dýchání do sáčku může u pacienta s PE nebo DKA způsobit hypoxii nebo zhoršit acidózu. Uklidni, kouč dýchání, vyšetři.'),
    ], [
      Q('Mladá žena „hyperventiluje“, glykemie 28 mmol/l, aceton z dechu:', ['Úzkost', 'Diabetická ketoacidóza', 'Astma', 'Panika'], 1, 'Kussmaulovo dýchání.'),
      Q('Proč nedávat dýchat do sáčku?', ['Je to nehygienické', 'U skryté PE nebo DKA může zhoršit stav', 'Nefunguje to nikdy', 'Kvůli SpO₂ čidlu'], 1, 'Vždy nejdřív vyloučit vážnou příčinu.'),
    ]),
  ],
};

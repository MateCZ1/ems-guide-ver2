import { P, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'porod', title: 'Porodnictví a novorozenec', summary: 'Porod v terénu a jeho komplikace, poporodní krvácení, eklampsie, resuscitace novorozence (NRP).',
  lessons: [
    L('po-komplikace', 'Komplikace porodu', 16, 'Dystokie ramének, konec pánevní, výhřez pupečníku.', [
      T(['Komplikace', 'Poznáš', 'Postup'], [
        ['Dystokie ramének', 'Hlavička se po porodu „stáhne“ zpět k hrázi („želví znamení“)', '**HELPERR**: volat pomoc, **McRobertsův manévr** (stehna maximálně k břichu) + **tlak nad sponou** (ne na fundus), poloha „na čtyřech“, vybavení zadní ručky'],
        ['Konec pánevní', 'Jako první se rodí zadeček / nožky', '**Ruce pryč**, nechat rodit, podpírat tělo; když hlavička nejde do 3 min – manévr podle protokolu, vytvořit dýchací prostor prsty'],
        ['Výhřez pupečníku', 'Pupečník v pochvě nebo před hlavičkou', 'Poloha koleno-loket / Trendelenburg, **rukou nadzvednout předléhající část** z pupečníku, pupečník nevracet, vlhce krýt, transport'],
        ['Předčasný porod', 'Před 37. týdnem', 'Teplo (fólie / sáček u nezralých), připravit resuscitaci novorozence'],
      ]),
      B('danger', 'Nikdy netlač na fundus', 'Tlak na děložní fundus u dystokie ramének zhorší zaklínění a může poranit dítě i matku.'),
      B('rp', 'V RP', '/me zvedne rodičce nohy maximálně k břichu a kolega tlačí nad sponou  →  /do Uvolnilo se raménko a dítě se porodilo?'),
    ], [
      Q('Hlavička se po porodu stáhne k hrázi a ramínka nejdou. První manévr?', ['Tlak na fundus', 'McRoberts + tlak nad sponou', 'Tah za hlavičku', 'Čekat'], 1, 'HELPERR.'),
      Q('Výhřez pupečníku – co uděláš?', ['Vrátíš pupečník zpět', 'Nadzvedneš předléhající část a uložíš matku do koleno-loketní polohy', 'Přestřihneš pupečník', 'Nic'], 1, 'Uvolnit tlak na pupečník.'),
    ]),

    L('po-krvaceni', 'Poporodní krvácení a eklampsie', 14, 'Nejčastější příčiny úmrtí matek – a co s nimi.', [
      T(['4 T poporodního krvácení', ''], [
        ['Tonus (70 %)', 'Ochablá děloha – masáž'], ['Trauma', 'Poranění porodních cest – tlak'], ['Tkáň', 'Zadržená placenta'], ['Trombin', 'Porucha srážení'],
      ]),
      D([
        ['Oxytocin', '**10 IU i.m.** (nebo pomalu i.v. podle protokolu)', 'Po porodu dítěte / u krvácení'],
        ['TXA', '1 g i.v. za 10 min (do 3 h od porodu), opakovat po 30 min', 'Poporodní krvácení'],
        ['Magnesium sulfát', '**4–6 g i.v. za 15–20 min** (nebo 10 g i.m. – 5 g do každé hýždě)', 'Eklampsie / těžká preeklampsie'],
        ['Kalcium glukonát', '1 g i.v.', 'Toxicita hořčíku (útlum dechu, chybějící reflexy)'],
      ]),
      S('Poporodní krvácení', [
        '**Masáž dělohy** přes břicho, dokud není tvrdá.',
        'Přiložit dítě k prsu (uvolní oxytocin).',
        'Oxytocin, TXA, tekutiny / krev, kyslík, protišoková poloha.',
        'Bimanuální komprese podle protokolu, rychlý transport.',
      ]),
      P('**Preeklampsie / eklampsie:** po 20. týdnu (nebo do 6 týdnů po porodu) vysoký tlak, bolest hlavy, poruchy vidění, bolest v epigastriu, otoky → křeče = eklampsie. Léčba: **hořčík**, poloha na levém boku, kyslík, tlumené prostředí.'),
    ], [
      Q('Nejčastější příčina poporodního krvácení?', ['Trauma', 'Ochablá děloha (tonus)', 'Porucha srážení', 'Placenta'], 1, 'Masáž a oxytocin.'),
      Q('Dávka magnesia u eklampsie?', ['4–6 g i.v. za 15–20 min', '0,5 g i.m.', '20 g bolus', 'Nepodává se'], 0, 'Nebo 10 g i.m.'),
      Q('Útlum dechu po hořčíku. Antidotum?', ['Naloxon', 'Kalcium glukonát', 'Flumazenil', 'Atropin'], 1, 'Kalcium antagonizuje hořčík.'),
    ]),

    L('po-novorozenec', 'Resuscitace novorozence (NRP)', 16, 'Zlatá minuta: teplo, dýchání, ventilace – komprese až když tep zůstane nízký.', [
      S('Algoritmus NRP (AHA)', [
        '**Hned po porodu:** donošené? dýchá / křičí? dobrý tonus? → ano: na matku, osušit, teplo.',
        'Jinak: **osušit, zahřát, polohovat** hlavu (lehce podložit ramena), odsát jen při obstrukci, stimulovat.',
        '**Apnoe / lapavé dechy nebo tep pod 100/min → ventilace přetlakem do 60 s** („zlatá minuta“), 40–60 dechů/min, SpO₂ čidlo na **pravou ruku**.',
        'Kyslík: donošené začít **21 %** (vzduch), nedonošené 21–30 %, titrovat podle cílové SpO₂.',
        'Tep pod 100 přes ventilaci → zkontroluj **MR SOPA** (maska, poloha, odsátí, otevřená ústa, tlak, alternativní DC).',
        '**Tep pod 60/min po 30 s účinné ventilace → komprese 3:1** (90 kompresí + 30 dechů/min), kyslík 100 %, zajistit DC.',
        'Tep stále pod 60 → **adrenalin 0,01–0,03 mg/kg i.v./i.o.** (endotracheálně 0,05–0,1 mg/kg), objem 10 ml/kg při podezření na krevní ztrátu.',
      ]),
      T(['Čas po porodu', 'Cílová SpO₂ (pravá ruka)'], [['1 min', '60–65 %'], ['2 min', '65–70 %'], ['3 min', '70–75 %'], ['4 min', '75–80 %'], ['5 min', '80–85 %'], ['10 min', '85–95 %']]),
      B('tip', 'Ventilace je všechno', 'Většina novorozenců potřebuje jen osušit, zahřát a ventilovat. Tep stoupá, když ventilace funguje – nejlepší známka úspěchu.'),
    ], [
      Q('Novorozenec nedýchá, tep 80/min. Co do 60 s?', ['Komprese', 'Ventilace přetlakem', 'Adrenalin', 'Jen stimulace'], 1, 'Zlatá minuta.'),
      Q('Kdy zahájit komprese u novorozence?', ['Tep pod 100', 'Tep pod 60 po 30 s účinné ventilace', 'Hned po porodu', 'Nikdy'], 1, 'Poměr 3:1.'),
      Q('S jakou koncentrací kyslíku začít ventilaci donošeného?', ['100 %', '21 % (vzduch)', '50 %', 'Bez kyslíku a bez vzduchu'], 1, 'Titrovat podle cílové SpO₂.'),
      Q('Kam nasadit saturační čidlo u novorozence?', ['Levá noha', 'Pravá ruka (preduktálně)', 'Ucho', 'Čelo'], 1, 'Odráží okysličení mozku.'),
    ]),
  ],
};

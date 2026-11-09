import { P, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'porod', title: 'Porodnictví', summary: 'Porod v terénu a jeho komplikace, poporodní krvácení a eklampsie.',
  lessons: [
    L('po-komplikace', 'Komplikace porodu', 16, 'Dystokie ramének, konec pánevní, výhřez pupečníku.', [
      T(['Komplikace', 'Poznáš', 'Postup'], [
        ['Dystokie ramének', 'Hlavička se po porodu „stáhne“ zpět k hrázi („želví znamení“)', '**HELPERR**: volat pomoc, **McRobertsův manévr** (stehna maximálně k břichu) + **tlak nad sponou** (ne na fundus), poloha „na čtyřech“, vybavení zadní ručky'],
        ['Konec pánevní', 'Jako první se rodí zadeček / nožky', '**Ruce pryč**, nechat rodit, podpírat tělo; když hlavička nejde do 3 min – manévr podle protokolu, vytvořit dýchací prostor prsty'],
        ['Výhřez pupečníku', 'Pupečník v pochvě nebo před hlavičkou', 'Poloha koleno-loket / Trendelenburg, **rukou nadzvednout předléhající část** z pupečníku, pupečník nevracet, vlhce krýt, transport'],
        ['Předčasný porod', 'Před 37. týdnem', 'Rychlý převoz do porodnice'],
      ]),
      B('danger', 'Nikdy netlač na fundus', 'Tlak na děložní fundus u dystokie ramének zhorší zaklínění a může poranit dítě i matku.'),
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

  ],
};

import { P, TW, ECG, T, S, B, Q, L } from './_h.js';

export default {
  id: '12svod', title: '12svodové EKG a infarkt', summary: 'Pořízení, kritéria STEMI, lokalizace, STEMI ekvivalenty, co infarkt napodobuje, elektrolyty a léky.',
  lessons: [
    L('tw-porizeni', 'Pořízení 12svodu a přídatné svody', 10, 'Správné umístění hrudních elektrod a kdy natočit V4R a V7–V9.', [
      T(['Elektroda', 'Umístění'], [
        ['V1', '4. mezižebří vpravo u hrudní kosti'],
        ['V2', '4. mezižebří vlevo u hrudní kosti'],
        ['V3', 'Mezi V2 a V4'],
        ['V4', '5. mezižebří v medioklavikulární čáře'],
        ['V5', 'Ve výšce V4, přední axilární čára'],
        ['V6', 'Ve výšce V4, střední axilární čára'],
      ]),
      S('Postup', [
        'Pacient vleže, v klidu, nemluví (svalový šum).',
        'Končetinové elektrody na končetiny nebo blízko kořenů končetin, hrudní podle tabulky (u žen pod prsem, ne na prs).',
        'Natoč, zkontroluj kvalitu, **přečti sám** – automatická interpretace přístroje se plete.',
        '**Opakuj** každých 15–30 minut nebo při změně bolesti – infarkt se vyvíjí.',
        '**Odešli** EKG do cílové nemocnice (PCI centra), pokud protokol umožňuje.',
      ]),
      T(['Přídatný svod', 'Kdy', 'Jak'], [
        ['V4R', '**Každý spodní STEMI** – hledáš infarkt pravé komory', 'Elektrodu V4 přelep zrcadlově na pravou stranu; ST elevace ≥ 1 mm = infarkt PK'],
        ['V7–V9', 'Deprese ST ve V1–V3 (podezření na zadní infarkt)', 'V7 zadní axilární, V8 pod lopatkou, V9 vedle páteře, ve výšce V6; ST elevace ≥ 0,5 mm = zadní STEMI'],
      ]),
      B('danger', 'Infarkt pravé komory a nitroglycerin', 'Pravá komora potřebuje „plnění“. Nitroglycerin rozšíří žíly, sníží návrat krve a tlak se může zřítit. **Spodní STEMI → nejdřív V4R, teprve pak nitráty.** Při hypotenzi tekutiny po 250 ml.'),
    ], [
      Q('Kam patří elektroda V4?', ['4. mezižebří vpravo u sterna', '5. mezižebří v medioklavikulární čáře', 'Střední axilární čára', 'Pod pravou klíční kost'], 1, 'V4 je orientační bod pro V5 a V6.'),
      Q('Spodní STEMI – co natočíš, než podáš nitroglycerin?', ['V7–V9', 'V4R', 'Nic, nitroglycerin hned', 'Opakované V1'], 1, 'Vyloučit infarkt pravé komory.'),
      Q('Jak často opakovat 12svod u bolesti na hrudi?', ['Jednou stačí', 'Každých 15–30 min nebo při změně bolesti', 'Až v nemocnici', 'Každé 2 hodiny'], 1, 'Změny se vyvíjejí v čase.'),
    ]),

    L('tw-stemi', 'Kritéria STEMI a lokalizace', 16, 'Kde je elevace, která tepna je ucpaná a co čekat.', [
      P('**STEMI** = nová elevace ST v bodě J ve **dvou sousedních svodech**: ≥ 1 mm ve všech svodech kromě V2–V3, kde platí **≥ 2 mm u mužů nad 40 let, ≥ 2,5 mm u mužů pod 40 let, ≥ 1,5 mm u žen**.'),
      T(['Stěna', 'Svody s elevací', 'Recipročně (deprese)', 'Tepna', 'Na co myslet'], [
        ['Spodní', 'II, III, aVF', 'I, aVL', 'Pravá koronární (80 %)', 'Bradykardie, AV blokády, infarkt PK (V4R)'],
        ['Přední / septální', 'V1–V4', 'II, III, aVF', 'RIA (LAD)', 'Velký infarkt, srdeční selhání, VF'],
        ['Boční', 'I, aVL, V5, V6', 'II, III, aVF', 'Ramus circumflexus / diagonála', '—'],
        ['Anterolaterální', 'V1–V6, I, aVL', 'II, III, aVF', 'Proximální RIA („widow maker“)', 'Kardiogenní šok'],
        ['Zadní', 'V7–V9 (elevace)', 'V1–V3 deprese + vysoké R', 'Circumflex / pravá koronární', 'Snadno přehlédnutelný'],
        ['Pravá komora', 'V4R', '—', 'Proximální pravá koronární', 'Hypotenze, citlivost na nitráty'],
      ]),
      TW('inferior', 'Spodní STEMI: elevace II, III, aVF, reciproční deprese I a aVL.'),
      TW('anterior', 'Přední STEMI: elevace V1–V4.'),
      TW('anterolateral', 'Anterolaterální STEMI: elevace V2–V6, I a aVL.'),
      TW('posterior', 'Zadní infarkt: deprese ST ve V1–V3 s vysokými R – „zrcadlo“ zadní elevace. Natoč V7–V9.'),
      B('aha', 'Čas je sval', 'Cíl AHA: od prvního kontaktu s pacientem po otevření tepny (**FMC-to-device**) do **90 minut**. Předem ohlášený STEMI s odeslaným EKG zkracuje čas v nemocnici.'),
    ], [
      Q('Elevace ST ve II, III a aVF s depresí v I a aVL. Diagnóza?', ['Přední STEMI', 'Spodní STEMI', 'Perikarditida', 'Zadní STEMI'], 1, 'Spodní stěna + reciproční změny.', { twelve: 'inferior' }),
      Q('Který obraz vidíš?', ['Přední STEMI', 'Spodní STEMI', 'Normální EKG', 'LBBB'], 0, 'Elevace ve V1–V4.', { twelve: 'anterior' }),
      Q('Deprese ST ve V1–V3 s vysokými R. Co natočíš?', ['V4R', 'V7–V9', 'Nic', 'Opakovaný svod II'], 1, 'Podezření na zadní STEMI.'),
      Q('Jaký je cílový čas od prvního kontaktu po otevření tepny?', ['Do 90 minut', 'Do 6 hodin', 'Do 24 hodin', 'Na čase nezáleží'], 0, 'FMC-to-device ≤ 90 min.'),
      Q('Kritérium STEMI ve svodech V2–V3 u ženy?', ['≥ 0,5 mm', '≥ 1,5 mm', '≥ 2,5 mm', '≥ 5 mm'], 1, 'U žen ≥ 1,5 mm.'),
    ]),

    L('tw-ekvivalenty', 'STEMI ekvivalenty a blokády ramének', 16, 'Obrazy, které nejsou „klasický STEMI“, ale znamenají ucpanou tepnu.', [
      TW('dewinter', 'De Winter: vzestupná deprese ST s vysokými hrotnatými T ve V1–V6 – akutní uzávěr RIA. Léčí se jako STEMI.'),
      TW('wellens', 'Wellens: hluboké nebo bifázické T ve V2–V3 u pacienta, kterého **teď nic nebolí** – kritická stenóza RIA, hrozí velký přední infarkt. Nezatěžovat, do nemocnice.'),
      TW('avr', 'Elevace v aVR s difuzní depresí ST: ischemie kmene levé koronární nebo tří tepen – velmi vysoké riziko.'),
      TW('lbbb', 'Blokáda levého raménka: široké QRS, ST a T opačně než QRS (diskordance) – to je u LBBB normální.'),
      P('**LBBB a stimulace komor** maskují infarkt. Pomáhají **Sgarbossova kritéria** (modifikovaná podle Smithe) – každé z nich svědčí pro akutní infarkt:'),
      T(['Kritérium', 'Význam'], [
        ['Konkordantní elevace ST ≥ 1 mm (ST stejným směrem jako QRS)', 'Silně svědčí pro infarkt'],
        ['Konkordantní deprese ST ≥ 1 mm ve V1–V3', 'Svědčí pro zadní / přední infarkt'],
        ['Nepřiměřeně diskordantní elevace – poměr ST/S ≥ 25 % (modif. Smith)', 'Svědčí pro infarkt'],
      ]),
      TW('rbbb', 'Blokáda pravého raménka: rSR´ („králičí uši“) ve V1, široké S v I a V6. ST elevaci u RBBB hodnotíš normálně.'),
      B('tip', 'Nová LBBB', 'Podle aktuálních doporučení už samotná „nová LBBB“ neznamená STEMI. Hodnoť klinický stav a Sgarbossova kritéria; nestabilní pacient s bolestí a LBBB jde do PCI centra.'),
    ], [
      Q('Pacient s bolestí na hrudi, ve V2–V4 vzestupné deprese ST s vysokými T. Jak postupuješ?', ['Je to normál', 'Jako STEMI (de Winter) – PCI centrum', 'Perikarditida', 'Hyperkalémie'], 1, 'De Winter je STEMI ekvivalent.', { twelve: 'dewinter' }),
      Q('Hluboké symetrické T ve V2–V3 u pacienta bez aktuální bolesti znamená:', ['Nic', 'Wellensův syndrom – kritická stenóza RIA', 'Brugada', 'Hypokalémie'], 1, 'Hrozí velký přední infarkt – nezatěžovat, transport.'),
      Q('Konkordantní elevace ST ≥ 1 mm u pacienta s LBBB:', ['Je u LBBB normální', 'Svědčí pro akutní infarkt (Sgarbossa)', 'Svědčí pro perikarditidu', 'Je artefakt'], 1, 'U LBBB jsou ST normálně diskordantní.'),
      Q('Co vidíš?', ['RBBB', 'LBBB', 'Spodní STEMI', 'Normál'], 1, 'Široké QRS, ve V1 hluboké S, v I a V6 široké R se zářezem.', { twelve: 'lbbb' }),
    ]),

    L('tw-mimiky', 'Co infarkt napodobuje', 14, 'Perikarditida, časná repolarizace, Brugada, WPW, aneuryzma a další.', [
      TW('pericarditis', 'Perikarditida: difuzní konkávní elevace ST téměř ve všech svodech, deprese PR, deprese ST jen v aVR (a V1). Bolest se mění s polohou a dýcháním.'),
      T(['Napodobitel', 'Jak ho poznat'], [
        ['Perikarditida', 'Difuzní elevace (ne podle povodí tepny), deprese PR, chybí reciproční změny, horečka, bolest úlevová v předklonu'],
        ['Časná repolarizace (BER)', 'Mladí, sportovci, „háček“ na konci QRS (J bod), V2–V4, beze změny v čase'],
        ['Hypertrofie levé komory', 'Vysoké voltáže, deprese ST a negativní T v V5–V6 („strain“)'],
        ['Aneuryzma levé komory', 'Starý infarkt, Q vlny + přetrvávající elevace ST'],
        ['Takotsubo („zlomené srdce“)', 'Stres, ženy po menopauze – vypadá jako STEMI, rozhodne až katetrizace → **léčíš jako STEMI**'],
        ['Brugada', 'Klenutá elevace ST ve V1–V2 s negativní T; riziko náhlé smrti, horečka ho zvýrazní'],
        ['Hyperkalémie', 'Hrotnaté T, široké QRS, ploché P'],
      ]),
      TW('brugada', 'Brugadův obraz: klenutá elevace ST ve V1–V2. Synkopa + tento obraz = vysoké riziko VF.'),
      B('danger', 'Pravidlo terénu', 'Když nevíš, jestli je to STEMI, nebo napodobitel, **odešli EKG a konzultuj**. Chybné „to je jen perikarditida“ stojí srdeční sval.'),
    ], [
      Q('Difuzní elevace ST, deprese PR, bolest se zlepšuje v předklonu. Nejpravděpodobněji:', ['STEMI', 'Perikarditida', 'Brugada', 'Hypokalémie'], 1, 'Klasický obraz perikarditidy.', { twelve: 'pericarditis' }),
      Q('Mladý sportovec, „háček“ na konci QRS ve V2–V4, EKG se nemění v čase:', ['Časná repolarizace', 'Přední STEMI', 'Tamponáda', 'PE'], 0, 'Benigní varianta – ale vždy porovnej s klinikou.'),
      Q('Synkopa při horečce a klenutá elevace ST ve V1–V2:', ['Brugadův syndrom – riziko VF', 'Perikarditida', 'Normál', 'Hyperkalémie'], 0, 'Horečka Brugadův obraz zvýrazňuje, riziko náhlé smrti.'),
    ]),

    L('tw-elektrolyty', 'Elektrolyty a léky na EKG', 14, 'Hyperkalémie, hypokalémie, tricyklická antidepresiva, digoxin.', [
      ECG('hyperk', 'Hyperkalémie: hrotnaté vysoké T, rozšířené QRS, oploštělé P.'),
      TW('hyperk', 'Hyperkalémie na 12svodu: hrotnaté T ve všech svodech, široké QRS.'),
      T(['K⁺ (mmol/l)', 'Typický EKG obraz'], [
        ['5,5–6,5', 'Hrotnaté, úzké T'],
        ['6,5–7,5', 'Prodloužené PR, oploštělé až chybějící P'],
        ['nad 7,5', 'Široké QRS, bradykardie, junkční / únikové rytmy'],
        ['nad 8–9', '„Sinusová vlna“, VF, asystolie'],
      ]),
      P('**Hyperkalémie** (selhání ledvin, dialyzovaný pacient, který vynechal dialýzu, crush syndrom, rhabdomyolýza, popáleniny): **kalcium** stabilizuje srdce během minut, **salbutamol** a **bikarbonát** posunou draslík do buněk.'),
      T(['Stav', 'EKG', 'Léčba v terénu'], [
        ['Hypokalémie', 'Ploché T, U vlna, prodloužené QT, extrasystoly', 'Kontrola Mg, opatrná suplementace v nemocnici'],
        ['Tricyklická antidepresiva', 'Široké QRS (> 100 ms), vysoké R v aVR, sinusová tachykardie, pravá osa', '**Bikarbonát sodný 1–2 mmol/kg i.v.** bolusy, cíl QRS < 100 ms'],
        ['Digoxin', 'Miskovité deprese ST, bradykardie, různé arytmie', 'Toxicita: konzultace (protilátky)'],
        ['Betablokátory / blokátory Ca kanálů', 'Bradykardie, AV blokády', 'Kalcium, glukagon, vysoké dávky inzulinu, stimulace'],
      ]),
      TW('tca', 'Otrava tricyklickými antidepresivy: široké QRS, vysoký terminální R v aVR.'),
    ], [
      Q('Dialyzovaný pacient vynechal 2 dialýzy, na EKG hrotnaté T a široké QRS. Co podáš jako první?', ['Furosemid', 'Kalcium i.v.', 'Atropin', 'Amiodaron'], 1, 'Kalcium stabilizuje membrány myokardu během minut.', { ecg: 'hyperk' }),
      Q('Otrava TCA, QRS 140 ms. Lék?', ['Bikarbonát sodný 1–2 mmol/kg', 'Flumazenil', 'Adenosin', 'Fyziostigmin'], 0, 'Sodík a alkalizace zúží QRS.'),
      Q('Co vidíš na 12svodu?', ['Spodní STEMI', 'Hyperkalémie', 'Perikarditida', 'Normál'], 1, 'Hrotnaté T ve všech svodech + široké QRS.', { twelve: 'hyperk' }),
    ]),
  ],
};

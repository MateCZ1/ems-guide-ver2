import { P, ECG, T, S, B, Q, L } from './_h.js';

export default {
  id: 'rytmy', title: 'Rytmy na monitoru', summary: 'Všechny rytmy, které na LIFEPAKu uvidíš: jak je poznat, co znamenají a co s nimi.',
  lessons: [
    L('ry-sinus', 'Sinusové rytmy', 10, 'Normál, bradykardie, tachykardie a sinusová arytmie.', [
      P('Sinusový rytmus = **před každým QRS jedna stejná P vlna, pozitivní ve svodu II**, PR stálé. Liší se jen frekvencí a pravidelností.'),
      ECG('sbrady', 'Sinusová bradykardie (pod 60/min).'),
      ECG('stach', 'Sinusová tachykardie (nad 100/min) – P vlny často splývají s předchozí T.'),
      ECG('sarr', 'Sinusová arytmie: frekvence kolísá s dýcháním – u mladých normální.'),
      T(['Rytmus', 'Časté příčiny', 'Co dělat'], [
        ['Sinusová bradykardie', 'Sportovec, spánek, hypoxie, hypotermie, betablokátory, zvýšený nitrolební tlak, spodní infarkt', 'Léčit jen symptomatickou (hypotenze, porucha vědomí) – viz algoritmus bradykardie'],
        ['Sinusová tachykardie', 'Bolest, strach, horečka, **krvácení/šok**, hypoxie, dehydratace, plicní embolie, drogy', '**Léčíš příčinu**, nikdy ne frekvenci. Žádná kardioverze ani adenosin.'],
      ]),
      B('danger', 'Sinusová tachykardie u traumatu', 'Tachykardie 120/min po nehodě je **šok, dokud se neprokáže opak**. Sinusová tachykardie je kompenzace – „zpomalit“ ji léky by pacienta zabilo.'),
    ], [
      Q('Pacient po nehodě má sinusovou tachykardii 130/min a tlak 95/60. Co je prioritou?', ['Adenosin', 'Hledat a zastavit krvácení, léčit šok', 'Kardioverze', 'Betablokátor'], 1, 'Sinusová tachykardie je příznak – léčí se příčina.'),
      Q('Jak poznáš sinusový rytmus?', ['Žádné P vlny', 'Před každým QRS stejná pozitivní P vlna ve II, stálé PR', 'Široké QRS', 'Pilovité vlny'], 1, 'To je definice sinusového rytmu.'),
      Q('Co vidíš?', ['Sinusová bradykardie', 'AV blokáda III. stupně', 'Junkční rytmus', 'Asystolie'], 0, 'Pomalý pravidelný rytmus, P před každým úzkým QRS.', { ecg: 'sbrady' }),
    ]),

    L('ry-sine', 'Síňové arytmie: fibrilace, flutter, MAT, extrasystoly', 14, 'Nepravidelné úzké rytmy a jejich rizika.', [
      ECG('afib', 'Fibrilace síní (AF): zcela nepravidelné R–R, žádné P vlny, vlnitá izolinie.'),
      P('**Fibrilace síní** je nejčastější arytmie. Síně „vibrují“ (350–600/min), AV uzel propouští vzruchy nepravidelně. Rizika: rychlá odpověď komor (nad 150/min) → pokles tlaku; **tvorba sraženin v síni → mozková mrtvice** (proto pacienti berou antikoagulancia).'),
      ECG('aflutter', 'Flutter síní 4:1: pravidelné „pilovité“ vlny (~300/min), každá čtvrtá převedena.'),
      ECG('aflutter2', 'Flutter 2:1: komory přesně kolem 150/min – pila se schová v QRS a T. Pravidelná úzká tachykardie 150/min = mysli na flutter.'),
      ECG('mat', 'Multifokální síňová tachykardie (MAT): nepravidelná, aspoň 3 různé tvary P vln. Typicky u těžké CHOPN – léčíš plíce, ne rytmus.'),
      ECG('pac', 'Síňová extrasystola (PAC): předčasný stah s jinak vypadající P vlnou. Obvykle neškodná.'),
      T(['Stav', 'Léčba v terénu (AHA)'], [
        ['AF/flutter nestabilní (hypotenze, šok, bolest na hrudi, porucha vědomí)', 'Synchronizovaná kardioverze (AF 120–200 J, flutter 50–100 J)'],
        ['AF/flutter stabilní s rychlou odpovědí', 'Kontrola frekvence: diltiazem 0,25 mg/kg i.v. nebo metoprolol 5 mg i.v. (podle protokolu), monitorace, transport'],
        ['AF trvající nad 48 hodin / neznámo jak dlouho', 'U stabilního pacienta **ne** kardioverze – riziko embolie z odplavené sraženiny'],
      ]),
      B('tip', 'Nepravidelný + široký + velmi rychlý', 'Fibrilace síní s preexcitací (WPW) – žádný adenosin, diltiazem, metoprolol ani digoxin. Viz lekce o SVT a WPW.'),
    ], [
      Q('Pravidelná úzká tachykardie přesně kolem 150/min – na co myslet?', ['Flutter síní 2:1', 'Komorová tachykardie', 'Sinusová bradykardie', 'Asystolie'], 0, 'Flutter má síně ~300/min, při převodu 2:1 komory ~150.'),
      Q('Proč je u fibrilace síní riziko mozkové mrtvice?', ['Kvůli vysokému tlaku', 'V nepohyblivé síni vznikají sraženiny', 'Kvůli nízkému cukru', 'Neexistuje'], 1, 'Krev v „vibrující“ síni stagnuje a sráží se.'),
      Q('Stabilní AF trvající 3 dny s frekvencí 140/min. Kardioverze v terénu?', ['Ano, ihned 200 J', 'Ne – riziko embolie, kontrola frekvence a transport', 'Ano, 360 J', 'Adenosin'], 1, 'Kardioverze AF nad 48 h bez antikoagulace hrozí mrtvicí; u stabilního pacienta ji neděláš.'),
      Q('Co vidíš?', ['Fibrilace síní', 'Flutter síní', 'SVT', 'Junkční rytmus'], 1, 'Pravidelné pilovité vlny mezi QRS.', { ecg: 'aflutter' }),
    ]),

    L('ry-svt', 'SVT a WPW', 14, 'Pravidelné úzké tachykardie: vagové manévry, adenosin, kardioverze.', [
      ECG('svt', 'Supraventrikulární tachykardie (AVNRT/AVRT): pravidelná, úzká, 150–250/min, P vlny nejsou vidět nebo jsou schované za QRS.'),
      P('SVT je většinou **reentry** – vzruch krouží v okruhu přes AV uzel. Proto pomůže, když se AV uzel na okamžik zablokuje (vagový manévr, adenosin).'),
      S('Stabilní SVT (AHA)', [
        '**Modifikovaný Valsalvův manévr:** pacient vsedě 15 s fouká do 10ml stříkačky (až se píst pohne), pak ho rychle položíš na záda a zvedneš nohy na 45° na 15 s. Úspěšnost kolem 40 %.',
        '**Adenosin 6 mg i.v. rychlou injekcí** do co nejbližší žíly (loket), ihned **proplach 20 ml FR**, končetinu zvednout. Při neúspěchu **12 mg**, případně ještě jednou 12 mg.',
        'Varuj pacienta: na pár vteřin pocit „zástavy srdce“, tlak na hrudi, návaly. Na monitoru může být krátká pauza / asystolie.',
        'Při neúspěchu: diltiazem nebo betablokátor (podle protokolu), konzultace.',
        '**Nestabilní** SVT → synchronizovaná kardioverze 50–100 J.',
      ]),
      ECG('wpw', 'WPW v sinusovém rytmu: krátké PR, „delta vlna“ (pozvolný začátek QRS), lehce rozšířený QRS.'),
      B('danger', 'Adenosin – kontraindikace a pozor', 'Astma (bronchospasmus), AV blokáda II.–III. stupně, nepravidelná nebo polymorfní široká tachykardie (AF s WPW). Pacienti po transplantaci srdce nebo na dipyridamolu → dávku snížit na 3 mg.'),
      B('rp', 'V RP', '/me nechá pacienta foukat do stříkačky a pak ho položí se zvednutými nohami  →  /do Zpomalil se rytmus na monitoru?'),
    ], [
      Q('Jak se podává adenosin?', ['Pomalu během 5 minut', 'Rychlou injekcí a ihned propláchnout 20 ml', 'Intramuskulárně', 'Do infuze 500 ml'], 1, 'Adenosin má poločas několik sekund – musí se k srdci dostat rychle.'),
      Q('Druhá dávka adenosinu u dospělého je:', ['3 mg', '6 mg', '12 mg', '24 mg'], 2, 'AHA: 6 mg, poté 12 mg (případně ještě 12 mg).'),
      Q('U kterého pacienta adenosin nepodáš?', ['Mladá žena s pravidelnou SVT', 'Pacient s těžkým astmatem', 'Stabilní pacient s SVT 180/min', 'Pacient po neúspěšném Valsalvě'], 1, 'Adenosin může vyvolat bronchospasmus.'),
      Q('Co je první krok u stabilní SVT?', ['Kardioverze 200 J', 'Vagový manévr (modifikovaný Valsalva)', 'Amiodaron', 'Atropin'], 1, 'Nejšetrnější a často účinný.'),
      Q('Co vidíš?', ['Sinusová tachykardie', 'SVT', 'Fibrilace komor', 'Komorová tachykardie'], 1, 'Pravidelná úzká tachykardie kolem 190/min bez viditelných P.', { ecg: 'svt' }),
    ]),

    L('ry-junkce-komory', 'Junkční rytmy, extrasystoly a únikové rytmy', 12, 'Rytmy z AV junkce a z komor – kdy jsou záchrana a kdy hrozba.', [
      ECG('jxn', 'Junkční rytmus 40–60/min: úzké QRS, P vlna chybí, je obrácená nebo za QRS.'),
      ECG('pvc', 'Komorové extrasystoly (PVC): předčasný široký bizarní komplex bez P, s kompenzační pauzou.'),
      ECG('bigeminy', 'Bigeminie: každý druhý stah je komorová extrasystola.'),
      ECG('idio', 'Idioventrikulární rytmus 20–40/min: široké QRS, žádné P – poslední záložní pacemaker.'),
      ECG('aivr', 'AIVR (akcelerovaný idioventrikulární rytmus) 50–110/min: typicky po otevření ucpané tepny (reperfuze) – obvykle neškodný.'),
      T(['Nález', 'Význam', 'Postup'], [
        ['Ojedinělé PVC', 'Často neškodné', 'Sleduj, hledej příčinu (hypoxie, K⁺, Mg²⁺, ischemie, stimulancia)'],
        ['Časté, párové, polymorfní PVC, R na T', 'Riziko VT/VF, typicky u ischemie', 'Kyslík jen při hypoxii, 12svod, pady nalepit, léčit příčinu'],
        ['Idioventrikulární / junkční únikový rytmus', '**Záchrana** – srdce nemá jiný zdroj', '**Nikdy nepotlačovat antiarytmikem!** Léčit jako bradykardii (atropin, stimulace)'],
      ]),
      B('danger', 'Lidokain na únikový rytmus = smrt', 'Pomalý široký rytmus je poslední pacemaker. Antiarytmikum ho „vypne“ a zbude asystolie.'),
    ], [
      Q('Pomalý široký rytmus 30/min u pacienta s hypotenzí. Co nesmíš udělat?', ['Kardiostimulaci', 'Podat antiarytmikum (lidokain, amiodaron)', 'Adrenalin v infuzi', 'Atropin'], 1, 'Únikový rytmus je záchranný mechanismus – nepotlačovat.'),
      Q('Jak vypadá komorová extrasystola?', ['Úzký komplex s normální P', 'Předčasný široký bizarní komplex bez P', 'Pilovitá vlna', 'Hrot před QRS'], 1, 'Vzruch vznikl v komoře – šíří se pomalu svalem, proto široký.'),
      Q('AIVR po otevření tepny katetrem nebo trombolýze znamená obvykle:', ['Hrozící zástavu', 'Známku reperfuze, většinou neškodnou', 'Hyperkalémii', 'Otravu'], 1, 'Reperfuzní arytmie.'),
      Q('Co vidíš?', ['Bigeminie', 'Komorová tachykardie', 'AV blokáda', 'Fibrilace síní'], 0, 'Normální stah – extrasystola – normální stah – extrasystola.', { ecg: 'bigeminy' }),
    ]),

    L('ry-vt-vf', 'Komorová tachykardie, torsades a fibrilace komor', 14, 'Život ohrožující komorové rytmy.', [
      ECG('vt', 'Monomorfní VT: pravidelná, široká, stejné komplexy.'),
      ECG('torsades', 'Torsades de pointes: polymorfní VT, amplituda se „točí“ kolem izolinie. Spojeno s dlouhým QT.'),
      ECG('vf', 'Hrubá VF: chaos bez QRS. Srdce nečerpá – zástava.'),
      ECG('vffine', 'Jemná VF: malá amplituda – zkontroluj zesílení, může vypadat jako asystolie. Stále defibrilovatelná.'),
      T(['Rytmus', 'S pulzem, stabilní', 'S pulzem, nestabilní', 'Bez pulzu'], [
        ['Monomorfní VT', 'Amiodaron 150 mg / 10 min, konzultace', 'Synchronizovaná kardioverze 100 J', 'Defibrilace + KPR (algoritmus zástavy)'],
        ['Torsades de pointes', 'Hořčík 2 g i.v. za 5–20 min, vysadit léky prodlužující QT', 'Defibrilace (nelze synchronizovat), hořčík', 'Defibrilace + KPR, hořčík'],
        ['VF', '—', '—', 'Defibrilace + KPR'],
      ]),
      B('aha', 'Antiarytmika při zástavě (AHA)', 'Po 3. výboji **amiodaron 300 mg** i.v./i.o., po dalším 150 mg. Alternativa **lidokain 1–1,5 mg/kg**, pak 0,5–0,75 mg/kg.'),
    ], [
      Q('Torsades de pointes – lék první volby?', ['Adenosin', 'Hořčík (magnesium sulfát) 2 g i.v.', 'Atropin', 'Verapamil'], 1, 'Hořčík stabilizuje membrány i při normální hladině Mg.'),
      Q('Jemná VF vypadá skoro jako rovná čára. Co uděláš, než prohlásíš asystolii?', ['Nic, je to asystolie', 'Zkontroluješ zesílení a jiný svod', 'Podáš atropin', 'Ukončíš KPR'], 1, 'Jemná VF je defibrilovatelná, asystolie ne.'),
      Q('Pacient s monomorfní VT, tlak 70/40, zmatený. Léčba?', ['Amiodaron 150 mg pomalu', 'Synchronizovaná kardioverze', 'Adenosin', 'Pozorovat'], 1, 'Nestabilní VT s pulzem → kardioverze.'),
      Q('Co vidíš?', ['VF', 'Torsades de pointes', 'Sinusový rytmus', 'Flutter'], 1, 'Polymorfní VT se „stáčející se“ amplitudou.', { ecg: 'torsades' }),
      Q('Dávka amiodaronu po 3. výboji při VF?', ['150 mg', '300 mg', '600 mg', '1 g'], 1, 'Druhá dávka 150 mg.'),
    ]),

    L('ry-asys-pea', 'Asystolie a PEA', 12, 'Nedefibrilovatelné rytmy zástavy.', [
      ECG('asystole', 'Asystolie: téměř rovná čára. Ověř elektrody, zesílení a druhý svod.'),
      ECG('pwave', 'Komorová zástava s P vlnami: síně ještě pracují, komory ne – léčí se jako asystolie (stimulace v zástavě nepomáhá).'),
      ECG('pea', 'PEA: na monitoru organizovaný rytmus, ale **bez hmatného pulzu**.'),
      P('**PEA (bezpulzová elektrická aktivita)** znamená, že elektrika funguje, ale srdce nečerpá. Přežití závisí na tom, jestli najdeš a odstraníš **příčinu** (H a T). Úzká PEA obvykle znamená mechanickou příčinu (tamponáda, tenzní pneumotorax, masivní krvácení, PE), široká PEA spíš metabolickou (hyperkalémie, otrava, těžká acidóza).'),
      T(['5 H', '5 T'], [
        ['Hypovolémie', 'Tenzní pneumotorax'],
        ['Hypoxie', 'Tamponáda srdce'],
        ['Hydrogen ion – acidóza', 'Toxiny (otravy)'],
        ['Hypo-/hyperkalémie', 'Trombóza plicní (PE)'],
        ['Hypotermie', 'Trombóza koronární (infarkt)'],
      ], 'Reverzibilní příčiny (AHA H a T)'),
      S('Asystolie / PEA (AHA)', [
        'KPR 30:2 (nebo kontinuálně s ventilací 1 dech / 6 s po zajištění dýchacích cest).',
        '**Adrenalin 1 mg i.v./i.o. co nejdříve**, pak každé 3–5 minut.',
        'Každé 2 minuty kontrola rytmu – pokud přejde do VF/pVT → defibrilace.',
        'Hledej a léč H a T (tekutiny, dekomprese hrudníku, kalcium, bikarbonát, naloxon…).',
      ]),
      B('danger', 'Asystolii nedefibruj', 'Výboj do asystolie nepomůže a přeruší komprese. Atropin se v zástavě podle AHA už nepoužívá.'),
    ], [
      Q('Na monitoru je sinusový rytmus 50/min, ale pacient nemá pulz. Jde o:', ['Sinusovou bradykardii', 'PEA', 'Asystolii', 'VF'], 1, 'Organizovaná elektrika bez pulzu = PEA.'),
      Q('Kdy podat první adrenalin u asystolie?', ['Po 3 výbojích', 'Co nejdříve', 'Po 10 minutách', 'Nikdy'], 1, 'U nedefibrilovatelného rytmu co nejdřív, pak každé 3–5 min.'),
      Q('Úzká PEA u pacienta po bodném poranění hrudníku. Na co myslet?', ['Hyperkalémie', 'Tamponáda srdce nebo tenzní pneumotorax', 'Hypoglykémie', 'Otrava CO'], 1, 'Mechanické příčiny – řeš je (dekomprese, transport k torakotomii).'),
      Q('Patří atropin do léčby asystolie podle AHA?', ['Ano, 1 mg každé 3 minuty', 'Ne', 'Ano, 3 mg najednou', 'Jen u dětí'], 1, 'Atropin byl z algoritmu zástavy odstraněn (2010).'),
    ]),

    L('ry-bloky', 'AV blokády', 14, 'I., II. (Wenckebach, Mobitz II) a III. stupeň – který je nebezpečný.', [
      ECG('avb1', 'AV blokáda I. stupně: PR nad 0,20 s, ale každá P převedena.'),
      ECG('avb2i', 'II. stupeň Mobitz I (Wenckebach): PR se postupně prodlužuje, až jedna P zůstane bez QRS. Obvykle v AV uzlu, často neškodná.'),
      ECG('avb2ii', 'II. stupeň Mobitz II: PR stálé, náhle P bez QRS. Blokáda pod AV uzlem – **riziko přechodu do kompletní blokády**.'),
      ECG('avb3', 'III. stupeň (kompletní): P a QRS nezávisle (AV disociace), komory jedou svým pomalým rytmem.'),
      T(['Blokáda', 'Riziko', 'Léčba při příznacích'], [
        ['I. stupeň', 'Nízké', 'Obvykle žádná'],
        ['Mobitz I', 'Nízké–střední (spodní infarkt, léky)', 'Atropin obvykle funguje'],
        ['Mobitz II', '**Vysoké**', 'Pady nalepit hned; atropin často nepomůže → **stimulace**'],
        ['III. stupeň', '**Vysoké**', 'Stimulace, adrenalin/dopamin infuze; atropin u širokého QRS obvykle nepomůže'],
      ]),
      B('tip', 'Jak si to zapamatovat', '„Prodlužuje, prodlužuje, vypadne – Wenckebach.“ „Stálé PR a najednou nic – Mobitz II, ten je zlý.“ „P a QRS se nemají rády – kompletní.“'),
    ], [
      Q('PR se postupně prodlužuje, pak jedna P bez QRS. Diagnóza?', ['Mobitz II', 'Wenckebach (Mobitz I)', 'III. stupeň', 'I. stupeň'], 1, 'Typický Wenckebachův cyklus.'),
      Q('Která blokáda nejčastěji přejde v kompletní a potřebuje stimulaci?', ['I. stupeň', 'Mobitz I', 'Mobitz II', 'Sinusová arytmie'], 2, 'Blokáda pod AV uzlem je nestabilní.'),
      Q('Co vidíš?', ['AV blokáda I. stupně', 'AV blokáda III. stupně', 'Junkční rytmus', 'Fibrilace síní'], 1, 'P vlny „pochodují“ nezávisle na pomalých širokých QRS.', { ecg: 'avb3' }),
      Q('U kompletní blokády se širokými QRS atropin:', ['Vždy spolehlivě pomůže', 'Obvykle nepomůže – připrav stimulaci', 'Je kontraindikovaný vždy', 'Podává se 10 mg'], 1, 'Atropin působí na AV uzel, blokáda je níž.'),
    ]),

    L('ry-pacemaker', 'Kardiostimulátor a ICD u pacienta', 10, 'Jak vypadá rytmus stimulátoru a co dělat, když selhává.', [
      ECG('paced', 'Rytmus stimulátoru: úzký hrot (spike), za ním široký QRS.'),
      P('Pacienti mají stimulátor (pacemaker) obvykle pod levou klíční kostí. **ICD** (implantabilní defibrilátor) navíc sám defibriluje při VT/VF – pacient popisuje „kopnutí koněm do hrudi“.'),
      T(['Problém', 'Na monitoru', 'Co dělat'], [
        ['Selhání zachycení (failure to capture)', 'Hroty bez QRS', 'Transkutánní stimulace, atropin / adrenalin, transport'],
        ['Selhání stimulace (failure to pace)', 'Žádné hroty, bradykardie', 'Jako bradykardie'],
        ['Opakované výboje ICD', 'VT/VF, nebo sinus a nevhodné výboje', 'VT/VF → léčit; nevhodné výboje → **magnet přes přístroj** (podle protokolu) vypne defibrilaci ICD'],
      ]),
      B('tip', 'Výboj ICD a záchranář', 'Dotyk pacienta při výboji ICD je nepříjemný, ale neškodný. KPR a defibrilaci u pacienta s ICD provádíš normálně (pady 8 cm od přístroje).'),
    ], [
      Q('Na monitoru hroty stimulátoru bez následujících QRS. Jde o:', ['Normální funkci', 'Selhání zachycení', 'Fibrilaci síní', 'Asystolii'], 1, 'Stimulátor pálí, ale srdce neodpovídá.', { ecg: 'pacefail' }),
      Q('Pacient s ICD dostal 5 výbojů za sebou při sinusovém rytmu. Co zvážit?', ['Další adrenalin', 'Magnet přes přístroj (vypne defibrilační funkci)', 'Kardioverzi', 'Nic'], 1, 'Nevhodné výboje – magnet podle protokolu.'),
    ]),
  ],
};

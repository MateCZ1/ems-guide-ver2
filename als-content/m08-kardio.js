import { P, TW, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'kardio', title: 'Akutní kardiologie', summary: 'Akutní koronární syndrom, srdeční selhání a plicní edém, kardiogenní šok, plicní embolie, disekce aorty, tamponáda a synkopa.',
  lessons: [
    L('kd-acs', 'Akutní koronární syndrom v terénu', 16, 'Od bolesti na hrudi po PCI centrum: léky, kontraindikace, směrování.', [
      P('**ACS** zahrnuje nestabilní anginu, NSTEMI a STEMI. Typicky svíravá bolest za hrudní kostí nad 20 minut s vyzařováním do paže, čelisti nebo zad, pocení, nauzea. **Ženy, diabetici a staří lidé** mívají atypické příznaky – jen dušnost, slabost, bolest břicha nebo zad.'),
      S('Postup (AHA)', [
        'Monitor, **12svod do 10 minut**, opakovat; při STEMI aktivovat PCI centrum a odeslat EKG.',
        '**Aspirin 162–325 mg rozkousat** (pokud není alergie nebo aktivní krvácení).',
        '**Kyslík jen při SpO₂ pod 90 %** nebo dušnosti.',
        '**Nitroglycerin 0,4 mg pod jazyk** každých 5 min, max. 3 dávky – pokud systolický tlak ≥ 90 mmHg (a nekleslo o víc než 30 od výchozího), tep 50–100/min.',
        'Analgezie: **fentanyl** (1 µg/kg) nebo morfin opatrně u přetrvávající bolesti.',
        'Žilní vstup, pady nalepit (riziko VF), transport do PCI centra.',
        'Další antitrombotika (heparin, P2Y12 inhibitor) jen podle místního protokolu a po dohodě s cílovým pracovištěm.',
      ]),
      D([
        ['Aspirin', '162–325 mg p.o. rozkousat', 'Každý ACS bez kontraindikace'],
        ['Nitroglycerin', '0,4 mg s.l. á 5 min, max. 3×', 'SBP ≥ 90, bez infarktu PK, bez PDE5 inhibitorů'],
        ['Fentanyl', '1 µg/kg i.v. (25–50 µg)', 'Přetrvávající bolest'],
        ['Ondansetron', '4 mg i.v.', 'Nauzea (pozor na dlouhé QT)'],
      ], 'Léky u ACS'),
      T(['Nitroglycerin NE když', 'Proč'], [
        ['Systolický tlak pod 90 mmHg', 'Další pokles tlaku'],
        ['Infarkt pravé komory (spodní STEMI + V4R)', 'Závislost na plnění – kolaps tlaku'],
        ['Sildenafil / vardenafil do 24 h, tadalafil do 48 h', 'Nebezpečná hypotenze'],
        ['Těžká bradykardie / tachykardie', 'Nepředvídatelný tlak'],
      ]),
      B('tip', 'Prehospitální trombolýza', 'Pokud protokol dovoluje a transport do PCI centra by trval přes 120 minut, zvažuje se trombolýza. Vyžaduje kontrolní seznam kontraindikací (krvácení, CMP, operace, trauma).'),
      TW('inferior', 'Spodní STEMI – před nitrátem natoč V4R.'),
    ], [
      Q('Dávka aspirinu u ACS (AHA)?', ['50 mg spolknout', '162–325 mg rozkousat', '1 g i.v.', '500 mg i.m.'], 1, 'Rozkousání urychlí účinek.'),
      Q('Kdy kyslík u ACS?', ['Vždy 15 l/min', 'Jen při SpO₂ pod 90 % nebo dušnosti', 'Nikdy', 'Jen po nitroglycerinu'], 1, 'Hyperoxie může zvětšit infarkt.'),
      Q('Pacient s bolestí na hrudi užil včera tadalafil. Nitroglycerin?', ['Ano, 3 dávky', 'Ne – riziko těžké hypotenze', 'Ano, ale i.v.', 'Ano, polovinu'], 1, 'Tadalafil 48 h.'),
      Q('Žena 70 let, diabetička, jen dušnost a slabost. Na co myslet?', ['Jen únava', 'Atypický ACS – 12svod', 'Hyperventilace', 'Stáří'], 1, 'Atypická prezentace je u žen a diabetiků častá.'),
    ]),

    L('kd-selhani', 'Akutní srdeční selhání, plicní edém a kardiogenní šok', 16, 'CPAP, nitráty ve vysokých dávkách a podpora oběhu.', [
      P('**Akutní plicní edém** (SCAPE – plicní edém z hypertenzní krize): náhlá dušnost, růžové zpěněné sputum, chrůpky, vysoký tlak, pacient sedí a „topí se“.'),
      S('Plicní edém s vysokým tlakem', [
        'Posadit, kyslík, monitor, 12svod (hledej ACS).',
        '**CPAP 5–10 cmH₂O** – největší rychlý efekt (snižuje práci dýchání, tlačí tekutinu zpět).',
        '**Nitroglycerin ve vysokých dávkách**: 0,4–0,8 mg s.l. opakovaně á 3–5 min nebo infuze (podle protokolu), dokud je tlak vysoký.',
        'Furosemid až po nitrátech a CPAP (nástup pomalejší, mnoho pacientů není „přetížených tekutinou“, ale přerozdělených).',
        'Intubace, pokud selhává CPAP (vyčerpání, porucha vědomí).',
      ]),
      T(['Kardiogenní šok', 'Postup'], [
        ['Poznáš', 'Hypotenze (SBP pod 90), studená opocená periferie, plicní edém, oligurie, často velký infarkt'],
        ['Vazopresor', '**Noradrenalin 0,1–0,5 µg/kg/min**, cíl MAP ≥ 65'],
        ['Tekutiny', 'Opatrně – jen malý bolus (250 ml), pokud nejsou chrůpky (výjimka: infarkt PK potřebuje objem)'],
        ['Směr', 'PCI centrum s možností mechanické podpory oběhu'],
        ['Nepodávat', 'Nitráty, betablokátory, blokátory Ca'],
      ]),
      B('danger', 'CPAP – kontraindikace', 'Porucha vědomí, neschopnost spolupráce, zvracení, pneumotorax, hypotenze (SBP pod 90), poranění obličeje.'),
    ], [
      Q('Pacient sedí, dusí se, chrůpky, tlak 210/120. Nejúčinnější rychlá léčba?', ['Furosemid a čekat', 'CPAP + vysoké dávky nitroglycerinu', 'Morfin 10 mg', 'Tekutiny'], 1, 'SCAPE – snížit afterload a preload, podpořit dýchání.'),
      Q('Kardiogenní šok, MAP 55. Vazopresor první volby?', ['Noradrenalin', 'Nitroglycerin', 'Metoprolol', 'Furosemid'], 0, 'Noradrenalin zvedne tlak bez velké tachykardie.'),
      Q('Kdy CPAP nepoužiješ?', ['Plicní edém s vysokým tlakem', 'Pacient v bezvědomí nebo zvrací', 'CHOPN exacerbace', 'Dušnost se SpO₂ 86 %'], 1, 'Nechrání dýchací cesty.'),
    ]),

    L('kd-pe-disekce', 'Plicní embolie, disekce aorty, tamponáda', 16, 'Tři zabijáci, které je nutné poznat v terénu.', [
      T(['', 'Plicní embolie', 'Disekce aorty', 'Tamponáda srdce'], [
        ['Typický pacient', 'Po operaci, dlouhá cesta, imobilizace, hormonální antikoncepce, nádor, otok jedné nohy', 'Hypertonik, Marfanův syndrom, kokain', 'Bodné poranění hrudníku, po operaci srdce, nádor, ledvinové selhání'],
        ['Příznaky', 'Náhlá dušnost, bolest při nádechu, tachykardie, hypoxie, synkopa', '**Trhavá** bolest na hrudi vyzařující do zad, maximální od začátku', 'Hypotenze, rozšířené krční žíly, tiché ozvy (Beckova trias), PEA'],
        ['Vodítka', 'Pravá osa, S1Q3T3 (vzácně), sinusová tachykardie, nízké EtCO₂', '**Rozdíl tlaku mezi pažemi** > 20 mmHg, neurologický deficit, chybějící pulzy', 'Pulsus paradoxus, nízké voltáže na EKG'],
        ['Terén', 'Kyslík, opatrně tekutiny, vazopresor, transport; v zástavě zvážit trombolýzu', 'Analgezie, **kontrola tlaku a tepu** (cíl SBP 100–120, tep pod 60 – podle protokolu), **žádný aspirin ani antikoagulancia**', 'Tekutiny (zvýšit plnění), transport k chirurgii, perikardiocentéza podle oprávnění'],
      ]),
      B('danger', 'Aspirin u disekce', 'Pacient s „infarktovou“ bolestí, ale trhavou do zad a rozdílným tlakem na pažích: **nepodávej aspirin ani heparin** – disekce může masivně krvácet.'),
      P('**Plicní embolie a zástava:** kvalitní KPR, a pokud je PE vysoce pravděpodobná, AHA dovoluje zvážit trombolýzu i v zástavě – pak se KPR prodlužuje (60–90 minut).'),
    ], [
      Q('Trhavá bolest na hrudi do zad, tlak vpravo 170/90, vlevo 130/80. Co nepodáš?', ['Analgezii', 'Aspirin', 'Kyslík', 'Nic z toho'], 1, 'Podezření na disekci aorty.'),
      Q('Hypotenze, rozšířené krční žíly, tiché ozvy po bodnutí do hrudníku:', ['Tamponáda srdce', 'Plicní edém', 'Astma', 'Anafylaxe'], 0, 'Beckova trias.'),
      Q('Žena po dlouhém letu, náhlá dušnost, tachykardie, SpO₂ 88 %, čisté plíce:', ['Astma', 'Plicní embolie', 'Plicní edém', 'Pneumonie'], 1, 'Klasická prezentace PE.'),
    ]),

    L('kd-synkopa', 'Synkopa a hypertenzní krize', 10, 'Kdy je „jen omdlel“ nebezpečné a kdy tlak léčit.', [
      T(['Rizikové známky synkopy (transport, monitor)', 'Proč'], [
        ['Synkopa při námaze nebo vleže', 'Arytmie, aortální stenóza, hypertrofická kardiomyopatie'],
        ['Bez varovných příznaků, s úrazem', 'Arytmie'],
        ['Bušení srdce před synkopou', 'Tachyarytmie'],
        ['Známá srdeční choroba, náhlá smrt v rodině', 'Vrozené arytmie (dlouhé QT, Brugada, WPW)'],
        ['Abnormální EKG (bloky, dlouhé QT, Brugada, WPW, ischemie)', 'Vysoké riziko'],
        ['Bolest na hrudi, dušnost, bolest hlavy', 'ACS, PE, subarachnoidální krvácení'],
        ['Těhotenství / bolest břicha u ženy', 'Mimoděložní těhotenství'],
      ]),
      P('**Hypertenzní urgence vs. emergence:** vysoký tlak (nad 180/120) bez poškození orgánů v terénu **nesnižuj** rychle. Emergence = tlak + orgánové poškození (plicní edém, ACS, disekce, encefalopatie, eklampsie, CMP) – léčí se podle příčiny, cíleně a opatrně.'),
      B('tip', 'Vazovagální synkopa', 'Mladý pacient, stání, horko, pohled na krev, předchozí nevolnost a pocení, rychlé zotavení vleže, normální EKG – nízké riziko.'),
    ], [
      Q('Synkopa při běhu u 17letého sportovce. Riziko?', ['Nízké, přehřátí', 'Vysoké – možná srdeční příčina, monitor a transport', 'Žádné', 'Hypoglykémie jistě'], 1, 'Synkopa při námaze je varovná.'),
      Q('Tlak 195/115, pacient bez potíží. Co v terénu?', ['Rychle snížit nitroglycerinem', 'Nesnižovat rychle, doporučit lékaře / transport', 'Furosemid', 'Betablokátor i.v.'], 1, 'Urgence bez orgánového poškození.'),
    ]),
  ],
};

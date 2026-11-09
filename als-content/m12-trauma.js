import { P, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'trauma', title: 'Pokročilé trauma', summary: 'MARCH a masivní krvácení, hrudní trauma, poranění mozku, páteř a neurogenní šok, crush, popáleniny s inhalací a kyanidem, výbuchy, trauma v těhotenství.',
  lessons: [
    L('tr-march', 'MARCH a masivní krvácení', 16, 'Pořadí, které zachraňuje vojáky i civilisty.', [
      T(['MARCH', 'Co děláš'], [
        ['M – Massive hemorrhage', 'Turniket na končetinu „vysoko a těsně“, balení rány hemostatickou gázou + tlak 3 min, pánevní pás, junkční krvácení (třísla, podpaží) – balení a tlak'],
        ['A – Airway', 'Poloha, nosní vzduchovod, u poranění obličeje vsedě v předklonu, koniotomie'],
        ['R – Respiration', 'Hrudní obvaz s ventilem, dekomprese tenzního PNO'],
        ['C – Circulation', 'Druhý turniket, i.v./i.o., TXA, krev, permisivní hypotenze'],
        ['H – Hypotermie / Head', 'Zabalit (izotermická fólie, deka), poranění mozku – cíle SpO₂, tlak, EtCO₂'],
      ]),
      S('Turniket', [
        'Pod tlakem palby / ve spěchu: **vysoko a těsně** na končetinu přes oblečení.',
        'Při klidném vyšetření: 5–8 cm nad ránu, utahovat, **dokud krvácení neustane a nezmizí periferní pulz**.',
        'Nestačí-li – **druhý turniket těsně nad prvním**.',
        'Zapiš **čas** (na turniket i do záznamu).',
        'Turniket nepovolovat v terénu; konverze (převedení na tlakový obvaz) jen podle protokolu, ne u šoku a ne po více než 2 hodinách.',
      ]),
      B('danger', 'Pánevní pás', 'Mechanismus (pád z výšky, motorka, sražený chodec) + šok = **nasadit pánevní pás na velké trochantery**, ne na kyčelní kosti. Pánev nevyšetřovat opakovaným stlačováním.'),
      B('rp', 'V RP', '/me utahuje turniket vysoko na stehně, dokud krvácení neustane, a píše čas na pásku  →  /do Přestalo krvácení z rány? Je hmatný pulz na noze?'),
    ], [
      Q('Jaké je první písmeno MARCH a co znamená?', ['M – monitor', 'M – masivní krvácení', 'M – medikace', 'M – mozek'], 1, 'Vykrvácení zabije dřív než dýchací cesty.'),
      Q('Turniket nestačí. Co dál?', ['Povolit', 'Druhý turniket těsně nad prvním', 'Tlakový obvaz pod turniket', 'Nic'], 1, 'Dva turnikety vedle sebe.'),
      Q('Kam patří pánevní pás?', ['Na pas', 'Na úroveň velkých trochanterů', 'Na břicho', 'Na stehna'], 1, 'Jinak pánev nesevře.'),
    ]),

    L('tr-hrudnik', 'Hrudní trauma', 14, 'Šest smrtících poranění hrudníku a co s nimi v terénu.', [
      T(['Poranění', 'Poznáš', 'Terén'], [
        ['Tenzní pneumotorax', 'Šok, oslabené dýchání, plné žíly', 'Dekomprese (4.–5. mezižebří, přední axilární čára)'],
        ['Otevřený pneumotorax', 'Nasávající rána', 'Hrudní obvaz s ventilem'],
        ['Masivní hemotorax', 'Šok, oslabené dýchání, **temný poklep**, prázdné žíly', 'Krev / objem, TXA, rychlý transport (hrudní drén v nemocnici)'],
        ['Vlající hrudník', 'Paradoxní pohyb části hrudníku, kontuze plic', 'Kyslík, analgezie, ventilace / CPAP podle stavu'],
        ['Tamponáda srdce', 'Hypotenze, plné žíly, tiché ozvy, bodná rána', 'Objem, transport k torakotomii, perikardiocentéza dle oprávnění'],
        ['Obstrukce dýchacích cest', 'Stridor, krvácení', 'Zajištění DC, koniotomie'],
      ]),
      B('tip', 'Bodná rána v „boxu“', 'Rána mezi bradavkami a od klíčních kostí po žeberní oblouk = podezření na poranění srdce. Minimální čas na místě, předhlásit traumacentru.'),
    ], [
      Q('Šok, oslabené dýchání vlevo, temný poklep, prázdné krční žíly:', ['Tenzní PNO', 'Masivní hemotorax', 'Tamponáda', 'Kontuze plic'], 1, 'Krev v hrudníku.'),
      Q('Nasávající rána hrudníku – krytí?', ['Neprodyšně ze 4 stran', 'Hrudní obvaz s ventilem', 'Nic', 'Gázou do rány'], 1, 'Ventil zabrání vzniku tenzního PNO.'),
    ]),

    L('tr-mozek', 'Poranění mozku', 16, 'Zabránit druhému poškození: hypoxie, hypotenze, hyperventilace.', [
      T(['Cíl (TBI)', 'Hodnota'], [
        ['SpO₂', '**≥ 94 %** (každá epizoda pod 90 % zdvojnásobuje úmrtnost)'],
        ['Systolický tlak', '**≥ 110 mmHg** (věk 15–49 a nad 70), ≥ 100 mmHg (50–69 let)'],
        ['EtCO₂', '**35–40 mmHg**; hyperventilovat (30–35) jen při známkách herniace a jen krátce'],
        ['Glykemie', '4–10 mmol/l'],
        ['Poloha', 'Hlava 30° výš (pokud není šok), krk rovně, límec nesmí škrtit žíly'],
      ]),
      T(['Známky herniace (útlaku mozkového kmene)', ''], [
        ['Jednostranně rozšířená zornice bez reakce', 'Pokles GCS o ≥ 2 body'],
        ['Extenční (decerebrační) postavení', 'Cushingova trias: hypertenze, bradykardie, nepravidelné dýchání'],
      ]),
      D([
        ['Hypertonický NaCl 3 %', '250 ml i.v. bolus', 'Známky herniace (podle protokolu)'],
        ['Manitol 20 %', '0,5–1 g/kg i.v.', 'Alternativa (ne u hypotenze)'],
        ['TXA', '1 g i.v. za 10 min (do 3 h)', 'Lehké až středně těžké poranění mozku (podle protokolu)'],
        ['Ketamin / fentanyl', 'Podle RSI', 'Sedace – nebojit se ketaminu u TBI'],
      ]),
      B('danger', 'Rutinní hyperventilace škodí', 'Snížení CO₂ zúží cévy v mozku a sníží jeho prokrvení. Hyperventiluj **jen** při jasné herniaci jako most do nemocnice.'),
      B('tip', 'Antikoagulancia', 'Senior na „ředění krve“ s lehkým úrazem hlavy patří do nemocnice na CT – i když vypadá dobře.'),
    ], [
      Q('Jaký je cílový systolický tlak u 30letého s TBI?', ['80–90', '≥ 110 mmHg', '≥ 160', 'Nezáleží'], 1, 'Mozek potřebuje perfuzní tlak.'),
      Q('Kdy hyperventilovat pacienta s TBI?', ['Vždy', 'Jen při známkách herniace a krátce', 'Nikdy, ani při herniaci', 'Když je SpO₂ nízká'], 1, 'Most do nemocnice.'),
      Q('Rozšířená zornice vpravo, GCS z 10 na 6, tlak 190/100, tep 48:', ['Hypoglykémie', 'Herniace mozku', 'Neurogenní šok', 'Opilost'], 1, 'Cushingova trias + zornice.'),
    ]),

    L('tr-patere', 'Páteř, neurogenní šok a crush', 14, 'Selektivní omezení pohybu páteře, míšní šok a zavalení.', [
      T(['Omezení pohybu páteře (SMR) – ano, když', ''], [
        ['Porucha vědomí, opilost, intoxikace', 'Bolest nebo citlivost páteře'],
        ['Neurologický deficit (slabost, necitlivost)', 'Deformita páteře'],
        ['Rozptylující poranění, nemožnost spolehlivě vyšetřit', 'Vysokoenergetický mechanismus podle protokolu'],
      ]),
      P('Páteřní deska slouží k vyproštění, ne k transportu – na nosítka pacienta převeď vakuovou matrací nebo scoop rámem. **Penetrující poranění** (střela, bodnutí) bez neurologie – **imobilizace se nedělá** (zdržuje a zhoršuje ventilaci).'),
      T(['Neurogenní šok', ''], [
        ['Poranění krční / horní hrudní míchy', 'Hypotenze + **bradykardie** + teplá suchá kůže'],
        ['Léčba', 'Vyloučit krvácení, tekutiny, **noradrenalin**, atropin při bradykardii, cíl MAP 85–90 (podle protokolu)'],
      ]),
      T(['Crush syndrom (zavalení > 1 hodinu)', ''], [
        ['Riziko', 'Po uvolnění: hyperkalémie, acidóza → zástava; myoglobin → selhání ledvin'],
        ['Před uvolněním', '**Tekutiny 1–1,5 l** FR (bez draslíku), monitor EKG'],
        ['Hyperkalémie na EKG', 'Kalcium, bikarbonát, salbutamol'],
        ['Turniket', 'Zvážit před uvolněním, pokud nelze tekutiny (podle protokolu)'],
      ]),
      B('danger', 'Sukcinylcholin u crush', 'Kontraindikován – zvyšuje draslík.'),
    ], [
      Q('Bodné poranění krku bez neurologických příznaků. Krční límec a deska?', ['Ano, vždy', 'Ne – zdržuje a nepomáhá', 'Jen límec', 'Jen deska'], 1, 'Penetrující poranění bez deficitu.'),
      Q('Hypotenze s bradykardií po pádu na krk:', ['Neurogenní šok', 'Hemoragický šok', 'Tamponáda', 'Sepse'], 0, 'Ztráta sympatiku.'),
      Q('Zavalený 3 hodiny – co před vyproštěním?', ['Nic', 'Tekutiny a monitor EKG (riziko hyperkalémie)', 'Sukcinylcholin', 'Jen kyslík'], 1, 'Crush syndrom.'),
    ]),

    L('tr-popaleniny', 'Popáleniny, inhalace, CO a kyanid', 16, 'Rozsah, tekutiny, dýchací cesty a dvě otravy z kouře.', [
      T(['Pravidlo devítek (dospělý)', '% povrchu'], [
        ['Hlava a krk', '9'], ['Každá horní končetina', '9'], ['Přední strana trupu', '18'], ['Zadní strana trupu', '18'], ['Každá dolní končetina', '18'], ['Genitál', '1'], ['Dlaň pacienta i s prsty', '≈ 1'],
      ]),
      P('Počítají se jen popáleniny **II. a III. stupně**. **Parkland:** 4 ml × kg × % TBSA Ringerova roztoku za 24 h, polovina za prvních 8 h od úrazu (některé protokoly začínají 2 ml × kg × %). Prakticky v terénu: dospělý s > 20 % **500 ml/h**.'),
      T(['Inhalační trauma – zajistit DC brzy, když', ''], [
        ['Chrapot, stridor', 'Popáleniny obličeje, ožehnuté chloupky'],
        ['Saze v ústech / sputu', 'Pobyt v uzavřeném hořícím prostoru'],
        ['Otok úst a jazyka', 'Rozsáhlé popáleniny (otok přijde s tekutinami)'],
      ]),
      D([
        ['Kyslík 100 %', 'Maska s rezervoárem 15 l/min', 'Každý po požáru – otrava CO (SpO₂ lže, měř SpCO)'],
        ['Hydroxokobalamin (Cyanokit)', '**5 g i.v. za 15 min**', 'Kyanid: požár uzavřený prostor + porucha vědomí, šok, laktát nad 8, apnoe'],
        ['Fentanyl / ketamin', '1 µg/kg / 0,3 mg/kg', 'Analgezie'],
      ]),
      B('tip', 'Elektrické popáleniny', 'Malá rána na kůži, obrovské poškození uvnitř. Monitor EKG (arytmie), tekutiny, hlídat moč (myoglobin), kompartment.'),
      B('danger', 'Chlazení', 'Chladit vodou 20 minut jen malé popáleniny; velké plochy nechladit – hrozí hypotermie. Kryj suchým sterilním a teplem.'),
    ], [
      Q('Kolik % je popálená celá přední strana trupu a celá levá horní končetina?', ['18 %', '27 %', '36 %', '9 %'], 1, '18 + 9.'),
      Q('Po požáru v bytě: bezvědomí, šok, SpO₂ 99 %. Co zvážit kromě kyslíku?', ['Naloxon', 'Hydroxokobalamin 5 g (kyanid)', 'Adenosin', 'Glukagon'], 1, 'Spaliny plastů obsahují kyanid.'),
      Q('Proč SpO₂ u otravy CO nevěřit?', ['Je falešně nízká', 'Je falešně normální', 'Nefunguje vůbec', 'Je přesná'], 1, 'Karbonylhemoglobin čte jako oxyhemoglobin.'),
    ]),

    L('tr-specialni', 'Výbuchy, trauma v těhotenství a ukončení u traumatu', 12, 'Specifické mechanismy a situace.', [
      T(['Výbuch – vlna poranění', ''], [
        ['Primární (tlaková vlna)', 'Plíce („blast lung“), ušní bubínky, střeva – i bez viditelných zranění'],
        ['Sekundární', 'Střepiny – penetrující poranění'],
        ['Terciární', 'Odhození – zlomeniny, poranění hlavy'],
        ['Kvartérní', 'Popáleniny, inhalace, crush, psychické'],
      ]),
      T(['Trauma v těhotenství', ''], [
        ['Poloha', 'Na levý bok 15–30° / ruční posun dělohy (od ~20. týdne)'],
        ['Fyziologie', 'Matka ztratí až 30 % krve bez změny tlaku – plod trpí dřív'],
        ['Priorita', 'Nejlepší léčba plodu = léčba matky (kyslík, objem)'],
        ['Varování', 'Bolest břicha, krvácení z pochvy, tvrdá děloha = odtržení placenty'],
      ]),
      P('**Traumatická zástava – ukončení:** nezahajuj nebo ukonči podle protokolu u poranění neslučitelných se životem; u tupého traumatu bez známek života na místě je prognóza velmi špatná. U penetrujícího traumatu s krátkou dobou do nemocnice „load and go“ s řešením příčin.'),
    ], [
      Q('Po výbuchu má pacient dušnost bez zevních zranění. Na co myslet?', ['Panika', 'Blast lung (tlaková vlna)', 'Astma', 'Hyperventilace'], 1, 'Primární poranění plic.'),
      Q('Těhotná ve 32. týdnu po nehodě, tlak normální. Je v pořádku?', ['Ano', 'Ne nutně – kompenzuje, plod může trpět; kyslík, poloha na levý bok', 'Ano, není potřeba transport', 'Jen kontrola za týden'], 1, 'Matka kompenzuje na úkor plodu.'),
    ]),
  ],
};

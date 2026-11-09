import { P, ECG, CAP, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'zastava', title: 'Zástava oběhu – ALS u dospělých', summary: 'Algoritmus AHA, kvalita KPR a vedení týmu, léky, příčiny H a T, zvláštní situace, péče po ROSC a ukončení resuscitace.',
  lessons: [
    L('kpr-algoritmus', 'Algoritmus zástavy (AHA)', 16, 'Defibrilovatelné a nedefibrilovatelné rytmy v jednom schématu.', [
      S('Start', [
        'Bezpečnost, nereaguje, nedýchá normálně (lapavé dechy = zástava), pulz max. 10 s → **KPR**.',
        'Pady, kontrola rytmu co nejdřív.',
        'Kyslík a ventilace (vak 30:2), žilní / intraoseální vstup.',
      ]),
      T(['', 'VF / pVT (defibrilovatelný)', 'Asystolie / PEA (nedefibrilovatelný)'], [
        ['1. kontrola rytmu', 'Výboj → 2 min KPR, i.v./i.o.', 'KPR 2 min, **adrenalin co nejdřív**'],
        ['2. kontrola', 'Výboj → 2 min KPR, **adrenalin 1 mg**, pak každé 3–5 min, zvaž zajištění dýchacích cest', 'KPR 2 min, zajištění DC, kapnografie, léčba příčin'],
        ['3. kontrola', 'Výboj → 2 min KPR, **amiodaron 300 mg** (nebo lidokain), léčba příčin', 'Adrenalin každé 3–5 min, příčiny H a T'],
        ['Další cykly', 'Výboj, amiodaron 150 mg (lidokain 0,5–0,75 mg/kg), adrenalin', 'Pokud přejde do VF/pVT → levý sloupec'],
      ]),
      ECG('vf', 'VF – defibrilovat.'),
      ECG('asystole', 'Asystolie – nedefibrilovat, adrenalin a KPR.'),
      D([
        ['Adrenalin (epinefrin)', '1 mg i.v./i.o. každé 3–5 min', 'Nedefibrilovatelný: co nejdřív. Defibrilovatelný: po 2. výboji'],
        ['Amiodaron', '300 mg, poté 150 mg', 'Refrakterní VF/pVT (po 3. výboji)'],
        ['Lidokain (alternativa)', '1–1,5 mg/kg, poté 0,5–0,75 mg/kg', 'Místo amiodaronu'],
        ['Hořčík', '1–2 g i.v.', 'Torsades de pointes'],
      ], 'Léky při zástavě (AHA)'),
      B('aha', 'Co AHA neříká', 'Atropin, rutinní bikarbonát ani rutinní kalcium do algoritmu zástavy **nepatří**. Bikarbonát a kalcium jen při konkrétní příčině (hyperkalémie, otrava TCA, předávkování blokátory Ca).'),
    ], [
      Q('VF, první výboj proveden. Co následuje?', ['Kontrola pulzu', '2 minuty KPR', 'Amiodaron', 'Další výboj ihned'], 1, 'Po každém výboji hned 2 min KPR.'),
      Q('Kdy u VF podat první adrenalin?', ['Před prvním výbojem', 'Po 2. výboji', 'Po 5. výboji', 'Nikdy'], 1, 'AHA: po druhém výboji, pak každé 3–5 min.'),
      Q('Asystolie – kdy adrenalin?', ['Co nejdřív', 'Po 3 cyklech', 'Až po intubaci', 'Nepodává se'], 0, 'U nedefibrilovatelných rytmů čím dřív, tím líp.'),
      Q('Dávka amiodaronu při refrakterní VF?', ['150 mg poprvé', '300 mg, pak 150 mg', '5 mg/kg', '1 g'], 1, 'Dospělý: 300 mg, druhá dávka 150 mg.'),
    ]),

    L('kpr-kvalita', 'Kvalita KPR a vedení týmu', 14, 'Co odlišuje přeživší od nepřeživších: komprese, pauzy, role.', [
      T(['Parametr (AHA)', 'Cíl'], [
        ['Frekvence', '100–120/min'],
        ['Hloubka', '5–6 cm u dospělého'],
        ['Uvolnění', 'Úplné – neopírat se o hrudník'],
        ['Přerušení', 'Co nejkratší, **podíl kompresí nad 80 %** času, pauza u výboje pod 10 s'],
        ['Ventilace bez zajištěných DC', '30:2, každý dech 1 s, jen viditelné zvednutí hrudníku'],
        ['Ventilace se zajištěnými DC', 'Komprese nepřetržitě, **1 dech každých 6 s** (10/min)'],
        ['Střídání komprimujícího', 'Každé 2 minuty (při kontrole rytmu)'],
        ['EtCO₂', 'Cíl nad 10, ideálně 10–20 mmHg'],
      ]),
      S('Rozdělení rolí („pit crew“) u 4–6 lidí', [
        '**Vedoucí týmu** – nic nedělá rukama, hlídá čas, rytmus, léky, příčiny, rozhoduje.',
        '**Komprese 1 a 2** – střídají se každé 2 minuty.',
        '**Dýchací cesty** – ventilace, zajištění, kapnografie.',
        '**Monitor/defibrilátor** – pady, nabíjení, výboje.',
        '**Léky a vstupy** – i.v./i.o., léky, časy.',
        '**Zapisovatel** – časy výbojů a léků (nebo LIFEPAK Code Summary).',
      ]),
      B('tip', 'Uzavřená smyčka komunikace', 'Vedoucí: „Podej adrenalin 1 mg i.o.“ → „Podávám adrenalin 1 mg i.o.“ → „Adrenalin podán.“ Bez potvrzení se příkaz nepočítá.'),
      P('**Mechanická KPR** (LUCAS a podobné) není lepší než kvalitní ruční, ale pomůže při **transportu, v úzkém prostoru, při dlouhé resuscitaci a u katetrizace**. Nasazení nesmí způsobit dlouhou pauzu.'),
      B('rp', 'V RP', '/me vede resuscitaci a hlídá čas  →  /do Kolik minut uběhlo od poslední dávky adrenalinu?'),
    ], [
      Q('Frekvence kompresí podle AHA?', ['60–80/min', '100–120/min', '140–160/min', 'Co nejrychleji'], 1, 'Rychlejší komprese jsou mělčí a neúčinné.'),
      Q('Ventilace při KPR po zajištění dýchacích cest?', ['30:2', '1 dech každých 6 s, komprese bez přerušení', '1 dech každé 2 s', 'Bez ventilace'], 1, '10 dechů za minutu.'),
      Q('Proč střídat komprimujícího každé 2 minuty?', ['Kvůli předpisu', 'Únava snižuje kvalitu kompresí dřív, než si jí člověk všimne', 'Kvůli monitoru', 'Není potřeba'], 1, 'Kvalita padá už po 1–2 minutách.'),
      Q('Jaký má být podíl času s kompresemi?', ['Nad 50 %', 'Nad 80 %', 'Nad 30 %', 'Nezáleží'], 1, 'Chest compression fraction > 80 %.'),
    ]),

    L('kpr-ht', 'Reverzibilní příčiny H a T v praxi', 16, 'Jak každou příčinu poznat na místě a co s ní udělat.', [
      T(['Příčina', 'Vodítko', 'Léčba v terénu'], [
        ['Hypoxie', 'Tonutí, dušení, astma, opioidy', 'Zajištění DC, ventilace 100 % O₂'],
        ['Hypovolémie', 'Trauma, krvácení, GIT krvácení, aneuryzma', 'Zastavit krvácení, tekutiny / krev, TXA u traumatu'],
        ['Acidóza (H⁺)', 'DKA, dlouhá zástava, otrava', 'Ventilace; bikarbonát jen u konkrétních příčin'],
        ['Hyperkalémie', 'Dialýza, crush, široké QRS před zástavou', '**Kalcium chlorid 1 g** (nebo glukonát 3 g) i.v., **bikarbonát 50 mmol**'],
        ['Hypokalémie', 'Zvracení, průjem, diuretika', 'Korekce v nemocnici'],
        ['Hypotermie', 'Chlad, voda, alkohol', 'Ohřívání, prodloužená KPR, transport do centra s ECMO'],
        ['Tenzní pneumotorax', 'Trauma, astma, ventilovaný pacient, rozšířené krční žíly', '**Dekomprese** jehlou / prstová torakostomie (obě strany u traumatické zástavy)'],
        ['Tamponáda', 'Bodné poranění hrudníku, rozšířené krční žíly, úzká PEA', 'Transport k torakotomii, perikardiocentéza (podle oprávnění)'],
        ['Toxiny', 'Anamnéza, obaly, toxidrom', 'Antidota: naloxon, bikarbonát (TCA), kalcium/glukagon (BB, CCB), lipidová emulze'],
        ['Plicní embolie', 'Náhlý kolaps, dušnost předtím, otok nohy, cesta', 'KPR, zvaž trombolýzu (podle protokolu), prodloužená KPR'],
        ['Koronární trombóza', 'Bolest na hrudi před kolapsem, VF', 'Kvalitní KPR, defibrilace, po ROSC PCI centrum'],
      ]),
      B('tip', 'Ultrazvuk', 'Pokud máš sono, během kontroly rytmu (max. 10 s!) hledej tamponádu, pneumotorax a srdeční aktivitu. Nikdy kvůli sondě neprodlužuj pauzu.'),
    ], [
      Q('Dialyzovaný pacient v zástavě, široké QRS na posledním EKG. Co přidáš?', ['Atropin', 'Kalcium a bikarbonát', 'Adenosin', 'Glukagon'], 1, 'Podezření na hyperkalémii.'),
      Q('Zástava po bodnutí do hrudníku, rozšířené krční žíly, úzká PEA. Co nejdřív?', ['Hledat a řešit tamponádu / tenzní PNO', 'Amiodaron', 'Kardioverze', 'Atropin'], 0, 'Mechanická příčina – bez jejího odstranění KPR nepomůže.'),
      Q('Zástava u známého uživatele heroinu – kromě KPR a ventilace:', ['Naloxon je rozumný', 'Flumazenil', 'Adenosin', 'Atropin'], 0, 'Priorita je ventilace a KPR, naloxon může pomoci.'),
    ]),

    L('kpr-zvlastni', 'Zvláštní situace a refrakterní VF', 16, 'Těhotná, trauma, hypotermie, tonutí, opioidy, úraz elektrickým proudem a VF, která nereaguje.', [
      T(['Situace', 'Co je jinak (AHA)'], [
        ['Těhotná (děloha nad pupkem)', '**Ruční posun dělohy doleva** během KPR, vstupy nad bránicí, časné zajištění DC; pokud do 4–5 minut není ROSC → perimortální císařský řez (tým v nemocnici – volat dopředu)'],
        ['Traumatická zástava', 'Priorita: **zastavit krvácení, oboustranná dekomprese hrudníku, objem**. Samotné komprese u vykrvácení nepomohou.'],
        ['Hypotermie', 'Dlouhá KPR, ohřev, transport do ECMO centra; „není mrtvý, dokud není teplý a mrtvý“. Defibrilace a léky lze podle AHA zvážit podle běžného algoritmu (některé protokoly je pod 30 °C omezují).'],
        ['Tonutí', 'Začít **5 úvodními vdechy**, hypoxie je příčina – ventilace je priorita'],
        ['Opioidy', 'Ventilace a KPR, naloxon'],
        ['Úraz proudem / blesk', 'Hromadný úraz bleskem: **nejdřív ošetři ty, kdo nedýchají** (obrácená triáž) – mají velkou šanci'],
        ['Anafylaxe', 'Adrenalin podle algoritmu zástavy, masivní tekutiny, zajištění DC (otok)'],
      ]),
      P('**Refrakterní VF** (3 a více výbojů bez úspěchu): zkontroluj pady a kontakt, **změň vektor** (anteroposteriorní pady), zvaž dvojitou sekvenční defibrilaci podle protokolu, amiodaron/lidokain, hledej příčinu (ischemie → PCI centrum s mechanickou KPR, ECMO).'),
      ECG('vffine', 'Jemná VF – stále defibrilovat.'),
      B('danger', 'Těhotná: komprese bez posunu dělohy nefungují', 'Děloha leží na dolní duté žíle a brání návratu krve k srdci. Jeden člověk ručně tlačí dělohu doleva po celou dobu KPR.'),
    ], [
      Q('Těhotná ve 30. týdnu v zástavě. Co je navíc oproti standardu?', ['Ruční posun dělohy doleva', 'Žádné komprese', 'Dvojnásobná dávka adrenalinu', 'Komprese níž na břiše'], 0, 'Uvolní dolní dutou žílu.'),
      Q('Traumatická zástava po střelném poranění břicha. Priorita?', ['Amiodaron', 'Zastavit krvácení, dekomprese hrudníku, objem', 'Atropin', 'Dlouhá KPR na místě'], 1, 'Řeš příčinu, „load and go“ do traumacentra.'),
      Q('Tonutí – čím začít?', ['30 kompresí', '5 úvodních vdechů', 'Defibrilací', 'Adrenalinem'], 1, 'Příčinou je hypoxie.'),
      Q('Úder blesku do skupiny lidí. Koho ošetříš první?', ['Toho, kdo nejvíc křičí', 'Ty, kdo nedýchají / jsou v zástavě', 'Lehce zraněné', 'Nikoho, čekám na posily'], 1, 'Obrácená triáž – zástava po blesku má dobrou prognózu.'),
    ]),

    L('kpr-rosc', 'Péče po ROSC', 14, 'Prvních 30 minut po obnovení oběhu rozhoduje o mozku.', [
      CAP('rosc', 'ROSC na kapnografii.'),
      S('Po ROSC (AHA) – „ABCDE po zástavě“', [
        '**Dýchací cesty:** zajistit, kapnografie, cíl **EtCO₂ 35–45 mmHg** (ne hyperventilovat).',
        '**Oxygenace:** titrovat kyslík na **SpO₂ 92–98 %** (nepřekysličovat).',
        '**Oběh:** systolický tlak **≥ 90 mmHg, MAP ≥ 65 mmHg** – tekutiny, **noradrenalin 0,1–0,5 µg/kg/min** (nebo adrenalin) při hypotenzi.',
        '**12svodové EKG** co nejdřív – STEMI → **PCI centrum**.',
        '**Glykemie**, teplota – zabránit horečce (řízená teplota v nemocnici).',
        'Pacient v bezvědomí po ROSC: **sedace a analgezie**, ne „probouzet“.',
        'Pokračuj v hledání příčiny (H a T).',
      ]),
      D([
        ['Noradrenalin', '0,1–0,5 µg/kg/min i.v.', 'Hypotenze po ROSC'],
        ['Adrenalin (push-dose)', '10–20 µg i.v. bolus', 'Krátkodobě při hypotenzi, než naběhne infuze'],
        ['Fyziologický roztok / Ringer', '250–500 ml bolus', 'Pokud není plicní edém'],
      ]),
      B('danger', 'Re-arest', 'Po ROSC je riziko opětovné zástavy vysoké. Pady nech nalepené, monitoruj kapnografii (náhlý pokles EtCO₂ = ztráta oběhu).'),
    ], [
      Q('Jaký je cíl SpO₂ po ROSC?', ['100 %', '92–98 %', '85–88 %', 'Na tom nezáleží'], 1, 'Hyperoxie i hypoxie poškozují mozek.'),
      Q('Po ROSC tlak 75/40. Co podáš?', ['Atropin', 'Tekutiny a noradrenalin', 'Amiodaron', 'Nic'], 1, 'Cíl MAP ≥ 65, systola ≥ 90.'),
      Q('Po ROSC na 12svodu elevace ST ve V1–V4. Kam?', ['Nejbližší nemocnice', 'PCI centrum', 'Domů', 'Kamkoli'], 1, 'Akutní koronarografie.'),
    ]),

    L('kpr-ukonceni', 'Ukončení resuscitace a konstatování smrti', 12, 'Kdy nezahajovat, kdy ukončit a jak to zdokumentovat.', [
      T(['Nezahajovat KPR, když', ''], [
        ['Jisté známky smrti', 'Posmrtné skvrny, ztuhlost, rozklad, dekapitace, poranění neslučitelná se životem (rozdrcená hlava, rozdělení trupu)'],
        ['Platné rozhodnutí pacienta', 'Platný dokument o nepřání si resuscitace (DNR / POLST) – ověřit platnost'],
        ['Ohrožení zachránců', 'Nebezpečné místo'],
      ]),
      T(['Pravidlo pro ukončení (TOR) – dospělý, netraumatická zástava', 'Splněno vše →'], [
        ['BLS pravidlo: zástava bez svědků EMS + nebyl podán výboj + bez ROSC před transportem', 'Zvážit ukončení na místě'],
        ['ALS pravidlo: navíc bez svědků z okolí + bez KPR laiky', 'Velmi nízká šance na přežití'],
        ['Doplňkově: asystolie a EtCO₂ pod 10 mmHg po 20 minutách kvalitní ALS', 'Podporuje rozhodnutí'],
      ]),
      P('**Nikdy neukončuj** u: hypotermie, tonutí ve studené vodě, otravy (zvláště sedativy), u dětí bez konzultace, u přetrvávající VF (zvaž transport s mechanickou KPR), u těhotných.'),
      S('Konstatování smrti (dokumentace)', [
        'Čas ukončení resuscitace = čas úmrtí.',
        'Poslední rytmus (asystolie ve 2 svodech, ověřená), EtCO₂, celková doba KPR, počet výbojů a léků.',
        'Kdo rozhodl (lékař / podle protokolu po konzultaci).',
        'Informování blízkých – klidně, jasně, slovo „zemřel/a“.',
        'Nehýbat s tělem a předměty, pokud jde o možný trestný čin – předat SASP.',
      ]),
      B('rp', 'V RP', '/me naposledy kontroluje monitor a pulz, ukončuje resuscitaci  →  /do Je na monitoru stále rovná čára ve dvou svodech? — pak konstatuje čas úmrtí a zapisuje ho do lékařského záznamu.'),
    ], [
      Q('Která situace je důvod resuscitaci NEukončovat předčasně?', ['Asystolie po 30 min ALS u starého pacienta', 'Hypotermie po pádu do studené vody', 'Jisté známky smrti', 'Platné DNR'], 1, 'Hypotermie chrání mozek – prodloužená KPR a ECMO.'),
      Q('Co patří mezi jisté známky smrti?', ['Široké zornice', 'Posmrtné skvrny a ztuhlost', 'Asystolie 1 minutu', 'Nízký tlak'], 1, 'Široké zornice a krátká asystolie nejsou jisté známky.'),
      Q('Jaký čas zapíšeš jako čas úmrtí?', ['Čas zavolání', 'Čas ukončení resuscitace', 'Čas příjezdu', 'Čas předání'], 1, 'Konstatování při ukončení KPR.'),
    ]),
  ],
};

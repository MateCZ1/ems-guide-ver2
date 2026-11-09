import { P, ECG, TW, T, S, B, D, Q, L } from './_h.js';

export default {
  id: 'toxikologie', title: 'Toxikologie, anafylaxe a agitace', summary: 'Toxidromy a antidota, opioidy, stimulancia, kardiotoxické léky, organofosfáty, CO a kyanid, anafylaxe a těžká agitace.',
  lessons: [
    L('tx-toxidromy', 'Toxidromy', 14, 'Skupiny příznaků, podle kterých poznáš otravu i bez obalu.', [
      T(['Toxidrom', 'Zornice', 'Kůže', 'Další', 'Příklady'], [
        ['Opioidní', '**Úzké**', 'Normální', 'Útlum dýchání a vědomí', 'Heroin, fentanyl, morfin, metadon'],
        ['Sympatomimetický', 'Široké', '**Pocení**', 'Tachykardie, hypertenze, hypertermie, agitace', 'Kokain, amfetaminy, metamfetamin'],
        ['Anticholinergní', 'Široké', '**Suchá, horká, červená**', 'Zmatenost, retence moči, tichá střeva', 'Antihistaminika, TCA, durman'],
        ['Cholinergní', 'Úzké', 'Pocení, slinění', '**SLUDGE + „zabijácké B“**: bradykardie, bronchorea, bronchospasmus', 'Organofosfáty (pesticidy), nervově paralytické látky'],
        ['Sedativně-hypnotický', 'Normální/úzké', 'Normální', 'Útlum vědomí, dýchání často zachováno', 'Benzodiazepiny, alkohol, GHB'],
        ['Serotoninový', 'Široké', 'Pocení', 'Klonus, tremor, hypertermie, průjem', 'SSRI + tramadol / MDMA / linezolid'],
      ]),
      B('tip', 'Pocení odliší dvě podobné skupiny', 'Široké zornice + tachykardie: **zpocený** = sympatomimetika (kokain), **suchý** = anticholinergika („suchý jako kost, rudý jako řepa, šílený jako kloboučník, horký jako peklo, slepý jako netopýr“).'),
    ], [
      Q('Úzké zornice, dechová frekvence 4/min, bezvědomí:', ['Sympatomimetika', 'Opioidy', 'Anticholinergika', 'Serotoninový syndrom'], 1, 'Klasická opioidní triáda.'),
      Q('Široké zornice, horká suchá červená kůže, zmatenost:', ['Anticholinergní toxidrom', 'Opioidy', 'Organofosfáty', 'Benzodiazepiny'], 0, 'Kůže je suchá – odliší od kokainu.'),
      Q('Zemědělec: slinění, zvracení, pocení, úzké zornice, bradykardie, pískoty:', ['Cholinergní – organofosfáty', 'Opioidy', 'Kokain', 'Alkohol'], 0, 'SLUDGE + B.'),
    ]),

    L('tx-opioidy', 'Opioidy, stimulancia a sedativa', 14, 'Naloxon správně, kokain a amfetaminy, benzodiazepiny a alkohol.', [
      D([
        ['Naloxon', '0,4 mg i.v. (titrovat 0,04–0,4 mg) / 2–4 mg i.n. / 0,4 mg i.m.', 'Cíl je **dýchání**, ne probuzení; při vysokých dávkách fentanylu může být potřeba víc'],
        ['Benzodiazepin (midazolam)', '2,5–5 mg i.v. / 5–10 mg i.m.', 'Stimulancia: agitace, tachykardie, hypertenze, křeče'],
        ['Flumazenil', 'NE rutinně', 'U chronických uživatelů benzodiazepinů vyvolá křeče'],
        ['Thiamin', '100 mg i.v.', 'Alkoholik s poruchou vědomí (před glukózou nebo spolu s ní)'],
      ]),
      S('Opioidní předávkování', [
        'Nejdřív **ventilace vakem** s kyslíkem – hypoxie zabíjí, ne opioid sám o sobě.',
        'Naloxon titrovat po malých dávkách i.v. (u závislého prudké probuzení = abstinence, zvracení, agrese).',
        'Naloxon působí 30–90 min, opioid déle → **riziko opětovného útlumu**, observace / transport.',
      ]),
      T(['Kokain / amfetaminy – komplikace', 'Léčba'], [
        ['Agitace, tachykardie, hypertenze', 'Benzodiazepiny, chlazení'],
        ['Hypertermie nad 40 °C', '**Agresivní chlazení**, benzodiazepiny, tekutiny'],
        ['Bolest na hrudi', 'Aspirin, nitroglycerin, benzodiazepiny; **vyhnout se samotným betablokátorům**'],
        ['Široké QRS po kokainu', 'Bikarbonát sodný'],
      ]),
      B('danger', 'Ochrana personálu', 'Fentanyl a jeho deriváty: rukavice, nedotýkat se prášku holou kůží, nefoukat. Neinhalovat – při podezření na kontaminaci prostoru čekat na HAZMAT.'),
    ], [
      Q('Cílem podání naloxonu je:', ['Plné probuzení', 'Obnovení dostatečného dýchání', 'Zvracení', 'Uklidnění'], 1, 'Titrovat na ventilaci.'),
      Q('Proč pacienta po naloxonu nenechat doma?', ['Kvůli zákonu', 'Naloxon odezní dřív než opioid – hrozí návrat útlumu', 'Kvůli alergii', 'Není důvod'], 1, 'Re-sedace.'),
      Q('Kokain, teplota 41 °C, agitace. Prioritou je:', ['Betablokátor', 'Benzodiazepiny a agresivní chlazení', 'Naloxon', 'Antibiotika'], 1, 'Hypertermie zabíjí.'),
    ]),

    L('tx-kardiotoxicke', 'Kardiotoxické otravy a organofosfáty', 16, 'TCA, betablokátory, blokátory kalciových kanálů, digoxin, pesticidy, CO a kyanid.', [
      TW('tca', 'Otrava TCA: široké QRS, R v aVR – bikarbonát.'),
      D([
        ['Bikarbonát sodný 8,4 %', '1–2 mmol/kg i.v. bolus, opakovat do QRS < 100 ms', 'TCA, kokain se širokým QRS, otrava salicyláty'],
        ['Kalcium chlorid / glukonát', '1 g CaCl / 3 g glukonátu i.v., opakovat', 'Blokátory Ca kanálů, betablokátory, hyperkalémie'],
        ['Glukagon', '3–5 mg i.v. pomalu, pak infuze', 'Betablokátory (zvrací – chraň DC)'],
        ['Vysoké dávky inzulinu', '1 IU/kg + glukóza (nemocnice / protokol)', 'BB a CCB refrakterní'],
        ['Lipidová emulze 20 %', '1,5 ml/kg bolus', 'Lokální anestetika, refrakterní kardiotoxicita'],
        ['Atropin', '**2–4 mg i.v., zdvojovat á 5 min** do vysušení sekretů', 'Organofosfáty – dávky jdou do desítek mg'],
        ['Pralidoxim', '1–2 g i.v. (podle protokolu / autoinjektory)', 'Organofosfáty'],
        ['Hydroxokobalamin', '5 g i.v. za 15 min', 'Kyanid'],
        ['Kyslík 100 %', 'Rezervoár 15 l/min', 'CO (zvaž hyperbarickou komoru)'],
      ], 'Antidota a specifická léčba'),
      B('danger', 'Atropin u organofosfátů', 'Cílem je **vysušit průdušky** (přestat „topit“ v sekretech), ne tep. Dávky jsou mnohem vyšší než u bradykardie. Dekontaminace (svléknout, omýt) a ochrana personálu.'),
      ECG('hyperk', 'Hrotnaté T – myslet také na hyperkalémii při otravě digoxinem / selhání ledvin.'),
    ], [
      Q('Otrava TCA, QRS 150 ms, hypotenze. Lék?', ['Flumazenil', 'Bikarbonát sodný 1–2 mmol/kg', 'Amiodaron', 'Adenosin'], 1, 'Sodík + alkalizace.'),
      Q('Předávkování verapamilem, bradykardie, hypotenze. Co nejdřív?', ['Kalcium i.v.', 'Naloxon', 'Bikarbonát', 'Adenosin'], 0, 'Kalcium, poté glukagon / inzulin.'),
      Q('Dávkování atropinu u organofosfátů?', ['0,5 mg jednou', '2–4 mg, zdvojovat do vysušení sekretů', '1 mg max. 3 mg', 'Nepodává se'], 1, 'Titruje se na sekrety.'),
    ]),

    L('tx-anafylaxe', 'Anafylaxe', 12, 'Adrenalin i.m. hned – všechno ostatní je doplněk.', [
      T(['Anafylaxe je pravděpodobná, když', ''], [
        ['Náhlé kožní příznaky (kopřivka, otok)', '+ dýchání (dušnost, stridor, pískoty) nebo + oběh (hypotenze, kolaps)'],
        ['Po známém alergenu', 'Hypotenze nebo dýchací potíže i bez kůže'],
        ['Dva a více systémů po pravděpodobném alergenu', 'Kůže, dýchání, oběh, trávení (zvracení, křeče břicha)'],
      ]),
      D([
        ['Adrenalin 1 mg/ml', '**0,5 mg i.m.** do zevní strany stehna, opakovat á 5–15 min', 'První a nejdůležitější lék'],
        ['Adrenalin infuze', '0,1–1 µg/kg/min (nebo 1–10 µg/min)', 'Refrakterní šok po 2–3 dávkách i.m.'],
        ['Tekutiny', '1–2 l krystaloidů rychle', 'Hypotenze'],
        ['Salbutamol', '5 mg nebulizace', 'Bronchospasmus přetrvávající po adrenalinu'],
        ['Antihistaminikum (bisulepin / difenhydramin)', '2 mg / 25–50 mg i.v.', 'Jen kůže a svědění, ne místo adrenalinu'],
        ['Kortikoid', 'Methylprednisolon 125 mg i.v.', 'Doplněk'],
        ['Glukagon', '1–5 mg i.v.', 'Pacient na betablokátorech bez odpovědi na adrenalin'],
      ], 'Léčba anafylaxe'),
      B('danger', 'Adrenalin i.v. bolus 1 mg = zástava', 'Pacient s pulzem nikdy nedostane „cardiac“ adrenalin 1 mg i.v. Intramuskulárně 0,5 mg, nebo push-dose / infuze podle protokolu.'),
    ], [
      Q('První lék u anafylaxe?', ['Antihistaminikum i.v.', 'Adrenalin 0,5 mg i.m.', 'Kortikoid', 'Salbutamol'], 1, 'Adrenalin je jediný lék, který zastaví progresi.'),
      Q('Kam adrenalin i.m.?', ['Do hýždě', 'Do zevní strany stehna', 'Do paže', 'Pod jazyk'], 1, 'Nejrychlejší vstřebání.'),
      Q('Pacient na betablokátorech nereaguje na adrenalin. Co zvážit?', ['Glukagon', 'Atropin', 'Flumazenil', 'Nic'], 0, 'Glukagon obchází betareceptory.'),
    ]),

    L('tx-agitace', 'Těžká agitace a hyperaktivní delirium', 12, 'Bezpečná sedace agresivního pacienta – pro něj i pro tým.', [
      P('**Hyperaktivní delirium s těžkou agitací** (dřív „excited delirium“): extrémní neklid, agrese, nadlidská síla, necitlivost na bolest, horkost, pocení – typicky stimulancia, psychóza, abstinence. **Riziko náhlé smrti** – zvláště při poutání na břiše.'),
      D([
        ['Ketamin', '**4 mg/kg i.m.** (max. ~500 mg) nebo 1–2 mg/kg i.v.', 'Nejrychlejší kontrola (2–5 min), drží dýchání; hlídat laryngospasmus, zvracení'],
        ['Midazolam', '5–10 mg i.m. / 2,5–5 mg i.v.', 'Alternativa / doplněk'],
        ['Haloperidol', '5 mg i.m.', 'Psychóza (ne u stimulancií – hypertermie, QT)'],
        ['Droperidol', '5 mg i.m.', 'Podle protokolu (QT)'],
      ], 'Sedace (dospělý)'),
      S('Bezpečnost', [
        'Vlastní bezpečí, SASP na místě, dost lidí.',
        '**Nikdy nepoutat na břiše** a nesedět na zádech – poziční asfyxie. Na záda / bok, hlava výš.',
        'Po sedaci okamžitě: monitor, **kapnografie**, SpO₂, glykemie, teplota, chlazení.',
        'Tekutiny (rhabdomyolýza, acidóza), připravenost zajistit DC.',
      ]),
      B('rp', 'V RP', '/me připraví ketamin a domluví se se SASP na bezpečném přidržení končetiny  →  /do Zklidnil se pacient? Dýchá pravidelně?'),
    ], [
      Q('Dávka ketaminu i.m. pro těžkou agitaci?', ['0,1 mg/kg', '4 mg/kg', '20 mg/kg', '50 mg vždy'], 1, 'Rychlá disociativní sedace.'),
      Q('Proč nikdy nepoutat agitovaného pacienta na břiše?', ['Je to nepohodlné', 'Riziko poziční asfyxie a náhlé smrti', 'Kvůli SASP', 'Nezáleží'], 1, 'Omezí dýchání u pacienta s extrémní spotřebou kyslíku.'),
      Q('Co ihned po sedaci?', ['Odjet bez monitoru', 'Monitor, kapnografie, teplota, glykemie', 'Jen pouta', 'Nic'], 1, 'Sedovaný pacient může přestat dýchat.'),
    ]),
  ],
};

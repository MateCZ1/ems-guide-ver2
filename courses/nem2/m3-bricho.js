import { T, S, B, Q, D, LX } from '../_h.js';

export default {
  id: 'n2-bricho', title: 'Příprava k operaci a břišní chirurgie', summary: 'Příprava pacienta, místní znecitlivění podrobně, náhlé příhody břišní, slepé střevo, žlučník, neprůchodnost střev a kýla.',
  lessons: [
    LX('n2-priprava', 'Příprava pacienta k operaci', 12, 'Co musí být hotové, než pacient odjede na sál.', {
      intro: 'Dobrá operace začíná přípravou. Chybějící souhlas, nevysazené léky na ředění krve nebo neznámá krevní skupina mohou operaci odložit – nebo z ní udělat komplikaci.',
      vyklad: `### U nás platí

**Resident a vyšší pozice operují samostatně.** Intern Doctor operuje jen pod dozorem. Operatér odpovídá za indikaci, souhlas i přípravu – i když část úkolů deleguje.

### Kontrolní seznam před operací

1. **Indikace** – proč operovat, jaký výkon, jaká strana. U plánované operace i jiné možnosti léčby.
2. **Souhlas** – pacient ví, co se bude dělat, rizika (krvácení, infekce, poranění okolních orgánů, nutnost rozšířit výkon), přínosy a alternativy. Podpis.
3. **Označení místa** – u párových orgánů a končetin fixem na kůži, před sedací medikací.
4. **Lačnění** – pevná strava **6 hodin**, čiré tekutiny **2 hodiny** před výkonem. U akutní operace se nečeká, anesteziologie volí bezpečný postup.
5. **Odběry** – krevní obraz, ionty, kreatinin, srážení, **krevní skupina a zkouška kompatibility** (u výkonů s krvácením připravit krev), u žen v plodném věku **těhotenský test**.
6. **Léky** – ředění krve (viz předchozí lekce), léky na cukrovku (den operace se obvykle upravují), léky na tlak podle anesteziologie, kortikoidy (nesmí se náhle vysadit).
7. **Konzultace anesteziologie** – anesteziologie zhodnotí riziko a připraví anestezii. Operatér jí předá: výkon, očekávanou délku a ztrátu krve, polohu pacienta.
8. **Antibiotika** do 60 minut před řezem (cefazolin 2 g i.v. u většiny výkonů; u operací střeva navíc lék na anaerobní bakterie).
9. **Prevence trombózy** podle rizika.

### Akutní operace

Čas se počítá, ale **stabilizace před sálem** se vyplatí: tekutiny, krev, antibiotika, zvrat ředění krve, sonda do žaludku u zvracení, močový katetr. U krvácejícího pacienta, kterého stabilizovat nejde, je stabilizace **na sále** – zastavit krvácení.

### Pooperační ordinace

Operatér napíše: co bylo uděláno, nálezy, drény, léky proti bolesti, tekutiny, kdy jíst a vstát, kontroly (hemoglobin), antibiotika, prevence trombózy, na co upozornit.`,
      blocks: [
        S('Před sálem', ['Indikace a strana.', 'Souhlas.', 'Označení místa.', 'Lačnění 6 h / 2 h.', 'Odběry, krevní skupina, těhotenský test.', 'Léky – ředění krve, cukrovka.', 'Anesteziologie.', 'Antibiotika do 60 min před řezem.']),
      ],
      quiz: [
        Q('Lačnění před plánovanou operací?', ['Pevná strava 6 h, čiré tekutiny 2 h', '24 h nic', 'Nemusí lačnit', 'Jen bez kávy'], 0, 'Snižuje riziko vdechnutí.'),
        Q('Kdo u nás smí operovat samostatně?', ['Intern Doctor', 'Resident a vyšší pozice', 'Jen Head', 'Kdokoli'], 1, 'Intern jen pod dozorem.'),
        Q('Žena 28 let před operací břicha. Co nesmíš vynechat?', ['Vyšetření očí', 'Těhotenský test', 'Kolonoskopii', 'EEG'], 1, 'Mění postup a může být příčinou bolesti.'),
      ],
    }),

    LX('n2-lokalni', 'Místní znecitlivění podrobně', 12, 'Blok hematomu, polní blok, prsty a léčba otravy.', {
      intro: 'Místní anestetika ti umožní udělat řadu výkonů bez celkové anestezie: srovnání zlomeniny, větší šití, odstranění projektilu z měkkých tkání. Musíš ale umět spočítat dávku a zvládnout otravu.',
      vyklad: `### Opakování dávek

Lidokain 1 % = 10 mg/ml. **Bez adrenalinu 4,5 mg/kg (max 300 mg), s adrenalinem 7 mg/kg (max 500 mg).** Bupivakain 0,5 % = 5 mg/ml, max **2 mg/kg (150 mg)**. Dávky různých anestetik se **sčítají** – nelze dát plnou dávku lidokainu a k tomu plnou bupivakainu.

### Techniky

- **Polní blok (field block)** – anestetikum se vpíchne do kruhu nebo kosočtverce kolem místa výkonu (např. kolem bulky nebo projektilu v podkoží). Znecitliví celou oblast bez vpichu do zánětu.
- **Prstový blok** – 1–2 ml z obou stran kořene prstu, bez adrenalinu.
- **Blok hematomu** – u zlomeniny distálního předloktí: po dezinfekci se jehla zavede do krevního výronu v lomné linii (nasaješ tmavou krev) a vpíchne se 10–15 ml 1% lidokainu. Za 5–10 minut lze zlomeninu srovnat.
- **Lokální infiltrace rány** – zevnitř rány, pomalu, nejmenší jehlou. Bolest při vpichu sníží ohřátý roztok a pomalé vstřikování.

### Kdy místní znecitlivění nestačí

Velká rána, hluboké struktury, nespolupracující pacient, nutnost úplného uvolnění svalů (velké klouby), dlouhý výkon. Pak se domluv s **anesteziologií** – o celkové a svodné anestezii rozhoduje ona.

### Otrava místním anestetikem – postup

Příznaky: brnění kolem úst, kovová chuť, hučení v uších, neklid → křeče, bezvědomí → zpomalení tepu, arytmie, zástava.

1. **Přestaň** podávat, volej pomoc (anesteziologii).
2. Dýchací cesty, **100 % kyslík**, zabránit hypoxii i acidóze.
3. **Křeče**: benzodiazepin (midazolam 2–5 mg i.v.).
4. **20% tuková emulze**: bolus **1,5 ml/kg** během 1 minuty, pak infuze 0,25 ml/kg/min. Bolus lze opakovat až 2×, maximum asi 12 ml/kg.
5. Při zástavě **resuscitace** – může být dlouhá, menší dávky adrenalinu (do 1 µg/kg), pokračovat v tukové emulzi.
6. Sledovat aspoň 4–6 hodin (po zástavě déle).`,
      blocks: [
        D([
          ['Lidokain', '4,5 mg/kg (max 300 mg); s adrenalinem 7 mg/kg (max 500 mg)', 'Nástup 2–5 min, 1–2 h'],
          ['Bupivakain', '2 mg/kg (max 150 mg)', 'Nástup pomalý, 4–8 h'],
          ['Tuková emulze 20 %', '1,5 ml/kg bolus, pak 0,25 ml/kg/min', 'Otrava místním anestetikem'],
        ], 'Místní anestetika a protilék'),
        B('tip', 'Dávky se sčítají', 'Kombinuješ-li lidokain a bupivakain, každý dej jen jako část své maximální dávky.'),
      ],
      quiz: [
        Q('Jak znecitlivíš zlomeninu distálního předloktí k repozici?', ['Prstový blok', 'Blok hematomu – lidokain do krevního výronu ve zlomenině', 'Nijak', 'Kapky do oka'], 1, 'Nasaješ krev, vpíchneš 10–15 ml.'),
        Q('Úvodní bolus tukové emulze při otravě?', ['1,5 ml/kg', '15 ml/kg', '0,1 ml/kg', '500 ml'], 0, 'Pak infuze 0,25 ml/kg/min.'),
        Q('Kdo rozhoduje o celkové anestezii?', ['Operatér sám', 'Anesteziologie', 'Instrumentářka', 'Pacient'], 1, 'Samostatné oddělení.'),
      ],
    }),

    LX('n2-nph', 'Náhlá příhoda břišní', 14, 'Bolest břicha, která patří na sál – jak ji rozpoznat.', {
      intro: 'Náhlá příhoda břišní je souhrnný název pro akutní stavy v břiše, které většinou vyžadují operaci: zánět, proděravění, neprůchodnost nebo krvácení. Úkolem je včas poznat, kdo potřebuje chirurga.',
      vyklad: `### Typy bolesti

- **Viscerální** – z orgánu samotného, tupá, špatně lokalizovatelná, kolem pupku nebo v nadbřišku.
- **Somatická (peritoneální)** – když zánět dosáhne pobřišnice: ostrá, přesně lokalizovaná, horší při pohybu a kašli. Pacient leží v klidu.
- **Kolika** – vlnovitá, pacient se svíjí: kámen ve žlučníku nebo močovodu, neprůchodnost střev.

### Co hledat

Kde bolest začala a kam se přesunula, horečka, zvracení, stolice a plyny, močení, menstruace a těhotenství, předchozí operace (srůsty), léky (protizánětlivé – vřed; ředění krve – krvácení). Vyšetření: peritoneální dráždění, kýly (vždy zkontroluj třísla!), konečník.

### Nejdůležitější diagnózy

Nejčastější diagnózy a jejich typické znaky najdeš v tabulce pod výkladem.

### Vyšetření

Krev (krevní obraz, CRP, ionty, jaterní testy, lipáza, laktát), moč, **těhotenský test u každé ženy v plodném věku**, ultrazvuk (žlučník, volná tekutina, aorta), CT (většina nejasných případů), RTG vestoje (vzduch pod bránicí, hladinky).

### Pravidla

- **Bolest tlumíme** – nezastře diagnózu, pomůže vyšetření.
- **Nestabilní pacient** s bolestí břicha: krvácení (aneurysma, mimoděložní těhotenství, slezina) – na sál, ne na CT.
- Starší lidé, diabetici a pacienti na kortikoidech mají příznaky slabší – i malá bolest může být vážná.`,
      blocks: [
        T(['Stav', 'Typicky'], [['Zánět slepého střeva', 'Bolest kolem pupku → vpravo dole, nechutenství, mírná horečka'], ['Zánět žlučníku', 'Vpravo nahoře po tučném jídle, Murphyho znamení'], ['Zánět slinivky', 'Nadbřišek pásovitě do zad, zvracení, vysoká lipáza; obvykle bez operace'], ['Proděravělý vřed', 'Náhlá krutá bolest, břicho jako prkno, vzduch pod bránicí'], ['Neprůchodnost střev', 'Kolika, zvracení, nafouklé břicho, neodcházejí plyny'], ['Ischemie střeva', 'Krutá bolest, ale měkké břicho, fibrilace síní, vysoký laktát'], ['Prasklé aneurysma aorty', 'Starší muž, bolest břicha nebo zad, kolaps, pulzující masa'], ['Mimoděložní těhotenství', 'Vynechaná menstruace, bolest v podbřišku, šok']], 'Nejdůležitější diagnózy'),
        B('danger', 'Nestabilní + bolest břicha', 'Myslet na prasklé aneurysma, mimoděložní těhotenství, krvácení – rovnou na sál, ne na CT.'),
        B('tip', 'Třísla a těhotenský test', 'Vždy zkontroluj kýly a u žen v plodném věku udělej těhotenský test.'),
      ],
      quiz: [
        Q('Krutá bolest břicha, břicho měkké, fibrilace síní, laktát 6. Na co myslíš?', ['Zácpa', 'Ischemie střeva', 'Úzkost', 'Gastritida'], 1, 'Bolest neodpovídá nálezu.'),
        Q('Žena 25 let, bolest v podbřišku, tlak 80/50, vynechaná menstruace. Postup?', ['CT a čekat', 'Mimoděložní těhotenství s krvácením – na sál', 'Paracetamol domů', 'Kolonoskopie'], 1, 'Nestabilní krvácení.'),
        Q('Má se bolest u náhlé příhody břišní tlumit?', ['Ne, zastře diagnózu', 'Ano – pomůže vyšetření a nezastře diagnózu', 'Jen po operaci', 'Nikdy'], 1, 'Analgezie je správná.'),
      ],
    }),

    LX('n2-apendix', 'Zánět slepého střeva a apendektomie', 14, 'Diagnóza a postup operace krok za krokem.', {
      intro: 'Zánět červovitého přívěsku slepého střeva (apendicitida) je nejčastější akutní břišní operace. Neléčený přívěsek může prasknout a způsobit zánět celé pobřišnice.',
      vyklad: `### Diagnóza

Typicky: bolest začne **kolem pupku**, během hodin se přesune do **pravého podbřišku** (McBurneyův bod – třetina vzdálenosti od kyčelní kosti k pupku), nechutenství, nevolnost, mírná horečka. Bolest při pohybu, kašli, otřesu. Krev: zvýšené leukocyty a CRP. Ultrazvuk (hlavně u štíhlých a u žen), CT u nejasných případů.

Pozor: u starších, těhotných a při přívěsku uloženém netypicky (za slepým střevem, v pánvi) jsou příznaky jiné.

### Léčba

**Apendektomie** – odstranění přívěsku. U nekomplikovaného zánětu se někdy léčí jen antibiotiky, ale s rizikem návratu; u nás je standardem operace. Před operací: antibiotika, tekutiny, lačnění, souhlas, anesteziologie.

### Operace (laparoskopicky)

1. Pacient na zádech, uspán (anesteziologie), močový měchýř vyprázdněný.
2. Vstup kamerou u pupku, nafouknutí břicha oxidem uhličitým, dva pracovní vstupy v podbřišku.
3. **Prohlédnout břicho** – je to opravdu přívěsek? (gynekologie, Meckelův divertikl, střevo).
4. Najít slepé střevo a přívěsek (podél pruhů svaloviny tlustého střeva, které se na začátku přívěsku sbíhají).
5. Přerušit **závěs přívěsku (mezoapendix)** s tepnou – koagulací nebo klipy.
6. **Kořen přívěsku** podvázat dvěma smyčkami nebo staplerem, přívěsek odříznout nad nimi.
7. Vyjmout v sáčku (aby se rána neinfikovala).
8. Při prasklém přívěsku: odsát hnis, vypláchnout, případně drén.
9. Vypustit plyn, zašít vstupy.

**Otevřeně** (bez laparoskopu): šikmý řez v pravém podbřišku přes McBurneyův bod, rozhrnutí svalů ve směru vláken, otevření pobřišnice, dál stejné kroky.

### Po operaci

Nekomplikovaný: jíst a chodit ještě týž den, domů za 1–2 dny, antibiotika už ne. **Prasklý** přívěsek: antibiotika 3–5 dní; komplikace **absces v pánvi** (horečka 5.–7. den, CT, drenáž pod CT nebo ultrazvukem).`,
      blocks: [
        S('Laparoskopická apendektomie', ['Vstup kamerou, plyn, 2 pracovní vstupy.', 'Prohlédnout břicho.', 'Najít přívěsek.', 'Přerušit mezoapendix s tepnou.', 'Podvázat kořen, odříznout.', 'Vyjmout v sáčku.', 'Prasklý: výplach, drén.', 'Zašít.']),
        B('tip', 'Diagnóza', 'Bolest kolem pupku, která se přesune vpravo dolů, s nechutenstvím – klasika.'),
      ],
      quiz: [
        Q('Typický vývoj bolesti u zánětu slepého střeva?', ['Vpravo nahoře do zad', 'Kolem pupku, pak vpravo dole', 'Levý podbřišek', 'Jen v zádech'], 1, 'Viscerální → somatická bolest.'),
        Q('Proč se přívěsek vyjímá v sáčku?', ['Je to rychlejší', 'Aby se neinfikovala rána', 'Kvůli váze', 'Nemá to důvod'], 1, 'Prevence infekce.'),
        Q('6. den po operaci prasklého přívěsku horečka a bolest v pánvi. Na co myslíš?', ['Normální stav', 'Absces v pánvi – CT a drenáž', 'Chřipka', 'Alergie'], 1, 'Typická komplikace.'),
      ],
    }),

    LX('n2-zlucnik', 'Žlučník a cholecystektomie', 12, 'Žlučníková kolika, zánět a odstranění žlučníku.', {
      intro: 'Žlučník je váček pod játry, který skladuje žluč. Kameny v něm mohou ucpat odtok – vznikne kolika, zánět nebo ucpání žlučovodu se žloutenkou. Léčbou je odstranění žlučníku.',
      vyklad: `### Rozlišení

- **Žlučníková kolika** – kámen chvíli ucpe vývod, bolest vpravo nahoře po tučném jídle, odezní během hodin. Bez horečky, krev normální.
- **Akutní zánět žlučníku (cholecystitida)** – bolest trvá, horečka, bolest při nádechu při pohmatu pod pravým obloukem (**Murphyho znamení**), zvýšené leukocyty a CRP, na ultrazvuku ztluštělá stěna a kameny.
- **Kámen ve žlučovodu** – žloutenka, tmavá moč, světlá stolice, zvýšený bilirubin a ALP. Kámen odstraní endoskopicky (ERCP).
- **Cholangitida** – zánět žlučovodu: horečka, žloutenka, bolest, často sepse. **Akutní – drenáž žlučovodu** (ERCP) a antibiotika.

### Laparoskopická cholecystektomie

1. Vstupy: kamera u pupku, tři pracovní vstupy v nadbřišku a vpravo.
2. Žlučník se vytáhne nahoru nad játra.
3. Opatrně se vypreparuje **Calotův trojúhelník** (mezi vývodem žlučníku, žlučovodem a játry), ve kterém leží **tepna žlučníku**.
4. **Kritický pohled na bezpečnost** – než cokoli přerušíš, musí být jasně vidět **jen dvě struktury** vstupující do žlučníku (vývod a tepna) a spodní část žlučníku oddělená od jater. Bez toho nic nestříhej.
5. Vývod i tepnu **zaklipovat** (dva klipy na straně pacienta, jeden na straně žlučníku) a přerušit.
6. Žlučník se oddělí od jater koagulací, vyjme v sáčku.
7. Kontrola krvácení a úniku žluči, případně drén.

### Hlavní riziko

**Poranění hlavního žlučovodu** – záměna za vývod žlučníku. Proto pravidlo kritického pohledu. Při nejasné anatomii nebo silném zánětu je bezpečnější **převést na otevřenou operaci** nebo udělat jen částečné odstranění – není to selhání, ale správné rozhodnutí.

### Po operaci

Domů obvykle za 1–2 dny. Varovné znaky: žloutenka, horečka, rostoucí bolest – únik žluči nebo poranění žlučovodu.`,
      blocks: [
        T(['Stav', 'Znaky', 'Řešení'], [['Kolika', 'Bolest po jídle, odezní', 'Plánovaná operace'], ['Zánět žlučníku', 'Horečka, Murphy, ztluštělá stěna', 'Operace, antibiotika'], ['Kámen ve žlučovodu', 'Žloutenka', 'ERCP'], ['Cholangitida', 'Horečka + žloutenka + bolest', 'Antibiotika + urgentní drenáž']]),
        B('danger', 'Kritický pohled', 'Nestříhej nic, dokud nevidíš jen dvě struktury vstupující do žlučníku.'),
      ],
      quiz: [
        Q('Horečka, žloutenka a bolest vpravo nahoře. Co to je a co uděláš?', ['Kolika, domů', 'Cholangitida – antibiotika a urgentní drenáž žlučovodu', 'Gastritida', 'Pankreatitida, nic'], 1, 'Často vede k sepsi.'),
        Q('Co musí být vidět před přerušením struktur u cholecystektomie?', ['Celá játra', 'Jen dvě struktury vstupující do žlučníku', 'Slezina', 'Aorta'], 1, 'Kritický pohled na bezpečnost.'),
        Q('Nejasná anatomie při silném zánětu. Správné rozhodnutí?', ['Stříhat naslepo', 'Převést na otevřenou nebo částečnou operaci', 'Ukončit a nic nedělat', 'Spěchat'], 1, 'Prevence poranění žlučovodu.'),
      ],
    }),

    LX('n2-ileus', 'Neprůchodnost střev a uskřinutá kýla', 12, 'Kdy stačí sonda a kdy na sál.', {
      intro: 'Při neprůchodnosti (ileu) střevem neprojde obsah. Hromadí se plyn a tekutina, pacient zvrací. Nejnebezpečnější je, když se zaškrtí přívod krve – střevo pak odumře během hodin.',
      vyklad: `### Typy

- **Mechanická** – něco střevo ucpe nebo zaškrtí: **srůsty po operacích** (nejčastěji tenké střevo), **uskřinutá kýla**, nádor (tlusté střevo), otočení střeva (volvulus).
- **Paralytická** – střevo „přestane pracovat“: po operaci břicha, při zánětu v břiše, nízkém draslíku, opioidech.

### Příznaky

Kolikovitá bolest, **zvracení** (u vysoké neprůchodnosti brzy a hodně), nafouklé břicho, **neodcházejí plyny a stolice**. Při poslechu u mechanické zvonivé zvuky, u paralytické ticho. RTG vestoje: hladinky tekutiny. **CT** ukáže místo a hlavně známky zaškrcení.

### Varovné znaky zaškrcení (strangulace)

Trvalá (ne vlnovitá) bolest, horečka, rychlý tep, peritoneální dráždění, vysoké leukocyty a **laktát**, na CT špatně prokrvené střevo. **Okamžitě na sál.**

### Léčba

1. **Sonda do žaludku** – odsaje obsah, uleví a sníží riziko vdechnutí.
2. **Tekutiny a ionty** – pacient bývá hodně dehydratovaný, často nízký draslík.
3. Lačnění, tlumení bolesti, močový katetr.
4. **Srůsty bez známek zaškrcení**: často se uvolní samy do 48–72 hodin. Kontrastní látka do sondy pomůže rozhodnout. Když se nelepší, operace.
5. **Uskřinutá kýla, volvulus, nádor, známky zaškrcení**: **operace**.

### Kýla

Vyklenutí obsahu břicha slabým místem stěny – nejčastěji tříslo, pupek, jizva.
- **Volná** – jde zatlačit zpět. Plánovaná operace.
- **Uskřinutá (inkarcerovaná)** – nejde zatlačit, bolí. Jeden opatrný pokus o zatlačení u čerstvé kýly bez známek zaškrcení; pokud nejde, operace.
- **Zaškrcená (strangulovaná)** – zarudlá, velmi bolestivá, pacient septický – **nikdy netlačit**, rovnou na sál.

**Operace tříselné kýly**: řez nad tříslem, vypreparovat vak, vrátit obsah (zkontrolovat životnost střeva – barva, lesk, pulzace; odumřelé střevo vyříznout), uzavřít slabé místo **síťkou** přišitou ke stěně, zašít vrstvy.`,
      blocks: [
        S('Neprůchodnost', ['Sonda do žaludku.', 'Tekutiny, ionty (draslík).', 'CT – místo a zaškrcení?', 'Zaškrcení / kýla / volvulus → sál.', 'Srůsty bez zaškrcení → vyčkat 48–72 h.']),
        B('danger', 'Zaškrcení', 'Trvalá bolest, horečka, tep, laktát, dráždění pobřišnice = na sál hned.'),
      ],
      quiz: [
        Q('Nejčastější příčina neprůchodnosti tenkého střeva?', ['Nádor', 'Srůsty po operacích', 'Zácpa', 'Tasemnice'], 1, 'Srůsty.'),
        Q('Zarudlá, velmi bolestivá kýla, která nejde zatlačit, horečka. Co uděláš?', ['Silou zatlačíš', 'Na sál – podezření na zaškrcení', 'Obklad a domů', 'Sledovat týden'], 1, 'Nikdy netlačit.'),
        Q('Co zavedeš hned u neprůchodnosti se zvracením?', ['Hrudní drén', 'Sondu do žaludku', 'Nic', 'Kanylu do tepny'], 1, 'Dekomprese a prevence vdechnutí.'),
      ],
    }),
  ],
};

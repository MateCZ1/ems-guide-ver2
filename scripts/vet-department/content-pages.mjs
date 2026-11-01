// Materiály veterinárního oddělení: sekce → stránky (markdown dialekt webu: #/##/###, -, 1., >, -#, **tučně**)
export const SECTIONS = [
  {
    title: 'O oddělení',
    content: `Veterinární oddělení SAMS se stará o **služební psy (K9)** policejních složek a o **domácí mazlíčky** obyvatel Los Santos — psy a kočky.

Tady najdeš všechno, co potřebuješ k práci: jak oddělení funguje, postupy vyšetření, akutní stavy, léky a dávkování a specifika služebních psů.

-# Materiály jsou psané pro roleplay podle reálné veterinární praxe. Dávkování je orientační — vždy rozhoduje ošetřující veterinář.`,
    pages: [
      {
        title: 'Jak oddělení funguje',
        content: `## Koho ošetřujeme
- **Služební psi (K9)** — psi LSPD, BCSO a SASP: zranění při zásahu, akutní stavy, preventivní prohlídky a posudky způsobilosti ke službě.
- **Domácí mazlíčci** — psi a kočky občanů: úrazy, nemoci, očkování, čipování, kastrace a běžná péče.

## Jak se k nám pacient dostane
1. **Majitel nebo psovod přiveze zvíře** na příjem nemocnice — recepce zavolá službu veterinárního oddělení.
2. **Výjezd k K9** — při zranění služebního psa v terénu vyjíždí veterinář na místo zásahu (po dohodě s velitelem zásahu a jen když je místo bezpečné).
3. **Předání od záchranky** — posádka EMS, která na místě narazí na zraněné zvíře, kontaktuje službu veteriny.

## Kdo co dělá
- **Veterinary Assistant** — příjem, fixace zvířete, měření vitálních funkcí, asistence u vyšetření.
- **Veterinary Technician** — kanylace, infuze, podávání léků podle ordinace, monitorace, asistence u zákroků.
- **Veterinarian** — samostatné vyšetření, diagnóza, léčba, chirurgie, posudky K9, veterinární zprávy.
- **Senior Veterinarian** — složité případy, zácvik nových členů, konzultace.

## Dokumentace
Každé ošetření zapiš jako **Veterinární zprávu** (záložka *Záznamy* v oddělení). Zpráva je podkladem pro majitele, pro psovoda i pro velitele K9 jednotky.

> Bezpečnost má přednost: vyděšené nebo zraněné zvíře kouše i svého majitele. Nejdřív fixace, pak vyšetření.`,
      },
      {
        title: 'Spolupráce s K9 jednotkami',
        content: `Služební pes je **plnohodnotný člen týmu** policejní jednotky. Jeho psovod (handler) ho zná nejlépe — vždy s ním spolupracuj.

## Zásady
- **Psovod je u psa pořád** — drží ho, uklidňuje a pomáhá s fixací. Bez psovoda služebního psa neošetřujeme, pokud to není nutné k záchraně života.
- **Zeptej se psovoda**: co se stalo, kdy, jak se pes choval, co dostal (léky, voda, jídlo), jestli mohl něco spolknout (drogy, výbušniny, chemikálie).
- **Na místě zásahu** pracuj jen v zajištěném prostoru. Velitel zásahu rozhoduje, kdy je místo bezpečné.

## Co psovodům doporučujeme mít ve voze
- náhubek a vodítko navíc
- obvazy, elastické obinadlo, hemostatický obvaz
- fyziologický roztok na výplach očí a ran
- **naloxon** (při podezření na kontakt s opioidy — podle instruktáže veterináře)
- chladicí podložka / voda na chlazení
- nosítka nebo deku na přenos psa

## Posudek způsobilosti ke službě
Po zranění nebo nemoci rozhoduje veterinář, jestli se pes smí vrátit do služby:
- **Způsobilý** — bez omezení.
- **Dočasně nezpůsobilý** — s datem kontroly.
- **Nezpůsobilý** — trvale, doporučení k vyřazení ze služby.

Posudek se zapisuje do Veterinární zprávy (pole *Způsobilost ke službě*).`,
      },
    ],
  },
  {
    title: 'Vyšetření a postupy',
    content: 'Jak bezpečně přijmout zvíře, změřit vitální funkce, zhodnotit bolest a postupovat při vyšetření.',
    pages: [
      {
        title: 'Příjem a bezpečná manipulace',
        content: `## Bezpečnost na prvním místě
- **Bolest a strach = kousnutí.** I mírný pes může pokousat.
- Přistupuj **klidně, z boku**, nedívej se zvířeti upřeně do očí.
- **Náhubek** nasaď psovi vždy, když to stav dovolí. **Nenasazuj** ho při dušnosti, zvracení, přehřátí nebo poranění hlavy a tlamy.
- **Kočky** zabal do ručníku (tzv. „burrito“) — hlava ven, tlapky uvnitř.
- Malé zvíře přenášej v přepravce nebo v náručí s oporou hrudníku i pánve. Velkého psa na nosítkách nebo dece (2–4 lidé).

## Rychlá triáž
1. **Akutní (hned)** — nedýchá, bezvědomí, masivní krvácení, dušnost, křeče, nafouklé břicho u velkého psa (podezření na torzi žaludku), přehřátí.
2. **Naléhavé (do 30 minut)** — zlomeniny, hluboké rány, otrava bez příznaků, opakované zvracení.
3. **Stabilní** — drobná poranění, kontroly, preventivní péče.

## Primární vyšetření (ABCDE)
- **A — dýchací cesty**: volné? cizí těleso v tlamě?
- **B — dýchání**: dechová frekvence, úsilí, zvuky, barva sliznic.
- **C — oběh**: puls (stehenní tepna), srdeční frekvence, **CRT** (doba návratu kapilárního plnění na dásni), krvácení.
- **D — vědomí a neurologie**: reakce, postavení hlavy, chůze, reakce zornic.
- **E — celkové vyšetření**: celé tělo, tlapky, břicho, teplota.

-# Teprve po stabilizaci přichází podrobná anamnéza a sekundární vyšetření.`,
      },
      {
        title: 'Vitální funkce psa a kočky',
        content: `## Normální hodnoty
### Pes
- **Srdeční frekvence**: velká plemena 60–100/min, malá plemena 100–140/min (štěňata až 180/min)
- **Dechová frekvence**: 10–30/min
- **Teplota (rektálně)**: 38,0–39,2 °C
- **CRT**: pod 2 sekundy
- **Sliznice**: růžové, vlhké

### Kočka
- **Srdeční frekvence**: 140–220/min
- **Dechová frekvence**: 20–30/min
- **Teplota (rektálně)**: 38,1–39,2 °C
- **CRT**: pod 2 sekundy
- **Sliznice**: světle růžové

## Na co si dát pozor
- **Bledé nebo bílé sliznice** — šok, krvácení, anémie.
- **Cihlově červené sliznice** — přehřátí, sepse, otrava oxidem uhelnatým.
- **Modré/fialové sliznice (cyanóza)** — nedostatek kyslíku, okamžitě kyslík.
- **Žluté sliznice** — onemocnění jater, rozpad červených krvinek.
- **Kočka s otevřenou tlamou při dýchání** je vždy vážný stav (kočky normálně dýchají nosem).
- **Teplota nad 41 °C** — úpal, akutní stav. **Pod 37 °C** — podchlazení nebo šok.

## Hmotnost
Každé zvíře **zvaž** (nebo odhadni, když to nejde). Všechny léky a infuze se dávkují **na kilogram**.`,
      },
      {
        title: 'Bolest a sedace',
        content: `## Jak poznat bolest
- **Pes**: kňučení, vrčení při dotyku, ochranné držení těla, kulhání, shrbený postoj, zrychlené dýchání, neklid nebo naopak apatie.
- **Kočka**: schovávání, přimhouřené oči, přitažené uši, nežere, nečistí se, vrčí nebo syčí při dotyku.

K hodnocení používáme **Glasgow Composite Pain Scale** (pes) a **Feline Grimace Scale** (kočka) — výraz obličeje, držení těla, reakce na dotyk.

## Zásady tlumení bolesti
- Bolest **léčíme vždy** — neléčená bolest zhoršuje šok a hojení.
- Základ akutní bolesti jsou **opioidy** (butorfanol, metadon, buprenorfin).
- **NSAID** (meloxikam) jen u **hydratovaného zvířete bez šoku**, bez poškození ledvin a bez krvácení do trávicího traktu.
- **Nikdy nepodávej lidské léky proti bolesti!** **Paracetamol je pro kočky smrtelně jedovatý**, ibuprofen a diklofenak jsou nebezpečné pro psy i kočky.

## Sedace
- Sedace usnadní vyšetření a ošetření ran, ale **jen u stabilního zvířete**.
- Během sedace sleduj dýchání, sliznice, srdeční frekvenci a teplotu.
- Konkrétní léky a dávky: stránka **Léky a dávkování**.`,
      },
    ],
  },
  {
    title: 'Úrazy a akutní stavy',
    content: 'Nejčastější akutní stavy u služebních psů i domácích mazlíčků — jak je poznat a co dělat.',
    pages: [
      {
        title: 'KPR u psa a kočky',
        content: `Zvíře **nedýchá a nereaguje** → okamžitě zahaj KPR. Neztrácej čas hledáním pulsu (max. 10 sekund).

## Postup
1. **Uložení na bok** (pravý bok dolů).
2. **Komprese hrudníku**: **100–120 za minutu**, stlačení o **1/3 až 1/2 šířky hrudníku**, nechej hrudník úplně vrátit.
   - Velký pes s kulatým hrudníkem: ruce na **nejširší místo hrudníku**.
   - Pes s úzkým hlubokým hrudníkem (chrti) a malá zvířata a kočky: ruce **přímo nad srdce** (za loktem).
   - Ploché hrudníky (buldoci): v poloze na zádech, nad hrudní kostí.
3. **Dýchání**: intubace a **10 dechů za minutu**. Bez intubace: dech **z úst do nosu** (tlamu drž zavřenou), 30 kompresí : 2 vdechy.
4. **Cykly po 2 minutách** — pak krátce (max. 10 s) zhodnoť rytmus a **vyměň toho, kdo stlačuje**.
5. **Léky** (podle veterináře): **adrenalin 0,01 mg/kg i.v.** každý druhý cyklus (cca každé 3–5 minut); při pomalém rytmu **atropin 0,04 mg/kg i.v.**
6. **Defibrilace** jen při fibrilaci komor.

## Po obnovení oběhu
Kyslík, monitorace, zahřívání nebo chlazení podle teploty, infuze podle stavu, převoz na JIP oddělení.`,
      },
      {
        title: 'Střelná a bodná poranění (K9)',
        content: `Služební pes může být zraněn při zadržení pachatele — střelou, nožem nebo při pádu.

## Na místě zásahu
1. **Bezpečnost** — ošetřuj až v zajištěném prostoru.
2. **Náhubek** (pokud pes normálně dýchá) — i nejhodnější pes v bolesti kousne.
3. **Masivní krvácení** — tlak přímo na ránu, tlakový obvaz, hemostatický obvaz. **Turniket** jen u končetiny při život ohrožujícím krvácení (zapiš čas!).
4. **Rána na hrudníku** — přelep neprodyšně (tlakový obvaz s fólií), sleduj dýchání. Zhoršující se dušnost = podezření na pneumotorax.
5. **Rána na břiše** — vyhřezlé orgány **netlač zpět**, překryj vlhkým sterilním obvazem.
6. **Transport** — na boku, na nosítkách, psovod u psa.

## Na oddělení
- Kanylace, **infuze** (šokový bolus 15–20 ml/kg krystaloidu během 15 minut, pak znovu zhodnotit).
- **Analgezie** opioidem (metadon nebo butorfanol).
- **RTG** — hledáme projektil, zlomeniny, pneumotorax.
- **Antibiotika** (cefazolin i.v.) u všech střelných a bodných ran.
- Chirurgické ošetření rány, revize břicha při průniku do dutiny.
- **Posudek způsobilosti** — po zhojení kontrola, než se pes vrátí do služby.`,
      },
      {
        title: 'Zlomeniny a poranění končetin',
        content: `## Příznaky
Kulhání nebo nedošlapuje na končetinu, otok, deformace, abnormální pohyblivost, bolestivost, u otevřené zlomeniny viditelná kost.

## První pomoc
- **Nehýbej s končetinou zbytečně**, zvíře přenášej s oporou.
- **Otevřenou zlomeninu** překryj sterilním obvazem, nečisti ji v terénu.
- **Dlahu** přikládej jen pod loket nebo koleno (dlaha musí zahrnout kloub nad i pod zlomeninou). Výš je lepší jen fixace celého těla na nosítkách.
- **Analgezie** ještě před manipulací (opioid).

## Na oddělení
- RTG ve dvou projekcích.
- Stabilizace (dlaha, obvaz podle Roberta Jonese), u složitých zlomenin chirurgie.
- Antibiotika u otevřených zlomenin.
- Kontroly a omezení pohybu — u K9 je to vždy **dočasně nezpůsobilý** do zhojení.

## Poranění tlapek
Časté u K9 (sklo, horký asfalt, chemikálie). Výplach fyziologickým roztokem, odstranění cizích těles, obvaz, ochranná botička. Popáleniny tlapek chladíme vlažnou vodou.`,
      },
      {
        title: 'Přehřátí a úpal',
        content: `Psi se potí jen přes tlapky a chladí se hlavně dýcháním. **Úpal hrozí K9 při zásahu v horku a každému psovi zavřenému v autě.**

## Příznaky
- silné zrychlené dýchání, vyplazený jazyk, slintání
- **cihlově červené sliznice**, později bledé nebo modré
- slabost, potácení, zvracení, průjem (i s krví), křeče, bezvědomí
- **teplota nad 41 °C**

## První pomoc
1. **Ze slunce do stínu nebo klimatizace.**
2. **Chlazení vlažnou (ne ledovou!) vodou** — namoč srst, hlavně břicho, třísla a tlapky, a ovívej.
3. **Měř teplotu každých 5 minut.**
4. **Při 39,4 °C chlazení ZASTAV** — jinak hrozí podchlazení.
5. Pokud je pes při vědomí, nabídni malé množství vody (nenalévej ji do tlamy).

## Na oddělení
Kyslík, infuze, monitorace (krevní srážlivost, ledviny), léčba křečí. **Úpal je život ohrožující i po zchlazení** — pes zůstává na pozorování nejméně 24 hodin.`,
      },
      {
        title: 'Otravy a kontakt s drogami',
        content: `## Kontakt K9 s drogami (opioidy, fentanyl)
Služební pes může drogu vdechnout nebo olíznout při prohledávání.
- **Příznaky opioidů**: útlum, malátnost, potácení, zpomalené dýchání, pomalé srdce, malé zornice, bezvědomí.
- **Naloxon 0,04 mg/kg i.v. nebo i.m.**, případně **4 mg do nosu** — účinek nastupuje do pár minut, **trvá kratší dobu než opioid**, takže dávku může být nutné opakovat.
- Podpora dýchání, kyslík, monitorace nejméně 12 hodin.
- **Pozor na vlastní bezpečnost** — rukavice, nesahej na prášek na srsti, psa umyj.

## Kdy vyvolat zvracení
Jen u **zvířete při vědomí**, nejlépe do **1–2 hodin** od pozření, a **ne** u žíravin, ropných látek a ostrých předmětů.
- **Pes**: apomorfin 0,03 mg/kg i.v. (nebo 0,04 mg/kg i.m.).
- **Kočka**: dexmedetomidin 7 µg/kg i.m. (apomorfin u koček nefunguje).
- Poté **aktivní uhlí** podle druhu jedu.

## Nejčastější otravy mazlíčků
- **Čokoláda** (teobromin) — hlavně hořká; neklid, zvracení, bušení srdce, křeče.
- **Xylitol** (žvýkačky, sladidla) — u psů prudký pokles cukru a selhání jater.
- **Hrozny a rozinky** — selhání ledvin u psů.
- **Jed na hlodavce** — krvácení se objeví i za několik dní; protilátka **vitamin K1**.
- **Nemrznoucí směs** (etylenglykol) — sladká chuť láká; selhání ledvin, nutná rychlá léčba.
- **Paracetamol u koček** — smrtelný i v malé dávce.
- **Permetrin u koček** (antiparazitika pro psy!) — svalový třes, křeče.
- **Lilie u koček** — i pyl a voda z vázy způsobí selhání ledvin.`,
      },
      {
        title: 'Torze žaludku (GDV)',
        content: `**Život ohrožující stav, hlavně u velkých psů s hlubokým hrudníkem** — německý ovčák, belgický ovčák (malinois), dogy, rotvajleři. Tedy i u mnoha **služebních psů**.

Žaludek se naplní plynem a **otočí se kolem své osy**. Zaškrtí se přívod krve, vzniká šok. Bez operace pes umírá během hodin.

## Příznaky
- **nafouklé, bubnovité břicho**
- **marné pokusy o zvracení** (dáví se, ale nic nevyzvrací), slintání
- neklid, nemůže si lehnout, bolest
- zrychlené dýchání, bledé sliznice, rychlý slabý puls → šok

## Co dělat
1. **Okamžitě na oddělení** — každá minuta rozhoduje.
2. Kanylace (přední končetiny), **šoková infuze**, analgezie opioidem.
3. **RTG** z pravého boku potvrdí otočení („dvojitá bublina“).
4. **Dekomprese žaludku** (sondou nebo jehlou přes stěnu břicha).
5. **Chirurgie** — vrácení žaludku do správné polohy a **gastropexe** (přišití ke stěně, aby se torze neopakovala).

## Prevence u K9
- nekrmit těsně před zásahem a výcvikem a hodinu po něm nesportovat
- menší porce víckrát denně
- zvážit **preventivní gastropexi** u rizikových plemen (např. při kastraci)`,
      },
      {
        title: 'Dopravní nehoda zvířete',
        content: `## Na místě
1. **Bezpečnost** — zajištění místa (výstražný trojúhelník, policie). Nevstupuj do jízdního pruhu.
2. Zraněné zvíře se může pokusit utéct nebo kousnout — **náhubek nebo improvizovaný obvaz kolem tlamy** (ne při dušnosti).
3. Přenos na **pevné podložce** (deska, deka napnutá mezi dvěma lidmi) — možné poranění páteře.
4. Zastav masivní krvácení tlakem, překryj rány.

## Na co myslet
- **Vnitřní krvácení** — bledé sliznice, zrychlený puls, studené tlapky, nafouklé břicho.
- **Poranění hrudníku** — dušnost, nepravidelné dýchání (pneumotorax, pohmožděné plíce).
- **Poranění páteře** — nehýbe zadníma nohama, necítí bolest v tlapkách.
- **Ruptura močového měchýře** — nemočí, bolestivé břicho.
- I zvíře, které „vypadá v pořádku“, zůstává **nejméně 12–24 hodin na pozorování** — příznaky vnitřních poranění se mohou objevit později.`,
      },
    ],
  },
  {
    title: 'Léky a dávkování',
    content: 'Nejčastěji používané léky na oddělení s orientačním dávkováním podle hmotnosti.',
    pages: [
      {
        title: 'Přehled léků a dávek',
        content: `-# Dávky jsou orientační pro roleplay podle běžné veterinární praxe. Vždy rozhoduje ošetřující veterinář, dávka se počítá na kg hmotnosti. **Lidské léky proti bolesti zvířatům nepodáváme.**

## Resuscitace a akutní stavy
- **Adrenalin** — 0,01 mg/kg i.v. při KPR, každý druhý cyklus (3–5 min).
- **Atropin** — 0,04 mg/kg i.v. (pomalý srdeční rytmus, otrava organofosfáty).
- **Naloxon** — 0,04 mg/kg i.v./i.m. nebo 4 mg intranazálně (opioidy, kontakt K9 s drogami). Lze opakovat.
- **Kyselina tranexamová** — 10 mg/kg i.v. pomalu (krvácení po úrazu).

## Infuze
- **Šokový bolus** — pes 15–20 ml/kg, kočka 5–10 ml/kg krystaloidu během 15 minut, pak zhodnotit a případně opakovat.
- **Udržovací dávka** — přibližně 2–3 ml/kg/h.

## Bolest
- **Butorfanol** — 0,2–0,4 mg/kg i.v./i.m. (lehká až střední bolest, sedace).
- **Metadon** — 0,2–0,5 mg/kg i.v./i.m. (silná bolest, pes).
- **Buprenorfin** — 0,01–0,02 mg/kg i.v./i.m./do tlamy (vhodný pro kočky).
- **Meloxikam** — pes 0,2 mg/kg první den, pak 0,1 mg/kg jednou denně. Jen u hydratovaného zvířete bez šoku. U koček jen po rozhodnutí veterináře.

## Sedace a křeče
- **Dexmedetomidin** — 2–5 µg/kg i.v. nebo 5–10 µg/kg i.m. (sedace; zpomaluje srdce).
- **Diazepam** — 0,5 mg/kg i.v. nebo rektálně (křeče).
- **Midazolam** — 0,2–0,5 mg/kg i.m. nebo do nosu (křeče, když nejde kanyla).

## Žaludek a zvracení
- **Maropitant** — 1 mg/kg s.c./i.v. jednou denně (proti zvracení).
- **Apomorfin** — pes 0,03 mg/kg i.v. (vyvolání zvracení).
- **Dexmedetomidin** — kočka 7 µg/kg i.m. (vyvolání zvracení).

## Antibiotika
- **Cefazolin** — 22 mg/kg i.v. (rány, chirurgie).
- **Amoxicilin s kyselinou klavulanovou** — 12,5–20 mg/kg p.o. dvakrát denně.

## Další
- **Furosemid** — 2 mg/kg i.v./i.m. (otok plic).
- **Vitamin K1** — 2,5–5 mg/kg p.o. denně po dobu 3–4 týdnů (jed na hlodavce).`,
      },
    ],
  },
  {
    title: 'Prevence a běžná péče',
    content: 'Očkování, odčervení, čipování, kastrace a preventivní prohlídky.',
    pages: [
      {
        title: 'Očkování a prevence',
        content: `## Očkování psa
- **Vzteklina** — povinná, první v 12–16 týdnech, pak podle vakcíny (1–3 roky).
- **Kombinovaná vakcína** (psinka, parvoviróza, hepatitida, parainfluenza) — štěně v 6–8, 10–12 a 14–16 týdnech, pak přeočkování.
- **Leptospiróza** — každý rok (psi v terénu, u vody — **všichni K9**).
- **Psincový kašel** — doporučeno pro psy v kolektivu (útulky, výcvik, K9 kotce).

## Očkování kočky
- **Kočičí rýma a panleukopenie** — kotě v 8, 12 a 16 týdnech, pak přeočkování.
- **Vzteklina** — u koček, které chodí ven.
- **Leukemie koček (FeLV)** — u koček s volným výběhem.

## Antiparazitika
- **Odčervení** — dospělí 4× ročně, štěňata a koťata častěji.
- **Blechy a klíšťata** — pravidelně podle přípravku. **Přípravky pro psy s permetrinem nikdy nepoužívej u koček!**
- **Dirofilarióza (srdeční červ)** — prevence u psů, kteří cestují do teplých oblastí.

## Čipování a kastrace
- **Mikročip** — doporučený u všech psů a koček, u K9 povinný (identifikace služebního psa).
- **Kastrace** — psi a kočky od 6 měsíců podle plemene a velikosti. U rizikových plemen K9 zvážit současně **preventivní gastropexi**.`,
      },
      {
        title: 'Vstupní prohlídka nového služebního psa',
        content: `Každý nový služební pes projde před nasazením **vstupní prohlídkou**. Ověřujeme tři věci: že pes je **zdravý**, že je **naočkovaný** a že **fyzicky zvládne** práci, kterou bude dělat. Výsledkem je **Osvědčení o zdravotní způsobilosti služebního psa**. Stejné osvědčení se vystavuje i při pravidelné půlroční prohlídce a po zranění.

Tahle stránka je psaná pro někoho, kdo nikdy veterinář nebyl. Jde ve **stejném pořadí jako formulář**, takže ji můžeš mít otevřenou vedle a postupovat krok za krokem. Celá prohlídka trvá zhruba 30–45 minut (bez čekání na laboratoř).

-# Formulář najdeš v záložce *Záznamy* → *Nový záznam* → *Osvědčení o zdravotní způsobilosti služebního psa*. Skoro všechno se jen odklikává.

## Než začneš

### Co si připravit
- **čtečku mikročipů**, **váhu**, **fonendoskop**, **teploměr**, **baterku** a **otoskop** (lampička s nástavcem do uší)
- **rukavice**, **náhubek**, **vodítko** a **pamlsky** (pes spolupracuje mnohem líp)
- **očkovací průkaz a doklady** psa — přinese je psovod
- vakcíny, odčervovací tabletu a mikročip s aplikátorem pro případ, že něco chybí

### Bezpečnost — tohle je nejdůležitější
Služební pes je **vycvičený kousat**. Neznáš ho a on nezná tebe.
- Psa vždy drží a ovládá **jeho psovod**. Na psa nesahej, dokud ti to psovod nepotvrdí.
- Pes je na krátkém vodítku, psovod stojí u jeho hlavy.
- U neznámého psa a u bolestivých vyšetření (uši, břicho, páteř) nasaď **náhubek**. Sundej ho jen na prohlídku tlamy a na zátěžový test.
- Přibližuj se klidně a z boku, ne zepředu přes hlavu. První dotek na rameni nebo hrudníku, ne na hlavě.
- **Varovné signály**: pes ztuhne, upřeně zírá, vrčí, ohrne pysk nebo přestane vrtět ocasem. Okamžitě přestaň a nech psovoda psa uklidnit.

## Krok 1 — Identifikace

### Druh prohlídky
- **Vstupní** — pes právě přišel a do služby ještě nenastoupil.
- **Pravidelná** — každých 6 měsíců u každého služebního psa.
- **Po zranění / nemoci** — než se pes vrátí do služby.
- **Před vyřazením** — pes odchází do „důchodu“, zapisuje se jeho stav.

### Mikročip
Mikročip je malá kapsle velikosti zrnka rýže pod kůží. Nese 15místné číslo, podle kterého se pes jednoznačně pozná.
1. Zapni čtečku a pomalu s ní přejížděj těsně nad kůží na **levé straně krku a mezi lopatkami** — tam se čip zavádí.
2. Když nic nepípne, přejeď **celé tělo** (hrudník, boky, nohy). Čip se může pod kůží posunout.
3. Číslo na displeji **porovnej s doklady**.

Co zakliknout:
- **Načten — odpovídá**: číslo sedí s doklady.
- **Chyběl — čipováno dnes**: čip nebyl, tak ho zavedeš. Nadzvedni kůži mezi lopatkami do „stanu“, aplikátor zapíchni do jeho spodní části, stiskni a vytáhni. Hned potom ověř čtečkou, že se čip načte.
- **Nečitelný**: čtečka nic nenajde nebo hlásí chybu, i když pes čip podle dokladů má. Napiš to do poznámky.

### Plemeno, pohlaví, věk
- **Plemeno** podle dokladů. Ve službě nejčastěji belgický ovčák (malinois), německý a holandský ovčák. Na vyhledávání se používají i labradoři a špringršpanělé.
- **Pohlaví**: u psa (samce) poznáš kastraci tak, že nemá varlata. U feny to většinou nepoznáš a řídíš se doklady.
- **Věk** podle dokladů. Když doklady nejsou, odhadni ho podle zubů:
- do 7 měsíců se mění mléčné zuby za trvalé,
- 1–2 roky: zuby bílé, ostré, bez kamene,
- 3–5 let: začíná žlutý až hnědý zubní kámen, špičky zubů se obrušují,
- 7 a více let: výrazně obroušené zuby, šedivějící tlama, zakalené oči.

### Útvar, specializace, psovod
Zeptej se psovoda. **Specializací může být víc**: pes může třeba hledat drogy i stopovat. Na specializaci záleží při závěru. Obranný pes (zadržení osob) potřebuje zdravé zuby, lokty a záda víc než pes, který jen hledá drogy.

### Datum prohlídky
Vyplní se samo na dnešek.

## Krok 2 — Očkování a prevence

### Jak číst očkovací průkaz
V průkazu je u každého očkování **nalepený štítek vakcíny**, **datum podání** a **platnost do**. U každé položky ve formuláři vyber jednu z možností:
- **Platné**: datum „platnost do“ je v budoucnu.
- **Podáno dnes**: očkování chybělo nebo propadlo, tak ho podáš hned teď.
- **Chybí**: očkování chybí a dnes ho podat **nejde**, třeba protože je pes nemocný nebo má horečku. Nemocného psa se neočkuje.

### Jak se podává vakcína
Vakcíny se dávají **pod kůži** (podkožně).
1. Nadzvedni kůži mezi lopatkami do „stanu“.
2. Jehlu zapíchni do spodní části stanu, rovnoběžně s tělem.
3. Lehce povytáhni píst, a když se ve stříkačce neobjeví krev, vstříkni vakcínu.
4. Po očkování nech psa 15–20 minut pod dohledem. Vzácně se objeví alergická reakce: otok tlamy, zvracení, slabost.

### Co je povinné a co doporučené
- **Vzteklina** — **povinná**. Smrtelná nemoc přenosná na člověka a služební pes je v kontaktu s lidmi. Při **úplně prvním** očkování naskočí ochrana až zhruba **za 4 týdny**. V tom případě dej v závěru omezení **Po doočkování**.
- **Kombinovaná vakcína** (psinka, parvoviróza, hepatitida) — **povinná**. Chrání proti smrtelným virovým nemocem.
- **Leptospiróza** — **povinná pro K9**. Bakterie z vody a od hlodavců, přenosná na člověka. Psi v terénu jsou ve velkém riziku. Očkuje se **každý rok**.
- **Psincový kašel** — doporučený. Psi žijí v kotcích pohromadě a kašel se mezi nimi rychle šíří.

### Odčervení
Když pes dostal odčervovací tabletu **v posledních 3 měsících**, je to **Platné**. Jinak mu dej tabletu dnes (dávka podle hmotnosti, viz *Přehled léků a dávek*).

### Ochrana proti blechám a klíšťatům
Kapky na kůži za krkem, tableta nebo obojek. Zeptej se psovoda, co a kdy pes dostal, a podívej se na datum v průkazu.

### Test na srdeční červy
Srdeční červ se přenáší komáry a usazuje se v srdci. Test je jednoduchý:
1. Odeber pár kapek krve (viz Krok 5).
2. Kápni je do **rychlotestu** a přidej roztok podle návodu.
3. Po 10 minutách odečti výsledek: **jen kontrolní čárka** znamená **negativní**, **dvě čárky** znamenají **pozitivní**.

Pozitivní pes potřebuje léčbu a do jejího konce je **dočasně nezpůsobilý**.

## Krok 3 — Klinické vyšetření

Vyšetřuj **vždy ve stejném pořadí, od hlavy k ocasu**. Tak na nic nezapomeneš. Každou položku buď označíš **V pořádku**, nebo **Nález**. Co přesně jsi našel, pak zaklikneš v seznamu **Nálezy**.

### Nejdřív vitální funkce
Než začneš, změř **tep, dech, teplotu, barvu dásní a CRT** (jak, najdeš na stránce *Vitální funkce psa a kočky*). Do osvědčení se nezapisují. Když ale nejsou v normě (horečka, bledé dásně, zrychlený dech), pes není zdravý a prohlídka končí závěrem **Dočasně nezpůsobilý**.

### Hmotnost
Pes na váhu, psovod ho pochválí a udrží v klidu. Když velkou váhu nemáte, zvaž psovoda **s psem v náručí** a odečti hmotnost samotného psovoda. Pro představu: dospělý malinois má 25–30 kg, německý ovčák 30–40 kg.

### Tělesná kondice
Hodnotí se, jestli má pes správné množství tuku:
1. **Pohmat žeber**: přejeď oběma dlaněmi po bocích hrudníku.
2. **Pohled shora**: za žebry by měl být vidět **pas**.
3. **Pohled z boku**: břicho za hrudníkem stoupá nahoru.

Co zakliknout:
- **Ideální**: žebra nahmatáš snadno pod tenkou vrstvou tuku, ale nejsou vidět. Pas je jasně vidět.
- **Podvyživený**: žebra, páteř i kosti pánve jsou vidět, pes je „kost a kůže“.
- **Nadváha**: žebra nahmatáš jen se zatlačením, pas skoro není.
- **Obezita**: žebra nenahmatáš, pas není vůbec, na zádech a u kořene ocasu jsou tukové polštáře.

Pracovní pes má být **spíš štíhlejší**. Každé kilo navíc zatěžuje klouby.

### Oči
Posviť baterkou do každého oka zvlášť.
- **V pořádku**: oči jsou čisté a lesklé, obě zornice stejně velké a na světlo se zúží. Bělmo je bílé.
- **Nález**: zarudnutí, hnisavý nebo vodnatý výtok, zakalená (mléčná) rohovka, pes mžourá nebo má přes oko přetažené třetí víčko.

### Uši
1. Zvedni boltec a podívej se dovnitř. **Přičichni**, zápach je první známka zánětu.
2. Otoskopem se podívej do zvukovodu. U psa vede **nejdřív dolů a pak dovnitř**, proto boltec jemně táhni nahoru a ven, aby se zvukovod narovnal.

- **V pořádku**: světle růžová kůže, trocha světlého mazu, žádný zápach.
- **Nález**: tmavý nebo hnědý maz, zápach, zarudnutí, otok. Pes třepe hlavou nebo ucho bolí. To je obvykle **zánět zevního zvukovodu**.

### Zuby a dutina ústní
Tady musí psovod psa držet pevně. Náhubek sundej **jen s jeho souhlasem**.
1. Nejdřív jen **zvedni pysky** a prohlédni přední zuby, špičáky a stoličky na boku.
2. Pak tlamu otevři: jednou rukou chyť shora horní čelist **za špičáky**, druhou stáhni dolní čelist dolů.

- **V pořádku**: bílé zuby, růžové vlhké dásně, žádný zápach.
- **Nález**: hnědý **zubní kámen**, červené krvácející dásně, zápach, **zlomený zub**.

Zlomené špičáky jsou u služebních psů časté (kousání do rukávu při výcviku). Když je na zlomené ploše vidět **růžová nebo tmavá tečka**, je obnažená zubní dřeň. Zub bolí a musí se ošetřit. Obranný pes bez zdravých špičáků nemůže zadržovat osoby.

### Srdce (poslech)
1. Pes stojí. Fonendoskop přilož na **levou stranu hrudníku těsně za loket**, kde srdce leží.
2. Poslouchej aspoň 30 sekund a spočítej údery.
3. Druhou rukou zároveň nahmatej **pulz na stehenní tepně** (vnitřní strana stehna, nahoře u třísla). Každý úder srdce má odpovídat jednomu pulzu.

- **V pořádku**: pravidelné „tu-dum, tu-dum“, u velkého psa v klidu 60–100 úderů za minutu. Je **normální**, že se srdce při nádechu mírně zrychlí a při výdechu zpomalí.
- **Nález**: **šelest** (syčení nebo šumění mezi údery), nepravidelný rytmus, pulz nesedí s údery srdce.

### Plíce (poslech)
Fonendoskop přikládej na **obě strany hrudníku**, vždy nahoře a dole, vpředu a vzadu. Psi si rádi čichají a tím přehlušují dech, tak psovi jemně podrž tlamu zavřenou.
- **V pořádku**: tichý, jemný šum dechu, stejný na obou stranách.
- **Nález**: praskání, pískání, chrčení, místo, kde dech **není slyšet vůbec**, nebo kašel.

### Kůže a srst
Projeď rukou srst **proti směru růstu** po celém těle: krk, záda, boky, břicho, ocas.
- **V pořádku**: lesklá srst, čistá kůže bez ran.
- **Nález**: lysá místa, šupiny, zarudnutí, strupy, boule pod kůží, **blechy** nebo **klíšťata**. Blechy se poznají podle černých zrníček v srsti, která na navlhčeném papíru zčervenají.

**Hydratace**: na krku zvedni kožní řasu a pusť ji. Když se hned vrátí, pes má dost vody. Když zůstane chvíli „stát“, je dehydrovaný.

### Tlapky a drápy
Postupně zvedni **všechny čtyři tlapky** a roztáhni prsty.
- **Polštářky**: bez prasklin, popálenin a zaseknutých střepů nebo trnů. Služební psi chodí po rozbitém skle, horkém asfaltu i sutinách.
- **Drápy**: nemají ťukat o podlahu a nesmí být zlomené.
- **Mezi prsty**: zarudnutí nebo bulky znamenají zánět.

### Břicho (pohmat)
Pes stojí. Polož ruce z obou stran na břicho a **jemně prsty zatlačuj**, postupně odpředu dozadu.
- **V pořádku**: břicho je měkké a pes nereaguje.
- **Nález**: pes se napne, ohlédne se, kňučí nebo uhýbá, což znamená bolest. Nebo nahmatáš bulku.

**Pozor:** když je břicho **tvrdé a nafouknuté jako buben** a pes se marně snaží zvracet, jde o **torzi žaludku**. To je akutní stav, okamžitě přeruš prohlídku (viz *Torze žaludku (GDV)*).

### Mízní uzliny
Uzliny jsou malé „filtry“ pod kůží. Při infekci nebo nádoru se zvětší. Hmatej je **vždy vlevo i vpravo zároveň** a porovnej je:
- **pod dolní čelistí** (dvě kuličky pod bradou u úhlu čelisti),
- **před lopatkou** (na krku těsně před ramenem),
- **za kolenem** zadní nohy (nejsnáze nahmatatelné).

- **V pořádku**: velikost hrášku až fazole, pohyblivé, nebolestivé, vlevo i vpravo stejné.
- **Nález**: velikost ořechu a víc, tvrdé, bolestivé nebo každá strana jiná. Pak udělej laboratoř a napiš to do poznámky.

### Nálezy
U všeho, co jsi výše označil jako **Nález**, zaklikni v seznamu, o co šlo (zubní kámen, zánět ucha, šelest…). Když tam něco chybí, vyber **Jiné** a popiš to v poznámce.

## Krok 4 — Pohybový aparát

Pro služebního psa je tohle **nejdůležitější část**. Běhá, skáče a pere se s lidmi. Pes s nemocnými klouby se ve službě rychle zničí.

### Chůze a postoj
Ať psovod psa provede po rovné ploše **10–15 metrů tam a zpět**, nejdřív krokem, pak klusem. Sleduj ho **zezadu, zepředu a z boku**.
- **V pořádku**: pravidelný, souměrný krok, pes došlapuje na všechny nohy stejně.
- **Nález**:
- **kulhání na přední noze**: pes při došlapu na bolavou nohu **zvedá hlavu**,
- **kulhání na zadní noze**: pes zvedá bok na bolavé straně,
- **„zaječí poskakování“**: pes odráží obě zadní nohy současně. Typické pro **dysplazii kyčlí**,
- ztuhlost, která po rozchození zmizí, ukazuje na artrózu.

### Kyčle a lokty (RTG)
**Co je dysplazie:** vrozená vada kloubu. Kloub do sebe nezapadá, jak má, a rychle se opotřebovává. Kloub bolí a pes časem kulhá. U velkých plemen (ovčáci, labradoři) je častá. **Těžká dysplazie pro službu vylučuje.**

**Jak udělat snímek:**
1. Pes musí ležet **úplně bez hnutí**, jinak je snímek rozmazaný. Proto se obvykle **sedatuje** (viz *Bolest a sedace*).
2. **Kyčle**: pes leží na zádech, obě zadní nohy natažené dozadu, rovnoběžně vedle sebe, kolena mírně dovnitř.
3. **Lokty**: pes leží na boku, vyšetřovaná přední noha je v lokti ohnutá.
4. Snímkuj **obě strany**.

**Jak snímek číst:**
- **Kyčel**: hlavice stehenní kosti (kulička na jejím konci) má sedět **hluboko v jamce pánve**. Jamka ji má aspoň z poloviny zakrývat.
- **Bez dysplazie**: kulička hezky kulatá a hluboko v jamce.
- **Mírná dysplazie**: kulička trochu vylézá a jamka je mělká.
- **Těžká dysplazie**: kulička je z velké části mimo jamku, zploštělá a kolem jsou kostní výrůstky (artróza).
- **Loket**: kosti mají hladké plochy a pravidelnou mezeru kloubu. Výrůstky nebo nerovnosti znamenají dysplazii.

U **vstupní** prohlídky se RTG dělá **vždy**. U pravidelné jen tehdy, když pes kulhá. Jinak zaklikni **Neprovedeno**.

### Páteř
Prsty přejížděj podél páteře **od krku až k ocasu** a lehce zatlač na každý obratel.
- **V pořádku**: pes nereaguje.
- **Nález**: pes se prohne, ucukne, otočí se nebo zakňučí. Ztuhlý krk otestuješ tak, že psovi nabídneš pamlsek u boku. Zdravý pes otočí hlavu až k boku bez problémů.

### Zátěžový test
Ověřuje, jestli pes **fyzicky vydrží práci**. Dělá se **bez náhubku**, protože pes se ochlazuje dýcháním tlamou.
1. **V klidu** změř tep a dech.
2. Psovod s psem **5–10 minut pracuje**: běh, aportování, skoky přes překážku. U obranných psů i zákus do rukávu.
3. **Hned po skončení** změř tep a dech znovu, pak **po 5 a po 10 minutách**.

Co zakliknout:
- **Zvládl bez obtíží**: pes pracuje s chutí a do 10 minut má zase klidové hodnoty.
- **Zvládl s obtížemi**: pes zpomaluje, chce odpočívat a zotavuje se 10–20 minut.
- **Nezvládl**: pes odmítá pracovat, kulhá, vrávorá nebo zkolabuje, dásně mu zmodrají nebo se zotavuje déle než 20 minut.

**Pozor:** když pes zkolabuje nebo je přehřátý, test **okamžitě ukonči** a ošetři ho (viz *Přehřátí a úpal*). Při teplotě vzduchu nad ~27 °C test nedělej a odlož ho.

## Krok 5 — Laboratoř

### Jak odebrat krev
Krev se nejsnáz bere z žíly na **přední noze** (vepředu, mezi loktem a tlapkou).
1. Psovod drží psa a palcem **přimáčkne žílu u lokte**, aby se naplnila a vystoupila.
2. Místo ostříhej a vydezinfikuj.
3. Jehlu zaveď **podél žíly** šikmo pod kůži a natáhni krev do zkumavek.
4. Po vytažení jehly místo minutu tlač tamponem.

**Moč** zachyť do čisté misky, když pes venku čůrá.

### Co vyšetření ukáže
- **Krevní obraz**: červené krvinky (chudokrevnost), bílé krvinky (infekce, zánět) a krevní destičky (srážení krve).
- **Biochemie**: jak fungují **játra a ledviny** a hladina cukru.
- **Moč**: ledviny, močové cesty, cukr v moči.

Přístroj u každé hodnoty ukáže **referenční rozmezí** a hodnoty mimo něj vyznačí. Když je všechno v rozmezí, zaklikni **V normě**. Když něco vybočuje, zaklikni **Odchylky** a napiš to do poznámky. U vstupní prohlídky se dělá **všechno**. U pravidelné podle tvého uvážení.

## Krok 6 — Prevence torze žaludku (gastropexe)
**Torze žaludku** znamená, že se žaludek v břiše otočí a zaškrtí. Bez operace pes **umírá během hodin**. Nejvíc ohrožená jsou velká plemena s hlubokým hrudníkem: **ovčáci**, dogy a podobně.

**Gastropexe** je malá preventivní operace. Žaludek se přišije ke stěně břicha a už se nemůže otočit.
- **Provedena**: podle dokladů, nebo je vidět jizva na pravé straně břicha za žebry.
- **Doporučena**: velký pes s hlubokým hrudníkem, u kterého ještě provedená nebyla. Psovodovi vysvětli proč. Dá se udělat třeba zároveň s kastrací.
- **Není potřeba**: menší psi s mělkým hrudníkem (např. špringršpaněl).

## Krok 7 — Závěr

### Jak rozhodnout o způsobilosti
- **Způsobilý**: všechno je v pořádku nebo jsou jen drobnosti (zubní kámen, trochu nadváhy). Povinná očkování jsou platná. Na RTG není dysplazie a zátěžový test pes zvládl.
- **Způsobilý s omezením**: pes sloužit může, ale něco ho omezuje. Například:
- **mírná dysplazie** → *Jen lehká zátěž* nebo *Bez zadržení osob*,
- **zlomený špičák** → *Bez zadržení osob*,
- **srdeční šelest bez potíží** → *Bez práce v horku*,
- **první očkování proti vzteklině dnes** → *Po doočkování*.
- **Dočasně nezpůsobilý**: problém se dá vyléčit a pes se pak vrátí. Například chybějící očkování u nemocného psa, zranění, zánět, pozitivní test na srdeční červy nebo zátěžový test nezvládnutý kvůli špatné kondici.
- **Nezpůsobilý**: trvalý problém, se kterým pes sloužit nemůže. Například **těžká dysplazie**, vážné onemocnění srdce nebo opakovaně nezvládnutý zátěžový test.

### Omezení
Zaklikni všechna, která platí. Když žádné, vyber **Bez omezení**.

### Platnost a další prohlídka
- **12 měsíců**: běžný zdravý pes.
- **6 měsíců**: starší pes (nad 8 let) nebo pes s omezením.
- **Do kontroly**: dočasně nezpůsobilý pes. Osvědčení platí jen do příští prohlídky.

**Další prohlídka** je u služebního psa standardně **za 6 měsíců**. Po nemoci nebo doočkování vyber příslušnou možnost.

### Uložení
Po uložení dostane osvědčení číslo **OSV-rok-pořadí**. Vedení oddělení ho může **zveřejnit odkazem** a poslat psovodovi nebo veliteli K9 jednotky.

## Nejčastější chyby
- Vyšetřovat psa **bez psovoda** nebo na něj sahat bez jeho svolení.
- Přejet čtečkou jen krk a prohlásit, že pes **čip nemá**.
- Zapsat **Způsobilý**, i když **chybí povinná vakcína**.
- Dělat RTG **bez sedace**. Snímek je rozmazaný a nedá se podle něj rozhodnout.
- Dělat **zátěžový test v horku** nebo u psa, který už při vyšetření měl horečku.
- Zapomenout zakliknout v **Nálezech**, co přesně bylo špatně.`,
      },
      {
        title: 'Preventivní prohlídky K9',
        content: `Služební psi chodí na prohlídku **dvakrát ročně** a vždy **po zranění nebo nemoci**, než se vrátí do služby.

## Co kontrolujeme
- **Hmotnost a kondice** (pracovní pes má mít viditelný pas a hmatná žebra).
- **Klouby a pohybový aparát** — kyčle a lokty (dysplazie), záda, šlachy. K9 pracují pod velkou zátěží.
- **Tlapky a drápy** — prasklinky, cizí tělesa, popáleniny.
- **Zuby** — zlomené špičáky jsou u služebních psů časté (kousání do rukávu).
- **Oči a uši**.
- **Srdce a plíce** — poslech, při zátěži i EKG.
- **Očkování a antiparazitika** — kontrola termínů.

## Výsledek prohlídky
Zapisuje se do **Veterinární zprávy** s posudkem **způsobilosti ke službě** a datem další kontroly. Kopii dostává psovod a velitel K9 jednotky.`,
      },
    ],
  },
];

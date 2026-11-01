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
        content: `Každý nový služební pes projde před nasazením **vstupní prohlídkou**. Výsledkem je **Osvědčení o zdravotní způsobilosti služebního psa** (záložka *Záznamy* → druh záznamu *Osvědčení…*). Stejné osvědčení se vystavuje i při pravidelné půlroční prohlídce a po zranění.

## Postup
1. **Identifikace** — načti mikročip a zkontroluj, že odpovídá dokladům. Když chybí, psa čipuj. Zapiš plemeno, pohlaví, věk, útvar, specializaci a psovoda.
2. **Očkování a prevence** — zkontroluj očkovací průkaz. Každý K9 musí mít platnou **vzteklinu, kombinovanou vakcínu a leptospirózu**. Co chybí, podej rovnou (*Podáno dnes*). Odčervení, ochrana proti klíšťatům, test na srdeční červy.
3. **Klinické vyšetření** — hmotnost a tělesná kondice (pracovní pes má mít hmatná žebra a viditelný pas), pak systém po systému: oči, uši, zuby, srdce, plíce, kůže, tlapky, břicho, mízní uzliny.
4. **Pohybový aparát** — chůze a postoj, **RTG kyčlí a loktů** (dysplazie je u velkých plemen častá a vylučuje těžkou zátěž), páteř a **zátěžový test** (krátká práce s psovodem — dech a zotavení po námaze).
5. **Laboratoř** — krevní obraz, biochemie, moč (vstupní prohlídka vždy, pravidelná podle potřeby).
6. **Prevence torze žaludku** — u ovčáků a velkých plemen doporuč gastropexi, pokud ještě nebyla.
7. **Závěr** — rozhodni o způsobilosti, případných omezeních, platnosti osvědčení (zpravidla 12 měsíců, po zranění do kontroly) a termínu další prohlídky.

## Kdy pes není způsobilý
- chybí povinné očkování, které nejde podat hned (např. pes je nemocný)
- **těžká dysplazie** kyčlí nebo loktů
- srdeční onemocnění, které omezuje zátěž
- nezvládnutý zátěžový test
- akutní zranění nebo nemoc (pak *dočasně nezpůsobilý* do kontroly)

-# Osvědčení může vedení oddělení zveřejnit odkazem a poslat psovodovi nebo veliteli K9 jednotky.`,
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

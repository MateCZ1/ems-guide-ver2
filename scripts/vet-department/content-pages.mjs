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
        content: `Tahle stránka popisuje, **jak probíhá jeden případ od začátku do konce**. Ať jde o služebního psa, nebo o kočku souseda, postup je pořád stejný. Konkrétní vyšetření a ošetření najdeš na dalších stránkách.

## Koho ošetřujeme
- **Služební psi (K9)** jednotky **SASP**: zranění při zásahu, akutní stavy, vstupní a půlroční prohlídky, posudky způsobilosti ke službě.
- **Domácí mazlíčci** obyvatel Los Santos (psi a kočky): úrazy, nemoci, očkování, čipování, kastrace.

## Kdo co smí dělat
- **Veterinary Assistant**: příjem, fixace zvířete, měření vitálních funkcí, asistence. Léky nepodává.
- **Veterinary Technician**: navíc kanylace, infuze a podávání léků **podle pokynu veterináře**.
- **Veterinarian**: samostatné vyšetření, diagnóza, léčba, zákroky, posudky K9 a zprávy.
- **Senior Veterinarian**: složité případy, operace, zácvik nových členů.

Když si nejsi jistý, jestli na něco máš, **zavolej služebně staršího**. Je to vždycky lepší než chyba.

## Krok 1 — Jak k nám případ přijde
- **Objednávka z webu**: majitel vyplní formulář „Objednání zvířete na veterinu“, psovod „Objednání služebního psa K9 (SASP)“. Najdeš je v oddělení pod *Veřejné formuláře*. Navrhni termín přímo v odpovědi.
- **Zvíře přivezou na příjem**: recepce zavolá službu veteriny.
- **Výjezd ke K9**: zraněný služební pes v terénu. Jedeš jen tehdy, když velitel zásahu potvrdí, že je místo bezpečné.
- **Předání od záchranky**: posádka EMS narazí na zraněné zvíře a zavolá veterinu.

## Krok 2 — Bezpečnost a první pohled (do 1 minuty)
1. Ještě než na zvíře sáhneš, podívej se: **dýchá? krvácí? je při vědomí?**
2. Řekni si o pomoc s fixací: u psa majitel nebo psovod, u kočky ručník.
3. Nasaď **náhubek**, pokud zvíře normálně dýchá (jak, viz *Příjem a bezpečná manipulace*).
4. Rozhodni, jak moc to spěchá (triáž):
   - **akutní**: nedýchá, bezvědomí, silné krvácení, dušnost, křeče, nafouklé břicho, přehřátí. Řeší se **hned**.
   - **naléhavé**: zlomenina, hluboká rána, otrava bez příznaků. Do 30 minut.
   - **stabilní**: kontrola, očkování, drobnosti.

## Krok 3 — Rozhovor s majitelem nebo psovodem
Zeptej se a zapamatuj si odpovědi, budeš je psát do zprávy:
- **Co se stalo a kdy?**
- Je zvíře **očkované, čipované**, bere nějaké **léky**?
- Kdy naposledy **jedlo a pilo**?
- Mohlo **něco spolknout**: drogu, jed, kost, hračku?
- Jak se chová teď oproti normálu?

## Krok 4 — Vyšetření
1. **Vitální funkce**: tep, dech, teplota, sliznice, CRT (viz *Vitální funkce psa a kočky*).
2. **Hmotnost**: zvaž nebo odhadni. Léky se počítají na kilogram.
3. **Prohlídka od hlavy k ocasu**: oči, uši, tlama, krk, hrudník, břicho, končetiny, tlapky, kůže.
4. Podle důvodu návštěvy pokračuj postupem z příslušné stránky (úraz, otrava, přehřátí…).

## Krok 5 — Ošetření
- Léky a dávky spočítá **Kalkulačka dávek** v menu oddělení: vybereš psa nebo kočku, zadáš hmotnost a ukáže mg i ml.
- Lék **vždy řekni nahlas** („butorfanol 0,3 mg/kg, to je 9 mg, 0,9 ml i.v.“) a ať ti ho druhý zkontroluje.

## Krok 6 — Zápis
Každé ošetření zapiš jako **Veterinární zprávu** (*Záznamy* → *Nový záznam*):
- U **jména zvířete** ti systém nabídne zvířata, která už jsou v **kartotéce**, a doplní číslo čipu. Když zvíře nemá čip, pole čipu nech prázdné.
- Přišel-li případ přes formulář z webu, otevři odpověď a klikni **Založit z žádosti záznam**: jméno, majitel a čip se předvyplní.
- Skoro všechno se jen odklikává. Do poznámky piš jen to, co v nabídce není.

## Krok 7 — Propuštění a kontrola
1. Vysvětli majiteli nebo psovodovi, **co jste dělali** a **co má dělat doma** (to samé zaklikneš v *Doporučení*).
2. Domluv **kontrolu** (pole *Kontrola*).
3. U služebního psa vždy rozhodni o **způsobilosti ke službě** (viz *Spolupráce s K9 jednotkami*).

> Bezpečnost má přednost: vyděšené nebo zraněné zvíře kousne i svého majitele. Nejdřív fixace, pak vyšetření.`,
      },
      {
        title: 'Spolupráce s K9 jednotkami',
        content: `Služební pes je **plnohodnotný člen týmu SASP**. Jeho psovod ho zná nejlíp, takže s ním vždy spolupracuj. Tahle stránka je postup pro každý kontakt se služebním psem. Vstupní a půlroční prohlídky mají vlastní stránky v sekci *Prevence a běžná péče*.

## Krok 1 — Pozdrav psovoda, ne psa
1. Představ se psovodovi a zeptej se, **jak je na tom pes s cizími lidmi**.
2. Na psa nesahej, dokud to psovod nepotvrdí. Služební psi jsou cvičení **kousat na povel** a reagují na rychlé pohyby u psovoda.
3. Psovod drží psa **na krátkém vodítku u hlavy** po celou dobu ošetření.

## Krok 2 — Rozhovor s psovodem
Projdi s ním tyhle otázky:
- **Co se stalo, kdy a kde?** (zásah, výcvik, kotec)
- Jak se pes **choval před a po** události?
- **Mohl se dostat k droze, výbušnině nebo chemikálii?** (prohledávání vozidla, bytu)
- Co dostal: **léky, vodu, jídlo**? Kdy naposledy žral?
- Kdy byl na poslední **prohlídce** a má platné **osvědčení**? Ověříš v *Záznamy* → *Kartotéka* podle čipu.

## Krok 3 — Ošetření s psovodem
- Psovod **drží hlavu**, ty pracuješ na těle. Náhubek nasaď vždy, když pes normálně dýchá.
- Každý krok **oznam** („teď sáhnu na zadní nohu“). Psovod psa uklidní dřív, než se lekne.
- **Bez psovoda** služebního psa ošetřuješ jen tehdy, když jde o záchranu života (psovod je zraněný). Pak vždy s náhubkem a dvěma lidmi.

## Krok 4 — Výjezd na místo zásahu
1. **Čekej na pokyn velitele zásahu**, že je místo bezpečné. Nikdy nevstupuj do prostoru, kde se ještě střílí nebo hledá pachatel.
2. Psa ošetři **za krytem**, nejlépe přímo u vozu K9.
3. Postupuj podle stránky *Střelná a bodná poranění (K9)* nebo *Otravy a kontakt s drogami*.
4. Převoz: pes leží **na boku** na nosítkách nebo dece, psovod jede s ním.

## Krok 5 — Posudek způsobilosti ke službě
Po každém ošetření služebního psa rozhoduješ, **jestli se smí vrátit do služby**. Ve Veterinární zprávě je to pole *Způsobilost ke službě (K9)*:
- **Způsobilý**: drobnost, pes může hned pracovat.
- **Dočasně nezpůsobilý**: potřebuje léčbu nebo klid. Vždy domluv **kontrolu** a do doporučení zaklikni *Dočasně mimo službu*.
- **Nezpůsobilý**: trvalý problém (těžké poranění kloubu, nezvládnutelná bolest). Doporučení k vyřazení ze služby.

Než se dočasně nezpůsobilý pes vrátí do služby, udělej mu **prohlídku po zranění** a vystav nové **osvědčení** (viz *Preventivní prohlídky K9*).

## Krok 6 — Předání
1. Vysvětli psovodovi, co pes dostal a jak o něj pečovat.
2. Zprávu může vedení oddělení **zveřejnit odkazem** a poslat psovodovi nebo veliteli K9.

## Co psovodům doporučujeme mít ve voze
- náhubek a vodítko navíc
- obvazy, elastické obinadlo, hemostatický obvaz
- fyziologický roztok na výplach očí a ran
- **naloxon** pro případ kontaktu s opioidy (podle instruktáže veterináře)
- chladicí podložku nebo vodu na chlazení
- nosítka nebo deku na přenos psa`,
      },
    ],
  },
  {
    title: 'Vyšetření a postupy',
    content: 'Jak bezpečně přijmout zvíře, změřit vitální funkce, zhodnotit bolest a postupovat při vyšetření.',
    pages: [
      {
        title: 'Příjem a bezpečná manipulace',
        content: `Tohle je **první, co uděláš s každým zvířetem**, které k nám přijde. Cílem je, aby nikdo nebyl pokousaný a aby se zvíře stresem nezhoršilo.

## Krok 1 — Odhadni náladu zvířete (ještě bez dotyku)
Podívej se na zvíře z dálky a hledej varovné signály:
- **pes**: ztuhlý, upřený pohled, vrčení, ohrnutý pysk, ocas mezi nohama nebo naopak ztuhle nahoře, chlupy na hřbetě zježené;
- **kočka**: přitažené uši, rozšířené zornice, syčení, švihání ocasem, schovává se.

Bolest a strach **znamenají kousnutí**. I nejhodnější pes v bolesti kousne.

## Krok 2 — Přiblížení
1. Jdi **klidně a z boku**, ne zepředu přes hlavu. Nedívej se zvířeti upřeně do očí.
2. Mluv tiše a klidně. Nech psa očichat hřbet tvé ruky.
3. První dotek je na **rameni nebo hrudníku**, ne na hlavě.

## Krok 3 — Náhubek (pes)
**Kdy ano:** vždy, když pes normálně dýchá, a zvlášť před bolestivým vyšetřením.
**Kdy ne:** dušnost, zvracení, přehřátí, poranění hlavy nebo tlamy, bezvědomí.

Jak nasadit košíkový náhubek:
1. Ať majitel drží psa za obojek ze strany.
2. Přistup zezadu nebo z boku, náhubek drž za řemínek.
3. Jedním plynulým pohybem ho nasuň na tlamu a řemínek zapni **za ušima**.
4. Pod řemínek se musí vejít dva prsty.

Když náhubek není, poslouží **obinadlo**: smyčka přes tlamu, uzel nahoře, pak dole, konce za uši a zavázat na mašli. U dušného psa nikdy.

## Krok 4 — Fixace kočky („burrito“)
1. Rozlož ručník na stůl.
2. Kočku polož doprostřed, hlava čouhá ven.
3. Zabal jednu stranu přes tělo, pak druhou. Tlapky jsou uvnitř.
4. Pro vyšetření jedné nohy ji vytáhneš ven, zbytek zůstane zabalený.

## Krok 5 — Přenos
- **Malé zvíře**: v přepravce nebo v náručí. Jedna ruka pod hrudník, druhá pod pánev.
- **Velký pes**: na nosítkách nebo na dece, kterou drží 2–4 lidé za rohy.
- **Podezření na poranění páteře** (pád, srážka autem): na pevné desce, zvíře se nesmí prohýbat.

## Krok 6 — Rychlá triáž
1. **Akutní (hned)**: nedýchá, bezvědomí, masivní krvácení, dušnost, křeče, nafouklé břicho u velkého psa, přehřátí.
2. **Naléhavé (do 30 minut)**: zlomeniny, hluboké rány, otrava bez příznaků, opakované zvracení.
3. **Stabilní**: drobná poranění, kontroly, preventivní péče.

## Krok 7 — Primární vyšetření ABCDE
Jdi písmeno po písmenu a nic nepřeskakuj. Když najdeš problém, **vyřeš ho hned**, pak pokračuj.
- **A — dýchací cesty**: otevři tlamu (u psa s náhubkem až po sundání). Je v ní cizí těleso, krev, zvratky? Vytáhni je.
- **B — dýchání**: počítej dechy, poslouchej zvuky, podívej se na barvu dásní. Dušné zvíře dostane **kyslík** maskou nebo hadičkou před nos.
- **C — oběh**: tep na stehenní tepně, **CRT** na dásni, krvácení. Krvácí-li, tlač na ránu.
- **D — vědomí**: reaguje na oslovení? na dotyk? Stejně velké zornice?
- **E — celkové vyšetření**: celé tělo, tlapky, břicho, teplota.

Jak se měří tep, dech, CRT a teplota, najdeš na stránce *Vitální funkce psa a kočky*.

## Co zakliknout ve zprávě
Část *Stav zvířete*: vědomí, dýchání, sliznice, CRT, bolest, teplota, frekvence. Pod *Provedeno* zaklikni **Náhubek / fixace**.

## Nejčastější chyby
- Sahat na psa zepředu přes hlavu.
- Nasadit náhubek dušnému nebo zvracejícímu zvířeti.
- Vyšetřovat dřív, než je zvíře bezpečně zafixované.
- Přeskočit ABCDE u zvířete, které „vypadá v pohodě“.`,
      },
      {
        title: 'Vitální funkce psa a kočky',
        content: `Vitální funkce měříš **u každého zvířete, vždy na začátku** a u vážných stavů **každých 5–15 minut znovu**. Změna v čase je důležitější než jedno číslo.

## Krok 1 — Dechová frekvence (bez dotyku)
1. Dívej se na hrudník nebo bok zvířete, které **leží nebo stojí v klidu** (ne když čichá nebo funí).
2. Jeden nádech + výdech = **1 dech**.
3. Počítej **15 sekund** a vynásob čtyřmi.
4. Všimni si i **úsilí**: zapojuje břicho? Natahuje krk? Dýchá kočka s otevřenou tlamou?

## Krok 2 — Tep (puls)
1. Zvíře stojí nebo leží na boku.
2. Prsty (ne palec) přilož na **vnitřní stranu stehna nahoře u třísla**. Tam je stehenní tepna.
3. Počítej **15 sekund** a vynásob čtyřmi.
4. Je puls **silný a pravidelný**? Slabý nebo nepravidelný puls je varování.
5. U malých zvířat a koček je jistější poslech **fonendoskopem** vlevo na hrudníku za loktem.

## Krok 3 — Sliznice a CRT
1. Zvedni pysk a podívej se na **dáseň nad špičákem**.
2. **Barva**: má být růžová a vlhká.
3. **CRT** (doba návratu kapilárního plnění): přitlač bříško prstu na dáseň, až zbělá, a pusť. Počítej, za jak dlouho se vrátí růžová barva. **Pod 2 sekundy** je v pořádku.
4. U psa s tmavými dásněmi použij vnitřní stranu **dolního víčka**.

## Krok 4 — Teplota
1. Teploměr potři gelem nebo vazelínou.
2. Pomocník drží zvíře u hlavy, ty jemně zvedneš ocas.
3. Teploměr zasuň **do konečníku** asi 2 cm (u kočky 1 cm), lehce šikmo ke stěně.
4. Počkej na pípnutí, vytáhni, odečti a teploměr vydezinfikuj.

## Krok 5 — Hmotnost
Zvaž zvíře. Velkého psa zvážíš s člověkem v náručí a odečteš hmotnost člověka. Když to nejde vůbec, **odhadni** a do zprávy napiš, že je to odhad. Všechny léky a infuze se dávkují **na kilogram**.

## Normální hodnoty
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

## Krok 6 — Vyhodnoť, co jsi naměřil
- **Bledé nebo bílé sliznice**: šok, krvácení, chudokrevnost. Hledej krvácení, připrav infuzi.
- **Cihlově červené sliznice**: přehřátí, otrava, sepse.
- **Modré nebo fialové sliznice (cyanóza)**: nedostatek kyslíku. **Hned kyslík.**
- **Žluté sliznice**: onemocnění jater nebo rozpad krvinek.
- **CRT nad 2 s + rychlý slabý tep + studené tlapky**: **šok**. Volej veterináře, kanylace a infuze.
- **Kočka s otevřenou tlamou** při dýchání je vždy vážný stav.
- **Teplota nad 41 °C**: úpal, akutní stav. **Pod 37 °C**: podchlazení nebo šok, zahřívej.

## Co zakliknout ve zprávě
V části *Stav zvířete* vyber u každé hodnoty odpovídající dlaždici: dýchání, sliznice, CRT, teplota, srdeční a dechová frekvence.`,
      },
      {
        title: 'Bolest a sedace',
        content: `Bolest **léčíme vždy**. Neléčená bolest zhoršuje šok, zpomaluje hojení a ze zvířete dělá nebezpečného pacienta. Léky podává **Technician nebo veterinář**, Assistant pomáhá s fixací a sledováním.

## Krok 1 — Posuď bolest
Nejdřív se dívej, pak sahej.
- **Pes**: kňučí, vrčí při dotyku, chrání si část těla, kulhá, je shrbený, rychle dýchá, je neklidný nebo naopak apatický.
- **Kočka**: schovává se, má přimhouřené oči a přitažené uši, nežere, nečistí se, syčí při dotyku.

Pak jemně prohmatej bolestivé místo a sleduj reakci. Do zprávy zaklikni stupeň: **Žádná / Mírná / Střední / Silná**.

-# Zkušenější kolegové používají stupnice Glasgow (pes) a Feline Grimace Scale (kočka): hodnotí výraz obličeje, držení těla a reakci na dotyk.

## Krok 2 — Vyber lék
- **Mírná až střední bolest**: **butorfanol**.
- **Silná bolest u psa** (zlomenina, střelné poranění): **metadon**.
- **Kočka**: **buprenorfin** (lze i do tlamy na sliznici).
- **Protizánětlivý lék** (meloxikam) jen u zvířete, které je **hydratované, není v šoku, nekrvácí** a nemá nemocné ledviny. Kočkám jen po rozhodnutí veterináře.

**Nikdy nepodávej lidské léky proti bolesti!** **Paracetamol je pro kočky smrtelný**, ibuprofen a diklofenak jsou nebezpečné pro psy i kočky.

## Krok 3 — Spočítej dávku
1. Zvaž zvíře (nebo vezmi hmotnost ze zprávy).
2. Otevři **Kalkulačku dávek** v menu oddělení, vyber psa nebo kočku a zadej hmotnost.
3. U léku uvidíš dávku v mg a **kolik ml natáhnout**.
4. Řekni dávku nahlas a ať ji druhý zkontroluje.

## Krok 4 — Podej lék
- **Do žíly (i.v.)**: do zavedené kanyly, pomalu (asi 30 sekund), pak propláchni 2–3 ml fyziologického roztoku.
- **Do svalu (i.m.)**: do **zadní strany stehna** (velký sval mezi kolenem a pánví). Vpich kolmo, lehce povytáhni píst (nesmí se objevit krev), pak vstříkni.
- **Pod kůži (s.c.)**: kůže mezi lopatkami do „stanu“, vpich do spodní části.

## Krok 5 — Zkontroluj účinek
Po **15–20 minutách** znovu posuď bolest. Když pořád bolí, řekni veterináři. Může přidat dávku nebo změnit lék.

## Sedace krok za krokem
Sedace zvíře uklidní nebo uspí, aby šlo ošetřit ránu nebo udělat RTG. **Jen u stabilního zvířete** a vždy **na pokyn veterináře**.
1. **Před sedací**: změř vitální funkce, zvaž zvíře, zeptej se, kdy jedlo (ideálně nejíst 6 hodin předem). Připrav kyslík.
2. **Podání**: obvykle dexmedetomidin (s butorfanolem) do svalu nebo do žíly. Dávka viz kalkulačka.
3. **Počkej 10–15 minut** v klidu a potichu. Zvíře si lehne a usne.
4. **Během sedace každých 5 minut**: dech, tep, barva dásní, teplota. Sedované zvíře **chladne**, přikryj ho dekou.
5. **Varovné signály**: dech pod 6/min, modré dásně, tep velkého psa pod 40/min. Hned řekni veterináři.
6. **Probouzení**: zvíře leží na boku v teple a klidu, dokud samo nezvedne hlavu a neudrží se na nohou. Nenech ho bez dozoru.

## Co zakliknout ve zprávě
*Provedeno*: **Analgezie** a případně **Sedace**. *Podané léky*: konkrétní lék.

## Nejčastější chyby
- Nechat zvíře bolet, protože „vydrží“.
- Podat lidský lék proti bolesti.
- Sedovat zvíře v šoku nebo s dušností.
- Nechat sedované zvíře bez dozoru.`,
      },
    ],
  },
  {
    title: 'Úrazy a akutní stavy',
    content: 'Nejčastější akutní stavy u služebních psů i domácích mazlíčků — jak je poznat a co dělat.',
    pages: [
      {
        title: 'KPR u psa a kočky',
        content: `Zvíře **nedýchá a nereaguje** → okamžitě začni KPR. Pulz hledej nejvýš **10 sekund**. Když si nejsi jistý, začni stlačovat. Zbytečná KPR uškodí méně než pozdní.

## Krok 1 — Ověř a zavolej pomoc
1. Oslov zvíře a zatřes s ním. Reaguje?
2. Dívej se na hrudník **10 sekund**. Dýchá?
3. Nahlas zavolej: **„KPR!“** Potřebuješ aspoň dva lidi, ideálně tři.

## Krok 2 — Polož zvíře
Na **pravý bok** (levým bokem nahoru) na pevnou podložku nebo na zem.

## Krok 3 — Stlačuj hrudník
1. **Kam dát ruce**:
   - velký pes s kulatým hrudníkem: na **nejširší místo hrudníku**;
   - pes s úzkým hlubokým hrudníkem (ovčák, chrt): **přímo nad srdce**, to je místo, kam dosáhne ohnutý loket;
   - kočka a malý pes: obejmi hrudník jednou rukou a stlačuj palcem a prsty **nad srdcem**;
   - buldoci a plochý hrudník: na zádech, ruce nad hrudní kostí.
2. **Jak**: ruce na sobě, propnuté lokty, tlačíš celou vahou těla.
3. **Rychlost**: **100–120 za minutu** (do rytmu písně „Stayin' Alive“).
4. **Hloubka**: o **třetinu až polovinu** šířky hrudníku.
5. Po každém stlačení nech hrudník **úplně vrátit**.

## Krok 4 — Dýchej za zvíře
- **S intubací** (veterinář nebo Technician zavede rourku do průdušnice): **10 dechů za minutu** ambuvakem, stlačování bez přestávky.
- **Bez intubace**: zavři zvířeti tlamu rukou a foukej **do nosu**. Poměr **30 stlačení : 2 vdechy**. Vdech má zvednout hrudník.

## Krok 5 — Cykly po 2 minutách
1. Každé **2 minuty** krátce přestaň (nejvýš 10 s): zkontroluj rytmus na monitoru a pulz.
2. **Vystřídej toho, kdo stlačuje.** Po dvou minutách už nikdo nestlačuje dost silně.
3. Pokračuj dalším cyklem.

## Krok 6 — Léky (podává Technician nebo veterinář)
- Zaveď kanylu do žíly na přední noze. Když nejde, podává se lék **do rourky v průdušnici** (dvojnásobná dávka).
- **Adrenalin 0,01 mg/kg i.v.** každý **druhý cyklus** (asi každé 3–5 minut).
- **Atropin 0,04 mg/kg i.v.** při velmi pomalém rytmu.
- Přesné ml pro konkrétní hmotnost ukáže **Kalkulačka dávek**.
- **Defibrilace** jen při fibrilaci komor na monitoru, rozhoduje veterinář.

## Krok 7 — Kdy přestat
- **Obnoví se oběh**: zvíře začne samo dýchat, nahmatáš pulz. Pokračuj krokem 8.
- Po **20 minutách** bez obnovení oběhu je naděje velmi malá. O ukončení **rozhoduje veterinář** a vysvětlí to majiteli nebo psovodovi.

## Krok 8 — Po obnovení oběhu
1. Kyslík a sledování dechu, tepu a dásní každých 5 minut.
2. Teplota: přehřáté zvíře chlaď, podchlazené zahřívej.
3. Infuze podle pokynu veterináře.
4. Zvíře zůstává **hospitalizované** pod dozorem. Zástava se může vrátit.

## Co zakliknout ve zprávě
*Provedeno*: **KPR** (a Kanylace, Kyslík). *Podané léky*: Adrenalin / Atropin. Do poznámky čas začátku a konce KPR a počet cyklů.

## Nejčastější chyby
- Dlouho hledat pulz místo stlačování.
- Stlačovat moc pomalu nebo moc mělce.
- Dlouhé přestávky mezi cykly.
- Nestřídat se.`,
      },
      {
        title: 'Střelná a bodná poranění (K9)',
        content: `Služební pes může být zraněný při zadržení pachatele: střelou, nožem nebo pádem. Postupuj **přesně v tomhle pořadí**, krvácení zabíjí nejrychleji.

## Část 1: na místě zásahu

## Krok 1 — Bezpečnost
1. Čekej, až **velitel zásahu** potvrdí, že je místo bezpečné.
2. Psa ošetřuj **za krytem**.
3. Rukavice. Krev může být i pachatelova.

## Krok 2 — Fixace
1. Psovod drží hlavu psa.
2. **Náhubek**, pokud pes normálně dýchá a nemá zranění hlavy. I nejhodnější pes v bolesti kousne.

## Krok 3 — Zastav masivní krvácení
1. **Tlak přímo na ránu**: složený obvaz a dlaň, tlač **3–5 minut** bez přestávky a nekontroluj pod ním.
2. Když prosakuje, **přidej další obvaz navrch**. Spodní nesundávej.
3. **Hemostatický obvaz** (obvaz napuštěný látkou na srážení krve) natlač **do hluboké rány** a drž.
4. **Turniket** jen na **končetině** při život ohrožujícím krvácení, které tlak nezastaví. Nad ránou, utáhnout, až krvácení přestane. **Zapiš čas!**

## Krok 4 — Rána na hrudníku
1. Rána, která „syčí“ nebo bublá, nasává vzduch do hrudníku.
2. Přelep ji **neprodyšně**: kus fólie nebo obal od obvazu přes ránu a přelepit ze tří stran.
3. Sleduj dýchání. **Zhoršující se dušnost** znamená podezření na pneumotorax (vzduch v hrudníku). Hlas to a spěchej.

## Krok 5 — Rána na břiše
1. Vyhřezlé orgány **nikdy netlač zpět**.
2. Překryj je **vlhkým sterilním obvazem** (fyziologický roztok).
3. Pes nesmí ránu olizovat.

## Krok 6 — Převoz
Pes leží **na boku** na nosítkách, zraněnou stranou **dolů** (u hrudníku). Psovod jede s ním. Do nemocnice zavolej předem, ať se připraví sál.

## Část 2: na oddělení

## Krok 7 — ABCDE a kanylace
1. Projdi **ABCDE** (viz *Příjem a bezpečná manipulace*).
2. Kanyla do žíly na **přední noze** (vepředu pod loktem): pomocník přimáčkne žílu u lokte, oholíš, vydezinfikuješ, zavedeš kanylu a přelepíš.

## Krok 8 — Šok a bolest
1. **Šoková infuze**: krystaloid **15–20 ml/kg během 15 minut**, pak znovu změř tep, dásně a CRT. Podle stavu zopakuj.
2. **Bolest**: metadon nebo butorfanol. Dávky a ml spočítá kalkulačka.
3. Při velkém krvácení **kyselina tranexamová** (podle veterináře).

## Krok 9 — Rentgen
Hledáš **projektil**, **zlomeniny** a **vzduch v hrudníku**. Snímek ve dvou projekcích (z boku a shora). Pes musí ležet klidně, často je potřeba sedace.

## Krok 10 — Ošetření rány
1. Okolí rány **oholit** (ránu předtím zakryj vlhkým obvazem, aby do ní nepadaly chlupy).
2. **Vypláchnout** velkým množstvím fyziologického roztoku (stříkačkou, pod tlakem).
3. Odstranit nečistoty a odumřelou tkáň (veterinář).
4. Podle rány **šít** nebo nechat otevřenou s obvazem.
5. **Antibiotika**: cefazolin i.v. u každé střelné a bodné rány.
6. Průnik do břicha nebo hrudníku znamená **operaci**.

## Krok 11 — Posudek a zpráva
- Zaklikni ve zprávě:
  - *Důvod*: **Střelné / bodné poranění**;
  - *Okolnosti*: **Při policejním zásahu**;
  - *Diagnóza*;
  - *Provedeno*;
  - *Podané léky*.
- *Způsobilost ke službě*: téměř vždy **Dočasně nezpůsobilý**. Před návratem prohlídka **Po zranění** a nové osvědčení.

## Nejčastější chyby
- Ošetřovat psa v nezajištěném prostoru.
- Sundávat prosáklé obvazy a kontrolovat ránu.
- Zapomenout zapsat čas přiložení turniketu.
- Zatlačit vyhřezlé střevo zpátky.`,
      },
      {
        title: 'Zlomeniny a poranění končetin',
        content: `Zlomenina je bolestivá a zvíře v bolesti kouše. Postupuj tak, abys **končetinou hýbal co nejméně**.

## Krok 1 — Poznej zlomeninu
Na zlomeninu ukazuje:
- zvíře **nedošlapuje** na nohu nebo silně kulhá;
- **otok**, **deformace** (noha je „křivá“ nebo kratší);
- **nepřirozená pohyblivost** v místě, kde žádný kloub není;
- bolest při doteku;
- u **otevřené zlomeniny** je vidět rána a někdy i kost.

## Krok 2 — Nejdřív bolest a fixace
1. **Náhubek** (pokud zvíře normálně dýchá).
2. **Lék proti bolesti ještě před manipulací**: metadon nebo butorfanol, podle kalkulačky. Počkej 10–15 minut.
3. Zkontroluj **ABCDE**. Zvíře po pádu nebo nehodě může mít i vnitřní zranění, a ta jsou důležitější.

## Krok 3 — Ošetři ránu (otevřená zlomenina)
1. Ránu **nečisti** v terénu.
2. Překryj ji **sterilním vlhkým obvazem**.
3. Kost **netlač zpátky**.

## Krok 4 — Znehybni končetinu
- **Zlomenina pod loktem nebo kolenem**: dlaha musí sahat přes **kloub nad i pod** zlomeninou.
  1. Pomocník drží nohu v klidu, v poloze, v jaké je.
  2. Kolem nohy obal vatu.
  3. Přilož dlahu (tvrdý karton, srolovaný časopis, kovová dlaha).
  4. Připevni ji obinadlem, ne moc pevně. Prsty musí zůstat teplé.
- **Zlomenina nad loktem nebo kolenem** (stehno, rameno, pánev): dlaha nedrží, **nepřikládej ji**. Zvíře přenášej **celé na nosítkách**, zraněnou stranou nahoru.

## Krok 5 — Rentgen
1. Vždy **dvě projekce**: z boku a zepředu nebo shora.
2. Zvíře musí ležet bez hnutí, obvykle v **sedaci**.
3. Na snímku hledáš, kde je kost přerušená a jestli úlomky drží u sebe.

## Krok 6 — Definitivní ošetření
- **Jednoduchá zlomenina pod loktem nebo kolenem**: dlaha a **obvaz podle Roberta Jonese**:
  1. silná vrstva vaty kolem celé nohy;
  2. pevně přetáhnout obinadlem;
  3. navrch samolepicí obinadlo.
  Prsty nechej vidět.
- **Složitá zlomenina, zlomenina stehna nebo kloubu**: **operace** (veterinář).
- **Otevřená zlomenina**: vždy **antibiotika** (cefazolin).

## Krok 7 — Péče po ošetření
1. **Kontroluj prsty** pod obvazem: teplé, neoteklé. Studené nebo oteklé prsty znamenají, že obvaz je moc těsný. Hned povolit.
2. Obvaz musí být **suchý**. Mokrý se vyměňuje.
3. **Klid**: krátké procházky na vodítku, žádné skákání, 6–8 týdnů.
4. **Kontrola** za týden, kontrolní RTG za 4–6 týdnů.

## Poranění tlapek (časté u K9)
1. Prohlédni polštářky a prostor mezi prsty: sklo, trny, popáleniny z horkého asfaltu, chemikálie.
2. **Vypláchni** fyziologickým roztokem.
3. Vytáhni cizí tělesa pinzetou.
4. **Popáleninu** chlaď 10 minut vlažnou vodou.
5. Obvaz a **ochranná botička**. Služební pes je do zhojení mimo službu.

## Co zakliknout ve zprávě
*Důvod*: Úraz / Kulhání. *Nálezy*: Zlomenina / Poranění tlapky. *Provedeno*: Analgezie, Rentgen, Dlaha / obvaz. *Doporučení*: Omezit pohyb na 2 týdny, Ochranný límec. U K9 *Způsobilost*: **Dočasně nezpůsobilý**.

## Nejčastější chyby
- Manipulovat s nohou bez léku proti bolesti.
- Přikládat dlahu na stehno nebo rameno.
- Moc utažený obvaz.
- Zapomenout na vnitřní zranění u zvířete po pádu nebo nehodě.`,
      },
      {
        title: 'Přehřátí a úpal',
        content: `Psi se potí jen přes tlapky a chladí se hlavně dýcháním. **Úpal hrozí služebnímu psovi při zásahu v horku a každému psovi zavřenému v autě.** Je to **akutní stav**, každá minuta rozhoduje.

## Krok 1 — Poznej přehřátí
- silné zrychlené dýchání, vyplazený jazyk, hodně slin;
- **cihlově červené dásně**, později bledé nebo modré;
- slabost, potácení, zvracení, průjem (i s krví), křeče, bezvědomí;
- **teplota nad 41 °C**.

## Krok 2 — Hned ze slunce
Přenes psa **do stínu nebo do klimatizované místnosti či vozu**. Náhubek **nenasazuj**, pes se chladí dýcháním tlamou.

## Krok 3 — Změř teplotu
Rektálním teploměrem (viz *Vitální funkce*). Zapiš si čas a hodnotu.

## Krok 4 — Chlaď vlažnou vodou
1. Namoč srst **vlažnou** vodou, ne ledovou! Ledová voda stáhne cévy v kůži a teplo zůstane uvnitř.
2. Nejvíc vody dej na **břicho, třísla, podpaží a tlapky**.
3. Ovívej psa nebo pusť větrák. Odpařování chladí nejvíc.
4. Mokrý ručník na psa **nenechávej ležet**, pod ním se teplo drží.

## Krok 5 — Měř každých 5 minut
Teplotu měř každých 5 minut a zapisuj ji.

## Krok 6 — Při 39,4 °C chlazení ZASTAV
Jakmile teplota klesne na **39,4 °C**, přestaň chladit a psa osuš. Teplota klesá ještě chvíli sama a jinak by se pes podchladil.

## Krok 7 — Voda
Pes při vědomí smí **malé množství vody**. Nabídni ji v misce, **nenalévej mu ji do tlamy**.

## Krok 8 — Na oddělení
1. **Kyslík**.
2. **Kanylace a infuze** (podle veterináře).
3. Léčba křečí, pokud jsou (diazepam nebo midazolam).
4. Krevní testy: srážlivost, ledviny, cukr.
5. Pes zůstává **na pozorování nejméně 24 hodin**. Úpal poškodí ledviny a srážení krve a potíže přijdou až druhý den.

## Prevence (řekni psovodovi nebo majiteli)
- Psa **nikdy nenechávej v autě**, ani „na chvilku“ a ani se staženým oknem.
- V horku krátké zásahy, stín, voda, chladicí podložka.

## Co zakliknout ve zprávě
*Důvod*: **Přehřátí**. *Okolnosti*: Zavřený v autě / Při policejním zásahu. *Teplota*: Nad 41 °C. *Provedeno*: **Chlazení**, Kyslík, Infuze. *Diagnóza*: **Úpal**. *Výsledek*: Hospitalizace.

## Nejčastější chyby
- Chladit ledovou vodou nebo ledem.
- Chladit dál pod 39,4 °C.
- Pustit psa po zchlazení hned domů.`,
      },
      {
        title: 'Otravy a kontakt s drogami',
        content: `U otravy rozhoduje **co, kolik a kdy**. Ptej se dřív, než začneš léčit.

## Krok 1 — Zjisti, co se stalo
- **Co** zvíře snědlo, olízlo nebo vdechlo? Ať majitel přinese **obal**.
- **Kolik** (počet tablet, kousek čokolády, celá tabulka)?
- **Kdy**? Před 30 minutami a před 5 hodinami se léčí úplně jinak.
- Jak se zvíře chová teď?

## Krok 2 — Vitální funkce a ABCDE
Změř tep, dech, teplotu, dásně a vědomí. **Křeče, bezvědomí nebo dušnost mají přednost** před vším ostatním.

## Kontakt K9 s drogami (opioidy, fentanyl)
Služební pes může drogu vdechnout nebo olíznout při prohledávání.

**Příznaky**: útlum, potácení, **zpomalené dýchání**, pomalé srdce, **malé zornice**, bezvědomí.

**Postup**:
1. **Vlastní bezpečnost**: rukavice. Na prášek na srsti nesahej holou rukou.
2. Dýchá pes? Když ne, dýchej za něj (viz *KPR*).
3. **Naloxon**:
   - **0,04 mg/kg do svalu nebo do žíly**;
   - nebo **4 mg do nosu** (sprej, polovinu do každé nosní dírky).
4. Účinek přijde **do 2–5 minut**: pes se probírá a dýchá líp.
5. Naloxon účinkuje **kratší dobu než droga**. Když se pes znovu utlumí, **dávku zopakuj**.
6. Psa **umyj** vodou a šamponem, aby drogu neolízal znovu.
7. Pozorování nejméně **12 hodin**.

## Krok 3 — Rozhodni, jestli vyvolat zvracení
Zvracení vyvoláš **jen když platí všechno**:
- zvíře je **při vědomí** a nemá křeče;
- od pozření uběhly nejvýš **1–2 hodiny**;
- nejde o **žíravinu** (čisticí prostředky), **ropnou látku** (benzín, olej) ani **ostrý předmět**.

Když něco z toho neplatí, zvracení **nevyvoláváš**.

## Krok 4 — Vyvolání zvracení
1. **Pes**: apomorfin 0,03 mg/kg i.v. (nebo 0,04 mg/kg i.m.). Zvrací do 5–10 minut.
2. **Kočka**: dexmedetomidin 7 µg/kg i.m. (apomorfin u koček nefunguje).
3. Zvratky **zachyť a prohlédni**: kolik toho vyšlo?
4. Pak podle jedu **aktivní uhlí** (váže zbytek jedu ve střevě).

## Krok 5 — Léčba podle jedu
- **Čokoláda** (hlavně hořká): neklid, zvracení, bušení srdce, křeče. Zvracení, uhlí, infuze, sledování srdce.
- **Xylitol** (žvýkačky, sladidla): prudký pokles cukru a selhání jater u psů. Měř **cukr** v krvi, glukóza do infuze.
- **Hrozny a rozinky**: selhání ledvin u psů. Zvracení, uhlí, infuze 48 hodin.
- **Jed na hlodavce**: krvácení přijde **až za několik dní**. Protilátka **vitamin K1** 3–4 týdny.
- **Nemrznoucí směs** (etylenglykol): selhání ledvin. Rychle k veterináři, protilátka.
- **Paracetamol u koček**: smrtelný i v malé dávce. Hnědé dásně, otok hlavy.
- **Permetrin u koček** (kapky proti klíšťatům pro psy): třes a křeče. Umýt, léčba křečí.
- **Lilie u koček**: i pyl a voda z vázy způsobí selhání ledvin.

## Co zakliknout ve zprávě
*Důvod*: **Otrava / kontakt s drogou**. *Okolnosti*: Pozření neznámé látky. *Provedeno*: Vyvolání zvracení, Aktivní uhlí, Infuze. *Podané léky*: Naloxon / Apomorfin / Vitamin K1. *Diagnóza*: Otrava / Intoxikace opioidy. Do poznámky **co, kolik a kdy**.

## Nejčastější chyby
- Vyvolat zvracení u zvířete v bezvědomí nebo po žíravině.
- Pustit psa po naloxonu hned domů.
- Sahat holou rukou na prášek na srsti služebního psa.`,
      },
      {
        title: 'Torze žaludku (GDV)',
        content: `**Život ohrožující stav, hlavně u velkých psů s hlubokým hrudníkem**: německý ovčák, belgický ovčák (malinois), dogy, rotvajleři. Tedy i u mnoha **služebních psů**. Žaludek se naplní plynem a **otočí se kolem své osy**. Zaškrtí se přívod krve a nastává šok. Bez operace pes umírá během hodin.

## Krok 1 — Poznej torzi
- **nafouklé, bubnovité břicho** (poklepeš na něj a zní jako buben);
- pes se **marně snaží zvracet**: dáví se, ale nic nevyjde, hodně slintá;
- je neklidný, nemůže si lehnout, ohlíží se na břicho;
- rychle dýchá, má bledé dásně a rychlý slabý pulz, to je začínající šok.

Často se to stane **po jídle a následném běhání nebo výcviku**.

## Krok 2 — Okamžitě na oddělení
1. Je-li pes jinde, **hned převoz**. Nečekej, jestli se to zlepší.
2. Zavolej předem: „velký pes, podezření na torzi žaludku“. Veterinář připraví sál.

## Krok 3 — Stabilizace (prvních 15 minut)
1. **Dvě kanyly** do žil na předních nohách.
2. **Šoková infuze**: 15–20 ml/kg během 15 minut, pak zhodnotit.
3. **Lék proti bolesti**: opioid (metadon), podle kalkulačky.
4. **Kyslík**.

## Krok 4 — Rentgen
Pes leží na **pravém boku**. Na snímku je typická **„dvojitá bublina“**: žaludek rozdělený na dvě části. To potvrdí otočení.

## Krok 5 — Uvolnění plynu
Než jde pes na sál, veterinář uvolní plyn ze žaludku:
- **sondou** přes tlamu do žaludku, nebo
- **jehlou** přes stěnu břicha v místě, kde to nejvíc „bubnuje“.

Psovi se uleví a zlepší se oběh.

## Krok 6 — Operace
Veterinář žaludek **vrátí do správné polohy** a přišije ho ke stěně břicha (**gastropexe**), aby se torze neopakovala. Zkontroluje i slezinu a stěnu žaludku.

## Krok 7 — Po operaci
- Hospitalizace **2–3 dny**: monitorace srdce (po torzi bývá nepravidelné), infuze, léky proti bolesti.
- První jídlo malé, za 12–24 hodin.
- Služební pes je **dočasně nezpůsobilý** asi **4–6 týdnů**.

## Prevence (řekni psovodovi)
- Nekrmit těsně před zásahem a výcvikem a **hodinu po jídle nesportovat**.
- Menší porce, víckrát denně.
- U rizikových plemen doporuč **preventivní gastropexi** (třeba spolu s kastrací).

## Co zakliknout ve zprávě
*Důvod*: **Nafouklé břicho (GDV)**. *Nálezy*: Nafouklé břicho, Šok. *Provedeno*: Kanylace, Infuze, Analgezie, Rentgen, Operace. *Diagnóza*: **Torze žaludku (GDV)**. *Výsledek*: Předán na operaci / Hospitalizace.

## Nejčastější chyby
- Čekat, jestli to „samo přejde“.
- Nechat psa po jídle hned běhat.
- Zapomenout na sledování srdce po operaci.`,
      },
      {
        title: 'Dopravní nehoda zvířete',
        content: `Zvíře po srážce autem může vypadat v pořádku, a přitom krvácet do břicha. **Každé sražené zvíře bereme jako vážný úraz.**

## Krok 1 — Bezpečnost na silnici
1. Zastav s výstražnými světly, postav **výstražný trojúhelník**.
2. Když je provoz, zavolej **policii (SASP)** k zajištění místa.
3. **Nevstupuj do jízdního pruhu**, dokud nejede auto.

## Krok 2 — Opatrně ke zvířeti
1. Zraněné zvíře se bojí a může **kousnout nebo utéct**.
2. Psovi nasaď **náhubek** nebo improvizovaný z obinadla, ale ne při dušnosti.
3. Kočku přikryj **ručníkem nebo bundou** a zvedni ji i s ním.

## Krok 3 — ABCDE na místě
1. Dýchá? Krvácí?
2. **Masivní krvácení** zastav tlakem (viz *Střelná a bodná poranění*).
3. Rány překryj obvazem.

## Krok 4 — Přenos jako u poranění páteře
1. Zvíře může mít zlomenou páteř.
2. Přesuň ho na **pevnou podložku** (deska, deka napnutá mezi dvěma lidmi).
3. Při přesunu drž **hlavu, hrudník i pánev** v jedné linii.

## Krok 5 — Na oddělení: vyšetření od hlavy k ocasu
Hledej hlavně:
- **Vnitřní krvácení**: bledé dásně, zrychlený tep, studené tlapky, zvětšující se břicho. Šoková infuze a veterinář.
- **Poranění hrudníku**: dušnost, nepravidelné dýchání (vzduch v hrudníku, pohmožděné plíce). Kyslík, RTG hrudníku.
- **Poranění páteře**: nehýbe zadníma nohama, necítí štípnutí do prstů. Nehýbat, RTG.
- **Zlomeniny**: viz *Zlomeniny a poranění končetin*.
- **Prasklý močový měchýř**: nemočí, bolestivé břicho.

## Krok 6 — Léčba
- Bolest: opioid podle kalkulačky.
- Šok: infuze 15–20 ml/kg (pes), 5–10 ml/kg (kočka), pak zhodnotit.
- RTG hrudníku a břicha, u podezření na páteř i páteře.

## Krok 7 — Pozorování
I zvíře, které „vypadá v pořádku“, zůstává **nejméně 12–24 hodin na pozorování**. Vnitřní zranění se projeví později. Každé 2 hodiny změř tep, dech, dásně a zkontroluj, jestli močí.

## Co zakliknout ve zprávě
*Důvod*: **Dopravní nehoda**. *Okolnosti*: Sražení autem / Na ulici. *Nálezy* podle vyšetření. *Výsledek*: většinou **Hospitalizace**.

## Nejčastější chyby
- Pustit „zdravě vypadající“ zvíře hned domů.
- Zvednout zvíře za nohy nebo za kůži na krku.
- Vběhnout do silnice bez zajištění.`,
      },
    ],
  },
  {
    title: 'Léky a dávkování',
    content: 'Nejčastěji používané léky na oddělení s orientačním dávkováním podle hmotnosti.',
    pages: [
      {
        title: 'Přehled léků a dávek',
        content: `-# Dávky jsou orientační pro roleplay podle běžné veterinární praxe. Vždy rozhoduje ošetřující veterinář. Dávka se počítá na kg hmotnosti. **Lidské léky proti bolesti zvířatům nepodáváme.**

## Jak podat lék krok za krokem
1. **Kdo smí**: léky podává **Technician** (podle pokynu veterináře) nebo **veterinář**. Assistant léky nepodává.
2. **Ověř zvíře**: správné zvíře, správný druh (pes nebo kočka). Některé léky jsou jen pro jeden druh.
3. **Hmotnost**: zvaž zvíře nebo vezmi hmotnost ze zprávy.
4. **Spočítej dávku**: otevři **Kalkulačku dávek** v menu oddělení, vyber druh a zadej hmotnost. Ukáže mg i **ml k natažení**.
5. **Natáhni lék**: zkontroluj název na lahvičce a **koncentraci** (mg/ml). Když se liší od kalkulačky, přepočítej: ml = dávka v mg ÷ koncentrace.
6. **Řekni to nahlas**: „Metadon 0,3 mg/kg, 9 mg, 0,9 ml i.v.“ Kolega to zkontroluje.
7. **Podej**:
   - **i.v.** (do žíly): do kanyly, pomalu, pak propláchnout fyziologickým roztokem;
   - **i.m.** (do svalu): do zadní strany stehna;
   - **s.c.** (pod kůži): kůže mezi lopatkami do „stanu“;
   - **p.o.** (do tlamy): tabletu na kořen jazyka, tlamu zavřít a pohladit krk, až polkne.
8. **Zapiš**: ve zprávě zaklikni lék v *Podané léky*.
9. **Sleduj**: po 15 minutách zkontroluj účinek a vitální funkce.

## Resuscitace a akutní stavy
- **Adrenalin**: 0,01 mg/kg i.v. při KPR, každý druhý cyklus (3–5 min).
- **Atropin**: 0,04 mg/kg i.v. (pomalý srdeční rytmus, otrava organofosfáty).
- **Naloxon**: 0,04 mg/kg i.v./i.m. nebo 4 mg do nosu (opioidy, kontakt K9 s drogami). Lze opakovat.
- **Kyselina tranexamová**: 10 mg/kg i.v. pomalu (krvácení po úrazu).

## Infuze
- **Šokový bolus**: pes 15–20 ml/kg, kočka 5–10 ml/kg krystaloidu během 15 minut, pak zhodnotit a případně opakovat.
- **Udržovací dávka**: přibližně 2–3 ml/kg/h.

## Bolest
- **Butorfanol**: 0,2–0,4 mg/kg i.v./i.m. (lehká až střední bolest, sedace).
- **Metadon**: 0,2–0,5 mg/kg i.v./i.m. (silná bolest, pes).
- **Buprenorfin**: 0,01–0,02 mg/kg i.v./i.m./do tlamy (vhodný pro kočky).
- **Meloxikam**: pes 0,2 mg/kg první den, pak 0,1 mg/kg jednou denně. Jen u hydratovaného zvířete bez šoku. U koček jen po rozhodnutí veterináře.

## Sedace a křeče
- **Dexmedetomidin**: 2–5 µg/kg i.v. nebo 5–10 µg/kg i.m. (sedace; zpomaluje srdce).
- **Diazepam**: 0,5 mg/kg i.v. nebo do konečníku (křeče).
- **Midazolam**: 0,2–0,5 mg/kg i.m. nebo do nosu (křeče, když nejde kanyla).

## Žaludek a zvracení
- **Maropitant**: 1 mg/kg s.c./i.v. jednou denně (proti zvracení).
- **Apomorfin**: pes 0,03 mg/kg i.v. (vyvolání zvracení).
- **Dexmedetomidin**: kočka 7 µg/kg i.m. (vyvolání zvracení).

## Antibiotika
- **Cefazolin**: 22 mg/kg i.v. (rány, chirurgie).
- **Amoxicilin s kyselinou klavulanovou**: 12,5–20 mg/kg p.o. dvakrát denně.

## Další
- **Furosemid**: 2 mg/kg i.v./i.m. (otok plic).
- **Vitamin K1**: 2,5–5 mg/kg p.o. denně po dobu 3–4 týdnů (jed na hlodavce).`,
      },
    ],
  },
  {
    title: 'Prevence a běžná péče',
    content: 'Očkování, odčervení, čipování, kastrace a preventivní prohlídky.',
    pages: [
      {
        title: 'Očkování a prevence',
        content: `Tahle stránka je postup **očkovací návštěvy** psa nebo kočky. Očkuje se **jen zdravé zvíře**, proto vždy nejdřív prohlídka.

## Krok 1 — Rozhovor s majitelem
- Kolik je zvířeti a **kdy bylo naposledy očkované**? Ať přinese **očkovací průkaz**.
- Je zdravé? Jí, pije, nezvrací, nekašle?
- Měl někdy **reakci na očkování** (otok, zvracení, slabost)?
- Chodí kočka ven? Jezdí pes do teplých krajů nebo k vodě?

## Krok 2 — Krátká prohlídka
1. **Vitální funkce**, hlavně **teplota**. Zvíře s horečkou neočkujeme.
2. Prohlédni oči, nos, tlamu, srst, poslechni srdce a plíce.
3. **Zvaž** zvíře (kvůli odčervení).
4. Načti **mikročip** čtečkou (krk, lopatky). Když chybí, nabídni čipování (krok 5).

Když zvíře **není zdravé**, očkování odlož a domluv nový termín.

## Krok 3 — Vyber vakcíny podle věku
### Pes
- **Kombinovaná vakcína** (psinka, parvoviróza, hepatitida, parainfluenza): štěně v **6–8, 10–12 a 14–16 týdnech**, pak přeočkování podle vakcíny.
- **Vzteklina**: **povinná**, první v **12–16 týdnech**, pak podle vakcíny (1–3 roky).
- **Leptospiróza**: **každý rok** (psi v terénu a u vody, **všichni K9**).
- **Psincový kašel**: pro psy v kolektivu (útulky, výcvik, K9 kotce).

### Kočka
- **Kočičí rýma a panleukopenie**: kotě v **8, 12 a 16 týdnech**, pak přeočkování.
- **Vzteklina**: u koček, které chodí ven.
- **Leukemie koček (FeLV)**: u koček s volným výběhem.

## Krok 4 — Podání vakcíny
1. Zkontroluj **datum spotřeby** a název vakcíny.
2. Vakcínu připrav podle návodu (některé se míchají ze dvou lahviček).
3. Podej **pod kůži**: kůže mezi lopatkami (u koček raději na boku hrudníku nebo na noze) do „stanu“, vpich do spodní části, vstříknout.
4. **Štítek vakcíny nalep do průkazu** a napiš datum a platnost.
5. Nech zvíře **15–20 minut** v čekárně. Kdyby otekla tlama, zvracelo nebo zeslábla, hned veterinář.

## Krok 5 — Čipování (když chybí)
1. Načti čtečkou celé tělo, ať opravdu není čip.
2. Kůži mezi lopatkami nadzvedni do „stanu“.
3. Aplikátor zapíchni do spodní části stanu, stiskni, vytáhni.
4. **Ověř čtečkou**, že se čip načte. Číslo napiš do průkazu a do zprávy.

## Krok 6 — Odčervení a parazité
- **Odčervení**: dospělí **4× ročně**, štěňata a koťata častěji. Tableta podle hmotnosti.
- **Blechy a klíšťata**: kapky za krk, tableta nebo obojek. **Přípravky pro psy s permetrinem nikdy nepoužívej u koček!**
- **Srdeční červ**: prevence u psů, kteří cestují do teplých oblastí.

## Krok 7 — Kastrace (domluva)
Psi a kočky od **6 měsíců** podle plemene a velikosti. Je to plánovaná operace, domluv termín. U rizikových plemen K9 navrhni zároveň **preventivní gastropexi**.

## Krok 8 — Zápis a další termín
Veterinární zpráva:
- *Důvod*: Očkování / čipování;
- *Provedeno*: Očkování / Čipování;
- **Číslo mikročipu**: zvíře se tím zařadí do **kartotéky**;
- *Doporučení*: Přeočkování podle plánu;
- *Kontrola*: termín další dávky.

## Nejčastější chyby
- Očkovat zvíře s horečkou.
- Zapomenout nalepit štítek do průkazu.
- Dát kočce přípravek proti klíšťatům pro psy.`,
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
        content: `Služební psi chodí na prohlídku **každých 6 měsíců** a vždy **po zranění nebo nemoci**, než se vrátí do služby. Výsledkem je stejně jako u nového psa **Osvědčení o zdravotní způsobilosti služebního psa**. Postup je skoro stejný jako u *Vstupní prohlídky nového služebního psa*, tady jsou jen rozdíly.

## Krok 1 — Kdo je na řadě
1. Otevři *Záznamy* → **Kartotéka** a nahoře klikni **Končí do 30 dní**. Uvidíš psy, kterým brzy končí osvědčení.
2. Systém v 9:00 týden předem sám upozorní vedení oddělení.
3. Domluv termín s psovodem. Objednat se může i sám přes formulář **Objednání služebního psa K9 (SASP)**.

## Krok 2 — Založ osvědčení
1. *Záznamy* → *Nový záznam* → **Osvědčení o zdravotní způsobilosti služebního psa**.
2. Začni psát jméno psa a vyber ho z nabídky. Číslo čipu se doplní z kartotéky.
3. **Druh prohlídky**: **Pravidelná (půlroční)**, nebo **Po zranění / nemoci**.
4. Přišla objednávka přes formulář? Otevři odpověď a klikni **Založit z žádosti záznam**.

## Krok 3 — Rozhovor s psovodem
- Jak pes pracuje? Je **pomalejší, unavenější**, nechce skákat?
- Byl od minulé prohlídky **zraněný nebo nemocný**?
- Žere normálně, nehubne?

## Krok 4 — Identifikace a očkování
1. **Načti čip** a porovnej ho s kartotékou.
2. V průkazu zkontroluj **vzteklinu, kombinovanou vakcínu a leptospirózu**. Co propadá, podej rovnou.
3. Odčervení a ochrana proti klíšťatům podle termínů.

## Krok 5 — Klinické vyšetření
Celé jako u vstupní prohlídky (od hlavy k ocasu). U služebních psů se zaměř hlavně na:
- **hmotnost a kondici**: pracovní pes má mít viditelný pas a hmatná žebra;
- **zuby**: zlomené špičáky jsou časté (kousání do rukávu);
- **tlapky a drápy**: prasklinky, cizí tělesa, popáleniny;
- **srdce a plíce**: poslech, při podezření EKG.

## Krok 6 — Pohybový aparát
1. **Chůze a klus** tam a zpět. Kulhá?
2. **Páteř**: bolest při tlaku?
3. **RTG kyčlí a loktů** jen tehdy, když pes kulhá nebo se zhoršil. Jinak zaklikni *Neprovedeno*.
4. **Zátěžový test** vždy. Nejlíp ukáže, jestli pes zvládne službu.

## Krok 7 — Laboratoř
U pravidelné prohlídky **podle uvážení**: u starších psů (nad 6 let) a u psů, kteří hubnou nebo jsou unavení, vždy.

## Prohlídka po zranění nebo nemoci
1. Podívej se do kartotéky na **zprávu o zranění**, co se stalo a jak se léčilo.
2. Zkontroluj **zhojené místo**: jizva, pohyblivost, bolest.
3. Zátěžový test je **povinný**. Pes se vrací jen tehdy, když ho zvládne bez obtíží.
4. Když ještě není úplně v pořádku: **Způsobilý s omezením** nebo **Dočasně nezpůsobilý** a platnost **Do kontroly**.

## Krok 8 — Závěr
- **Způsobilost**: Způsobilý / s omezením / Dočasně nezpůsobilý / Nezpůsobilý (jak rozhodnout, viz *Vstupní prohlídka*).
- **Platnost**: 12 měsíců u zdravého psa, **6 měsíců** u psa nad 8 let nebo s omezením.
- **Další prohlídka**: standardně za 6 měsíců.

Po uložení se osvědčení zařadí do kartotéky a nahradí to staré. Vedení ho může poslat psovodovi odkazem.

## Nejčastější chyby
- Vystavit osvědčení bez zátěžového testu.
- Pustit psa po zranění do služby bez kontroly.
- Neobnovit propadlá očkování.`,
      },
    ],
  },
];

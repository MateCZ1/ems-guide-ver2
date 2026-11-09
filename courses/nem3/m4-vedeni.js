import { T, S, B, Q, LX } from '../_h.js';

export default {
  id: 'n3-vedeni', title: 'Vedení a kazuistiky', summary: 'Vedení sálu a oddělení, předávání pacientů, dozor nad mladšími lékaři a dvě kazuistiky od příjmu po rozhodnutí.',
  lessons: [
    LX('n3-vedeni', 'Vedení sálu a oddělení', 12, 'Briefing, komunikace v krizi, předávání a dozor.', {
      intro: 'Attending neodpovídá jen za své pacienty, ale za tým. Dobrá komunikace na sále a při předávání služby zabrání víc chybám než jakákoli technika.',
      vyklad: `### Před operací: briefing

Krátká porada celého týmu: co se bude dělat, co může jít špatně (krvácení, rozšíření výkonu), co potřebuješ připravit (krev, nástroje, další chirurg), jak dlouho to potrvá. Anesteziologie řekne svá rizika. Každý ví, co čekat.

### Během krize

- **Řekni nahlas, co se děje**: „Masivně krvácí, packuji, potřebuji 4 jednotky krve a druhou odsávačku.“
- **Uzavřená smyčka**: konkrétní člověk, konkrétní úkol, potvrzení splnění.
- **Jeden vedoucí** – nemluví všichni najednou.
- **Požádej o pomoc včas** – druhého zkušeného chirurga, cévního chirurga.
- Po výkonu **debriefing**: co šlo dobře, co zlepšit. Bez obviňování.

### Předávání pacientů (SBAR)

- **S – situace**: kdo, co se děje teď.
- **B – pozadí**: proč je tu, co se dělalo.
- **A – zhodnocení**: jak je na tom, čeho se bojím.
- **R – doporučení**: co je potřeba udělat, kdy volat.

U kritických pacientů předávej **u lůžka** a ujisti se, že příjemce rozumí („Zopakuj mi, co uděláš, když…“).

### Dozor nad mladšími lékaři

**U nás platí:** Intern Doctor operuje jen pod dozorem; Resident a výš samostatně. Dozor znamená:
- vybrat, co může dělat sám a co s tebou,
- být **dosažitelný** a reagovat, když volá,
- **nesoudit** za zavolání – mladší lékař, který se bojí volat, je nebezpečný,
- zkontrolovat jeho rozhodnutí a dokumentaci,
- učit: nechat ho dělat, ale vědět, kdy převzít.

### Vizita

Pravidelně každý den: stav pacienta, výsledky, plán, kdo co udělá. Aspoň jednou denně se podívat na každého **nestabilního** pacienta osobně.

### Chyby

Když se stane chyba: postarat se o pacienta, **říct to pacientovi** (otevřeně), zapsat, nahlásit vedení. Cílem je, aby se neopakovala, ne najít viníka.`,
      blocks: [
        T(['SBAR', 'Obsah'], [['S – situace', 'Co se děje teď'], ['B – pozadí', 'Proč je tu, co se dělalo'], ['A – zhodnocení', 'Jak je na tom, čeho se bojím'], ['R – doporučení', 'Co udělat, kdy volat']]),
        B('tip', 'Volat je správně', 'Mladší lékař, který se bojí volat, je nebezpečný. Nesuď za zavolání.'),
      ],
      quiz: [
        Q('Co znamená R v SBAR?', ['Riziko', 'Doporučení – co udělat a kdy volat', 'Rentgen', 'Rodina'], 1, 'Recommendation.'),
        Q('Při masivním krvácení na sále správně:', ['Mlčet a šít', 'Nahlas říct situaci, konkrétní úkoly konkrétním lidem, včas požádat o pomoc', 'Křičet na všechny', 'Odejít'], 1, 'Komunikace v krizi.'),
        Q('Stala se chyba v léčbě. Postup?', ['Zamlčet', 'Postarat se o pacienta, otevřeně mu to říct, zapsat a nahlásit', 'Přepsat dokumentaci', 'Obvinit sestru'], 1, 'Otevřenost a prevence.'),
      ],
    }),

    LX('n3-kazuistika-strelba', 'Kazuistika: postřelený pacient', 14, 'Od příjezdu sanitky po JIP – rozhodnutí krok za krokem.', {
      intro: 'Případ, se kterým se v naší nemocnici setkáš. Projdi si ho krok za krokem a u každého bodu si nejdřív sám odpověz, co bys udělal, než si přečteš pokračování.',
      vyklad: `### Příjezd

Muž asi 30 let, **střelné poranění břicha** vlevo pod žebry, žádný výstřel zezadu. Na místě turniket nebyl potřeba. Při příjezdu: **tep 135, tlak 82/50**, dech 28, saturace 95 %, bledý, zmatený, GCS 14. Paramedik podal kyselinu tranexamovou 1 g a 500 ml Ringerova roztoku.

**Co uděláš?** Tým, krev, dva velké vstupy, aktivace masivní transfuze, odběry (skupina, krevní obraz, srážení, laktát), zahřívání, eFAST.

### eFAST

Volná tekutina mezi slezinou a levou ledvinou a v pánvi. Plíce klouzají oboustranně, osrdečník bez tekutiny.

**Rozhodnutí?** Nestabilní pacient s krví v břiše a střelnou ranou → **na sál, ne na CT**. Mezitím krev 1 : 1 : 1, kalcium, permisivní hypotenze (systolický 80–90), antibiotikum, tetanus. Informovat anesteziologii.

### Sál

Laparotomie ve střední čáře, 2 litry krve. Tamponáda 4 kvadrantů. Po vyjmutí roušek: **roztrhaná slezina** krvácí ze stopky, **dva otvory v tenkém střevě** 10 cm od sebe a **otvor v sestupném tračníku**. Laktát 7, pH 7,12, teplota 34,8 °C, dosud 8 jednotek krve.

**Co uděláš?** pH pod 7,2, teplota pod 35, mnoho transfuzí → **damage control**:
1. **Splenektomie** (nestabilní, krvácení ze stopky).
2. Tenké střevo – úsek s oběma otvory **vyříznout staplerem**, konce nechat uzavřené, nespojovat.
3. Tračník – uzavřít staplerem.
4. Kontrola celého břicha (sudý počet otvorů, zadní stěna žaludku, ledvina).
5. **Dočasné uzavření břicha**, na JIP.

### JIP

Zahřát, upravit srážení (fibrinogen, destičky), kalcium, laktát klesá, noradrenalin ve snižující se dávce. Za 30 hodin: teplota 36,8, pH 7,36, laktát 1,8.

### Návrat na sál

Spojení tenkého střeva. Tračník: pacient byl v šoku a dostal mnoho krve → **vyvedení tračníku (stomie)** je bezpečnější než spojení. Uzavření břicha.

### Další dny

Očkování po splenektomii, prevence trombózy (až skončí krvácení), výživa, kontrola stomie, psychologická podpora. Dokumentace úrazu.`,
      blocks: [
        S('Klíčová rozhodnutí', ['Nestabilní + krev v břiše → sál, ne CT.', 'Masivní transfuze 1 : 1 : 1, kalcium, TXA.', 'pH 7,12, 34,8 °C, 8 TU → damage control.', 'Splenektomie, střevo staplerem, dočasné uzavření.', 'JIP → návrat za 24–48 h.', 'Tračník po šoku → stomie.']),
      ],
      quiz: [
        Q('Pacient s tlakem 82/50 a pozitivním FAST po střelném poranění břicha. Další krok?', ['CT celého těla', 'Rovnou na sál', 'Pozorování', 'Propuštění'], 1, 'Nestabilní nepatří na CT.'),
        Q('Během operace pH 7,12, teplota 34,8 °C, 8 jednotek krve. Strategie?', ['Definitivní operace všech poranění', 'Damage control', 'Ukončit bez ošetření', 'Pokračovat 6 hodin'], 1, 'Smrtící trojice.'),
        Q('Proč u tohoto pacienta tračník vyvést (stomie) místo spojení?', ['Je to rychlejší', 'Po šoku a mnoha transfuzích je vysoké riziko úniku ze spojení', 'Pacient si to přál', 'Kvůli bolesti'], 1, 'Bezpečnější volba.'),
      ],
    }),

    LX('n3-kazuistika-interna', 'Kazuistika: zmatený pacient s horečkou', 12, 'Sepse, která vypadá jako „stáří“.', {
      intro: 'Druhý případ je interní – a takové jsou zrádnější, protože nevypadají dramaticky. Opět si u každého kroku nejdřív sám odpověz.',
      vyklad: `### Příjem

Žena 78 let, rodina ji přivezla, protože „je od rána zmatená a nechce jíst“. Bere léky na tlak, cukrovku (metformin) a diuretikum. Tep 112, tlak 98/55, dech 26, saturace 93 %, teplota 38,4 °C, nově zmatená. **NEWS2 = 9.**

**Co tě napadne?** Zmatenost u seniorky + horečka + rychlé dýchání + nízký tlak = **sepse, dokud se neprokáže opak**. „Je stará“ není diagnóza.

### První hodina

Laktát 4,2. Hemokultury, moč, RTG hrudníku. **Antibiotika do hodiny.** Tekutiny 30 ml/kg po bolusech s přehodnocením (poslech plic, saturace). Moč: leukocyty a nitrity pozitivní, bolest v levé bederní krajině při poklepu.

**Zdroj?** Pravděpodobně zánět ledviny (pyelonefritida). Antibiotikum podle toho.

### Za 2 hodiny

Po 1,5 litru tlak 88/50, laktát 4,5, moč 10 ml za hodinu. Kreatinin 210 (minulý měsíc 90), draslík 5,9.

**Co dál?**
- Tlak nereaguje na tekutiny → **septický šok** → **noradrenalin**, JIP.
- **Ultrazvuk ledvin**: levá ledvina rozšířená – **kámen v močovodu** ucpává odtok infikované moči. To je zdroj, který antibiotika nevyléčí → **urgentní drenáž** (nefrostomie nebo stent – urolog).
- Vysadit metformin a diuretikum, léky na tlak. Draslík 5,9 – EKG, sledovat; při změnách kalcium.

### Další den

Po drenáži hnisavá moč, horečka klesá, noradrenalin vysazen za 24 hodin, kreatinin se zlepšuje. Kultivace: bakterie citlivá na užší antibiotikum → **zúžit**. Delirium odeznívá – rodina u lůžka, brýle a sluchadlo, denní režim.

### Ponaučení

1. Zmatenost u seniora = hledej příčinu (infekce, léky, cukr, sodík, moč, kyslík).
2. NEWS2 9 = okamžitě lékař a starší lékař.
3. **Kontrola zdroje** – ucpaná infikovaná ledvina se musí drénovat.
4. U selhání ledvin vysadit léky, které škodí nebo se hromadí.`,
      blocks: [
        S('Klíčová rozhodnutí', ['Zmatenost + horečka + NEWS2 9 → sepse.', 'Antibiotika do hodiny, tekutiny s přehodnocením.', 'Tlak nereaguje → noradrenalin, JIP.', 'Ultrazvuk → ucpaná ledvina → urgentní drenáž.', 'Vysadit metformin, diuretika.', 'Zúžit antibiotika podle kultivace.']),
      ],
      quiz: [
        Q('Seniorka nově zmatená, 38,4 °C, dech 26, tlak 98/55. Co předpokládáš?', ['Stáří', 'Sepse, dokud se neprokáže opak', 'Únava', 'Demence'], 1, 'NEWS2 9.'),
        Q('Septický šok ze zánětu ledviny s ucpaným močovodem. Co je nutné kromě antibiotik?', ['Nic', 'Urgentní drenáž ledviny', 'Furosemid', 'Propuštění'], 1, 'Kontrola zdroje.'),
        Q('Které léky vysadíš u septické pacientky se zhoršenými ledvinami?', ['Paracetamol', 'Metformin, diuretikum a léky na tlak', 'Antibiotika', 'Kyslík'], 1, 'Škodí nebo se hromadí.'),
      ],
    }),
  ],
};

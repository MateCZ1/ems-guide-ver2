-- Contract templates adjusted to US (California) contract practice and the server law code.
-- Only templates nobody has edited on the web yet are touched.
UPDATE contract_templates SET fields = '[{"key": "rozsah", "label": "Koho se pojištění týká", "type": "text", "default": "příslušníky SASP mimo výkon služby"}, {"key": "pocet", "label": "Počet pojištěných osob", "type": "number", "default": "10"}, {"key": "cena", "label": "Pojistné za osobu a měsíc", "type": "money", "default": "500"}, {"key": "kryti", "label": "Co pojištění kryje (každá položka na nový řádek)", "type": "list", "default": "přednostní objednání a ošetření při neakutních vyšetřeních\nbezplatnou hospitalizaci a operační zákroky\nošetření v soukromých prostorách SAMS\nbezplatné kontrolní vyšetření"}, {"key": "splatnost", "label": "Splatnost pojistného", "type": "select", "default": "do 7. dne každého měsíce", "options": ["do 7. dne každého měsíce", "vždy předem k 1. dni měsíce", "jednorázově předem za celou dobu"]}]', body = 'Smluvní strany uzavírají níže uvedeného dne, měsíce a roku tuto smlouvu:

## Článek I | Předmět smlouvy
1. Předmětem smlouvy je nadstandardní zdravotní pojištění, které SAMS poskytuje osobám, na něž se smlouva vztahuje: {{rozsah}} (dále jen „pojištěné osoby“), a to v počtu {{pocet}}.
2. Nadstandardní pojištění nenahrazuje základní zdravotní péči, která je podle §11 písm. A) zákona o zdravotní péči dostupná všem občanům bezplatně.
3. SAMS poskytuje pojištění jako zdravotnické zařízení s licencí HC-96 podle §11 písm. B) a C) zákona o zdravotní péči.
4. Seznam pojištěných osob předá pojistník SAMS nejpozději v den počátku pojištění a jeho změny oznamuje bez zbytečného odkladu.

## Článek II | Rozsah pojištění
1. Pojištěným osobám SAMS po dobu trvání smlouvy zajistí:
   {{kryti|seznam}}
2. Pojištěná osoba se při ošetření prokáže jménem a příslušností k pojistníkovi; SAMS ověří platnost pojištění ve svém systému.
3. Pojištění se nevztahuje na úkony, které jsou podle zákona bezplatné pro všechny, ani na ošetření zranění způsobeného při páchání trestné činnosti.
4. Neodkladnou péči poskytuje SAMS každému pacientovi bez ohledu na to, zda je pojištěn, v jakém rozsahu a zda je pojistné zaplaceno. Pořadí ošetření akutních pacientů určuje výhradně jejich zdravotní stav; pojištění na ně nemá vliv.

## Článek III | Pojistné a platební podmínky
1. Pojistné činí {{cena}} za jednu pojištěnou osobu a měsíc, tj. **{{= pocet * cena | $}} měsíčně** a **{{= pocet * cena * mesice | $}} za celou dobu trvání smlouvy**.
2. Pojistné je splatné {{splatnost}}, a to převodem na účet SAMS nebo v hotovosti proti potvrzení.
3. Je-li pojistník v prodlení s platbou déle než 7 dní, SAMS může poskytování nadstandardní péče do zaplacení pozastavit. Neodkladná péče se nepozastavuje.

## Článek IV | Doba trvání
1. Smlouva se uzavírá na dobu určitou od {{od}} do {{do}}.
2. V souladu s §11 písm. B) bod 3 zákona o zdravotní péči pojištění uplynutím sjednané doby zaniká, pokud se strany písemně nedohodnou na jeho prodloužení.
3. Kterákoli strana může smlouvu vypovědět písemně; výpověď je účinná ke konci kalendářního měsíce, v němž byla doručena. Zaplacené pojistné za probíhající měsíc se nevrací.

## Článek V | Ochrana údajů a mlčenlivost
1. SAMS zpracovává osobní a zdravotní údaje pojištěných osob jen v rozsahu nezbytném pro plnění smlouvy, chrání je před neoprávněným zveřejněním nebo zneužitím podle §3 občanského zákoníku státu San Andreas a je vázána mlčenlivostí podle svých interních předpisů.
2. Pojistník nemá nárok na informace o zdravotním stavu pojištěných osob bez jejich souhlasu.
3. Pojištěná osoba má právo požádat SAMS o sdělení, jaké osobní údaje o ní vede; SAMS žádosti vyhoví nejpozději do 7 dnů.

## Článek VI | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Smlouva se řídí právním řádem státu San Andreas. Spory ze smlouvy se strany nejprve pokusí vyřešit smírně; nepodaří-li se to, rozhodne je soud v občanském soudním řízení podle §19 a násl. občanského zákoníku státu San Andreas.
3. Strany prohlašují, že údaje, které ve smlouvě uvedly, jsou pravdivé a úplné. Úmyslné zatajení rozhodujícího údaje nebo uvedení nepravdivého údaje při uzavírání smlouvy je smluvním podvodem podle §27 trestního zákoníku státu San Andreas.
4. Ukáže-li se některé ustanovení smlouvy neplatným nebo nevymahatelným, ostatní ustanovení zůstávají v platnosti a strany je nahradí ustanovením, které nejlépe odpovídá jejich původnímu záměru.
5. Smlouva představuje úplnou dohodu stran o jejím předmětu. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
6. Strany souhlasí s uzavřením smlouvy v elektronické podobě. Elektronický podpis ověřený přes online ID má stejné účinky jako podpis vlastnoruční.
7. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám trvale přístupná online, i po skončení své platnosti. Každá strana může kdykoli ověřit její znění a stav; na žádost druhé strany jí SAMS vydá ověřené znění smlouvy.
8. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', updated_at = '2026-10-09T12:00:00.000Z' WHERE id = 'tpl-pojisteni' AND updated_by_name IS NULL;
UPDATE contract_templates SET fields = '[{"key": "akce", "label": "Název akce", "type": "text", "default": "Závod Los Santos Grand Prix"}, {"key": "misto", "label": "Místo konání", "type": "text", "default": "LS Speedway, Los Santos"}, {"key": "termin", "label": "Termín a čas (text)", "type": "text", "default": "17. 10. 2026 od 18:00 do 23:00"}, {"key": "ucastnici", "label": "Předpokládaný počet účastníků a diváků", "type": "number", "default": "150"}, {"key": "zachranari", "label": "Počet zdravotníků SAMS na místě", "type": "number", "default": "4"}, {"key": "vozidla", "label": "Vozidla a vybavení", "type": "list", "default": "1× sanitka\n1× QRV s vybavením pro neodkladnou resuscitaci"}, {"key": "cena", "label": "Cena za zajištění (celkem)", "type": "money", "default": "15000"}, {"key": "splatnost", "label": "Splatnost", "type": "select", "default": "předem, nejpozději v den konání akce", "options": ["předem, nejpozději v den konání akce", "do 3 dnů po skončení akce"]}]', body = 'Smluvní strany uzavírají níže uvedeného dne, měsíce a roku tuto smlouvu:

## Článek I | Předmět smlouvy
1. Poskytovatel se zavazuje zajistit zdravotnický dozor a poskytování první pomoci při akci **{{akce}}**, která se koná v místě {{misto}} v termínu {{termin}}.
2. Objednatel očekává přibližně {{ucastnici}} účastníků a diváků.
3. Poskytovatel prohlašuje, že je zdravotnickým zařízením s licencí HC-96 podle §11 písm. C) zákona o zdravotní péči.

## Článek II | Rozsah zajištění
1. Poskytovatel zajistí přítomnost {{zachranari}} zdravotníků SAMS po celou dobu konání akce.
2. Na místě budou k dispozici:
   {{vozidla|seznam}}
3. Zdravotníci poskytují první pomoc a neodkladnou péči; pacienty, kteří potřebují další léčbu, převezou do zdravotnického zařízení SAMS.
4. Zdravotníci SAMS se na místě řídí svými interními předpisy a pokyny velitele zásahu; do organizace akce nezasahují, pokud to nevyžaduje bezpečnost osob.

## Článek III | Povinnosti objednatele
1. Objednatel zajistí pro zdravotníky vyhrazené stanoviště a volnou příjezdovou cestu pro sanitní vozidla.
2. Objednatel bez zbytečného odkladu informuje poskytovatele o změně termínu, místa nebo rozsahu akce.
3. Objednatel odpovídá za bezpečnost akce. Poskytovatel odpovídá za škody, které způsobil svým zaviněním; za škody, které nezavinil, neodpovídá.
4. Informace o zdravotním stavu ošetřených osob poskytovatel objednateli nesděluje bez jejich souhlasu.

## Článek IV | Cena a platební podmínky
1. Cena za zdravotnické zajištění akce činí **{{cena}}**.
2. Cena je splatná {{splatnost}}.
3. Zruší-li objednatel akci méně než 24 hodin před jejím začátkem, uhradí poskytovateli polovinu sjednané ceny jako náhradu nákladů na přípravu zajištění, které strany považují za přiměřený odhad těchto nákladů.

## Článek V | Doba trvání
1. Smlouva se uzavírá na dobu od {{od}} do {{do}} a zaniká splněním závazků obou stran.

## Článek VI | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Smlouva se řídí právním řádem státu San Andreas. Spory ze smlouvy se strany nejprve pokusí vyřešit smírně; nepodaří-li se to, rozhodne je soud v občanském soudním řízení podle §19 a násl. občanského zákoníku státu San Andreas.
3. Strany prohlašují, že údaje, které ve smlouvě uvedly, jsou pravdivé a úplné. Úmyslné zatajení rozhodujícího údaje nebo uvedení nepravdivého údaje při uzavírání smlouvy je smluvním podvodem podle §27 trestního zákoníku státu San Andreas.
4. Ukáže-li se některé ustanovení smlouvy neplatným nebo nevymahatelným, ostatní ustanovení zůstávají v platnosti a strany je nahradí ustanovením, které nejlépe odpovídá jejich původnímu záměru.
5. Smlouva představuje úplnou dohodu stran o jejím předmětu. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
6. Strany souhlasí s uzavřením smlouvy v elektronické podobě. Elektronický podpis ověřený přes online ID má stejné účinky jako podpis vlastnoruční.
7. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám trvale přístupná online, i po skončení své platnosti. Každá strana může kdykoli ověřit její znění a stav; na žádost druhé strany jí SAMS vydá ověřené znění smlouvy.
8. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', updated_at = '2026-10-09T12:00:00.000Z' WHERE id = 'tpl-akce' AND updated_by_name IS NULL;
UPDATE contract_templates SET fields = '[{"key": "temata", "label": "Témata školení (každé na nový řádek)", "type": "list", "default": "základní neodkladná resuscitace (KPR)\nzástava masivního krvácení a použití turniketu\nzotavovací poloha a péče o bezvědomého\npřivolání záchranné služby a předání pacienta"}, {"key": "ucastnici", "label": "Počet účastníků", "type": "number", "default": "12"}, {"key": "termin", "label": "Termín a čas (text)", "type": "text", "default": "20. 10. 2026 od 19:00, cca 2 hodiny"}, {"key": "misto", "label": "Místo konání", "type": "text", "default": "Pillbox Hill Medical Center, školicí místnost"}, {"key": "cena", "label": "Cena za účastníka", "type": "money", "default": "800"}, {"key": "osvedceni", "label": "Osvědčení", "type": "select", "default": "každý úspěšný absolvent obdrží osvědčení SAMS", "options": ["každý úspěšný absolvent obdrží osvědčení SAMS", "osvědčení se nevydává"]}]', body = 'Smluvní strany uzavírají níže uvedeného dne, měsíce a roku tuto smlouvu:

## Článek I | Předmět smlouvy
1. Školitel se zavazuje provést pro objednatele odborné školení první pomoci v rozsahu této smlouvy a objednatel se zavazuje zaplatit sjednanou cenu.
2. Školení proběhne v termínu {{termin}} v místě {{misto}} pro {{ucastnici}} účastníků.

## Článek II | Obsah školení
1. Školení zahrnuje tato témata:
   {{temata|seznam}}
2. Školení vedou kvalifikovaní zdravotníci SAMS; součástí je praktický nácvik.
3. {{osvedceni}}.

## Článek III | Cena a platební podmínky
1. Cena činí {{cena}} za jednoho účastníka, tj. celkem **{{= ucastnici * cena | $}}**.
2. Cena je splatná nejpozději v den konání školení.
3. Neúčast přihlášeného účastníka nezakládá nárok na vrácení ceny.

## Článek IV | Povinnosti stran
1. Objednatel zajistí účast přihlášených osob ve sjednaném termínu.
2. Účastníci jsou povinni dbát pokynů školitelů, zejména při praktickém nácviku.
3. Školitel neodpovídá za to, jak účastníci získané znalosti použijí; osvědčení nenahrazuje zdravotnické vzdělání ani licenci HC-96.
4. Účastníci berou na vědomí, že podle §41 trestního zákoníku státu San Andreas je každý povinen poskytnout dostupnou první pomoc člověku v přímém ohrožení života nebo zdraví, může-li tak učinit bez vážného nebezpečí pro sebe nebo jiné. Kdo poskytne první pomoc v dobré víře a v rozsahu svých znalostí, jedná v souladu s touto povinností.

## Článek V | Doba trvání
1. Smlouva se uzavírá na dobu od {{od}} do {{do}} a zaniká provedením školení a zaplacením ceny.

## Článek VI | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Smlouva se řídí právním řádem státu San Andreas. Spory ze smlouvy se strany nejprve pokusí vyřešit smírně; nepodaří-li se to, rozhodne je soud v občanském soudním řízení podle §19 a násl. občanského zákoníku státu San Andreas.
3. Strany prohlašují, že údaje, které ve smlouvě uvedly, jsou pravdivé a úplné. Úmyslné zatajení rozhodujícího údaje nebo uvedení nepravdivého údaje při uzavírání smlouvy je smluvním podvodem podle §27 trestního zákoníku státu San Andreas.
4. Ukáže-li se některé ustanovení smlouvy neplatným nebo nevymahatelným, ostatní ustanovení zůstávají v platnosti a strany je nahradí ustanovením, které nejlépe odpovídá jejich původnímu záměru.
5. Smlouva představuje úplnou dohodu stran o jejím předmětu. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
6. Strany souhlasí s uzavřením smlouvy v elektronické podobě. Elektronický podpis ověřený přes online ID má stejné účinky jako podpis vlastnoruční.
7. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám trvale přístupná online, i po skončení své platnosti. Každá strana může kdykoli ověřit její znění a stav; na žádost druhé strany jí SAMS vydá ověřené znění smlouvy.
8. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', updated_at = '2026-10-09T12:00:00.000Z' WHERE id = 'tpl-skoleni' AND updated_by_name IS NULL;
UPDATE contract_templates SET fields = '[{"key": "oblasti", "label": "Oblasti spolupráce (každá na nový řádek)", "type": "list", "default": "koordinace při společných zásazích a mimořádných událostech\nvzájemné předávání informací v rozsahu daném zákonem\nspolečný výcvik a cvičení\nškolení první pomoci pro příslušníky partnera"}, {"key": "kontakt_sams", "label": "Kontaktní osoba za SAMS", "type": "text", "default": "Chief of Staff SAMS"}, {"key": "kontakt_strana", "label": "Kontaktní osoba za partnera", "type": "text", "default": "Commander SASP"}]', body = 'Strany uzavírají toto memorandum o spolupráci (dále jen „memorandum“):

## Článek I | Účel memoranda
1. Účelem memoranda je vymezit oblasti, ve kterých budou strany spolupracovat, a zjednodušit jejich vzájemnou komunikaci.
2. Memorandum vyjadřuje vůli stran spolupracovat a není právně vymahatelným závazkem, s výjimkou článku III odst. 2 o ochraně informací. Nezakládá finanční závazky stran a nenahrazuje povinnosti, které stranám ukládají zákony státu San Andreas.

## Článek II | Oblasti spolupráce
1. Strany budou spolupracovat zejména v těchto oblastech:
   {{oblasti|seznam}}
2. Konkrétní podmínky jednotlivých činností si strany mohou upravit samostatnou smlouvou.

## Článek III | Komunikace
1. Kontaktní osobou za SAMS je {{kontakt_sams}}, za partnera {{kontakt_strana}}.
2. Informace o zdravotním stavu pacientů si strany předávají výhradně v rozsahu, který dovoluje zákon, zejména §3 občanského zákoníku státu San Andreas, a interní předpisy SAMS.

## Článek IV | Trvání memoranda
1. Memorandum se uzavírá {{doba}}.
2. Kterákoli strana může memorandum kdykoli ukončit písemným oznámením druhé straně.

## Článek V | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Smlouva se řídí právním řádem státu San Andreas. Spory ze smlouvy se strany nejprve pokusí vyřešit smírně; nepodaří-li se to, rozhodne je soud v občanském soudním řízení podle §19 a násl. občanského zákoníku státu San Andreas.
3. Strany prohlašují, že údaje, které ve smlouvě uvedly, jsou pravdivé a úplné. Úmyslné zatajení rozhodujícího údaje nebo uvedení nepravdivého údaje při uzavírání smlouvy je smluvním podvodem podle §27 trestního zákoníku státu San Andreas.
4. Ukáže-li se některé ustanovení smlouvy neplatným nebo nevymahatelným, ostatní ustanovení zůstávají v platnosti a strany je nahradí ustanovením, které nejlépe odpovídá jejich původnímu záměru.
5. Smlouva představuje úplnou dohodu stran o jejím předmětu. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
6. Strany souhlasí s uzavřením smlouvy v elektronické podobě. Elektronický podpis ověřený přes online ID má stejné účinky jako podpis vlastnoruční.
7. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám trvale přístupná online, i po skončení své platnosti. Každá strana může kdykoli ověřit její znění a stav; na žádost druhé strany jí SAMS vydá ověřené znění smlouvy.
8. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', updated_at = '2026-10-09T12:00:00.000Z' WHERE id = 'tpl-memorandum' AND updated_by_name IS NULL;
UPDATE contract_templates SET fields = '[{"key": "predmet", "label": "Předmět plnění", "type": "textarea", "default": "servis a opravy služebních vozidel SAMS včetně pravidelné kontroly technického stavu"}, {"key": "cena", "label": "Cena", "type": "money", "default": "2500"}, {"key": "za", "label": "Cena se platí", "type": "select", "default": "za každý provedený úkon", "options": ["za každý provedený úkon", "týdně paušálem", "měsíčně paušálem", "jednorázově"]}, {"key": "lhuta", "label": "Lhůta pro plnění", "type": "text", "default": "do 24 hodin od nahlášení požadavku"}]', body = 'Smluvní strany uzavírají níže uvedeného dne, měsíce a roku tuto smlouvu:

## Článek I | Předmět smlouvy
1. Dodavatel se zavazuje pro SAMS zajišťovat: {{predmet}}.
2. Dodavatel plní požadavky SAMS {{lhuta}}, nedohodnou-li se strany v konkrétním případě jinak.

## Článek II | Cena a platební podmínky
1. Cena činí **{{cena}}** a hradí se {{za}}.
2. Dodavatel předloží SAMS fakturu nebo potvrzení o provedeném plnění; SAMS cenu uhradí do 7 dnů od jeho předložení.

## Článek III | Povinnosti stran
1. Dodavatel provádí plnění s odbornou péčí a odpovídá za jeho kvalitu.
2. Dodavatel zachovává mlčenlivost o všem, co se při plnění dozví o pacientech a vnitřních záležitostech SAMS. Údaje pacientů smí použít jen k plnění smlouvy, chrání je podle §3 občanského zákoníku státu San Andreas, nepředá je dalším osobám a po skončení smlouvy je vrátí nebo zničí. Únik nebo zneužití takových údajů oznámí SAMS bez zbytečného odkladu.
3. SAMS umožní dodavateli přístup k vozidlům, prostorám nebo vybavení v rozsahu nutném pro plnění.
4. Dodavatel plní smlouvu samostatně, vlastními prostředky a na vlastní odpovědnost; není zaměstnancem SAMS a nevzniká mu nárok na mzdu ani jiná plnění zaměstnanců SAMS.

## Článek IV | Doba trvání
1. Smlouva se uzavírá na dobu od {{od}} do {{do}}.
2. Kterákoli strana může smlouvu vypovědět písemně s výpovědní lhůtou 7 dní.

## Článek V | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Smlouva se řídí právním řádem státu San Andreas. Spory ze smlouvy se strany nejprve pokusí vyřešit smírně; nepodaří-li se to, rozhodne je soud v občanském soudním řízení podle §19 a násl. občanského zákoníku státu San Andreas.
3. Strany prohlašují, že údaje, které ve smlouvě uvedly, jsou pravdivé a úplné. Úmyslné zatajení rozhodujícího údaje nebo uvedení nepravdivého údaje při uzavírání smlouvy je smluvním podvodem podle §27 trestního zákoníku státu San Andreas.
4. Ukáže-li se některé ustanovení smlouvy neplatným nebo nevymahatelným, ostatní ustanovení zůstávají v platnosti a strany je nahradí ustanovením, které nejlépe odpovídá jejich původnímu záměru.
5. Smlouva představuje úplnou dohodu stran o jejím předmětu. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
6. Strany souhlasí s uzavřením smlouvy v elektronické podobě. Elektronický podpis ověřený přes online ID má stejné účinky jako podpis vlastnoruční.
7. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám trvale přístupná online, i po skončení své platnosti. Každá strana může kdykoli ověřit její znění a stav; na žádost druhé strany jí SAMS vydá ověřené znění smlouvy.
8. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', updated_at = '2026-10-09T12:00:00.000Z' WHERE id = 'tpl-dodavka' AND updated_by_name IS NULL;
UPDATE contract_templates SET fields = '[{"key": "duvod", "label": "Důvod přístupu k informacím", "type": "text", "default": "výkon práce pro San Andreas Medical Services"}, {"key": "informace", "label": "Na jaké informace se vztahuje", "type": "list", "default": "zdravotní stav, diagnózy a léčba pacientů\nosobní údaje pacientů a zaměstnanců SAMS\nvnitřní předpisy, postupy a záznamy SAMS\ninformace z výjezdů a zásahů"}, {"key": "pokuta", "label": "Sjednaná náhrada škody za porušení", "type": "money", "default": "25000"}]', body = 'Strany uzavírají tuto dohodu o mlčenlivosti (dále jen „dohoda“):

## Článek I | Předmět dohody
1. Zavázaná osoba se v souvislosti s {{duvod}} dostane k důvěrným informacím SAMS a zavazuje se je chránit podle této dohody.
2. Důvěrnými informacemi se rozumí zejména:
   {{informace|seznam}}

## Článek II | Povinnosti zavázané osoby
1. Zavázaná osoba nesdělí důvěrné informace třetí osobě, nezveřejní je a nepoužije je k jinému účelu než k plnění svých úkolů pro SAMS.
2. Povinnost mlčenlivosti trvá i po skončení spolupráce se SAMS.
3. Povinnost mlčenlivosti se nevztahuje na případy, kdy informace vyžaduje soud, státní zástupce nebo jiný orgán, který k tomu má zákonné oprávnění, ani kdy s jejím sdělením souhlasí dotčená osoba.
4. Nic v této dohodě nebrání zavázané osobě hovořit o protiprávním jednání na pracovišti, včetně obtěžování, diskriminace nebo jiného jednání, které považuje za nezákonné, ani oznámit podezření z protiprávního jednání příslušným orgánům, soudu nebo vedení SAMS.
5. Osobní údaje jsou chráněny podle §2 a §3 občanského zákoníku státu San Andreas; neoprávněné nakládání s nimi může být podle §13 trestního zákoníku státu San Andreas trestným činem.

## Článek III | Náhrada škody
1. Strany se shodují, že škodu, kterou SAMS a jejím pacientům způsobí porušení mlčenlivosti, nelze předem přesně vyčíslit. Sjednávají proto náhradu škody ve výši **{{pokuta}}** za každé porušení, kterou považují za přiměřený odhad této škody.
2. Zaplacením sjednané náhrady škody není dotčena trestní odpovědnost podle zákonů státu San Andreas.

## Článek IV | Trvání dohody
1. Dohoda se uzavírá {{doba}} s účinností od {{od}}.

## Článek V | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Smlouva se řídí právním řádem státu San Andreas. Spory ze smlouvy se strany nejprve pokusí vyřešit smírně; nepodaří-li se to, rozhodne je soud v občanském soudním řízení podle §19 a násl. občanského zákoníku státu San Andreas.
3. Strany prohlašují, že údaje, které ve smlouvě uvedly, jsou pravdivé a úplné. Úmyslné zatajení rozhodujícího údaje nebo uvedení nepravdivého údaje při uzavírání smlouvy je smluvním podvodem podle §27 trestního zákoníku státu San Andreas.
4. Ukáže-li se některé ustanovení smlouvy neplatným nebo nevymahatelným, ostatní ustanovení zůstávají v platnosti a strany je nahradí ustanovením, které nejlépe odpovídá jejich původnímu záměru.
5. Smlouva představuje úplnou dohodu stran o jejím předmětu. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
6. Strany souhlasí s uzavřením smlouvy v elektronické podobě. Elektronický podpis ověřený přes online ID má stejné účinky jako podpis vlastnoruční.
7. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám trvale přístupná online, i po skončení své platnosti. Každá strana může kdykoli ověřit její znění a stav; na žádost druhé strany jí SAMS vydá ověřené znění smlouvy.
8. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', updated_at = '2026-10-09T12:00:00.000Z' WHERE id = 'tpl-mlcenlivost' AND updated_by_name IS NULL;

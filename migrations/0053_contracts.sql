-- Smlouvy: templates admins edit on the web, and issued contracts.
-- An issued contract keeps a snapshot of the template text it was made from,
-- so editing a template never changes contracts that already exist.
CREATE TABLE contract_templates (
  id TEXT PRIMARY KEY,
  key TEXT,
  title TEXT NOT NULL,
  subtitle TEXT,
  description TEXT,
  sams_label TEXT NOT NULL DEFAULT 'SAMS',
  party_label TEXT NOT NULL DEFAULT 'Druhá strana',
  party_short TEXT NOT NULL DEFAULT 'druhá strana',
  default_months INTEGER NOT NULL DEFAULT 1,   -- 0 = indefinite by default
  fields TEXT NOT NULL DEFAULT '[]',           -- JSON: [{key,label,type,default,options}]
  body TEXT NOT NULL,                          -- markdown with {{placeholders}}
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  updated_by_name TEXT
);

CREATE TABLE contracts (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,
  template_id TEXT,
  title TEXT NOT NULL,
  subtitle TEXT,
  sams_label TEXT NOT NULL,
  party_label TEXT NOT NULL,
  party_short TEXT NOT NULL,
  body TEXT NOT NULL,                          -- template text snapshot
  values_json TEXT NOT NULL DEFAULT '{}',
  fields_json TEXT NOT NULL DEFAULT '[]',        -- field definitions snapshot
  party_kind TEXT NOT NULL DEFAULT 'org',      -- org | person
  party_name TEXT NOT NULL,
  party_address TEXT,
  party_rep TEXT,
  party_rep_role TEXT,
  valid_from TEXT NOT NULL,                    -- YYYY-MM-DD
  valid_to TEXT,                               -- YYYY-MM-DD, NULL = indefinite
  issued_by_id TEXT,
  issued_by_name TEXT NOT NULL,
  issued_by_role TEXT,
  created_at TEXT NOT NULL,
  public_token TEXT NOT NULL UNIQUE,
  signed_at TEXT,
  signed_name TEXT,
  signed_role TEXT,
  cancelled_at TEXT,
  cancelled_by_name TEXT,
  cancel_reason TEXT,
  reminded_at TEXT
);
CREATE INDEX idx_contracts_valid_to ON contracts(valid_to);

INSERT INTO contract_templates (id, key, title, subtitle, description, sams_label, party_label, party_short, default_months, fields, body, sort_order, active, updated_at) VALUES ('tpl-pojisteni', 'pojisteni', 'Smlouva o nadstandardním zdravotním pojištění', 'uzavřená podle §11 písm. B) zákona o zdravotní péči státu San Andreas', 'Pojištění pro organizaci (např. PD mimo službu) nebo jednotlivce. Měsíční pojistné, bez prodloužení zaniká.', 'Pojistitel', 'Pojistník', 'pojistník', 1, '[{"key": "rozsah", "label": "Koho se pojištění týká", "type": "text", "default": "příslušníky SASP mimo výkon služby"}, {"key": "pocet", "label": "Počet pojištěných osob", "type": "number", "default": "10"}, {"key": "cena", "label": "Pojistné za osobu a měsíc", "type": "money", "default": "500"}, {"key": "kryti", "label": "Co pojištění kryje (každá položka na nový řádek)", "type": "list", "default": "přednostní ošetření\nbezplatnou hospitalizaci a operační zákroky\nošetření v soukromých prostorách SAMS\nbezplatné kontrolní vyšetření"}, {"key": "splatnost", "label": "Splatnost pojistného", "type": "select", "default": "do 7. dne každého měsíce", "options": ["do 7. dne každého měsíce", "vždy předem k 1. dni měsíce", "jednorázově předem za celou dobu"]}]', 'Smluvní strany uzavírají níže uvedeného dne, měsíce a roku tuto smlouvu:

## Článek I | Předmět smlouvy
1. Předmětem smlouvy je nadstandardní zdravotní pojištění, které SAMS poskytuje osobám, na něž se smlouva vztahuje: {{rozsah}} (dále jen „pojištěné osoby“), a to v počtu {{pocet}}.
2. Nadstandardní pojištění nenahrazuje základní zdravotní péči, která je podle §11 písm. A) zákona o zdravotní péči dostupná všem občanům bezplatně.
3. Seznam pojištěných osob předá pojistník SAMS nejpozději v den počátku pojištění a jeho změny oznamuje bez zbytečného odkladu.

## Článek II | Rozsah pojištění
1. Pojištěným osobám SAMS po dobu trvání smlouvy zajistí:
   {{kryti|seznam}}
2. Pojištěná osoba se při ošetření prokáže jménem a příslušností k pojistníkovi; SAMS ověří platnost pojištění ve svém systému.
3. Pojištění se nevztahuje na úkony, které jsou podle zákona bezplatné pro všechny, ani na ošetření zranění způsobeného při páchání trestné činnosti.

## Článek III | Pojistné a platební podmínky
1. Pojistné činí {{cena}} za jednu pojištěnou osobu a měsíc, tj. **{{= pocet * cena | $}} měsíčně** a **{{= pocet * cena * mesice | $}} za celou dobu trvání smlouvy**.
2. Pojistné je splatné {{splatnost}}, a to převodem na účet SAMS nebo v hotovosti proti potvrzení.
3. Je-li pojistník v prodlení s platbou déle než 7 dní, SAMS může poskytování nadstandardní péče do zaplacení pozastavit.

## Článek IV | Doba trvání
1. Smlouva se uzavírá na dobu určitou od {{od}} do {{do}}.
2. V souladu s §11 písm. B) bod 3 zákona o zdravotní péči pojištění uplynutím sjednané doby zaniká, pokud se strany písemně nedohodnou na jeho prodloužení.
3. Kterákoli strana může smlouvu vypovědět písemně; výpověď je účinná ke konci kalendářního měsíce, v němž byla doručena. Zaplacené pojistné za probíhající měsíc se nevrací.

## Článek V | Ochrana údajů a mlčenlivost
1. SAMS zpracovává osobní a zdravotní údaje pojištěných osob jen v rozsahu nezbytném pro plnění smlouvy a je vázána mlčenlivostí podle svých interních předpisů a zákonů státu San Andreas.
2. Pojistník nemá nárok na informace o zdravotním stavu pojištěných osob bez jejich souhlasu.

## Článek VI | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
3. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám přístupná online. Každá strana může kdykoli ověřit její aktuální znění a stav.
4. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', 10, 1, '2026-10-09T00:00:00.000Z');
INSERT INTO contract_templates (id, key, title, subtitle, description, sams_label, party_label, party_short, default_months, fields, body, sort_order, active, updated_at) VALUES ('tpl-akce', 'akce', 'Smlouva o zdravotnickém zajištění akce', 'o poskytnutí zdravotnického dozoru a první pomoci při akci', 'Zdravotnický dozor na závodech, koncertech, firemních akcích nebo shromážděních.', 'Poskytovatel', 'Objednatel', 'objednatel', 1, '[{"key": "akce", "label": "Název akce", "type": "text", "default": "Závod Los Santos Grand Prix"}, {"key": "misto", "label": "Místo konání", "type": "text", "default": "LS Speedway, Los Santos"}, {"key": "termin", "label": "Termín a čas (text)", "type": "text", "default": "17. 10. 2026 od 18:00 do 23:00"}, {"key": "ucastnici", "label": "Předpokládaný počet účastníků a diváků", "type": "number", "default": "150"}, {"key": "zachranari", "label": "Počet zdravotníků SAMS na místě", "type": "number", "default": "4"}, {"key": "vozidla", "label": "Vozidla a vybavení", "type": "list", "default": "1× sanitka\n1× QRV s vybavením pro neodkladnou resuscitaci"}, {"key": "cena", "label": "Cena za zajištění (celkem)", "type": "money", "default": "15000"}, {"key": "splatnost", "label": "Splatnost", "type": "select", "default": "předem, nejpozději v den konání akce", "options": ["předem, nejpozději v den konání akce", "do 3 dnů po skončení akce"]}]', 'Smluvní strany uzavírají níže uvedeného dne, měsíce a roku tuto smlouvu:

## Článek I | Předmět smlouvy
1. Poskytovatel se zavazuje zajistit zdravotnický dozor a poskytování první pomoci při akci **{{akce}}**, která se koná v místě {{misto}} v termínu {{termin}}.
2. Objednatel očekává přibližně {{ucastnici}} účastníků a diváků.

## Článek II | Rozsah zajištění
1. Poskytovatel zajistí přítomnost {{zachranari}} zdravotníků SAMS po celou dobu konání akce.
2. Na místě budou k dispozici:
   {{vozidla|seznam}}
3. Zdravotníci poskytují první pomoc a neodkladnou péči; pacienty, kteří potřebují další léčbu, převezou do zdravotnického zařízení SAMS.
4. Zdravotníci SAMS se na místě řídí svými interními předpisy a pokyny velitele zásahu; do organizace akce nezasahují, pokud to nevyžaduje bezpečnost osob.

## Článek III | Povinnosti objednatele
1. Objednatel zajistí pro zdravotníky vyhrazené stanoviště a volnou příjezdovou cestu pro sanitní vozidla.
2. Objednatel bez zbytečného odkladu informuje poskytovatele o změně termínu, místa nebo rozsahu akce.
3. Objednatel odpovídá za bezpečnost akce; poskytovatel neodpovídá za škody, které nevznikly jeho zaviněním.

## Článek IV | Cena a platební podmínky
1. Cena za zdravotnické zajištění akce činí **{{cena}}**.
2. Cena je splatná {{splatnost}}.
3. Zruší-li objednatel akci méně než 24 hodin před jejím začátkem, uhradí poskytovateli polovinu sjednané ceny.

## Článek V | Doba trvání
1. Smlouva se uzavírá na dobu od {{od}} do {{do}} a zaniká splněním závazků obou stran.

## Článek VI | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
3. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám přístupná online. Každá strana může kdykoli ověřit její aktuální znění a stav.
4. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', 20, 1, '2026-10-09T00:00:00.000Z');
INSERT INTO contract_templates (id, key, title, subtitle, description, sams_label, party_label, party_short, default_months, fields, body, sort_order, active, updated_at) VALUES ('tpl-skoleni', 'skoleni', 'Smlouva o školení první pomoci', 'o provedení odborného školení první pomoci a neodkladné péče', 'Školení pro SASP, SAFR, bezpečnostní agentury nebo firmy.', 'Školitel', 'Objednatel', 'objednatel', 1, '[{"key": "temata", "label": "Témata školení (každé na nový řádek)", "type": "list", "default": "základní neodkladná resuscitace (KPR)\nzástava masivního krvácení a použití turniketu\nzotavovací poloha a péče o bezvědomého\npřivolání záchranné služby a předání pacienta"}, {"key": "ucastnici", "label": "Počet účastníků", "type": "number", "default": "12"}, {"key": "termin", "label": "Termín a čas (text)", "type": "text", "default": "20. 10. 2026 od 19:00, cca 2 hodiny"}, {"key": "misto", "label": "Místo konání", "type": "text", "default": "Pillbox Hill Medical Center, školicí místnost"}, {"key": "cena", "label": "Cena za účastníka", "type": "money", "default": "800"}, {"key": "osvedceni", "label": "Osvědčení", "type": "select", "default": "každý úspěšný absolvent obdrží osvědčení SAMS", "options": ["každý úspěšný absolvent obdrží osvědčení SAMS", "osvědčení se nevydává"]}]', 'Smluvní strany uzavírají níže uvedeného dne, měsíce a roku tuto smlouvu:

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
3. Školitel neodpovídá za to, jak účastníci získané znalosti použijí; osvědčení nenahrazuje zdravotnické vzdělání.

## Článek V | Doba trvání
1. Smlouva se uzavírá na dobu od {{od}} do {{do}} a zaniká provedením školení a zaplacením ceny.

## Článek VI | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
3. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám přístupná online. Každá strana může kdykoli ověřit její aktuální znění a stav.
4. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', 30, 1, '2026-10-09T00:00:00.000Z');
INSERT INTO contract_templates (id, key, title, subtitle, description, sams_label, party_label, party_short, default_months, fields, body, sort_order, active, updated_at) VALUES ('tpl-memorandum', 'memorandum', 'Memorandum o spolupráci', 'o vzájemné spolupráci a koordinaci činností', 'Nezávazná dohoda o spolupráci s jinou složkou (SASP, SAFR, úřad, firma).', 'Strana', 'Partner', 'partner', 0, '[{"key": "oblasti", "label": "Oblasti spolupráce (každá na nový řádek)", "type": "list", "default": "koordinace při společných zásazích a mimořádných událostech\nvzájemné předávání informací v rozsahu daném zákonem\nspolečný výcvik a cvičení\nškolení první pomoci pro příslušníky partnera"}, {"key": "kontakt_sams", "label": "Kontaktní osoba za SAMS", "type": "text", "default": "Chief of Staff SAMS"}, {"key": "kontakt_strana", "label": "Kontaktní osoba za partnera", "type": "text", "default": "Commander SASP"}]', 'Strany uzavírají toto memorandum o spolupráci (dále jen „memorandum“):

## Článek I | Účel memoranda
1. Účelem memoranda je vymezit oblasti, ve kterých budou strany spolupracovat, a zjednodušit jejich vzájemnou komunikaci.
2. Memorandum nezakládá finanční závazky stran a nenahrazuje povinnosti, které stranám ukládají zákony státu San Andreas.

## Článek II | Oblasti spolupráce
1. Strany budou spolupracovat zejména v těchto oblastech:
   {{oblasti|seznam}}
2. Konkrétní podmínky jednotlivých činností si strany mohou upravit samostatnou smlouvou.

## Článek III | Komunikace
1. Kontaktní osobou za SAMS je {{kontakt_sams}}, za partnera {{kontakt_strana}}.
2. Informace o zdravotním stavu pacientů si strany předávají výhradně v rozsahu, který dovoluje zákon a interní předpisy SAMS.

## Článek IV | Trvání memoranda
1. Memorandum se uzavírá {{doba}}.
2. Kterákoli strana může memorandum kdykoli ukončit písemným oznámením druhé straně.

## Článek V | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
3. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám přístupná online. Každá strana může kdykoli ověřit její aktuální znění a stav.
4. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', 40, 1, '2026-10-09T00:00:00.000Z');
INSERT INTO contract_templates (id, key, title, subtitle, description, sams_label, party_label, party_short, default_months, fields, body, sort_order, active, updated_at) VALUES ('tpl-dodavka', 'dodavka', 'Smlouva o poskytování služeb', 'o dodávce služeb nebo materiálu pro San Andreas Medical Services', 'Smlouva s externím dodavatelem — mechanik, dodavatel vybavení, úklid apod.', 'Objednatel', 'Dodavatel', 'dodavatel', 3, '[{"key": "predmet", "label": "Předmět plnění", "type": "textarea", "default": "servis a opravy služebních vozidel SAMS včetně pravidelné kontroly technického stavu"}, {"key": "cena", "label": "Cena", "type": "money", "default": "2500"}, {"key": "za", "label": "Cena se platí", "type": "select", "default": "za každý provedený úkon", "options": ["za každý provedený úkon", "týdně paušálem", "měsíčně paušálem", "jednorázově"]}, {"key": "lhuta", "label": "Lhůta pro plnění", "type": "text", "default": "do 24 hodin od nahlášení požadavku"}]', 'Smluvní strany uzavírají níže uvedeného dne, měsíce a roku tuto smlouvu:

## Článek I | Předmět smlouvy
1. Dodavatel se zavazuje pro SAMS zajišťovat: {{predmet}}.
2. Dodavatel plní požadavky SAMS {{lhuta}}, nedohodnou-li se strany v konkrétním případě jinak.

## Článek II | Cena a platební podmínky
1. Cena činí **{{cena}}** a hradí se {{za}}.
2. Dodavatel předloží SAMS fakturu nebo potvrzení o provedeném plnění; SAMS cenu uhradí do 7 dnů od jeho předložení.

## Článek III | Povinnosti stran
1. Dodavatel provádí plnění s odbornou péčí a odpovídá za jeho kvalitu.
2. Dodavatel zachovává mlčenlivost o všem, co se při plnění dozví o pacientech a vnitřních záležitostech SAMS.
3. SAMS umožní dodavateli přístup k vozidlům, prostorám nebo vybavení v rozsahu nutném pro plnění.

## Článek IV | Doba trvání
1. Smlouva se uzavírá na dobu od {{od}} do {{do}}.
2. Kterákoli strana může smlouvu vypovědět písemně s výpovědní lhůtou 7 dní.

## Článek V | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
3. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám přístupná online. Každá strana může kdykoli ověřit její aktuální znění a stav.
4. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', 50, 1, '2026-10-09T00:00:00.000Z');
INSERT INTO contract_templates (id, key, title, subtitle, description, sams_label, party_label, party_short, default_months, fields, body, sort_order, active, updated_at) VALUES ('tpl-mlcenlivost', 'mlcenlivost', 'Dohoda o mlčenlivosti', 'o ochraně důvěrných informací a zdravotních údajů', 'Pro nové zaměstnance nebo externisty, kteří přijdou do styku s pacientskými údaji.', 'SAMS', 'Zavázaná osoba', 'zavázaná osoba', 0, '[{"key": "duvod", "label": "Důvod přístupu k informacím", "type": "text", "default": "výkon práce pro San Andreas Medical Services"}, {"key": "informace", "label": "Na jaké informace se vztahuje", "type": "list", "default": "zdravotní stav, diagnózy a léčba pacientů\nosobní údaje pacientů a zaměstnanců SAMS\nvnitřní předpisy, postupy a záznamy SAMS\ninformace z výjezdů a zásahů"}, {"key": "pokuta", "label": "Smluvní pokuta za porušení", "type": "money", "default": "25000"}]', 'Strany uzavírají tuto dohodu o mlčenlivosti (dále jen „dohoda“):

## Článek I | Předmět dohody
1. Zavázaná osoba se v souvislosti s {{duvod}} dostane k důvěrným informacím SAMS a zavazuje se je chránit podle této dohody.
2. Důvěrnými informacemi se rozumí zejména:
   {{informace|seznam}}

## Článek II | Povinnosti zavázané osoby
1. Zavázaná osoba nesdělí důvěrné informace třetí osobě, nezveřejní je a nepoužije je k jinému účelu než k plnění svých úkolů pro SAMS.
2. Povinnost mlčenlivosti trvá i po skončení spolupráce se SAMS.
3. Povinnost mlčenlivosti se nevztahuje na případy, kdy informace vyžaduje soud nebo státní zástupce, nebo kdy s jejich sdělením souhlasí dotčená osoba.
4. Neoprávněné nakládání s osobními údaji může být podle §13 trestního zákoníku státu San Andreas trestným činem.

## Článek III | Smluvní pokuta
1. Poruší-li zavázaná osoba povinnost mlčenlivosti, zaplatí SAMS smluvní pokutu ve výši **{{pokuta}}** za každé porušení.
2. Zaplacením smluvní pokuty není dotčena odpovědnost podle zákonů státu San Andreas.

## Článek IV | Trvání dohody
1. Dohoda se uzavírá {{doba}} s účinností od {{od}}.

## Článek V | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
3. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám přístupná online. Každá strana může kdykoli ověřit její aktuální znění a stav.
4. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', 60, 1, '2026-10-09T00:00:00.000Z');

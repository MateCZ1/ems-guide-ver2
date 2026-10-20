-- Contract template: health cover for an agency's members (Government, SASP,
-- LSPD, SAFR or any other service) injured while on duty. Monthly premium per
-- person. Editable on the web like the others (Administrace → Smlouvy → Předlohy).
INSERT OR IGNORE INTO contract_templates (id, key, title, subtitle, description, sams_label, party_label, party_short, default_months, fields, body, sort_order, active, updated_at)
VALUES ('tpl-sluzba', 'sluzba', 'Smlouva o zdravotním zajištění během výkonu služby',
  'o ošetření příslušníků složky zraněných během výkonu služby podle §11 písm. B) zákona o zdravotní péči státu San Andreas',
  'Pro složky (Government, SASP, LSPD, SAFR nebo další): ošetření jejich příslušníků zraněných během výkonu služby. Měsíční pojistné za osobu.',
  'Pojistitel', 'Pojistník', 'pojistník', 3, '[{"key": "rozsah", "label": "Koho se zajištění týká", "type": "text", "default": "příslušníky a zaměstnance pojistníka"}, {"key": "pocet", "label": "Počet pojištěných osob", "type": "number", "default": "20"}, {"key": "cena", "label": "Pojistné za osobu a měsíc", "type": "money", "default": "300"}, {"key": "kryti", "label": "Co zajištění kryje (každá položka na nový řádek)", "type": "list", "default": "ošetření zranění utrpěných při zásahu (střelná, bodná a tržná poranění, popáleniny, zlomeniny)\npřevoz sanitním vozidlem z místa zásahu do zdravotnického zařízení SAMS\nnezbytná vyšetření (RTG, CT, SONO, krevní testy) a operační zákroky\nhospitalizaci včetně jednotky intenzivní péče\nkontrolní vyšetření a posouzení, zda se pojištěná osoba může vrátit do služby\npsychologickou podporu po traumatické události ve službě"}, {"key": "lhuta", "label": "Lhůta pro potvrzení výkonu služby", "type": "select", "default": "48 hodin od ošetření", "options": ["24 hodin od ošetření", "48 hodin od ošetření", "7 dnů od ošetření"]}, {"key": "splatnost", "label": "Splatnost pojistného", "type": "select", "default": "do 7. dne každého měsíce", "options": ["do 7. dne každého měsíce", "vždy předem k 1. dni měsíce", "jednorázově předem za celou dobu"]}, {"key": "kontakt", "label": "Kontaktní osoba pojistníka", "type": "text", "default": "velitel směny pojistníka"}]', 'Smluvní strany uzavírají níže uvedeného dne, měsíce a roku tuto smlouvu:

## Článek I | Předmět smlouvy
1. Předmětem smlouvy je zdravotní zajištění osob, na které se smlouva vztahuje: {{rozsah}} (dále jen „pojištěné osoby“), v počtu {{pocet}}, pro případ zranění nebo náhlého onemocnění **během výkonu služby** pro pojistníka.
2. Výkonem služby se rozumí plnění služebních úkolů pro pojistníka, včetně cesty k zásahu a zpět, a výcvik nebo cvičení, které pojistník nařídil.
3. Smlouva nenahrazuje základní zdravotní péči, která je podle §11 písm. A) zákona o zdravotní péči dostupná všem občanům bezplatně, ani nadstandardní zdravotní pojištění mimo výkon služby.
4. SAMS poskytuje zajištění jako zdravotnické zařízení s licencí HC-96 podle §11 písm. B) a C) zákona o zdravotní péči.

## Článek II | Rozsah zajištění
1. Pojištěné osobě, která se zraní nebo náhle onemocní během výkonu služby, SAMS zajistí:
   {{kryti|seznam}}
2. Péče podle odstavce 1 je pro pojištěnou osobu bezplatná; její náklady jsou kryty pojistným podle článku IV.
3. Zajištění se nevztahuje na zranění, která pojištěná osoba utrpěla mimo výkon služby, při páchání trestné činnosti nebo pod vlivem alkoholu či jiných návykových látek. Taková péče se vyúčtuje podle ceníku SAMS.
4. Neodkladnou péči poskytuje SAMS každému pacientovi bez ohledu na to, zda je pojištěn, v jakém rozsahu a zda je pojistné zaplaceno. Pořadí ošetření akutních pacientů určuje výhradně jejich zdravotní stav; pojištění na ně nemá vliv.

## Článek III | Prokázání nároku
1. Pojistník předá SAMS seznam pojištěných osob nejpozději v den počátku zajištění a jeho změny oznamuje bez zbytečného odkladu.
2. Pojištěná osoba se při ošetření prokáže služebním průkazem, případně jménem a příslušností k pojistníkovi; SAMS ověří platnost zajištění ve svém systému.
3. Že ke zranění došlo během výkonu služby, potvrdí pojistník (nadřízený pojištěné osoby nebo záznam o zásahu) do {{lhuta}}. Nepotvrdí-li to pojistník včas, SAMS může ošetření vyúčtovat podle svého ceníku jako péči mimo výkon služby.

## Článek IV | Pojistné a platební podmínky
1. Pojistné činí {{cena}} za jednu pojištěnou osobu a měsíc, tj. **{{= pocet * cena | $}} měsíčně** a **{{= pocet * cena * mesice | $}} za celou dobu trvání smlouvy**.
2. Pojistné je splatné {{splatnost}}, a to převodem na účet SAMS nebo v hotovosti proti potvrzení.
3. Je-li pojistník v prodlení s platbou déle než 7 dní, SAMS může nové případy do zaplacení vyúčtovat podle svého ceníku. Neodkladná péče se nepozastavuje.

## Článek V | Součinnost a ochrana údajů
1. SAMS na žádost pojistníka vydá potvrzení o ošetření a o předpokládané době, po kterou pojištěná osoba nemůže vykonávat službu. Podrobné údaje o zdravotním stavu sděluje pojistníkovi jen se souhlasem pojištěné osoby.
2. O hospitalizaci pojištěné osoby, která se zranila během výkonu služby, SAMS bez zbytečného odkladu informuje kontaktní osobu pojistníka ({{kontakt}}), pokud s tím pojištěná osoba souhlasí nebo souhlas dát nemůže.
3. SAMS zpracovává osobní a zdravotní údaje pojištěných osob jen v rozsahu nezbytném pro plnění smlouvy, chrání je před neoprávněným zveřejněním nebo zneužitím podle §3 občanského zákoníku státu San Andreas a je vázána mlčenlivostí podle svých interních předpisů.

## Článek VI | Doba trvání
1. Smlouva se uzavírá {{doba}}, s účinností od {{od}}.
2. Kterákoli strana může smlouvu vypovědět písemně; výpověď je účinná ke konci kalendářního měsíce, v němž byla doručena. Zaplacené pojistné za probíhající měsíc se nevrací.
3. Péči o zranění, ke kterým došlo během výkonu služby za trvání smlouvy, SAMS dokončí i po jejím skončení.

## Článek VII | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Smlouva se řídí právním řádem státu San Andreas. Spory ze smlouvy se strany nejprve pokusí vyřešit smírně; nepodaří-li se to, rozhodne je soud v občanském soudním řízení podle §19 a násl. občanského zákoníku státu San Andreas.
3. Strany prohlašují, že údaje, které ve smlouvě uvedly, jsou pravdivé a úplné. Úmyslné zatajení rozhodujícího údaje nebo uvedení nepravdivého údaje při uzavírání smlouvy je smluvním podvodem podle §27 trestního zákoníku státu San Andreas.
4. Ukáže-li se některé ustanovení smlouvy neplatným nebo nevymahatelným, ostatní ustanovení zůstávají v platnosti a strany je nahradí ustanovením, které nejlépe odpovídá jejich původnímu záměru.
5. Smlouva představuje úplnou dohodu stran o jejím předmětu. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
6. Strany souhlasí s uzavřením smlouvy v elektronické podobě. Elektronický podpis ověřený přes online ID má stejné účinky jako podpis vlastnoruční.
7. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám trvale přístupná online, i po skončení své platnosti. Každá strana může kdykoli ověřit její znění a stav; na žádost druhé strany jí SAMS vydá ověřené znění smlouvy.
8. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', 15, 1, '2026-10-20T12:00:00.000Z');

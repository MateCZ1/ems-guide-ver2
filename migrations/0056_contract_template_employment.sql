-- New contract template: Pracovní smlouva.
INSERT OR IGNORE INTO contract_templates (id, key, title, subtitle, description, sams_label, party_label, party_short, default_months, fields, body, sort_order, active, updated_at) VALUES ('tpl-pracovni', 'pracovni', 'Pracovní smlouva', 'o přijetí do služebního poměru u San Andreas Medical Services', 'Pro členy EMS: zařazení, zkušební doba, plat, povinnosti, kázeň a skončení. Na dobu neurčitou.', 'Zaměstnavatel', 'Zaměstnanec', 'zaměstnanec', 0, '[{"key": "funkce", "label": "Funkce (hodnost)", "type": "text", "default": "Emergency Medical Technician (EMT)"}, {"key": "oddeleni", "label": "Oddělení / útvar", "type": "text", "default": "výjezdová služba"}, {"key": "zkusebni", "label": "Zkušební doba", "type": "select", "default": "30 dní", "options": ["14 dní", "30 dní", "60 dní", "90 dní"]}, {"key": "plat", "label": "Plat", "type": "text", "default": "podle platného platového řádu SAMS pro funkci zaměstnance"}, {"key": "vyplata", "label": "Výplata", "type": "select", "default": "jednou týdně", "options": ["jednou týdně", "jednou za dva týdny", "jednou měsíčně"]}, {"key": "sluzba", "label": "Rozsah služby", "type": "text", "default": "pravidelná účast ve službě v rozsahu stanoveném vedením SAMS"}, {"key": "vypoved", "label": "Výpovědní lhůta pro zaměstnance", "type": "select", "default": "7 dní", "options": ["3 dny", "7 dní", "14 dní"]}]', 'Smluvní strany uzavírají níže uvedeného dne, měsíce a roku tuto smlouvu:

## Článek I | Předmět smlouvy
1. SAMS je státní záchranná složka, která podle §13 zákona o zdravotní péči spravuje státní zdravotnická zařízení a podléhá dozoru Department of Health podle §16 zákona o správě a odpovědnosti státu San Andreas.
2. SAMS přijímá zaměstnance do služebního poměru ve funkci **{{funkce}}**, útvar {{oddeleni}}, a zaměstnanec se zavazuje vykonávat službu podle této smlouvy, zákonů státu San Andreas a interních předpisů SAMS.
3. Služební poměr vzniká dnem {{od}} a uzavírá se {{doba}}. Změnu funkce nebo útvaru (povýšení, přeložení) provádí vedení SAMS písemně v informačním systému SAMS; tato smlouva tím zůstává v platnosti.

## Článek II | Předpoklady výkonu služby
1. Zaměstnanec prohlašuje, že má čistý trestní rejstřík, jak vyžaduje §13 písm. B) bod 3 zákona o zdravotní péči, a zavazuje se SAMS bez zbytečného odkladu oznámit každé zahájení trestního stíhání proti své osobě.
2. Zaměstnanec udržuje v platnosti osvědčení a oprávnění potřebná pro svou funkci, zejména licenci HC-96 nebo akreditaci, vyžaduje-li ji jeho činnost.
3. Podpisem této smlouvy zaměstnanec skládá služební slib: *„Slibuji, že budu dodržovat Ústavu a zákony státu San Andreas, budu poskytovat péči každému bez rozdílu, budu chránit důvěrné informace pacientů a svou službu budu vykonávat svědomitě a nestranně.“*
4. Zaměstnanec je pracovníkem pro mimořádné události. Při mimořádné události vyhlášené vedením SAMS nebo státem San Andreas může být povolán do služby i mimo svůj rozpis.

## Článek III | Zkušební doba a trvalé zařazení
1. Prvních {{zkusebni}} služebního poměru je zkušební doba. Během ní může kterákoli strana služební poměr ukončit bez udání důvodu oznámením druhé straně.
2. Po úspěšném uplynutí zkušební doby získává zaměstnanec trvalé zařazení. Od té doby lze služební poměr ze strany SAMS ukončit jen z důvodů a postupem podle článku VIII a IX.

## Článek IV | Plat a odměny
1. Zaměstnanci náleží plat {{plat}}. Plat se vyplácí {{vyplata}}.
2. Za mimořádné výkony může vedení SAMS přiznat prémie; jejich přiznání a výplata se evidují v informačním systému SAMS.
3. SAMS odměňuje stejnou práci stejně, bez ohledu na pohlaví, původ, náboženství nebo jiné osobní vlastnosti zaměstnance, v souladu s článkem 15 Ústavy státu San Andreas, podle něhož mají zaměstnanci právo na spravedlivou odměnu a důstojné pracovní podmínky.

## Článek V | Služba
1. Zaměstnanec vykonává službu v rozsahu: {{sluzba}}.
2. Nepřítomnost ve službě, o které ví předem, oznamuje zaměstnanec omluvenkou v informačním systému SAMS. Účast na povinných akcích a kontroly aktivity vyhlášené vedením je zaměstnanec povinen potvrdit.
3. SAMS zaměstnanci zajistí služební vybavení, uniformu a přístup k vozidlům potřebným pro výkon služby.

## Článek VI | Povinnosti zaměstnance
1. Zaměstnanec je povinen:
   - dodržovat interní předpisy SAMS a potvrzovat seznámení s jejich novými verzemi v informačním systému SAMS;
   - plnit pokyny nadřízených, které jsou v souladu se zákonem;
   - nosit ve službě předepsanou uniformu a nenosit ve službě zbraň;
   - mít během služby zapnutou lokalizaci (GPS), nestanoví-li vedení jinak;
   - zachovávat mlčenlivost o zdravotním stavu pacientů a o vnitřních záležitostech SAMS, a to i po skončení služebního poměru; osobní údaje chránit podle §2 a §3 občanského zákoníku státu San Andreas;
   - oznámit vedení SAMS střet zájmů a nevykonávat vedlejší činnost, která je se službou v SAMS neslučitelná, zejména soukromou zdravotnickou praxi bez souhlasu vedení nebo činnost pro zločinnou organizaci;
   - nepřijímat dary ani jiné výhody v souvislosti s výkonem služby;
   - šetrně zacházet se svěřeným majetkem SAMS.
2. Za škodu na svěřeném majetku odpovídá zaměstnanec jen tehdy, způsobil-li ji úmyslně nebo hrubou nedbalostí. Náklady, které zaměstnanci vzniknou při plnění pracovních úkolů, nese SAMS.

## Článek VII | Ochrana zaměstnance
1. SAMS zajišťuje pracoviště bez diskriminace a obtěžování. Zaměstnanec může stížnost podat vedení SAMS, a to i anonymně prostřednictvím zprávy vedení v informačním systému SAMS.
2. Zaměstnanec nesmí být postihován za to, že v dobré víře oznámil podezření z protiprávního jednání vedení SAMS, Department of Health nebo jiným příslušným orgánům.
3. Utrpí-li zaměstnanec úraz nebo onemocní v souvislosti s výkonem služby, SAMS mu poskytne bezplatné ošetření a po dobu léčení jej uvolní ze služby bez ztráty postavení.

## Článek VIII | Kázeň
1. Za porušení povinností může vedení SAMS uložit podle závažnosti ústní napomenutí, písemné napomenutí (disciplinární záznam), dočasné vyřazení ze služby, snížení hodnosti nebo propuštění.
2. Před uložením dočasného vyřazení ze služby, snížení hodnosti nebo propuštění zaměstnanec trvalého zařazení obdrží písemné oznámení důvodů včetně podkladů a má právo se k nim vyjádřit dříve, než vedení rozhodne.
3. Vyžaduje-li to bezpečnost pacientů nebo kolegů, může vedení zaměstnance až do rozhodnutí okamžitě dočasně vyřadit ze služby.
4. Proti rozhodnutí o snížení hodnosti nebo propuštění se zaměstnanec může do 7 dnů odvolat k řediteli SAMS.

## Článek IX | Skončení služebního poměru
1. Služební poměr skončí:
   - písemnou dohodou stran;
   - výpovědí zaměstnance s výpovědní lhůtou {{vypoved}};
   - ve zkušební době podle článku III odst. 1;
   - propuštěním podle článku VIII;
   - dnem, kdy zaměstnanec přestane splňovat podmínku čistého trestního rejstříku podle §13 písm. B) bod 3 zákona o zdravotní péči.
2. Při skončení služebního poměru zaměstnanec vrátí uniformu, vybavení, služební vozidla a průkazy a SAMS mu zruší přístup do informačního systému a služebních komunikačních kanálů.
3. Dlužný plat a přiznané, dosud nevyplacené prémie SAMS vyplatí nejpozději s nejbližší výplatou po skončení služebního poměru.

## Článek X | Závěrečná ustanovení
1. Smlouva nabývá platnosti a účinnosti dnem podpisu oběma smluvními stranami, nejdříve však dnem {{od}}.
2. Smlouva se řídí právním řádem státu San Andreas. Spory ze smlouvy se strany nejprve pokusí vyřešit smírně; nepodaří-li se to, rozhodne je soud v občanském soudním řízení podle §19 a násl. občanského zákoníku státu San Andreas.
3. Strany prohlašují, že údaje, které ve smlouvě uvedly, jsou pravdivé a úplné. Úmyslné zatajení rozhodujícího údaje nebo uvedení nepravdivého údaje při uzavírání smlouvy je smluvním podvodem podle §27 trestního zákoníku státu San Andreas.
4. Ukáže-li se některé ustanovení smlouvy neplatným nebo nevymahatelným, ostatní ustanovení zůstávají v platnosti a strany je nahradí ustanovením, které nejlépe odpovídá jejich původnímu záměru.
5. Smlouva představuje úplnou dohodu stran o jejím předmětu. Změny smlouvy lze činit pouze písemnými dodatky odsouhlasenými oběma stranami.
6. Strany souhlasí s uzavřením smlouvy v elektronické podobě. Elektronický podpis ověřený přes online ID má stejné účinky jako podpis vlastnoruční.
7. Smlouva je vedena elektronicky v informačním systému SAMS a je oběma stranám trvale přístupná online, i po skončení své platnosti. Každá strana může kdykoli ověřit její znění a stav; na žádost druhé strany jí SAMS vydá ověřené znění smlouvy.
8. Strany prohlašují, že si smlouvu přečetly, s jejím obsahem souhlasí a na důkaz toho připojují své podpisy.', 5, 1, '2026-10-09T13:00:00.000Z');

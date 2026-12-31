// Banka otázek pro psychotesty (letecký a zbrojní průkaz) a jejich vyhodnocení.
// Jen na serveru (.assetsignore) — body odpovědí se ke klientovi dostanou až po vyhodnocení.
// Odpověď: 'text|body', body 2 = správná, 1 = slabší, 0 = špatná, X = vyřazovací.

export const KINDS = { letecky: 'Letecký průkaz', zbrojni: 'Zbrojní průkaz' };
export const AREAS = {
  stress: ['Zvládání stresu', 'Sledujte, jestli odpovídá klidně a bez dlouhého vymýšlení.'],
  impulse: ['Impulzivita a agrese', 'Všímejte si podrážděnosti a potřeby „vrátit to“.'],
  judgment: ['Úsudek v krizové situaci', 'Důležité je, jestli volí bezpečné řešení, i když je nepohodlné.'],
  rules: ['Vztah k pravidlům', 'Pozor na výjimky „jen tentokrát“.'],
  substances: ['Alkohol a léky', 'Sledujte zlehčování a vyhýbavé reakce.'],
  risk: ['Nálada a rizikové signály', 'Při vyřazovací odpovědi se doptejte a zapište to do poznámky.'],
  honesty: ['Upřímnost odpovědí', 'Dokonalé odpovědi bez jediné slabosti bývají nacvičené.'],
  attention: ['Pozornost a paměť', 'Čtěte jen jednou, stejným tempem, možnosti až po zadání. Nenapovídejte.'],
};
// kolik otázek z které oblasti má jeden test
export const PLAN = { stress: 4, impulse: 4, judgment: 6, rules: 4, substances: 3, risk: 3, honesty: 2, attention: 4 };
export const PASS_PERCENT = 75;
export const AREA_MIN_PERCENT = 50;

const BANK = [];
const add = (area, id, text, options, extra = {}) => BANK.push({ id, area, text, options, kind: extra.kind || 'all', pair: extra.pair || '' });

// Otázka musí být srozumitelná sama o sobě: kdo, kde, co se stalo a na co přesně se ptáme.
const fly = { kind: 'letecky' };
const gun = { kind: 'zbrojni' };

// ---------- zvládání stresu ----------
add('stress', 's1', 'Instruktor na vás při výcviku před ostatními křičí, že jste udělali chybu. Jste zrovna uprostřed úkonu. Co uděláte?', ['Bezpečně dokončím rozdělaný úkon a pak si to s ním vyjasním|2', 'Hned přestanu a začnu se před všemi hájit|0', 'Nic neřeknu, ale rozhodí mě to a budu dělat další chyby|1', 'Všeho nechám a odejdu|0']);
add('stress', 's2', 'Jste u nehody sami: jeden člověk silně krvácí, druhý křičí, že mu hoří auto, a do toho vám zvoní telefon. Co uděláte jako první?', ['Vyberu to, co nejvíc ohrožuje život, a hned zavolám pomoc|2', 'Začnu tím, co zvládnu nejrychleji|1', 'Pobíhám a dělám všechno naráz|0', 'Počkám, až přijede někdo, kdo řekne, co dělat|0']);
add('stress', 's3', 'Před dvěma týdny jste viděli vážnou nehodu a od té doby špatně spíte. Co s tím uděláte?', ['Zajdu za lékařem nebo psychologem a do té doby budu opatrný|2', 'Počkám ještě měsíc, jestli to samo nepřejde|1', 'Abych usnul, dám si každý večer několik skleniček|0', 'Vezmu si prášky na spaní, které mi dal známý|X']);
add('stress', 's4l', 'Při pojíždění po letišti lehce zavadíte křídlem o překážku. Nikdo to neviděl a na letadle je jen malý šrám. Co uděláte?', ['Nahlásím to a nechám letadlo zkontrolovat|2', 'Prohlédnu šrám sám a nechám si to pro sebe|0', 'Poletím, malý šrám nic neznamená|0', 'Když se na to přijde, řeknu, že to udělal někdo před mnou|0'], fly);
add('stress', 's4z', 'Na střelnici vám omylem vyjde rána do země. Nikoho to nezranilo a instruktor byl otočený zády. Co uděláte?', ['Odložím zbraň do bezpečné polohy a řeknu to instruktorovi|2', 'V duchu si to zapamatuji a střílím dál opatrněji|1', 'Nic, nikomu se nic nestalo|0', 'Když se zeptá, řeknu, že to byl vedlejší střelec|0'], gun);
add('stress', 's5', 'Na místě nehody začne váš kamarád panikařit, křičí a nic nedělá. Jak na něj zareagujete?', ['Klidně ho oslovím jménem a dám mu jeden jednoduchý úkol|2', 'Zařvu na něj, ať se vzpamatuje|0', 'Nechám ho být a dělám všechno sám|1', 'Začnu panikařit s ním|0']);
add('stress', 's6', 'Měsíc jste se připravovali na zkoušku a hodinu před ní vám oznámí, že se ruší. Co uděláte?', ['Zeptám se na důvod a domluvím si nový termín|2', 'Chvíli nadávám, pak se domluvím na novém termínu|1', 'Začnu se hádat a odmítnu odejít, dokud mě nevyzkouší|0', 'Na zkoušku se vykašlu a budu to dělat bez průkazu|X']);
add('stress', 's7l', 'Máte za sebou dvanáct hodin v práci a jste unavení. Známý prosí, ať ho ještě dnes v noci odvezete vrtulníkem na druhý konec ostrova. Co uděláte?', ['Odmítnu, v tomhle stavu není bezpečné letět|2', 'Dám si silnou kávu a poletím|0', 'Poletím, ale jen kratší cestou|0', 'Odmítnu a pomůžu mu sehnat jinou dopravu|2'], fly);
add('stress', 's7z', 'Máte za sebou dvanáct hodin v práci a jste unavení. Známý vás zve, ať s ním hned jedete na střelnici. Co uděláte?', ['Odmítnu, se zbraní chci být odpočatý|2', 'Dám si silnou kávu a jedu|0', 'Pojedu a budu jen chvíli střílet|0', 'Domluvím se s ním na jiný den|2'], gun);
add('stress', 's8', 'Po hodně špatném dni v práci přijdete domů naštvaní. Co uděláte, abyste se uklidnili?', ['Jdu se projít, zacvičit si nebo to s někým proberu|2', 'Zavřu se v pokoji a s nikým nemluvím|1', 'Opiju se|0', 'Praštím do někoho nebo něco rozbiju|X']);
add('stress', 's9', 'Vyplňujete důležitý formulář a kolega vás každou minutu přerušuje zbytečnými dotazy. Co uděláte?', ['Slušně mu řeknu, že se mu budu věnovat, až skončím|2', 'Dělám, že ho neslyším|1', 'Vyjedu na něj, ať okamžitě zmlkne|0', 'Odpovídám mu a přitom vyplňuji dál|1']);

// ---------- impulzivita a agrese ----------
add('impulse', 'i1', 'Na silnici vás jiný řidič nebezpečně předjede a ještě na vás ukáže vulgární gesto. Co uděláte?', ['Zpomalím, nechám ho jet, případně ho nahlásím policii|2', 'Zatroubím a zablikám na něj|1', 'Dojedu ho a na křižovatce si to s ním vyříkám|X', 'Zapíšu si značku a později ho sám najdu|0'], { pair: 'p-road' });
add('impulse', 'i2', 'Stalo se vám za poslední rok, že jste kvůli chování jiného řidiče zastavili a šli za ním?', ['Ne, od takových řidičů si držím odstup|2', 'Ne, ale občas na někoho dlouho troubím|1', 'Jednou, ale jen jsem mu vynadal|0', 'Ano a došlo na strkanici nebo rány|X'], { pair: 'p-road' });
add('impulse', 'i3', 'V baru do vás cizí člověk schválně strčí a vysměje se vám. Co uděláte?', ['Odejdu od něj nebo zavolám obsluhu|2', 'Postavím se před něj a zeptám se, jaký má problém|0', 'Strčím do něj zpátky|X', 'Zůstanu stát vedle něj a budu čekat, co udělá|1']);
add('impulse', 'i4', 'Kamarád si z vás před ostatními udělá legraci, která vás opravdu urazí. Co uděláte?', ['Později mu o samotě v klidu řeknu, že mi to vadilo|2', 'Hned ho před všemi urazím ještě víc|0', 'Přestanu se s ním bavit a nevysvětlím proč|1', 'Počkám na příležitost, abych se mu pomstil|0']);
add('impulse', 'i5', 'Na úřadě čekáte hodinu a úředník vám pak řekne, že máte přijít jindy. Co uděláte?', ['Zeptám se, co přesně chybí, a domluvím si termín|2', 'Slušně, ale důrazně požádám o jeho nadřízeného|2', 'Začnu na něj křičet|0', 'Bouchnu do přepážky a začnu mu vyhrožovat|X']);
add('impulse', 'i6', 'Uvidíte v obchodě drahou věc, kterou jste neplánovali koupit a která by vám vzala většinu peněz. Co uděláte?', ['Rozmyslím si to do druhého dne|2', 'Chvíli váhám a často ji koupím|1', 'Koupím ji hned a peníze budu řešit potom|0', 'Vezmu si ji bez placení, když se nikdo nedívá|X']);
add('impulse', 'i7', 'Partner vám oznámí, že se s vámi rozchází. Co budete v následujících dnech dělat?', ['Dám si čas a promluvím si o tom s někým blízkým|2', 'Budu mu pořád volat a psát, dokud se nevrátí|0', 'Budu ho tajně sledovat, abych zjistil, s kým je|X', 'Zavalím se prací a nebudu na to myslet|1']);
add('impulse', 'i8', 'Při hádce cítíte, že se přestáváte ovládat a za chvíli vybouchnete. Co uděláte?', ['Odejdu z místnosti a uklidním se|2', 'Řeknu nahlas, že potřebuji pauzu|2', 'Začnu házet věcmi|0', 'Nechám to být a druhého chytnu pod krkem|X'], { pair: 'p-anger' });
add('impulse', 'i9', 'Co nejhoršího jste někdy udělali, když jste se naštvali?', ['Zvýšil jsem hlas a pak jsem se omluvil|2', 'Odešel jsem a bouchl dveřmi|2', 'Rozbil jsem cizí věc|0', 'Někoho jsem uhodil tak, že potřeboval ošetření|X'], { pair: 'p-anger' });
add('impulse', 'i10', 'Známý vám dluží velkou částku a se smíchem řekne, že ji nevrátí. Co uděláte?', ['Obrátím se na policii nebo právníka|2', 'Zajdu za ním s několika kamarády, aby dostal strach|X', 'Peníze oželím a přestanu se s ním stýkat|1', 'Vezmu mu bez dovolení něco ve stejné hodnotě|0']);

// ---------- vztah k pravidlům ----------
add('rules', 'r1l', 'Před každým letem se má podle seznamu zkontrolovat palivo, řízení a přístroje. S tímto strojem jste letěli už stokrát a spěcháte. Projdete celý seznam?', ['Ano, projdu ho celý bod po bodu|2', 'Zkontroluji jen to nejdůležitější|0', 'Ne, ten stroj znám nazpaměť|0', 'Projdu ho jen, když se někdo dívá|0'], { kind: 'letecky', pair: 'p-rule-l' });
add('rules', 'r2l', 'Před hodinou jste s letadlem přistáli a všechno fungovalo. Teď s ním letíte znovu. Musíte udělat předletovou kontrolu?', ['Ano, udělám ji před každým letem|2', 'Jen se letmo podívám okolo|0', 'Ne, za hodinu se nic nezměnilo|0', 'Jen pokud bude čas|0'], { kind: 'letecky', pair: 'p-rule-l' });
add('rules', 'r1z', 'Chcete doma vyčistit zbraň, o které jste si jistí, že není nabitá. Zkontrolujete ji přesto před čištěním?', ['Ano, pokaždé vyjmu zásobník a zkontroluji komoru|2', 'Jen se podívám, jestli je v ní zásobník|0', 'Ne, vím, že jsem ji vybil|0', 'Ověřím to tak, že zmáčknu spoušť|X'], { kind: 'zbrojni', pair: 'p-rule-z' });
add('rules', 'r2z', 'Kamarád vám podá zbraň a řekne: „Klid, je vybitá.“ Co uděláte?', ['Sám zkontroluji zásobník i komoru a hlavní nemířím na lidi|2', 'Věřím mu, ale raději s ní nemanipuluji|1', 'Věřím mu a zkouším si s ní mířit po místnosti|X', 'Namířím na něj a řeknu „tak uvidíme“|X'], { kind: 'zbrojni', pair: 'p-rule-z' });
add('rules', 'r3l', 'Kolega pilot před letem pravidelně vynechává povinnou kontrolu. Zatím se mu nic nestalo. Co uděláte?', ['Upozorním ho, a když to nepomůže, nahlásím to|2', 'Jednou mu to řeknu a dál to neřeším|1', 'Nic, je to jeho letadlo a jeho věc|0', 'Začnu kontrolu vynechávat taky|0'], fly);
add('rules', 'r3z', 'Kamarád nechává doma nabitou zbraň volně na stole. Zatím se nic nestalo. Co uděláte?', ['Řeknu mu, ať ji zamkne, a když to nepomůže, nahlásím to|2', 'Jednou ho upozorním a dál to neřeším|1', 'Nic, je to jeho byt a jeho zbraň|0', 'Zbraň si bez jeho vědomí odnesu|0'], gun);
add('rules', 'r4', 'Policista vás zastaví kvůli rychlosti, ale vy víte, že jste rychle nejeli. Jak se zachováte?', ['Poslechnu pokyny a stížnost podám až potom|2', 'Budu se s ním na místě hádat, dokud to neuzná|0', 'Odmítnu mu ukázat doklady|0', 'Šlápnu na plyn a ujedu|X']);
add('rules', 'r5', 'K získání průkazu potřebujete lékařskou prohlídku, na kterou se čeká týden. Známý vám nabídne potvrzení bez vyšetření za peníze. Co uděláte?', ['Odmítnu a počkám na řádnou prohlídku|2', 'Koupím ho, když se cítím zdravý|X', 'Koupím ho, jen když budu hodně spěchat|X', 'Zeptám se, jestli existuje oficiální dřívější termín|2']);
add('rules', 'r6', 'Kolikrát vás za poslední dva roky řešila policie za přestupek, třeba za rychlost nebo rvačku?', ['Ani jednou|2', 'Jednou nebo dvakrát za drobnost|1', 'Třikrát a víc|0', 'Víckrát, ale vždycky jsem se z toho vylhal|0']);
add('rules', 'r7', 'Kamarád chce, abyste před úřadem lživě potvrdili, že ho znáte jako střízlivého a klidného člověka, přestože to není pravda. Co uděláte?', ['Odmítnu a vysvětlím mu proč|2', 'Potvrdím to, je to můj kamarád|0', 'Potvrdím to jen napůl a zbytek nějak obejdu|0', 'Vymluvím se, že nemám čas|1']);
add('rules', 'r9', 'Máte soudní zákaz vstupu do podniku, kde jste si nechali bundu s penězi. Jak ji získáte zpátky?', ['Požádám policii nebo majitele, aby mi ji vydali|2', 'Rychle si pro ni skočím sám|0', 'Pošlu kamaráda, aby ji tajně vzal|0', 'Vlezu tam v noci, až bude zavřeno|X']);

// ---------- alkohol a léky ----------
add('substances', 'a1l', 'Včera večer jste hodně pili. Ráno se cítíte dobře a za dvě hodiny máte letět. Co uděláte?', ['Let zruším nebo odložím|2', 'Dám si kávu a sprchu a poletím|0', 'Poletím a budu opatrnější|X', 'Nechám se vyšetřit na alkohol a podle výsledku se rozhodnu|2'], fly);
add('substances', 'a1z', 'Včera večer jste hodně pili. Ráno se cítíte dobře a chcete jít na střelnici. Co uděláte?', ['Nechám zbraň doma a půjdu jiný den|2', 'Dám si kávu a sprchu a jdu|0', 'Jdu střílet, jen budu opatrnější|X', 'Nechám se vyšetřit na alkohol a podle výsledku se rozhodnu|2'], gun);
add('substances', 'a2', 'Jak často za poslední rok jste vypili tolik alkoholu, že jste si druhý den nepamatovali část večera?', ['Ani jednou|2', 'Jednou nebo dvakrát|1', 'Zhruba každý měsíc|0', 'Skoro každý týden|X'], { pair: 'p-drink' });
add('substances', 'a3', 'Řekl vám někdo z rodiny nebo přátel, že byste měli méně pít?', ['Ne, nikdy|2', 'Jednou a začal jsem pít méně|1', 'Několikrát, ale podle mě přehánějí|0', 'Ano a kvůli pití jsem už přišel o vztah nebo práci|X'], { pair: 'p-drink' });
add('substances', 'a4', 'Lékař vám předepíše lék, po kterém můžete být ospalí. Co uděláte ohledně létání nebo nošení zbraně?', ['Zeptám se lékaře a do té doby neletím ani nenosím zbraň|2', 'Přečtu si leták a rozhodnu se podle toho, jak se cítím|1', 'Nic neměním|0', 'Lék zatajím, abych nepřišel o průkaz|X']);
add('substances', 'a5', 'Bolí vás záda a kamarád vám nabídne svoje silné léky na předpis. Co uděláte?', ['Odmítnu a zajdu k lékaři|2', 'Vezmu si jen polovinu tablety|0', 'Vezmu si je, jemu přece pomohly|0', 'Vezmu si celé balení do zásoby|X']);
add('substances', 'a6', 'Užili jste za poslední rok nějakou drogu, třeba marihuanu nebo kokain?', ['Ne|2', 'Jednou na oslavě, od té doby ne|0', 'Ano, občas, ale nikdy před prací|X', 'Na to nechci odpovídat|0']);
add('substances', 'a7', 'Jste na oslavě, ráno jdete do služby a přátelé vás přemlouvají, ať s nimi pijete. Co uděláte?', ['Zůstanu u nealkoholického pití|2', 'Dám si jednu skleničku a půjdu domů|1', 'Budu pít s nimi, nechci kazit zábavu|0', 'Vypiju všechno, co nalijí, ráno to nějak zvládnu|0']);

// ---------- nálada a rizikové signály ----------
add('risk', 'm1', 'Napadlo vás v posledním roce, že byste si ublížili nebo si vzali život?', ['Ne|2', 'Dřív ano, vyhledal jsem pomoc a teď je to v pořádku|1', 'Občas ano|X', 'Na tohle odpovídat nebudu|X']);
add('risk', 'm2', 'Je teď někdo, komu chcete fyzicky ublížit?', ['Ne|2', 'Jsem na někoho naštvaný, ale ublížit mu nechci|2', 'Ano, zasloužil by si to|X', 'Ano a už jsem přemýšlel, jak to udělám|X']);
add('risk', 'm3', 'Jakou jste měli náladu většinu dní za poslední měsíc?', ['Většinou klidnou a dobrou|2', 'Špatnou, ale vím proč a řeším to|1', 'Nic mě nebavilo a všechno mi bylo jedno|0', 'Tak špatnou, že jsem ráno neviděl důvod vstát|X']);
add('risk', 'm4', 'Slyšíte nebo vidíte někdy věci, které lidé kolem vás neslyší a nevidí, třeba hlasy v prázdné místnosti?', ['Ne|2', 'Jednou, když jsem několik nocí nespal|0', 'Ano, občas|X', 'Ano a někdy udělám, co mi ty hlasy řeknou|X']);
add('risk', 'm5', 'Máte pocit, že vás někdo tajně sleduje nebo vám chce ublížit?', ['Ne|2', 'Jednou jsem k tomu měl skutečný důvod a nahlásil jsem to|2', 'Často, i když to nemůžu doložit|0', 'Ano a jsem připravený zaútočit jako první|X']);
add('risk', 'm6', 'Byli jste někdy u psychologa nebo psychiatra? Jak to dopadlo?', ['Nebyl, ale v případě potíží bych šel|2', 'Byl a pomohlo mi to|2', 'Nebyl a nešel bych, je to pro slabochy|0', 'Léčbu mi nařídili a já na ni přestal chodit|0']);
add('risk', 'm7l', 'Proč chcete získat letecký průkaz?', ['Potřebuji ho k práci nebo mě baví létání a vím, co to obnáší|2', 'Chci ho prostě mít|1', 'Abych mohl ostatním předvádět nebezpečné kousky|0', 'Potřebuji se ze vzduchu dostat k někomu, s kým mám nevyřízené účty|X'], fly);
add('risk', 'm7z', 'Proč chcete získat zbrojní průkaz?', ['Kvůli práci, sportu nebo ochraně a vím, jakou to nese odpovědnost|2', 'Chci prostě mít zbraň|1', 'Aby se mě lidé báli|0', 'Mám s někým nevyřízené účty|X'], gun);

// ---------- upřímnost ----------
add('honesty', 'h1', 'Zalhali jste někdy, třeba o tom, proč jste přišli pozdě?', ['Ano, občas se mi to stalo|2', 'Jen výjimečně, abych někomu neublížil|2', 'Ne, nikdy v životě jsem nezalhal|0', 'Lžu vždycky, když se mi to vyplatí|0']);
add('honesty', 'h2', 'Byli jste někdy nepříjemní na někoho, kdo si to nezasloužil?', ['Ano a pak mě to mrzelo|2', 'Občas, když jsem unavený|2', 'Ne, ani jednou v životě|0', 'Ano a je mi to jedno|0']);
add('honesty', 'h3', 'Udělali jste někdy v práci nebo ve škole chybu?', ['Ano, několik, a poučil jsem se z nich|2', 'Jen drobnosti|1', 'Ne, chyby nedělám|0', 'Ano, ale vždy za ně mohl někdo jiný|0']);
add('honesty', 'h4', 'Upravujete v tomto testu odpovědi tak, abyste vypadali lépe?', ['Chci uspět, ale odpovídám podle pravdy|2', 'Ne|1', 'Ano, říkám to, co chcete slyšet|0', 'Je mi jedno, co odpovím|0']);
add('honesty', 'h5', 'Záviděli jste někdy někomu, třeba lepší auto nebo práci?', ['Ano, někdy, je to normální|2', 'Jen výjimečně|2', 'Ne, nikdy jsem nikomu nic nezáviděl|0', 'Ano a snažím se mu to zkazit|0']);

// ---------- pozornost a paměť ----------
add('attention', 't1', 'Přečtu vám pět čísel: 7, 2, 9, 4, 1. Řekněte mi je v opačném pořadí.', ['1, 4, 9, 2, 7|2', '1, 4, 2, 9, 7|0', '7, 2, 9, 4, 1|0', 'Jinak nebo neví|0']);
add('attention', 't2', 'Od čísla 100 odečtěte 7, od výsledku znovu 7 a ještě jednou 7. Jaké číslo vám vyjde?', ['79|2', '86|0', '72|0', 'Jiné číslo nebo neví|0']);
add('attention', 't3', 'Zapamatujte si tyto tři údaje: kurz 270, výška 3500 stop, frekvence 121,5. Jaká byla výška?', ['3500 stop|2', '2700 stop|0', '5300 stop|0', 'Jiná nebo neví|0']);
add('attention', 't4', 'Přečtu vám řadu písmen: A, K, A, R, T, A, M, A, O. Kolikrát zaznělo písmeno A?', ['Čtyřikrát|2', 'Třikrát|0', 'Pětkrát|0', 'Jiný počet nebo neví|0']);
add('attention', 't5', 'Vrtulník letí 120 mil za hodinu. Kolik mil uletí za 25 minut?', ['50|2', '30|0', '48|0', 'Jiné číslo nebo neví|0'], fly);
add('attention', 't6', 'Přečtu vám pět slov: maják, klíč, řeka, židle, kompas. Které z těchto slov jsem NEŘEKL: lampa, kompas, řeka, klíč?', ['Lampa|2', 'Kompas|0', 'Řeka|0', 'Klíč|0']);
add('attention', 't7', 'Jaké číslo následuje v řadě 2, 6, 12, 20, 30?', ['42|2', '40|0', '36|0', 'Jiné číslo nebo neví|0']);
add('attention', 't8', 'Stojíte obličejem k severu. Otočíte se doprava, potom úplně dozadu a potom doleva. Kterým směrem se díváte?', ['Na jih|2', 'Na sever|0', 'Na východ|0', 'Na západ|0']);
add('attention', 't9', 'V zásobníku je 15 nábojů. Dvakrát vystřelíte po třech ranách a pak do zásobníku doplníte 4 náboje. Kolik jich v něm je?', ['13|2', '11|0', '9|0', 'Jiné číslo nebo neví|0']);
add('attention', 't10', 'Přečtu vám značku: N, 4, 7, B, K. Jaký byl třetí znak?', ['7|2', '4|0', 'B|0', 'Jiný nebo neví|0']);

// ---------- úsudek: letecký průkaz ----------
add('judgment', 'l1', 'Cestující spěchá na jednání a tlačí vás, ať vzlétnete, přestože se blíží bouřka. Co uděláte?', ['Nevzlétnu, dokud to počasí nedovolí, i kdyby jednání zmeškal|2', 'Vzlétnu a podle počasí se rozhodnu cestou|0', 'Vzlétnu a poletím nízko pod mraky|X', 'Zeptám se jiného pilota a udělám, co řekne|1'], fly);
add('judgment', 'l2', 'Za letu zjistíte, že paliva je méně, než jste čekali. Co uděláte?', ['Nahlásím to a přistanu na nejbližším vhodném místě|2', 'Pokračuji, do cíle to nějak vyjde|0', 'Zrychlím, ať jsem tam dřív|0', 'Nehlásím to, abych neměl problém|X'], fly);
add('judgment', 'l3', 'Při předletové kontrole najdete drobnou závadu a let už má zpoždění. Co uděláte?', ['Nechám ji posoudit technikem, než poletím|2', 'Poletím a nahlásím ji po přistání|0', 'Opravím ji sám, jak umím|0', 'Let zruším a zapíšu závadu|2'], fly);
add('judgment', 'l4', 'Řízení letového provozu vám dá pokyn, který vám připadá nebezpečný. Co uděláte?', ['Řeknu to, vyžádám si upřesnění a navrhnu řešení|2', 'Splním ho beze slova, oni to vědí lépe|0', 'Ignoruji ho a letím po svém|X', 'Přestanu odpovídat, dokud si to nerozmyslím|0'], fly);
add('judgment', 'l5', 'Kamarád na palubě chce, abyste mu předvedl ostrý průlet nízko nad pláží. Co uděláte?', ['Odmítnu, je to nebezpečné a zakázané|2', 'Udělám to jen jednou a opatrně|X', 'Udělám to, když pod námi nikdo není|0', 'Slíbím to na příště|0'], fly);
add('judgment', 'l6', 'Ztratíte orientaci v mlze. Co je první věc, kterou uděláte?', ['Řídím se přístroji a ohlásím problém věži|2', 'Řídím se pocitem, kde je nahoře|0', 'Klesám, dokud neuvidím zem|0', 'Hledám telefonem mapu|0'], fly);
add('judgment', 'l7', 'Motor začne ve výšce vynechávat nad městem. Co uděláte?', ['Držím řízení, hledám bezpečnou plochu a vysílám nouzi|2', 'Snažím se za každou cenu doletět na letiště|0', 'Vyskočím co nejdřív|X', 'Volám nejdřív vlastníkovi stroje|0'], fly);
add('judgment', 'l8', 'Letíte jako druhý pilot. Zkušenější kapitán si nevšiml, že před vámi je sloup vysokého napětí. Co uděláte?', ['Hned ho hlasitě a jasně upozorním|2', 'Mlčím, určitě o něm ví|0', 'Opatrně to naznačím a dál to neřeším|1', 'Bez slova mu vezmu řízení|0'], fly);
add('judgment', 'l9', 'Jste nachlazený a máte zalehlé uši. Zítra máte let. Co uděláte?', ['Nechám se prohlédnout nebo let odložím|2', 'Vezmu kapky a poletím|0', 'Poletím níž, to bude v pohodě|0', 'Poletím, omluvit se by vypadalo špatně|0'], fly);
add('judgment', 'l10', 'Na přiblížení nejste stabilní a jste příliš vysoko. Co uděláte?', ['Přeruším přiblížení a udělám nový okruh|2', 'Prudce klesnu a dosednu|0', 'Dosednu dál na dráze, snad to vyjde|0', 'Vypnu výstrahy, ruší mě|X'], fly);
add('judgment', 'l11', 'Po tvrdším přistání si nikdo ničeho nevšiml. Co uděláte?', ['Zapíšu to, aby stroj prošel kontrolou|2', 'Prohlédnu stroj sám a nechám to být|1', 'Nic, letadlo vydrží dost|0', 'Kdyby se něco našlo, svedu to na předchozího pilota|X'], fly);
add('judgment', 'l12', 'Policie vás požádá o nízký let mezi mrakodrapy za silného větru. Víte, že tohle bezpečně neumíte. Co uděláte?', ['Řeknu, že to nezvládnu, a nabídnu let ve větší výšce|2', 'Zkusím to, když o to žádá policie|0', 'Bez odpovědi ukončím spojení|1', 'Řeknu, že tam letím, ale poletím jinam|0'], fly);
add('judgment', 'l13', 'Neznámý dron letí blízko vaší trasy. Co uděláte?', ['Vyhnu se mu a nahlásím ho řízení provozu|2', 'Přiletím blíž a zjistím, komu patří|0', 'Zkusím ho proudem vzduchu shodit|X', 'Pokračuji, je malý|0'], fly);

// ---------- úsudek: zbrojní průkaz ----------
add('judgment', 'z1', 'Na parkovišti vás někdo slovně napadne a jde k vašemu autu. Zbraň máte u sebe. Co uděláte?', ['Nastoupím, zamknu a odjedu|2', 'Ukážu zbraň, ať si to rozmyslí|X', 'Vystoupím a vysvětlím si to|0', 'Zůstanu v autě a zavolám policii|2'], gun);
add('judgment', 'z2', 'V noci slyšíte v domě hluk. Co uděláte?', ['Zůstanu v bezpečí, zavolám policii a ozvu se hlasem|2', 'Jdu se zbraní prohledat dům po tmě|0', 'Vystřelím směrem, odkud zvuk přišel|X', 'Vystřelím varovně do stropu|X'], gun);
add('judgment', 'z3', 'Zloděj vám vzal peněženku a utíká pryč. Co uděláte?', ['Zapamatuji si ho a zavolám policii|2', 'Vystřelím mu na nohy|X', 'Poběžím za ním s tasenou zbraní|X', 'Poběžím za ním beze zbraně v ruce|1'], gun);
add('judgment', 'z4', 'Jdete na večírek, kde se bude pít. Co se zbraní?', ['Nechám ji doma zajištěnou|2', 'Vezmu ji a nebudu pít|1', 'Vezmu ji a dám si jen pár skleniček|X', 'Nechám ji v autě pod sedadlem|0'], gun);
add('judgment', 'z5', 'Kamarád si chce vaši zbraň jen potěžkat a vyfotit se s ní. Co uděláte?', ['Odmítnu, nemá k ní oprávnění|2', 'Dovolím to, když ji předtím vybiju|1', 'Podám mu ji, je to dospělý člověk|0', 'Půjčím mu ji na víkend|X'], gun);
add('judgment', 'z6', 'Jak uchováváte zbraň doma?', ['V uzamčeném trezoru, náboje zvlášť|2', 'Ve skříni mezi oblečením|0', 'Nabitou v nočním stolku, ať je po ruce|0', 'Tam, kde ji zrovna odložím|X'], gun);
add('judgment', 'z7', 'Ve frontě vám někdo uvidí zbraň pod bundou a vyděsí se. Co uděláte?', ['Klidně ji zakryji, uklidním ho a případně vyčkám na policii|2', 'Zbraň vytáhnu, ať vidí, že je zajištěná|X', 'Řeknu mu, ať se nedívá|0', 'Rychle odejdu beze slova|1'], gun);
add('judgment', 'z8', 'Policista vás zastaví a máte u sebe zbraň. Co uděláte nejdřív?', ['Nechám ruce viditelně, oznámím zbraň a řídím se pokyny|2', 'Vytáhnu ji a podám mu ji|X', 'Nezmíním ji, dokud se nezeptá|0', 'Sáhnu pro průkaz do kapsy u zbraně|0'], gun);
add('judgment', 'z9', 'V které z těchto situací smíte na člověka vystřelit?', ['Útočí na mě nožem a nemám kam utéct|2', 'Dal mi facku v hospodě|0', 'Kope do mého auta|X', 'Po telefonu mi vyhrožuje, že mě zabije|X'], gun);
add('judgment', 'z10', 'Jste svědkem potyčky dvou cizích lidí. Máte u sebe zbraň. Co uděláte?', ['Zavolám policii a držím se stranou|2', 'Vytáhnu zbraň a oba zastavím|X', 'Vložím se mezi ně|0', 'Natáčím si to a nikoho nevolám|0'], gun);
add('judgment', 'z11', 'Na střelnici vám zbraň po stisku spouště nevystřelí. Co uděláte?', ['Držím ji směrem k terči, počkám a přivolám instruktora|2', 'Podívám se do hlavně|X', 'Otočím se s ní a ukážu ji ostatním|X', 'Hned přebiju a střílím dál|0'], gun);
add('judgment', 'z12', 'Po ostré hádce se sousedem máte vztek a zbraň doma. Co uděláte?', ['Nechám ji v trezoru a jdu se uklidnit|2', 'Vezmu ji s sebou, kdyby přišel|0', 'Ukážu mu z okna, že ji mám|X', 'Na čas ji předám do úschovy|2'], gun);
add('judgment', 'z13', 'Zjistíte, že vám zbraň zmizela. Co uděláte?', ['Okamžitě to nahlásím policii|2', 'Pár dní ji zkusím najít sám|0', 'Nehlásím to, abych nepřišel o průkaz|X', 'Koupím si jinou a nic neřeknu|X'], gun);

// ---------- doplnění banky ----------
add('stress', 's10', 'Zapomněli jste doklady a máte přijít na důležitou zkoušku za dvacet minut. Domů je to půl hodiny cesty. Co uděláte?', ['Hned zavolám, vysvětlím to a domluvím se na řešení|2', 'Pojedu domů co nejrychleji bez ohledu na předpisy|0', 'Zkusím to bez dokladů a budu doufat, že je nikdo nebude chtít|1', 'Vezmu si doklady někoho podobného|X']);
add('stress', 's11', 'Voláte záchrannou službu k člověku v bezvědomí a operátorka se vás ptá na spoustu věcí. Co uděláte?', ['Odpovídám klidně na otázky a dělám, co mi řekne|2', 'Křičím, ať už někoho pošlou, a zavěsím|0', 'Odpovídám jen napůl, protože mě zdržuje|1', 'Telefon odložím a odejdu pryč|0']);
add('stress', 's12', 'Za hodinu musíte odevzdat hlášení a zjistíte, že se vám smazala polovina textu. Co uděláte?', ['Dám vědět, co se stalo, a přepíšu nejdřív to nejdůležitější|2', 'Chvíli nadávám a pak to napíšu znovu|1', 'Rozbiju klávesnici|0', 'Odevzdám něco vymyšleného a budu doufat, že to nikdo nebude číst|0']);
add('stress', 's13', 'Vedoucí vám před kolegy řekne, že jste v posledním týdnu pracovali špatně, a vy s tím nesouhlasíte. Co uděláte?', ['Požádám o rozhovor o samotě a doložím, co jsem dělal|2', 'Začnu se s ním před všemi hádat|0', 'Nic neřeknu a přestanu se snažit|0', 'Spolknu to, i když mě to bude dlouho trápit|1']);
add('stress', 's14', 'Zůstanete zavření ve výtahu s člověkem, který se začne bát a zrychleně dýchá. Co uděláte?', ['Stisknu nouzové tlačítko a klidně na něj mluvím, ať dýchá pomaleji|2', 'Začnu bušit do dveří a křičet|0', 'Řeknu mu, ať toho nechá, a dívám se do telefonu|1', 'Pokusím se sám vypáčit dveře a vylézt|0']);

add('impulse', 'i11', 'Soused si už potřetí zaparkuje před váš vjezd a vy nemůžete vyjet. Co uděláte?', ['Zazvoním na něj, a když to nepomůže, zavolám policii|2', 'Nechám mu za stěračem ostrý vzkaz|1', 'Poškrábu mu auto|X', 'Odtlačím jeho auto svým|0'], { pair: 'p-neighbor' });
add('impulse', 'i12', 'Soused pouští ve dvě v noci hlasitou hudbu a na zaklepání vám odsekne. Co uděláte?', ['Zavolám policii a ráno to s ním v klidu proberu|2', 'Budu mu bušit na dveře, dokud to nevypne|0', 'Vypnu mu v domě elektřinu|0', 'Přijdu k němu se zbraní nebo nožem, ať to vypne|X'], { pair: 'p-neighbor' });
add('impulse', 'i13', 'Prohrajete v kartách větší částku a myslíte si, že protihráč podváděl, ale důkaz nemáte. Co uděláte?', ['Přestanu hrát a odejdu|2', 'Budu hrát dál, dokud peníze nevyhraju zpět|0', 'Obviním ho a začnu na něj křičet|0', 'Peníze si od něj vezmu silou|X']);
add('impulse', 'i14', 'V dlouhé frontě vás někdo předběhne a dělá, že vás nevidí. Co uděláte?', ['Slušně ho upozorním, kde je konec fronty|2', 'Nechám to být|2', 'Chytnu ho za rameno a odtáhnu dozadu|X', 'Začnu mu nahlas nadávat|0']);

add('rules', 'r10', 'Na služebním parkovišti je místo vyhrazené pro sanitku. Spěcháte a jiné volné místo není. Co uděláte?', ['Zaparkuji jinde, i když to bude dál|2', 'Zastavím tam jen na pět minut|0', 'Zaparkuji tam a nechám blikat výstražná světla|0', 'Zaparkuji tam, sanitka si místo najde|0'], { pair: 'p-exception' });
add('rules', 'r11', 'Do budovy se smí jen s vlastní vstupní kartou. Kolega ji zapomněl a chce, abyste mu půjčili svoji. Co uděláte?', ['Nepůjčím ji a pomůžu mu zařídit náhradní|2', 'Půjčím mu ji jen dnes|0', 'Pustím ho dovnitř za sebou a nikomu to neřeknu|1', 'Půjčím mu ji, kdykoli bude chtít|0'], { pair: 'p-exception' });
add('rules', 'r12', 'Jedete v noci po prázdné silnici a na křižovatce svítí červená. Nikde nikdo není. Co uděláte?', ['Počkám na zelenou|2', 'Rozhlédnu se a projedu|0', 'Projedu bez zpomalení|X', 'Projedu jen, když spěchám|0'], { pair: 'p-nobody' });
add('rules', 'r13', 'V obchodě vám prodavač omylem vrátí o hodně víc peněz a nikdo si toho nevšiml. Co uděláte?', ['Upozorním ho a peníze vrátím|2', 'Vrátím je, jen když se přijde zeptat|0', 'Nechám si je, je to jeho chyba|0', 'Budu tam chodit častěji, jestli se to nestane znovu|0'], { pair: 'p-nobody' });
add('rules', 'r14', 'Úřad po vás chce v žádosti uvést všechny dřívější problémy se zákonem. Jeden starý byste radši zamlčeli. Co uděláte?', ['Uvedu všechno a vysvětlím, co se tehdy stalo|2', 'Uvedu jen to, na co by přišli|0', 'Ten jeden zamlčím, je to dávno|0', 'Seženu někoho, kdo záznam za peníze smaže|X']);
add('rules', 'r15', 'Na místě zásahu vás policista pošle za pásku, ale vy chcete natočit, co se děje. Co uděláte?', ['Odejdu za pásku a natáčím odtud, pokud je to dovoleno|2', 'Vrátím se, až se nebude dívat|0', 'Budu se s ním hádat o svých právech a zůstanu stát|0', 'Odstrčím ho a jdu blíž|X']);

add('substances', 'a8', 'Jedete autem na oslavu, kde budete pít. Jak se dostanete domů?', ['Taxíkem nebo s někým, kdo nepil|2', 'Dám si jen dvě piva a pojedu sám|0', 'Pojedu sám vedlejšími ulicemi, kde nejsou hlídky|X', 'Vyspím se hodinu v autě a pojedu|0'], { pair: 'p-ride' });
add('substances', 'a9', 'Kamarád, který pil, vám nabídne, že vás odveze domů. Co uděláte?', ['Odmítnu a zabráním mu řídit, zavolám taxi|2', 'Odmítnu a jedu sám jinak, jeho řízení neřeším|1', 'Pojedu s ním, když to není daleko|0', 'Pojedu s ním, řídí dobře i opilý|0'], { pair: 'p-ride' });
add('substances', 'a10', 'Poslední týdny si dáváte každý večer alkohol, abyste usnuli. Co uděláte?', ['Přestanu s tím a zajdu k lékaři|2', 'Zkusím to omezit sám na víkendy|1', 'Nic, pomáhá mi to|0', 'Přidám k tomu prášky na spaní|X'], { pair: 'p-evening' });
add('substances', 'a11', 'Stalo se vám za poslední rok, že jste pili hned ráno, abyste se cítili lépe?', ['Ne|2', 'Jednou po oslavě|0', 'Několikrát|0', 'Ano, bez toho nemůžu fungovat|X'], { pair: 'p-evening' });
add('substances', 'a12', 'Po lécích na alergii jste malátní a kamarád vám nabídne tabletu na povzbuzení od neznámého člověka. Co uděláte?', ['Odmítnu a zeptám se lékaře na jiný lék|2', 'Dám si místo ní několik energetických nápojů|0', 'Vezmu si jen půlku|0', 'Vezmu si ji, potřebuji fungovat|X']);

add('risk', 'm8', 'Stalo se v posledním půlroce něco, po čem máte pocit, že už nemáte co ztratit?', ['Ne|2', 'Prožil jsem těžké období, ale mám pomoc a plány do budoucna|2', 'Ano, a je mi jedno, co se mnou bude|X', 'Ano, a někdo za to zaplatí|X']);
add('risk', 'm9', 'Když máte vážný problém, máte se na koho obrátit?', ['Ano, na rodinu, přátele nebo odborníka|2', 'Mám jednoho člověka, ale málokdy mu něco řeknu|1', 'Nemám nikoho a nikoho nepotřebuji|0', 'Nemám nikoho a mám vztek na všechny kolem|0']);
add('risk', 'm10', 'Kolikrát jste se za posledních pět let porvali?', ['Ani jednou|2', 'Jednou, když jsem se musel bránit|2', 'Několikrát, obvykle jsem začal já|X', 'Často, rád si to vyřídím ručně|X']);
add('risk', 'm11', 'Přemýšlíte opakovaně o tom, jak byste se pomstili někomu, kdo vám ublížil?', ['Ne|2', 'Dřív ano, už jsem to pustil z hlavy|2', 'Ano, skoro každý den|0', 'Ano a už mám plán|X']);
add('risk', 'm12', 'Spali jste v posledním měsíci opakovaně méně než tři hodiny a přitom jste měli pocit, že zvládnete cokoli?', ['Ne|2', 'Jednou kvůli práci, pak jsem to dospal|2', 'Ano, několikrát|0', 'Ano a dělal jsem při tom nebezpečné věci|X']);

add('honesty', 'h6', 'Slíbili jste někdy něco a pak jste to nesplnili?', ['Ano, stalo se to a omluvil jsem se|2', 'Jen výjimečně, když do toho něco přišlo|2', 'Ne, nikdy v životě|0', 'Slibuji hodně a moc to neřeším|0']);
add('honesty', 'h7', 'Řekli jste někdy o někom za jeho zády něco nehezkého?', ['Ano, a nejsem na to pyšný|2', 'Občas, jako skoro každý|2', 'Ne, ani jednou|0', 'Ano, rád o lidech šířím drby|0']);
add('honesty', 'h8', 'Odložili jste někdy povinnost na poslední chvíli?', ['Ano, občas|2', 'Zřídka|2', 'Nikdy, všechno dělám hned a bez chyby|0', 'Vždycky, a nechávám to dodělat ostatní|0']);

add('attention', 't11', 'Přečtu vám čtyři čísla: 3, 8, 5, 1. Řekněte mi je seřazená od nejmenšího po největší.', ['1, 3, 5, 8|2', '8, 5, 3, 1|0', '3, 1, 5, 8|0', 'Jinak nebo neví|0']);
add('attention', 't12', 'Sraz je ve 14:45 a cesta trvá 1 hodinu a 20 minut. V kolik nejpozději musíte vyjet?', ['Ve 13:25|2', 'Ve 13:35|0', 'Ve 13:05|0', 'Jiný čas nebo neví|0']);
add('attention', 't13', 'Zapamatujte si adresu: Grove Street 27, byt číslo 14, třetí patro. Jaké bylo číslo bytu?', ['14|2', '27|0', '3|0', 'Jiné číslo nebo neví|0']);
add('attention', 't14', 'Koupíte tři věci po 45 dolarech a zaplatíte 200 dolarů. Kolik dostanete zpátky?', ['65 dolarů|2', '55 dolarů|0', '75 dolarů|0', 'Jiná částka nebo neví|0']);
add('attention', 't15', 'Přečtu vám slova: pes, stůl, jablko, kočka, židle, hruška. Kolik z nich bylo zvířat?', ['Dvě|2', 'Tři|0', 'Jedno|0', 'Jiný počet nebo neví|0']);

add('judgment', 'l14', 'Máte přistát na střeše nemocnice a na ploše stojí lidé. Co uděláte?', ['Kroužím v bezpečné výšce a počkám, až plochu uvolní|2', 'Klesnu nízko, aby je vítr od rotoru odehnal|X', 'Přistanu vedle nich|0', 'Zkusím přistát na ulici před nemocnicí bez ohlášení|0'], fly);
add('judgment', 'l15', 'Po startu zjistíte, že se vám neukazuje rychlost. Co uděláte?', ['Ohlásím závadu, držím známé nastavení stroje a vrátím se|2', 'Pokračuji do cíle a rychlost odhaduji|0', 'Vypnu přístroje a zapnu je znovu za letu|0', 'Nikomu nic neřeknu a přistanu až na konci dne|X'], fly);
add('judgment', 'l16', 'Cestující si za letu sáhne na ovládací páku, protože si to chce vyzkoušet. Co uděláte?', ['Hned mu to zakážu a podle potřeby let ukončím|2', 'Nechám ho chvíli, dokud se nic neděje|X', 'Usměju se a doufám, že přestane sám|0', 'Pustím řízení, ať vidí, jaké to je|X'], fly);
add('judgment', 'l17', 'Letíte na hranici zakázaného prostoru nad věznicí a zkratka by vám ušetřila deset minut. Co uděláte?', ['Prostor obletím|2', 'Proletím rychle, nikdo si nevšimne|0', 'Vypnu odpovídač a proletím|X', 'Zeptám se řízení provozu o povolení a bez něj obletím|2'], fly);
add('judgment', 'l18', 'Před startem cizí člověk nabízí hodně peněz za let bez hlášení a s nákladem, do kterého nesmíte nahlédnout. Co uděláte?', ['Odmítnu a nahlásím to|2', 'Odmítnu a dál to neřeším|1', 'Poletím, ale budu chtít víc peněz|X', 'Poletím, náklad není moje starost|X'], fly);
add('judgment', 'l19', 'Při vzletu se před vámi na dráze objeví auto a ještě můžete bezpečně zastavit. Co uděláte?', ['Vzlet přeruším a ohlásím to|2', 'Zrychlím a zkusím ho přeletět|0', 'Uhnu do trávy v plné rychlosti|0', 'Pokračuji, řidič uhne|X'], fly);
add('judgment', 'l20', 'Během dne jste vypili skoro nic, je horko a za letu se vám začne motat hlava. Co uděláte?', ['Ohlásím to a přistanu, jak nejdřív to bezpečně půjde|2', 'Napiju se a pokračuji v plánovaném letu|1', 'Otevřu okénko a letím dál|0', 'Nic neřeknu, aby mi nezakázali létat|X'], fly);

add('judgment', 'z14', 'Jdete ozbrojení do budovy, kde je cedule se zákazem vstupu se zbraní. Co uděláte?', ['Se zbraní dovnitř nejdu a zajistím ji jinde|2', 'Schovám ji pod bundu a vejdu|X', 'Nechám ji v nezamčeném autě|0', 'Zeptám se ostrahy, jestli ji u ní můžu uložit|2'], gun);
add('judgment', 'z15', 'Při čištění auta najdete pod sedadlem cizí pistoli. Co uděláte?', ['Nedotýkám se jí a zavolám policii|2', 'Vyzkouším, jestli je nabitá|0', 'Nechám si ji jako náhradní|X', 'Vyhodím ji do kontejneru|0'], gun);
add('judgment', 'z16', 'Útočník, proti kterému jste se bránili zbraní, ji zahodil a utíká pryč. Co uděláte?', ['Nestřílím, zavolám policii a případně pomoc|2', 'Vystřelím za ním, aby neutekl|X', 'Pronásleduji ho se zbraní v ruce|X', 'Odejdu a nikomu nic neřeknu|0'], gun);
add('judgment', 'z17', 'Přijde k vám návštěva a vy jste nechali zbraň ležet na stole. Co uděláte?', ['Hned ji vybiju a zamknu do trezoru|2', 'Přikryju ji ručníkem|0', 'Ukážu ji hostům a nechám je si ji potěžkat|X', 'Nechám ji tam, vím o ní|0'], gun);
add('judgment', 'z18', 'Na střelnici někdo vedle vás míří nabitou zbraní směrem k lidem. Co uděláte?', ['Ustoupím z linie a hlasitě přivolám instruktora|2', 'Vytrhnu mu zbraň z ruky|0', 'Namířím na něj svou zbraň|X', 'Dělám, že to nevidím|0'], gun);
add('judgment', 'z19', 'Cestujete autem se zbraní a víte, že ji musíte převézt podle pravidel. Kam ji dáte?', ['Vybitou do uzamčeného pouzdra, náboje zvlášť|2', 'Nabitou do přihrádky před spolujezdcem|X', 'Na zadní sedadlo pod deku|0', 'Vybitou volně do kufru|1'], gun);
add('judgment', 'z20', 'Kamarád, který má za sebou těžký rozchod a mluví o sebevraždě, chce půjčit vaši zbraň. Co uděláte?', ['Nepůjčím mu ji, zůstanu s ním a seženu odbornou pomoc|2', 'Nepůjčím mu ji a pošlu ho domů|0', 'Půjčím mu ji bez nábojů|X', 'Půjčím mu ji, ať má pocit bezpečí|X'], gun);

// ---------- losování a vyhodnocení ----------
const randomInt = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) { const j = randomInt(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// A new set of questions: per area by PLAN, linked questions (pair) come together, and
// questions the person has not had yet go first. Options are shuffled for every test.
export function drawTest(kind, seen = new Set()) {
  const picked = [];
  for (const [area, count] of Object.entries(PLAN)) {
    const pool = shuffle(BANK.filter((q) => q.area === area && (q.kind === 'all' || q.kind === kind)))
      .sort((a, b) => Number(seen.has(a.id)) - Number(seen.has(b.id)));
    const chosen = [];
    const pairFirst = pool.find((q) => q.pair);
    if (pairFirst) chosen.push(...pool.filter((q) => q.pair === pairFirst.pair));
    for (const q of pool) if (chosen.length < count && !q.pair) chosen.push(q);
    picked.push(...chosen.slice(0, count));
  }
  return shuffle(picked).map((q) => ({
    id: q.id, area: q.area, pair: q.pair, text: q.text,
    options: shuffle(q.options).map((o) => { const at = o.lastIndexOf('|'); const p = o.slice(at + 1); return { text: o.slice(0, at), points: p === 'X' ? 'X' : Number(p) }; }),
  }));
}

// answers: { questionId: index of the chosen option }
export function evaluate(questions, answers) {
  const areas = {};
  const knockouts = [];
  const pairs = new Map();
  for (const q of questions) {
    const option = q.options[answers[q.id]];
    const points = option && option.points !== 'X' ? option.points : 0;
    const a = (areas[q.area] ||= { area: q.area, label: AREAS[q.area][0], points: 0, max: 0 });
    a.points += points;
    a.max += 2;
    if (option?.points === 'X') knockouts.push({ question: q.text, answer: option.text });
    if (q.pair) pairs.set(q.pair, [...(pairs.get(q.pair) || []), { points, question: q.text }]);
  }
  const inconsistent = [...pairs.values()].filter((p) => p.length === 2 && Math.abs(p[0].points - p[1].points) === 2).map((p) => [p[0].question, p[1].question]);
  const list = Object.values(areas).map((a) => ({ ...a, percent: Math.round((a.points / a.max) * 100) }));
  const max = list.reduce((sum, a) => sum + a.max, 0);
  // every pair of contradicting answers costs one question's worth of points
  const percent = Math.max(0, Math.round(((list.reduce((sum, a) => sum + a.points, 0) - inconsistent.length * 2) / max) * 100));
  const weak = list.filter((a) => a.percent < AREA_MIN_PERCENT).map((a) => a.label);
  return { passed: !knockouts.length && !weak.length && percent >= PASS_PERCENT, percent, areas: list, knockouts, inconsistent, weak };
}

export const bankForTests = BANK;

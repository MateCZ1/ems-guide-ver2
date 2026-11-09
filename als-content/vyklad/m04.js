// Výklad – modul 12svodové EKG a infarkt.
export default {
  'tw-porizeni': `### Proč dvanáct svodů

Monitorovací EKG se čtyřmi elektrodami ukazuje srdce z několika málo úhlů – na rytmus to stačí. Infarkt ale poškodí jen určitou část srdce a ta se projeví jen ve svodech, které na ni „koukají“. 12svodové EKG používá deset elektrod a vytvoří dvanáct pohledů: šest ze strany končetin (zepředu na srdce v ploše jako na obraz) a šest z hrudníku (dokola kolem srdce jako prstenec). Díky tomu se dá říct nejen, *že* jde o infarkt, ale i *kde* je a která tepna je ucpaná.

### Proč tak záleží na přesném umístění

Hrudní elektrody V1–V6 leží v řadě kolem levé poloviny hrudníku. Když jednu posuneš o jedno mezižebří, změní se úhel pohledu a EKG může vypadat jako infarkt, i když není – nebo naopak infarkt skrýt. Proto se mezižebří počítají (nahmatáš je mezi žebry od klíční kosti dolů) a elektrody se lepí pečlivě. U žen se lepí pod prs, ne na něj.

### Čti sám, nevěř automatu

Přístroj napíše vlastní interpretaci („akutní infarkt“ / „normální EKG“). Je to pomůcka, ne verdikt – často se mýlí. Vždy se na záznam podívej sám.

### Natoč znovu

Infarkt se vyvíjí. EKG z 10. minuty může být normální a za dalších 15 minut už ukáže jasný infarkt. Proto se při trvající bolesti EKG opakuje.

### Přídatné svody

Spodní stěna srdce leží na bránici a často je postižená i **pravá komora**. Pravá komora je „slabší pumpa“, která závisí na tom, kolik krve do ní přiteče. Nitroglycerin rozšíří žíly, krev se v nich „zdrží“ a do pravé komory přiteče méně – tlak se může zřítit. Proto se u spodního infarktu přelepí jedna elektroda na pravou stranu hrudníku (V4R) a podívá se, jestli je postižená i pravá komora. Podobně zadní stěnu srdce běžné svody nevidí přímo – proto existují svody na zádech (V7–V9).`,

  'tw-stemi': `### Co se děje při infarktu

Srdeční sval vyživují **věnčité (koronární) tepny**, které vedou po povrchu srdce. Když na stěně tepny praskne tukový plát, vytvoří se na něm krevní sraženina a tepnu ucpe. Sval za uzávěrem přestane dostávat kyslík. Během prvních minut trpí, po desítkách minut začne odumírat – a odumřelý sval se už nikdy neobnoví. Proto se říká **„čas je sval“**.

### Jak to vypadá na EKG

Nedokrvený sval mění elektrickou aktivitu. Úsek mezi koncem kmitu QRS a vlnou T (**úsek ST**) se zvedne nad základní čáru – to je **elevace ST**. Infarkt s elevací (**STEMI**) obvykle znamená, že tepna je ucpaná úplně. Takový pacient potřebuje co nejrychleji na katetrizaci, kde lékař tepnu otevře.

Elevace se objeví ve svodech, které koukají na postiženou stěnu, a na opačné straně srdce je často „zrcadlový obraz“ – snížení (deprese) ST. Ty zrcadlové změny potvrzují, že jde opravdu o infarkt.

### Která tepna a co od toho čekat

- **Spodní stěna** (svody II, III, aVF) – obvykle pravá koronární tepna. Ta zásobuje i AV uzel, proto pacient může mít pomalý tep a blokády. Často je postižená i pravá komora.
- **Přední stěna** (V1–V4) – přední tepna (RIA), největší kus svalu. Hrozí srdeční selhání a fibrilace komor.
- **Boční stěna** (I, aVL, V5, V6).
- **Zadní stěna** – běžné svody ji nevidí přímo, ukáže se jako deprese ve V1–V3.

### Proč předem hlásit

Když EKG odešleš do nemocnice a ohlásíš STEMI, katetrizační tým se připraví během tvé jízdy a pacient jde rovnou na sál. Cílem je, aby od tvého prvního kontaktu do otevření tepny neuplynulo víc než 90 minut.`,

  'tw-ekvivalenty': `### Infarkt, který se maskuje

Ne každá ucpaná tepna udělá na EKG učebnicovou elevaci ST. Existuje několik obrazů, které zkušený záchranář musí poznat, protože znamenají totéž co STEMI – a pacient patří na katetrizaci.

**De Winterův obraz:** místo elevace jsou úseky ST ve svodech V1–V6 šikmo snížené a vlny T jsou vysoké a hrotnaté. Znamená uzávěr přední tepny.

**Wellensův syndrom:** pacient měl bolest, ale teď ho nic nebolí, a na EKG jsou ve V2–V3 hluboké obrácené nebo „dvoufázové“ vlny T. Přední tepna je kriticky zúžená, zatím se ještě otevírá – ale každou chvíli se může ucpat úplně a způsobit velký infarkt. Takový pacient se nesmí zatěžovat (žádná chůze) a patří do nemocnice.

**Elevace v aVR s depresí všude jinde:** hrozí nedokrvení velké části srdce (kmen levé tepny nebo všechny tři tepny). Velmi vysoké riziko.

### Blokáda raménka – „mlha“ na EKG

Při blokádě levého raménka vzruch do levé komory jde oklikou a EKG je změněné samo o sobě: široké kmity a úseky ST normálně míří opačně než kmit. Infarkt se pod tím schovává. Pomáhají **Sgarbossova kritéria**: hledáš úseky ST, které míří *stejným* směrem jako kmit, nebo jsou nepřiměřeně vysoké. To u blokády normálně nebývá a svědčí to pro infarkt. Stejně se hodnotí pacient s kardiostimulátorem.

Blokáda pravého raménka (rSR´, „králičí uši“ ve V1) infarkt neschovává – elevace se hodnotí normálně.`,

  'tw-mimiky': `### Elevace ST neznamená vždy infarkt

Úsek ST se může zvednout i z jiných důvodů. Je důležité je znát – ne proto, abys infarkt „odbyl“, ale abys rozuměl, co vidíš.

**Zánět osrdečníku (perikarditida):** zánět obalu srdce dráždí celý povrch, takže elevace je skoro ve všech svodech (ne v povodí jedné tepny) a chybí zrcadlové změny. Pacient má bolest, která se mění s polohou – ulehčí mu předklon – a horší se při nádechu. Často měl před pár dny virózu.

**Časná repolarizace:** u mladých zdravých lidí a sportovců bývá úsek ST trochu zvednutý s „háčkem“ na konci kmitu. Je to jejich normál a v čase se nemění.

**Zbytnělá levá komora:** u lidí s dlouhodobě vysokým tlakem jsou kmity velmi vysoké a úseky ST mohou být posunuté.

**Brugadův syndrom:** vrozená porucha, při které je ve V1–V2 klenutá elevace. Nejde o infarkt, ale hrozí náhlá smrt fibrilací – pacient po synkopě s tímto obrazem patří k specialistovi.

**Takotsubo:** po silném stresu se část srdce dočasně „ochromí“ a EKG i příznaky vypadají jako infarkt. Rozliší ho až katetrizace – proto se léčí jako infarkt.

### Praktické pravidlo

V sanitce nejsi od toho, abys infarkt s jistotou vyloučil. Když si nejsi jistý, chováš se, jako by to infarkt byl: odešleš EKG, konzultuješ a vezeš do nemocnice, kde ho mohou vyřešit.`,

  'tw-elektrolyty': `### Draslík řídí elektriku srdce

Srdeční buňky fungují jako malé baterie a jejich nabíjení a vybíjení řídí minerály – hlavně **draslík**. Když je draslíku v krvi moc (**hyperkalémie**), buňky se špatně dobíjejí a vedou vzruch pomalu. Typicky u lidí se selháním ledvin (dialyzovaný pacient, který vynechal dialýzu), po dlouhém zavalení (z rozdrcených svalů se uvolní draslík) nebo u těžkých popálenin.

### Jak se pozná na EKG

Nejdřív se objeví **vysoké, úzké, hrotnaté vlny T** („jako stany“). Pak se vlny P zmenšují až zmizí, kmity QRS se rozšiřují a tep zpomaluje. Nakonec se křivka změní v pomalou vlnu a srdce se zastaví. Tento vývoj může být velmi rychlý.

### Proč to EKG pozná dřív než laboratoř

V sanitce nemáš rozbor krve, ale EKG máš hned. Když u rizikového pacienta vidíš hrotnaté T a široké kmity, můžeš začít léčit dřív, než se srdce zastaví. **Kalcium** (vápník) do žíly během minut „zpevní“ membrány srdečních buněk a ochrání je – samotný draslík nesníží, ale koupí čas. **Salbutamol** (inhalace) a **bikarbonát** pomohou draslík dočasně přesunout z krve do buněk.

### Léky a otravy

Předávkování **tricyklickými antidepresivy** (starší léky na depresi) zablokuje sodíkové kanály srdce – kmity QRS se rozšíří a hrozí arytmie a křeče. Pomáhá **bikarbonát sodný**: sodík kanály „přetlačí“ a zúží QRS. Předávkování léky na tlak (betablokátory, blokátory kalcia) zpomalí srdce až do zástavy – pomáhá kalcium, glukagon a vysoké dávky inzulinu.`,
};

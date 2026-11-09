// Výklad – modul Čtení EKG.
export default {
  'ekg-zaklad': `### Srdce jako pumpa s vlastní elektřinou

Srdce má čtyři dutiny: dvě menší nahoře (**síně**) a dvě velké dole (**komory**). Síně krev sbírají a „dopumpují“ ji do komor, komory ji pak silně vypudí – pravá do plic, levá do celého těla. Aby to fungovalo, musí se síně stáhnout o chvilku dřív než komory. Tohle načasování řídí vlastní elektrický systém srdce.

### Cesta vzruchu krok za krokem

1. Vzruch vznikne v **SA uzlu** – malém shluku buněk v pravé síni. Je to přirozený kardiostimulátor; sám od sebe „pálí“ 60–100krát za minutu.
2. Vzruch se rozběhne po obou síních a ty se stáhnou. Na EKG to je **vlna P**.
3. Vzruch dojde do **AV uzlu** na hranici síní a komor. Tady se schválně na zlomek vteřiny zdrží, aby se komory stihly naplnit krví. Na EKG je to rovný kousek mezi P a dalším kmitem – **interval PR**.
4. Pak vzruch prolétne vodivými drahami (Hisův svazek, pravé a levé raménko) do celých komor a ty se stáhnou. Na EKG je to velký ostrý kmit **QRS**.
5. Komory se „dobijí“ na další stah. To je **vlna T**.

### Co když startér selže

Srdce má záložní startéry. Když SA uzel přestane fungovat, převezme to oblast kolem AV uzlu (40–60 tepů/min), a když selže i ta, samotné komory (20–40 tepů/min). Čím níž záložní startér je, tím je pomalejší a slabší. Podle frekvence tedy odhadneš, odkud rytmus pochází.

### EKG papír – pravítko na čas

EKG se kreslí na papír (nebo obrazovku) se čtverečky. Papír běží rychlostí 25 mm za sekundu, takže **malý čtvereček = 0,04 s** a **velký (5 malých) = 0,2 s**. Pět velkých čtverců je jedna sekunda. Díky tomu můžeš na EKG „změřit“, jak dlouho který krok trvá – a když trvá moc dlouho, něco v cestě vzruchu nefunguje.`,

  'ekg-6-kroku': `### Proč nehádat od oka

Začátečník se na EKG podívá a „vidí“ obrázek, který zná z učebnice. Jenže rytmy se podobají a stres zkresluje. Zkušený záchranář proto čte každý záznam **stejně, v pevném pořadí** – podobně jako pilot prochází kontrolní seznam. Zabere to 20 vteřin a chrání před omyly.

### Krok 1: Pacient

Nejdřív se podívej na člověka a nahmatej pulz. Stejná křivka na monitoru znamená něco úplně jiného u pacienta, který mluví, a u pacienta bez pulzu. Monitor nikdy nehodnotíš bez pacienta.

### Krok 2: Frekvence

Jak rychle srdce tluče? Když je rytmus pravidelný, spočítej velké čtverce mezi dvěma kmity R a vyděl 300 (1 čtverec = 300, 2 = 150, 3 = 100, 4 = 75, 5 = 60). Když je nepravidelný, spočítej kmity na 6sekundovém pásku a vynásob deseti.

### Krok 3: Pravidelnost

Jsou mezery mezi kmity stejné? Pravidelný rytmus má „tik-tak“ jako hodiny. Úplně nepravidelný (každá mezera jiná) typicky znamená fibrilaci síní. Nepravidelnost s opakujícím se vzorcem napoví na blokády nebo extrasystoly.

### Krok 4: Vlny P

Je před každým QRS jedna vlna P? To znamená, že rytmus vychází ze síní normální cestou. Když P chybí, rytmus vzniká jinde. Když je P víc než QRS, některé vzruchy se cestou ztrácejí (blokáda).

### Krok 5: Interval PR

Jak dlouho trvá cesta ze síní do komor? Normálně 3–5 malých čtverečků. Delší znamená, že AV uzel vzruch zdržuje víc, než by měl.

### Krok 6: QRS

Je kmit úzký (méně než 3 malé čtverečky)? Pak vzruch šel do komor normální rychlou cestou. Široký QRS znamená, že vzruch vznikl přímo v komoře nebo šel oklikou – a to bývá nebezpečnější.

Teprve po těchto šesti krocích pojmenuješ rytmus. Brzy to budeš dělat automaticky.`,

  'ekg-intervaly': `### Elektrická osa – kterým směrem běží proud

Vzruch v komorách se šíří převážně jedním směrem – shora zprava dolů doleva, ke špičce srdce. Tomuto hlavnímu směru říkáme **elektrická osa**. Když se směr změní, něco srdce „přetahuje“ na jednu stranu: zbytnělá levá komora (dlouhodobě vysoký tlak) táhne osu doleva, přetížená pravá komora (plicní embolie, nemoc plic) doprava.

V terénu ji poznáš rychle podle dvou svodů: když je hlavní kmit ve svodu I i ve svodu aVF nahoru, osa je normální. Když je jeden z nich dolů, osa je vychýlená. Sama o sobě nic neléčíš, ale je to stopa – například náhlá dušnost + pravá osa = mysli na embolii.

### QT – čas, kdy je srdce zranitelné

Interval QT je doba od začátku stahu komor do konce jejich „dobíjení“. Během dobíjení (vlna T) je srdce citlivé – když do něj v tu chvíli „cvrnkne“ předčasný vzruch, může vzniknout nebezpečná arytmie. Čím je QT delší, tím je toto okno zranitelnosti delší.

QT se prodlužuje při nízkém draslíku a hořčíku, po mnoha lécích (některé léky na srdce, na psychózy, antibiotika, metadon, ale i obyčejný lék proti zvracení ondansetron) a u některých vrozených poruch. Výsledkem může být **torsades de pointes** – komorová arytmie, při které se kmity jakoby „točí“. Může přejít ve fibrilaci komor.

### Co z toho plyne pro praxi

Když vidíš dlouhé QT, nedávej další léky, které ho prodlužují, a myslíš na hořčík. Rychlé pravidlo: když vlna T končí až za polovinou vzdálenosti mezi dvěma kmity R, je QT pravděpodobně prodloužené.`,

  'ekg-siroky': `### Proč je široký kmit podezřelý

Normálně vzruch letí do komor po rychlých „dálnicích“ (vodivých drahách) a obě komory se aktivují téměř současně – kmit QRS je úzký. Když vzruch vznikne přímo ve svalu komory, nemá k dálnici přístup a šíří se pomalu svalem „po okreskách“. Aktivace trvá déle a kmit je **široký** a zvláštně tvarovaný.

### Dvě možnosti, které vypadají stejně

Rychlý rytmus se širokými kmity je buď:

- **Komorová tachykardie (VT)** – vzruchy vznikají v komoře. Je nebezpečná, často po infarktu, může kdykoli přejít ve fibrilaci.
- **Supraventrikulární tachykardie s „oklikou“** – rytmus vzniká normálně nad komorami, ale jedna z drah je zablokovaná (blokáda raménka), takže kmit je široký. Je méně nebezpečná.

Na monitoru v sanitce je často nedokážeš spolehlivě odlišit. A tady je klíč: léky na SVT (například verapamil) mohou pacientovi s VT srazit tlak až do zástavy. Naopak léčba určená pro VT (amiodaron, kardioverze) neuškodí ani pacientovi s SVT. Proto pravidlo: **když nevíš, léč to jako komorovou tachykardii**.

### Podle čeho se rozhoduje

Nejdřív pulz – bez pulzu je to zástava a defibruješ. S pulzem se ptáš, jestli je pacient **nestabilní** (nízký tlak, zmatenost, bolest na hrudi, šok). Pokud ano, dostane synchronizovanou kardioverzi – elektřina zastaví arytmii rychle, bez ohledu na to, jestli je to VT nebo SVT. Pokud je stabilní, je čas na 12svodové EKG, lék a konzultaci.

Zvláštní případ je **široký a zcela nepravidelný** rytmus u mladého člověka – může jít o fibrilaci síní s přídatnou dráhou (WPW). Léky, které zpomalují AV uzel, by tu „otevřely“ přídatnou dráhu a vzruchy by vletěly do komor tak rychle, že by vznikla fibrilace komor.`,
};

import { T, S, B, Q, LX } from '../_h.js';

export default {
  id: 'b-zacatek', title: 'Začátek na EMS', summary: 'Bezpečnost na místě, co smíš jako EMT a AEMT, komunikace s pacientem a posádkou.',
  lessons: [
    LX('b-bezpecnost', 'Bezpečnost na prvním místě', 8, 'Proč se nejdřív díváš kolem sebe a teprve pak na pacienta.', {
      intro: 'Zraněný záchranář nikomu nepomůže – stane se dalším pacientem. Proto se každý výjezd začíná kontrolou, jestli je místo bezpečné, a ochranou sebe sama.',
      vyklad: `### Proč nejdřív bezpečnost

Na výjezdu se snadno necháš strhnout: někdo křičí, leží na zemi, krvácí. Instinkt říká „běž k němu“. Jenže když na silnici jezdí auta, v domě se střílí, cítíš plyn nebo pacient drží nůž, můžeš být za vteřinu zraněný ty. Pak místo jednoho pacienta jsou dva a nikdo, kdo by pomohl. Proto se profesionál vždy na pár vteřin zastaví a rozhlédne.

### Na co se dívat

Při příjezdu si polož tři otázky: **Hrozí nebezpečí mně?** (doprava, oheň, elektřina, zvířata, agresivní lidé, zbraně). **Hrozí nebezpečí pacientovi?** (musí se přesunout?). **Kolik je pacientů a potřebuju posily?** Když místo bezpečné není, počkej v odstupu na policii (SASP) nebo hasiče (SAFR) – to není zbabělost, to je profesionalita.

### Ochranné pomůcky

Krev, sliny a zvratky mohou přenášet nemoci. Proto si **rukavice nasazuješ ještě před tím**, než se pacienta dotkneš. U kašlajícího pacienta roušku jemu i sobě, u stříkající krve brýle. Po výjezdu se rukavice svlékají tak, aby ses nedotkl jejich vnější strany, a myješ si ruce.

### Během celého zásahu

Bezpečnost se nekontroluje jen na začátku. Situace se mění: přijde rozzlobený příbuzný, začne hořet auto, pacient se probere a je agresivní. Měj stále cestu ven a kolegu v dohledu.`,
      blocks: [
        S('Při příjezdu', ['Zastav v bezpečné vzdálenosti, majáky nech zapnuté.', 'Rozhlédni se: doprava, oheň, plyn, elektřina, zbraně, agresivní lidé, psi.', 'Nasaď rukavice (a podle situace roušku a brýle).', 'Spočítej pacienty – je potřeba víc posádek?', 'Nebezpečné místo → počkej na SASP / SAFR.']),
        B('rp', 'V RP', '/me se zastaví u auta a rozhlíží se po okolí  →  /do Je na místě něco nebezpečného – zbraň, oheň, agresivní člověk?'),
      ],
      quiz: [
        Q('Co uděláš jako první po příjezdu k nehodě?', ['Běžíš k pacientovi', 'Zkontroluješ, jestli je místo bezpečné', 'Zavoláš rodinu', 'Začneš resuscitaci'], 1, 'Zraněný záchranář nikomu nepomůže.'),
        Q('Kdy si nasadíš rukavice?', ['Až když uvidíš krev', 'Před tím, než se pacienta dotkneš', 'Po ošetření', 'Jen u nakažlivých nemocí'], 1, 'Ochrana se nasazuje předem.'),
        Q('Na místě se střílí. Co uděláš?', ['Jdeš dovnitř opatrně', 'Počkáš v bezpečí na SASP', 'Odjedeš pryč', 'Zavoláš pacienta ven'], 1, 'Do nebezpečí vstupuje policie, ne zdravotník.'),
      ],
    }),

    LX('b-kompetence', 'Kdo co smí: EMT, AEMT a Paramedic', 8, 'Tvoje role v posádce a kdy volat vyšší pozici.', {
      intro: 'Každá pozice má svůj rozsah. Jako EMT nebo Advanced EMT zvládáš vyšetření, resuscitaci, ošetření úrazů a převoz – léky podává Paramedic. Je důležité vědět, kde tvoje práce končí a kdy zavolat pomoc.',
      vyklad: `### Proč existují pozice

Záchranná služba funguje jako tým. Každý člen má jiný výcvik a podle toho jiné oprávnění. Je to ochrana pacienta: úkony, které mohou ublížit (léky do žíly, výboj, zajištění dýchacích cest trubičkou), dělají ti, kdo je umí bezpečně. Zároveň to chrání tebe – když děláš jen to, co umíš a smíš, nemůžeš se dostat do problému.

### Co děláš jako EMT a AEMT

Jsi „ruce a oči“ posádky: zajistíš bezpečnost, vyšetříš pacienta podle XABCDE, změříš životní funkce, zastavíš krvácení, uděláš dlahu, resuscituješ a použiješ AED, dáš kyslík, pomůžeš pacientovi s jeho vlastním lékem (inhalátor, adrenalinové pero) a cukrem ústy, připravíš pacienta k převozu a zapíšeš výjezd. U nás v RP platí, že **EMT jezdí vždy s posádkou**, **Advanced EMT může jezdit i samostatně**.

### Co nedělá EMT ani AEMT

Nepodává léky do žíly ani do svalu, nezavádí žilní vstup, nedává ruční výboj ani nezajišťuje dýchací cesty trubičkou. To je práce **Paramedica** a vyšších pozic.

### Kdy volat Paramedica

Vždy, když stav pacienta přesahuje tvoje možnosti: bezvědomí, silné krvácení, které nejde zastavit, dušení, bolest na hrudi, křeče, těžký úraz, alergie s otokem, předávkování, porod. Zavolat posilu není selhání – je to správné rozhodnutí. Mezitím děláš to nejlepší, co umíš.`,
      blocks: [
        T(['Pozice', 'Jezdí', 'Navíc smí'], [
          ['EMT', 'Jen s posádkou', 'Vyšetření, KPR + AED, krvácení, dlahy, kyslík, převoz'],
          ['Advanced EMT', 'I samostatně', 'Totéž jako EMT'],
          ['Paramedic a výš', 'Samostatně', 'Léky, žilní a kostní vstup, ruční výboj, pokročilé dýchací cesty'],
        ]),
        B('tip', 'Pravidlo', 'Když si nejsi jistý, jestli úkon smíš, nedělej ho a zeptej se. Pacientovi víc pomůže včasné přivolání Paramedica než riskantní pokus.'),
      ],
      quiz: [
        Q('Smí EMT podat lék do žíly?', ['Ano', 'Ne, to dělá Paramedic', 'Jen v noci', 'Jen kyslík do žíly'], 1, 'Léky podává Paramedic a vyšší pozice.'),
        Q('Kdo může u nás jezdit samostatně?', ['EMT', 'Advanced EMT a vyšší', 'Nikdo', 'Jen řidič'], 1, 'EMT jezdí vždy s posádkou.'),
        Q('Pacient má těžkou alergickou reakci s otokem. Co uděláš?', ['Nic', 'Zavoláš Paramedica a do té doby pomůžeš s jeho vlastním adrenalinovým perem', 'Podáš adrenalin do žíly', 'Odvezeš ho bez ohlášení'], 1, 'Pomoc s vlastním lékem a včasné přivolání PM.'),
      ],
    }),

    LX('b-komunikace', 'Komunikace s pacientem, posádkou a nemocnicí', 8, 'Jak mluvit s vystrašeným člověkem, jak se domluvit v týmu a jak předat pacienta.', {
      intro: 'Dobrá komunikace uklidní pacienta, zabrání chybám v týmu a zajistí, že nemocnice ví všechno důležité. Je to dovednost, kterou se dá naučit.',
      vyklad: `### S pacientem

Pacient je vystrašený, bolí ho to a často neví, co se děje. Představ se („Dobrý den, jsem Alex ze záchranky“), zeptej se na jméno a oslovuj ho jím. Mluv klidně, pomalu a jednoduše. Než něco uděláš, řekni, co děláš („teď vám změřím tlak, trochu to stiskne“). Ptej se otevřeně („Co se stalo?“) a nech ho domluvit. Klid, který vyzařuješ, se přenáší – i když uvnitř klidný nejsi.

### V posádce

V týmu se mluví stručně a jasně. Když ti kolega něco řekne, zopakuj to („Dávám kyslík 15 litrů“ – „Kyslík 15 litrů běží“). Tak se nic neztratí ani nezdvojí. Když vidíš chybu nebo nebezpečí, řekni to hned, bez ohledu na pozici – i služebně starší kolega se může splést.

### Vysílačka

Na vysílačce se mluví krátce: kdo volá, komu, co potřebuje. Nejdřív si zprávu promysli, pak stiskni tlačítko.

### Předání v nemocnici

Personál v nemocnici neví nic. Předání podle **MIST** (u úrazu) zajistí, že nic nevynecháš: **M**echanismus (co se stalo), **I**njuries (jaká zranění), **S**igns (životní funkce a jak se měnily), **T**reatment (co jste udělali a kdy – turniket, kyslík). Předávej celému týmu najednou a ještě před přeložením na lůžko.`,
      blocks: [
        T(['MIST', 'Příklad'], [['Mechanismus', 'Řidič, náraz do stromu asi 60 km/h, nepřipoutaný'], ['Injuries', 'Rána na čele, bolest hrudníku vpravo, deformita pravého předloktí'], ['Signs', 'Tep 110, tlak 120/80, saturace 95 %, při vědomí'], ['Treatment', 'Obvaz hlavy, dlaha předloktí, kyslík, krční límec']]),
        B('rp', 'V RP', '/me si klekne k pacientovi a představí se  →  /do Jak se pacient jmenuje a co mu je?'),
      ],
      quiz: [
        Q('Co je MIST?', ['Lék', 'Osnova předání pacienta (mechanismus, zranění, funkce, ošetření)', 'Druh obvazu', 'Vysílačka'], 1, 'Strukturované předání.'),
        Q('Kolega řekne „dávám kyslík“. Co odpovíš?', ['Nic', 'Zopakuješ: „Kyslík běží“ – potvrzení', 'Ok', 'Zeptáš se proč'], 1, 'Uzavřená smyčka komunikace.'),
      ],
    }),
  ],
};

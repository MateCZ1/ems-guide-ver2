import { T, S, B, Q, LX } from '../_h.js';

export default {
  id: 'b-stavy', title: 'Nejčastější akutní stavy', summary: 'Bolest na hrudi, mrtvice, dušnost, alergie, nízký cukr a křeče, bezvědomí a otravy – co poznat a co udělat do příjezdu Paramedica.',
  lessons: [
    LX('b-hrudnik', 'Bolest na hrudi', 8, 'Jak poznat možný infarkt a co dělat.', {
      intro: 'Bolest na hrudi může být infarkt – ucpaná tepna srdce. Rozhoduje čas, proto se jedná rychle a volá se Paramedic.',
      vyklad: `### Co je infarkt

Srdce vyživují tepny na jeho povrchu. Když se jedna z nich ucpe sraženinou, část srdečního svalu přestane dostávat krev a začne odumírat. Čím déle je tepna ucpaná, tím víc srdce zemře. V nemocnici ji umí otevřít – ale musí tam pacient být včas.

### Jak se projevuje

Typicky **svíravá, tlaková bolest za hrudní kostí** („jako by mi na hrudi seděl slon“), trvá déle než pár minut, může vystřelovat do levé ruky, krku, čelisti nebo zad. K tomu pocení, nevolnost, dušnost, strach. **Ženy, diabetici a senioři** ale často mají jen dušnost, slabost, bolest břicha nebo „necítí se dobře“.

### Co uděláš

1. Posaď pacienta do pohodlné polohy (obvykle polosed), uklidni ho, ať nechodí.
2. Změř životní funkce, saturaci. **Kyslík jen když je saturace pod 94 %** nebo je dušný.
3. Zeptej se na léky – pokud má **vlastní nitroglycerin** (sprej pod jazyk), může si ho vzít podle toho, jak mu ho předepsal lékař.
4. **Volej Paramedica** – potřebuje 12svodové EKG, léky a rychlý převoz do nemocnice, která otevírá tepny.
5. Připrav AED – infarkt může vyvolat zástavu.`,
      blocks: [
        B('danger', 'Zástava hrozí', 'Pacient s infarktem se může během minut zastavit. Měj AED u sebe a pacienta nespouštěj z očí.'),
        B('rp', 'V RP', '/me posadí pacienta do polosedu a ptá se, kde přesně ho bolí  →  /do Kam bolest vystřeluje a jak dlouho trvá?'),
      ],
      quiz: [
        Q('Typická bolest při infarktu je:', ['Píchavá při doteku', 'Svíravá tlaková za hrudní kostí, může vystřelovat do ruky a čelisti', 'Jen v kolenou', 'Svědivá'], 1, 'Klasický popis.'),
        Q('Kdy podáš kyslík pacientovi s bolestí na hrudi?', ['Vždy na maximum', 'Při saturaci pod 94 % nebo dušnosti', 'Nikdy', 'Jen po EKG'], 1, 'Zbytečný kyslík může škodit.'),
        Q('Co si připravíš k pacientovi s možným infarktem?', ['Turniket', 'AED', 'Dlahu', 'Nic'], 1, 'Riziko zástavy.'),
      ],
    }),

    LX('b-mrtvice', 'Mozková mrtvice (BE-FAST)', 8, 'Rychlý test a proč je důležitý čas.', {
      intro: 'Mrtvice je ucpaná nebo prasklá céva v mozku. Za každou minutu odumírají miliony nervových buněk. Rychlý test BE-FAST ti pomůže ji poznat.',
      vyklad: `### Co se děje

Část mozku přestane dostávat krev. Podle toho, která část to je, pacient najednou nemůže hýbat rukou, nemluví, má pokleslý koutek nebo nevidí. V nemocnici umějí ucpanou cévu otevřít – ale jen v určitém čase od začátku příznaků.

### BE-FAST

- **B – Balance (rovnováha):** náhle se motá, nemůže stát.
- **E – Eyes (oči):** náhle nevidí nebo vidí dvojitě.
- **F – Face (obličej):** požádej ho, ať se usměje – klesá jeden koutek?
- **A – Arm (paže):** ať předpaží obě ruce se zavřenýma očima – jedna klesá?
- **S – Speech (řeč):** ať zopakuje jednoduchou větu – mluví nesrozumitelně nebo nerozumí?
- **T – Time (čas):** zjisti, **kdy byl naposledy zdravý**. To je nejdůležitější informace pro nemocnici.

### Co uděláš

Změř **cukr** (nízký cukr umí mrtvici napodobit), saturaci a tlak. Nic nedávej ústy (může mít poruchu polykání). Polohu s hlavou mírně zvednutou. Zjisti čas a vezmi s sebou svědka nebo jeho telefon. Volej Paramedica a jeďte rychle.`,
      blocks: [
        T(['BE-FAST', 'Test'], [['Balance', 'Stojí, chodí rovně?'], ['Eyes', 'Vidí normálně?'], ['Face', 'Úsměv – klesá koutek?'], ['Arm', 'Předpažení – klesá ruka?'], ['Speech', 'Zopakuje větu?'], ['Time', 'Kdy byl naposledy zdravý?']]),
      ],
      quiz: [
        Q('Co je u mrtvice nejdůležitější zjistit od rodiny?', ['Krevní skupinu', 'Kdy byl naposledy zdravý', 'Oblíbené jídlo', 'Adresu práce'], 1, 'Rozhoduje o léčbě.'),
        Q('Co změříš u každého s příznaky mrtvice?', ['Teplotu ucha', 'Cukr', 'Délku nohy', 'Nic'], 1, 'Nízký cukr napodobí mrtvici.'),
      ],
    }),

    LX('b-dusnost', 'Dušnost a astma', 8, 'Jak pomoci dušnému pacientovi a s jeho inhalátorem.', {
      intro: 'Dušnost je pro pacienta děsivá. Správná poloha, kyslík a pomoc s jeho inhalátorem mu ulehčí, než přijede Paramedic.',
      vyklad: `### Proč je člověk dušný

Příčin je mnoho: astma (stažené průdušky), zápal plic, tekutina v plicích při selhání srdce, alergie, plicní embolie, panika. Ty nemusíš přesně určit příčinu – musíš poznat, jak vážné to je, a pomoci.

### Jak vážné to je

Varovné známky: pacient **nedokáže říct celou větu**, sedí v předklonu a opírá se o ruce, zatahuje kůži mezi žebry, má modré rty, saturace pod 90 %, je zmatený nebo ospalý. U astmatu je zrádné, když **pískoty utichnou** – neznamená to zlepšení, ale že vzduch skoro neproudí.

### Co uděláš

1. **Posaď ho** – vsedě nebo v předklonu se dýchá líp než vleže.
2. **Kyslík** podle saturace (cíl 94–98 %; u známé CHOPN stačí 88–92 %).
3. Pokud má **vlastní inhalátor** na astma (záchranný, obvykle modrý – salbutamol), pomoz mu ho použít: protřepat, vydechnout, nádech a stisk, zadržet dech.
4. Uklidni ho – strach dušnost zhoršuje.
5. **Volej Paramedica** u těžké dušnosti.`,
      blocks: [
        B('danger', 'Tichý hrudník', 'Astmatik, který přestal pískat, nemluví a je ospalý, je v ohrožení života. Volej Paramedica okamžitě.'),
      ],
      quiz: [
        Q('Dušný pacient – jaká poloha?', ['Vleže na zádech', 'Vsedě nebo v předklonu', 'Na břiše', 'Hlavou dolů'], 1, 'Vsedě se dýchá snadněji.'),
        Q('Astmatik přestal pískat a je ospalý. Znamená to:', ['Zlepšení', 'Ohrožení života – vzduch skoro neproudí', 'Spánek', 'Nic'], 1, 'Tichý hrudník.'),
      ],
    }),

    LX('b-alergie', 'Těžká alergická reakce (anafylaxe)', 8, 'Jak poznat anafylaxi a jak pomoci s adrenalinovým perem.', {
      intro: 'Anafylaxe je prudká alergie celého těla – otéká hrdlo a padá tlak. Jediný lék, který ji zastaví, je adrenalin. Pokud má pacient vlastní pero, pomůžeš mu ho použít.',
      vyklad: `### Co se děje

Tělo přehnaně zareaguje na něco (včelí bodnutí, ořechy, lék). Rozšíří se cévy (tlak klesá), otékají tkáně (rty, jazyk, hrdlo) a stahují se průdušky (dušnost). Během minut se může zavřít hrdlo nebo zastavit srdce.

### Jak ji poznat

Po kontaktu s alergenem: **kopřivka a svědění**, k tomu **otok rtů, jazyka, víček**, **dušnost, pískoty, chrapot**, **závratě, slabost, kolaps**, někdy zvracení a bolest břicha.

### Co uděláš

1. Pokud má pacient **vlastní adrenalinové pero** (autoinjektor), pomoz mu ho použít: sundat pojistku, přitlačit na **zevní stranu stehna** (může být přes oblečení), podržet podle návodu (obvykle 3–10 s), pak masírovat místo.
2. Volej Paramedica – i když se zlepší, reakce se může vrátit.
3. Poloha: dušný vsedě; s nízkým tlakem a závratí vleže se zvednutýma nohama.
4. Kyslík, sleduj dýchání a vědomí.
5. Pokud se do 5–15 minut nezlepší a má druhé pero, může dostat druhou dávku.

Pero nikdy nepíchej do prstu, ruky ani do žíly – jen do svalu na stehně. Prázdné pero si vezmi s sebou, ať nemocnice ví, kolik adrenalinu dostal a kdy.`,
      blocks: [
        S('Adrenalinové pero', ['Sundej pojistku (podle typu pera).', 'Přitlač na zevní stranu stehna – i přes oblečení.', 'Drž podle návodu (3–10 s).', 'Zapiš čas, volej PM.']),
      ],
      quiz: [
        Q('Kam se aplikuje adrenalinové pero?', ['Do paže', 'Do zevní strany stehna', 'Do břicha', 'Pod jazyk'], 1, 'Nejrychlejší vstřebání.'),
        Q('Pacientovi se po peru zlepšilo. Může zůstat doma?', ['Ano', 'Ne – reakce se může vrátit, volat PM a do nemocnice', 'Jen přes noc', 'Ano, s ledem'], 1, 'Druhá vlna reakce.'),
      ],
    }),

    LX('b-cukr-krece', 'Nízký cukr a křeče', 8, 'Diabetik, který je zmatený, a pacient se záchvatem.', {
      intro: 'Nízký cukr se snadno splete s opilostí nebo mrtvicí, a přitom se rychle léčí. Při epileptickém záchvatu je hlavní chránit pacienta před zraněním.',
      vyklad: `### Nízký cukr (hypoglykémie)

Mozek potřebuje cukr. Když ho chybí (diabetik si píchl inzulin a nenajedl se, cvičil), začne se pacient potit, třást, je zmatený, agresivní nebo jako opilý, později upadne do bezvědomí nebo má křeče. **Změř cukr** – pod 4 mmol/l je nízký.

Pokud je **při vědomí a umí polykat**, dej mu něco sladkého: hroznový cukr, slazený nápoj, džus. Za 15 minut cukr změř znovu. Pokud je **v bezvědomí nebo nepolyká**, nic mu do úst nedávej (mohl by se udusit) – polož ho do zotavovací polohy a volej Paramedica, ten podá cukr do žíly.

### Epileptický záchvat

Pacient upadne, celé tělo se křečovitě napíná a cuká, může mít pěnu u úst a pomočit se. Většina záchvatů do 2–3 minut sama přestane.

1. **Chraň ho:** odstraň předměty kolem, pod hlavu něco měkkého.
2. **Nic mu nedávej do úst** a nedrž ho silou.
3. **Měř čas.**
4. Po záchvatu ho dej do **zotavovací polohy**, kontroluj dýchání. Bude zmatený a ospalý – je to normální.
5. **Změř cukr.**
6. **Volej Paramedica**, když záchvat trvá **přes 5 minut**, opakuje se, pacient se neprobírá, je to první záchvat, je zraněný, těhotná nebo diabetik.`,
      blocks: [
        B('danger', 'Do úst nic', 'Pacientovi v bezvědomí ani při záchvatu nic nedávej do úst – mohl by se udusit nebo tě pokousat.'),
      ],
      quiz: [
        Q('Zmatený diabetik, cukr 2,5, umí polykat. Co uděláš?', ['Nic', 'Dáš mu něco sladkého a za 15 min změříš znovu', 'Dáš mu inzulin', 'Necháš ho spát'], 1, 'Rychlý cukr ústy.'),
        Q('Záchvat křečí trvá 6 minut. Co uděláš?', ['Čekáš dál', 'Voláš Paramedica – je to status epilepticus', 'Dáš mu vodu', 'Držíš ho silou'], 1, 'Nad 5 minut potřebuje lék.'),
        Q('Co dáš pacientovi při křečích do úst?', ['Lžíci', 'Nic', 'Gázu', 'Cukr'], 1, 'Riziko udušení a pokousání.'),
      ],
    }),

    LX('b-bezvedomi', 'Bezvědomí a otravy', 8, 'Systematický postup u pacienta, který nereaguje.', {
      intro: 'Pacient, který nereaguje, může mít desítky příčin. Ty nemusíš znát všechny – musíš zajistit, že dýchá, a hledat stopy.',
      vyklad: `### Priority

U pacienta v bezvědomí jsou nejdůležitější **dýchací cesty a dýchání**. Člověk v bezvědomí ztrácí napětí svalů – jazyk zapadne a ucpe hrdlo, a když zvrací, může vdechnout zvratky. Proto:

1. Zkontroluj, jestli **dýchá normálně**. Nedýchá → resuscitace.
2. Dýchá → **zotavovací poloha** (pokud není podezření na páteř), kyslík.
3. Změř životní funkce a **cukr**.
4. Hledej stopy: obaly od léků, lahve, injekční stříkačky, náramek s diagnózou (diabetes, epilepsie), zranění hlavy, zápach (alkohol, aceton).
5. Ptej se svědků, co se stalo.
6. Volej Paramedica.

### Otravy a předávkování

Pacient po předávkování **opioidy** (heroin, fentanyl, silné léky proti bolesti) má velmi úzké zornice a dýchá pomalu nebo vůbec. Hlavní je **dýchat za něj vakem s kyslíkem** – tím mu zachraňuješ život. Paramedic má protilátku (naloxon). U drog dbej na vlastní bezpečnost – rukavice, nesahat na prášek, pozor na jehly.

Nikdy neprovokuj zvracení. Obaly a zbytky látky vezmi s sebou do nemocnice.`,
      blocks: [
        S('Bezvědomí – postup', ['Bezpečnost.', 'Dýchá normálně? Ne → KPR.', 'Ano → zotavovací poloha, kyslík.', 'Funkce + cukr.', 'Stopy, svědci.', 'Volej Paramedica.']),
      ],
      quiz: [
        Q('Pacient v bezvědomí dýchá normálně. Co uděláš jako první?', ['Necháš ho na zádech', 'Zotavovací poloha a kyslík', 'Dáš mu vodu', 'Zatřeseš s ním silně'], 1, 'Udržet dýchací cesty volné.'),
        Q('Úzké zornice a dýchání 4× za minutu. Co je nejdůležitější?', ['Studená voda', 'Dýchat za něj vakem s kyslíkem a volat PM', 'Vyvolat zvracení', 'Nic'], 1, 'Pravděpodobně opioidy – hypoxie zabíjí.'),
      ],
    }),
  ],
};

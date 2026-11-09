import { T, S, B, Q, LX } from '../_h.js';

export default {
  id: 'b-intranet', title: 'Práce v intranetu', summary: 'Docházka, zápis výjezdu, Průvodce výjezdem, materiály, předpisy a žádosti.',
  lessons: [
    LX('b-intranet-sluzba', 'Služba a zápis výjezdu', 10, 'Jak nastoupit do služby, zapsat výjezd a co se s tím děje dál.', {
      intro: 'Intranet je místo, kde se zapisuje služba a výjezdy. Ze zápisů se počítají prémie, statistiky a v případě potřeby se podle nich dohledá, co se stalo.',
      vyklad: `### Nástup a konec služby

Když začínáš službu, klikni nahoře na **„Nastoupit do služby“** (jde to i přes Discord). Když končíš, službu ukonči. Během služby ti systém občas připomene, jestli jsi pořád ve službě – potvrď to. Docházka slouží k výpočtu prémií a k přehledu, kdo je zrovna k dispozici. Když na službu zapomeneš, napiš o opravu.

### Zápis výjezdu

Po každém výjezdu zapiš, co se stalo, v sekci **„Zápisy výjezdů“**. Zapisuješ, kdo byl pacient, co se stalo, co jsi našel (XABCDE), co jsi udělal a kam jsi pacienta předal. Pomůže ti **„Průvodce výjezdem“** (modré tlačítko nahoře) – provede tě XABCDE krok za krokem a z odpovědí sestaví zápis. Ze zápisů se počítají prémie za výjezdy a jsou podkladem, kdyby se později něco řešilo.

### Proč zapisovat pečlivě

Co není zapsané, jako by se nestalo. Když se pacient později zhorší nebo si stěžuje, zápis je jediný důkaz, co jsi viděl a udělal. Zapisuj pravdivě, včetně časů (třeba čas turniketu) a toho, co jsi neudělal a proč.

### Pacienti

V sekci **„Pacienti“** najdeš historii pacientů – když se k někomu vracíš, uvidíš předchozí výjezdy.`,
      blocks: [
        S('Po výjezdu', ['Otevři Zápisy výjezdů (nebo Průvodce výjezdem).', 'Vyplň pacienta, co se stalo, nález XABCDE.', 'Zapiš, co jsi udělal a kdy.', 'Kam a komu jsi pacienta předal.', 'Ulož.']),
      ],
      quiz: [
        Q('Kde zapíšeš výjezd?', ['Na papír', 'V intranetu – Zápisy výjezdů / Průvodce výjezdem', 'Nikam', 'Do Discordu do chatu'], 1, 'Ze zápisů jsou prémie i důkaz.'),
        Q('Proč zapisovat čas turniketu?', ['Nemusí se', 'Je to důležitá informace pro nemocnici a důkaz', 'Kvůli prémiím', 'Pro zábavu'], 1, 'Čas turniketu rozhoduje o končetině.'),
      ],
    }),

    LX('b-intranet-pomucky', 'Kde co najdeš', 8, 'Materiály, předpisy, žádosti a další užitečné sekce.', {
      intro: 'Intranet má spoustu sekcí. Nemusíš znát všechny – stačí vědět, kde hledat to nejdůležitější.',
      vyklad: `### Učení

- **Materiály** – encyklopedie postupů a témat, od základů po pokročilé. Když si nejsi jistý postupem, najdeš ho tady.
- **Procvičování** – kvízy na procvičení otázek.
- **Kurzy** – tento kurz BLS, a později ALS a ALS+.

### Pravidla a organizace

- **Interní předpisy** – pravidla nemocnice. Musíš je znát; při nové verzi je potvrdíš.
- **Kalendář** – akce, školení, porady. U povinných akcí se omlouvá předem.
- **Zaměstnanci** – kdo je kdo, telefon.
- **Oblečení** – jaký stejnokroj patří k tvé pozici.

### Žádosti

- **Žádosti** – omluvenka z akce nebo nepřítomnost, žádost o povýšení a další. Vše se schvaluje tam, ne v soukromých zprávách.
- **Napsat vedení** – soukromá zpráva vedení (i anonymní stížnost).

### Vozidla

V sekci **Vozidla** vidíš, které vozidlo je ti přiděleno, a nahlásíš na něm závadu.

### Hledání

Nahoře je **hledání (Ctrl K)** – napiš, co hledáš, a najde stránku, člověka nebo téma.`,
      blocks: [
        T(['Potřebuju…', 'Najdu v'], [['Nastoupit do služby', 'Tlačítko nahoře'], ['Zapsat výjezd', 'Zápisy výjezdů / Průvodce výjezdem'], ['Postup nebo téma', 'Materiály, hledání'], ['Pravidla', 'Interní předpisy'], ['Omluvit se z akce', 'Žádosti'], ['Nahlásit závadu vozidla', 'Vozidla'], ['Napsat vedení', 'Napsat vedení']]),
        B('tip', 'Nevíš si rady?', 'Zeptej se služebně staršího kolegy nebo napiš vedení. Lepší se zeptat než hádat.'),
      ],
      quiz: [
        Q('Kde požádáš o omluvenku z povinné akce?', ['V soukromé zprávě', 'V sekci Žádosti', 'Nikde', 'Na Discordu do obecného chatu'], 1, 'Vše se schvaluje v Žádostech.'),
        Q('Kde najdeš pravidla nemocnice?', ['Materiály', 'Interní předpisy', 'Kalendář', 'Vozidla'], 1, 'Interní předpisy.'),
      ],
    }),
  ],
};

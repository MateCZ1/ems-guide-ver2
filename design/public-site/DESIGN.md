# Pillbox Hill Medical Center — veřejný web

Závazný popis. Co se na veřejný web přidává, vypadá a chová se takhle. Intranet má jiný vzhled a sem nepatří (`glass.css`, `look.js` na veřejném webu nenačítat).

## Stavba

| Soubor | Co v něm je |
|---|---|
| `public-site.js` | server vykresluje celé HTML; `page()` je společná kostra (lišta 911, hlavička, patička), každá stránka jen dodá `body` |
| `public.css` | základ (rozvržení, formuláře, dialogy) |
| `public-clean.css` | vzhled: tokeny, přepisy základu, domovská, podstránky, animace; **nové styly sem** |
| `public.js` | hlavička po scrollu, menu, ceník, obrázek u oddělení, počítadla |
| `intro.js` | zapíná úvodní animaci (domovská, jednou za návštěvu) |
| `season.js` | vánoční výzdoba |
| `assets/web/*.jpg` | fotky |

Nový veřejný soubor nebo cestu je potřeba povolit v `isPublic` (`public-site.js`), fotky v `_worker.js` (`/assets/web/[a-z-]+.jpg`). CSP: skripty jen vlastní soubory, obrázky jen z webu, písmo z Google Fonts.

## Charakter

Bílý papír, velké písmo, opravdové fotky, hodně vzduchu. Modrá je signál (odkazy, akce), červená patří jen 911 a tísni. Ploché plochy a vlasové linky. Texty česky, krátké věty, tlačítko = sloveso nebo cíl.

**Ne:** gradienty, sklo, stíny pod kartami, malé verzálkové nadpisky nad sekcemi, tři stejné karty s ikonkou, řada čísel ve sloupcích (čísla píšeme jako větu), smyšlené údaje.

## Barvy (proměnné v `:root`, nepsat natvrdo)

| Proměnná | Hodnota | Použití |
|---|---|---|
| `--paper` | `#ffffff` | stránka |
| `--soft` | `#eef0f6` | střídavá sekce, hlavička bez fotky, pozadí pod obrázky |
| `--ink` / `--ink-2` / `--muted` | `#0a1030` / `#343b58` / `#5d6480` | text |
| `--line` / `--line-2` | `#dfe2ec` / `#c6cbdc` | linky |
| `--primary` / `--primary-hover` | `#1b34d6` / `#0f229c` | akce, odkazy |
| `--tint` | `#e9ecfd` | štítky, vybraná volba |
| `--ground-2` | `#070b24` | lišta, patička, úvodní animace |
| `--accent` | `#a9b8ff` | zvýraznění na tmavé |
| `--emergency` | `#d8231c` | jen 911, tísňová tečka, EKG |

## Písmo

Mona Sans na všechno. Nadpisy: váha 640–650, `font-stretch: 112%`, `letter-spacing: -.035em`, řádek kolem 1.
Domovský nadpis do 96 px, `h1` podstránky do 84 px, `h2` sekce do 62 px, tělo 17 px / 1.62. Čísla `tabular-nums`.

## Tvary a rozvržení

- Šířka obsahu `.ph-wrap` 1344 px, okraj `clamp(18px, 3.4vw, 48px)`; sekce `.ph-section` 72–120 px.
- Tlačítka plně kulatá (999 px), výška 52 px. Karty 6 px, fotky 10 px.
- Zlomy: 1000 px (jeden sloupec), 760 px, 520 px.

## Stavební prvky (použít, nevymýšlet nové)

- **Hlavička podstránky:** `<section class="ph-pagehead"><div class="ph-wrap">` s `h1` a `.ph-lead`. Fotku vpravo přidá `page()` sama podle `PAGE_SHOTS` (nebo parametr `shot`). Stránky, kde se jen vyplňuje (účet, záznamy), jsou bez fotky se `--soft` pozadím.
- **Seznam řádků** s vlasovou linkou a modrou čarou při najetí: `.ph-rows`.
- **Rejstřík s obrázkem:** `.ph-index` + `.ph-stage` (oddělení na domovské).
- **Karta oddělení:** fotka nahoře (`.ph-dept-shot`), logo přes její hranu.
- **Zprávy:** bez rámečků, obrázek se zaoblením (`.ph-news-list`, `.ph-news-home`).
- Nové oddělení potřebuje fotku a řádek v `DEPT_PHOTOS`; bez fotky se ukáže jeho logo.

## Pohyb

Jedna křivka `--sign-ease: cubic-bezier(.22, 1, .36, 1)`.

- Nadpis domovské: slova vyjedou zpod masky (`riseWords`, `.ph-w`).
- Fotky: odkryv zdola (`ph-wipe`); text: vyjede a prolne se (`ph-fade`).
- Se scrollem (`animation-timeline: view()`): jemný posun fotek, nadpisy sekcí.
- Najetí: šipka se posune, čára se dokreslí. Karty neposkakují.
- Mezi stránkami `@view-transition`.
- Úvodní animace: `--ground-2`, „Pillbox Hill“ vlevo dole, EKG s vlnami P, QRS, T a svítícím hrotem, pak odjede nahoru (za ní modrá vrstva). Cca 2,7 s, neblokuje klikání. Neprodlužovat, žádnou další velkou animaci nepřidávat.
- Vše vypnuté při `prefers-reduced-motion`.

## Fotky

Skutečné fotky s volnou licencí (teď Unsplash). Žádná evropská vozidla, prostředí Kalifornie (ne New York), žádní hasiči (jsme nemocnice), žádné děti. Dost velké pro svůj rám (na šířku 1600 px, na výšku 1000 px). Když se fotka vymění pod stejným názvem, zvednout `?v=` (prohlížeč ji drží hodinu).

## Kontrola před odevzdáním

Počítač 1440 a mobil 375 bez vodorovného posuvu, 911 vidět na první obrazovce, `node --test tests/*.test.mjs`.

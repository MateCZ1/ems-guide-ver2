# EMS Internal System

Interní web EMS pro FiveM roleplay (`/intranet`) a veřejný web nemocnice Pillbox Hill (`/`): encyklopedie materiálů, testy a procvičování, zaměstnanci a oddělení, docházka a prémie, zápisy výjezdů a lékařské záznamy, finance, smlouvy a certifikáty, kalendář a Discord bot. Běží jako jeden Cloudflare Worker (`ems-guide-ver2`) na free tarifu.

## Přístup

`_worker.js` před vydáním čehokoli ověří:

1. přihlášení přes Discord OAuth2,
2. členství na přístupovém Discord serveru (`DISCORD_GUILD_ID`),
3. roli pro přístup na web (`DISCORD_REQUIRED_ROLE_ID`), kterou správce přiděluje ručně.

Intranet: bez platné relace se nevydá `index.html`, `app.js`, `data.js` ani obrázky. Veřejný web a veřejné odkazy (zveřejněné záznamy, smlouvy k podpisu, certifikáty) jdou bez přihlášení. Relace se průběžně obnovuje a role se přitom znovu čtou z Discordu, takže odebraná role znamená konec přístupu.

## Struktura

| Soubor / složka | Co to je |
|---|---|
| `_worker.js` | server: přihlášení, API, Discord bot, noční a hodinové úlohy; skládá moduly níž |
| `public-site.js`, `public-forms.js`, `public.css`, `public.js` | veřejný web nemocnice, kariéra, formuláře oddělení |
| `duty.js` | docházka (nástup/ukončení služby), kontroly, výpočet a kontrola prémií |
| `call-reports.js`, `call-report-builder.js` | zápisy výjezdů (formulář, doporučení, MKN-10, triáž), historie pacienta |
| `medical-records.js`, `medical-presets.js`, `mkn10.json` | lékařské záznamy a jejich předvolby, číselník MKN-10 |
| další `*.js` moduly serveru | certifikáty, fotky, náklady, ošetření složek, vyúčtování pro vládu, koroner, Discord logy |
| `app.js`, `index.html`, `styles.css`, `unified.css`, `glass.css` | webová aplikace intranetu (bez build kroku, CSP `script-src 'self'`) |
| `contract.css`, `contract.js` | dokumenty jako papír (smlouvy, záznamy, certifikáty) |
| `field-guide.js`, `field-guide-data.js` | průvodce XABCDE na výjezd |
| `data.js` | materiály encyklopedie |
| `assets/` | obrázky k materiálům a ikony |
| `migrations/` | schéma databáze D1 (číslované SQL soubory) |
| `scripts/restore-backup.mjs` | převod stažené zálohy na SQL pro obnovu |
| `tests/` | testy proti skutečné SQLite databázi (`npm test`) |

Kořen repozitáře je zároveň složka se statickými soubory; co se ven vydávat nesmí (server, testy, migrace, skripty…), je v `.assetsignore`.

## Vývoj

```bash
npm test
```

Nasazení, databáze a proměnné jsou popsané v [NASAZENI-CLOUDFLARE.md](NASAZENI-CLOUDFLARE.md).

## Důležité

- GitHub repozitář musí zůstat soukromý — obsahuje materiály i celý server.
- Tajné hodnoty (Discord Client Secret, Session Secret, token bota, webhooky) patří jen do šifrovaných proměnných Cloudflare, nikdy do repozitáře.
- Jde o materiál pro roleplay, nikoliv skutečnou zdravotnickou příručku.

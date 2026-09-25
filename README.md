# EMS Internal System

Interní web EMS pro FiveM roleplay: encyklopedie materiálů, testy a procvičování, zaměstnanci a oddělení, kalendář, omluvenky, vozidla, oblečení, povýšení a Discord bot. Běží jako jeden Cloudflare Worker (`ems-guide-ver2`) na free tarifu.

## Přístup

`_worker.js` před vydáním čehokoli ověří:

1. přihlášení přes Discord OAuth2,
2. členství na přístupovém Discord serveru (`DISCORD_GUILD_ID`),
3. roli pro přístup na web (`DISCORD_REQUIRED_ROLE_ID`), kterou správce přiděluje ručně.

Bez platné relace se nevydá `index.html`, `app.js`, `data.js` ani obrázky. Relace se průběžně obnovuje a role se přitom znovu čtou z Discordu, takže odebraná role znamená konec přístupu.

## Struktura

| Soubor / složka | Co to je |
|---|---|
| `_worker.js` | celý server: přihlášení, API, Discord bot, noční a hodinové úlohy |
| `app.js`, `index.html`, `styles.css` | webová aplikace (bez build kroku, CSP `script-src 'self'`) |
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

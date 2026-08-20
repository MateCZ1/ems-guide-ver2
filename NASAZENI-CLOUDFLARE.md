# Nasazení EMS webu s Discord ověřením

Bot nemusí běžet na počítači. Přihlášení obsluhuje `_worker.js` přímo na Cloudflare Pages.

## 1. Připrav GitHub

1. Nahraj celý obsah této složky do GitHub repozitáře.
2. Repozitář nastav jako **Private** — `data.js` obsahuje všechny materiály.
3. V **Settings → Pages** vypni původní GitHub Pages, jinak by zůstala veřejná nezabezpečená kopie.

## 2. Vytvoř Cloudflare Pages projekt

1. Přihlas se do [Cloudflare Dashboardu](https://dash.cloudflare.com/).
2. Otevři **Workers & Pages → Create → Pages → Connect to Git**.
3. Propoj GitHub a vyber soukromý repozitář.
4. Framework nastav na **None**.
5. **Build command** nech prázdný.
6. Pokud jsou soubory v kořeni repozitáře, nastav **Build output directory** na `.`.
7. Pokud je web ve složce `outputs/ems-web-encyklopedie`, nastav ji jako **Root directory** a výstup na `.`.
8. Spusť první nasazení a poznamenej si adresu, například `https://ems-field-guide.pages.dev`.

První nasazení ukáže hlášení o chybějícím nastavení. To je v této fázi správně.

## 3. Vytvoř Discord aplikaci

1. Otevři [Discord Developer Portal](https://discord.com/developers/applications).
2. Klikni na **New Application** a pojmenuj ji například `EMS Field Guide`.
3. V **OAuth2 → Redirects** přidej přesnou adresu:

```text
https://ems-field-guide.pages.dev/auth/callback
```

4. Ulož změnu.
5. Zkopíruj **Client ID / Application ID**.
6. Vytvoř nebo zobraz **Client Secret**.

Na Discord server není potřeba přidávat bota. Web používá OAuth2 scopes `identify` a `guilds.members.read`.

## 4. Získej ID Discord serveru a role

1. V Discordu zapni **User Settings → Advanced → Developer Mode**.
2. Klikni pravým tlačítkem na ikonu serveru a vyber **Copy Server ID**.
3. Pokud chceš přístup omezit rolí, klikni v nastavení rolí pravým tlačítkem na roli a vyber **Copy Role ID**.

Bez ID role se dostane dovnitř každý člen daného serveru. S ID role musí být členem serveru a současně mít tuto roli.

## 5. Nastav Cloudflare proměnné

V Cloudflare projektu otevři **Settings → Variables and Secrets** a přidej:

| Název | Hodnota | Typ |
|---|---|---|
| `SITE_URL` | finální `https://...pages.dev` adresa | běžná proměnná |
| `DISCORD_CLIENT_ID` | Client/Application ID | běžná proměnná |
| `DISCORD_CLIENT_SECRET` | Discord Client Secret | **Secret / Encrypt** |
| `DISCORD_GUILD_ID` | ID Discord serveru | běžná proměnná |
| `DISCORD_REQUIRED_ROLE_ID` | ID povolené role | volitelná |
| `SESSION_SECRET` | dlouhý náhodný klíč | **Secret / Encrypt** |
| `SESSION_TTL_HOURS` | `8` | volitelná |

Na Macu vygeneruješ `SESSION_SECRET` v Terminálu:

```bash
openssl rand -base64 48
```

Tento klíč ani Discord Client Secret nikdy nevkládej do GitHubu. Po uložení proměnných spusť nové produkční nasazení v **Deployments**.

## 6. Otestuj web

1. Otevři web v anonymním okně — musí se zobrazit přihlašovací obrazovka.
2. Otevři přímo `/data.js` — bez přihlášení musí vrátit `401` a neukázat materiály.
3. Přihlas se členem správného serveru — web se musí otevřít.
4. Vyzkoušej účet mimo server a případně člena bez požadované role — přístup musí být zamítnut.
5. Klikni na **Odhlásit** a znovu zkus `/data.js`.

## Odebrání přístupu

Relace standardně platí 8 hodin. Po odebrání role může existující relace fungovat až do vypršení. Pro rychlejší kontrolu nastav `SESSION_TTL_HOURS` na `1`.

Pro okamžité odhlášení všech uživatelů změň `SESSION_SECRET` a spusť nové nasazení.

## Vlastní doména

Po přidání vlastní domény změň `SITE_URL`, přidej novou adresu s `/auth/callback` do Discord OAuth2 Redirects a znovu web nasaď.

## Časté problémy

- **Invalid OAuth2 redirect_uri:** Discord Redirect URL a `SITE_URL` se neshodují znak po znaku.
- **Uživatel není členem serveru:** zkontroluj `DISCORD_GUILD_ID` a přihlašovaný účet.
- **Chybí role:** do `DISCORD_REQUIRED_ROLE_ID` patří číselné ID, nikoliv název role.
- **Změny se neprojevily:** po změně proměnných spusť nové produkční nasazení.

## Oficiální dokumentace

- [Cloudflare Pages — Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/)
- [Cloudflare Pages — Advanced Mode](https://developers.cloudflare.com/pages/functions/advanced-mode/)
- [Discord — OAuth2](https://docs.discord.com/developers/topics/oauth2)
- [Discord — Current User Guild Member](https://docs.discord.com/developers/resources/user#get-current-user-guild-member)

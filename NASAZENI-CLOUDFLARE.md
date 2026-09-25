# Nasazení a provoz

Web je Cloudflare Worker `ems-guide-ver2` (konfigurace v `wrangler.jsonc`). Vše běží na free tarifu Cloudflare.

## Nasazení změn

Push na GitHub web **nenasadí** — nasazuje se ručně:

```bash
npm test
npx --yes wrangler deploy
```

## Databáze (D1)

Schéma je v `migrations/` jako číslované SQL soubory. Nová migrace se na produkci spouští **po jednom souboru**:

```bash
npx --yes wrangler d1 execute ems-guide-db --remote --file migrations/00XX_nazev.sql
```

Nepoužívej `wrangler d1 migrations apply` — databáze nemá tabulku s evidencí migrací, takže by se pokusil spustit všechno od začátku. Migraci spusť před nasazením kódu, který ji potřebuje.

## Úložiště a napojení (`wrangler.jsonc`)

| Binding | Typ | K čemu |
|---|---|---|
| `DB` | D1 `ems-guide-db` | téměř všechna data webu |
| `USER_DATA` | KV | sezóny a jejich archiv, banka denních otázek |
| `DEPT_FILES` | R2 `ems-guide-department-files` | přílohy oddělení, fotky oblečení a vozidel, noční zálohy |
| `LOGIN_LIMITER`, `WRITE_LIMITER` | rate limit | ochrana přihlášení a zápisů |
| `ASSETS` | statické soubory | kořen repozitáře (bez souborů z `.assetsignore`) |

Naplánované úlohy: `0 23 * * *` noční synchronizace zaměstnanců z Discordu, `0 * * * *` hodinové úlohy (hlasování o povýšení, připomínky akcí, ranní přehled omluvenek, zálohy mezi 2.–5. hodinou, synchronizace rolí na Discordu v 6:00).

## Proměnné

Běžné proměnné jsou přímo ve `wrangler.jsonc` (`vars`): `DISCORD_CLIENT_ID`, `DISCORD_GUILD_ID`, `DISCORD_REQUIRED_ROLE_ID`, `SESSION_TTL_HOURS`, `SITE_URL`.

Tajné hodnoty se nastavují příkazem `npx wrangler secret put NÁZEV` (nebo v Cloudflare → Settings → Variables and Secrets):

| Název | K čemu |
|---|---|
| `DISCORD_CLIENT_SECRET` | přihlášení přes Discord |
| `SESSION_SECRET` | podpis relací (`openssl rand -base64 48`); změna odhlásí všechny |
| `DISCORD_BOT_TOKEN` | Discord bot: noční synchronizace, přezdívky, oznámení, role |
| `DISCORD_LOGIN_LOG_WEBHOOK_URL` | nepovinné — log přihlášení do kanálu |
| `DISCORD_REPORT_WEBHOOK_URL` | nepovinné — nahlášené nepřesnosti do kanálu |
| `DISCORD_SEASON_WEBHOOK_URL` | nepovinné — vyhlášení sezón do kanálu |

## Discord

- **Přístupový server** (`DISCORD_GUILD_ID`): role pro přístup na web a přezdívky `[EMT] Jméno`, ze kterých se čtou volačky. Roli pro přístup přiděluje správce ručně; odebírá ji tlačítko „Ukončit“ v Zaměstnancích.
- **Oznamovací server** (volitelně jiný, nastavuje se v Administrace → Discord): kanály pro oznámení, pingované role, synchronizace rolí a přezdívek `[EMT-5] Jméno`.
- Bot potřebuje na obou serverech „Server Members Intent“, oprávnění „Spravovat role“ a „Spravovat přezdívky“ a roli výš než role, které přiděluje. Stav ověříš v Administrace → Discord → Test bota.
- Discord aplikace musí mít v **OAuth2 → Redirects** adresu `SITE_URL` + `/auth/callback`.

## Zálohy a obnova

Každou noc se databáze zálohuje do R2 (Administrace → Zálohy, posledních 14 dní). Obnova ze stažené zálohy:

```bash
node scripts/restore-backup.mjs ems-zaloha-2026-09-24.json > restore.sql
npx --yes wrangler d1 execute ems-guide-db --remote --file restore.sql
```

S přepínačem `--tables a,b` se obnoví jen vybrané tabulky. SQL před spuštěním zkontroluj.

## Časté problémy

- **Invalid OAuth2 redirect_uri:** Redirect v Discordu a `SITE_URL` se neshodují znak po znaku.
- **„Chybí požadovaná role“:** do `DISCORD_REQUIRED_ROLE_ID` patří číselné ID role, ne název.
- **Bot nemůže změnit přezdívku nebo roli:** jeho role je v seznamu rolí níž než role dotyčného, nebo chybí oprávnění; majiteli serveru přezdívku nezmění nikdy.
- **Změna proměnné se neprojevila:** po úpravě `vars` znovu spusť `npx wrangler deploy`.

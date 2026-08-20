# EMS Field Guide — chráněný web

Webová EMS encyklopedie pro FiveM roleplay připravená pro Cloudflare Pages a přihlášení přes Discord.

## Přístup

Soubor `_worker.js` před vydáním materiálů ověří:

1. přihlášení přes Discord OAuth2;
2. členství na nastaveném Discord serveru;
3. volitelně také konkrétní Discord roli.

Bez platné relace se nevydá `index.html`, `data.js` ani obrázky. Kompletní postup nasazení je v souboru [NASAZENI-CLOUDFLARE.md](NASAZENI-CLOUDFLARE.md).

## Důležité

- GitHub repozitář s `data.js` musí být soukromý.
- Původní GitHub Pages nasazení musí být vypnuté, protože GitHub `_worker.js` nespustí.
- Discord Client Secret a Session Secret patří pouze do šifrovaných proměnných Cloudflare.
- Jde o materiál pro roleplay, nikoliv skutečnou zdravotnickou příručku.

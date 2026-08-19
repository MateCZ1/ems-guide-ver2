# EMS Field Guide — GitHub Pages

Statická webová verze EMS encyklopedie pro FiveM roleplay. Obsahuje terénní péči, nemocniční péči, psychiatrii a instruktorské materiály pro PD/FD.

## Co web umí

- 12 kapitol a 146 hlavních témat;
- vyhledávání přes celý obsah pomocí `Ctrl/Cmd + K`;
- rychlé přepínání terénní, nemocniční, psychiatrické a instruktorské části;
- samostatné zkratky a cizí pojmy v každé kapitole;
- ukládání oblíbených témat v prohlížeči;
- světlý a tmavý motiv;
- responzivní rozhraní pro počítač i telefon;
- explicitní operační obrázky skryté do potvrzovaného spoileru;
- hlavní ověřovací zdroje přímo na webu.

## Nahrání na GitHub Pages

1. Na GitHubu vytvoř nový veřejný nebo soukromý repozitář.
2. Nahraj do jeho kořenové složky **celý obsah této složky**, včetně `.nojekyll`.
3. V repozitáři otevři **Settings → Pages**.
4. V části **Build and deployment** zvol **Deploy from a branch**.
5. Vyber větev `main`, složku `/ (root)` a potvrď **Save**.
6. Počkej několik minut. GitHub nahoře zobrazí adresu hotové stránky.

Web nepotřebuje databázi, server, Discord bota ani sestavení pomocí npm. Všechny cesty jsou relativní, takže funguje i v projektové adrese typu `uzivatel.github.io/nazev-repozitare/`.

## Aktualizace obsahu

Webová data jsou vytvořená ze stejného zdroje jako Discord bot. Při další větší úpravě materiálů je vhodné znovu vygenerovat `data.js`, aby se obě verze nerozešly.

## Upozornění

Jde o výukový materiál pro FiveM roleplay. Nenahrazuje skutečné zdravotnické vzdělání, místní protokol ani odbornou pomoc.

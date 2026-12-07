# Glossary

Doménové pojmy LazyHunteru. V kóde, tiketoch a návrhoch používaj tieto názvy.

- **Obchod** (`SHOPNAME`): reťazec, ktorého letáky zbierame (LIDL, BILLA, COOP, BIEDRONKA, KAUFLAND, TESCO, BIEDRONKA_PL). `BIEDRONKA` je slovenská Biedronka, `BIEDRONKA_PL` poľská.
- **Zdroj letáku** (`LeafletSource`): web, z ktorého lov berie letáky obchodu (obrázky strán + platnosť), dnes `akcneletaky.sk` alebo `gazetkipromocyjne.net`.
- **Leták** (leaflet): jedno akciové vydanie obchodu s platnosťou od–do, stiahnuté zo zdroja letáku ako sada obrázkov strán. Identifikuje ho `leafletId`.
- **Lov** (hunt, `runHuntJob`): spracovanie aktuálnych letákov jedného obchodu: stiahnutie strán → AI extrakcia → Zod validácia → zápis ponúk → výrez fotiek. Nočný lov spustí lov pre každý obchod.
- **Ponuka** (`ProductPrice`): jedna akciová cena z letáku, platná len počas letáku. Nie je to trvalý produkt; po `validUntil` ju cleanup zmaže.
- **Lokálna cena** (`localPrice`, `localCurrency`): cena ponuky v mene obchodu (PLN), ako je v letáku. Pri ponukách v EUR chýba.
- **Prepočet**: EUR v `price` vypočítané pri love kurzom ECB (`exchangeRate`) z lokálnej ceny; orientačné, v obchode sa platí v lokálnej mene.
- **Spracovaný leták** (`LeafletsDate`): značka, že leták obchodu s danými dátumami už prešiel lovom (aspoň 80 % strán úspešne); lov ho pri ďalšom behu preskočí.
- **Chyba lovu** (`ErrorNotifier`): záznam o zlyhaní niektorého kroku lovu (`ERRORTYPE`: Cheerio, AI model, zápis do DB, Zod, výrez, mazanie).
- **Kategória** (`Category`): jedna z pevného zoznamu kategórií, ktorú AI priradí ponuke (inak `OSTATNE`).
- **Skupina kategórií**: jedna zo 7 skupín vo filtri (Čerstvé, Trvanlivé, Mrazené…) s vlastnou pastelovou farbou; existuje len v UI, server ju nepozná.
- **Zoznam** (`UserList`): zoznam prihláseného používateľa daného typu (`type`, dnes `shoppingList`); jeden na používateľa a typ.
- **Položka zoznamu** (`UserListItem`): snapshot ponuky v zozname (`savedName`, `savedPrice`, `savedStore`). Prežije zmazanie ponuky, väzba `productPriceId` sa vtedy vynuluje.
- **Konektor** (MCP): verejný read-only endpoint `/mcp`, cez ktorý Claude hľadá v aktuálnych ponukách.
- **Hľadanie podľa začiatku slova / časti slova** (`MatchMode` `word` / `substring`): predvolený a záložný režim vyhľadávania podľa názvu.
- **Cleanup**: denná údržba o 00:15, ktorá maže expirované ponuky aj ich fotky.

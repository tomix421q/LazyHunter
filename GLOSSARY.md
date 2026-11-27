# Glossary

Doménové pojmy LazyHunteru. V kóde, tiketoch a návrhoch používaj tieto názvy.

- **Obchod** (`SHOPNAME`): reťazec, ktorého letáky zbierame (LIDL, BILLA, COOP, BIEDRONKA, KAUFLAND, TESCO).
- **Leták** (leaflet): jedno akciové vydanie obchodu s platnosťou od–do, stiahnuté z `akcneletaky.sk` ako sada obrázkov strán. Identifikuje ho `leafletId`.
- **Lov** (hunt, `runHuntJob`): spracovanie jedného letáku jedného obchodu: stiahnutie strán → AI extrakcia → Zod validácia → zápis ponúk → výrez fotiek. Nočný lov spustí lov pre každý obchod.
- **Ponuka** (`ProductPrice`): jedna akciová cena z letáku, platná len počas letáku. Nie je to trvalý produkt; po `validUntil` ju cleanup zmaže.
- **Spracovaný leták** (`LeafletsDate`): značka, že leták obchodu s danými dátumami už prešiel lovom; lov ho pri ďalšom behu preskočí.
- **Chyba lovu** (`ErrorNotifier`): záznam o zlyhaní niektorého kroku lovu (`ERRORTYPE`: Cheerio, AI model, zápis do DB, Zod, výrez, mazanie).
- **Kategória** (`Category`): jedna z pevného zoznamu kategórií, ktorú AI priradí ponuke (inak `OSTATNE`).
- **Zoznam** (`UserList`): zoznam prihláseného používateľa daného typu (`type`, dnes `shoppingList`); jeden na používateľa a typ.
- **Položka zoznamu** (`UserListItem`): snapshot ponuky v zozname (`savedName`, `savedPrice`, `savedStore`). Prežije zmazanie ponuky, väzba `productPriceId` sa vtedy vynuluje.
- **Konektor** (MCP): verejný read-only endpoint `/mcp`, cez ktorý Claude hľadá v aktuálnych ponukách.
- **Hľadanie podľa začiatku slova / časti slova** (`MatchMode` `word` / `substring`): predvolený a záložný režim vyhľadávania podľa názvu.
- **Cleanup**: denná údržba o 00:15, ktorá maže expirované ponuky aj ich fotky.

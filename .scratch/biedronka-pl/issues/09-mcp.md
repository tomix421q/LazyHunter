# MCP: lokálna cena a preklad

Status: hotové (2026-12-07)
Blocked by: 01

- Výstup ponuky v `search_products` a `get_deals`: `localPrice`, `localCurrency`, `exchangeRate`, `translatedName` (len ak sú vyplnené).
- Popis nástrojov: pri `BIEDRONKA_PL` je `price` orientačný prepočet na EUR, v obchode sa platí v PLN (`localPrice`).
- `get_overview` ukáže `BIEDRONKA_PL` a platnosť jej letákov.
- `dedupeOffers` a poradie zliav fungujú bez zmeny (EUR v `price`).

## Comments

**2026-12-07, implementácia**

- Výstup ponuky robí čistá funkcia `toMcpOffer` v `server/src/mcp/productQuery.ts` (predtým `formatProduct` v `mcpServer.ts`). Polia `localPrice`, `localOriginalPrice`, `localCurrency`, `exchangeRate` a `translatedName` pridá len vtedy, keď sú vyplnené.
- `localOriginalPrice` (PLN pred zľavou) je navyše oproti tiketu, aby Claude vedel povedať „bolo 12,99 zł, teraz 9,99 zł“.
- `search_products` a `get_deals` majú spoločnú poznámku `PRICE_NOTE` o EUR prepočte a PLN.
- `get_overview` má v popise, že `BIEDRONKA_PL` je poľská Biedronka. Obchod a jeho letáky ukáže už teraz, lebo zoznam obchodov ide z enumu. Pole s menou obchodu nepribudlo.
- `dedupeOffers` kľúčuje podľa normalizovaného `productName` (pozri tiket 06), poradie zliav je bez zmeny.

# MCP: lokálna cena a preklad

Status: ready-for-agent
Blocked by: 01

- Výstup ponuky v `search_products` a `get_deals`: `localPrice`, `localCurrency`, `exchangeRate`, `translatedName` (len ak sú vyplnené).
- Popis nástrojov: pri `BIEDRONKA_PL` je `price` orientačný prepočet na EUR, v obchode sa platí v PLN (`localPrice`).
- `get_overview` ukáže `BIEDRONKA_PL` a platnosť jej letákov.
- `dedupeOffers` a poradie zliav fungujú bez zmeny (EUR v `price`).

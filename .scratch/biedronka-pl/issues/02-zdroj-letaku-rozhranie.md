# Zdroj letáku ako rozhranie

Status: hotové (2026-12-07)
Blocked by: 01

Refaktoring: návrh rozhrania najprv ukázať v chate, aplikovať až po súhlase.

Dnes `runHuntJob` volá `cheerioService.getImages(url, urlImgs)` cez `switch` a dostane jeden leták (`.first()`). Cieľ:

- Rozhranie zdroja letáku: obchod → `Promise<Leaflet[]>`, kde `Leaflet` = `leafletId`, `validFrom`, `validUntil`, `imagesUrl` (alebo chyba ako dnes v `CheerioResult`).
- Implementácia pre akcneletaky (súčasné správanie, jeden leták) a mapa obchod → zdroj namiesto `switch`.
- `runHuntJob` prejde všetky vrátené letáky; každý preskočí podľa `LeafletsDate` (obchod + dátumy) ako doteraz.

Hotové, keď sa správanie šiestich súčasných obchodov nezmení (rovnaké URL, rovnaké párovanie) a čistá logika parsovania má testy v `tests/` na uloženom HTML (bez sieťových volaní).

# Zdroj gazetkipromocyjne.net

Status: hotové (2026-12-07), v love zatiaľ nezapojené (tiket 05)
Blocked by: 02

Implementácia zdroja letáku pre `BIEDRONKA_PL` z `https://www.gazetkipromocyjne.net/biedronka/` (štruktúra je v `spec.md`).

- Brať len karty z `.gp-current-list`, ktorých názov je v zozname povolených: „Codziennie niskie ceny od poniedziałku“, „Codziennie niskie ceny od czwartku“.
- Dátumy z `.gp-timeline__start` / `.gp-timeline__end` (formát `DD/MM/YYYY`), záložne z `aria-label`.
- URL strán z `data-items` (platný JSON v HTML entitách; reklamy `{html}` bez `src` preskočiť), relatívne `src` doplniť o doménu. `leafletId` = ID z cesty `/pdf/cache/<id>/`.
- Strop 120 strán; pri prekročení zapísať `ErrorNotifier` a orezať.
- Nič nenájdené alebo zmenená štruktúra → `ErrorNotifier` typu `CHEEERIO` ako pri akcneletaky.

Hotové, keď testy v `tests/` na uloženom HTML (snapshot stránky) overia výber letákov, dátumy a URL strán. Žiadne sieťové volanie v testoch.

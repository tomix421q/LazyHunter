# Kurz ECB

Status: hotové (2026-12-07), v love zatiaľ nezapojené (tiket 05)
Blocked by: 01

Implementácia: `server/src/services/exchangeRate.ts` (`getExchangeRate('PLN')`, `convertToEur`, `parseEcbRate`), testy v `server/tests/services/exchangeRate.test.ts` na uloženom XML z ECB.

- Dátum kurzu: bez nového stĺpca, tooltip ukáže dátum lovu (`createdAt`). Ten sa od dátumu kurzu ECB líši o 1–3 dni (lov o 03:00 berie kurz z predošlého pracovného dňa, pri fallbacku aj starší), čo pri orientačnej cene `≈` stačí.
- Do `ErrorNotifier` zapisuje lov (tiket 05), nie služba: služba vráti `warning` (fallback z DB) alebo `error` a lov ich zapíše so `shopName`, rovnako ako `warnings` zo zdroja letáku.
- Známe obmedzenie: cleanup maže expirované ponuky, takže po približne týždni bez lovu Biedronky PL v DB nie je žiadny kurz a pri výpadku ECB sa lov zastaví.

Služba, ktorá vráti kurz EUR → PLN (počet PLN za 1 EUR) a dátum kurzu.

- Zdroj: `https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml`, atribút `currency='PLN' rate='…'` a `time='YYYY-MM-DD'` (overené 2026-12-07: 4.4490 zo 4. 12.).
- Fallback: posledný `exchangeRate` z `ProductPrice` s `localCurrency = 'PLN'` + zápis do `ErrorNotifier`. Ak neexistuje ani ten, vrátiť chybu a lov `BIEDRONKA_PL` sa zastaví pred volaním Gemini.
- Prepočet: `eur = round(pln / rate, 2)`; čistá funkcia s testom v `tests/`.
- Dátum kurzu treba vedieť ukázať v tooltipe (tiket 07): buď nový stĺpec, alebo stačí dátum lovu (`createdAt`). Rozhodnúť pri implementácii, preferovať bez ďalšieho stĺpca.

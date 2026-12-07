# Kurz ECB

Status: ready-for-agent
Blocked by: 01

Služba, ktorá vráti kurz EUR → PLN (počet PLN za 1 EUR) a dátum kurzu.

- Zdroj: `https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml`, atribút `currency='PLN' rate='…'` a `time='YYYY-MM-DD'` (overené 2026-12-07: 4.4490 zo 4. 12.).
- Fallback: posledný `exchangeRate` z `ProductPrice` s `localCurrency = 'PLN'` + zápis do `ErrorNotifier`. Ak neexistuje ani ten, vrátiť chybu a lov `BIEDRONKA_PL` sa zastaví pred volaním Gemini.
- Prepočet: `eur = round(pln / rate, 2)`; čistá funkcia s testom v `tests/`.
- Dátum kurzu treba vedieť ukázať v tooltipe (tiket 07): buď nový stĺpec, alebo stačí dátum lovu (`createdAt`). Rozhodnúť pri implementácii, preferovať bez ďalšieho stĺpca.

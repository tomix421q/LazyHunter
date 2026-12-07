# Dokumentácia: CLAUDE.md a GLOSSARY.md

Status: hotové (2026-12-07)
Blocked by: 05

- `CLAUDE.md`: zdroje dát sú dva (`akcneletaky.sk` pre SK obchody, `gazetkipromocyjne.net` pre `BIEDRONKA_PL`), postup „Nový obchod“ cez zdroj letáku namiesto `case` v `runHuntJob`.
- `GLOSSARY.md`:
  - **Zdroj letáku**: web, z ktorého lov berie letáky obchodu (obrázky strán + platnosť).
  - **Lokálna cena** (`localPrice`, `localCurrency`): cena v mene obchodu (PLN), ako je v letáku.
  - **Prepočet**: EUR v `price` vypočítané pri love kurzom ECB (`exchangeRate`); orientačné.
  - doplniť `BIEDRONKA_PL` do zoznamu obchodov.
- `spec.md`: riadok do tabuľky História.

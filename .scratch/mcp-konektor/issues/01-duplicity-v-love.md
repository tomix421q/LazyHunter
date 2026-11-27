# Duplicitné ponuky z opakovaného lovu

Status: needs-triage

Ten istý produkt je v DB viackrát. Pri teste konektora sa napríklad v Tescu našiel BergHOFF trikrát (ID 68937, 72245, 75502), raz veľkými písmenami. Vyzerá to tak, že sa ten istý leták spracoval viackrát.

- MCP duplicity vo výstupe zlučuje (`dedupeOffers`), web nie.
- Podozrenie: `runHuntJob` preskakuje leták podľa `LeafletsDate` (obchod + `validFrom` + `validUntil`). Ak sa dátumy pri ďalšom behu prečítajú inak alebo lov skončí skôr, než sa `LeafletsDate` zapíše, leták sa spracuje znova.
- Treba overiť v `ErrorNotifier` a v `createdAt` duplicitných riadkov.

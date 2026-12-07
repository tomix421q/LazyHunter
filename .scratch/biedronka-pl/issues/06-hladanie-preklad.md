# Hľadanie aj podľa slovenského prekladu

Status: hotové (2026-12-07)
Blocked by: 05

`searchName` pre ponuku s `translatedName` obsahuje normalizovaný poľský aj slovenský názov, takže „maslo“ nájde „Masło“ a „syr“ nájde „Ser“. Platí pre web aj MCP (`server/src/utils/search.ts` ostáva spoločný).

- Overiť, že `normalize` odstráni poľskú diakritiku (ł → l, ą → a, ę → e, ś, ź, ż, ć, ń, ó). Pozor: `ł` nie je kombinačná diakritika, NFD ho nerozloží.
- Testy v `tests/` pre `normalize` a skladanie `searchName`.

## Comments

**2026-12-07, implementácia**

- `normalizeTextSearch` mení `ł → l` (po `toLowerCase`, takže aj `Ł`). Ostatné poľské znaky rozloží NFD. Slovenské názvy sa nemenia.
- `buildSearchName(name, translation)` v `server/src/utils/search.ts`: normalizovaný názov a za ním preklad, ak sa po normalizácii líši. Používa ho `toAiProduct` aj `aiService.saveToDb`, ktorý predtým `searchName` prepisoval len z poľského názvu.
- Ponuky už uložené v DB sa neprepočítali. Na produkcii Biedronka PL ešte nie je; lokálne ponuky zo skúšobného lovu majú starý `searchName`, kým neexpirujú.
- MCP `dedupeOffers` kvôli tomu kľúčuje podľa normalizovaného `productName`, nie `searchName`: rovnaká poľská ponuka z dvoch lovov môže mať inak sformulovaný preklad.

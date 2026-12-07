# Hľadanie aj podľa slovenského prekladu

Status: ready-for-agent
Blocked by: 05

`searchName` pre ponuku s `translatedName` obsahuje normalizovaný poľský aj slovenský názov, takže „maslo“ nájde „Masło“ a „syr“ nájde „Ser“. Platí pre web aj MCP (`server/src/utils/search.ts` ostáva spoločný).

- Overiť, že `normalize` odstráni poľskú diakritiku (ł → l, ą → a, ę → e, ś, ź, ż, ć, ń, ó). Pozor: `ł` nie je kombinačná diakritika, NFD ho nerozloží.
- Testy v `tests/` pre `normalize` a skladanie `searchName`.

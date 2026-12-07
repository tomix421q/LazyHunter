# Ikony kategórií

Status: hotové na vetve `category-icons` (čaká na merge a deploy)

## Cieľ

Filter kategórií je dnes rozbaľovací zoznam surových enumov („Auto_moto“) s tlačidlom Hľadať. Nahradíme ho kreslenými SVG ikonami v pastelových farbách so slovenskými názvami, aby sa kategória dala nájsť okom a vybrať jedným ťuknutím. Rovnaká ikona a názov nahradia enum aj na karte produktu a v nákupnom zozname.

Návrhy (štýly, celá sada, rozloženia): [plátno](https://claude.ai/artifact/L8HHJJegb1dGDA2c25jGPc).

## Ako to bude fungovať

- **Jeden zdroj pravdy v klientovi:** `$lib/utils/categories.ts` má úplný `Record<CategoryKey, { label, group }>` a poradie 7 skupín. Nová hodnota enumu bez popisu zhodí `bun run check`. Typ `CategoryKey` sa berie z `apiSchema.ts`.
- **Skupiny a farby:** Čerstvé, Trvanlivé, Mrazené, Sladké, slané a nápoje, Špeciálna výživa, Drogéria a zvieratá, Domov a ostatné. Každá skupina má pastelový token (`--cat-<skupina>` pozadie, `--cat-<skupina>-foreground` čiara) v `layout.css`, aj s tmavou verziou v `.dark`.
- **Ikony:** ručne kreslené SVG cesty na mriežke 24 × 24 (`$lib/utils/categoryIcons.ts`), 42 kategórií + „Všetko“ + 7 skupín. Komponent `atoms/CategoryIcon.svelte` kreslí ikonu v pastelovom štvorčeku, čiara má tmavší odtieň farby skupiny.
  - Kreslený vzhľad (roztrasená čiara, posunutá výplň) len od 28 px; menšie ikony majú čistú čiaru. Vypína sa jednou konštantou `SKETCH` v komponente.
  - Neznáma hodnota alebo produkt bez kategórie: sivá ikona „Ostatné“.
- **Počítač (od `md`): dva pásy.**
  - Horný pás: „Všetko“ + 7 skupín. Skupina, v ktorej je niečo vybrané, má zelené číslo.
  - „Všetko“ je aktívne, keď nie je vybraná žiadna kategória; ťuknutie zruší výber a zavrie dolný pás.
  - Ťuknutie na skupinu otvorí dolný pás s jej kategóriami (nefiltruje).
  - Ťuknutie na kategóriu hneď zmení `?category=` a načíta ponuky; výber viacerých ostáva.
  - Ak URL obsahuje kategóriu, na začiatku je otvorená jej skupina.
- **Mobil (pod `md`):** tlačidlo „Kategórie (N)“ otvorí spodný panel (shadcn `sheet`) so všetkými skupinami pod sebou a mriežkou po 4. Filter sa použije tlačidlom „Zobraziť ponuky“.
- **Štítky výberu:** vybrané kategórie ako štítky s ikonou a krížikom + „Zrušiť výber“, na počítači aj mobile. Nahrádzajú riadok „Zvolené kategórie“.
- **Prázdny výsledok s filtrom:** „V tejto kategórii teraz nie sú žiadne akcie.“ + tlačidlo „Zrušiť filter“.
- **Karta produktu a položka zoznamu:** malá ikona (čistá čiara) so slovenským názvom namiesto enumu; len informácia, nie odkaz.

## Rozhodnutia a prečo

- **Rozloženie B (skupiny → kategórie) na počítači, spodný panel na mobile:** 42 dlaždíc v jednom páse je dlhé posúvanie; 8 skupín + max. 10 kategórií sa zmestí bez posúvania. Na mobile je v spodnom paneli miesto na všetko naraz.
- **Farba podľa skupiny, nie kategórie:** farba nesie význam a stačí 7 tokenov.
- **Kreslený štýl C:** najprv na skúšku, po pohľade naživo (počítač aj mobil) ostáva. Prepínač `SKETCH` zostal pre prípad návratu k čistej čiare; na malých ikonách je čistá čiara (filter pri 16–20 px rozmaže čiaru).
- **Bez počtov a bez nového endpointu (zatiaľ):** všetkých 42 kategórií je vždy vidno; prázdny výsledok rieši prázdny stav.
- **Filter hneď po ťuknutí na počítači, na mobile až tlačidlom:** v páse je „Hľadať“ krok navyše; v paneli sa vyberá viac naraz a panel zakrýva ponuky.
- **Názvy v klientovi:** server a MCP ostávajú pri enume; slovenský popis je vec UI.

## Mimo rozsahu

- Počty ponúk podľa kategórie a skrytie prázdnych kategórií (nový endpoint).
- Výber celej skupiny naraz, odkaz z karty produktu na filter.
- Samotný tmavý režim (tokeny pre `.dark` sú pripravené, prepínač v appke zatiaľ nie je).

## História

| Dátum | Commit | Čo |
|---|---|---|
| 2026-12-07 | – | návrhy na plátne, grilling, spec |
| 2026-12-07 | b43b742 | filter v dvoch pásoch (počítač) a spodný panel (mobil), 42 + 8 ikon, pastelové tokeny skupín, štítky výberu, prázdny stav, ikona a názov na karte a v zozname; nový filter začína od 1. strany výsledkov |
| 2026-12-07 | – | review: otvorená skupina sa riadi URL aj pri zmene zvonka (späť, „Zrušiť filter“); kreslené ikony aj v dolnom páse; pri hľadaní všeobecný text prázdneho stavu; spoločný `categoryFilterHref`; zmazaný nepoužitý `globalStatesStore` |
| 2026-12-07 | 71b3a63 | väčšie ikony (skupiny 64 px, kategórie 56 px, karta 26 px), tmavšia a hrubšia čiara, pásy vycentrované; kreslený vzhľad ostáva |

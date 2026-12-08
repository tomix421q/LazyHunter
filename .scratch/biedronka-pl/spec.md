# Biedronka PL (poľská Biedronka)

Status: tikety 01–11 hotové v kóde; ostáva deploy a prvý ostrý lov Biedronky PL (`hunt:once BIEDRONKA_PL`), pri ňom overiť stabilitu `leafletId` (tiket 11)

## Cieľ

Slováci pri poľských hraniciach (autor aj známi) chodia nakupovať do poľskej Biedronky. LazyHunter má ukazovať aj jej akcie: názvy ostanú po poľsky, aby sa produkt dal nájsť v obchode, ceny sa na webe zobrazia v EUR a pôvodná cena v PLN sa ukáže pri hoveri. UI ostáva po slovensky.

## Ako to bude fungovať

- **Obchod:** nová hodnota `BIEDRONKA_PL` v `SHOPNAME`, v UI ako „Biedronka-PL“ s odznakom PL. Existujúca `BIEDRONKA` je slovenská Biedronka z `biedronka.akcneletaky.sk` (funguje, EUR) a ostáva bez zmeny.
- **Zdroj letákov:** `https://www.gazetkipromocyjne.net/biedronka/` (WordPress HTML, Cheerio, bez JS).
  - Aktuálne letáky sú v `.gp-current-list` → `div.gp-leaflet-card`.
  - Obrázky strán sú v atribúte `data-items`: platný JSON zakódovaný cez `&quot;`, `[{w,h,src:"/wp-content/uploads/pdf/cache/<id>/<n>.jpg"},…]` (JPG 815×1280, ~250 KB). Medzi stranami sú reklamy `{html}` bez `src`, tie sa preskakujú.
  - Hlavný leták je aj v archíve (`.gp-archive-list`), preto sa berie len `.gp-current-list`. ID má premenlivý prefix (`4__`, `0__`, `115976__`), preto ho treba parsovať, nie skladať.
  - Dátumy sú v `.gp-timeline__start` / `.gp-timeline__end` a typ letáku je v `aria-label` tlačidla („Przeglądaj gazetkę Biedronka, 07/12/2026 – 13/12/2026, …, Codziennie niskie ceny od poniedziałku“).
- **Ktoré letáky:** len hlavné potravinové „Codziennie niskie ceny od poniedziałku“ a „… od czwartku“ (zoznam povolených názvov). Strop je 120 strán na leták (hlavný leták má ~90 strán).
- **Ručný lov po deployi:** v termináli kontajnera `server` v Coolify `bun run hunt:once BIEDRONKA_PL` (len jeden obchod, Flex, už ulovené letáky preskočí). Lokálne na pár stranách `bun run hunt:trial BIEDRONKA_PL 3 [--standard]`.
- **Viac letákov naraz:** zdroj vráti všetky aktuálne povolené letáky a lov spracuje každý, ktorý ešte nemáme. Spracovaný leták sa páruje podľa obchodu a dátumov ako doteraz (`LeafletsDate` bez zmeny schémy).
- **Zdroj letáku ako rozhranie:** obchod → zoznam letákov (`leafletId`, `validFrom`, `validUntil`, URL obrázkov strán). Existujúce akcneletaky aj gazetkipromocyjne sú dve implementácie, aby `switch` v `runHuntJob` nerástol.
- **Mena a prepočet:**
  - Pri love sa PLN prepočíta na EUR denným referenčným kurzom ECB (`https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml`, bez kľúča; cez víkend platí posledný zverejnený kurz).
  - V `price` a `originalPrice` je vždy EUR, takže zoradenie, zľavy, zoznam aj MCP fungujú bez zmeny.
  - Nové voliteľné stĺpce `ProductPrice`: `localPrice`, `localOriginalPrice`, `localCurrency` (`PLN`), `exchangeRate` a `translatedName`.
  - Ak ECB nie je dostupná, použije sa posledný kurz z DB a zapíše sa `ErrorNotifier`. Ak žiadny kurz neexistuje, lov `BIEDRONKA_PL` sa zastaví ešte pred volaním Gemini.
  - Kurz a jeho dátum sa na webe neukazujú; kurz je v `exchangeRate` pre MCP, dátum lovu je `createdAt`.
- **Prompt (špecifiká Biedronky PL):**
  - `productName` ostane po poľsky a `translatedName` je slovenský preklad z toho istého volania.
  - Ceny „z kartą Moja Biedronka“ a ceny v aplikácii nastavia `cardRequired = true` (ako Lidl Plus).
  - Podmienky „przy zakupie 2 szt.“, „2+1 gratis“ a „drugi -50%“ pôjdu do `moreInfo` po slovensky („Pri kúpe 2 ks“); `price` je cena za kus pri splnení podmienky. Sumy v `moreInfo` a `unitPrice` ostávajú v zł.
- **Mena letáku** je vlastnosť zdroja (`LeafletSource.currency`), nie obchodu: gazetkipromocyjne.net je poľský web, akcneletaky.sk je v EUR.
- **Hľadanie:** `searchName` obsahuje poľský aj slovenský názov, takže „maslo“ nájde „Masło“ (web aj MCP).
- **Web:**
  - Cena sa zobrazí ako `≈ 2,35 €` s tooltipom „9,99 zł“ (bez kurzu), na mobile po ťuknutí.
  - Slovenský preklad názvu je v tooltipe nad poľským názvom.
- **Nákupný zoznam:** nové voliteľné `savedLocalPrice` a `savedLocalCurrency` v `UserListItem`.
- **MCP:** ponuka má navyše `localPrice`, `localCurrency`, `exchangeRate` a `translatedName`; popis nástrojov hovorí, že EUR je prepočet a v obchode sa platí v PLN.

## Rozhodnutia a prečo

- **Druhý zdroj dát (vedome prijaté riziko):** `akcneletaky.sk` poľské obchody nemá. gazetkipromocyjne.net je zrkadlo tretej strany a môže mať oneskorenie po vydaní letáku; robots.txt nič nezakazuje a podmienky sme nenašli.
- **Oficiálny web biedronka.pl nepoužívame:** dá sa (zoznam `/pl/gazetki` → UUID z `galleryLeaflet.init("…")` → `leaflet-api.prod.biedronka.cloud/api/leaflets/<uuid>?ctx=web` → `images_mobile`, PNG 1146×1800), ale API je nezdokumentované, chýba koniec platnosti a podmienky webu obmedzujú kopírovanie na osobné použitie. Ostáva ako záloha.
- **Prepočet pri love, nie pri čítaní:** leták platí asi týždeň, takže zmrazený kurz stačí a žiadny dotaz, zoradenie ani MCP sa nemusia meniť.
- **Kurz ECB bez marže:** cena je orientačná (`≈`), pri pokladni sa platí v PLN.
- **Tooltip na webe bez kurzu (rozhodnutie pri tikete 07):** používateľa zaujíma, koľko zaplatí v obchode, nie kurz; stačí „9,99 zł“.
- **Dátum kurzu = dátum lovu:** od dátumu ECB sa líši o 1–3 dni, čo orientačnej cene stačí a ušetrí stĺpec. Fallback z DB funguje, len kým nejaká ponuka Biedronky PL neexpiruje (cleanup); po týždni bez lovu sa pri výpadku ECB lov zastaví.
- **Názov po poľsky + preklad:** používateľ musí produkt nájsť na regáli; preklad z toho istého volania Gemini nestojí ďalšie volanie.
- **Len dva hlavné letáky:** každý má ~90 strán (~180 platených volaní Gemini týždenne). Ďalšie typy sa dajú pridať do zoznamu povolených názvov.
- **Párovanie letákov podľa dátumov (ako pri Lidli):** pondelkový a štvrtkový leták majú rôzne dátumy. Prechod cez všetky aktuálne letáky poistí, že sa pri zlyhaní jednej noci leták nepreskočí.
- **Tempo scrapingu ostáva:** `concurrency: 2`, pauza 2 s po strane.
- **Bez filtra krajiny a bez poľského UI:** stačí filter obchodov a odznak PL.
- **Neúspešný lov letáku (všetky obchody):** `LeafletsDate` sa zapíše len pri ≥ 80 % úspešných strán. Inak sa do `ErrorNotifier` zapíše počet zlyhaných strán a ďalší lov skúsi leták znova. Strany, ktoré už majú ponuky (`storeName` + `leafletId` + `page`), preskočí, takže nevzniknú duplicity a Gemini sa za ne neplatí znova. Strany bez akcií sa lovia znova; je ich málo, tak to stojí za jednoduchosť bez novej tabuľky.
- **Ručný lov cez príkaz v Coolify, nie admin stránku:** nepribudne verejný endpoint, ktorý spúšťa platené volania, a admin stránka na lov netreba. Návod je v `server/README.md`.

## Mimo rozsahu

- Duplicitné ponuky v prekryve letákov (03.–09. a 07.–13.) patria k [tiketu 01 MCP konektora](../mcp-konektor/issues/01-duplicity-v-love.md).
- Iné poľské obchody, poľské UI, prepočet kurzom zmenárne.

## História

| Dátum | Commit | Čo |
|---|---|---|
| 2026-12-07 | – | grilling, prieskum zdrojov, spec a tikety |
| 2026-12-07 | – | tiket 01: `BIEDRONKA_PL`, stĺpce lokálnej ceny a prekladu, API kontrakt, lov zatiaľ preskakuje |
| 2026-12-07 | – | tiket 02: `LeafletSource` + `leafletSources` namiesto `switch`, lov prejde všetky letáky zdroja; testy na uloženom HTML; vypnutá neautentifikovaná `POST /api/trigger-hunt` |
| 2026-12-07 | – | tiket 03: zdroj `gazetkiSource` (povolené letáky, strop 120 strán, `warnings` zo zdroja do `ErrorNotifier`), testy na uloženom HTML; v love zatiaľ nezapojený (zapojí tiket 05) |
| 2026-12-07 | – | tiket 04: služba kurzu ECB (`getExchangeRate`, `convertToEur`) s fallbackom na posledný kurz z DB, testy na uloženom XML; `ErrorNotifier` zapíše lov v tikete 05 |
| 2026-12-07 | – | tiket 05: zdroj Biedronky PL zapojený do lovu, `translatedName` a poznámka obchodu v prompte, prepočet PLN → EUR v `toAiProduct`, kurz raz na lov (bez kurzu sa lov preskočí); ostrý lov ešte neprebehol |
| 2026-12-07 | – | skúšobný lov `hunt:trial` (3 strany, lokálna DB): Flex 503, na standard tieri 9 ponúk v poriadku; ručný lov jedného obchodu `hunt:once` pre Coolify |
| 2026-12-07 | – | tiket 11: leták sa označí ako ulovený len pri ≥ 80 % úspešných strán, inak `ErrorNotifier`; opakovaný lov preskočí strany s ponukami (všetky obchody) |
| 2026-12-07 | – | tiket 10: CLAUDE.md (dva zdroje dát, prepočet PLN, prah 80 %), GLOSSARY.md (zdroj letáku, lokálna cena, prepočet, `BIEDRONKA_PL`), server/README.md (`hunt:once` pri nedokončenom letáku) |
| 2026-12-07 | – | tiket 06: `searchName` = poľský + slovenský názov (`buildSearchName`), `normalizeTextSearch` mení `ł → l`; už uložené ponuky sa neprepočítali |
| 2026-12-07 | – | tiket 09: MCP ponuka má `localPrice`, `localOriginalPrice`, `localCurrency`, `exchangeRate`, `translatedName` (len vyplnené), popisy nástrojov o PLN; `dedupeOffers` podľa `productName` |
| 2026-12-07 | – | tiket 07: shadcn tooltip + atóm `TapTooltip` (hover aj ťuknutie), `≈` cena s „9,99 zł“ bez kurzu, preklad názvu v tooltipe, „Biedronka-PL“ s odznakom PL (`$lib/utils/stores.ts`); prvé testy klienta v `client/tests/` |
| 2026-12-07 | – | review: kurz ECB sa zisťuje, len keď je čo loviť (výpadok ECB v tichú noc nič nezapíše); zdroj gazetki preskočí leták so stranou mimo `gazetkipromocyjne.net`; bez natívneho `title` nad názvom s prekladom (dvojitý tooltip) |
| 2026-12-07 | – | tiket 08: položka zoznamu ukladá `savedLocalPrice` / `savedLocalCurrency` (`listItemSnapshot`), v zozname `≈` cena so „zł“ v tooltipe; bez zmeny schémy |
| 2026-12-07 | – | prvý produkčný lov: znak NUL (`\u0000`) z Gemini zhodil zápis celej strany do Postgresu, teraz sa berie ako poškodený text a strana sa hneď skúsi znova; timeout Gemini 60 → 180 s, lebo Flex často vracal 504 `DEADLINE_EXCEEDED` |
| 2026-12-08 | – | `TapTooltip` po ťuknutí na mobile ostane otvorený aspoň 2 s (bits-ui ho hneď zatváral cez `pointerleave` po ťuknutí, cena v zł len preblikla) |

## Tikety

- [01 – Schéma: `BIEDRONKA_PL` a lokálna cena](issues/01-schema.md)
- [02 – Zdroj letáku ako rozhranie](issues/02-zdroj-letaku-rozhranie.md)
- [03 – Zdroj gazetkipromocyjne.net](issues/03-zdroj-gazetkipromocyjne.md)
- [04 – Kurz ECB](issues/04-kurz-ecb.md)
- [05 – Lov Biedronky PL: prompt, preklad, prepočet](issues/05-lov-biedronka-pl.md)
- [06 – Hľadanie aj podľa slovenského prekladu](issues/06-hladanie-preklad.md)
- [07 – Web: cena v EUR s PLN v tooltipe, odznak PL](issues/07-web-zobrazenie.md)
- [08 – Nákupný zoznam: lokálna cena v snapshote](issues/08-zoznam-lokalna-cena.md)
- [09 – MCP: lokálna cena a preklad](issues/09-mcp.md)
- [10 – Dokumentácia: CLAUDE.md a GLOSSARY.md](issues/10-dokumentacia.md)
- [11 – Neúspešný lov neoznačí leták ako ulovený](issues/11-neuspesny-lov-letaku.md) (hotové; pri prvom ostrom love overiť stabilitu `leafletId` na gazetkipromocyjne)

# MCP konektor pre Claude + SSR produktov

Status: hotové (nasadené 2026-11-27), vylepšenie vyhľadávania čaká na deploy

## Cieľ

Claude (claude.ai chat) má kedykoľvek vidieť aktuálne akcie z lazyhunter.eu a odpovedať na otázky typu „je v zľave nejaký rum?“. Zároveň majú byť produkty priamo v HTML stránky, aby ich videli nástroje bez JS (náhľady linkov, crawlery, AI asistenti).

## Ako to funguje

- **Endpoint:** `POST https://api.lazyhunter.eu/mcp`. MCP server (Streamable HTTP), stateless, len na čítanie, bez prihlásenia. `GET` a `DELETE` vracajú 405.
- **Kód:**
  - `server/src/mcp/mcpServer.ts`: nástroje, rate limit, handler.
  - `server/src/mcp/productQuery.ts`: čistá logika (zľava, filtre, poradie, zlúčenie duplicít).
  - `server/src/utils/search.ts`: vyhľadávanie podľa názvu, spoločné pre web aj MCP.
- **Nástroje:**
  - `search_products`: hľadanie podľa názvu.
  - `get_deals`: zľavy podľa obchodu, kategórie alebo `minDiscountPct`.
  - `get_overview`: obchody, platnosť letákov a kategórie.
- **Rate limit:** 120 požiadaviek za minútu na IP (`MCP_RATE_LIMIT_PER_MIN`). IP sa berie z `X-Real-Ip`, ktorú prepisuje Traefik v Coolify. Na produkcii je overené, že sa nedá podvrhnúť.
- **Pripojenie v Claude:** Settings → Connectors → Add custom connector, URL vyššie, „No sign-in“.
- **SSR:** `client/src/routes/allshops/[shop]/+page.server.ts` pri prvom načítaní čaká na produkty najviac 3 s (`SSR_PRODUCTS_WAIT_MS`), potom ich streamuje. Pri klientskej navigácii sa streamuje vždy.

## Rozhodnutia a prečo

- **Bez prihlásenia:** konektor vracia len verejné dáta. Zoznamy používateľa by vyžadovali OAuth (pozri tiket 04).
- **Poradie podľa zľavy a relevancie sa počíta v pamäti:** zľava sa odvodzuje z `price` a `originalPrice` alebo z textu `discountPercentage`, takže SQL podľa nej radiť nevie. Načítajú sa všetky zodpovedajúce ponuky v malých stĺpcoch a až potom jedna strana celých riadkov. Poistka je `RANK_SCAN_LIMIT = 20 000`; pri jej dosiahnutí má výstup `rankingCapped`.
- **Text zľavy:** percento sa z `discountPercentage` berie len vtedy, ak je to „-26%“ alebo holé číslo, aby sa „1+1“ či „2+1 zdarma“ nečítali ako percentá.
- **Vyhľadávanie podľa začiatku slova** (web aj MCP): každé slovo dotazu musí byť začiatkom slova v názve, takže „rum“ nájde „rum“ a „rumový“, nie „krumple“. Ak nič nenájde, hľadá časť slova kdekoľvek (MCP to hlási ako `matchMode: "substring"`). `toFuzzyPattern` zo Scrapify sme zámerne nepoužili: spája slová cez `%`, čím hľadanie uvoľňuje, a problém bol, že bolo príliš voľné.
- **Duplicity zlučuje len MCP** (rovnaký obchod, názov, cena a platnosť). Web ich zlúčiť nemôže, lebo do zoznamu sa ukladá konkrétne `id` ponuky. Príčina je v love (tiket 01).
- **Relevancia len v MCP:** web stránkuje v SQL a radí podľa strany letáku. Poradie podľa relevancie by tam bol väčší zásah.

## História

| Dátum | Commit | Čo |
|---|---|---|
| 2026-11-27 | `e454341` | MCP konektor + SSR produktov (patch z desktopového agenta) |
| 2026-11-27 | `fd5bf86` | opravy z review: pád pri výpadku API, poradie zliav, text zľavy, 405 na GET, `validOn`, testy |
| 2026-11-27 | `d38cc06` | `CLAUDE.md`, `GLOSSARY.md`, `docs/agents/` |
| 2026-11-27 | `3bd14ec` | vyhľadávanie podľa začiatku slova (web aj MCP), relevancia a zlúčenie duplicít v MCP |

Overené na produkcii 2026-11-27: `tools/list`, `get_overview` (3 654 aktívnych ponúk v 6 obchodoch), `search_products` „rum“, `GET` → 405, rate limit → 429 aj s podvrhnutou IP.

## Otvorené

- [01 – Duplicitné ponuky z opakovaného lovu](issues/01-duplicity-v-love.md)
- [02 – Preklepy vo vyhľadávaní (pg_trgm)](issues/02-preklepy-pg-trgm.md)
- [03 – „Dnes“ sa počíta v UTC](issues/03-casove-pasmo.md)
- [04 – Zoznamy používateľa cez konektor (OAuth)](issues/04-zoznamy-cez-konektor.md)

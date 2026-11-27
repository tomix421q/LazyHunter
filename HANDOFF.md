# HANDOFF – LazyHunter: MCP konektor + SSR produktov

Kontext pre agenta vo VS Code. Repo: `tomix421q/LazyHunter` (monorepo: `client/` = SvelteKit 2 + Svelte 5 + Tailwind 4, `server/` = Bun + Hono + Prisma 7 + PostgreSQL).

## Cieľ

Používateľ chce, aby Claude (claude.ai chat) vedel **kedykoľvek pozrieť všetky aktuálne zľavy** z lazyhunter.eu a odpovedať na otázky ako *„je v zľave nejaký rum?“*.

## Pôvodný problém

`client/src/routes/allshops/[shop]/+page.server.ts` vracal `productsPromise: fetchProducts()` **bez await**. SvelteKit preto produkty streamoval: HTML prišlo bez produktov (len `{#await}` pending stav) a dáta až v `<script>` chunku. Nástroje, ktoré nespúšťajú JS (Claude WebFetch, crawlery, náhľady linkov), nevideli žiadne produkty ani odkazy na stránkovanie (`Pagination.svelte` je vnútri `{#await}`).

## Čo je hotové (commit `feat: MCP connector (/mcp) + SSR produktov…`, branch `feat/mcp-connector-ssr`)

Push z Claude session nebol možný (Claude GitHub App nemá prístup k repu), preto je zmena v súbore **`lazyhunter-mcp-ssr.patch`** v koreni repa (spolu s týmto HANDOFF.md – oba súbory po aplikovaní zmaž, necommituj ich).

Pozor: lokálna necommitnutá zmena v `client/src/routes/allshops/[shop]/+page.server.ts` (zmazané `cache: 'no-store'`) koliduje s patchom. Postup:

```bash
git stash
git checkout -b feat/mcp-connector-ssr
git am -3 lazyhunter-mcp-ssr.patch
git stash pop   # konflikt: ponechať novú funkciu fetchUserLists() a v nej zmazať riadok cache: 'no-store'
cd server && bun install
```

### 1. SSR oprava – `client/src/routes/allshops/[shop]/+page.server.ts`
- `load` dostáva `isDataRequest`.
- `fetchProducts()` a `fetchUserLists()` bežia **paralelne** (predtým sériovo).
- **Prvé načítanie** (`!isDataRequest`): `Promise.allSettled` → produkty sú priamo v HTML. Pri chybe spojenia sa vráti pôvodný promise → `{:catch}`.
- **Klientská navigácia** (`isDataRequest`, `goto` pri kategórii/stránke/hľadaní): streamuje sa ako predtým → spinner.
- `+page.svelte` bez zmeny (`{#await}` nad hodnotou, ktorá nie je promise, rovno vykreslí `{:then}`).
- Overené: `curl /allshops/all` obsahuje produkty, bez spinnera; `__data.json` stále vracia `["Promise",…]` + chunk. `bun run check`: 0 chýb.

### 2. MCP server – `server/src/mcp/mcpServer.ts`, napojený v `server/src/index.ts`
- `app.all('/mcp', mcpRateLimit, mcpHandler)`. Je to mimo OpenAPI `api` routera, globálny CORS middleware nevadí (volá sa server-to-server).
- Balíky: `@modelcontextprotocol/sdk@^1.32.2`, `@hono/mcp@^0.3.6`.
- **Stateless**: pre každý request nový `McpServer` + `StreamableHTTPTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })`, takže sa nič nezdieľa medzi requestami.
- Read-only, bez auth. Rate limit in-memory per IP (`MCP_RATE_LIMIT_PER_MIN`, default 120). IP z `x-real-ip`, inak z poslednej položky `x-forwarded-for` (nastavuje Traefik v Coolify; `cf-connecting-ip` zámerne nie – nie je tam Cloudflare, dá sa podvrhnúť).
- „Aktívny produkt“ = `validUntil >= dnes 00:00` (rovnako ako `productController`), takže zahŕňa aj budúce letáky. Každá položka má `validFrom`/`validUntil`.
- Nástroje:
  - `search_products({ query, store?, category[]?, validOn?, sort=price|discount|validUntil|leaflet, limit≤200=50, offset })` – `normalizeTextSearch(query)` sa rozdelí na slová a každé slovo musí byť v `searchName` (AND, `contains`, insensitive). Pozor: hľadá podreťazec („rum“ nájde „krumple“), popis nástroja odporúča zúžiť cez `category`.
  - `get_deals({ store?, category[]?, minDiscountPct?, validOn?, sort=discount…, limit, offset })`.
  - `get_overview()` – `groupBy` podľa obchodu (počet, min validFrom, max validUntil) a kategórie.
- `discountPct` sa počíta z `price`/`originalPrice`, fallback je parse `discountPercentage` (string). Triedenie podľa zľavy a `minDiscountPct` prebieha v pamäti (max 3000 riadkov, `SORT_SCAN_LIMIT`).
- Výstup: kompaktný JSON (`content[0].text` + `structuredContent`) s `total`, `returned`, `offset`, `hasMore`, `products[]` (id, name, store, price, originalPrice, discountPct, cardRequired, amount, unitPrice, category, validFrom, validUntil, note).
- Overené lokálne proti Postgres 16 s testovacími dátami: initialize, tools/list, všetky 3 nástroje, filter platnosti (expirované vynechané, `validOn` funguje), `tsc --noEmit` čisté.
- `server/README.md` doplnený o sekciu MCP.

## Čo ostáva (TODO)

1. **Review + merge** branche, nasadiť server aj client (Docker).
2. Overiť na produkcii: `curl https://api.lazyhunter.eu/mcp …` (príklad je v `server/README.md`). Reverse proxy nesmie bufferovať ani blokovať `POST /mcp`.
3. V Claude: **Settings → Connectors → Add custom connector** → `https://api.lazyhunter.eu/mcp`.
4. Voliteľne neskôr:
   - word-boundary hľadanie (napr. Postgres `~* '\mrum\M'` cez `$queryRaw`) alebo full-text index na `searchName`,
   - nástroje pre používateľské zoznamy (`get_my_lists`, `add_to_list`) – vyžaduje OAuth (better-auth má MCP/OIDC plugin),
   - `linkToPhoto` ako absolútna URL vo výstupe, ak by sa hodili obrázky,
   - SSR rovnako aj na iných stránkach, ak tam pribudnú streamované dáta.

## Poznámky k prostrediu
- `prisma generate` potrebuje engine binárky. `prisma/generated/zod` je v repe, `prisma/generated/prisma` je v .gitignore.
- Server pri štarte vyžaduje `BETTER_AUTH_URL` (kvôli `crossSubDomainCookies`), inak spadne.

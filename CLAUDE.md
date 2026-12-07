# LazyHunter

Verejná bezplatná webka (`lazyhunter.eu`, UI len po slovensky), ktorá zbiera akciové ponuky z letákov šiestich reťazcov a umožňuje ich hľadať naprieč obchodmi a ukladať do nákupného zoznamu. Pojmy (lov, leták, ponuka…) sú v `GLOSSARY.md`.

## Ako to funguje

- **Server** (`server/`: Bun, Hono + `@hono/zod-openapi`, Prisma, Postgres):
  - Nočný lov o 03:00 (`src/jobs/workers/index.ts`): zdroj letáku (`leafletSources`, Cheerio) vráti aktuálne letáky obchodu → Gemini (Flex tier) z obrázka strany vyčíta produkty → Zod validácia → zápis `ProductPrice` → `sharp` vyreže fotku produktu do `public/uploads`.
  - Ceny letáku v inej mene (PLN) lov prepočíta na EUR kurzom ECB (`services/exchangeRate.ts`); pôvodná suma ostáva v `localPrice`.
  - Leták sa zapíše ako ulovený (`LeafletsDate`) až pri ≥ 80 % úspešných strán, inak ho ďalší lov skúsi znova a strany s ponukami preskočí.
  - Cleanup o 00:15 maže expirované ponuky aj s fotkami. Histórie cien niet a je to zámer: app ukazuje len aktuálne akcie.
  - Zlyhania lovu sa zapisujú do `ErrorNotifier`; zatiaľ sa čítajú ručne cez `prisma studio`.
- **Klient** (`client/`: SvelteKit, Svelte 5, Tailwind, shadcn-svelte):
  - API volá cez typovaný `openapi-fetch` (`$lib/api/openapiClient.ts`).
  - Anonym prehliada všetky akcie; prihlásenie (better-auth, len Google a Facebook) treba iba na zoznamy.
  - Položka zoznamu je snapshot (`savedName`, `savedPrice`, `savedStore`), aby prežila zmazanie ponuky.
- **Produkcia:** VPS s Coolify, projekt `LazyHunter` → prostredie `production`, dve aplikácie z `Dockerfile`:
  - `client` (base dir `/client`): `https://lazyhunter.eu`, `www` presmeruje na non-www.
  - `server` (base dir `/server`): `https://api.lazyhunter.eu`.
  - Cookie je na `.lazyhunter.eu`, aby ju zdieľal klient aj API. Cache rieši len prehliadač (`Cache-Control` 1 h + SWR).
- **MCP konektor pre Claude:** `POST https://api.lazyhunter.eu/mcp`, len na čítanie a bez prihlásenia (`server/src/mcp/`). Vyhľadávanie podľa názvu je spoločné pre web aj MCP (`server/src/utils/search.ts`): každé slovo musí byť začiatkom slova v názve, ak nič nenájde, hľadá časť slova. Detaily a rozhodnutia sú v `.scratch/mcp-konektor/spec.md`.
- **Zdroje dát sú dva** (vedome prijaté riziko): `akcneletaky.sk` pre slovenské obchody a `gazetkipromocyjne.net` pre `BIEDRONKA_PL` (poľská Biedronka, ceny v PLN). Rozhodnutia k Biedronke PL sú v `.scratch/biedronka-pl/spec.md`.

## História a rozhodnutia

- Každá väčšia zmena má priečinok `.scratch/<feature>/` so `spec.md`: cieľ, ako to funguje, rozhodnutia a prečo, tabuľka commitov a otvorené tikety v `issues/`. Pred prácou na existujúcej funkcii si prečítaj jej `spec.md`.
- Po dokončení zmeny dopíš do `spec.md` riadok do tabuľky História a uprav rozhodnutia alebo tikety, ktoré sa zmenili.

## Komunikácia

- V chate píš po slovensky, stručne a vecne. Pri každej zmene krátko vysvetli, prečo sa robí a čo zlepšuje.
- Kód, názvy premenných a typov, komentáre a commity píš po anglicky.
- Špecifikácie (`/to-spec`) a tikety v `.scratch/` píš po slovensky (názvy sekcií aj obsah); kódové identifikátory ostávajú v pôvodnom tvare.
- Pri nových konceptoch alebo refaktoringu najprv navrhni smer a opýtaj sa; plošné zmeny, ktoré môžu rozbiť funkčnosť, aplikuj až po súhlase.

## Príkazy a umiestnenie

- Príkazy (bun, check, testy, prisma) spúšťaj vnútri príslušného podpriečinka: `cd client && bun run check`, `cd server && …`.
- Kód je v `client/src/...` a `server/src/...`.

## Databáza (guardrail)

- Produkčný server pri každom štarte spúšťa `prisma db push`, takže zmena schémy sa na produkcii aplikuje sama pri deployi. Zmeny schémy preto rob **aditívne** (nové voliteľné stĺpce, defaulty, nové hodnoty enumu). Deštruktívnu zmenu (premenovanie, zmazanie, zmena typu) najprv ohlás a navrhni postup.
- `server/.env` mieri na lokálnu dev DB. `db push`, migrácie a seed na nej spúšťaj až po súhlase v chate. Proti produkčnej DB nespúšťaj nič, čo zapisuje.
- Čítanie, `bun run check` a testy bez DB sú povolené vždy.

## Lov, AI a scraping

- Lov (`runHuntJob`) a worker spúšťaj len po súhlase: každá strana letáku je platené volanie Gemini a lov zapisuje do DB.
- Tempo scrapingu (`concurrency: 2`, pauza 2 s po strane) je zámerne šetrné voči zdrojom letákov; meň ho len po dohode.
- **Nový obchod:** hodnota do enumu `SHOPNAME` + záznam v `leafletSources` (`server/src/services/leafletSources/index.ts`), pre akcneletaky stačí `akcneletakySource('<obchod>')`. Iný web = nová implementácia `LeafletSource` (obchod → zoznam letákov); leták v inej mene než EUR nastaví `currency` zdroja (mena v `LOCAL_CURRENCIES`). Prompt je spoločný a klient berie obchody z `/api/availablestores`; špecifiká obchodu (napr. Lidl Plus pri `cardRequired`) patria do `STORE_NOTES` v `server/src/services/aiExtraction.ts`.
- **Prompt a odpoveď AI** (`aiExtraction.ts`): Zod `AiRawProductSchema` ide do Gemini ako `responseJsonSchema` a zároveň validuje odpoveď. Model zaradí každý produkt do `offerType`; ukladajú sa len `DISCOUNT` a `PROMO` (reklamy, ilustrácie a bežné ceny nie). Pevné hodnoty (obchod, leták, strana, dátumy) dopĺňa server.
- **Kategórie:** enum `Category` je jediný zoznam. Prompt sa prispôsobí sám; v klientovi doplň slovenský názov a skupinu v `$lib/utils/categories.ts` a ikonu v `$lib/utils/categoryIcons.ts` (bez nich `bun run check` zlyhá, keď sa po `apischema` objaví nová hodnota).

## Kontrakt klient ↔ server

- `client/src/lib/api/apiSchema.ts` je generovaný: po zmene Zod schém alebo rút na serveri ho pregeneruj cez `cd server && bun run apischema` (server musí bežať). Ručne ho needituj.
- Verejnú cache (`Cache-Control: public`) dostávajú len verejné dáta; odpovede viazané na používateľa (`/api/list/*`, session) sú bez verejnej cache.

## UI komponenty a dizajn

- Pred vytvorením tabuľky, karty, modalu či selektora hľadaj existujúce riešenie a použi ho.
- Základné prvky (button, input, dialog, command, popover…) ber zo shadcn v `$lib/components/ui/`. Tieto súbory sú generované, needituj ich; vlastné univerzálne prvky nad nimi patria do `$lib/components/atoms/`.
- Komponenty organizuj podľa veľkosti: `atoms/` (prenositeľné stavebné kamene), `molecules/` (zložené celky), `organism/` (sekcie stránky).
- Chýbajúci univerzálny komponent najprv navrhni v chate (rozhranie cez `$props()` alebo kompozícia cez snippets `{@render children()}`), až potom ho vytvor.
- Farby len cez sémantické tokeny (`bg-card`, `bg-background`, `text-primary`, `text-muted-foreground`, `border-border`). Nová farba = nový token v `$lib/styles/layout.css`.
- Opakujúce sa skupiny Tailwind tried sú projektové triedy v `$lib/styles/layout.css` (`.cardNormalize`, `.inputNormalize`, `.formNormalize`, `.listNormalize`). Použi ich, nové pridaj tam.
- Ikony sú z `@lucide/svelte`.
- Téma je predvolene svetlá so zelenou `primary` a fontom Inter, s prepínačom na tmavú (`mode-watcher`).

## Pomocné funkcie

- Pred písaním novej pomocnej logiky najprv skontroluj existujúce:
  - klient: `client/src/lib/utils/` (napr. formátovanie dátumu v `help.ts`),
  - server: `server/src/utils/` (`normalize`, `search`, `handleError`).
- Nové univerzálne funkcie píš čisto, typovo bezpečne a bez závislosti na doméne, aby boli prenositeľné. Doménovú logiku nechaj pri jej module (napr. `server/src/mcp/productQuery.ts`).
- Zmenu existujúcej zdieľanej funkcie najprv navrhni a vysvetli dôvod.
- `client/src/lib/utils.ts` (`cn`) je generovaný shadcn, needituj ho.

## Kód a review

- Svelte 5 runy (`$state`, `$derived`, `$derived.by`, `$effect`, `$props`); stav odvodzuj cez `$derived`, `$effect` nechaj na skutočné vedľajšie efekty.
- Striktný TypeScript: konkrétne typy namiesto `any`.
- Pri review sleduj aj SEO a bezpečnosť verejného webu, appka je verejná.
- Testy: `bun test` v top-level `tests/`, len na čistú logiku (`normalize`, `parseAiResponse`/`toAiProduct`, parsery letákov na uloženom HTML, Zod schémy), bez volaní Gemini a bez zápisu do DB.

## Plánované (zatiaľ nerobiť)

- Admin stránka pre `ErrorNotifier` (len na čítanie, nie na spúšťanie lovu; ručný lov je príkaz v Coolify, viď `server/README.md`): tlačidlo na skopírovanie chýb ako text, aby sa dali poslať Claudovi na opravu.
- Tolerancia preklepov vo vyhľadávaní cez `pg_trgm` (`.scratch/mcp-konektor/issues/02-preklepy-pg-trgm.md`). `toFuzzyPattern` zo Scrapify sa sem nehodí, lebo hľadanie uvoľňuje.
- Oprava duplicitných ponúk z opakovaného lovu (`.scratch/mcp-konektor/issues/01-duplicity-v-love.md`).
- Ďalšie typy zoznamov (`UserList.type`), napr. obľúbené.

## Agent skills

### Issue tracker

Issues and specs live as markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-label vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), recorded as a `Status:` line in ticket files. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

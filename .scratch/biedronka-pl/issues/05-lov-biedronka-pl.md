# Lov Biedronky PL: prompt, preklad, prepočet

Status: hotové v kóde (2026-12-07), ostrý lov ešte neprebehol
Blocked by: 01, 03, 04

Implementácia:
- Mena je na zdroji letáku: `LeafletSource.currency` (`gazetkiSource` = `'PLN'`, akcneletaky bez meny = EUR). Lov vezme kurz raz pred letákmi a pošle ho ako `LeafletPageContext.exchangeRate` až do `toAiProduct`.
- `toAiProduct` po kontrole párov cien a výpočte zľavy (všetko v PLN) prepočíta `price` / `originalPrice` na EUR a PLN nechá v `localPrice` / `localOriginalPrice`. Ak sa pôvodná cena po prepočte rovná akciovej, zahodí sa; položka s cenou 0 € po zaokrúhlení sa neuloží.
- `moreInfo` je po slovensky, sumy v ňom a v `unitPrice` sú v zł.
- `searchName` je zatiaľ len z poľského názvu (tiket 06).
- Skúšobný lov: `cd server && bun run hunt:trial BIEDRONKA_PL 3` (prvý neulovený leták, prvé 3 strany, leták sa neoznačí ako ulovený, beží len proti lokálnej DB).

## Skúšobný lov 2026-12-07 (lokálna DB, 3 strany)

- Kurz ECB, výber letáku (pondelkový 07.–13. 12., 91 strán) a sťahovanie strán fungujú.
- Gemini Flex dvakrát po sebe vrátil na všetkých 15 pokusov `503 UNAVAILABLE: This model is currently experiencing high demand`, takže sa nič neuložilo. Treba zopakovať, keď Flex nebude preťažený (napr. večer alebo v noci).

- Prompt (spoločný, špecifiká obchodu v ňom ako pri Lidl Plus): pre `BIEDRONKA_PL`
  - `productName` nechať po poľsky, nové pole `translatedName` = slovenský preklad,
  - ceny v PLN,
  - „z kartą Moja Biedronka“ / ceny v aplikácii → `cardRequired = true`,
  - podmienky („przy zakupie 2 szt.“, „2+1 gratis“, „drugi -50%“) → `moreInfo`, `price` = cena za kus pri splnení podmienky.
- `AiRawProductSchema` a `toAiProduct` (`aiExtraction.ts`, viď `.scratch/ai-prompt/spec.md`): voliteľné `translatedName`; `AiProductSchema` tiež (testy v `tests/`). Špecifiká obchodu do `STORE_NOTES[BIEDRONKA_PL]`.
- Pred zápisom: `localPrice` / `localOriginalPrice` = PLN z AI, `price` / `originalPrice` = prepočet na EUR, `localCurrency = 'PLN'`, `exchangeRate`.
- Kurz sa získa raz na lov, pred prvým volaním Gemini: `getExchangeRate('PLN')` a `convertToEur` z `server/src/services/exchangeRate.ts` (tiket 04). `warning` (fallback z DB) zapísať do `ErrorNotifier` so `shopName` a pokračovať; `ok: false` zapísať a lov `BIEDRONKA_PL` ukončiť.
- Zapojiť zdroj: v `leafletSources` nahradiť `BIEDRONKA_PL: null` za `gazetkiSource('biedronka', ALLOWED_BIEDRONKA_LEAFLETS)` (tiket 03 ho zámerne nezapojil).

Prvý ostrý lov (platené volania Gemini, zápis do DB) až po súhlase v chate; najprv na lokálnej DB a s obmedzeným počtom strán.

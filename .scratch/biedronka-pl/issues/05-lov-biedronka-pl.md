# Lov Biedronky PL: prompt, preklad, prepočet

Status: ready-for-agent
Blocked by: 01, 03, 04

- Prompt (spoločný, špecifiká obchodu v ňom ako pri Lidl Plus): pre `BIEDRONKA_PL`
  - `productName` nechať po poľsky, nové pole `translatedName` = slovenský preklad,
  - ceny v PLN,
  - „z kartą Moja Biedronka“ / ceny v aplikácii → `cardRequired = true`,
  - podmienky („przy zakupie 2 szt.“, „2+1 gratis“, „drugi -50%“) → `moreInfo`, `price` = cena za kus pri splnení podmienky.
- `AiProductSchema` a `sanitazeRawDataFromAi`: voliteľné `translatedName` (testy v `tests/`).
- Pred zápisom: `localPrice` / `localOriginalPrice` = PLN z AI, `price` / `originalPrice` = prepočet na EUR, `localCurrency = 'PLN'`, `exchangeRate`.
- Kurz sa získa raz na lov, pred prvým volaním Gemini.
- Zapojiť zdroj: v `leafletSources` nahradiť `BIEDRONKA_PL: null` za `gazetkiSource('biedronka', ALLOWED_BIEDRONKA_LEAFLETS)` (tiket 03 ho zámerne nezapojil).

Prvý ostrý lov (platené volania Gemini, zápis do DB) až po súhlase v chate; najprv na lokálnej DB a s obmedzeným počtom strán.

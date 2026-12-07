# Web: cena v EUR s PLN v tooltipe, odznak PL

Status: hotové (2026-12-07)
Blocked by: 01

- Ponuka s `localCurrency`: cena ako `≈ 2,35 €`, tooltip „9,99 zł · kurz 4,449 (4. 12.)“; na mobile po ťuknutí (shadcn tooltip/popover z `$lib/components/ui/`). Ak taký prvok vznikne ako univerzálny, patrí do `atoms/` a najprv ho navrhnúť v chate.
- `translatedName` v tooltipe nad poľským názvom.
- Obchod `BIEDRONKA_PL` sa zobrazuje ako „Biedronka-PL“ s odznakom PL (všade, kde sa ukazuje názov obchodu, aj vo filtri obchodov).
- Farby len cez sémantické tokeny.

## Comments

**2026-12-07, implementácia**

- **Rozhodnutia v chate:**
  - Používa sa shadcn tooltip.
  - Tooltip ukazuje len lokálnu cenu („9,99 zł“), bez kurzu a dátumu.
  - `BIEDRONKA_PL` má logo Biedronky a odznak PL.
- **`atoms/TapTooltip.svelte`:** nad `ui/tooltip`, props `text`, `title?`, `class?` a snippet `children`.
  - Bits-ui tooltip dotyk zámerne ignoruje, preto ťuknutie (`pointerType === 'touch'`) prepína `open`. Ťuknutie mimo ho zavrie.
  - Bodkované podčiarknutie je stále viditeľné, aby bolo na mobile jasné, že sa dá ťuknúť.
- **`$lib/utils/stores.ts`:** `storeLabel`, `storeLogo` a `storeCountry`. Výnimky sú v `STORE_DISPLAY`, ostatné obchody majú predvolené zobrazenie (veľké začiatočné písmeno a vlastné logo).
  - Používa sa v karte ponuky, vo výbere obchodov, v položke zoznamu a v hlavičke stránky obchodu.
- **`$lib/utils/localPrice.ts`:** `formatLocalPrice`. Použije ho aj tiket 08.
- **Testy:** `client/tests/utils/`, spúšťajú sa cez `cd client && bun test tests`. Do klienta pribudol `@types/bun` a shadcn posunul `bits-ui` na 2.20.
- **Overené** v prehliadači na lokálnych dátach (hover na cene aj na názve).
- **Ostáva:**
  - Ťuknutie na skutočnom telefóne (vrátane `line-clamp` v Safari) neoverené.
  - Hlavička obchodu sa skladá dvakrát (`CardProduct`, `ListProductCard`). Kandidát na spoločnú molekulu, keď ju tiket 08 bude meniť.

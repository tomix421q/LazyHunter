# Web: cena v EUR s PLN v tooltipe, odznak PL

Status: ready-for-agent
Blocked by: 01

- Ponuka s `localCurrency`: cena ako `≈ 2,35 €`, tooltip „9,99 zł · kurz 4,449 (4. 12.)“; na mobile po ťuknutí (shadcn tooltip/popover z `$lib/components/ui/`). Ak taký prvok vznikne ako univerzálny, patrí do `atoms/` a najprv ho navrhnúť v chate.
- `translatedName` v tooltipe nad poľským názvom.
- Obchod `BIEDRONKA_PL` sa zobrazuje ako „Biedronka-PL“ s odznakom PL (všade, kde sa ukazuje názov obchodu, aj vo filtri obchodov).
- Farby len cez sémantické tokeny.

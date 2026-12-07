# AI prompt lovu: len skutočné akcie

Status: hotové v kóde, overené na 9 stranách; prvý ostrý nočný lov ešte neprebehol

## Cieľ

Lov ukladá len produkty, ktoré sú v letáku naozaj v akcii. Reklamy, ilustrácie a produkty s bežnou cenou sa neukladajú. Spúšťač: posledná strana letáku Billa (reklama na WhatsApp skupinu s ukážkami produktov na obrázku mobilu a mini-letáku) sa každý týždeň uložila ako akcie (napr. „BeBe Rodinné jemné“ 0,79 €, −35 %).

## Ako to funguje

- **Prompt** (`server/src/services/aiExtraction.ts`): spoločný pre všetky obchody, po slovensky, s pravidlami:
  - jedna položka = produkt s vlastnou cenovkou na tejto strane,
  - typ ponuky `offerType`: `DISCOUNT` (preškrtnutá cena alebo %), `PROMO` (označená akcia bez starej ceny), `REGULAR` (bežná cena), `AD_OR_ILLUSTRATION` (produkt na obrázku letáku/mobilu, v reklame na aplikáciu, WhatsApp, súťaž, recept),
  - plošné zľavy bez konkrétnej ceny, kupóny a služby sa nevracajú,
  - jeden produkt = jedna položka aj pri viacerých cenách (bez karty, s kartou, s kupónom v aplikácii): `price` = najnižšia, ostatné ceny do `moreInfo`; `originalPrice` len preškrtnutá alebo „bežná cena“, nikdy cena bez karty,
  - cena pri kúpe viacerých kusov: cena za kus pri splnení podmienky, podmienka do `moreInfo`,
  - poznámky k obchodu (`STORE_NOTES`): Lidl Plus, Tesco Clubcard, Kaufland Card, WhatsApp strana Billy.
- **Schéma odpovede:** Zod `AiRawProductSchema` je jediný zdroj. Gemini ju dostane cez `responseJsonSchema` (`z.toJSONSchema`) a server ňou validuje každú položku.
- **Server doplní** `storeName`, `leafletId`, `page` a dátumy letáku (vlastný dátum produktu z AI má prednosť, ak je platný). `discountPercentage` dopočíta z `originalPrice`, ak chýba. `originalPrice` ≤ `price` sa zahodí.
- **Poistka párov cien:** ak percento z letáku nesedí s `price`/`originalPrice` (rozdiel > 2 p. b.), `originalPrice` sa zahodí a ostane percento z letáku.
- **Pokazená diakritika** (písmeno tesne pred `%`, znak `U+FFFD`): celá strana sa vráti ako neúspešná a lov ju zopakuje (5 pokusov).
- **Uložia sa len** `DISCOUNT` a `PROMO`; počet odfiltrovaných sa vypíše do logu.

## Overenie na Gemini (2026-12-07, standard tier, bez zápisu do DB)

Flex vtedy vracal 503 pri každom volaní (aj bez schémy), preto test bežal na standard tieri; lov ostáva na Flex (podľa autora 503 v love bežne nebýva).

- Billa 27305 s. 29 (WhatsApp reklama): 10 položiek → všetky `AD_OR_ILLUSTRATION`, uložené 0.
- Billa 27364 s. 2, Lidl 27359 s. 71 (vlastná platnosť 10.–13. 12.), Kaufland s. 2, Tesco s. 50: v poriadku.
- Lidl s. 1: prvá verzia párovala cenu Lidl Plus s cenou bez karty (1,79 / 1,89 −28 %); po úprave pravidla 1,79 / 2,49 −28 %.
- Tesco s. 2: prvá verzia vracala každý produkt dvakrát (Clubcard + kupón); po úprave jedna položka s najnižšou cenou. V druhom behu model pokazil diakritiku → pridaná kontrola a opakovanie strany.

## Rozhodnutia a prečo

- **Typ ponuky namiesto „nevracaj reklamy“:** model spoľahlivejšie zaradí položku do kategórie, než aby ju vynechal; filter na serveri je deterministický a dá sa testovať.
- **`REGULAR` neukladáme:** LazyHunter ukazuje akcie, bežné ceny sú šum.
- **Pevné hodnoty dopĺňa server:** model ich mohol prepísať a stáli tokeny.
- **Schéma zo Zod:** odpoveď a validácia sa nemôžu rozísť; menej chýb `ZOD` v `ErrorNotifier`.
- **Bez zmeny schémy DB:** `offerType` sa neukladá, `isAction` ostáva `true`.

## História

| Dátum | Commit | Čo |
|---|---|---|
| 2026-12-07 | – | analýza promptu, spec, nový prompt so schémou a filtrom ponúk |

## Tikety

Zatiaľ žiadne.

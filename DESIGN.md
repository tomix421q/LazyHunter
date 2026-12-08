# Dizajn LazyHunter

Vizuálny smer klienta (`client/`). Tokeny a projektové triedy sú v `client/src/lib/styles/layout.css`; pri zmene vzhľadu sa drž tohto súboru a nových tokenov sem dopíš.

## Smer

Svetlá, čistá appka na rýchle hľadanie akcií v obchode, často na mobile priamo pri regáli. Zelená ako farba úspory, veľké čísla cien, málo dekorácie. Publikum: bežní nakupujúci na Slovensku (UI len po slovensky).

## Farby

Len sémantické tokeny (`bg-card`, `text-primary`…), nikdy nie natvrdo zapísaná farba. Nová farba = nový token v `layout.css` (`:root` + `@theme inline`).

| Token | Na čo |
| --- | --- |
| `background` / `foreground` | pozadie stránky, hlavný text |
| `card` | povrch kariet a panelov |
| `primary` (zelená, `oklch(0.48 0.16 155)`) | hlavná akcia, aktívny stav, akcent |
| `secondary`, `muted`, `accent` | sivé povrchy; `muted-foreground` = tlmený text |
| `destructive` | cena v akcii, mazanie, chyba |
| `border`, `input` | okraje, polia |
| `chart-1` | názov obchodu v karte |
| `chart-2`…`chart-5` | jemné zelené a sivé tóny hlavičky a podfarbení |
| `cat-<skupina>` + `-foreground` | dlaždice kategórií (pastel + tmavší ťah rovnakého odtieňa), aj pre tmavú tému |

**Tmavá téma** (`mode-watcher`, trieda `.dark`) má zatiaľ definované len `cat-*` tokeny; ostatné tokeny tmavú variantu nemajú.

## Typografia

- Jediná rodina: **Inter** variabilný (`/fonts/Inter-VariableFont_opsz,wght.ttf`), všade `letter-spacing: -0.011em`.
- `h1`: `font-extrabold tracking-tighter`, riadkovanie 1.1, `opsz` 32. Odseky `opsz` 14.
- Ceny: `font-extrabold`, v akcii `text-destructive`, `font-stretch-150%`.

## Rozostupy a tvary

- `--radius: 0.6rem` (`rounded-lg`); karty a panely `rounded-2xl`, pilulky a ikonové tlačidlá `rounded-full`.
- Tiene: karty a panely `shadow-2xl` (cez projektové triedy), drobné prvky bez tieňa.
- Klikateľná plocha na mobile min. 44 px (`size-11`), aj keď je ikona menšia.

## Projektové triedy (`layout.css`)

| Trieda | Na čo |
| --- | --- |
| `.cardNormalize` | karta (produkt, položka zoznamu, prázdny stav) |
| `.listNormalize` | panel so zoznamom |
| `.formNormalize` | formulár |
| `.inputNormalize`, `.inputNormalize2` | podčiarknuté pole; veľké vyhľadávacie pole |
| `.textMist` | zelená žiara textu pod veľkým nadpisom |

## Komponenty

- Základné prvky zo shadcn v `$lib/components/ui/` (button, button-group, input, dialog, sheet, popover, command, tooltip, badge, separator, sonner). Needitovať.
- `atoms/`: `TapTooltip` (tooltip na hover aj ťuknutie), `CategoryIcon`.
- `molecules/`: `Navbar`, `Header`, `Categories` + `CategorySheet` + `CategoryTile`, `ProductViewToggle` a `StoreFilter` (prepínače nad `ButtonGroup`), `Pagination`, `AddToListButton`, `Login`, `Profile`, `SEO`.
- `organism/`: `CardProduct` a `ProductRow` (karta a riadok ponuky; riadok sa ťuknutím rozbalí na detaily karty, v rozbalení je aj preklad a cena v zł, preto riadok nemá tooltipy), `ListProductCard` + `ListProducts` (nákupný zoznam), `LandingChoice` (výber obchodu a vyhľadávanie).
- Ikony len `@lucide/svelte`.
- **Mobilná navigácia:** tri ikony (Obchody, Nákupný zoznam, Používateľ) bez pozadia, 28 px (`size-7 stroke-[2.5]`) v 44 px tlačidle. Aktívna ikona je zelená s krátkou zelenou čiarkou pod ňou; prihlásený používateľ má zelenú ikonu stále. Domov je logo. Sklenená pilulka okolo ikon bola vyskúšaná a zamietnutá (príliš ťažká vedľa loga).
- **Farba ikon:** pravidlo `* { text-foreground }` v `layout.css` dáva farbu aj samotnému `svg`, takže ikona farbu z rodiča nezdedí. Farbu daj priamo ikone (`stroke-primary`), nie tlačidlu (`text-primary`).

## Pohyb

- Prechody farieb a stavov 150–300 ms (`duration-200` najčastejšie), `ease-out`.
- Žiadne animácie pri pridaní či zmazaní položky zoznamu (zmazanie má byť okamžité).
- Dekoratívne animácie (`animate-float`, `animate-wiggle`) len na úvodnej stránke.

## Zákazy projektu

- Natvrdo zapísané farby (hex, `rgba`) mimo `layout.css`.
- Ďalšie rodiny fontov okrem Inter.
- Sklo (`backdrop-blur`) mimo existujúcich `*Normalize` tried.
- Úpravy súborov v `ui/` a `lib/utils.ts`.
- Zelená žiara ako aktívny stav na mobile (nahradilo ju podfarbenie).

## Známe nedostatky

- `layout.css`: preklep `---ring` (tri pomlčky), takže token `ring` neexistuje a obrys fokusu (`outline-ring/50`) sa nezobrazí.
- Natvrdo zapísané `rgba(62,180,137,…)` v `.textMist` a v desktopových štýloch `Navbar.svelte` (`style_hover`, `glow_active`); patrí do tokenu.
- Tmavá téma je neúplná (viď Farby).

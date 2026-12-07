# Nákupný zoznam: lokálna cena v snapshote

Status: hotové (2026-12-07)
Blocked by: 01, 07

- Pri pridaní ponuky do zoznamu uložiť aj `savedLocalPrice` a `savedLocalCurrency`.
- Položka zoznamu ukáže `≈ €` a PLN rovnako ako karta ponuky (rovnaký komponent z tiketu 07).
- Odpovede `/api/list/*` ostávajú bez verejnej cache.

## Comments

**2026-12-07, implementácia**

- Polia snapshotu sú v čistej funkcii `listItemSnapshot` (`server/src/services/listItemSnapshot.ts`) s testom. `listsController.addList` je jediné miesto, ktoré vytvára `UserListItem`.
- Schéma sa nemenila, stĺpce pribudli v tikete 01. API kontrakt ich už mal.
- `ListProductCard` ukazuje `≈` a „9,99 zł“ cez `TapTooltip` a `formatLocalPrice`, rovnako ako karta ponuky.
- V prehliadači neoverené, zoznam vyžaduje prihlásenie cez Google alebo Facebook.
- **Ostáva (staršie, mimo tiketu):**
  - Prečiarknutá cena v položke zoznamu ukazuje `savedPrice`, teda tú istú cenu, nie pôvodnú.
  - `ListItemWithRelationsSchema` (odpoveď `GET /api/list`) nemá polia `saved*`. Preto je `product` v `ListProductCard` typu `any`.
  - Blok ceny so `≈` je v `CardProduct` aj `ListProductCard` skopírovaný. Kandidát na spoločný atóm.

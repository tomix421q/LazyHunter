# Nákupný zoznam: lokálna cena v snapshote

Status: ready-for-agent
Blocked by: 01, 07

- Pri pridaní ponuky do zoznamu uložiť aj `savedLocalPrice` a `savedLocalCurrency`.
- Položka zoznamu ukáže `≈ €` a PLN rovnako ako karta ponuky (rovnaký komponent z tiketu 07).
- Odpovede `/api/list/*` ostávajú bez verejnej cache.

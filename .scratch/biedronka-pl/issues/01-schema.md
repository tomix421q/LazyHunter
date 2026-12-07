# Schéma: `BIEDRONKA_PL` a lokálna cena

Status: ready-for-agent

Aditívne zmeny v `server/prisma/schema.prisma` (produkcia ich aplikuje sama cez `prisma db push`):

- `SHOPNAME`: nová hodnota `BIEDRONKA_PL`.
- `ProductPrice`: voliteľné `localPrice Decimal? @db.Decimal(10,2)`, `localOriginalPrice Decimal? @db.Decimal(10,2)`, `localCurrency String?`, `exchangeRate Decimal? @db.Decimal(10,4)`, `translatedName String?`.
- `UserListItem`: voliteľné `savedLocalPrice Decimal? @db.Decimal(10,2)`, `savedLocalCurrency String?`.

Hotové, keď:

- Prisma klient a Zod schémy sú pregenerované a `bun run check` prechádza (server aj klient).
- `apiSchema.ts` je pregenerovaný (`cd server && bun run apischema`).
- `runHuntJob` má zatiaľ pre `BIEDRONKA_PL` vetvu, ktorá zapíše `ErrorNotifier` alebo lov preskočí, aby nočný lov nespadol pred tiketom 05.
- `db push` na lokálnej DB až po súhlase v chate.

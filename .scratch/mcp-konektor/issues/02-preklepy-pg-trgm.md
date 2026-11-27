# Preklepy vo vyhľadávaní (pg_trgm)

Status: needs-triage

Dnes sa hľadá podľa začiatku slova so záložným hľadaním časti slova (`server/src/utils/search.ts`). Preklepy („bakardi“ → „bacardi“) nenájde.

- Riešenie: rozšírenie `pg_trgm` a GIN index na `searchName`, hľadanie cez `similarity` alebo `%` (`$queryRaw`).
- Ide o zmenu DB (rozšírenie a index). Musí byť aditívna, lebo produkcia spúšťa `prisma db push` pri štarte (pozri `CLAUDE.md`).

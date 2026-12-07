# LazyHunter API

## Ručný lov jedného obchodu (Coolify)

Nočný lov o 03:00 prejde všetky obchody. Keď treba uloviť jeden obchod hneď (napr. po deployi nového obchodu), spusti lov ručne v kontajneri servera:

1. Coolify → projekt **LazyHunter** → prostredie **production** → aplikácia **server** → **Terminal**.
2. Počkaj, kým je deploy hotový a server beží (pri štarte sa spúšťa `prisma db push`).
3. Spusti lov na pozadí a sleduj log:

   ```sh
   nohup bun run hunt:once BIEDRONKA_PL > /tmp/hunt.log 2>&1 &
   tail -f /tmp/hunt.log
   ```

   `nohup` drží lov nažive, aj keď sa terminál v prehliadači odpojí. `tail -f` môžeš zavrieť (Ctrl+C) a neskôr znova otvoriť, lov tým nezastavíš. Lov je hotový, keď sa v logu objaví riadok `Vysledok:`.

Obchody: `LIDL`, `BILLA`, `COOP`, `BIEDRONKA`, `KAUFLAND`, `TESCO`, `BIEDRONKA_PL` (enum `SHOPNAME`).

Čo príkaz robí:

- Loví **len zadaný obchod**, ostatné obchody tokeny neminú.
- Je to rovnaký lov ako nočný: Gemini Flex, všetky aktuálne letáky obchodu. Leták, ktorý už je v `LeafletsDate`, preskočí; pri nedokončenom letáku (< 80 % úspešných strán) preskočí strany, ktoré už majú ponuky. Opakované spustenie teda platí len za chýbajúce strany.
- Na konci vypíše počet uložených strán a ponúk. Chyby idú do `ErrorNotifier` (`bunx prisma studio`).

Pozor:

- Každá strana letáku je platené volanie Gemini (hlavný leták Biedronky PL má ~90 strán).
- Nespúšťaj ho okolo 03:00, keď beží nočný lov: ten je v inom procese a o ručnom love nevie.

### Skúšobný lov (lokálne)

Na overenie nového obchodu alebo promptu na pár stranách proti lokálnej DB:

```sh
cd server && bun run hunt:trial BIEDRONKA_PL 3            # Flex
cd server && bun run hunt:trial BIEDRONKA_PL 3 --standard # standard tier, keď Flex vracia 503 (plná cena)
```

Vezme prvý neulovený leták a prvých N strán. Leták neoznačí ako ulovený, takže plný lov ho neskôr spracuje celý. Proti inej než lokálnej DB sa nespustí.

## MCP endpoint (Claude connector)

`/mcp` – read-only [Model Context Protocol](https://modelcontextprotocol.io) server (Streamable HTTP, stateless, bez prihlásenia).
Kód: `src/mcp/mcpServer.ts`.

Nástroje:

| Nástroj | Na čo |
| --- | --- |
| `search_products` | hľadanie podľa názvu (bez diakritiky, všetky slová musia sedieť), filter obchod / kategória / deň |
| `get_deals` | prehľad zliav podľa obchodu / kategórie, `minDiscountPct`, triedenie podľa zľavy |
| `get_overview` | obchody s počtom aktívnych produktov a platnosťou letákov, kategórie s počtami |

Pripojenie v Claude: **Settings → Connectors → Add custom connector** → URL `https://api.lazyhunter.eu/mcp`.

Rate limit: `MCP_RATE_LIMIT_PER_MIN` (default 120 požiadaviek / min / IP). IP sa berie z `X-Real-Ip`, resp. poslednej položky `X-Forwarded-For` (nastavuje reverse proxy v Coolify).

Rýchly test:

```bash
curl -s https://api.lazyhunter.eu/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_products","arguments":{"query":"rum"}}}'
```

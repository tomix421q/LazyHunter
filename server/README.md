# LazyHunter API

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

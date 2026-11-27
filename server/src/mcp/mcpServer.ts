import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StreamableHTTPTransport } from '@hono/mcp'
import type { Context, MiddlewareHandler } from 'hono'
import { z } from 'zod'
import { prisma } from '../db/db'
import { Category, SHOPNAME } from '../../prisma/generated/prisma/enums'
import type { ProductPriceWhereInput } from '../../prisma/generated/prisma/models'
import { buildWhere, dedupeOffers, discountOf, rankProducts, type ProductSort } from './productQuery'
import { toSearchWords, type MatchMode } from '../utils/search'

//
// LazyHunter MCP server: read-only access to current deals.
// Endpoint: POST /mcp (Streamable HTTP, stateless). Added in Claude as a custom connector.
//

const STORES = Object.values(SHOPNAME)

const MAX_LIMIT = 200
// Safety cap for ranking in memory. Only 6 small columns are read per offer, so this
// is well above the expected number of active offers; `rankingCapped` in the output flags a hit.
const RANK_SCAN_LIMIT = 20_000

const storeSchema = z.enum(SHOPNAME).describe('Obchod: ' + STORES.join(', '))
const categorySchema = z.enum(Category)
// A real calendar date (rejects e.g. 2026-02-31), so Prisma never gets an Invalid Date
const dateSchema = z.iso.date()

const toDate = (d: Date) => d.toISOString().slice(0, 10)

type ProductRow = Awaited<ReturnType<typeof prisma.productPrice.findMany>>[number]

// Compact product shape: saves tokens, keeps everything needed to compare offers
const formatProduct = (p: ProductRow) => ({
  id: p.id,
  name: p.productName,
  store: p.storeName,
  price: Number(p.price),
  originalPrice: p.originalPrice != null ? Number(p.originalPrice) : null,
  discountPct: discountOf(p),
  cardRequired: p.cardRequired,
  amount: [p.amount, p.unit].filter(Boolean).join(' ') || null,
  unitPrice: p.unitPrice,
  category: p.category,
  validFrom: toDate(p.validFrom),
  validUntil: toDate(p.validUntil),
  note: p.moreInfo,
})

const result = (payload: Record<string, unknown>) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(payload) }],
  structuredContent: payload,
})

const errorResult = (message: string) => ({
  content: [{ type: 'text' as const, text: message }],
  isError: true,
})

// `pageSize` is how many results this page covers. It can exceed `rows.length` when offers were
// deleted between the ranking and the page query, so hasMore stays correct for the next offset.
const pageResult = (opts: { total: number; offset: number; pageSize: number; rows: ProductRow[]; extra?: object }) =>
  result({
    total: opts.total,
    returned: opts.rows.length,
    offset: opts.offset,
    nextOffset: opts.offset + opts.pageSize,
    hasMore: opts.offset + opts.pageSize < opts.total,
    ...opts.extra,
    products: opts.rows.map(formatProduct),
  })

const loadCandidates = (where: ProductPriceWhereInput) =>
  prisma.productPrice.findMany({
    where,
    select: {
      id: true,
      storeName: true,
      searchName: true,
      price: true,
      originalPrice: true,
      discountPercentage: true,
      validFrom: true,
      validUntil: true,
      page: true,
    },
    orderBy: { id: 'asc' },
    take: RANK_SCAN_LIMIT,
  })

type QueryFilters = Omit<Parameters<typeof buildWhere>[0], 'words' | 'matchMode'>

/**
 * Discount and relevance are derived values SQL cannot order by, and duplicate offers must be
 * merged before paging, so all matching offers are ranked in memory on minimal columns and only
 * one page of full rows is loaded.
 */
const runQuery = async (opts: {
  filters: QueryFilters
  query?: string
  sort: ProductSort
  limit: number
  offset: number
  minDiscountPct?: number
}) => {
  const { filters, sort, limit, offset, minDiscountPct } = opts
  const words = opts.query ? toSearchWords(opts.query) : []

  // Match whole-word starts first; fall back to anywhere-in-the-name only when that finds nothing
  let matchMode: MatchMode = 'word'
  let candidates = await loadCandidates(buildWhere({ ...filters, words, matchMode }))
  if (words.length > 0 && candidates.length === 0) {
    matchMode = 'substring'
    candidates = await loadCandidates(buildWhere({ ...filters, words, matchMode }))
  }

  const unique = dedupeOffers(candidates)
  const ranked = rankProducts(unique, sort, { minDiscountPct, words })
  const pageIds = ranked.slice(offset, offset + limit).map((p) => p.id)

  const rows = await prisma.productPrice.findMany({ where: { id: { in: pageIds } } })
  const byId = new Map(rows.map((r) => [r.id, r]))
  const ordered = pageIds.map((id) => byId.get(id)).filter((r): r is ProductRow => r !== undefined)

  const rankingCapped = candidates.length === RANK_SCAN_LIMIT
  if (rankingCapped) console.warn(`[mcp] ranking hit RANK_SCAN_LIMIT (${RANK_SCAN_LIMIT})`)
  return pageResult({
    total: ranked.length,
    offset,
    pageSize: pageIds.length,
    rows: ordered,
    extra: {
      ...(words.length > 0 && { matchMode }),
      ...(candidates.length > unique.length && { duplicatesMerged: candidates.length - unique.length }),
      ...(rankingCapped && { rankingCapped }),
    },
  })
}

export const createMcpServer = () => {
  const server = new McpServer({ name: 'lazyhunter', version: '1.0.0' })

  server.registerTool(
    'search_products',
    {
      title: 'Hľadať produkty v zľave',
      description:
        `Vyhľadá produkty v aktuálnych letákoch slovenských obchodov (${STORES.join(', ')}) podľa názvu. ` +
        'Hľadanie ignoruje diakritiku a veľkosť písmen; každé slovo dotazu musí byť začiatkom slova v názve ' +
        '("rum" nájde "rum" aj "rumový", nie "krumple"). Ak tak nič nenájde, hľadá časť slova kdekoľvek ' +
        '(výstup má potom matchMode "substring"). Hľadaj základný tvar slova ("syr", nie "syrov"); ' +
        'na zúženie použi category (napr. TVRDY_ALKOHOL). Predvolené poradie je podľa relevancie, ' +
        'rovnaké ponuky sú zlúčené. Vráti cenu, pôvodnú cenu, % zľavy, platnosť a či treba vernostnú kartu. Ceny sú v EUR.',
      inputSchema: {
        query: z.string().min(1).describe('Názov alebo časť názvu, napr. "rum", "maslo", "kava jacobs"'),
        store: storeSchema.optional(),
        category: z.array(categorySchema).optional().describe('Filtrovať na kategórie'),
        validOn: dateSchema
          .optional()
          .describe('Len produkty platné v daný deň (YYYY-MM-DD). Bez toho vráti aktuálne aj budúce letáky.'),
        sort: z.enum(['relevance', 'price', 'discount', 'validUntil', 'leaflet']).default('relevance'),
        limit: z.number().int().min(1).max(MAX_LIMIT).default(50),
        offset: z.number().int().min(0).default(0),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ query, store, category, validOn, sort, limit, offset }) => {
      try {
        return await runQuery({ filters: { store, categories: category, validOn }, query, sort, limit, offset })
      } catch (err) {
        console.error('[mcp] search_products', err)
        return errorResult('Nepodarilo sa načítať produkty.')
      }
    },
  )

  server.registerTool(
    'get_deals',
    {
      title: 'Prehľad zliav',
      description:
        'Vráti aktuálne zľavy bez hľadania podľa názvu – podľa obchodu a/alebo kategórie. ' +
        'Vhodné na "čo je tento týždeň v akcii v Lidli" alebo "najväčšie zľavy na mäso". ' +
        'Pri veľkom počte výsledkov stránkuj: ďalšia strana je offset = nextOffset, kým hasMore je true. Ceny sú v EUR.',
      inputSchema: {
        store: storeSchema.optional(),
        category: z.array(categorySchema).optional(),
        minDiscountPct: z.number().int().min(0).max(100).optional().describe('Len produkty s aspoň takouto zľavou v %'),
        validOn: dateSchema.optional(),
        sort: z.enum(['discount', 'price', 'validUntil', 'leaflet']).default('discount'),
        limit: z.number().int().min(1).max(MAX_LIMIT).default(50),
        offset: z.number().int().min(0).default(0),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ store, category, minDiscountPct, validOn, sort, limit, offset }) => {
      try {
        return await runQuery({ filters: { store, categories: category, validOn }, sort, limit, offset, minDiscountPct })
      } catch (err) {
        console.error('[mcp] get_deals', err)
        return errorResult('Nepodarilo sa načítať zľavy.')
      }
    },
  )

  server.registerTool(
    'get_overview',
    {
      title: 'Prehľad obchodov a kategórií',
      description:
        'Zoznam obchodov s počtom aktívnych produktov a platnosťou letákov, plus kategórie s počtami. ' +
        'Zavolaj, keď potrebuješ vedieť, ktoré letáky sú k dispozícii alebo aké kategórie existujú.',
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      try {
        const where = buildWhere({})
        const [byStore, byCategory] = await Promise.all([
          prisma.productPrice.groupBy({
            by: ['storeName'],
            where,
            _count: { _all: true },
            _min: { validFrom: true },
            _max: { validUntil: true },
          }),
          prisma.productPrice.groupBy({ by: ['category'], where, _count: { _all: true } }),
        ])
        return result({
          today: toDate(new Date()),
          stores: STORES.map((s) => {
            const row = byStore.find((r) => r.storeName === s)
            return {
              store: s,
              activeProducts: row?._count._all ?? 0,
              validFrom: row?._min.validFrom ? toDate(row._min.validFrom) : null,
              validUntil: row?._max.validUntil ? toDate(row._max.validUntil) : null,
            }
          }),
          categories: byCategory
            .map((r) => ({ category: r.category ?? 'BEZ_KATEGORIE', count: r._count._all }))
            .sort((a, b) => b.count - a.count),
        })
      } catch (err) {
        console.error('[mcp] get_overview', err)
        return errorResult('Nepodarilo sa načítať prehľad.')
      }
    },
  )

  return server
}

//
// Simple in-memory rate limit for the public endpoint
const RATE_WINDOW_MS = 60_000
const RATE_MAX = Number(process.env.MCP_RATE_LIMIT_PER_MIN) || 120
const hits = new Map<string, { count: number; reset: number }>()

export const mcpRateLimit: MiddlewareHandler = async (c, next) => {
  // Client IP only from headers the reverse proxy sets (Coolify/Traefik overwrites X-Real-Ip).
  // From X-Forwarded-For take the LAST entry: our proxy appends it, earlier ones are client-controlled.
  // No cf-connecting-ip: there is no Cloudflare in front, so anyone could set it.
  const ip =
    c.req.header('x-real-ip')?.trim() || c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
  const now = Date.now()
  const entry = hits.get(ip)
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + RATE_WINDOW_MS })
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k)
  } else if (++entry.count > RATE_MAX) {
    return c.json({ jsonrpc: '2.0', error: { code: -32000, message: 'Too many requests' }, id: null }, 429)
  }
  await next()
}

// Stateless: a fresh server + transport per request (no shared sessions)
export const mcpHandler = async (c: Context) => {
  const server = createMcpServer()
  const transport = new StreamableHTTPTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  await server.connect(transport)
  return transport.handleRequest(c)
}

// Stateless mode has no server-initiated messages and no sessions: a GET would open an SSE stream
// that idles until the timeout, and DELETE has nothing to end. Answer both with 405 per the MCP spec.
export const mcpMethodNotAllowed = (c: Context) =>
  c.json({ jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed.' }, id: null }, 405, {
    Allow: 'POST',
  })

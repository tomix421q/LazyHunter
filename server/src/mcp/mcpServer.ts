import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StreamableHTTPTransport } from '@hono/mcp'
import type { Context, MiddlewareHandler } from 'hono'
import { z } from 'zod'
import { prisma } from '../db/db'
import { normalizeTextSearch } from '../utils/normalize'
import { Category, SHOPNAME } from '../../prisma/generated/prisma/enums'
import type { ProductPriceWhereInput } from '../../prisma/generated/prisma/models'

//
// MCP server pre LazyHunter – read-only prístup k aktuálnym zľavám.
// Endpoint: /mcp (Streamable HTTP, stateless). Pripája sa ako custom connector v Claude.
//

const STORES = Object.values(SHOPNAME) as [string, ...string[]]
const CATEGORIES = Object.values(Category) as [string, ...string[]]

const MAX_LIMIT = 200
const SORT_SCAN_LIMIT = 3000 // max riadkov na triedenie podľa zľavy v pamäti

const storeSchema = z.enum(STORES).describe('Obchod: ' + STORES.join(', '))
const categorySchema = z.enum(CATEGORIES)

// Aktívne = platnosť ešte neskončila (vrátane letákov, ktoré začnú platiť neskôr)
const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

const toDate = (d: Date) => d.toISOString().slice(0, 10)

type ProductRow = Awaited<ReturnType<typeof prisma.productPrice.findMany>>[number]

const discountOf = (p: ProductRow): number | null => {
  const price = Number(p.price)
  const original = p.originalPrice != null ? Number(p.originalPrice) : null
  if (original && original > price) return Math.round((1 - price / original) * 100)
  const parsed = p.discountPercentage ? parseInt(p.discountPercentage.replace(/[^\d]/g, ''), 10) : NaN
  return Number.isFinite(parsed) ? parsed : null
}

// Kompaktný tvar produktu – šetrí tokeny, obsahuje všetko podstatné na porovnanie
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

const buildWhere = (opts: {
  query?: string
  store?: string
  categories?: string[]
  validOn?: string
}): ProductPriceWhereInput => {
  const where: ProductPriceWhereInput = { validUntil: { gte: startOfToday() } }

  if (opts.query) {
    // Každé slovo musí byť v názve (AND) – "rum bacardi" nájde "Bacardi Carta Blanca rum"
    const words = normalizeTextSearch(opts.query).split(' ').filter(Boolean)
    if (words.length > 0) {
      where.AND = words.map((w) => ({ searchName: { contains: w, mode: 'insensitive' as const } }))
    }
  }
  if (opts.store) where.storeName = opts.store as SHOPNAME
  if (opts.categories && opts.categories.length > 0) where.category = { in: opts.categories }
  if (opts.validOn) {
    const day = new Date(opts.validOn + 'T00:00:00')
    const dayEnd = new Date(opts.validOn + 'T23:59:59')
    where.validFrom = { lte: dayEnd }
    where.validUntil = { gte: day }
  }
  return where
}

const runQuery = async (
  where: ProductPriceWhereInput,
  sort: 'discount' | 'price' | 'validUntil' | 'leaflet',
  limit: number,
  offset: number,
) => {
  const total = await prisma.productPrice.count({ where })

  let rows: ProductRow[]
  if (sort === 'discount') {
    // discountPercentage je string → triedime v pamäti
    const all = await prisma.productPrice.findMany({ where, take: SORT_SCAN_LIMIT })
    rows = all
      .map((p) => ({ p, d: discountOf(p) ?? -1 }))
      .sort((a, b) => b.d - a.d)
      .slice(offset, offset + limit)
      .map((x) => x.p)
  } else {
    const orderBy =
      sort === 'price'
        ? { price: 'asc' as const }
        : sort === 'validUntil'
          ? { validUntil: 'asc' as const }
          : { page: 'asc' as const }
    rows = await prisma.productPrice.findMany({ where, orderBy, skip: offset, take: limit })
  }

  return {
    total,
    returned: rows.length,
    offset,
    hasMore: offset + rows.length < total,
    products: rows.map(formatProduct),
  }
}

export const createMcpServer = () => {
  const server = new McpServer({ name: 'lazyhunter', version: '1.0.0' })

  server.registerTool(
    'search_products',
    {
      title: 'Hľadať produkty v zľave',
      description:
        'Vyhľadá produkty v aktuálnych letákoch slovenských obchodov (Lidl, Billa, Coop, Kaufland, Tesco, Biedronka) podľa názvu. ' +
        'Hľadanie ignoruje diakritiku a veľkosť písmen, všetky slová musia byť v názve. ' +
        'Hľadá podreťazec, takže "rum" nájde aj "krumple" – na zúženie použi category (napr. TVRDY_ALKOHOL). ' +
        'Vráti cenu, pôvodnú cenu, % zľavy, platnosť a či treba vernostnú kartu. Ceny sú v EUR.',
      inputSchema: {
        query: z.string().min(1).describe('Názov alebo časť názvu, napr. "rum", "maslo", "kava jacobs"'),
        store: storeSchema.optional(),
        category: z.array(categorySchema).optional().describe('Filtrovať na kategórie'),
        validOn: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional()
          .describe('Len produkty platné v daný deň (YYYY-MM-DD). Bez toho vráti aktuálne aj budúce letáky.'),
        sort: z.enum(['price', 'discount', 'validUntil', 'leaflet']).default('price'),
        limit: z.number().int().min(1).max(MAX_LIMIT).default(50),
        offset: z.number().int().min(0).default(0),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ query, store, category, validOn, sort, limit, offset }) => {
      try {
        const where = buildWhere({ query, store, categories: category, validOn })
        return result(await runQuery(where, sort, limit, offset))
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
        'Pri veľkom počte výsledkov stránkuj cez offset (hasMore). Ceny sú v EUR.',
      inputSchema: {
        store: storeSchema.optional(),
        category: z.array(categorySchema).optional(),
        minDiscountPct: z.number().int().min(0).max(100).optional().describe('Len produkty s aspoň takouto zľavou v %'),
        validOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        sort: z.enum(['discount', 'price', 'validUntil', 'leaflet']).default('discount'),
        limit: z.number().int().min(1).max(MAX_LIMIT).default(50),
        offset: z.number().int().min(0).default(0),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ store, category, minDiscountPct, validOn, sort, limit, offset }) => {
      try {
        const where = buildWhere({ store, categories: category, validOn })
        if (minDiscountPct === undefined) return result(await runQuery(where, sort, limit, offset))

        // filter podľa % zľavy – počíta sa v pamäti
        const all = await prisma.productPrice.findMany({ where, take: SORT_SCAN_LIMIT })
        const filtered = all.filter((p) => (discountOf(p) ?? -1) >= minDiscountPct)
        const sorted =
          sort === 'price'
            ? filtered.sort((a, b) => Number(a.price) - Number(b.price))
            : sort === 'validUntil'
              ? filtered.sort((a, b) => a.validUntil.getTime() - b.validUntil.getTime())
              : sort === 'leaflet'
                ? filtered.sort((a, b) => a.page - b.page)
                : filtered.sort((a, b) => (discountOf(b) ?? -1) - (discountOf(a) ?? -1))
        const page = sorted.slice(offset, offset + limit)
        return result({
          total: filtered.length,
          returned: page.length,
          offset,
          hasMore: offset + page.length < filtered.length,
          products: page.map(formatProduct),
        })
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
// Jednoduchý in-memory rate limit pre verejný endpoint
const RATE_WINDOW_MS = 60_000
const RATE_MAX = Number(process.env.MCP_RATE_LIMIT_PER_MIN) || 120
const hits = new Map<string, { count: number; reset: number }>()

export const mcpRateLimit: MiddlewareHandler = async (c, next) => {
  // IP berieme len z hlavičiek, ktoré nastavuje reverse proxy (Coolify/Traefik prepisuje X-Real-Ip).
  // Z X-Forwarded-For berieme POSLEDNÚ položku – tú pridala naša proxy, prvé si môže klient podvrhnúť.
  // cf-connecting-ip zámerne nie: pred serverom nie je Cloudflare, takže by ju vedel nastaviť ktokoľvek.
  const ip =
    c.req.header('x-real-ip')?.trim() ||
    c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim() ||
    'unknown'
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

// Stateless: nový server + transport pre každý request (žiadne zdieľané sessiony)
export const mcpHandler = async (c: Context) => {
  const server = createMcpServer()
  const transport = new StreamableHTTPTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  await server.connect(transport)
  return transport.handleRequest(c)
}

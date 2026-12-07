import type { SHOPNAME } from '../../prisma/generated/prisma/enums'
import type { ProductPriceWhereInput } from '../../prisma/generated/prisma/models'
import { normalizeTextSearch } from '../utils/normalize'
import { relevanceScore, searchNameWhere, type MatchMode } from '../utils/search'

// Pure query helpers for the MCP tools: no database access, so they are unit-testable.

export type ProductSort = 'relevance' | 'discount' | 'price' | 'validUntil' | 'leaflet'

// Prisma Decimal, or a plain number/string
type DecimalLike = number | string | { toString(): string }

export type DiscountFields = {
  price: DecimalLike
  originalPrice: DecimalLike | null
  discountPercentage: string | null
}

export type RankFields = DiscountFields & {
  id: number
  storeName: SHOPNAME
  productName: string
  searchName: string
  validFrom: Date
  validUntil: Date
  page: number
}

// The ProductPrice columns the MCP offer output is built from
export type OfferRow = DiscountFields & {
  id: number
  productName: string
  storeName: SHOPNAME
  cardRequired: boolean
  amount: string | null
  unit: string | null
  unitPrice: string | null
  category: string | null
  validFrom: Date
  validUntil: Date
  moreInfo: string | null
  localPrice: DecimalLike | null
  localOriginalPrice: DecimalLike | null
  localCurrency: string | null
  exchangeRate: DecimalLike | null
  translatedName: string | null
}

// Active = not expired yet (includes leaflets that start later), same rule as productController
export const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

/**
 * Discount in whole percent. Prefers price vs. originalPrice; falls back to the AI-extracted
 * `discountPercentage` text when it is a percentage ("-26%", "až 33 %") or a bare number
 * ("-26", "30"), so multi-buy offers like "1+1" or "2+1 zdarma" are not misread as 11 % / 21 %.
 */
export const discountOf = (p: DiscountFields): number | null => {
  const price = Number(p.price)
  const original = p.originalPrice != null ? Number(p.originalPrice) : null
  if (original && original > price) return Math.round((1 - price / original) * 100)

  const text = p.discountPercentage ?? ''
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*%/) ?? text.match(/^\s*-?\s*(\d+(?:[.,]\d+)?)\s*$/)
  if (!match?.[1]) return null
  const parsed = Math.round(parseFloat(match[1].replace(',', '.')))
  return parsed >= 0 && parsed <= 100 ? parsed : null
}

export const toDate = (d: Date) => d.toISOString().slice(0, 10)

// Compact offer shape for the MCP tools: saves tokens, keeps everything needed to compare offers
export const toMcpOffer = (p: OfferRow) => ({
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
  // Foreign-currency offers (BIEDRONKA_PL): price stays the EUR conversion, the shop charges localPrice
  ...(p.localPrice != null && { localPrice: Number(p.localPrice) }),
  ...(p.localOriginalPrice != null && { localOriginalPrice: Number(p.localOriginalPrice) }),
  ...(p.localCurrency && { localCurrency: p.localCurrency }),
  ...(p.exchangeRate != null && { exchangeRate: Number(p.exchangeRate) }),
  ...(p.translatedName && { translatedName: p.translatedName }),
})

export const buildWhere = (opts: {
  words?: string[]
  matchMode?: MatchMode
  store?: SHOPNAME
  categories?: string[]
  validOn?: string
}): ProductPriceWhereInput => {
  const where: ProductPriceWhereInput = { validUntil: { gte: startOfToday() } }

  // Every word must match (AND): "rum bacardi" finds "Bacardi Carta Blanca rum"
  if (opts.words && opts.words.length > 0) where.AND = searchNameWhere(opts.words, opts.matchMode ?? 'word')
  if (opts.store) where.storeName = opts.store
  if (opts.categories && opts.categories.length > 0) where.category = { in: opts.categories }
  if (opts.validOn) {
    where.validFrom = { lte: new Date(opts.validOn + 'T23:59:59') }
    where.validUntil = { gte: new Date(opts.validOn + 'T00:00:00') }
  }
  return where
}

/**
 * The same offer can be stored more than once (a leaflet processed repeatedly). Keeps the first
 * row per store + name + price + validity, so callers should pass rows in a stable order.
 */
export const dedupeOffers = <T extends RankFields>(rows: T[]): T[] => {
  const seen = new Set<string>()
  return rows.filter((r) => {
    // The leaflet name, not searchName: that also holds the AI translation, which can differ between hunts
    const name = normalizeTextSearch(r.productName)
    const key = [r.storeName, name, Number(r.price), r.validFrom.getTime(), r.validUntil.getTime()].join('|')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * Filters by minimum discount and sorts in memory. Discount and relevance are derived values
 * SQL cannot order by, so every matching offer is ranked here on minimal columns.
 */
export const rankProducts = <T extends RankFields>(
  rows: T[],
  sort: ProductSort,
  opts: { minDiscountPct?: number; words?: string[] } = {},
): T[] => {
  const { minDiscountPct, words = [] } = opts
  const scored = rows.map((row) => ({
    row,
    discount: discountOf(row) ?? -1,
    relevance: sort === 'relevance' ? relevanceScore(row.searchName, words) : 0,
  }))
  const filtered = minDiscountPct === undefined ? scored : scored.filter((x) => x.discount >= minDiscountPct)

  type Scored = (typeof scored)[number]
  const byPrice = (a: Scored, b: Scored) => Number(a.row.price) - Number(b.row.price)
  const compare: Record<ProductSort, (a: Scored, b: Scored) => number> = {
    relevance: (a, b) => b.relevance - a.relevance || byPrice(a, b),
    discount: (a, b) => b.discount - a.discount,
    price: byPrice,
    validUntil: (a, b) => a.row.validUntil.getTime() - b.row.validUntil.getTime(),
    leaflet: (a, b) => a.row.page - b.row.page,
  }
  // id as a tie-breaker keeps pagination stable between requests
  return filtered.sort((a, b) => compare[sort](a, b) || a.row.id - b.row.id).map((x) => x.row)
}

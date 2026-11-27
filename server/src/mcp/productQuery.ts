import { normalizeTextSearch } from '../utils/normalize'
import type { SHOPNAME } from '../../prisma/generated/prisma/enums'
import type { ProductPriceWhereInput } from '../../prisma/generated/prisma/models'

// Pure query helpers for the MCP tools: no database access, so they are unit-testable.

export type ProductSort = 'discount' | 'price' | 'validUntil' | 'leaflet'

// Prisma Decimal, or a plain number/string
type DecimalLike = number | string | { toString(): string }

export type DiscountFields = {
  price: DecimalLike
  originalPrice: DecimalLike | null
  discountPercentage: string | null
}

export type RankFields = DiscountFields & {
  id: number
  validUntil: Date
  page: number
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

export const buildWhere = (opts: {
  query?: string
  store?: SHOPNAME
  categories?: string[]
  validOn?: string
}): ProductPriceWhereInput => {
  const where: ProductPriceWhereInput = { validUntil: { gte: startOfToday() } }

  if (opts.query) {
    // Every word must be in the name (AND): "rum bacardi" finds "Bacardi Carta Blanca rum"
    const words = normalizeTextSearch(opts.query).split(' ').filter(Boolean)
    if (words.length > 0) {
      where.AND = words.map((w) => ({ searchName: { contains: w, mode: 'insensitive' as const } }))
    }
  }
  if (opts.store) where.storeName = opts.store
  if (opts.categories && opts.categories.length > 0) where.category = { in: opts.categories }
  if (opts.validOn) {
    where.validFrom = { lte: new Date(opts.validOn + 'T23:59:59') }
    where.validUntil = { gte: new Date(opts.validOn + 'T00:00:00') }
  }
  return where
}

/**
 * Filters by minimum discount and sorts. Used when the result depends on the derived discount,
 * which SQL cannot order by, so every matching offer is ranked in memory on minimal columns.
 */
export const rankProducts = <T extends RankFields>(rows: T[], sort: ProductSort, minDiscountPct?: number): T[] => {
  const withDiscount = rows.map((row) => ({ row, discount: discountOf(row) ?? -1 }))
  const filtered =
    minDiscountPct === undefined ? withDiscount : withDiscount.filter((x) => x.discount >= minDiscountPct)

  const compare: Record<ProductSort, (a: (typeof filtered)[number], b: (typeof filtered)[number]) => number> = {
    discount: (a, b) => b.discount - a.discount,
    price: (a, b) => Number(a.row.price) - Number(b.row.price),
    validUntil: (a, b) => a.row.validUntil.getTime() - b.row.validUntil.getTime(),
    leaflet: (a, b) => a.row.page - b.row.page,
  }
  // id as a tie-breaker keeps pagination stable between requests
  return filtered.sort((a, b) => compare[sort](a, b) || a.row.id - b.row.id).map((x) => x.row)
}

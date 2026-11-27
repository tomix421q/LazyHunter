import { describe, expect, test } from 'bun:test'
import { buildWhere, discountOf, rankProducts, type RankFields } from '@/mcp/productQuery'

const offer = (over: Partial<RankFields> & { id: number }): RankFields => ({
  price: 1,
  originalPrice: null,
  discountPercentage: null,
  validUntil: new Date('2026-12-01'),
  page: 1,
  ...over,
})

describe('discountOf', () => {
  test('computes the discount from price and original price', () => {
    expect(discountOf({ price: 0.75, originalPrice: 1, discountPercentage: null })).toBe(25)
  })

  test('accepts Decimal-like values', () => {
    expect(discountOf({ price: '7.99', originalPrice: '9.99', discountPercentage: null })).toBe(20)
  })

  test('prefers the price difference over the text', () => {
    expect(discountOf({ price: 0.5, originalPrice: 1, discountPercentage: '-10%' })).toBe(50)
  })

  test('falls back to a percentage in the text', () => {
    expect(discountOf({ price: 1, originalPrice: null, discountPercentage: '-26%' })).toBe(26)
    expect(discountOf({ price: 1, originalPrice: null, discountPercentage: 'až 33,5 %' })).toBe(34)
  })

  test('accepts a bare number from the AI', () => {
    expect(discountOf({ price: 1, originalPrice: null, discountPercentage: '30' })).toBe(30)
    expect(discountOf({ price: 1, originalPrice: null, discountPercentage: '-26' })).toBe(26)
  })

  test('ignores multi-buy offers without a percent sign', () => {
    expect(discountOf({ price: 1, originalPrice: null, discountPercentage: '1+1' })).toBeNull()
    expect(discountOf({ price: 1, originalPrice: null, discountPercentage: '2+1 zdarma' })).toBeNull()
  })

  test('ignores an original price that is not higher', () => {
    expect(discountOf({ price: 2, originalPrice: 1, discountPercentage: null })).toBeNull()
  })
})

describe('rankProducts', () => {
  const rows = [
    offer({ id: 1, price: 9, originalPrice: 10 }), // 10 %
    offer({ id: 2, price: 5, originalPrice: 10 }), // 50 %
    offer({ id: 3, price: 2 }), // unknown
    offer({ id: 4, price: 7, originalPrice: 10 }), // 30 %
  ]

  test('sorts by discount, unknown discounts last', () => {
    expect(rankProducts(rows, 'discount').map((r) => r.id)).toEqual([2, 4, 1, 3])
  })

  test('filters by minimum discount', () => {
    expect(rankProducts(rows, 'discount', 30).map((r) => r.id)).toEqual([2, 4])
  })

  test('combines the discount filter with another sort', () => {
    expect(rankProducts(rows, 'price', 30).map((r) => r.id)).toEqual([2, 4])
  })

  test('breaks ties by id so pagination is stable', () => {
    const tied = [offer({ id: 9, price: 1 }), offer({ id: 3, price: 1 })]
    expect(rankProducts(tied, 'price').map((r) => r.id)).toEqual([3, 9])
  })
})

describe('buildWhere', () => {
  test('requires every query word, normalized', () => {
    const where = buildWhere({ query: '  Rúm  Bacardi ' })
    expect(where.AND).toEqual([
      { searchName: { contains: 'rum', mode: 'insensitive' } },
      { searchName: { contains: 'bacardi', mode: 'insensitive' } },
    ])
  })

  test('keeps only active offers by default', () => {
    expect(buildWhere({}).validUntil).toHaveProperty('gte')
  })

  test('validOn limits to offers valid on that day', () => {
    const where = buildWhere({ validOn: '2026-12-01' })
    expect(where.validFrom).toEqual({ lte: new Date('2026-12-01T23:59:59') })
    expect(where.validUntil).toEqual({ gte: new Date('2026-12-01T00:00:00') })
  })
})

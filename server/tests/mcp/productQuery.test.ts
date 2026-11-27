import { describe, expect, test } from 'bun:test'
import { buildWhere, dedupeOffers, discountOf, rankProducts, type RankFields } from '@/mcp/productQuery'

const offer = (over: Partial<RankFields> & { id: number }): RankFields => ({
  storeName: 'LIDL',
  searchName: `produkt ${over.id}`,
  price: 1,
  originalPrice: null,
  discountPercentage: null,
  validFrom: new Date('2026-11-25'),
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
    expect(rankProducts(rows, 'discount', { minDiscountPct: 30 }).map((r) => r.id)).toEqual([2, 4])
  })

  test('combines the discount filter with another sort', () => {
    expect(rankProducts(rows, 'price', { minDiscountPct: 30 }).map((r) => r.id)).toEqual([2, 4])
  })

  test('breaks ties by id so pagination is stable', () => {
    const tied = [offer({ id: 9, price: 1 }), offer({ id: 3, price: 1 })]
    expect(rankProducts(tied, 'price').map((r) => r.id)).toEqual([3, 9])
  })

  test('sorts by relevance, then by price', () => {
    const named = [
      offer({ id: 1, searchName: 'krumple varne', price: 1 }),
      offer({ id: 2, searchName: 'rumova pralinka', price: 2 }),
      offer({ id: 3, searchName: 'rum timon 0,7 l', price: 30 }),
      offer({ id: 4, searchName: 'boscabana rum 37,5 %', price: 8 }),
    ]
    expect(rankProducts(named, 'relevance', { words: ['rum'] }).map((r) => r.id)).toEqual([4, 3, 2, 1])
  })
})

describe('dedupeOffers', () => {
  test('merges the same offer stored more than once, keeping the first', () => {
    const rows = [
      offer({ id: 1, searchName: 'berghoff panvica', price: 19.99, storeName: 'TESCO' }),
      offer({ id: 2, searchName: 'berghoff panvica', price: '19.99', storeName: 'TESCO' }),
      offer({ id: 3, searchName: 'berghoff panvica', price: 19.99, storeName: 'LIDL' }),
      offer({ id: 4, searchName: 'berghoff panvica', price: 17.99, storeName: 'TESCO' }),
    ]
    expect(dedupeOffers(rows).map((r) => r.id)).toEqual([1, 3, 4])
  })

  test('keeps offers from different leaflets', () => {
    const rows = [
      offer({ id: 1, searchName: 'maslo' }),
      offer({ id: 2, searchName: 'maslo', validFrom: new Date('2026-12-02'), validUntil: new Date('2026-12-08') }),
    ]
    expect(dedupeOffers(rows)).toHaveLength(2)
  })
})

describe('buildWhere', () => {
  test('requires every query word to start a word by default', () => {
    const where = buildWhere({ words: ['rum', 'bacardi'] })
    expect(where.AND).toHaveLength(2)
    expect(JSON.stringify(where.AND)).toContain('"startsWith":"rum"')
  })

  test('uses substring matching in the fallback mode', () => {
    const where = buildWhere({ words: ['rum'], matchMode: 'substring' })
    expect(where.AND).toEqual([{ searchName: { contains: 'rum', mode: 'insensitive' } }])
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

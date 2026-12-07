import { describe, expect, test } from 'bun:test'
import {
  buildWhere,
  dedupeOffers,
  discountOf,
  rankProducts,
  toMcpOffer,
  type OfferRow,
  type RankFields,
} from '@/mcp/productQuery'

const offer = (over: Partial<RankFields> & { id: number }): RankFields => ({
  storeName: 'LIDL',
  productName: `Produkt ${over.id}`,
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
      offer({ id: 1, productName: 'BergHOFF panvica', price: 19.99, storeName: 'TESCO' }),
      offer({ id: 2, productName: 'Berghoff  panvica', price: '19.99', storeName: 'TESCO' }),
      offer({ id: 3, productName: 'Berghoff panvica', price: 19.99, storeName: 'LIDL' }),
      offer({ id: 4, productName: 'Berghoff panvica', price: 17.99, storeName: 'TESCO' }),
    ]
    expect(dedupeOffers(rows).map((r) => r.id)).toEqual([1, 3, 4])
  })

  test('merges a repeated foreign offer even when the AI worded the translation differently', () => {
    const rows = [
      offer({ id: 1, productName: 'Masło Extra', searchName: 'maslo extra', storeName: 'BIEDRONKA_PL' }),
      offer({ id: 2, productName: 'Masło Extra', searchName: 'maslo extra maslo extra cerstve', storeName: 'BIEDRONKA_PL' }),
    ]
    expect(dedupeOffers(rows).map((r) => r.id)).toEqual([1])
  })

  test('keeps offers from different leaflets', () => {
    const rows = [
      offer({ id: 1, productName: 'Maslo' }),
      offer({ id: 2, productName: 'Maslo', validFrom: new Date('2026-12-02'), validUntil: new Date('2026-12-08') }),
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

describe('toMcpOffer', () => {
  const row = (over: Partial<OfferRow> = {}): OfferRow => ({
    id: 7,
    productName: 'Maslo 82 %',
    storeName: 'LIDL',
    price: '1.99',
    originalPrice: '2.49',
    discountPercentage: null,
    cardRequired: false,
    amount: '250',
    unit: 'g',
    unitPrice: '7,96 €/kg',
    category: 'MLIECNE_VYROBKY',
    validFrom: new Date('2026-12-07T00:00:00Z'),
    validUntil: new Date('2026-12-13T00:00:00Z'),
    moreInfo: null,
    localPrice: null,
    localOriginalPrice: null,
    localCurrency: null,
    exchangeRate: null,
    translatedName: null,
    ...over,
  })

  test('maps an EUR offer without local fields', () => {
    expect(toMcpOffer(row())).toEqual({
      id: 7,
      name: 'Maslo 82 %',
      store: 'LIDL',
      price: 1.99,
      originalPrice: 2.49,
      discountPct: 20,
      cardRequired: false,
      amount: '250 g',
      unitPrice: '7,96 €/kg',
      category: 'MLIECNE_VYROBKY',
      validFrom: '2026-12-07',
      validUntil: '2026-12-13',
      note: null,
    })
  })

  test('adds the local price, currency, rate and translation when filled', () => {
    const offer = toMcpOffer(
      row({
        productName: 'Masło Ekstra',
        storeName: 'BIEDRONKA_PL',
        price: '2.25',
        originalPrice: '2.92',
        localPrice: '9.99',
        localOriginalPrice: '12.99',
        localCurrency: 'PLN',
        exchangeRate: '4.4490',
        translatedName: 'Maslo extra',
      }),
    )
    expect(offer).toMatchObject({
      name: 'Masło Ekstra',
      price: 2.25,
      originalPrice: 2.92,
      localPrice: 9.99,
      localOriginalPrice: 12.99,
      localCurrency: 'PLN',
      exchangeRate: 4.449,
      translatedName: 'Maslo extra',
    })
  })

  test('omits only the local fields that are empty', () => {
    const offer = toMcpOffer(row({ localPrice: '9.99', localCurrency: 'PLN', exchangeRate: '4.449', translatedName: '' }))
    expect(offer).toMatchObject({ localPrice: 9.99, localCurrency: 'PLN', exchangeRate: 4.449 })
    expect(offer).not.toHaveProperty('localOriginalPrice')
    expect(offer).not.toHaveProperty('translatedName')
  })
})

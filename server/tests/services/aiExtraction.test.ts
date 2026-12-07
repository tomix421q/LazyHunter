import { describe, expect, test } from 'bun:test'
import { SHOPNAME } from '../../prisma/generated/prisma/enums'
import {
  aiResponseJsonSchema,
  buildShopPrompt,
  parseAiResponse,
  toAiProduct,
  type AiRawProduct,
  type LeafletPageContext,
} from '@/services/aiExtraction'

const ctx: LeafletPageContext = {
  storeName: SHOPNAME.BILLA,
  leafletId: '27305',
  page: 29,
  validFrom: new Date('2026-12-02'),
  validUntil: new Date('2026-12-08'),
}

const raw = (overrides: Partial<AiRawProduct> = {}): AiRawProduct => ({
  productName: ' Kit Kat Chunky ',
  translatedName: null,
  offerType: 'DISCOUNT',
  price: 0.69,
  originalPrice: 0.97,
  discountPercentage: '-29%',
  cardRequired: false,
  category: 'COKOLADY_CUKROVINKY_KEKSY',
  unit: '40-42 g',
  amount: null,
  unitPrice: null,
  moreInfo: 'Rôzne druhy',
  validFrom: null,
  validUntil: null,
  box_2d: [100, 200, 300, 400],
  ...overrides,
})

describe('toAiProduct', () => {
  test('fills fixed values from the leaflet and trims the name', () => {
    const product = toAiProduct(raw(), ctx)

    expect(product).toMatchObject({
      storeName: SHOPNAME.BILLA,
      leafletId: '27305',
      page: 29,
      productName: 'Kit Kat Chunky',
      searchName: 'kit kat chunky',
      price: 0.69,
      originalPrice: 0.97,
      isAction: true,
      validFrom: ctx.validFrom,
      validUntil: ctx.validUntil,
    })
  })

  test.each(['REGULAR', 'AD_OR_ILLUSTRATION'] as const)('drops %s items', (offerType) => {
    expect(toAiProduct(raw({ offerType }), ctx)).toBeNull()
  })

  test('keeps PROMO items without an original price', () => {
    const product = toAiProduct(raw({ offerType: 'PROMO', originalPrice: null, discountPercentage: null }), ctx)
    expect(product?.originalPrice).toBeNull()
    expect(product?.discountPercentage).toBeNull()
  })

  test('drops items without a usable price', () => {
    expect(toAiProduct(raw({ price: 0 }), ctx)).toBeNull()
    expect(toAiProduct(raw({ productName: '  ' }), ctx)).toBeNull()
  })

  test('computes the discount when the leaflet shows only the old price', () => {
    expect(toAiProduct(raw({ discountPercentage: null }), ctx)?.discountPercentage).toBe('-29%')
  })

  test('ignores an original price that is not higher than the price', () => {
    const product = toAiProduct(raw({ originalPrice: 0.69, discountPercentage: null }), ctx)
    expect(product?.originalPrice).toBeNull()
    expect(product?.discountPercentage).toBeNull()
  })

  test('drops the original price when it does not match the stated discount', () => {
    // Lidl: crossed 2.49, without card 1.89, Lidl Plus 1.79 -28%; the model paired 1.79 with 1.89
    const wrongPair = toAiProduct(raw({ price: 1.79, originalPrice: 1.89, discountPercentage: '-28%' }), ctx)
    expect(wrongPair?.originalPrice).toBeNull()
    expect(wrongPair?.discountPercentage).toBe('-28%')

    const rightPair = toAiProduct(raw({ price: 1.79, originalPrice: 2.49, discountPercentage: '-28%' }), ctx)
    expect(rightPair?.originalPrice).toBe(2.49)
  })

  test('uses the product own validity only when both dates are valid', () => {
    const own = toAiProduct(raw({ validFrom: '2026-12-05', validUntil: '2026-12-06' }), ctx)
    expect(own?.validFrom).toEqual(new Date('2026-12-05'))
    expect(own?.validUntil).toEqual(new Date('2026-12-06'))

    const broken = toAiProduct(raw({ validFrom: '5. 12.', validUntil: '2026-12-06' }), ctx)
    expect(broken?.validFrom).toEqual(ctx.validFrom)
    expect(broken?.validUntil).toEqual(ctx.validUntil)
  })

  test('keeps the Slovak translation of a foreign name, trimmed', () => {
    expect(toAiProduct(raw({ productName: 'Masło Ekstra', translatedName: ' Maslo extra ' }), ctx)).toMatchObject({
      productName: 'Masło Ekstra',
      translatedName: 'Maslo extra',
    })
    expect(toAiProduct(raw({ translatedName: '  ' }), ctx)?.translatedName).toBeNull()
    expect(toAiProduct(raw(), ctx)?.translatedName).toBeNull()
  })

  test('makes a foreign name searchable by its Slovak translation too', () => {
    expect(toAiProduct(raw({ productName: 'Ser Gouda', translatedName: 'Syr Gouda' }), ctx)?.searchName).toBe(
      'ser gouda syr gouda',
    )
  })

  test('converts leaflet prices to EUR and keeps the originals when the leaflet is in another currency', () => {
    const plnCtx: LeafletPageContext = { ...ctx, exchangeRate: { currency: 'PLN', rate: 4.43 } }
    const product = toAiProduct(raw({ price: 9.99, originalPrice: 14.99, discountPercentage: null }), plnCtx)

    expect(product).toMatchObject({
      price: 2.26,
      originalPrice: 3.38,
      localPrice: 9.99,
      localOriginalPrice: 14.99,
      localCurrency: 'PLN',
      exchangeRate: 4.43,
      discountPercentage: '-33%',
    })
    expect(toAiProduct(raw({ price: 9.99, originalPrice: null }), plnCtx)).toMatchObject({
      price: 2.26,
      originalPrice: null,
      localOriginalPrice: null,
    })
  })

  test('drops the original price when it rounds to the same EUR price', () => {
    const plnCtx: LeafletPageContext = { ...ctx, exchangeRate: { currency: 'PLN', rate: 4.43 } }
    expect(toAiProduct(raw({ price: 1.0, originalPrice: 1.02, discountPercentage: null }), plnCtx)).toMatchObject({
      price: 0.23,
      originalPrice: null,
      localOriginalPrice: 1.02,
    })
    expect(toAiProduct(raw({ price: 0.01, originalPrice: null }), plnCtx)).toBeNull()
  })

  test('leaves EUR leaflets without local prices', () => {
    expect(toAiProduct(raw(), ctx)).toMatchObject({
      price: 0.69,
      localPrice: null,
      localOriginalPrice: null,
      localCurrency: null,
      exchangeRate: null,
    })
  })

  test('drops an out-of-range crop box', () => {
    expect(toAiProduct(raw({ box_2d: [0, 0, 1200, 500] }), ctx)?.box_2d).toBeNull()
    expect(toAiProduct(raw({ box_2d: [1, 2, 3] }), ctx)?.box_2d).toBeNull()
  })
})

describe('parseAiResponse', () => {
  test('counts saved, skipped and invalid items', () => {
    const text = JSON.stringify([
      raw(),
      raw({ offerType: 'AD_OR_ILLUSTRATION' }),
      raw({ offerType: 'REGULAR' }),
      { productName: 'Bez ceny' },
      raw({ price: -1 }),
    ])
    const result = parseAiResponse(text, ctx)

    expect(result.products).toHaveLength(1)
    expect(result.skippedNotOffers).toBe(2)
    expect(result.invalid).toBe(2)
  })

  test('flags garbled diacritics but not real percentages', () => {
    const text = JSON.stringify([
      raw({ productName: 'Pampers premium care detsk% plienky' }),
      raw({ productName: 'Family maslo 82 %', moreInfo: '37,5% alkoholu' }),
      raw({ productName: 'Tesco cukor', moreInfo: 'S kup�nom' }),
      raw({ productName: 'Masło Ekstra', translatedName: 'Maslo extra tu%né' }),
    ])
    expect(parseAiResponse(text, ctx).garbled).toBe(3)
  })

  test('flags a NUL character, which Postgres cannot store', () => {
    const text = JSON.stringify([
      raw({ productName: 'Mas\u0000o Ekstra' }),
      raw({ productName: 'Ser żółty', moreInfo: 'Przy zakupie 2 szt\u0000' }),
      raw({ productName: 'Mleko 3,2 %' }),
    ])
    expect(parseAiResponse(text, ctx).garbled).toBe(2)
  })

  test('throws when the response is not an array', () => {
    expect(() => parseAiResponse('{"products": []}', ctx)).toThrow()
  })
})

describe('buildShopPrompt', () => {
  test('includes shop notes only for shops that have them', () => {
    const billa = buildShopPrompt({ storeName: SHOPNAME.BILLA, page: 29, fromStr: '2026-12-02', untilStr: '2026-12-08' })
    const coop = buildShopPrompt({ storeName: SHOPNAME.COOP, page: 1, fromStr: '2026-12-02', untilStr: '2026-12-08' })

    expect(billa).toContain('WhatsApp')
    expect(billa).toContain('strana 29')
    expect(coop).not.toContain('Špecifiká obchodu')
  })
})

test('response schema is an array of items without the $schema key', () => {
  expect(aiResponseJsonSchema).not.toHaveProperty('$schema')
  expect(aiResponseJsonSchema).toMatchObject({ type: 'array', items: { type: 'object' } })
})

import { describe, expect, test } from 'bun:test'
import { SHOPNAME } from '../../prisma/generated/prisma/enums'
import { listItemSnapshot } from '@/services/listItemSnapshot'

describe('listItemSnapshot', () => {
  test('keeps name, EUR price and shop so the list item survives the offer being deleted', () => {
    expect(
      listItemSnapshot({
        productName: 'Mlieko Rajo',
        price: '0.89',
        storeName: SHOPNAME.BILLA,
        localPrice: null,
        localCurrency: null,
      }),
    ).toEqual({
      savedName: 'Mlieko Rajo',
      savedPrice: '0.89',
      savedStore: SHOPNAME.BILLA,
      savedLocalPrice: null,
      savedLocalCurrency: null,
    })
  })

  test('also keeps the złoty price of a Polish offer', () => {
    expect(
      listItemSnapshot({
        productName: 'Masło Extra',
        price: '2.25',
        storeName: SHOPNAME.BIEDRONKA_PL,
        localPrice: '9.99',
        localCurrency: 'PLN',
      }),
    ).toMatchObject({ savedLocalPrice: '9.99', savedLocalCurrency: 'PLN' })
  })
})

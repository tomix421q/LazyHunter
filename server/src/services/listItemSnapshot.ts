import type { ProductPrice } from '../../prisma/generated/prisma/client'

type SnapshotSource = Pick<ProductPrice, 'productName' | 'storeName' | 'localCurrency'> & {
  price: ProductPrice['price'] | string
  localPrice: ProductPrice['localPrice'] | string
}

/**
 * The offer fields a shopping list item copies, so it survives the offer being deleted (cleanup, `onDelete: SetNull`).
 * Foreign-currency offers (BIEDRONKA_PL) also keep the price the shop charges.
 */
export const listItemSnapshot = (offer: SnapshotSource) => ({
  savedName: offer.productName,
  savedPrice: offer.price,
  savedStore: offer.storeName,
  savedLocalPrice: offer.localPrice,
  savedLocalCurrency: offer.localCurrency,
})

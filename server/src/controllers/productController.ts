import type { ProductPriceWhereInput } from '../../prisma/generated/prisma/models'
import { prisma } from '../db/db'
import { searchNameWhere, toSearchWords } from '../utils/search'
import type { RouteHandler } from '@hono/zod-openapi'
import type { getAvailableStoresRoute, getProductsRoute } from '../routes/productRoutes'
import { SHOPNAME } from '../../prisma/generated/prisma/enums'

type ProductsControllerType = {
  get_active_products: RouteHandler<typeof getProductsRoute>
  get_allAvailableShops: RouteHandler<typeof getAvailableStoresRoute>
}

export const productsController: ProductsControllerType = {
  get_active_products: async (c) => {
    try {
      const { page, limit, search, store, category } = c.req.valid('query')
      const skip = (page - 1) * limit
      const now = new Date()
      now.setHours(0, 0, 0, 0)
      const whereParam: ProductPriceWhereInput = {
        validUntil: {
          gte: now,
        },
      }
      if (category && category.length > 0) {
        whereParam.category = {
          in: category,
        }
      }
      if (store !== undefined) {
        whereParam.storeName = store
      }
      const words = search ? toSearchWords(search) : []
      if (words.length > 0) {
        // Match whole-word starts first ("rum" → "rum", "rumovy"); fall back to anywhere-in-the-name
        // only when that finds nothing, so a search never ends empty just because of the stricter mode
        const wordWhere: ProductPriceWhereInput = { ...whereParam, AND: searchNameWhere(words, 'word') }
        const hasWordMatch = await prisma.productPrice.findFirst({ where: wordWhere, select: { id: true } })
        whereParam.AND = searchNameWhere(words, hasWordMatch ? 'word' : 'substring')
      }

      //get database promise
      const [products, totalCount] = await Promise.all([
        prisma.productPrice.findMany({
          where: whereParam,
          skip: skip,
          take: limit,
          orderBy: {
            page: 'asc',
          },
        }),
        prisma.productPrice.count({ where: whereParam }),
      ])

      c.header('Cache-Control', 'public, max-age=3600, stale-while-revalidate=300')
      return c.json(
        {
          ok: true,
          data: products,
          meta: {
            total: totalCount,
            page,
            limit,
            totalPages: Math.ceil(totalCount / limit),
          },
        },
        200,
      )
    } catch (error: unknown) {
      return c.json(
        {
          ok: false,
          error: 'Chyba servera',
          details: error,
        },
        500,
      )
    }
  },
  get_allAvailableShops: async (c) => {
    try {
      const getAvailableShops = Object.values(SHOPNAME)
      return c.json(getAvailableShops, 200)
    } catch (error: unknown) {
      return c.json({ ok: false, error: 'Nepodarilo sa nacitat obchody' }, 500)
    }
  },
}

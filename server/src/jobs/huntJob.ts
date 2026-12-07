import pMap from 'p-map'
import { SHOPNAME } from '../../prisma/generated/prisma/enums'
import { prisma } from '../db/db'
import { aiService } from '../services/aiService'
import { getExchangeRate, type LeafletCurrency } from '../services/exchangeRate'
import { imageService } from '../services/imageService'
import { leafletSources, type Leaflet } from '../services/leafletSources'
import { AiProductSchema, type AiProduct } from '../schemas/huntJobSchema'
import { HUNTED_PAGES_THRESHOLD, selectPagesToHunt, shouldMarkLeafletHunted, type LeafletPage } from './leafletHuntProgress'

type LeafletHuntResult = {
  savedPages: number
  savedProducts: number
  validFrom: Date
  validUntil: Date
  /** Recorded in `LeafletsDate`; false = too many pages failed and the next hunt tries the leaflet again */
  markedHunted: boolean
}

/**
 * Trial hunt for checking a new shop or prompt on the local DB: only the first leaflet not hunted yet,
 * only its first `maxPages` pages, and the leaflet is not recorded as hunted (a full hunt still takes it).
 */
export type HuntTrial = {
  maxPages: number
  /** Standard Gemini tier instead of Flex, e.g. when Flex returns 503 (full price) */
  standardTier?: boolean
}

export async function runHuntJob(shopName: SHOPNAME, trial?: HuntTrial) {
  const source = leafletSources[shopName]
  if (!source) {
    console.log(`⏭️ Lov pre ${shopName} este nie je implementovany. Preskakujem.`)
    return
  }

  const sourceResult = await source.fetchLeaflets()
  if (!sourceResult.ok) {
    await prisma.errorNotifier.create({
      data: {
        shopName: shopName,
        errorType: 'CHEEERIO',
        message: `❌ Problem s fetchom stranky letaku pre obchod: ${shopName}`,
        moreInfo: sourceResult.error,
      },
    })
    console.log(`Problem s fetchom stranky letaku pre obchod: ${shopName}`)
    return
  }
  for (const warning of sourceResult.warnings ?? []) {
    await prisma.errorNotifier.create({
      data: {
        shopName: shopName,
        errorType: 'CHEEERIO',
        message: `⚠️ Upozornenie zo zdroja letaku pre ${shopName}`,
        moreInfo: warning,
      },
    })
    console.warn(`⚠️ [${shopName}] ${warning}`)
  }

  // Leaflets already hunted are matched by shop + dates
  const pendingLeaflets: Leaflet[] = []
  for (const leaflet of sourceResult.leaflets) {
    const existingLeaflet = await prisma.leafletsDate.findFirst({
      where: { shopName: shopName, validFrom: leaflet.validFrom, validUntil: leaflet.validUntil },
    })
    if (existingLeaflet) {
      console.log(`Letak pre ${shopName} (${formatLeafletDates(leaflet)}) uz mame. Preskakujem lov!`)
      continue
    }
    pendingLeaflets.push(leaflet)
  }
  if (pendingLeaflets.length === 0) return

  // Leaflets not in EUR: one rate for the whole hunt, before any paid Gemini call.
  // Only when there is something to hunt, so an ECB outage on a quiet night logs nothing.
  let exchangeRate: LeafletCurrency | undefined
  if (source.currency) {
    const rateResult = await getExchangeRate(source.currency)
    const problem = rateResult.ok ? rateResult.warning : rateResult.error
    if (problem) {
      await prisma.errorNotifier.create({
        data: {
          shopName: shopName,
          errorType: 'OTHER',
          message: rateResult.ok
            ? `⚠️ Kurz EUR/${source.currency} pre ${shopName}: pouzity posledny kurz z DB`
            : `❌ Kurz EUR/${source.currency} pre ${shopName} nie je dostupny, lov preskakujem`,
          moreInfo: problem,
        },
      })
      console.warn(`💱 [${shopName}] ${problem}`)
    }
    if (!rateResult.ok) return
    exchangeRate = { currency: source.currency, rate: rateResult.exchangeRate.rate }
  }

  const hunted: LeafletHuntResult[] = []
  for (const leaflet of pendingLeaflets) {
    const result = await huntLeaflet(shopName, leaflet, exchangeRate, trial)
    if (!result) continue
    hunted.push(result)
    if (trial) break
  }
  if (hunted.length === 0) return

  return {
    ok: true,
    savedPages: hunted.reduce((sum, r) => sum + r.savedPages, 0),
    savedProducts: hunted.reduce((sum, r) => sum + r.savedProducts, 0),
    leaflets: hunted.map(({ validFrom, validUntil, markedHunted }) => ({ validFrom, validUntil, markedHunted })),
  }
}

const formatLeafletDates = (leaflet: Leaflet) =>
  `${leaflet.validFrom.toISOString().split('T')[0]} - ${leaflet.validUntil.toISOString().split('T')[0]}`

/**
 * Hunts one leaflet not hunted yet. Pages with offers from an earlier, unfinished hunt are skipped;
 * the leaflet is recorded as hunted only when enough pages succeeded.
 */
async function huntLeaflet(
  shopName: SHOPNAME,
  leaflet: Leaflet,
  exchangeRate: LeafletCurrency | undefined,
  trial: HuntTrial | undefined,
): Promise<LeafletHuntResult | undefined> {
  let savedPages = 0
  let savedProducts = 0
  const leafletDates = formatLeafletDates(leaflet)

  if (leaflet.imagesUrl.length === 0) {
    await prisma.errorNotifier.create({
      data: {
        shopName: shopName,
        errorType: 'CHEEERIO',
        message: `❌ Cheerio nenaslo ziadne obrazky produktov pre ${shopName}`,
      },
    })
    console.log(`❌ Cheerio nenaslo ziadne obrazky produktov. Koncim job`)
    return
  }

  //
  // Fetch single page + OCR page with AI + ZOD validation this products + image crop single product.
  // Returns whether the page succeeded: downloaded and answered by AI (even with no offers) and saved.
  const processSinglePage = async ({ pageNumber, imgUrl }: LeafletPage): Promise<boolean> => {
    console.log(`Pripravujem stranu ${pageNumber} `)

    let pageBuffer: Buffer
    try {
      const response = await fetch(imgUrl, {
        tls: { rejectUnauthorized: false },
      } as any)
      if (!response.ok) throw new Error(`Chyba stahovanie stranky: ${response.status}`)
      const arrayBuffer = await response.arrayBuffer()
      pageBuffer = Buffer.from(arrayBuffer)
    } catch (err) {
      console.log(`Nepodarilo sa tiahnut stranu ${pageNumber}:`, err)
      return false
    }

    const MAX_RETRIES = 5
    let productsResult = null
    let isSuccess = false
    let lastError = null

    // Retry LOOP - take products from page with AI
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const { products, success, error } = await aiService.visionImageWithAi({
          imageBuffer: pageBuffer,
          storeName: shopName as SHOPNAME,
          leafletId: leaflet.leafletId,
          validFrom: leaflet.validFrom,
          validUntil: leaflet.validUntil,
          page: pageNumber,
          exchangeRate,
          standardTier: trial?.standardTier,
        })
        if (success) {
          productsResult = products
          isSuccess = true
          break
        } else {
          lastError = error
          console.warn(`Pokus ${attempt}/${MAX_RETRIES} pre stranu ${pageNumber}`)
        }
      } catch (err) {
        lastError = err
        console.warn(`Pokus ${attempt}/${MAX_RETRIES} pre stranu ${pageNumber}`)
      }
      if (attempt < MAX_RETRIES && !isSuccess) {
        const delay = attempt * 5000
        console.log(`Cakam ${delay / 1000} sekund pred dalsim pokusom pre stranu ${pageNumber} vyhodil vynimku!`)
        await new Promise((r) => setTimeout(r, delay))
      }
    }

    // --- IF google model crash after 3x ---
    if (!isSuccess || !productsResult) {
      await prisma.errorNotifier.create({
        data: {
          shopName,
          errorType: 'GOOGLEMODEL',
          message: `Problem s AI modelom na strane ${pageNumber} ani po ${MAX_RETRIES} pokusoch.`,
          moreInfo: `${lastError}`,
        },
      })
      console.error(`❌ Definitívne zlyhanie AI na strane ${pageNumber}`)
      return false
    }

    // IF google model success
    // Zod validation
    const validProductsToSave: AiProduct[] = []

    for (const itemProduct of productsResult) {
      const validate = AiProductSchema.safeParse(itemProduct)
      if (!validate.success) {
        await prisma.errorNotifier.create({
          data: {
            shopName: shopName,
            errorType: 'ZOD',
            message: `Zod chybna validacia pre produkt: ${itemProduct || 'N/A'}`,
            moreInfo: `${validate.error.message}`,
          },
        })
        console.log(`Product nepresiel Zod validaciou`, validate.error)
        continue
      }
      validProductsToSave.push(itemProduct)
    }

    //
    // DB Logic
    // A page without offers (ad, illustration) still succeeded; products that all failed Zod did not
    if (validProductsToSave.length === 0) return productsResult.length === 0
    const saveToDb = await aiService.saveToDb({ products: validProductsToSave })
    if (!saveToDb) return false
    savedPages += 1
    savedProducts += saveToDb.length

    //
    // Image crop - Paralel
    const cropPromises = saveToDb.map(async (product) => {
      const pictureProductLink = await imageService.cropProductImage({
        shopName: shopName,
        imageBuffer: pageBuffer,
        box2d: product.box_2d as number[],
        productName: product.storeName as SHOPNAME,
        productId: product.id.toString(),
      })
      if (pictureProductLink) {
        await prisma.productPrice.update({
          where: {
            id: product.id,
          },
          data: {
            linkToPhoto: pictureProductLink,
          },
        })
      }
    })

    await Promise.all(cropPromises)
    await new Promise((r) => setTimeout(r, 2000))
    console.log(`Strana ${pageNumber} spracovana`)
    return true
  }

  const totalPages = leaflet.imagesUrl.length
  const result = (markedHunted: boolean): LeafletHuntResult => ({
    savedPages,
    savedProducts,
    validFrom: leaflet.validFrom,
    validUntil: leaflet.validUntil,
    markedHunted,
  })

  if (trial) {
    const pages = selectPagesToHunt(leaflet.imagesUrl, []).slice(0, trial.maxPages)
    await pMap(pages, processSinglePage, { concurrency: 2 })
    console.log(`🧪 Skusobny lov ${shopName}: ${pages.length} z ${totalPages} stran, letak neoznacujem ako uloveny`)
    return result(false)
  }

  // Pages with offers from an earlier hunt that did not reach the threshold
  const pagesWithOffers = await prisma.productPrice.findMany({
    where: { storeName: shopName, leafletId: leaflet.leafletId },
    select: { page: true },
    distinct: ['page'],
  })
  const donePages = new Set(pagesWithOffers.map(({ page }) => page))
  const pages = selectPagesToHunt(leaflet.imagesUrl, donePages)
  if (donePages.size > 0) {
    console.log(`🔁 Letak ${shopName} (${leafletDates}): ${totalPages - pages.length} stran uz ma ponuky, lovim ${pages.length}`)
  }

  const pageResults = await pMap(pages, processSinglePage, { concurrency: 2 })
  const failedPages = pageResults.filter((success) => !success).length
  // Skipped pages already have offers, so they count as successful
  const successfulPages = totalPages - failedPages
  const markedHunted = shouldMarkLeafletHunted({ successfulPages, totalPages })

  if (markedHunted) {
    await prisma.leafletsDate.create({
      data: {
        shopName: shopName,
        validFrom: leaflet.validFrom,
        validUntil: leaflet.validUntil,
      },
    })
    console.log(`✅ Hotovo!, pre ${shopName} (${leafletDates}). Uspesnych stran ${successfulPages}/${totalPages}`)
  } else {
    await prisma.errorNotifier.create({
      data: {
        shopName: shopName,
        errorType: 'OTHER',
        message: `❌ Letak ${shopName} (${leafletDates}) neoznaceny ako uloveny: zlyhalo ${failedPages} z ${totalPages} stran`,
        moreInfo: `Uspesnych stran ${successfulPages}/${totalPages} (z toho ${totalPages - pages.length} s ponukami z predosleho lovu), prah ${HUNTED_PAGES_THRESHOLD * 100} %. Dalsi lov (nocny alebo hunt:once) skusi zvysne strany znova.`,
      },
    })
    console.warn(`⚠️ Letak ${shopName} (${leafletDates}): uspesnych stran ${successfulPages}/${totalPages}, neoznacujem ho ako uloveny`)
  }
  return result(markedHunted)
}

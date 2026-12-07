import { GoogleGenAI, ServiceTier } from '@google/genai'

import { prisma } from '../db/db'
import { type AiVisionInput, type AiVisionResult } from '../types/types'
import { SHOPNAME } from '../../prisma/generated/prisma/enums'
import { buildSearchName } from '../utils/search'
import type { AiProduct } from '../schemas/huntJobSchema'
import { aiResponseJsonSchema, buildShopPrompt, parseAiResponse } from './aiExtraction'

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, apiVersion: 'v1alpha' })

const toIsoDay = (date: Date) => date.toISOString().split('T')[0]!

export const aiService = {
  visionImageWithAi: async ({
    imageBuffer,
    storeName,
    validFrom,
    validUntil,
    page,
    leafletId,
    exchangeRate,
    standardTier,
  }: AiVisionInput): Promise<AiVisionResult> => {
    try {
      const base64Image = imageBuffer.toString('base64')
      const prompt = buildShopPrompt({
        storeName,
        page,
        fromStr: toIsoDay(validFrom),
        untilStr: toIsoDay(validUntil),
      })

      const result = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          prompt,
          {
            inlineData: {
              data: base64Image,
              mimeType: 'image/jpeg',
            },
          },
        ],
        config: {
          // Also sent to Google as the request deadline; Flex queues requests, so a busy page often
          // needs more than a minute and a short deadline ends in 504 DEADLINE_EXCEEDED
          httpOptions: { timeout: 180_000 },
          responseMimeType: 'application/json',
          responseJsonSchema: aiResponseJsonSchema,
          // Flex is about half the price; standard only for trial hunts when Flex is overloaded
          serviceTier: standardTier ? ServiceTier.STANDARD : ServiceTier.FLEX,
        },
      })

      const responseText = result.text
      if (!responseText) throw new Error('Nedostali sme textovú odpoveď z API')

      const { products, skippedNotOffers, invalid, garbled } = parseAiResponse(responseText, {
        storeName,
        leafletId,
        page,
        validFrom,
        validUntil,
        exchangeRate,
      })
      if (garbled > 0) {
        // Corrupted diacritics would break search; fail the page so the hunt retries it
        return { products: [], success: false, error: `Poskodeny text v ${garbled} produktoch (diakritika)` }
      }
      if (skippedNotOffers > 0 || invalid > 0) {
        console.log(`Strana ${page}: ${products.length} akcii, ${skippedNotOffers} reklam/beznych cien, ${invalid} neplatnych`)
      }

      return { products, success: true }
    } catch (error: any) {
      const isOverloaded =
        error.status === 503 || error.status === 429 || error.message?.includes('503') || error.message?.includes('429')
      if (isOverloaded) {
        return {
          products: [],
          success: false,
          // Keep Google's message: a 503 can also mean an unavailable tier or model, not just load
          error: `Model nestíha (Chyba ${error.status}). Skús to o chvíľu. ${String(error.message ?? '').slice(0, 500)}`,
        }
      }
      console.error('❌ Chyba v aiService:', error)
      return { products: [], success: false, error: error.message || 'Neznama chyba pri analyze obrazu' }
    }
  },
  saveToDb: async ({ products }: { products: AiProduct[] }) => {
    if (products.length === 0) return
    const leaflet = products[0]!.leafletId + '-' + products[0]!.storeName
    // console.log(products)
    try {
      const dataToSave = products.map((p) => ({
        ...p,
        searchName: buildSearchName(p.productName, p.translatedName),
        box_2d: p.box_2d || undefined,
      }))

      const result = await prisma.productPrice.createManyAndReturn({
        data: dataToSave,
      })
      return result
    } catch (error) {
      await prisma.errorNotifier.create({
        data: {
          shopName: products[0]!.storeName as SHOPNAME,
          errorType: 'DBWRITE',
          moreInfo: `${error}`,
          message: `Problem pri ukladani do db ${leaflet}`,
        },
      })
      console.error(`❌ Chyba pri ukladani do db ${leaflet}:`, error)
    }
  },
}

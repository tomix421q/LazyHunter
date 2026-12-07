import { SHOPNAME } from '../../prisma/generated/prisma/enums'
import type { AiProduct } from '../schemas/huntJobSchema'
import type { LeafletPageContext } from '../services/aiExtraction'

export type ApiResponse<T = null> =
  | {
      ok: true
      data: T
      meta?: PaginationMeta
    }
  | {
      ok: false
      error: string
      details?: any
    }

export type DateContext = {
  validFrom: Date | null
  validUntil: Date | null
}

export type AiVisionInput = LeafletPageContext & {
  imageBuffer: Buffer
  /** Standard Gemini tier instead of Flex (trial hunts only) */
  standardTier?: boolean
}

export type AiVisionResult = {
  products: AiProduct[]
  success: boolean
  error?: Error | string
}

export type PaginationMeta = {
  total: number
  page: number
  limit: number
  totalPages: number
}

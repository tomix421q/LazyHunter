import type { ProductPriceWhereInput } from '../../prisma/generated/prisma/models'
import { normalizeTextSearch } from './normalize'

// Product name search shared by the website (productController) and the MCP connector.
// `searchName` is stored normalized (lowercase, no diacritics, single spaces), see normalizeTextSearch.

/**
 * - `word`: every query word must start a word in the name ("rum" finds "rum", "rumovy", not "krumple")
 * - `substring`: every query word may be anywhere in the name; the fallback when `word` finds nothing
 */
export type MatchMode = 'word' | 'substring'

// Characters that can precede a word inside a normalized name ("coca-cola", "rum/whisky", "(0,7 l)")
const WORD_SEPARATORS = [' ', '-', '/', '(', ',', '.', '+', '"']
const TOKEN_SPLIT = /[\s\-/(),.+"]+/

const insensitive = 'insensitive' as const

/**
 * Value stored in `searchName`: the normalized name, followed by the normalized translation when it differs,
 * so a Slovak query also finds a Polish name ("syr" → "Ser Gouda").
 */
export const buildSearchName = (name: string, translation: string | null | undefined): string => {
  const normalizedName = normalizeTextSearch(name)
  const normalizedTranslation = normalizeTextSearch(translation ?? '')
  if (!normalizedTranslation || normalizedTranslation === normalizedName) return normalizedName
  return `${normalizedName} ${normalizedTranslation}`
}

export const toSearchWords = (query: string): string[] => normalizeTextSearch(query).split(' ').filter(Boolean)

/** One condition per word; combine them with AND. */
export const searchNameWhere = (words: string[], mode: MatchMode): ProductPriceWhereInput[] =>
  words.map((w) =>
    mode === 'substring'
      ? { searchName: { contains: w, mode: insensitive } }
      : {
          OR: [
            { searchName: { startsWith: w, mode: insensitive } },
            ...WORD_SEPARATORS.map((s) => ({ searchName: { contains: s + w, mode: insensitive } })),
          ],
        },
  )

/**
 * How well a name matches the query: per word 3 = whole word, 2 = start of a word, 1 = anywhere.
 * "rum" scores "Rum Timon" above "Rumova pralinka" above "Krumple".
 */
export const relevanceScore = (searchName: string, words: string[]): number => {
  const name = searchName.toLowerCase()
  const tokens = name.split(TOKEN_SPLIT).filter(Boolean)
  return words.reduce((score, w) => {
    if (tokens.includes(w)) return score + 3
    if (tokens.some((t) => t.startsWith(w))) return score + 2
    return name.includes(w) ? score + 1 : score
  }, 0)
}

import * as cheerio from 'cheerio'
import { z } from 'zod'
import type { Leaflet, LeafletSource, LeafletSourceResult } from './types'

const SITE_URL = 'https://www.gazetkipromocyjne.net'
const SITE_ORIGIN = new URL(SITE_URL).origin
export const MAX_PAGES_PER_LEAFLET = 120

// Only the main grocery leaflets; each has ~90 pages and every page is a paid Gemini call
export const ALLOWED_BIEDRONKA_LEAFLETS = ['Codziennie niskie ceny od poniedziałku', 'Codziennie niskie ceny od czwartku']

// `data-items` mixes page images with ad slides (`{ html }`), only items with `src` are pages
const DataItemsSchema = z.array(z.object({ src: z.string().optional() }))

const DATE_RANGE = /(\d{2}\/\d{2}\/\d{4})\s*[–-]\s*(\d{2}\/\d{2}\/\d{4})/

const normalizeTitle = (title: string) => title.trim().replace(/\s+/g, ' ').toLowerCase()

/** `DD/MM/YYYY` → Date at UTC midnight (same as akcneletaky's ISO dates). */
function parseDayMonthYear(value: string | undefined): Date | undefined {
  const match = value?.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (!match) return
  const [, day, month, year] = match
  const date = new Date(`${year}-${month}-${day}`)
  return Number.isNaN(date.getTime()) ? undefined : date
}

/**
 * Parses a shop page on gazetkipromocyjne.net: current leaflets whose type is in `allowedTitles`.
 * A broken card is skipped with a warning; no usable leaflet at all is an error.
 */
export function parseGazetkiHtml(html: string, allowedTitles: string[]): LeafletSourceResult {
  const $ = cheerio.load(html)
  const allowed = new Set(allowedTitles.map(normalizeTitle))
  const leaflets: Leaflet[] = []
  const warnings: string[] = []

  const cards = $('.gp-current-list .gp-leaflet-card')
  if (cards.length === 0) {
    return { ok: false, error: '❌ Nenasiel som aktualne letaky (.gp-current-list), zmena struktury stranky?' }
  }

  cards.each((_, element) => {
    const card = $(element)
    const ariaLabel = card.find('button').attr('aria-label') ?? ''
    const title = card.find('.gp-leaflet-type').text().trim() || ariaLabel.split(',').at(-1)?.trim() || ''
    if (!allowed.has(normalizeTitle(title))) return

    const labelDates = ariaLabel.match(DATE_RANGE)
    const validFrom = parseDayMonthYear(card.find('.gp-timeline__start').text()) ?? parseDayMonthYear(labelDates?.[1])
    const validUntil = parseDayMonthYear(card.find('.gp-timeline__end').text()) ?? parseDayMonthYear(labelDates?.[2])
    if (!validFrom || !validUntil) {
      warnings.push(`Letak "${title}": neviem vyparsovat datumy (${ariaLabel})`)
      return
    }

    let pageSrcs: string[]
    try {
      const items = DataItemsSchema.parse(JSON.parse(card.attr('data-items') ?? ''))
      pageSrcs = items.flatMap((item) => (item.src ? [item.src] : []))
    } catch {
      warnings.push(`Letak "${title}" (${ariaLabel}): neviem precitat data-items`)
      return
    }

    const leafletId = pageSrcs[0]?.match(/\/pdf\/cache\/([^/]+)\//)?.[1]
    if (!leafletId) {
      warnings.push(`Letak "${title}" (${ariaLabel}): bez stran alebo bez ID v ceste /pdf/cache/<id>/`)
      return
    }

    if (pageSrcs.length > MAX_PAGES_PER_LEAFLET) {
      warnings.push(`Letak "${title}" ma ${pageSrcs.length} stran, orezavam na ${MAX_PAGES_PER_LEAFLET}`)
      pageSrcs = pageSrcs.slice(0, MAX_PAGES_PER_LEAFLET)
    }

    // Page URLs come from third-party HTML: the hunt downloads only images from the site itself
    const imagesUrl = pageSrcs.map((src) => new URL(src, SITE_URL))
    if (imagesUrl.some((url) => url.origin !== SITE_ORIGIN)) {
      warnings.push(`Letak "${title}" (${ariaLabel}): strana mimo ${SITE_ORIGIN}, preskakujem letak`)
      return
    }

    leaflets.push({
      leafletId,
      validFrom,
      validUntil,
      imagesUrl: imagesUrl.map((url) => url.href),
    })
  })

  if (leaflets.length === 0) {
    const details = warnings.length > 0 ? `: ${warnings.join('; ')}` : ''
    return { ok: false, error: `❌ Ziadny povoleny aktualny letak${details}` }
  }
  return { ok: true, leaflets, warnings }
}

/** Source for a shop page on gazetkipromocyjne.net, e.g. `gazetkiSource('biedronka', ALLOWED_BIEDRONKA_LEAFLETS)`. */
export function gazetkiSource(shopSlug: string, allowedTitles: string[]): LeafletSource {
  const pageUrl = `${SITE_URL}/${shopSlug}/`

  return {
    // Polish site: every leaflet is priced in złoty
    currency: 'PLN',
    fetchLeaflets: async () => {
      try {
        const response = await fetch(pageUrl)
        if (!response.ok) return { ok: false, error: `❌ ${pageUrl} vratil ${response.status}` }
        return parseGazetkiHtml(await response.text(), allowedTitles)
      } catch (error) {
        console.error('🙉 Chyba pri fetchovani letaku', error)
        return { ok: false, error: String(error) }
      }
    },
  }
}

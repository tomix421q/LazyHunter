import * as cheerio from 'cheerio'
import type { LeafletSource, LeafletSourceResult } from './types'

const FALLBACK_PAGE_COUNT = 10

/**
 * Parses a shop page from akcneletaky.sk. Only the first leaflet on the page is taken.
 * Page images are built as `${imgBaseUrl}${leafletId}/strana${n}.jpg`.
 */
export function parseAkcneletakyHtml(html: string, imgBaseUrl: string): LeafletSourceResult {
  const $ = cheerio.load(html)

  const href = $('a[href*="/letaksh/"]').first().attr('href')
  if (!href) {
    return { ok: false, error: '❌ Nenasiel som odkaz na letak (nejaka zmena url?)' }
  }
  const leafletId = href.match(/\/letaksh\/(\d+)\//)?.[1]
  if (!leafletId) {
    return { ok: false, error: `❌ Neviem vyparsovat ID z linku: ${href}` }
  }

  const pagesMatch = html.match(/viewSmall\s*\(\s*\d+\s*,\s*(\d+)/)?.[1]
  const totalPages = pagesMatch ? parseInt(pagesMatch, 10) : FALLBACK_PAGE_COUNT
  const imagesUrl = Array.from({ length: totalPages }, (_, i) => `${imgBaseUrl}${leafletId}/strana${i + 1}.jpg`)

  const datetime = $('time[itemprop="validFrom validThrough"]').first().attr('datetime')
  const [fromStr, untilStr] = datetime?.split('/') ?? []
  if (!fromStr || !untilStr) {
    return { ok: false, error: '❌ Chyba pri parsovani datumu letaku' }
  }

  return {
    ok: true,
    leaflets: [{ leafletId, validFrom: new Date(fromStr), validUntil: new Date(untilStr), imagesUrl }],
  }
}

/** Source for a shop on `<slug>.akcneletaky.sk`, e.g. `akcneletakySource('lidl')`. */
export function akcneletakySource(slug: string): LeafletSource {
  const pageUrl = `https://${slug}.akcneletaky.sk/`
  const imgBaseUrl = `https://img.akcneletaky.sk/${slug}/letak`

  return {
    fetchLeaflets: async () => {
      try {
        const response = await fetch(pageUrl)
        const html = await response.text()
        return parseAkcneletakyHtml(html, imgBaseUrl)
      } catch (error) {
        console.error('🙉 Chyba pri fetchovani letaku', error)
        return { ok: false, error: String(error) }
      }
    },
  }
}

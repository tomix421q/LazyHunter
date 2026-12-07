import { describe, expect, test } from 'bun:test'
import {
  ALLOWED_BIEDRONKA_LEAFLETS,
  MAX_PAGES_PER_LEAFLET,
  parseGazetkiHtml,
} from '@/services/leafletSources/gazetkipromocyjne'

const html = await Bun.file(new URL('../../fixtures/gazetkipromocyjne-biedronka.html', import.meta.url)).text()
const PAGE = 'https://www.gazetkipromocyjne.net/wp-content/uploads/pdf/cache'

const parse = (source: string) => {
  const result = parseGazetkiHtml(source, ALLOWED_BIEDRONKA_LEAFLETS)
  if (!result.ok) throw new Error(result.error)
  return result
}

describe('parseGazetkiHtml', () => {
  test('takes only allowed leaflets from the current list, not from the archive', () => {
    const { leaflets, warnings } = parse(html)

    expect(leaflets.map((l) => l.leafletId)).toEqual(['4__6b1596a7d9fb8', '4__6b10888bf0343'])
    expect(warnings).toEqual([])
  })

  test('parses DD/MM/YYYY dates', () => {
    const [monday, thursday] = parse(html).leaflets

    expect(monday?.validFrom).toEqual(new Date('2026-12-07'))
    expect(monday?.validUntil).toEqual(new Date('2026-12-13'))
    expect(thursday?.validFrom).toEqual(new Date('2026-12-03'))
    expect(thursday?.validUntil).toEqual(new Date('2026-12-09'))
  })

  test('builds absolute page URLs and skips ad slides', () => {
    const [monday] = parse(html).leaflets

    expect(monday?.imagesUrl).toEqual([
      `${PAGE}/4__6b1596a7d9fb8/1.jpg`,
      `${PAGE}/4__6b1596a7d9fb8/2.jpg`,
      `${PAGE}/4__6b1596a7d9fb8/3.jpg`,
    ])
  })

  test('falls back to aria-label for type and dates', () => {
    const withoutSpans = html
      .replace(/<span class="gp-leaflet-type"[^>]*>[^<]*<\/span>/g, '')
      .replace(/<span class="gp-timeline__(start|end)">[^<]*<\/span>/g, '')
    const [monday] = parse(withoutSpans).leaflets

    expect(monday?.leafletId).toBe('4__6b1596a7d9fb8')
    expect(monday?.validFrom).toEqual(new Date('2026-12-07'))
    expect(monday?.validUntil).toEqual(new Date('2026-12-13'))
  })

  test(`trims a leaflet over ${MAX_PAGES_PER_LEAFLET} pages and warns`, () => {
    const pages = Array.from({ length: MAX_PAGES_PER_LEAFLET + 5 }, (_, i) => ({ src: `/wp-content/uploads/pdf/cache/4__big/${i + 1}.jpg` }))
    const bigItems = JSON.stringify(pages).replaceAll('"', '&quot;')
    const source = html.replace(/data-items="[^"]*4__6b10888bf0343[^"]*"/, `data-items="${bigItems}"`)
    const { leaflets, warnings } = parse(source)

    expect(leaflets[1]?.imagesUrl).toHaveLength(MAX_PAGES_PER_LEAFLET)
    expect(warnings).toHaveLength(1)
  })

  test('skips a broken card with a warning and keeps the rest', () => {
    const source = html.replace(/data-items="[^"]*4__6b10888bf0343[^"]*"/, 'data-items="not json"')
    const { leaflets, warnings } = parse(source)

    expect(leaflets.map((l) => l.leafletId)).toEqual(['4__6b1596a7d9fb8'])
    expect(warnings).toHaveLength(1)
  })

  test('skips a leaflet with a page outside the site', () => {
    const source = html.replace(
      '\\/wp-content\\/uploads\\/pdf\\/cache\\/4__6b10888bf0343\\/2.jpg',
      'https:\\/\\/example.com\\/4__6b10888bf0343\\/2.jpg',
    )
    const { leaflets, warnings } = parse(source)

    expect(leaflets.map((l) => l.leafletId)).toEqual(['4__6b1596a7d9fb8'])
    expect(warnings).toEqual([expect.stringContaining('strana mimo')])
  })

  test('fails when no allowed leaflet is current', () => {
    const result = parseGazetkiHtml(html, ['Biedronka Home'])
    expect(result.ok).toBe(false)
  })

  test('fails when the page structure changed', () => {
    const result = parseGazetkiHtml(html.replace('gp-current-list', 'other-list'), ALLOWED_BIEDRONKA_LEAFLETS)
    expect(result.ok).toBe(false)
  })
})

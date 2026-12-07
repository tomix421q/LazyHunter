import { describe, expect, test } from 'bun:test'
import { parseAkcneletakyHtml } from '@/services/leafletSources/akcneletaky'

const IMG_BASE = 'https://img.akcneletaky.sk/lidl/letak'
const lidlHtml = await Bun.file(new URL('../../fixtures/akcneletaky-lidl.html', import.meta.url)).text()

describe('parseAkcneletakyHtml', () => {
  test('takes the first leaflet with its id, dates and page images', () => {
    const result = parseAkcneletakyHtml(lidlHtml, IMG_BASE)
    if (!result.ok) throw new Error(result.error)

    expect(result.leaflets).toHaveLength(1)
    const [leaflet] = result.leaflets
    expect(leaflet?.leafletId).toBe('27359')
    expect(leaflet?.validFrom).toEqual(new Date('2026-12-07'))
    expect(leaflet?.validUntil).toEqual(new Date('2026-12-13'))
    expect(leaflet?.imagesUrl).toHaveLength(107)
    expect(leaflet?.imagesUrl[0]).toBe(`${IMG_BASE}27359/strana1.jpg`)
    expect(leaflet?.imagesUrl[106]).toBe(`${IMG_BASE}27359/strana107.jpg`)
  })

  test('falls back to 10 pages when the page count is missing', () => {
    const result = parseAkcneletakyHtml(lidlHtml.replaceAll('viewSmall', 'noop'), IMG_BASE)
    if (!result.ok) throw new Error(result.error)

    expect(result.leaflets[0]?.imagesUrl).toHaveLength(10)
  })

  test('fails when there is no leaflet link', () => {
    const result = parseAkcneletakyHtml(lidlHtml.replaceAll('/letaksh/', '/other/'), IMG_BASE)
    expect(result.ok).toBe(false)
  })

  test('fails when the leaflet link has no id', () => {
    const html = '<a href="https://lidl.akcneletaky.sk/letaksh/abc/1/">x</a>'
    expect(parseAkcneletakyHtml(html, IMG_BASE).ok).toBe(false)
  })

  test('fails when validity dates are missing', () => {
    const result = parseAkcneletakyHtml(lidlHtml.replaceAll('2026-12-07/2026-12-13', '2026-12-07'), IMG_BASE)
    expect(result.ok).toBe(false)
  })
})

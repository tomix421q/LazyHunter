import { describe, expect, test } from 'bun:test'
import { convertToEur, parseEcbRate, resolveExchangeRate } from '@/services/exchangeRate'

const xml = await Bun.file(new URL('../fixtures/ecb-eurofxref-daily.xml', import.meta.url)).text()

describe('parseEcbRate', () => {
  test('reads the PLN rate and its date from the ECB daily XML', () => {
    expect(parseEcbRate(xml, 'PLN')).toEqual({ rate: 4.43, date: new Date('2026-12-07') })
  })

  test('returns nothing when the currency is missing or the format changed', () => {
    expect(parseEcbRate(xml.replace("currency='PLN'", "currency='XXX'"), 'PLN')).toBeUndefined()
    expect(parseEcbRate('<html><body>Maintenance</body></html>', 'PLN')).toBeUndefined()
  })
})

describe('convertToEur', () => {
  test('divides by the rate and rounds to cents', () => {
    expect(convertToEur(9.99, 4.449)).toBe(2.25)
    expect(convertToEur(4.43, 4.43)).toBe(1)
    expect(convertToEur(0.05, 4.43)).toBe(0.01)
  })
})

describe('resolveExchangeRate', () => {
  const ecbRate = { rate: 4.43, date: new Date('2026-12-07') }
  const storedRate = { rate: 4.449, date: new Date('2026-12-04') }
  const ecbDown = async () => {
    throw new Error('ECB returned 503')
  }

  test('uses the ECB rate when ECB answers', async () => {
    const result = await resolveExchangeRate({ fetchLatest: async () => ecbRate, findLastStored: async () => storedRate })
    expect(result).toEqual({ ok: true, exchangeRate: ecbRate })
  })

  test('falls back to the last stored rate with a warning when ECB is down', async () => {
    const result = await resolveExchangeRate({ fetchLatest: ecbDown, findLastStored: async () => storedRate })
    if (!result.ok) throw new Error(result.error)
    expect(result.exchangeRate).toEqual(storedRate)
    expect(result.warning).toContain('ECB returned 503')
  })

  test('fails when ECB is down and no rate was ever stored', async () => {
    const result = await resolveExchangeRate({ fetchLatest: ecbDown, findLastStored: async () => undefined })
    expect(result.ok).toBe(false)
  })

  test('fails instead of throwing when ECB is down and the DB lookup throws', async () => {
    const dbDown = async () => {
      throw new Error('connection refused')
    }
    const result = await resolveExchangeRate({ fetchLatest: ecbDown, findLastStored: dbDown })
    if (result.ok) throw new Error('expected a failure')
    expect(result.error).toContain('connection refused')
  })
})

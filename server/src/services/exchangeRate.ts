import * as cheerio from 'cheerio'
import { prisma } from '../db/db'

const ECB_DAILY_URL = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml'
const ECB_TIMEOUT_MS = 15_000

/** Currencies of foreign shops; stored in `ProductPrice.localCurrency`. */
export const LOCAL_CURRENCIES = ['PLN'] as const
export type LocalCurrency = (typeof LOCAL_CURRENCIES)[number]

/** A leaflet priced in a foreign currency and the rate (units for 1 EUR) the hunt converts it with. */
export type LeafletCurrency = { currency: LocalCurrency; rate: number }

/**
 * `rate`: units of the foreign currency for 1 EUR.
 * `date`: ECB publication day, or for a stored fallback the day it was saved with an offer.
 */
export type ExchangeRate = { rate: number; date: Date }

export type ExchangeRateResult =
  /** `warning`: ECB failed and the last stored rate is used instead; the caller logs it to ErrorNotifier */
  | { ok: true; exchangeRate: ExchangeRate; warning?: string }
  | { ok: false; error: string }

type ExchangeRateDeps = {
  /** Current rate from ECB; throws when it is unavailable */
  fetchLatest: () => Promise<ExchangeRate>
  /** Last rate saved with an offer, if any */
  findLastStored: () => Promise<ExchangeRate | undefined>
}

/** ECB rate, or the last stored one when ECB is unavailable. */
export async function resolveExchangeRate({ fetchLatest, findLastStored }: ExchangeRateDeps): Promise<ExchangeRateResult> {
  try {
    return { ok: true, exchangeRate: await fetchLatest() }
  } catch (ecbError) {
    let stored: ExchangeRate | undefined
    try {
      stored = await findLastStored()
    } catch (dbError) {
      return { ok: false, error: `Kurz z ECB nie je dostupny (${ecbError}) a citanie z DB zlyhalo: ${dbError}` }
    }
    if (!stored) return { ok: false, error: `Kurz z ECB nie je dostupny a v DB ziadny nie je: ${ecbError}` }
    return { ok: true, exchangeRate: stored, warning: `Kurz z ECB nie je dostupny, pouzivam posledny z DB: ${ecbError}` }
  }
}

/**
 * Rate of `currency` for 1 EUR for this hunt (ECB, else the last one stored with an offer).
 * The caller logs `warning` / `error` to ErrorNotifier; on failure it must not hunt that shop.
 */
export async function getExchangeRate(currency: LocalCurrency): Promise<ExchangeRateResult> {
  return resolveExchangeRate({
    fetchLatest: async () => {
      const response = await fetch(ECB_DAILY_URL, { signal: AbortSignal.timeout(ECB_TIMEOUT_MS) })
      if (!response.ok) throw new Error(`${ECB_DAILY_URL} vratil ${response.status}`)
      const rate = parseEcbRate(await response.text(), currency)
      if (!rate) throw new Error(`V XML z ECB chyba kurz ${currency}, zmena formatu?`)
      return rate
    },
    findLastStored: async () => {
      const last = await prisma.productPrice.findFirst({
        where: { localCurrency: currency, exchangeRate: { not: null } },
        orderBy: { createdAt: 'desc' },
        select: { exchangeRate: true, createdAt: true },
      })
      if (!last?.exchangeRate) return
      return { rate: last.exchangeRate.toNumber(), date: last.createdAt }
    },
  })
}

/** Reads one currency's rate from the ECB daily reference rates XML (`eurofxref-daily.xml`). */
export function parseEcbRate(xml: string, currency: LocalCurrency): ExchangeRate | undefined {
  const $ = cheerio.load(xml, { xml: true })
  const rate = Number($(`Cube[currency="${currency}"]`).attr('rate'))
  const date = new Date($('Cube[time]').attr('time') ?? '')
  if (!Number.isFinite(rate) || rate <= 0 || Number.isNaN(date.getTime())) return
  return { rate, date }
}

/** Foreign amount → EUR rounded to cents; `rate` is units of the foreign currency for 1 EUR. */
export function convertToEur(amount: number, rate: number): number {
  return Math.round((amount / rate) * 100) / 100
}

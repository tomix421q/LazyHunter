import { z } from 'zod'
import { Category, SHOPNAME } from '../../prisma/generated/prisma/enums'
import type { AiProduct } from '../schemas/huntJobSchema'
import { buildSearchName } from '../utils/search'
import { convertToEur, type LeafletCurrency } from './exchangeRate'

/** Offer kinds the model classifies every item into; only real deals are saved. */
export const OFFER_TYPES = ['DISCOUNT', 'PROMO', 'REGULAR', 'AD_OR_ILLUSTRATION'] as const
export type OfferType = (typeof OFFER_TYPES)[number]
const SAVED_OFFER_TYPES: ReadonlySet<OfferType> = new Set(['DISCOUNT', 'PROMO'])

/**
 * One item as Gemini returns it. Also sent to Gemini as `responseJsonSchema`, so keep it to plain
 * types, enums and descriptions; value checks live in `toAiProduct`.
 */
export const AiRawProductSchema = z.object({
  productName: z.string().describe('Názov z letáku vrátane značky, bez hmotnosti a objemu'),
  translatedName: z.string().nullable().describe('Slovenský preklad productName, len ak leták nie je po slovensky; inak null'),
  offerType: z.enum(OFFER_TYPES),
  price: z.number().describe('Cena za kus alebo balenie v akcii, v mene letáku'),
  originalPrice: z.number().nullable().describe('Preškrtnutá cena alebo "bežná cena", nikdy cena bez karty; inak null'),
  discountPercentage: z.string().nullable().describe('Zľava z letáku v tvare "-26%", inak null'),
  cardRequired: z.boolean(),
  category: z.enum(Category),
  unit: z.string().nullable().describe('Hmotnosť, objem alebo rozmer, napr. "250 g", "1,5 l"'),
  amount: z.string().nullable().describe('Počet kusov v balení, napr. "6 ks"'),
  unitPrice: z.string().nullable().describe('Jednotková cena z letáku, napr. "3,48 €/l"'),
  moreInfo: z.string().nullable().describe('Podmienky a obmedzenia, napr. "Pri kúpe 2 ks", "Rôzne druhy"'),
  validFrom: z.string().nullable().describe('YYYY-MM-DD, len ak má produkt vlastný dátum'),
  validUntil: z.string().nullable().describe('YYYY-MM-DD, len ak má produkt vlastný dátum'),
  box_2d: z.array(z.number()).nullable().describe('[ymin, xmin, ymax, xmax] v rozsahu 0-1000'),
})
export type AiRawProduct = z.infer<typeof AiRawProductSchema>

/** JSON schema of the whole response (array of items) for Gemini's `responseJsonSchema`. */
export const aiResponseJsonSchema = (() => {
  const { $schema, ...schema } = z.toJSONSchema(z.array(AiRawProductSchema))
  return schema
})()

/** Shop specifics for the prompt: loyalty programmes and recurring non-offer pages. */
export const STORE_NOTES: Record<SHOPNAME, string | null> = {
  [SHOPNAME.LIDL]: 'Ceny s aplikáciou Lidl Plus majú cardRequired = true.',
  [SHOPNAME.TESCO]: 'Ceny s Clubcard majú cardRequired = true.',
  [SHOPNAME.KAUFLAND]: 'Ceny s Kaufland Card majú cardRequired = true.',
  [SHOPNAME.BILLA]:
    'Posledná strana letáku býva reklama na WhatsApp skupinu alebo aplikáciu s ukážkami produktov na obrázku mobilu a letáku. Všetky tieto produkty sú AD_OR_ILLUSTRATION.',
  [SHOPNAME.COOP]: null,
  [SHOPNAME.BIEDRONKA]: null,
  [SHOPNAME.BIEDRONKA_PL]: `Leták je poľský a ceny sú v PLN (zł); price a originalPrice vráť v PLN tak, ako sú v letáku.
productName nechaj po poľsky presne ako v letáku (podľa neho sa produkt hľadá v obchode), translatedName je jeho slovenský preklad (napr. "Masło Ekstra" → "Maslo extra").
Ceny "z kartą Moja Biedronka" a ceny v aplikácii Moja Biedronka majú cardRequired = true.
Podmienky ako "przy zakupie 2 szt.", "2+1 gratis" alebo "drugi -50%" zapíš do moreInfo po slovensky ("Pri kúpe 2 ks", "2+1 zdarma", "Druhý o 50 % lacnejší"); aj ostatné texty v moreInfo píš po slovensky.
Sumy v moreInfo a unitPrice píš v zł, nikdy v € (napr. "Bez karty 7,99 zł", "19,98 zł/kg").`,
}

export function buildShopPrompt({
  storeName,
  page,
  fromStr,
  untilStr,
}: {
  storeName: SHOPNAME
  page: number
  fromStr: string
  untilStr: string
}): string {
  const storeNote = STORE_NOTES[storeName]
  return `Na obrázku je strana ${page} akciového letáku obchodu ${storeName}, platného od ${fromStr} do ${untilStr}.
Vráť JSON pole položiek podľa schémy. Jedna položka = jeden produkt s vlastnou cenovkou na tejto strane.

offerType (zaraď každý produkt, ktorý na strane vidíš):
- DISCOUNT: akcia s preškrtnutou cenou alebo uvedenou zľavou v %.
- PROMO: cena označená ako akcia bez starej ceny.
- REGULAR: bežná cena bez akcie (napr. "stále nízka cena", "nová cena", nový produkt v sortimente).
- AD_OR_ILLUSTRATION: produkt je súčasťou reklamy alebo ilustrácie, aj keď pri ňom vidíš cenu a %:
  na obrázku letáku, mobilu, tabletu či obrazovky; v reklame na aplikáciu, WhatsApp, newsletter, vernostný program alebo súťaž;
  v recepte; na fotke bez vlastnej cenovky. Ak celá strana propaguje niečo iné než tovar, všetky jej produkty sú AD_OR_ILLUSTRATION.

Nevracaj vôbec: plošné zľavy bez konkrétneho produktu a ceny (napr. "-25 % na celý sortiment"), kupóny, služby, záhlavia a texty.

Polia:
- productName: názov ako v letáku vrátane značky (napr. "Rajo Maslo"), bez hmotnosti a objemu, tie patria do unit.
- translatedName: slovenský preklad productName, len ak leták nie je po slovensky; inak null.
- Jeden produkt = jedna položka, aj keď má viac cien (bez karty, s kartou, s kupónom v aplikácii). Nevracaj ten istý produkt dvakrát.
- price: najnižšia cena, ktorú zákazník zaplatí za 1 kus alebo balenie v akcii, ako číslo (1.29).
  - Ak je najnižšia cena podmienená vernostnou kartou, aplikáciou alebo kupónom v aplikácii: cardRequired = true a ostatné ceny stručne do moreInfo (napr. "Bez karty 1,89 €").
  - Cena pri kúpe viacerých kusov ("pri kúpe 2 ks", "2+1 zdarma", "druhý za polovicu"): price = cena za kus pri splnení podmienky, ak je uvedená, inak uvedená cena; podmienku zapíš do moreInfo.
- originalPrice: len preškrtnutá cena alebo cena označená ako "bežná cena". Cenu bez karty sem nikdy nedávaj. Inak null.
- discountPercentage: zľava presne ako v letáku pri cene, ktorú si dal do price ("-26%"); ak nie je uvedená, null.
- cardRequired: true, ak je cena podmienená vernostnou kartou alebo aplikáciou obchodu, inak false.
- category: presne jedna hodnota zo schémy; ak nevieš, OSTATNE.
- unit, amount, unitPrice: ako v letáku, inak null.
- moreInfo: krátko obmedzenia a podmienky ("Max. 6 ks na osobu", "Rôzne druhy", "Platí len v sobotu"), inak null.
- validFrom, validUntil: len ak má produkt na strane vlastnú platnosť (napr. "od štvrtka 10. 12."), vo formáte YYYY-MM-DD. Inak null.
- box_2d: [ymin, xmin, ymax, xmax] v rozsahu 0-1000 tesne okolo fotky produktu, bez cenovky a textu okolo.
${storeNote ? `\nŠpecifiká obchodu ${storeName}: ${storeNote}\n` : ''}`
}

export type LeafletPageContext = {
  storeName: SHOPNAME
  leafletId: string
  page: number
  validFrom: Date
  validUntil: Date
  /** Set when the leaflet is not in EUR: AI prices are in `currency` and get converted */
  exchangeRate?: LeafletCurrency
}

const parseIsoDay = (value: string | null): Date | undefined => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date
}

const roundPrice = (value: number) => Math.round(value * 100) / 100
const discountPct = (price: number, originalPrice: number) => Math.round((1 - price / originalPrice) * 100)
// Leaflets round percentages their own way; a bigger gap means mismatched prices
const DISCOUNT_TOLERANCE_PCT = 2

/**
 * Turns one validated Gemini item into a product to save, or `null` when it is not a real deal
 * (ad, illustration, regular price) or its price is unusable.
 */
export function toAiProduct(raw: AiRawProduct, ctx: LeafletPageContext): AiProduct | null {
  if (!SAVED_OFFER_TYPES.has(raw.offerType)) return null
  const productName = raw.productName.trim()
  if (!productName || !Number.isFinite(raw.price) || raw.price <= 0) return null

  const price = roundPrice(raw.price)
  const statedDiscount = raw.discountPercentage?.trim() || null
  let originalPrice =
    raw.originalPrice !== null && Number.isFinite(raw.originalPrice) && raw.originalPrice > price
      ? roundPrice(raw.originalPrice)
      : null
  // A stated discount that does not match the two prices means the model paired the wrong prices
  // (e.g. card price vs. price without card); keep the leaflet's % and drop the price pair
  const statedPct = Number(statedDiscount?.match(/(\d+(?:[.,]\d+)?)\s*%/)?.[1]?.replace(',', '.'))
  if (originalPrice && Number.isFinite(statedPct) && Math.abs(discountPct(price, originalPrice) - statedPct) > DISCOUNT_TOLERANCE_PCT) {
    originalPrice = null
  }
  const discountPercentage = statedDiscount || (originalPrice ? `-${discountPct(price, originalPrice)}%` : null)

  const ownFrom = parseIsoDay(raw.validFrom)
  const ownUntil = parseIsoDay(raw.validUntil)
  const hasOwnDates = ownFrom && ownUntil && ownFrom <= ownUntil

  const box = raw.box_2d
  const box_2d = box && box.length === 4 && box.every((n) => Number.isFinite(n) && n >= 0 && n <= 1000) ? box : null

  // Prices are stored in EUR so sorting, lists and MCP work unchanged; the leaflet's own prices stay alongside
  const localRate = ctx.exchangeRate
  const toEur = (value: number) => (localRate ? convertToEur(value, localRate.rate) : value)
  const eurPrice = toEur(price)
  if (eurPrice <= 0) return null
  const eurOriginal = originalPrice ? toEur(originalPrice) : null

  const translatedName = raw.translatedName?.trim() || null

  return {
    storeName: ctx.storeName,
    leafletId: ctx.leafletId,
    page: ctx.page,
    productName,
    translatedName,
    searchName: buildSearchName(productName, translatedName),
    price: eurPrice,
    // Cheap items can round to the same EUR price; a "discount" of 0 € would be misleading
    originalPrice: eurOriginal && eurOriginal > eurPrice ? eurOriginal : null,
    localPrice: localRate ? price : null,
    localOriginalPrice: localRate ? originalPrice : null,
    localCurrency: localRate?.currency ?? null,
    exchangeRate: localRate?.rate ?? null,
    discountPercentage,
    isAction: true,
    category: raw.category,
    cardRequired: raw.cardRequired,
    unit: raw.unit?.trim() || null,
    amount: raw.amount?.trim() || null,
    unitPrice: raw.unitPrice?.trim() || null,
    moreInfo: raw.moreInfo?.trim() || null,
    validFrom: hasOwnDates ? ownFrom : ctx.validFrom,
    validUntil: hasOwnDates ? ownUntil : ctx.validUntil,
    box_2d,
    linkToPhoto: null,
  }
}

// The model sometimes garbles diacritics ("kup%nom", "detsk%"): a letter right before %, U+FFFD,
// or a NUL character, which Postgres also refuses to store (the whole page write would fail).
// Legit percentages follow a digit ("82 %", "37,5%").
const GARBLED_TEXT = /\p{L}%|�|\u0000/u

/** True when a product's texts look like corrupted model output; the page should be retried. */
export function hasGarbledText(product: AiProduct): boolean {
  return [
    product.productName,
    product.translatedName,
    product.discountPercentage,
    product.unit,
    product.amount,
    product.unitPrice,
    product.moreInfo,
  ].some(
    (text) => !!text && GARBLED_TEXT.test(text),
  )
}

export type ParsedAiResponse = {
  products: AiProduct[]
  /** Items dropped as ads, illustrations or regular prices */
  skippedNotOffers: number
  /** Items that did not match the schema or had an unusable price */
  invalid: number
  /** Saved-to-be items whose text looks corrupted; a page with any should be retried */
  garbled: number
}

/** Parses Gemini's JSON text for one leaflet page. Throws only when the text is not a JSON array. */
export function parseAiResponse(responseText: string, ctx: LeafletPageContext): ParsedAiResponse {
  const json: unknown = JSON.parse(responseText)
  if (!Array.isArray(json)) throw new Error('AI nevratilo JSON pole')

  const result: ParsedAiResponse = { products: [], skippedNotOffers: 0, invalid: 0, garbled: 0 }
  for (const item of json) {
    const parsed = AiRawProductSchema.safeParse(item)
    if (!parsed.success) {
      result.invalid += 1
      continue
    }
    if (!SAVED_OFFER_TYPES.has(parsed.data.offerType)) {
      result.skippedNotOffers += 1
      continue
    }
    const product = toAiProduct(parsed.data, ctx)
    if (!product) result.invalid += 1
    else {
      if (hasGarbledText(product)) result.garbled += 1
      result.products.push(product)
    }
  }
  return result
}

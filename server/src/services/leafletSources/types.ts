import type { LocalCurrency } from '../exchangeRate'

export type Leaflet = {
  leafletId: string
  validFrom: Date
  validUntil: Date
  imagesUrl: string[]
}

export type LeafletSourceResult =
  /** `warnings`: problems that did not stop the hunt (skipped card, trimmed pages); logged to ErrorNotifier */
  | { ok: true; leaflets: Leaflet[]; warnings?: string[] }
  | { ok: false; error: string }

/** Where a shop's current leaflets come from. */
export type LeafletSource = {
  fetchLeaflets: () => Promise<LeafletSourceResult>
  /** Currency of the leaflet prices; omitted means EUR. The hunt converts other currencies to EUR. */
  currency?: LocalCurrency
}

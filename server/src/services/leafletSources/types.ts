export type Leaflet = {
  leafletId: string
  validFrom: Date
  validUntil: Date
  imagesUrl: string[]
}

export type LeafletSourceResult = { ok: true; leaflets: Leaflet[] } | { ok: false; error: string }

/** Where a shop's current leaflets come from. */
export type LeafletSource = {
  fetchLeaflets: () => Promise<LeafletSourceResult>
}

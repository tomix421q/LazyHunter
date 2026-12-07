/**
 * Share of a leaflet's pages that must succeed before the leaflet is recorded as hunted (`LeafletsDate`).
 * Below it the next hunt tries the leaflet again.
 */
export const HUNTED_PAGES_THRESHOLD = 0.8

export type LeafletPage = { pageNumber: number; imgUrl: string }

/**
 * Pages of a leaflet still to hunt: pages with offers from an earlier, unfinished hunt are skipped,
 * so a repeat hunt neither duplicates offers nor pays Gemini again for them. Page numbers start at 1.
 */
export function selectPagesToHunt(imagesUrl: string[], pagesWithOffers: Iterable<number>): LeafletPage[] {
  const done = new Set(pagesWithOffers)
  return imagesUrl
    .map((imgUrl, index) => ({ pageNumber: index + 1, imgUrl }))
    .filter((page) => !done.has(page.pageNumber))
}

/**
 * Successful page = AI returned a valid answer for it (even with no offers, e.g. an ad page)
 * or it already has offers in the DB from an earlier hunt.
 */
export function shouldMarkLeafletHunted({ successfulPages, totalPages }: { successfulPages: number; totalPages: number }) {
  if (totalPages === 0) return false
  return successfulPages / totalPages >= HUNTED_PAGES_THRESHOLD
}

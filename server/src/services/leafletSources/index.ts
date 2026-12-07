import { SHOPNAME } from '../../../prisma/generated/prisma/enums'
import { akcneletakySource } from './akcneletaky'
import type { LeafletSource } from './types'

/** Leaflet source per shop; `null` means the hunt skips that shop for now. */
export const leafletSources: Record<SHOPNAME, LeafletSource | null> = {
  [SHOPNAME.LIDL]: akcneletakySource('lidl'),
  [SHOPNAME.BILLA]: akcneletakySource('billa'),
  [SHOPNAME.BIEDRONKA]: akcneletakySource('biedronka'),
  [SHOPNAME.COOP]: akcneletakySource('coop'),
  [SHOPNAME.KAUFLAND]: akcneletakySource('kaufland'),
  [SHOPNAME.TESCO]: akcneletakySource('tesco'),
  // Source is ready (gazetkiSource('biedronka', ALLOWED_BIEDRONKA_LEAFLETS)); wire it with PLN conversion and the prompt (ticket 05),
  // otherwise the hunt would pay for ~180 pages and store PLN prices as EUR
  [SHOPNAME.BIEDRONKA_PL]: null,
}

export type { Leaflet, LeafletSource, LeafletSourceResult } from './types'

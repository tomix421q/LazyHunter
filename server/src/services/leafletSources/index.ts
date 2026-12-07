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
  // Leaflet source and PLN conversion are not wired yet
  [SHOPNAME.BIEDRONKA_PL]: null,
}

export type { Leaflet, LeafletSource, LeafletSourceResult } from './types'

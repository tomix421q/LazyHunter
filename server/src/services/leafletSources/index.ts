import { SHOPNAME } from '../../../prisma/generated/prisma/enums'
import { akcneletakySource } from './akcneletaky'
import { ALLOWED_BIEDRONKA_LEAFLETS, gazetkiSource } from './gazetkipromocyjne'
import type { LeafletSource } from './types'

/** Leaflet source per shop; `null` means the hunt skips that shop for now. */
export const leafletSources: Record<SHOPNAME, LeafletSource | null> = {
  [SHOPNAME.LIDL]: akcneletakySource('lidl'),
  [SHOPNAME.BILLA]: akcneletakySource('billa'),
  [SHOPNAME.BIEDRONKA]: akcneletakySource('biedronka'),
  [SHOPNAME.COOP]: akcneletakySource('coop'),
  [SHOPNAME.KAUFLAND]: akcneletakySource('kaufland'),
  [SHOPNAME.TESCO]: akcneletakySource('tesco'),
  [SHOPNAME.BIEDRONKA_PL]: gazetkiSource('biedronka', ALLOWED_BIEDRONKA_LEAFLETS),
}

export type { Leaflet, LeafletSource, LeafletSourceResult } from './types'

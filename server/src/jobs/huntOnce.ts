/**
 * Full hunt of one shop right now, e.g. after a deploy: `bun run hunt:once <SHOPNAME>`.
 * Same as the nightly hunt for that shop: Flex tier, every current leaflet, already hunted leaflets are skipped
 * (so a repeat run costs nothing). In production run it in the Coolify terminal of the `server` container.
 * Paid Gemini calls and DB writes; do not run it around 03:00, when the nightly hunt runs.
 */
import { SHOPNAME } from '../../prisma/generated/prisma/enums'
import { prisma } from '../db/db'
import { runHuntJob } from './huntJob'

const shopArg = process.argv[2]
const shop = Object.values(SHOPNAME).find((value) => value === shopArg)

if (!shop) {
  console.error(`Pouzitie: bun run hunt:once <${Object.values(SHOPNAME).join('|')}>`)
  process.exit(1)
}

const dbHost = URL.parse(process.env.DATABASE_URL ?? '')?.hostname
console.log(`🛒 Rucny lov ${shop} (DB: ${dbHost})`)
try {
  const result = await runHuntJob(shop)
  console.log('Vysledok:', result ?? 'nic nove na lov (letaky uz mame alebo zlyhal zdroj, pozri ErrorNotifier)')
} finally {
  await prisma.$disconnect()
}

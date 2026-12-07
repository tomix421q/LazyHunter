/**
 * Trial hunt on the local DB: `bun run hunt:trial <SHOPNAME> [maxPages=3] [--standard]`.
 * Paid Gemini calls (one per page) and DB writes: run only after agreeing on it.
 * `--standard` uses the full-price standard tier instead of Flex (when Flex returns 503).
 */
import { SHOPNAME } from '../../prisma/generated/prisma/enums'
import { prisma } from '../db/db'
import { runHuntJob } from './huntJob'

const args = process.argv.slice(2)
const standardTier = args.includes('--standard')
const [shopArg, pagesArg = '3'] = args.filter((arg) => !arg.startsWith('--'))
const shop = Object.values(SHOPNAME).find((value) => value === shopArg)
const maxPages = Number(pagesArg)

if (!shop || !Number.isInteger(maxPages) || maxPages < 1) {
  console.error(`Pouzitie: bun run hunt:trial <${Object.values(SHOPNAME).join('|')}> [pocet stran] [--standard]`)
  process.exit(1)
}

const dbHost = URL.parse(process.env.DATABASE_URL ?? '')?.hostname
if (dbHost !== 'localhost' && dbHost !== '127.0.0.1') {
  console.error(`❌ Skusobny lov bezi len proti lokalnej DB, DATABASE_URL mieri na "${dbHost}"`)
  process.exit(1)
}

console.log(`🧪 Skusobny lov ${shop}: prvy neuloveny letak, ${maxPages} stran, tier ${standardTier ? 'standard' : 'flex'}`)
const result = await runHuntJob(shop, { maxPages, standardTier })
console.log('Vysledok:', result ?? 'nic sa neulovilo')
await prisma.$disconnect()

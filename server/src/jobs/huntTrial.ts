/**
 * Trial hunt on the local DB: `bun run hunt:trial <SHOPNAME> [maxPages=3]`.
 * Paid Gemini calls (one per page) and DB writes: run only after agreeing on it.
 */
import { SHOPNAME } from '../../prisma/generated/prisma/enums'
import { prisma } from '../db/db'
import { runHuntJob } from './huntJob'

const [shopArg, pagesArg = '3'] = process.argv.slice(2)
const shop = Object.values(SHOPNAME).find((value) => value === shopArg)
const maxPages = Number(pagesArg)

if (!shop || !Number.isInteger(maxPages) || maxPages < 1) {
  console.error(`Pouzitie: bun run hunt:trial <${Object.values(SHOPNAME).join('|')}> [pocet stran]`)
  process.exit(1)
}

const dbHost = URL.parse(process.env.DATABASE_URL ?? '')?.hostname
if (dbHost !== 'localhost' && dbHost !== '127.0.0.1') {
  console.error(`❌ Skusobny lov bezi len proti lokalnej DB, DATABASE_URL mieri na "${dbHost}"`)
  process.exit(1)
}

console.log(`🧪 Skusobny lov ${shop}: prvy neuloveny letak, ${maxPages} stran`)
const result = await runHuntJob(shop, { maxPages })
console.log('Vysledok:', result ?? 'nic sa neulovilo')
await prisma.$disconnect()

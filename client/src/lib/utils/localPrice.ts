// Offers from shops outside the eurozone (BIEDRONKA_PL): `price` is the EUR conversion made at hunt time,
// the shop charges `localPrice` in `localCurrency`.

const CURRENCY_SYMBOL: Record<string, string> = { PLN: 'zł' };

const money = new Intl.NumberFormat('sk-SK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "9,99 zł", or null for an offer priced in EUR. */
export function formatLocalPrice({
	localPrice,
	localCurrency
}: {
	localPrice: string | number | null;
	localCurrency: string | null;
}): string | null {
	if (localPrice == null || !localCurrency) return null;
	return `${money.format(Number(localPrice))} ${CURRENCY_SYMBOL[localCurrency] ?? localCurrency}`;
}

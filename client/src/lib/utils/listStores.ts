// Shopping list grouped by shop, so a shopper in one shop sees only what to buy there.
import type { StoreName } from '$lib/utils/stores';

/** The fields of a list item (a snapshot of the offer) this module reads. */
export type ListItemStore = { savedStore: StoreName };

/** The fields of a list item the total reads; `savedPrice` is a Decimal, sent as a string. */
export type ListItemPrice = { savedPrice: string | number; savedLocalCurrency: string | null };

/**
 * A list item as `/api/list/all` returns it, narrowed to what the list page reads itself
 * (the API schema does not type the lists yet).
 */
export type UserListItem =ListItemStore & ListItemPrice & { id: string };

export type StoreCount = { store: StoreName; count: number };

/** Shops that have items in the list, the one with the most items first. */
export function storeCounts(items: readonly ListItemStore[]): StoreCount[] {
	const counts = new Map<StoreName, number>();
	for (const { savedStore } of items) counts.set(savedStore, (counts.get(savedStore) ?? 0) + 1);
	return [...counts].map(([store, count]) => ({ store, count })).sort((a, b) => b.count - a.count);
}

/** Items from the chosen shop, or all items when no shop is chosen. */
export function filterByStore<T extends ListItemStore>(items: readonly T[], store: StoreName | null): T[] {
	return store ? items.filter((item) => item.savedStore === store) : [...items];
}

const money = new Intl.NumberFormat('sk-SK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "5,77 €"; "≈ 5,77 €" when a price is a conversion from another currency (złoty). */
export function formatListTotal(items: readonly ListItemPrice[]): string {
	// sum whole cents, so float rounding cannot shift the total
	const cents = items.reduce((sum, item) => sum + Math.round(Number(item.savedPrice) * 100), 0);
	const approximate = items.some((item) => item.savedLocalCurrency);
	return `${approximate ? '≈ ' : ''}${money.format(cents / 100)} €`;
}

/**
 * The shop chosen in `?store=`, or null for the whole list: also when the shop is unknown
 * or its last item was removed, so the filter never shows an empty list.
 */
export function parseStoreFilter(value: string | null, storesInList: readonly StoreName[]): StoreName | null {
	return storesInList.find((store) => store === value) ?? null;
}

import { describe, expect, test } from 'bun:test';
import { filterByStore, formatListTotal, parseStoreFilter, storeCounts } from '$lib/utils/listStores';

describe('storeCounts', () => {
	test('lists only shops present in the list, the fullest first', () => {
		const items = [
			{ savedStore: 'LIDL' },
			{ savedStore: 'BIEDRONKA_PL' },
			{ savedStore: 'LIDL' },
			{ savedStore: 'BIEDRONKA_PL' },
			{ savedStore: 'BIEDRONKA_PL' },
			{ savedStore: 'BILLA' }
		] as const;

		expect(storeCounts(items)).toEqual([
			{ store: 'BIEDRONKA_PL', count: 3 },
			{ store: 'LIDL', count: 2 },
			{ store: 'BILLA', count: 1 }
		]);
	});
});

describe('parseStoreFilter', () => {
	const inList = ['BIEDRONKA_PL', 'LIDL'] as const;

	test('keeps a shop that has items in the list', () => {
		expect(parseStoreFilter('BIEDRONKA_PL', inList)).toBe('BIEDRONKA_PL');
	});

	test('shows the whole list without a filter, for an unknown shop or one with no items left', () => {
		expect(parseStoreFilter(null, inList)).toBeNull();
		expect(parseStoreFilter('ALDI', inList)).toBeNull();
		expect(parseStoreFilter('BILLA', inList)).toBeNull();
	});
});

describe('filterByStore', () => {
	const items = [
		{ id: 'a', savedStore: 'LIDL' },
		{ id: 'b', savedStore: 'BIEDRONKA_PL' },
		{ id: 'c', savedStore: 'LIDL' }
	] as const;

	test('keeps only items from the chosen shop, in list order', () => {
		expect(filterByStore(items, 'LIDL').map((item) => item.id)).toEqual(['a', 'c']);
	});

	test('keeps the whole list without a filter', () => {
		expect(filterByStore(items, null).map((item) => item.id)).toEqual(['a', 'b', 'c']);
	});
});

describe('formatListTotal', () => {
	test('sums the saved prices in euros', () => {
		const items = [
			{ savedPrice: '1.29', savedLocalCurrency: null },
			{ savedPrice: '3.49', savedLocalCurrency: null },
			{ savedPrice: '0.99', savedLocalCurrency: null }
		];
		expect(formatListTotal(items)).toBe('5,77 €');
	});

	test('marks the total as approximate when a price was converted from złoty', () => {
		const items = [
			{ savedPrice: '2.35', savedLocalCurrency: 'PLN' },
			{ savedPrice: '1.00', savedLocalCurrency: null }
		];
		expect(formatListTotal(items)).toBe('≈ 3,35 €');
	});
});

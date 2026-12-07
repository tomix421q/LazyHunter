import { describe, expect, test } from 'bun:test';
import { formatLocalPrice } from '$lib/utils/localPrice';

describe('formatLocalPrice', () => {
	test('shows the price the shop charges, in złoty', () => {
		expect(formatLocalPrice({ localPrice: '9.99', localCurrency: 'PLN' })).toBe('9,99 zł');
		expect(formatLocalPrice({ localPrice: '12.5', localCurrency: 'PLN' })).toBe('12,50 zł');
	});

	test('is null for an offer priced in EUR', () => {
		expect(formatLocalPrice({ localPrice: null, localCurrency: null })).toBeNull();
	});
});

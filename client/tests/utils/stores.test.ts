import { describe, expect, test } from 'bun:test';
import { storeCountry, storeLabel, storeLogo } from '$lib/utils/stores';

describe('store display', () => {
	test('a Slovak shop is shown capitalized with its own logo and no country badge', () => {
		expect(storeLabel('LIDL')).toBe('Lidl');
		expect(storeLogo('LIDL')).toBe('/stores/LidlLogo.png');
		expect(storeCountry('LIDL')).toBeNull();
	});

	test('Polish Biedronka is "Biedronka-PL" with the Biedronka logo and a PL badge', () => {
		expect(storeLabel('BIEDRONKA_PL')).toBe('Biedronka-PL');
		expect(storeLogo('BIEDRONKA_PL')).toBe('/stores/BiedronkaLogo.png');
		expect(storeCountry('BIEDRONKA_PL')).toBe('PL');
		expect(storeCountry('BIEDRONKA')).toBeNull();
	});
});

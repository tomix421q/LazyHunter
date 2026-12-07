import { describe, expect, test } from 'bun:test';
import { offerCountdown } from '$lib/utils/offerCountdown';

const today = new Date('2026-12-07T12:00:00Z');

describe('offerCountdown', () => {
	// Offers end at midnight of their last day
	test('counts the days left of a running offer', () => {
		expect(offerCountdown('2026-12-01', '2026-12-07', today)).toBe('Končí dnes');
		expect(offerCountdown('2026-12-01', '2026-12-08', today)).toBe('Končí zajtra');
		expect(offerCountdown('2026-12-01', '2026-12-10', today)).toBe('3 dni do konca');
	});

	test('tells when an upcoming offer starts', () => {
		expect(offerCountdown('2026-12-08T12:00:00Z', '2026-12-14', today)).toBe('Začína zajtra');
		expect(offerCountdown('2026-12-10T12:00:00Z', '2026-12-14', today)).toBe('Začína o 3 dni');
	});

	test('marks an expired offer and a missing end date', () => {
		expect(offerCountdown('2026-11-20', '2026-12-05T12:00:00Z', today)).toBe('Skončilo');
		expect(offerCountdown('2026-12-01', '', today)).toBe('Neznámy stav');
	});
});

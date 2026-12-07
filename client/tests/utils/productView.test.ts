import { describe, expect, test } from 'bun:test';
import { parseProductView, productViewCookie } from '$lib/utils/productView';

describe('parseProductView', () => {
	test('keeps a known view', () => {
		expect(parseProductView('grid')).toBe('grid');
		expect(parseProductView('list')).toBe('list');
	});

	test('falls back to cards for a missing or unknown cookie', () => {
		expect(parseProductView(undefined)).toBe('grid');
		expect(parseProductView(null)).toBe('grid');
		expect(parseProductView('table')).toBe('grid');
	});
});

describe('productViewCookie', () => {
	test('remembers the view site-wide for a year', () => {
		expect(productViewCookie('list')).toBe(
			'productView=list; Path=/; Max-Age=31536000; SameSite=Lax'
		);
	});
});

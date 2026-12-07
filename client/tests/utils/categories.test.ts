import { describe, expect, test } from 'bun:test';
import {
	categoriesInGroup,
	categoryFilterHref,
	categoryInfo,
	initialGroup,
	parseCategoryParam,
	selectedInGroup,
	toCategoryParam,
	toggleCategory
} from '$lib/utils/categories';

describe('category selection', () => {
	test('tapping a category adds it, tapping it again removes it', () => {
		expect(toggleCategory(['SYRY'], 'PIVO')).toEqual(['SYRY', 'PIVO']);
		expect(toggleCategory(['SYRY', 'PIVO'], 'SYRY')).toEqual(['PIVO']);
	});

	test('opens the group of the first selected category, or "Všetko" without a selection', () => {
		expect(initialGroup(['PIVO', 'SYRY'])).toBe('treats');
		expect(initialGroup([])).toBe('all');
	});

	test('a group lists its categories in display order', () => {
		expect(categoriesInGroup('frozen').map((c) => c.label)).toEqual([
			'Mrazené mäso a ryby',
			'Mrazená zelenina a ovocie',
			'Mrazené jedlá a pizza',
			'Zmrzlina'
		]);
	});

	test('counts how many selected categories sit in a group', () => {
		const selected = parseCategoryParam('SYRY,MLIEKO_SMOTANA,PIVO');
		expect(selectedInGroup(selected, 'fresh')).toBe(2);
		expect(selectedInGroup(selected, 'treats')).toBe(1);
		expect(selectedInGroup(selected, 'frozen')).toBe(0);
	});
});

describe('category URL parameter', () => {
	test('reads the selected categories from ?category=', () => {
		expect(parseCategoryParam('SYRY,PIVO')).toEqual(['SYRY', 'PIVO']);
		expect(parseCategoryParam(null)).toEqual([]);
		expect(parseCategoryParam('')).toEqual([]);
	});

	test('drops unknown and repeated values from a hand-edited link', () => {
		expect(parseCategoryParam('SYRY,<script>,syry,SYRY,PIVO')).toEqual(['SYRY', 'PIVO']);
	});

	test('a new selection keeps the search, starts on page 1 and drops an empty category', () => {
		const url = new URL('https://lazyhunter.eu/allshops/lidl?search=syr&page=3&category=PIVO');
		expect(categoryFilterHref(url, ['SYRY', 'PIVO'])).toBe(
			'/allshops/lidl?search=syr&category=SYRY%2CPIVO'
		);
		expect(categoryFilterHref(url, [])).toBe('/allshops/lidl?search=syr');
		expect(categoryFilterHref(new URL('https://lazyhunter.eu/allshops/all?category=SYRY'), [])).toBe(
			'/allshops/all'
		);
	});

	test('writes the selection back, or nothing when no category is selected', () => {
		expect(toCategoryParam(['SYRY', 'PIVO'])).toBe('SYRY,PIVO');
		expect(toCategoryParam([])).toBeNull();
	});
});

describe('categoryInfo', () => {
	test('gives the Slovak name and the group of a category from the API', () => {
		expect(categoryInfo('SYRY')).toEqual({ key: 'SYRY', label: 'Syry', group: 'fresh' });
		expect(categoryInfo('MRAZENE_HOTOVE_JEDLA_PIZZA')).toEqual({
			key: 'MRAZENE_HOTOVE_JEDLA_PIZZA',
			label: 'Mrazené jedlá a pizza',
			group: 'frozen'
		});
	});

	test('falls back to grey "Ostatné" for a product without a category or with an unknown one', () => {
		const fallback = { key: 'OSTATNE', label: 'Ostatné', group: 'none' } as const;
		expect(categoryInfo(null)).toEqual(fallback);
		expect(categoryInfo(undefined)).toEqual(fallback);
		expect(categoryInfo('NEALKO__VODY_DZUSY_SIRUPY')).toEqual(fallback);
	});

	test('keeps the "Ostatné" category in its own group', () => {
		expect(categoryInfo('OSTATNE')).toEqual({ key: 'OSTATNE', label: 'Ostatné', group: 'home' });
	});
});

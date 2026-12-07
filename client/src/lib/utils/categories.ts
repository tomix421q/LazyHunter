import type { paths } from '$lib/api/apiSchema';

type ProductsQuery = NonNullable<paths['/api/products']['get']['parameters']['query']>;

/** Category enum value as the API sends it, e.g. "SYRY". */
export type CategoryKey = NonNullable<ProductsQuery['category']>[number];

/** Category groups in display order; each has its own pastel color token (`--cat-<group>`). */
export const CATEGORY_GROUPS = [
	{ id: 'fresh', label: 'Čerstvé' },
	{ id: 'pantry', label: 'Trvanlivé' },
	{ id: 'frozen', label: 'Mrazené' },
	{ id: 'treats', label: 'Sladké, slané a nápoje' },
	{ id: 'diet', label: 'Špeciálna výživa' },
	{ id: 'drugstore', label: 'Drogéria a zvieratá' },
	{ id: 'home', label: 'Domov a ostatné' }
] as const;

export type CategoryGroupId = (typeof CATEGORY_GROUPS)[number]['id'];

/** Tile of the filter's top row: a group, or "all" = Všetko (no filter). */
export type CategoryFilterGroup = CategoryGroupId | 'all';

/** Color group of a category; `none` is the grey of a missing or unknown category. */
export type CategoryColor = CategoryGroupId | 'none';

export type CategoryInfo = { key: CategoryKey; label: string; group: CategoryColor };

// Every enum value must be listed (a new one fails `bun run check`); order = order in its group.
const CATEGORIES: Record<CategoryKey, { label: string; group: CategoryGroupId }> = {
	OVOCIE_ZELENINA: { label: 'Ovocie a zelenina', group: 'fresh' },
	MASO_HYDINA: { label: 'Mäso a hydina', group: 'fresh' },
	RYBY_PLODY_MORA: { label: 'Ryby a plody mora', group: 'fresh' },
	PECIVO_CHLIEB: { label: 'Pečivo a chlieb', group: 'fresh' },
	LAHODKY_HOTOVE_JEDLA: { label: 'Lahôdky a hotové jedlá', group: 'fresh' },
	MLIEKO_SMOTANA: { label: 'Mlieko a smotana', group: 'fresh' },
	SYRY: { label: 'Syry', group: 'fresh' },
	JOGURTY_DEZERTY: { label: 'Jogurty a dezerty', group: 'fresh' },
	MASLO_MARGARINY: { label: 'Maslo a margaríny', group: 'fresh' },
	VAJCIA_KVASNICE: { label: 'Vajcia a kvasnice', group: 'fresh' },
	CESTOVINY_RYZA_STRUKOVINY: { label: 'Cestoviny, ryža, strukoviny', group: 'pantry' },
	MUKA_CUKOR_PECENIE: { label: 'Múka, cukor, pečenie', group: 'pantry' },
	KONZERVY_ZAVARANINY: { label: 'Konzervy a zaváraniny', group: 'pantry' },
	// Soft hyphen: the word is wider than a mobile tile
	OLEJE_OCTY_DOCHUCOVADLA: { label: 'Oleje, octy, dochucova­dlá', group: 'pantry' },
	KORENINY_OMACKY: { label: 'Koreniny a omáčky', group: 'pantry' },
	RANAJKY_CEREALIE_DEMY: { label: 'Raňajky, cereálie, džemy', group: 'pantry' },
	MRAZENE_MASO_RYBY: { label: 'Mrazené mäso a ryby', group: 'frozen' },
	MRAZENA_ZELENINA_OVOCIE: { label: 'Mrazená zelenina a ovocie', group: 'frozen' },
	MRAZENE_HOTOVE_JEDLA_PIZZA: { label: 'Mrazené jedlá a pizza', group: 'frozen' },
	ZMRZLINA_LADOVE_DEZERTY: { label: 'Zmrzlina', group: 'frozen' },
	COKOLADY_CUKROVINKY_KEKSY: { label: 'Čokolády a keksy', group: 'treats' },
	SLANE_SNACKY_CHIPSY_ORIESKY: { label: 'Slané snacky a oriešky', group: 'treats' },
	KAVA_CAJ_KAKAO: { label: 'Káva, čaj, kakao', group: 'treats' },
	NEALKO_VODY_DZUSY_SIRUPY: { label: 'Nealko a džúsy', group: 'treats' },
	PIVO: { label: 'Pivo', group: 'treats' },
	VINO: { label: 'Víno', group: 'treats' },
	TVRDY_ALKOHOL: { label: 'Tvrdý alkohol', group: 'treats' },
	BIO_VEGAN_ZDRAVA_VYZIVA: { label: 'Bio a vegán', group: 'diet' },
	BEZLEPKOVE_BEZLAKTOZOVE: { label: 'Bez lepku a laktózy', group: 'diet' },
	SPORT_A_DOPLNKY_VYZIVY: { label: 'Šport a doplnky', group: 'diet' },
	DETSKA_VYZIVA_PLIENKY: { label: 'Pre deti', group: 'diet' },
	KOZMETIKA_HYGIENA: { label: 'Kozmetika a hygiena', group: 'drugstore' },
	CISTIACE_PRACIE_PROSTRIEDKY: { label: 'Čistenie a pranie', group: 'drugstore' },
	PAPIEROVY_PROGRAM: { label: 'Papierový program', group: 'drugstore' },
	CHOVATELSKE_POTREBY_KRMIVO: { label: 'Pre zvieratá', group: 'drugstore' },
	DOMACNOST_A_KUCHYNA: { label: 'Domácnosť a kuchyňa', group: 'home' },
	OBLECENIE_OBUV: { label: 'Oblečenie a obuv', group: 'home' },
	DOM_ZAHRADA_DIELNA: { label: 'Dom, záhrada, dielňa', group: 'home' },
	ELEKTRONIKA_SPOTREBICE: { label: 'Elektronika', group: 'home' },
	HRAKC_PAPIERNICKE_POTREBY: { label: 'Hračky a papiernictvo', group: 'home' },
	AUTO_MOTO: { label: 'Auto-moto', group: 'home' },
	OSTATNE: { label: 'Ostatné', group: 'home' }
};

const isCategoryKey = (value: string): value is CategoryKey => Object.hasOwn(CATEGORIES, value);

/** Slovak name and color group of a category; a missing or unknown one is grey "Ostatné". */
export function categoryInfo(value: string | null | undefined): CategoryInfo {
	if (!value || !isCategoryKey(value)) return { key: 'OSTATNE', label: 'Ostatné', group: 'none' };
	return { key: value, ...CATEGORIES[value] };
}

/** Selected categories from `?category=SYRY,PIVO`; unknown and repeated values are dropped. */
export function parseCategoryParam(param: string | null): CategoryKey[] {
	const values = (param ?? '').split(',').filter(isCategoryKey);
	return [...new Set(values)];
}

/** Adds the category to the selection, or removes it when already selected. */
export const toggleCategory = (selected: CategoryKey[], key: CategoryKey): CategoryKey[] =>
	selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key];

const CATEGORY_KEYS = Object.keys(CATEGORIES) as CategoryKey[];

/** Categories of a group, in display order. */
export const categoriesInGroup = (group: CategoryGroupId): CategoryInfo[] =>
	CATEGORY_KEYS.filter((key) => CATEGORIES[key].group === group).map((key) => categoryInfo(key));

/** How many selected categories belong to the group (the number on its tile). */
export const selectedInGroup = (selected: CategoryKey[], group: CategoryGroupId): number =>
	selected.filter((key) => CATEGORIES[key].group === group).length;

/** Group open in the filter on load: the one of the first selected category, else "Všetko". */
export const initialGroup = (selected: CategoryKey[]): CategoryFilterGroup =>
	selected.length > 0 ? CATEGORIES[selected[0]].group : 'all';

/** Value for `?category=`, or null to leave the parameter out. */
export const toCategoryParam = (selected: CategoryKey[]): string | null =>
	selected.length > 0 ? selected.join(',') : null;

/** Same listing with another category selection; other filters stay, paging starts over. */
export function categoryFilterHref(url: URL, selected: CategoryKey[]): string {
	const params = new URLSearchParams(url.searchParams);
	const value = toCategoryParam(selected);
	if (value) params.set('category', value);
	else params.delete('category');
	params.delete('page');
	const query = params.toString();
	return `${url.pathname}${query ? `?${query}` : ''}`;
}

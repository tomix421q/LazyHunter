// How the shop page lays out products: cards in a grid (default) or one compact row per product.
// The choice lives in a cookie so the server renders the chosen view right away, without a layout jump.

export const PRODUCT_VIEWS = ['grid', 'list'] as const;
export type ProductView = (typeof PRODUCT_VIEWS)[number];

export const DEFAULT_PRODUCT_VIEW: ProductView = 'grid';
export const PRODUCT_VIEW_COOKIE = 'productView';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Cookie value to a known view; anything else (missing, old or tampered) falls back to the default. */
export function parseProductView(value: string | null | undefined): ProductView {
	return PRODUCT_VIEWS.find((view) => view === value) ?? DEFAULT_PRODUCT_VIEW;
}

/** `document.cookie` assignment that remembers the view for a year on this site. */
export function productViewCookie(view: ProductView): string {
	return `${PRODUCT_VIEW_COOKIE}=${view}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
}

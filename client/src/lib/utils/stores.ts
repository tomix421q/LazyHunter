import type { components } from '$lib/api/apiSchema';

export type StoreName = components['schemas']['Product']['storeName'];

type StoreDisplay = { label: string; logoName: string; country: string };

// Shops that do not follow the default display (capitalized enum value, own logo, Slovak shop)
const STORE_DISPLAY: Partial<Record<StoreName, StoreDisplay>> = {
	BIEDRONKA_PL: { label: 'Biedronka-PL', logoName: 'Biedronka', country: 'PL' }
};

const capitalize = (store: string) => store.charAt(0) + store.slice(1).toLowerCase();

/** Shop name for the UI, e.g. "Lidl", "Biedronka-PL". */
export const storeLabel = (store: StoreName): string => STORE_DISPLAY[store]?.label ?? capitalize(store);

/** Logo path in `static/stores/`. */
export const storeLogo = (store: StoreName): string =>
	`/stores/${STORE_DISPLAY[store]?.logoName ?? capitalize(store)}Logo.png`;

/** Country badge for a shop outside Slovakia (e.g. "PL"), otherwise null. */
export const storeCountry = (store: StoreName): string | null => STORE_DISPLAY[store]?.country ?? null;

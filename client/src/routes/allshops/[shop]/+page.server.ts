import { fail, redirect, error as svelteError, type Actions } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { openapi } from '$lib/api/openapiClient';
import { PUBLIC_API_URL } from '$env/static/public';
import { parseProductView, PRODUCT_VIEW_COOKIE } from '$lib/utils/productView';

// How long the first page load waits for products before streaming them instead
const SSR_PRODUCTS_WAIT_MS = 3000;

export const load = (async ({ url, params, setHeaders, depends, request, isDataRequest, cookies }) => {
	depends('app:user-lists');

	let mergedUserList: any[] = [];
	let store: any;

	// setHeaders({
	// 	'cache-control': 'public, s-maxage=1, stale-while-revalidate=59'
	// });

	if (params.shop !== 'all') {
		store = params.shop.toUpperCase() as any;
	}

	const pageStr = url.searchParams.get('page') || '1';
	const searchStr = url.searchParams.get('search') || '';
	const categoryArr = url.searchParams.get('category')?.split(',') || ([] as any);

	// console.log(categoryArr);

	const fetchProducts = async () => {
		try {
			const { data, error, response } = await openapi.GET('/api/products', {
				params: {
					query: { store: store, page: pageStr, search: searchStr, category: categoryArr }
				}
			});
			// await new Promise((resolve) => setTimeout(resolve, 2000));
			if (error) {
				console.log(error.error);

				return {
					ok: false,
					status: response.status,
					message: error.error || 'Chyba API',
					details: error.details,
					data: null
				};
			}
			return { ok: true, status: 200, message: null, details: null, data: data };
		} catch (err: any) {
			console.error('Chyba:', err);
			throw new Error('Nepodarilo sa spojiť s API serverom.');
		}
	};

	// User lists are optional (anonymous users have none), so a failure here must never
	// reject: it would abort `load` while `productsPromise` is still pending and leave
	// its rejection unhandled.
	const fetchUserLists = async () => {
		try {
			const res = await fetch(`${PUBLIC_API_URL}/api/list/all`, {
				method: 'GET',
				headers: {
					'Content-Type': 'application/json',
					Cookie: request.headers.get('cookie') ?? ''
				}
			});
			if (res.ok && res.status !== 401) {
				const result = await res.json();
				if (result.ok) {
					mergedUserList = result.data.flatMap((list: any) => list.items);
				}
			}
		} catch (err) {
			console.error('Failed to load user lists:', err);
		}
	};

	// Products and user lists load in parallel
	const productsPromise = fetchProducts();
	// Mark the rejection as handled while `load` is still awaiting the lists; SvelteKit
	// still receives the rejected promise and renders {:catch}.
	productsPromise.catch(() => {});
	const listsPromise = fetchUserLists();

	// First page load (SSR): wait briefly for products so they are in the HTML
	// (search engines, AI assistants, link previews, works without JS). A slow API
	// falls back to streaming, so the page shell never waits on it.
	// Client-side navigation (category, page, search): always stream → spinner.
	let products: Awaited<typeof productsPromise> | undefined;
	if (!isDataRequest) {
		products = await Promise.race([
			productsPromise.catch(() => undefined),
			new Promise<undefined>((resolve) => setTimeout(resolve, SSR_PRODUCTS_WAIT_MS))
		]);
	}

	await listsPromise;

	// const res = fetch(`${PUBLIC_API_URL}/api/list/all`, {
	// 	method: 'GET',
	// 	headers: {
	// 		'Content-Type': 'application/json',
	// 		Cookie: request.headers.get('cookie') ?? ''
	// 	}
	// }).then(async (res) => {
	// 	if (res.status === 401) return;
	// 	if (!res.ok) throw new Error('Nepodarilo sa načítať zoznamy');
	// 	const result = await res.json();
	// 	if (!result.ok) throw new Error(result.error || 'Chyba dát');
	// 	const mergedUserList = result.data.flatMap((list: any) => list.items);
	// 	return mergedUserList;
	// });

	return {
		searchQuery: searchStr,
		// Read on the server so the first render already shows the chosen view (no layout jump)
		productView: parseProductView(cookies.get(PRODUCT_VIEW_COOKIE)),
		userProductsList: mergedUserList,
		productsPromise: products ?? productsPromise
	};
}) satisfies PageServerLoad;

export const actions = {
	addToList: async ({ request }) => {
		const formData = await request.formData();
		const productId = Number(formData.get('productId'));
		const listType = String(formData.get('listType')) as any;

		if (!productId || !listType) {
			return fail(400, { message: 'Chýba ID produktu alebo typ zoznamu.' });
		}

		const { data, error, response } = await openapi.POST('/api/list/add', {
			body: {
				productId,
				listType
			},
			headers: {
				Cookie: request.headers.get('cookie') ?? ''
			}
		});

		if (error) {
			if (response.status === 401) {
				redirect(302, '/user');
			}
			return fail(response.status, {
				message: error.error || 'Server vrátil chybu.'
			});
		}
		// console.log(data);
		return {
			success: true,
			message: data.message || 'Úspešne pridané! 🚀',
			item: data.data
		};
	},

	removeProduct: async ({ request }) => {
		const formData = await request.formData();
		const productId = String(formData.get('productId'));

		if (!productId) {
			return fail(400, { message: 'Chýba ID produktu' });
		}

		const { data, error, response } = await openapi.DELETE('/api/list/remove/{id}', {
			params: {
				path: {
					id: productId
				}
			},
			headers: {
				Cookie: request.headers.get('cookie') ?? ''
			}
		});

		if (error) {
			return fail(response.status, {
				message: error.error + `${error.details}` || 'Server vrátil chybu.'
			});
		}
		return {
			success: true,
			message: data.message || 'Úspešne vymazaný! 🚀'
		};
	}
} satisfies Actions;

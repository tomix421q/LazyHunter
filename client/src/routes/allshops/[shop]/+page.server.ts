import { fail, redirect, error as svelteError, type Actions } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { openapi } from '$lib/api/openapiClient';

export const load = (async ({ url, params, setHeaders }) => {
	let store: any;
	setHeaders({
		'cache-control': 'public, s-maxage=1, stale-while-revalidate=59'
	});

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

	return { searchQuery: searchStr, productsPromise: fetchProducts() };
}) satisfies PageServerLoad;

export const actions = {
	addToList: async ({ request }) => {
		const formData = await request.formData();
		const productId = Number(formData.get('productId'));
		const listType = String(formData.get('listType')) as any;
		console.log(productId, listType);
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

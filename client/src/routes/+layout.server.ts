import type { LayoutServerLoad } from './$types';
import { PUBLIC_API_URL } from '$env/static/public';
import { openapi } from '$lib/api/openapiClient';
import { error as svelteError } from '@sveltejs/kit';

export const load = (async ({ request, fetch, depends }) => {
	const { data, error } = await openapi.GET('/api/availablestores');
	if (error) {
		console.log(error.error + error.details);
		throw svelteError(500, {
			message: error.error + `(${error.details})` || 'Nepodarilo sa načítať dostupne obchody.'
		});
	}

	return { stores: data };
}) satisfies LayoutServerLoad;

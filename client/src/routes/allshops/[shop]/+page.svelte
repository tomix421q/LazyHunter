<script lang="ts">
	import CardProduct from '$lib/components/organism/CardProduct.svelte';
	import ProductRow from '$lib/components/organism/ProductRow.svelte';
	import ProductViewToggle from '$lib/components/molecules/ProductViewToggle.svelte';
	import { productViewCookie, type ProductView } from '$lib/utils/productView';
	import Pagination from '$lib/components/molecules/Pagination.svelte';
	import type { PageData } from './$types';
	import { page } from '$app/state';
	import Separator from '$lib/components/ui/separator/separator.svelte';
	import { Frown, Loader, X } from '@lucide/svelte';
	import { listProductStore } from '$lib/store.svelte';
	import type { ListType } from '$lib/utils/types';
	import { onMount } from 'svelte';
	import Categories from '$lib/components/molecules/Categories.svelte';
	import { Button } from '$lib/components/ui/button';
	import { storeLabel, type StoreName } from '$lib/utils/stores';
	import { categoryFilterHref } from '$lib/utils/categories';

	export type ListItemInfo = {
		id: string;
		type: ListType;
	};

	let { data }: { data: PageData } = $props();
	let isMobile = $state(false);

	let params = $derived(page.params.shop?.toLowerCase());
	let userItemsList = $derived(listProductStore.items);

	// Empty because of the category alone (a search term gets the general message)
	let emptyByCategory = $derived(
		page.url.searchParams.has('category') && !page.url.searchParams.get('search')
	);
	let withoutCategoryHref = $derived(categoryFilterHref(page.url, []));

	// Cookie value from the server until the user switches on this page
	let chosenView = $state<ProductView | undefined>(undefined);
	let productView = $derived(chosenView ?? data.productView);

	function setProductView(view: ProductView) {
		chosenView = view;
		document.cookie = productViewCookie(view);
	}

	$effect(() => {
		if (data.userProductsList) {
			listProductStore.setItems(data.userProductsList);
		}
	});

	onMount(() => {
		isMobile = window.matchMedia('(pointer:coarse)').matches;
	});

	$inspect(userItemsList);
</script>

<main class="relative px-2 sm:px-4">
	<article class="mb-2 min-h-screen justify-between tracking-wider md:flex-col md:text-xl">
		<!-- FILTER -->
		<section class="mb-3 flex flex-col gap-4">
			<!-- Shop -->
			<div class="flex items-center justify-between gap-2">
				<div class="flex space-x-1 text-xs *:uppercase sm:*:text-sm">
					<h2 class="text-muted-foreground">Zľavy obchod:</h2>
					<h2 class="font-extrabold tracking-wider text-primary">
						{params === 'all' || !params
							? 'Vsetky dostupne'
							: storeLabel(params.toUpperCase() as StoreName)}
					</h2>
				</div>
				<ProductViewToggle view={productView} onchange={setProductView} />
			</div>
			<!-- Category -->
			<Categories />
		</section>

		<Separator class="mt-2 mb-12" />

		{#await data.productsPromise}
			<div class="my-22 text-center *:text-muted-foreground">
				<Loader class="mx-auto size-10 animate-spin" />
				<p class="text-sm md:text-lg">Hľadám Produkty</p>
			</div>
		{:then result}
			<!-- if api error -->
			{#if result.ok === false}
				<div
					class="mx-auto mt-12 flex w-fit max-w-xl flex-col items-center rounded-xl border border-destructive/20 bg-destructive/5 p-6"
				>
					<Frown class="mb-3 size-12 stroke-destructive" />
					<p class="text-lg font-bold text-destructive">Ups, niečo sa pokazilo</p>
					<p class="mt-2 text-center text-sm font-semibold text-muted-foreground/90">
						{result.message || 'Neznáma chyba pri načítavaní produktov.'}
					</p>
					{#if result.details}
						<p class="mt-2 text-center text-sm font-semibold text-muted-foreground/90">
							{result.details}
						</p>
					{/if}
					<span class="mt-4 text-muted-foreground/50">
						Status: {result.status || 500}
					</span>
				</div>
			{:else}
				<!-- if data -->
				{#if result.data?.meta}
					<div class="mb-4 text-center text-xs sm:text-sm">
						<span class="text-muted-foreground uppercase">Počet zliav:</span><span
							class="ml-1.5 font-extrabold text-primary">{result.data.meta.total}</span
						>
					</div>
				{/if}
				{#if result.data?.data.length === 0 && emptyByCategory}
					<div class="mx-auto mt-12 flex w-fit max-w-md flex-col items-center gap-4 text-center lg:mt-24">
						<p class="text-lg font-bold text-foreground lg:text-2xl">
							V tejto kategórii teraz nie sú žiadne akcie.
						</p>
						<Button href={withoutCategoryHref} variant="outline" class="h-11 px-5">
							Zrušiť filter
						</Button>
					</div>
				{:else if result.data?.data.length === 0}
					<div
						class="mx-auto mt-12 flex w-fit flex-col items-center drop-shadow-sm drop-shadow-destructive lg:mt-36"
					>
						<Frown class="size-16 stroke-destructive lg:size-33 " />
						<p class="mt-4 text-xl font-bold text-destructive lg:text-3xl">
							Neboli nájdené žiadne produkty
						</p>
						<p class="text-xs tracking-wide text-muted-foreground/60 lg:text-lg">
							Skúste zadať iný výraz alebo zmeniť filter.
						</p>
					</div>
				{:else}
					<section
						class={productView === 'list'
							? 'mx-auto flex max-w-3xl flex-col gap-2'
							: 'mx-auto grid grid-cols-1 gap-6 sm:grid-cols-[repeat(auto-fill,minmax(min(450px,100%),1fr))] sm:gap-8'}
					>
						{#each result.data!.data as item (item.id)}
							{@const isInList = userItemsList.find(
								(i: any) => Number(i.productPriceId) === Number(item.id)
							)}
							{#if productView === 'list'}
								<ProductRow {item} {isInList} />
							{:else}
								<CardProduct {item} {isInList} />
							{/if}
						{/each}
					</section>
					<!--  -->

					<Pagination meta={result.data!.meta} />
				{/if}
			{/if}
		{:catch err}
			<div class="mx-auto mt-12 flex w-fit max-w-xl flex-col items-center ...">
				<Frown class="mb-3 size-12 stroke-destructive" />
				<p class="text-lg font-bold text-destructive">Chyba spojenia</p>
				<p class="mt-2 text-sm text-muted-foreground">{err.message}</p>

				<span class="text-xs">Status: 500</span>
			</div>
		{/await}
	</article>
</main>

<script lang="ts">
	import ButtonGroup from '$lib/components/ui/button-group/button-group.svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	import ListProducts from '$lib/components/organism/ListProducts.svelte';
	import StoreFilter from '$lib/components/molecules/StoreFilter.svelte';
	import type { ListType } from '$lib/utils/types';
	import type { StoreName } from '$lib/utils/stores';
	import {
		filterByStore,
		formatListTotal,
		parseStoreFilter,
		storeCounts,
		type UserListItem
	} from '$lib/utils/listStores';

	type UserList = { type: ListType; items: UserListItem[] };

	let { data }: PageProps = $props();

	// `/api/list/all` is untyped in the API schema, so the shape is stated here once
	let lists = $derived(data.lists.ok ? (data.lists.data as unknown as UserList[]) : []);

	let currentList = $state<ListType>('shoppingList');
	let items = $derived(lists.find((list) => list.type === currentList)?.items ?? []);

	let stores = $derived(storeCounts(items));
	let selectedStore = $derived(
		parseStoreFilter(
			page.url.searchParams.get('store'),
			stores.map(({ store }) => store)
		)
	);
	let shownItems = $derived(filterByStore(items, selectedStore));

	function selectStore(store: StoreName | null) {
		const url = new URL(page.url);
		if (store) url.searchParams.set('store', store);
		else url.searchParams.delete('store');
		goto(url, { replaceState: true, noScroll: true, keepFocus: true });
	}
</script>

<main class="flex min-h-screen flex-col">
	<ButtonGroup
		class="mx-auto mb-12 shadow-2xl drop-shadow-2xl *:border-1 *:border-black/10 *:text-lg *:font-semibold *:tracking-wider max-sm:*:px-2! max-sm:*:text-xs"
	>
		<!-- <Button
			onclick={() => (currentList = 'shoppingList')}
			size={`lg`}
			variant={currentList === 'shoppingList' ? 'default' : 'secondary'}>Položky v akcii</Button
		> -->
		<!-- <Button
			onclick={() => (currentList = 'customList')}
			size="lg"
			variant={currentList === 'customList' ? 'default' : 'secondary'}>Môj zoznam</Button
		>
		<Button
			onclick={() => (currentList = 'aiList')}
			size="lg"
			variant={currentList === 'aiList' ? 'default' : 'secondary'}>AI Asistent</Button
		> -->
	</ButtonGroup>

	<section>
		{#if shownItems.length > 0}
			<!-- total on its own row, so a long row of shops scrolls instead of pushing it away -->
			<div class="mx-auto mb-4 flex max-w-7xl flex-col items-center gap-2 px-2">
				<!-- a filter with one shop would only repeat the list -->
				{#if stores.length > 1}
					<StoreFilter {stores} selected={selectedStore} onchange={selectStore} />
				{/if}
				<p class="text-sm text-muted-foreground">
					Spolu <span class="font-bold text-foreground">{formatListTotal(shownItems)}</span>
				</p>
			</div>
		{/if}

		<ListProducts items={shownItems} />
	</section>
</main>

<!--
	Pick one shop to show only its items, or "Všetky" for the whole list. Scrolls sideways on narrow screens.
	Usage: <StoreFilter stores={storeCounts(items)} {selected} onchange={(store) => ...} />
-->
<script lang="ts">
	import { ButtonGroup } from '$lib/components/ui/button-group';
	import { Button } from '$lib/components/ui/button';
	import { storeLabel, type StoreName } from '$lib/utils/stores';
	import type { StoreCount } from '$lib/utils/listStores';

	let {
		stores,
		selected,
		onchange
	}: {
		stores: StoreCount[];
		selected: StoreName | null;
		onchange: (store: StoreName | null) => void;
	} = $props();

	let options = $derived([
		{ store: null, label: 'Všetky', count: stores.reduce((sum, { count }) => sum + count, 0) },
		...stores.map(({ store, count }) => ({ store, label: storeLabel(store), count }))
	]);
</script>

<div class="max-w-full overflow-x-auto pb-1">
	<ButtonGroup aria-label="Filter podľa obchodu">
		{#each options as option (option.store ?? 'all')}
			<Button
				size="sm"
				variant={selected === option.store ? 'default' : 'outline'}
				aria-pressed={selected === option.store}
				onclick={() => onchange(option.store)}
			>
				{option.label}
				<span class="tabular-nums opacity-70">({option.count})</span>
			</Button>
		{/each}
	</ButtonGroup>
</div>

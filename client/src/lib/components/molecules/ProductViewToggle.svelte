<!--
	Switch between product cards and the compact list on the shop page.
	Usage: <ProductViewToggle {view} onchange={(next) => (view = next)} />
-->
<script lang="ts">
	import { LayoutGrid, List } from '@lucide/svelte';
	import { ButtonGroup } from '$lib/components/ui/button-group';
	import { Button } from '$lib/components/ui/button';
	import type { ProductView } from '$lib/utils/productView';

	let { view, onchange }: { view: ProductView; onchange: (view: ProductView) => void } = $props();

	const options = [
		{ value: 'grid', label: 'Karty', icon: LayoutGrid },
		{ value: 'list', label: 'Zoznam', icon: List }
	] as const;
</script>

<ButtonGroup aria-label="Zobrazenie produktov">
	{#each options as option (option.value)}
		<Button
			size="icon-xs"
			variant={view === option.value ? 'default' : 'outline'}
			aria-pressed={view === option.value}
			aria-label={option.label}
			title={option.label}
			onclick={() => onchange(option.value)}
		>
			<option.icon />
		</Button>
	{/each}
</ButtonGroup>

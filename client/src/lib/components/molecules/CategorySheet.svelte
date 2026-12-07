<script lang="ts">
	import { SlidersHorizontal } from '@lucide/svelte';
	import * as Sheet from '$lib/components/ui/sheet';
	import { Button } from '$lib/components/ui/button';
	import CategoryTile from '$lib/components/molecules/CategoryTile.svelte';
	import {
		CATEGORY_GROUPS,
		categoriesInGroup,
		toggleCategory,
		type CategoryKey
	} from '$lib/utils/categories';

	type Props = {
		selected: CategoryKey[];
		onApply: (next: CategoryKey[]) => void;
	};

	let { selected, onApply }: Props = $props();

	let open = $state(false);
	// Picks inside the sheet; the filter changes only on "Zobraziť ponuky"
	let draft = $state<CategoryKey[]>([]);

	function onOpenChange(isOpen: boolean) {
		if (isOpen) draft = [...selected];
	}

	function apply() {
		onApply(draft);
		open = false;
	}
</script>

<Sheet.Root bind:open {onOpenChange}>
	<Sheet.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="outline" class="h-11 rounded-lg border-2 border-primary px-4 text-sm">
				<SlidersHorizontal class="stroke-primary" />
				Kategórie{selected.length > 0 ? ` (${selected.length})` : ''}
			</Button>
		{/snippet}
	</Sheet.Trigger>

	<Sheet.Content side="bottom" showCloseButton={false} class="gap-0 rounded-t-2xl p-0 data-[side=bottom]:h-[88dvh]">
		<div class="flex justify-center pt-2.5 pb-1" aria-hidden="true">
			<span class="h-1 w-9 rounded-full bg-border"></span>
		</div>
		<Sheet.Header class="flex-row items-center justify-between px-4 py-1">
			<Sheet.Title class="text-xl font-extrabold tracking-tight">Kategórie</Sheet.Title>
			<Sheet.Description class="sr-only">Vyberte jednu alebo viac kategórií ponúk.</Sheet.Description>
			<button
				type="button"
				class="h-11 px-1 text-sm text-muted-foreground underline underline-offset-2 disabled:opacity-40"
				disabled={draft.length === 0}
				onclick={() => (draft = [])}>Zrušiť výber</button
			>
		</Sheet.Header>

		<div class="flex-1 overflow-y-auto px-4 pt-2 pb-4">
			{#each CATEGORY_GROUPS as group (group.id)}
				<section class="mb-5">
					<h3 class="mb-2 text-sm font-semibold text-muted-foreground">{group.label}</h3>
					<div class="grid grid-cols-4 gap-x-1 gap-y-3">
						{#each categoriesInGroup(group.id) as cat (cat.key)}
							<CategoryTile
								category={cat.key}
								label={cat.label}
								pressed={draft.includes(cat.key)}
								onclick={() => (draft = toggleCategory(draft, cat.key))}
							/>
						{/each}
					</div>
				</section>
			{/each}
		</div>

		<Sheet.Footer class="border-t border-border p-4 pb-6">
			<Button class="h-12 w-full text-base font-bold" onclick={apply}>Zobraziť ponuky</Button>
		</Sheet.Footer>
	</Sheet.Content>
</Sheet.Root>

<script lang="ts">
	import { globalStatesStore } from '$lib/store.svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import * as Popover from '$lib/components/ui/popover';
	import * as Command from '$lib/components/ui/command';
	import { Check, ChevronsUpDown, Search, TextSearch, X } from '@lucide/svelte';
	import { cn } from '$lib/utils';
	import { Category } from '$lib/utils/types';
	import { Button } from '../ui/button';

	let open = $state(false);
	let triggerRef = $state<HTMLButtonElement>(null!);
	let selected = $state<string[]>(page.url.searchParams.get('category')?.split(',') || []);

	function toggleItemCategory(slug: string) {
		if (selected.includes(slug)) {
			selected = selected.filter((s) => s !== slug);
		} else {
			selected = [...selected, slug];
		}
	}

	function applyFilter() {
		const params = new URLSearchParams(page.url.searchParams);
		params.delete('category');
		if (selected.length > 0) {
			params.set('category', selected.join(','));
		}
		const newUrl = `${page.url.pathname}?${params.toString()}`;
		goto(newUrl, { keepFocus: true, noScroll: true });
	}

	$effect(() => {
		const currentCategoryParam = page.url.searchParams.get('category');
		selected = currentCategoryParam ? currentCategoryParam.split(',') : [];
	});
	$effect(() => {
		globalStatesStore.selectedCategoriesStore = selected;
	});

	// $inspect(globalStatesStore.selectedCategoriesStore);
</script>

<div class=" flex gap-1 sm:flex-row sm:items-center">
	<Popover.Root bind:open>
		<Popover.Trigger bind:ref={triggerRef}>
			{#snippet child({ props })}
				<Button
					{...props}
					variant="outline"
					role="combobox"
					aria-expanded={open}
					class="justify-between rounded-md border-2 border-primary shadow-2xl drop-shadow-2xl sm:w-[220px]!"
				>
					{#if selected.length === 0}
						Vyberte kategórie...
					{:else if selected.length === 1}
						<!-- {selected[0]} -->
						Vybrané kategórie ({selected.length})
					{:else}
						Vybrané kategórie ({selected.length})
					{/if}
					<ChevronsUpDown class="ml-2 size-4 shrink-0 stroke-primary" />
				</Button>
			{/snippet}
		</Popover.Trigger>

		<Popover.Content class="w-[220px] p-0.5">
			<Command.Root>
				<Command.Input placeholder="Hľadať kategóriu..." class="text-base sm:text-sm" />
				<Command.Empty>Nenašla sa žiadna kategória.</Command.Empty>
				<Command.Group class="mt-1 max-h-[220px] overflow-y-auto **:text-xs! **:font-semibold">
					{#each Object.values(Category)
						.filter((val) => isNaN(Number(val)))
						.sort((a, b) => {
							const aSelected = selected.includes(String(a));
							const bSelected = selected.includes(String(b));
							if (aSelected && !bSelected) return -1;
							if (!aSelected && bSelected) return 1;
							return String(a).localeCompare(String(b));
						}) as cat}
						<Command.Item
							value={String(cat)}
							onSelect={() => toggleItemCategory(String(cat))}
							class={`flex cursor-pointer items-center justify-between`}
						>
							<span class="lowercase first-letter:uppercase">{cat}</span>
							<Check
								class={cn(
									'h-4 w-4 text-primary',
									selected.includes(String(cat)) ? 'opacity-100' : 'opacity-0'
								)}
							/>
						</Command.Item>
					{/each}
				</Command.Group>
			</Command.Root>
		</Popover.Content>
	</Popover.Root>

	<Button onclick={applyFilter} variant="default" size="icon"><Search /></Button>
	{#if selected.length > 0}
		<Button
			variant="destructive"
			size="icon"
			class="stroke-1"
			onclick={() => {
				selected = [];
				applyFilter();
			}}
		>
			<X />
		</Button>
	{/if}
</div>

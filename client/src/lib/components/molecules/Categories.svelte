<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { X } from '@lucide/svelte';
	import { slide } from 'svelte/transition';
	import CategoryIcon from '$lib/components/atoms/CategoryIcon.svelte';
	import CategoryTile from '$lib/components/molecules/CategoryTile.svelte';
	import CategorySheet from '$lib/components/molecules/CategorySheet.svelte';
	import {
		CATEGORY_GROUPS,
		categoriesInGroup,
		categoryInfo,
		initialGroup,
		parseCategoryParam,
		selectedInGroup,
		toCategoryParam,
		toggleCategory,
		type CategoryGroupId,
		type CategoryKey
	} from '$lib/utils/categories';

	// The URL is the source of truth for the selection (shareable, survives reload)
	let selected = $derived(parseCategoryParam(page.url.searchParams.get('category')));

	// Group whose categories show in the second row; "all" = no second row
	let openGroup = $state<CategoryGroupId | 'all'>(
		initialGroup(parseCategoryParam(page.url.searchParams.get('category')))
	);

	function applyCategories(next: CategoryKey[]) {
		const params = new URLSearchParams(page.url.searchParams);
		const value = toCategoryParam(next);
		if (value) params.set('category', value);
		else params.delete('category');
		// A new filter starts on the first page of results
		params.delete('page');
		const query = params.toString();
		goto(`${page.url.pathname}${query ? `?${query}` : ''}`, { keepFocus: true, noScroll: true });
	}

	function clearAll() {
		openGroup = 'all';
		applyCategories([]);
	}
</script>

<div class="flex flex-col gap-3">
	<!-- Desktop: groups, then the categories of the open group -->
	<nav aria-label="Kategórie" class="hidden flex-col gap-3 md:flex">
		<div class="flex flex-wrap gap-2">
			<CategoryTile
				group="all"
				label="Všetko"
				pressed={openGroup === 'all' && selected.length === 0}
				class="w-[84px]"
				onclick={clearAll}
			/>
			{#each CATEGORY_GROUPS as group (group.id)}
				<CategoryTile
					group={group.id}
					label={group.label}
					pressed={openGroup === group.id}
					count={selectedInGroup(selected, group.id)}
					class="w-[84px]"
					onclick={() => (openGroup = group.id)}
				/>
			{/each}
		</div>

		{#if openGroup !== 'all'}
			<div
				transition:slide={{ duration: 200 }}
				class="flex flex-wrap gap-2 rounded-2xl border border-border bg-card p-3"
			>
				{#each categoriesInGroup(openGroup) as cat (cat.key)}
					<CategoryTile
						category={cat.key}
						label={cat.label}
						pressed={selected.includes(cat.key)}
						size={48}
						class="w-[84px]"
						onclick={() => applyCategories(toggleCategory(selected, cat.key))}
					/>
				{/each}
			</div>
		{/if}
	</nav>

	<!-- Mobile: bottom sheet -->
	<div class="md:hidden">
		<CategorySheet {selected} onApply={applyCategories} />
	</div>

	<!-- Selected categories -->
	{#if selected.length > 0}
		<div class="flex flex-wrap items-center gap-2" transition:slide={{ duration: 150 }}>
			{#each selected as key (key)}
				{@const info = categoryInfo(key)}
				<button
					type="button"
					aria-label="Odstrániť filter {info.label}"
					class="flex h-9 items-center gap-1.5 rounded-full border border-primary bg-primary/10 py-0 pr-2.5 pl-1 text-sm font-semibold text-primary"
					onclick={() => applyCategories(toggleCategory(selected, key))}
				>
					<CategoryIcon category={key} size={26} />
					{info.label}
					<X class="size-3.5" strokeWidth={2.5} />
				</button>
			{/each}
			<button
				type="button"
				class="h-9 px-2 text-sm text-muted-foreground underline underline-offset-2"
				onclick={clearAll}>Zrušiť výber</button
			>
		</div>
	{/if}
</div>

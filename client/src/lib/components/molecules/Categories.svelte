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
		categoryFilterHref,
		categoryInfo,
		initialGroup,
		parseCategoryParam,
		selectedInGroup,
		toCategoryParam,
		toggleCategory,
		type CategoryFilterGroup,
		type CategoryKey
	} from '$lib/utils/categories';

	// The URL is the source of truth for the selection (shareable, survives reload)
	let categoryParam = $derived(page.url.searchParams.get('category'));
	let selected = $derived(parseCategoryParam(categoryParam));

	// Group the user opened, remembered with the `?category=` it belongs to. When the URL
	// changes from outside the filter (back button, "Zrušiť filter" link) the choice no
	// longer matches and the open group follows the URL again.
	let groupChoice = $state<{ param: string | null; group: CategoryFilterGroup } | null>(null);
	let openGroup = $derived<CategoryFilterGroup>(
		groupChoice && groupChoice.param === categoryParam ? groupChoice.group : initialGroup(selected)
	);

	function openGroupTile(group: CategoryFilterGroup) {
		groupChoice = { param: categoryParam, group };
	}

	function applyCategories(next: CategoryKey[]) {
		// Keep the group the user is in while the filter changes
		groupChoice = { param: toCategoryParam(next), group: openGroup };
		goto(categoryFilterHref(page.url, next), { keepFocus: true, noScroll: true });
	}

	function clearAll() {
		groupChoice = { param: null, group: 'all' };
		goto(categoryFilterHref(page.url, []), { keepFocus: true, noScroll: true });
	}
</script>

<div class="flex flex-col gap-3">
	<!-- Desktop: groups, then the categories of the open group -->
	<nav aria-label="Kategórie" class="hidden flex-col gap-3 md:flex">
		<div class="flex flex-wrap justify-center gap-3">
			<CategoryTile
				group="all"
				label="Všetko"
				pressed={openGroup === 'all' && selected.length === 0}
				size={64}
				class="w-24"
				onclick={clearAll}
			/>
			{#each CATEGORY_GROUPS as group (group.id)}
				<CategoryTile
					group={group.id}
					label={group.label}
					pressed={openGroup === group.id}
					count={selectedInGroup(selected, group.id)}
					size={64}
					class="w-24"
					onclick={() => openGroupTile(group.id)}
				/>
			{/each}
		</div>

		{#if openGroup !== 'all'}
			<div
				transition:slide={{ duration: 200 }}
				class="flex flex-wrap justify-center gap-2 rounded-2xl border border-border bg-card p-3"
			>
				{#each categoriesInGroup(openGroup) as cat (cat.key)}
					<CategoryTile
						category={cat.key}
						label={cat.label}
						pressed={selected.includes(cat.key)}
						size={56}
						class="w-24"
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
		<div
			class="flex flex-wrap items-center gap-2 md:justify-center"
			transition:slide={{ duration: 150 }}
		>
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

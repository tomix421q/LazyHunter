<script lang="ts" module>
	import type { CategoryColor } from '$lib/utils/categories';

	// Hand-drawn look (wobbly stroke, offset fill). Turn off to get the clean line style.
	const SKETCH = true;
	// Below this icon size the wobble smears the stroke, so small icons stay clean
	const SKETCH_MIN_ICON_PX = 28;

	// Literal class names so Tailwind generates them
	const COLOR_CLASS: Record<CategoryColor, string> = {
		fresh: 'bg-cat-fresh text-cat-fresh-foreground',
		pantry: 'bg-cat-pantry text-cat-pantry-foreground',
		frozen: 'bg-cat-frozen text-cat-frozen-foreground',
		treats: 'bg-cat-treats text-cat-treats-foreground',
		diet: 'bg-cat-diet text-cat-diet-foreground',
		drugstore: 'bg-cat-drugstore text-cat-drugstore-foreground',
		home: 'bg-cat-home text-cat-home-foreground',
		none: 'bg-cat-none text-cat-none-foreground'
	};
</script>

<script lang="ts">
	import { cn } from '$lib/utils';
	import { categoryInfo, type CategoryFilterGroup } from '$lib/utils/categories';
	import { CATEGORY_ICONS, GROUP_ICONS } from '$lib/utils/categoryIcons';

	type Props = {
		/** Category value from the API; a missing or unknown one shows grey "Ostatné". */
		category?: string | null;
		/** Group tile icon instead of a category ("all" = Všetko). */
		group?: CategoryFilterGroup;
		/** Tile size in px; the drawing takes a bit over half of it. */
		size?: number;
		class?: string;
	};

	let { category, group, size = 52, class: className }: Props = $props();

	const filterId = $props.id();

	let color = $derived<CategoryColor>(
		group ? (group === 'all' ? 'none' : group) : categoryInfo(category).group
	);
	let shapes = $derived(group ? GROUP_ICONS[group] : CATEGORY_ICONS[categoryInfo(category).key]);
	let iconPx = $derived(Math.round(size * 0.56));
	let sketch = $derived(SKETCH && iconPx >= SKETCH_MIN_ICON_PX);
	let filter = $derived(sketch ? `url(#${filterId})` : undefined);
</script>

<span
	aria-hidden="true"
	class={cn('inline-flex shrink-0 items-center justify-center rounded-[30%]', COLOR_CLASS[color], className)}
	style:width="{size}px"
	style:height="{size}px"
>
	<!-- text-inherit: the base `* { text-foreground }` rule would turn currentColor black -->
	<svg
		width={iconPx}
		height={iconPx}
		viewBox="0 0 24 24"
		class="overflow-visible text-inherit [&_*]:text-inherit"
	>
		{#if sketch}
			<defs>
				<filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
					<feTurbulence type="fractalNoise" baseFrequency="0.14" numOctaves="2" seed="7" />
					<feDisplacementMap in="SourceGraphic" scale="1.2" />
				</filter>
			</defs>
		{/if}
		<g
			fill="currentColor"
			fill-opacity={sketch ? 0.3 : 0.18}
			transform={sketch ? 'translate(1.4 1.6)' : undefined}
			{filter}
		>
			{#each shapes as shape, i (i)}
				{#if shape.fill}<path d={shape.d} />{/if}
			{/each}
		</g>
		<g
			fill="none"
			stroke="currentColor"
			stroke-width={sketch ? 1.6 : 1.75}
			stroke-linecap="round"
			stroke-linejoin="round"
			{filter}
		>
			{#each shapes as shape, i (i)}
				<path d={shape.d} />
			{/each}
		</g>
	</svg>
</span>

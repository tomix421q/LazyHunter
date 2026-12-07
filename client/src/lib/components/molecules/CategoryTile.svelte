<script lang="ts">
	import { Check } from '@lucide/svelte';
	import CategoryIcon from '$lib/components/atoms/CategoryIcon.svelte';
	import { cn } from '$lib/utils';
	import type { CategoryGroupId } from '$lib/utils/categories';

	type Props = {
		label: string;
		/** Category value (category tile) … */
		category?: string | null;
		/** … or group id (group tile). */
		group?: CategoryGroupId | 'all';
		/** Selected category or open group: green ring, bold label. */
		pressed?: boolean;
		/** Number in the corner (selected categories inside a group); a check when pressed without one. */
		count?: number;
		size?: number;
		class?: string;
		onclick: () => void;
	};

	let {
		label,
		category,
		group,
		pressed = false,
		count = 0,
		size = 52,
		class: className,
		onclick
	}: Props = $props();
</script>

<button
	type="button"
	aria-pressed={pressed}
	{onclick}
	class={cn(
		'group/tile flex flex-col items-center gap-1.5 rounded-xl p-1 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring',
		className
	)}
>
	<span class="relative">
		<CategoryIcon
			{category}
			{group}
			{size}
			class={cn(
				'transition-[box-shadow,transform] duration-150 ease-out group-hover/tile:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover/tile:translate-y-0',
				pressed && 'ring-2 ring-primary ring-offset-2 ring-offset-background'
			)}
		/>
		{#if count > 0}
			<span
				class="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground"
				>{count}</span
			>
		{:else if pressed && category}
			<span
				class="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground"
			>
				<Check class="size-3" strokeWidth={3} />
			</span>
		{/if}
	</span>
	<span
		class={cn(
			'text-xs leading-tight hyphens-auto break-words',
			pressed ? 'font-bold text-primary' : 'font-medium text-foreground'
		)}>{label}</span
	>
</button>

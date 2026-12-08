<!--
	Tooltip that opens on hover and keyboard focus (desktop) and on tap (touch screens).
	bits-ui tooltips ignore touch on purpose, so a tap toggles `open` here; it stays open at least
	2 s, then tapping elsewhere closes it (tapping the trigger again closes it at any time).
	Usage: <TapTooltip text="9,99 zł">≈ 2.35 €</TapTooltip>
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import { cn } from '$lib/utils.js';

	let {
		text,
		children,
		class: className,
		title
	}: { text: string; children: Snippet; class?: string; title?: string } = $props();

	// After a tap the tooltip stays open at least this long: on touch, bits-ui closes it right
	// away (the `pointerleave` that follows every tap), so it would only flash.
	const MIN_TOUCH_OPEN_MS = 2000;

	let open = $state(false);
	let keepOpenUntil = 0;

	function toggleOnTouch(event: PointerEvent) {
		if (event.pointerType !== 'touch') return;
		open = !open;
		keepOpenUntil = open ? Date.now() + MIN_TOUCH_OPEN_MS : 0;
	}

	function setOpen(next: boolean) {
		if (!next && Date.now() < keepOpenUntil) return;
		open = next;
	}
</script>

<Tooltip.Provider delayDuration={200}>
	<Tooltip.Root bind:open={() => open, setOpen} disableCloseOnTriggerClick>
		<Tooltip.Trigger
			type="button"
			class={cn('cursor-help text-left underline decoration-dotted underline-offset-4', className)}
			{title}
			onpointerup={toggleOnTouch}
		>
			{@render children()}
		</Tooltip.Trigger>
		<Tooltip.Content>{text}</Tooltip.Content>
	</Tooltip.Root>
</Tooltip.Provider>

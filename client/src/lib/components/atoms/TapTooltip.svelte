<!--
	Tooltip that opens on hover and keyboard focus (desktop) and on tap (touch screens).
	bits-ui tooltips ignore touch on purpose, so a tap toggles `open` here; tapping elsewhere closes it.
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

	let open = $state(false);

	function toggleOnTouch(event: PointerEvent) {
		if (event.pointerType === 'touch') open = !open;
	}
</script>

<Tooltip.Provider delayDuration={200}>
	<Tooltip.Root bind:open disableCloseOnTriggerClick>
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

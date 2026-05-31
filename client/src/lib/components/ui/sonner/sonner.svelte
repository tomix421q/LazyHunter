<script lang="ts">
	import { Toaster as Sonner, type ToasterProps as SonnerProps } from 'svelte-sonner';
	import { mode } from 'mode-watcher';
	import Loader2Icon from '@lucide/svelte/icons/loader-2';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import OctagonXIcon from '@lucide/svelte/icons/octagon-x';
	import InfoIcon from '@lucide/svelte/icons/info';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';

	let { ...restProps }: SonnerProps = $props();
</script>

<Sonner
	theme={mode.current}
	class="toaster group"
	style="--normal-bg: var(--color-popover); --normal-text: var(--color-popover-foreground); --normal-border: var(--color-border);"
	{...restProps}
>
	{#snippet loadingIcon()}
		<Loader2Icon class="size-4 animate-spin stroke-yellow-500 stroke-3" />
	{/snippet}
	{#snippet successIcon()}
		<CircleCheckIcon class="size-4 stroke-primary stroke-3" />
	{/snippet}
	{#snippet errorIcon()}
		<OctagonXIcon class="size-4 stroke-destructive stroke-3" />
	{/snippet}
	{#snippet infoIcon()}
		<InfoIcon class="size-4 stroke-blue-500 stroke-3" />
	{/snippet}
	{#snippet warningIcon()}
		<TriangleAlertIcon class="size-4 stroke-orange-500 stroke-3" />
	{/snippet}
</Sonner>

<!--
	One offer as a compact row (list view of the shop page): heart, photo, shop and countdown, name, prices.
	The full details stay in CardProduct (grid view).
-->
<script lang="ts">
	import { PUBLIC_API_URL } from '$env/static/public';
	import type { components } from '$lib/api/apiSchema';
	import { Badge } from '$lib/components/ui/badge';
	import TapTooltip from '$lib/components/atoms/TapTooltip.svelte';
	import AddToListButton from '$lib/components/molecules/AddToListButton.svelte';
	import { storeCountry, storeLabel } from '$lib/utils/stores';
	import { formatLocalPrice } from '$lib/utils/localPrice';
	import { offerCountdown } from '$lib/utils/offerCountdown';

	type ProductType = components['schemas']['Product'];

	let {
		item,
		isInList
	}: { item: ProductType; isInList: { productPriceId: number; id: string } | undefined } = $props();

	let imageFailed = $state(false);
	let productImage = $derived(
		item.linkToPhoto && !imageFailed ? `${PUBLIC_API_URL}${item.linkToPhoto}` : '/noImg.png'
	);
	let country = $derived(storeCountry(item.storeName));
	let localPriceText = $derived(formatLocalPrice(item));
</script>

<article
	class="flex items-center gap-2 rounded-xl border border-border bg-card p-2 text-card-foreground shadow-sm sm:gap-3 sm:p-3"
>
	<AddToListButton productId={item.id} {isInList} class="shrink-0" />

	<img
		src={productImage}
		alt={item.productName}
		onerror={() => (imageFailed = true)}
		loading="lazy"
		class="size-14 shrink-0 rounded-sm object-contain sm:size-16"
	/>

	<div class="min-w-0 flex-1">
		<p class="truncate text-[10px] font-bold tracking-tight text-muted-foreground sm:text-[11px]">
			<span class="tracking-wider text-chart-1">{storeLabel(item.storeName)}</span>
			{#if country}
				<Badge variant="outline" class="h-4 px-1 text-[9px]">{country}</Badge>
			{/if}
			<span class="text-chart-1">·</span>
			<span class="text-destructive uppercase"
				>{offerCountdown(item.validFrom, item.validUntil)}</span
			>
		</p>
		{#if item.translatedName}
			<TapTooltip
				text={item.translatedName}
				class="text-sm leading-5 font-extrabold text-chart-3 sm:text-base"
			>
				<span class="line-clamp-2">{item.productName}</span>
			</TapTooltip>
		{:else}
			<p
				class="line-clamp-2 text-sm leading-5 font-extrabold text-chart-3 sm:text-base"
				title={item.productName}
			>
				{item.productName}
			</p>
		{/if}
		{#if item.unit || item.amount !== null}
			<p class="truncate text-xs text-muted-foreground">
				{item.unit ?? ''}{#if item.amount !== null}/{item.amount}ks{/if}
			</p>
		{/if}
	</div>

	<div class="shrink-0 text-right">
		<p class="text-lg leading-6 font-extrabold text-destructive sm:text-xl">
			{#if localPriceText}
				<!-- EUR is an approximate conversion; the shop charges the local price -->
				<TapTooltip text={localPriceText}>
					<span class="font-normal">&asymp;</span>{item.price}<span class="font-normal">&euro;</span
					>
				</TapTooltip>
			{:else}
				{item.price}<span class="font-normal">&euro;</span>
			{/if}
		</p>
		<p class="text-xs">
			{#if item.discountPercentage}
				<span class="font-extrabold">{item.discountPercentage}</span>
			{/if}
			{#if item.originalPrice}
				<span class="ml-1 line-through decoration-destructive decoration-[1.5px]"
					>{#if localPriceText}&asymp;{/if}{item.originalPrice}</span
				>
			{/if}
		</p>
	</div>
</article>

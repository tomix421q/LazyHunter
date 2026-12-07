<script lang="ts">
	import { PUBLIC_API_URL } from '$env/static/public';
	import type { components } from '$lib/api/apiSchema';
	import { Badge } from '$lib/components/ui/badge';
	import TapTooltip from '$lib/components/atoms/TapTooltip.svelte';
	import AddToListButton from '$lib/components/molecules/AddToListButton.svelte';
	import { storeCountry, storeLabel } from '$lib/utils/stores';
	import { formatLocalPrice } from '$lib/utils/localPrice';
	import { offerCountdown } from '$lib/utils/offerCountdown';
	import CategoryIcon from '$lib/components/atoms/CategoryIcon.svelte';
	import { categoryInfo } from '$lib/utils/categories';

	type ProductType = components['schemas']['Product'];

	let {
		item,
		isInList
	}: { item: ProductType; isInList: { productPriceId: number; id: string } | undefined } = $props();

	let productImage = $state('/noImg.png');

	function handleImageError() {
		productImage = '/noImg.png';
	}

	let country = $derived(storeCountry(item.storeName));
	let localPriceText = $derived(formatLocalPrice(item));

	$effect(() => {
		productImage = item.linkToPhoto ? `${PUBLIC_API_URL}${item.linkToPhoto}` : '/noImg.png';
	});

	// $inspect(activeListId);
</script>

<main
	class="group relative flex h-full w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-lg ring-1 ring-chart-5 drop-shadow-2xl transition-all hover:shadow-md sm:max-h-[400px] sm:min-h-[300px] sm:flex-row"
>
	<!-- Action button -->
	<AddToListButton productId={item.id} {isInList} class="absolute top-1.5 left-1.5" />

	<!--  -->
	<!-- Picture zone -->
	<div
		class="relative flex aspect-square w-[50%] shrink-0 items-center justify-center p-2 sm:h-full sm:p-4"
	>
		<img
			src={productImage}
			alt={item.productName}
			onerror={handleImageError}
			loading="lazy"
			class=" h-full w-full rounded-sm object-contain drop-shadow-2xl"
		/>
	</div>

	<!--  -->
	<!-- Content -->
	<article class="flex h-full w-full flex-col justify-between p-2 max-sm:p-2">
		<!-- Header -->
		<section class="flex flex-col justify-between text-muted">
			<p class="text-[10px] font-bold tracking-tight text-muted-foreground sm:text-[11px]">
				<span class="tracking-wider text-chart-1">{storeLabel(item.storeName)}</span>
				{#if country}
					<Badge variant="outline" class="h-4 px-1 text-[9px]">{country}</Badge>
				{/if}
				<span class="text-chart-1">·</span>
				<span class="text-destructive uppercase"
					>{offerCountdown(item.validFrom, item.validUntil)}</span
				>
			</p>
			<p class="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground sm:text-xs">
				<CategoryIcon category={item.category} size={26} />
				{categoryInfo(item.category).label}
			</p>
		</section>

		<!-- Name Core -->
		<section class="mt-1.5 h-full sm:mt-4">
			{#if item.translatedName}
				<TapTooltip
					text={item.translatedName}
					class="text-sm leading-5 font-extrabold text-chart-3 sm:text-xl"
				>
					<!-- Clamp inside the button: line-clamp on a <button> is unreliable in Safari -->
					<span class="line-clamp-3">{item.productName}</span>
				</TapTooltip>
			{:else}
				<p
					class="line-clamp-3 text-sm leading-5 font-extrabold text-chart-3 sm:text-xl"
					title={item.productName}
				>
					{item.productName}
				</p>
			{/if}
			<div class="text-xs font-normal text-muted-foreground sm:text-sm">
				<p>
					<span>
						{item.unit}
					</span>
					{#if item.amount !== null}
						<span>/{item.amount}ks</span>
					{/if}
				</p>

				<p class="">{item.unitPrice}</p>
			</div>
			<div class="relative mt-4 w-full gap-0.5 max-sm:flex">
				<div class="flex items-end justify-between">
					<h1 class="text-xl font-extrabold text-destructive font-stretch-150% sm:text-3xl">
						{#if localPriceText}
							<!-- EUR is an approximate conversion; the shop charges the local price -->
							<TapTooltip text={localPriceText}>
								<span class="font-normal">&asymp;</span>
								{item.price}<span class=" text-lg font-normal text-destructive">&euro;</span>
							</TapTooltip>
						{:else}
							{item.price}<span class=" text-lg font-normal text-destructive">&euro;</span>
						{/if}
					</h1>
					<p class="absolute right-0 text-xs font-extrabold sm:text-sm">
						{item.discountPercentage}
					</p>
				</div>

				<p class="line-through decoration-destructive decoration-[2px] max-sm:text-sm">
					{#if localPriceText && item.originalPrice}&asymp;{/if}
					{item.originalPrice}
				</p>
			</div>
		</section>
		<span class="mb-1 text-xs text-muted-foreground capitalize max-sm:mt-2">{item.moreInfo}</span>
		<span class="text-right text-xs font-bold tracking-wider text-muted-foreground italic"
			>s.{item.page}
		</span>
	</article>
</main>

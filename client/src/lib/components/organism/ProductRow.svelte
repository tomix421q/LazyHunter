<!--
	One offer as a compact row (list view of the shop page): heart, photo, shop and countdown, name, prices.
	Tapping the row expands the details the grid card (CardProduct) shows: bigger photo, category,
	unit price, leaflet note, validity and page; for a złoty offer also the Slovak name and the złoty price.
-->
<script lang="ts">
	import { ChevronDown } from '@lucide/svelte';
	import { PUBLIC_API_URL } from '$env/static/public';
	import type { components } from '$lib/api/apiSchema';
	import { Badge } from '$lib/components/ui/badge';
	import CategoryIcon from '$lib/components/atoms/CategoryIcon.svelte';
	import AddToListButton from '$lib/components/molecules/AddToListButton.svelte';
	import { storeCountry, storeLabel } from '$lib/utils/stores';
	import { formatLocalPrice } from '$lib/utils/localPrice';
	import { offerCountdown } from '$lib/utils/offerCountdown';
	import { categoryInfo } from '$lib/utils/categories';
	import { dateTimmeUTCformatter2 } from '$lib/utils/help';

	type ProductType = components['schemas']['Product'];

	let {
		item,
		isInList
	}: { item: ProductType; isInList: { productPriceId: number; id: string } | undefined } = $props();

	let open = $state(false);
	let imageFailed = $state(false);
	let productImage = $derived(
		item.linkToPhoto && !imageFailed ? `${PUBLIC_API_URL}${item.linkToPhoto}` : '/noImg.png'
	);
	let country = $derived(storeCountry(item.storeName));
	let localPriceText = $derived(formatLocalPrice(item));
	let localOriginalPriceText = $derived(
		formatLocalPrice({ localPrice: item.localOriginalPrice, localCurrency: item.localCurrency })
	);
	let validity = $derived(
		`${dateTimmeUTCformatter2(new Date(item.validFrom))} – ${dateTimmeUTCformatter2(new Date(item.validUntil))}`
	);
</script>

<article class="rounded-xl border border-border bg-card text-card-foreground shadow-sm">
	<div class="flex items-center gap-2 p-2 sm:gap-3 sm:p-3">
		<AddToListButton productId={item.id} {isInList} class="shrink-0" />

		<button
			type="button"
			class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left sm:gap-3"
			aria-expanded={open}
			onclick={() => (open = !open)}
		>
			<img
				src={productImage}
				alt={item.productName}
				onerror={() => (imageFailed = true)}
				loading="lazy"
				class="size-14 shrink-0 rounded-sm object-contain sm:size-16"
			/>

			<span class="min-w-0 flex-1">
				<!-- Spans the name and price columns so the countdown is not cut off; on a very narrow
				     screen the countdown wraps to its own line instead of being truncated -->
				<span
					class="flex flex-wrap items-center gap-x-1 text-[10px] font-bold tracking-tight text-muted-foreground sm:text-[11px]"
				>
					<span class="flex min-w-0 items-center gap-1">
						<span class="truncate tracking-wider text-chart-1">{storeLabel(item.storeName)}</span>
						{#if country}
							<Badge variant="outline" class="h-4 shrink-0 px-1 text-[9px]">{country}</Badge>
						{/if}
						<span class="text-chart-1">·</span>
					</span>
					<span class="whitespace-nowrap text-destructive uppercase"
						>{offerCountdown(item.validFrom, item.validUntil)}</span
					>
				</span>

				<span class="flex items-center gap-2 sm:gap-3">
					<span class="min-w-0 flex-1">
						<span
							class="line-clamp-2 text-sm leading-5 font-extrabold text-chart-3 sm:text-base"
							title={item.productName}
						>
							{item.productName}
						</span>
						{#if item.unit || item.amount !== null}
							<span class="block truncate text-xs text-muted-foreground">
								{item.unit ?? ''}{#if item.amount !== null}/{item.amount}ks{/if}
							</span>
						{/if}
					</span>

					<span class="shrink-0 text-right">
						<!-- EUR of a złoty offer is an approximate conversion; the złoty price is in the details -->
						<span class="block text-lg leading-6 font-extrabold text-destructive sm:text-xl">
							{#if localPriceText}<span class="font-normal">&asymp;</span>{/if}{item.price}<span
								class="font-normal">&euro;</span
							>
						</span>
						<span class="block text-xs">
							{#if item.discountPercentage}
								<span class="font-extrabold">{item.discountPercentage}</span>
							{/if}
							{#if item.originalPrice}
								<span class="ml-1 line-through decoration-destructive decoration-[1.5px]"
									>{#if localPriceText}&asymp;{/if}{item.originalPrice}</span
								>
							{/if}
						</span>
					</span>
				</span>
			</span>

			<ChevronDown
				aria-hidden="true"
				class={`size-4 shrink-0 stroke-muted-foreground transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
			/>
		</button>
	</div>

	{#if open}
		<div class="flex gap-3 border-t border-border p-3 text-sm">
			<img
				src={productImage}
				alt=""
				class="size-28 shrink-0 rounded-sm object-contain sm:size-36"
			/>
			<div class="flex min-w-0 flex-col gap-1.5">
				{#if item.translatedName}
					<p>
						<span class="block text-xs text-muted-foreground">Po slovensky</span>
						<span class="font-semibold">{item.translatedName}</span>
					</p>
				{/if}
				{#if localPriceText}
					<p>
						<span class="block text-xs text-muted-foreground">Cena v obchode</span>
						<span class="font-semibold">{localPriceText}</span>
						{#if localOriginalPriceText}
							<span class="ml-1 text-muted-foreground line-through">{localOriginalPriceText}</span>
						{/if}
					</p>
				{/if}
				{#if item.category}
					<p class="flex items-center gap-1.5 text-muted-foreground">
						<CategoryIcon category={item.category} size={22} />
						{categoryInfo(item.category).label}
					</p>
				{/if}
				{#if item.unitPrice}
					<p>{item.unitPrice}</p>
				{/if}
				{#if item.moreInfo}
					<p class="text-muted-foreground first-letter:uppercase">{item.moreInfo}</p>
				{/if}
				<p class="text-xs text-muted-foreground">Platí {validity} · leták s. {item.page}</p>
			</div>
		</div>
	{/if}
</article>

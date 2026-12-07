<!--
	Heart button that adds an offer to the shopping list or removes it (form actions of the shop page).
	Usage: <AddToListButton productId={item.id} {isInList} class="absolute top-1.5 left-1.5" />
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { Heart } from '@lucide/svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import { listProductStore, menuManager } from '$lib/store.svelte';
	import type { ListType } from '$lib/utils/types';
	import { cn } from '$lib/utils.js';

	let {
		productId,
		isInList: initialInList,
		class: className
	}: {
		productId: number;
		isInList: { productPriceId: number; id: string } | undefined;
		class?: string;
	} = $props();

	let isSaving = $state(false);
	let localActiveListId = $state<string | undefined>(undefined);
	let activeListId = $derived(
		localActiveListId !== undefined ? localActiveListId : initialInList?.id
	);

	const listType: Extract<ListType, 'shoppingList' | 'aiList'> = 'shoppingList';
</script>

<form
	method="POST"
	use:enhance={({ formData }) => {
		isSaving = true;
		formData.set('productId', activeListId ? activeListId : String(productId));
		formData.set('listType', listType);

		return async ({ result }) => {
			isSaving = false;
			if (result.type === 'success' && result.data) {
				if (activeListId) {
					const updatedItems = listProductStore.items.filter(
						(i: any) => Number(i.productPriceId) !== Number(productId)
					);
					listProductStore.setItems(updatedItems);
					localActiveListId = undefined;
				} else {
					listProductStore.setItems([...listProductStore.items, result.data!.item]);
					localActiveListId = (result.data as any).item.id;
				}
				toast.success(result.data?.message as string);
			} else if (result.type === 'failure' && result.data) {
				toast.error((result.data?.message as string) || 'Chyba servera');
			} else if (result.type === 'redirect') {
				toast.warning('Neautorizovaný uživatel ↪');
				goto('/user');
			} else {
				toast('Ups, niečo zlyhalo.');
			}
			menuManager.closeAll();
		};
	}}
	class={cn(
		'z-50 **:stroke-3 **:transition-all **:duration-150 **:ease-in *:hover:bg-gray-900',
		className
	)}
>
	<Button
		type="submit"
		size="icon"
		variant="secondary"
		title={activeListId ? 'Odobrať zo zoznamu' : 'Pridať do zoznamu'}
		class="*:size-5!"
		formaction={activeListId !== undefined ? '?/removeProduct' : '?/addToList'}
		disabled={isSaving}
	>
		<Heart
			class="stroke-destructive {activeListId ? 'fill-destructive' : ''} {isSaving
				? 'animate-pulse'
				: ''}"
		/>
	</Button>
</form>

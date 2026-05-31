export const globalStatesStore = $state({
	isCategoryFilterOpen: false,
	selectedCategoriesStore: [] as String[]
});
class OpenListManager {
	activeId = $state<number | null>(null);

	toggle(id: number) {
		if (this.activeId === id) {
			this.activeId = null;
		} else {
			this.activeId = id;
		}
	}

	closeAll() {
		this.activeId = null;
	}
}

class ProductsListsStore {
	items = $state<any[]>([]);
	isLoading = $state(false);
	totalCount = $derived(this.items.length);

	private getUniqueItems(array: any[]) {
		const seen = new Set();
		return array.filter((item) => {
			if (!item || item.id) return true;

			const duplicate = seen.has(item.id);
			seen.add(item.id);
			return !duplicate;
		});
	}

	setItems(newItems: any['items']) {
		this.items = newItems;
	}

	addItems(newItems: any[]) {
		const combined = [...this.items, ...newItems];
		this.items = this.getUniqueItems(combined);
	}
}

class UserProfileStore {
	user = $state<any | null>(null);

	setUser(userUpdate: any | null | undefined) {
		if (userUpdate === undefined) {
			this.user = null;
		} else {
			this.user = userUpdate;
		}
	}
}

export const menuManager = new OpenListManager();
export const listProductStore = new ProductsListsStore();
export const userProfileStore = new UserProfileStore();

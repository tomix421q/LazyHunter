<script lang="ts">
	import { ShoppingBasket, Store, User, UserCheck } from '@lucide/svelte';
	import Separator from '../ui/separator/separator.svelte';
	import { Button } from '../ui/button';
	import { page } from '$app/state';
	import { authClient } from '$lib/auth-client';

	const session = authClient.useSession();
	let actualPathName = $derived(page.url.pathname);

	// Mobile: icon links instead of a menu; the logo leads home. `section` marks every page
	// that belongs to the link, e.g. a single shop under "Obchody". `line` sizes the current-page
	// line: under the whole icon, or for UserCheck (figure left, tick right) under the figure only,
	// which sits 3.5px left of the icon's center, so the line looks straight.
	const lineUnderIcon = 'after:w-7';
	let mobileLinks = $derived([
		{ href: '/allshops/all', section: '/allshops', label: 'Obchody', icon: Store, signedIn: false, line: lineUnderIcon },
		{ href: '/lists', section: '/lists', label: 'Nákupný zoznam', icon: ShoppingBasket, signedIn: false, line: lineUnderIcon },
		$session.data?.user
			? { href: '/user', section: '/user', label: 'Prihlásený používateľ', icon: UserCheck, signedIn: true, line: 'after:w-5 after:-ml-[3.5px]' }
			: { href: '/user', section: '/user', label: 'Používateľ', icon: User, signedIn: false, line: lineUnderIcon }
	]);

	const isInSection = (section: string) =>
		actualPathName === section || actualPathName.startsWith(`${section}/`);

	const glow_active = 'drop-shadow-[5px_5px_10px_rgba(62,180,137,0.9)]';

	const style_hover = `border-t-4 border-chart-5/30 hover:border-chart-2 ease-out text-chart-4! hover:text-primary! transition-colors duration-100 hover:drop-shadow-[5px_5px_10px_rgba(62,180,137,0.8)]`;

	function style_active(pathname: string) {
		return actualPathName === pathname ? `border-chart-2 border-chart-2! ${glow_active}` : '';
	}
</script>

<main
	class="z-50 mb-6 flex w-full justify-between bg-linear-to-b from-chart-5/30 to-background text-lg font-semibold"
>
	<div class={`${style_hover} ${style_active('/')}  flex`}>
		<a href="/" class="mr-3 flex items-center"
			><img src="/logo.png" alt="logo" class="size-12 lg:size-16" />
			<Separator orientation="vertical" class="my-auto mr-3 h-[50%]! bg-chart-5" />
			<p class="tracking-widest text-chart-4 text-shadow-lg">
				<span class="text-xl font-extrabold text-primary/70 lg:text-2xl">L</span>azy<span
					class="text-xl font-extrabold text-primary/70 lg:text-2xl">H</span
				>unter
			</p></a
		>
	</div>

	<!--  -->
	<!-- DESKTOP -->
	<div
		class="hidden justify-center text-sm tracking-wide uppercase **:flex **:items-center **:hover:text-primary lg:flex"
	>
		<a
			href="/allshops/all"
			class={`${style_hover} ${style_active('/allshops/all')}  relative h-full px-4 `}>Obchody</a
		>
		<a href="/lists" class={`${style_hover} ${style_active('/lists')}  h-full px-4 `}
			>Moje zoznamy</a
		>

		<Button
			href="/user"
			title="Uzivatel"
			variant="ghost"
			size="icon-sm"
			class={`${style_hover} ${style_active('/user')} h-full rounded-none bg-transparent! px-10`}
			>{#if $session.data?.user}
				<UserCheck class="size-8 stroke-primary stroke-3" />
			{:else}
				<User class="size-8 stroke-3" />
			{/if}</Button
		>
	</div>

	<!--  -->
	<!-- MOBILE -->
	<!-- 44px buttons keep the tap area; the active page gets a short line under its icon -->
	<nav aria-label="Hlavná navigácia" class="mr-2 flex items-center gap-1 self-center lg:hidden">
		{#each mobileLinks as link (link.href)}
			{@const active = isInSection(link.section)}
			<Button
				href={link.href}
				variant="ghost"
				size="icon"
				aria-label={link.label}
				title={link.label}
				aria-current={active ? 'page' : undefined}
				class={`relative size-11 ${active ? `after:absolute after:bottom-0 after:left-1/2 after:h-0.5 after:-translate-x-1/2 after:rounded-full after:bg-primary ${link.line}` : ''}`}
			>
				<!-- color on the icon itself: the base `* { text-foreground }` rule stops it inheriting -->
				<link.icon class={`size-7 stroke-[2.5] ${active || link.signedIn ? 'stroke-primary' : ''}`} />
			</Button>
		{/each}
	</nav>
</main>

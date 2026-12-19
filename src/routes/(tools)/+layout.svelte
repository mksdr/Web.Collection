<script lang="ts">
	import { page } from '$app/state';
	import { SITE_NAME, extractToolSlugFromRouteId, findToolBySlug } from '#lib/catalog.ts';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const currentTool = $derived.by(() => {
		const slug = extractToolSlugFromRouteId(page.route.id);
		return slug ? findToolBySlug(slug) : undefined;
	});
</script>

<svelte:head>
	<title>{currentTool ? `${currentTool.title} | ${SITE_NAME}` : SITE_NAME}</title>
	{#if currentTool}
		<meta name="description" content={currentTool.description} />
	{/if}
</svelte:head>

<SiteHeader />

<main class="tool-main">
	{@render children()}
</main>

<style>
	.tool-main {
		max-inline-size: var(--content-max-inline);
		margin-inline: auto;
		padding-block: var(--space-lg);
		padding-inline: var(--space-md);
	}
</style>

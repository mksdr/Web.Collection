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

<main class="site-container page-main" id="main-content" tabindex="-1">
	{#if currentTool}
		<header class="tool-intro">
			<h1>{currentTool.title}</h1>
			<p class="page-description">{currentTool.description}</p>
		</header>
	{/if}
	{@render children()}
</main>

<style>
	.tool-intro {
		margin-block-end: var(--space-xl);
	}
</style>

<script lang="ts">
	import { SITE_DESCRIPTION, SITE_NAME, tools } from '#lib/catalog.ts';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import Catalog from './Catalog.svelte';
</script>

<svelte:head>
	<title>{SITE_NAME}</title>
	<meta name="description" content={SITE_DESCRIPTION} />
</svelte:head>

<SiteHeader isHome />

<main class="site-container page-main" id="main-content" tabindex="-1">
	<h1>앱 모음</h1>
	<Catalog entries={tools} />
</main>

<script lang="ts">
	import { resolve } from '$app/paths';
	import { SITE_NAME } from '#lib/catalog.ts';
	import ThemeToggle from './ThemeToggle.svelte';

	let { isHome = false }: { isHome?: boolean } = $props();
</script>

<header class="site-header">
	<div class="header-inner">
		<a class="site-brand" href={resolve('/')} aria-current={isHome ? 'page' : undefined}>
			{SITE_NAME}
		</a>
		<ThemeToggle />
	</div>
</header>

<style>
	.site-header {
		border-block-end: 1px solid var(--color-border);
		background-color: var(--color-bg);
	}

	.header-inner {
		display: flex;
		flex-wrap: wrap;
		align-items: safe center;
		justify-content: space-between;
		gap: var(--space-sm) var(--space-md);
		max-inline-size: var(--content-max-inline);
		margin-inline: auto;
		padding-block: var(--space-sm);
		padding-inline: var(--space-md);
	}

	.site-brand {
		display: inline-flex;
		align-items: safe center;
		min-block-size: 2rem;
		color: var(--color-text);
		font-weight: 700;
		font-size: 1.125rem;
		text-decoration: none;
	}

	.site-brand:hover {
		color: var(--color-accent);
	}

	.site-brand[aria-current='page'] {
		text-decoration: underline;
		text-decoration-thickness: 2px;
	}
</style>

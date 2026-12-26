<script lang="ts">
	import { resolve } from '$app/paths';
	import { SITE_NAME } from '#lib/catalog.ts';
	import ThemeToggle from './ThemeToggle.svelte';

	let { isHome = false }: { isHome?: boolean } = $props();
</script>

<header class="site-header">
	<a class="skip-link button" href="#main-content">본문으로 건너뛰기</a>
	<div class="site-container header-inner">
		<a class="site-brand" href={resolve('/')} aria-current={isHome ? 'page' : undefined}>
			<span class="brand-mark" aria-hidden="true"></span>
			{SITE_NAME}
		</a>
		<ThemeToggle />
	</div>
</header>

<style>
	.site-header {
		border-block-end: 1px solid var(--color-border);
		background-color: var(--color-surface);
	}

	.skip-link {
		position: fixed;
		z-index: 1;
		inset-block-start: var(--space-sm);
		inset-inline-start: var(--page-gutter);
		translate: 0 calc(-100% - var(--space-md));
	}

	.skip-link:focus {
		translate: 0;
	}

	.header-inner {
		display: flex;
		flex-wrap: wrap;
		align-items: safe center;
		justify-content: space-between;
		gap: var(--space-sm);
		padding-block: var(--space-sm);
	}

	.site-brand {
		display: inline-flex;
		align-items: safe center;
		gap: var(--space-sm);
		min-block-size: var(--control-size);
		color: var(--color-text);
		font-weight: var(--weight-bold);
		font-size: var(--text-body);
		letter-spacing: -0.025em;
		text-decoration: none;
	}

	.brand-mark {
		display: grid;
		place-items: center;
		flex: none;
		inline-size: 1.75rem;
		aspect-ratio: 1;
		border: 1px solid var(--color-accent);
		border-radius: var(--radius-sm);
		background-color: var(--color-accent);
		color: var(--color-accent-contrast);
	}

	.brand-mark::before {
		content: '';
		inline-size: 0.75rem;
		aspect-ratio: 1;
		border: 1px solid currentColor;
		border-block-end-width: 3px;
		border-inline-start-width: 3px;
		border-radius: 2px;
	}

	@media (max-width: 22rem) {
		.site-brand {
			gap: var(--space-xs);
			font-size: var(--text-sm);
		}

		.brand-mark {
			inline-size: 1.5rem;
		}
	}

	@media (hover: hover) {
		.site-brand:hover {
			color: var(--color-accent);
		}
	}
</style>

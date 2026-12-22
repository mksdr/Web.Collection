<script lang="ts">
	import { resolve } from '$app/paths';
	import { SITE_DESCRIPTION, SITE_NAME, tools } from '#lib/catalog.ts';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
</script>

<svelte:head>
	<title>{SITE_NAME}</title>
	<meta name="description" content={SITE_DESCRIPTION} />
</svelte:head>

<SiteHeader isHome />

<main class="site-container page-main" id="main-content" tabindex="-1">
	<h1>도구 모음</h1>
	<p class="page-description">{SITE_DESCRIPTION}</p>

	{#if tools.length > 0}
		<ul class="tool-grid" role="list">
			{#each tools as tool (tool.slug)}
				<li>
					<a
						class="tool-card surface-panel"
						href={resolve(tool.path)}
						aria-labelledby={`tool-${tool.slug}-title`}
					>
						<h2 id={`tool-${tool.slug}-title`}>{tool.title}</h2>
						<p>{tool.description}</p>
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="empty-state surface-panel">아직 등록된 도구가 없습니다.</p>
	{/if}
</main>

<style>
	.tool-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
		gap: var(--space-md);
		margin-block-start: var(--space-xl);
		padding: 0;
		list-style: none;
	}

	.tool-card {
		position: relative;
		display: block;
		min-block-size: 100%;
		padding: var(--panel-padding);
		color: var(--color-text);
		text-decoration: none;
		transition:
			background-color var(--motion-fast),
			border-color var(--motion-fast);
	}

	@media (hover: hover) {
		.tool-card:hover {
			border-color: var(--color-accent);
			background-color: var(--color-accent-soft);
		}
	}

	.tool-card::after {
		content: '';
		position: absolute;
		inset-block-start: calc(var(--panel-padding) + var(--space-xs));
		inset-inline-end: var(--panel-padding);
		inline-size: 0.6rem;
		aspect-ratio: 1;
		border-block-start: 2px solid var(--color-accent);
		border-inline-end: 2px solid var(--color-accent);
		rotate: 45deg;
	}

	.tool-card h2 {
		padding-inline-end: var(--space-lg);
	}

	.tool-card p {
		margin-block-start: var(--space-sm);
		color: var(--color-text-muted);
		font-size: var(--text-sm);
	}

	.empty-state {
		margin-block-start: var(--space-xl);
		padding: var(--panel-padding);
		border-style: dashed;
		color: var(--color-text-muted);
	}
</style>

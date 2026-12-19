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

<main class="home-main">
	<h1>도구 모음</h1>
	<p class="lead">{SITE_DESCRIPTION}</p>

	{#if tools.length > 0}
		<ul class="tool-grid" role="list">
			{#each tools as tool (tool.slug)}
				<li>
					<a class="tool-card-link" href={resolve(tool.path)}>
						<article class="tool-card">
							<h2>{tool.title}</h2>
							<p>{tool.description}</p>
						</article>
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="empty-state">아직 등록된 도구가 없습니다. 새 도구가 추가되면 이곳에 표시됩니다.</p>
	{/if}
</main>

<style>
	.home-main {
		max-inline-size: var(--content-max-inline);
		margin-inline: auto;
		padding-block: var(--space-lg);
		padding-inline: var(--space-md);
	}

	.lead {
		margin-block-start: var(--space-sm);
		color: var(--color-text-muted);
	}

	.tool-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
		gap: var(--space-md);
		margin-block-start: var(--space-lg);
		padding: 0;
		list-style: none;
	}

	.tool-card-link {
		display: block;
		block-size: 100%;
		color: inherit;
		text-decoration: none;
		border-radius: var(--radius-md);
	}

	.tool-card {
		container-type: inline-size;
		block-size: 100%;
		padding-block: var(--space-md);
		padding-inline: var(--space-md);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background-color: var(--color-surface);
	}

	.tool-card-link:hover .tool-card {
		border-color: var(--color-accent);
	}

	.tool-card h2 {
		font-size: 1.125rem;
	}

	.tool-card p {
		margin-block-start: var(--space-sm);
		color: var(--color-text-muted);
		font-size: 0.9375rem;
	}

	.empty-state {
		margin-block-start: var(--space-lg);
		padding-block: var(--space-lg);
		padding-inline: var(--space-md);
		border: 1px dashed var(--color-border);
		border-radius: var(--radius-md);
		background-color: var(--color-surface);
		color: var(--color-text-muted);
	}
</style>

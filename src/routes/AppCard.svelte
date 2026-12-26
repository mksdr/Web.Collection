<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ToolEntry } from '#lib/catalog.ts';

	let { entry }: { entry: ToolEntry } = $props();
</script>

<div class="app-card surface-panel">
	<span class="icon" aria-hidden="true">
		{#if entry.icon}
			<svg viewBox="0 0 32 32" fill="currentColor" fill-rule="evenodd">
				<path d={entry.icon} />
			</svg>
		{:else}
			{Array.from(entry.title)[0]}
		{/if}
	</span>
	<div>
		<div class="meta" id={`${entry.slug}-meta`}>
			{entry.category}
			{#if entry.status !== 'stable'}
				<span class="status">{entry.status === 'beta' ? '베타' : '실험'}</span>
			{/if}
		</div>
		<h2>
			<a
				href={resolve(entry.path)}
				aria-describedby={`${entry.slug}-meta ${entry.slug}-description`}
			>
				{entry.title}
			</a>
		</h2>
	</div>
	<p id={`${entry.slug}-description`}>{entry.description}</p>
	{#if entry.tags.length}
		<ul class="tags" role="list">
			{#each entry.tags as tag (tag)}
				<li>{tag}</li>
			{/each}
		</ul>
	{/if}
	<span class="open" aria-hidden="true">
		<span>열기</span>
		<svg
			width="20"
			height="20"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-linecap="round"
			stroke-linejoin="round"
			stroke-width="2"
		>
			<path d="M3 12h18m-7-7 7 7-7 7" />
		</svg>
	</span>
</div>

<style>
	.app-card {
		position: relative;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		grid-template-rows: auto 1fr auto;
		align-items: center;
		column-gap: var(--space-md);
		block-size: 100%;
		padding: var(--panel-padding);
		overflow-wrap: anywhere;
		transition: border-color var(--motion-fast);
	}

	a {
		color: inherit;
		text-decoration: none;
	}

	a::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: var(--radius-lg);
	}

	a:focus-visible {
		outline: none;
	}

	a:focus-visible::after {
		outline: var(--focus-ring);
		outline-offset: var(--focus-offset);
	}

	.icon {
		display: grid;
		place-items: center;
		inline-size: 3.5rem;
		aspect-ratio: 1;
		border-radius: var(--radius-md);
		background-color: var(--color-accent-soft);
		color: var(--color-accent);
		font-size: var(--text-heading);
		font-weight: var(--weight-bold);
	}

	.icon svg {
		inline-size: 56%;
	}

	.meta,
	.tags {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-sm);
		font-size: var(--text-xs);
	}

	.meta {
		color: var(--color-accent);
		font-weight: var(--weight-medium);
	}

	h2 {
		margin-block-start: var(--space-xs);
		letter-spacing: -0.025em;
	}

	p,
	.tags {
		grid-column: 1 / -1;
		color: var(--color-text-muted);
	}

	p {
		align-self: start;
		font-size: var(--text-sm);
	}

	.tags {
		margin-block-start: var(--space-md);
		padding: 0;
		list-style: none;
	}

	.tags li,
	.status {
		padding: 0.125rem var(--space-sm);
		border-radius: var(--radius-sm);
		background-color: var(--color-surface-muted);
	}

	.status {
		background-color: var(--color-warning-bg);
		color: var(--color-warning);
	}

	.open {
		display: flex;
		grid-area: 1 / 3;
		align-items: center;
		gap: var(--space-sm);
		color: var(--color-accent);
		font-weight: var(--weight-medium);
	}

	.open span {
		display: none;
	}

	@container (min-width: 40rem) {
		.app-card {
			grid-template-rows: auto auto auto;
			column-gap: var(--space-xl);
			padding: var(--space-xl);
		}

		.icon,
		.open {
			grid-row: 1 / -1;
		}

		.icon {
			inline-size: 8rem;
			border-radius: var(--radius-lg);
		}

		.meta {
			font-size: var(--text-sm);
		}

		h2 {
			font-size: 1.5rem;
		}

		p,
		.tags {
			grid-column: 2;
		}

		p {
			margin-block-start: var(--space-sm);
			font-size: var(--text-body);
		}

		.open {
			min-block-size: var(--control-size);
			padding-inline: var(--space-md);
			border-radius: var(--radius-sm);
			background-color: var(--color-accent);
			color: var(--color-accent-contrast);
			font-size: var(--text-sm);
		}

		.open span {
			display: inline;
		}
	}

	@media (hover: hover) {
		.app-card:hover {
			border-color: var(--color-accent);
		}

		@container (min-width: 40rem) {
			.app-card:hover .open {
				background-color: var(--color-accent-hover);
			}
		}
	}
</style>

<script lang="ts">
	import { filterTools, getCategories, type ToolEntry } from '#lib/catalog.ts';
	import Button from '#lib/components/Button.svelte';
	import Input from '#lib/components/Input.svelte';
	import AppCard from './AppCard.svelte';

	let { entries }: { entries: readonly ToolEntry[] } = $props();
	let query = $state('');
	let category = $state('');
	const categories = $derived(getCategories(entries));
	const results = $derived(filterTools(entries, query, category));

	function clearQuery() {
		query = '';
		document.getElementById('app-search')?.focus();
	}

	function resetFilters() {
		category = '';
		clearQuery();
	}
</script>

{#snippet tiles()}
	<svg
		aria-hidden="true"
		width="18"
		height="18"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
	>
		<rect x="3" y="3" width="7" height="7" rx="1.5" />
		<rect x="14" y="3" width="7" height="7" rx="1.5" />
		<rect x="3" y="14" width="7" height="7" rx="1.5" />
		<rect x="14" y="14" width="7" height="7" rx="1.5" />
	</svg>
{/snippet}

{#if !entries.length}
	<p class="empty surface-panel">{@render tiles()} 아직 등록된 앱이 없습니다.</p>
{:else}
	<search aria-label="앱 찾기">
		<div class="query">
			<label for="app-search">
				<span class="visually-hidden">앱 검색</span>
				<svg
					aria-hidden="true"
					width="22"
					height="22"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
				>
					<circle cx="10.5" cy="10.5" r="7.5" />
					<path d="m16 16 5 5" />
				</svg>
			</label>
			<Input
				id="app-search"
				type="search"
				placeholder="이름, 설명, 태그로 검색"
				autocomplete="off"
				spellcheck={false}
				bind:value={query}
			/>
			{#if query}
				<Button aria-label="검색어 지우기" onclick={clearQuery}>
					<svg
						aria-hidden="true"
						width="20"
						height="20"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
					>
						<path d="m6 6 12 12M6 18 18 6" />
					</svg>
				</Button>
			{/if}
		</div>

		<div class="filters">
			<fieldset>
				<legend class="visually-hidden">카테고리</legend>
				{#each ['', ...categories] as name (name)}
					<label>
						<input
							class="visually-hidden"
							type="radio"
							name="category"
							value={name}
							bind:group={category}
						/>
						<span class="button">
							{#if !name}{@render tiles()}{/if}
							{name || '전체'}
						</span>
					</label>
				{/each}
			</fieldset>
			<span role="status" aria-atomic="true">
				앱 {results.length}개
			</span>
		</div>
	</search>

	{#if results.length}
		<ul class="app-grid" role="list">
			{#each results as entry (entry.slug)}
				<li><AppCard {entry} /></li>
			{/each}
		</ul>
	{:else}
		<div class="empty surface-panel">
			<p>조건에 맞는 앱이 없습니다.</p>
			<Button onclick={resetFilters}>검색 조건 초기화</Button>
		</div>
	{/if}
{/if}

<style>
	search {
		display: grid;
		gap: var(--space-md);
		margin-block-start: var(--space-lg);
	}

	.query {
		position: relative;
		display: flex;
		align-items: center;
	}

	.query label {
		position: absolute;
		inset-inline-start: var(--space-md);
		display: flex;
		color: var(--color-text-muted);
		cursor: text;
	}

	.query :global(input) {
		min-block-size: calc(var(--control-size) + var(--space-md));
		padding-inline: 3.25rem;
		border-radius: var(--radius-md);
		font-size: var(--text-lead);
	}

	.query :global(input::-webkit-search-cancel-button) {
		appearance: none;
	}

	.query :global(button) {
		position: absolute;
		inset-inline-end: var(--space-sm);
		inline-size: var(--control-size);
		padding: 0;
		border-color: transparent;
		color: var(--color-text-muted);
	}

	.filters,
	fieldset {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-sm);
	}

	.filters {
		justify-content: space-between;
	}

	[role='status'] {
		color: var(--color-text-muted);
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}

	fieldset label {
		min-inline-size: 0;
	}

	fieldset .button {
		border-radius: var(--control-size);
		min-block-size: var(--control-size-compact);
		transition: none;
	}

	input:checked + .button {
		border-color: var(--color-accent);
		background-color: var(--color-accent);
		color: var(--color-accent-contrast);
	}

	input:focus-visible + .button {
		outline: var(--focus-ring);
		outline-offset: var(--focus-offset);
	}

	@media (forced-colors: active) {
		input:checked + .button {
			forced-color-adjust: none;
			border-color: Highlight;
			background-color: Highlight;
			color: HighlightText;
		}
	}

	.app-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
		gap: var(--space-md);
		margin-block-start: var(--space-lg);
		padding: 0;
		list-style: none;
	}

	.app-grid li {
		container-type: inline-size;
	}

	.empty {
		display: grid;
		justify-items: center;
		gap: var(--space-md);
		margin-block-start: var(--space-lg);
		padding: var(--space-2xl) var(--panel-padding);
		color: var(--color-text-muted);
	}

	.empty p {
		margin: 0;
	}
</style>

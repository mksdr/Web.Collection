<script lang="ts">
	import { THEME_OPTIONS } from '#lib/theme.ts';
	import { themeState } from '#lib/theme.svelte.ts';

	const uid = $props.id();

	$effect(() => themeState.connect());
</script>

<fieldset class="theme-toggle">
	<legend class="visually-hidden">테마 선택</legend>
	{#each THEME_OPTIONS as option (option.value)}
		{@const inputId = `${uid}-${option.value}`}
		<input
			id={inputId}
			class="theme-radio"
			type="radio"
			name={`${uid}-theme`}
			value={option.value}
			checked={themeState.preference === option.value}
			onchange={() => themeState.set(option.value)}
		/>
		<label class="theme-option" for={inputId}>
			{option.label}{#if option.value === 'system'}<span class="visually-hidden">
					(현재 {themeState.systemScheme === 'dark' ? '다크' : '라이트'})
				</span>{/if}
		</label>
	{/each}
</fieldset>

<style>
	.theme-toggle {
		position: relative;
		display: inline-flex;
		align-items: safe center;
		gap: var(--space-xs);
		padding: var(--space-xs);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background-color: var(--color-surface);
	}

	.theme-radio {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		margin: 0;
		opacity: 0;
		pointer-events: none;
	}

	.theme-option {
		display: inline-flex;
		align-items: safe center;
		justify-content: center;
		min-block-size: 2rem;
		padding-block: var(--space-xs);
		padding-inline: var(--space-sm);
		border-radius: var(--radius-sm);
		color: var(--color-text);
		font-size: 0.875rem;
		line-height: 1;
		cursor: pointer;
		user-select: none;
	}

	.theme-option:hover {
		background-color: color-mix(in oklab, var(--color-text) 8%, transparent);
	}

	.theme-radio:checked + .theme-option {
		background-color: var(--color-accent);
		color: var(--color-accent-contrast);
	}

	.theme-radio:focus-visible + .theme-option {
		outline: 2px solid var(--color-accent);
		outline-offset: 2px;
	}

	@media (pointer: coarse) {
		.theme-option {
			min-block-size: 2.75rem;
			padding-inline: var(--space-md);
		}
	}

	@media (forced-colors: active) {
		.theme-radio:checked + .theme-option {
			background-color: Highlight;
			color: HighlightText;
			outline: 1px solid Highlight;
		}
	}
</style>

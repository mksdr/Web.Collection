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
		flex-wrap: wrap;
		max-inline-size: 100%;
		gap: var(--space-xs);
		padding: var(--space-xs);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background-color: var(--color-surface-muted);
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
		min-block-size: var(--control-size-compact);
		padding-block: var(--space-xs);
		padding-inline: clamp(var(--space-sm), 2vw, 0.75rem);
		border: 1px solid transparent;
		border-radius: var(--radius-sm);
		color: var(--color-text-muted);
		font-size: var(--text-sm);
		font-weight: var(--weight-medium);
		line-height: var(--line-height-heading);
		cursor: pointer;
		user-select: none;
		transition:
			background-color var(--motion-fast),
			border-color var(--motion-fast);
	}

	@media (hover: hover) {
		.theme-option:hover {
			background-color: var(--color-hover);
			color: var(--color-text);
		}
	}

	.theme-radio:checked + .theme-option {
		border-color: var(--color-accent);
		background-color: var(--color-accent-soft);
		color: var(--color-accent);
	}

	.theme-option:active {
		background-color: var(--color-active);
	}

	.theme-radio:focus-visible + .theme-option {
		outline: var(--focus-ring);
		outline-offset: var(--focus-offset);
	}

	@media (forced-colors: active) {
		.theme-option {
			border-color: Canvas;
		}

		.theme-radio:checked + .theme-option {
			forced-color-adjust: none;
			border-color: Highlight;
			background-color: Highlight;
			color: HighlightText;
		}
	}
</style>

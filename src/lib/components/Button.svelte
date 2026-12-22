<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends HTMLButtonAttributes {
		variant?: 'primary' | 'secondary';
		size?: 'default' | 'compact';
	}

	let {
		type = 'button',
		variant = 'secondary',
		size = 'default',
		class: className,
		children,
		...attributes
	}: Props = $props();
</script>

<button
	{...attributes}
	{type}
	class={['button', className]}
	class:button--primary={variant === 'primary'}
	class:button--compact={size === 'compact'}
>
	{@render children?.()}
</button>

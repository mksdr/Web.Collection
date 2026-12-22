<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'type' | 'value'> {
		type?: 'text' | 'search' | 'email' | 'password' | 'tel' | 'url';
		value?: string;
	}

	let { type = 'text', value = $bindable(''), class: className, ...attributes }: Props = $props();
</script>

<input {...attributes} {type} class={['text-control', className]} bind:value />

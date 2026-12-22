<script lang="ts">
	import type { HTMLTextareaAttributes } from 'svelte/elements';

	let { value = $bindable(''), class: className, ...attributes }: HTMLTextareaAttributes = $props();
</script>

<textarea {...attributes} class={['text-control', className]} bind:value></textarea>

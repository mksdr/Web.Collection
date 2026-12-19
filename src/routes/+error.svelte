<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SITE_NAME } from '#lib/catalog.ts';
	import SiteHeader from '#lib/components/SiteHeader.svelte';

	const isNotFound = $derived(page.status === 404);
	const heading = $derived(isNotFound ? '페이지를 찾을 수 없습니다' : '오류가 발생했습니다');
	const message = $derived(
		isNotFound
			? '요청하신 주소가 존재하지 않거나 이동되었습니다.'
			: (page.error?.message ?? '페이지를 불러오는 중 문제가 발생했습니다.')
	);
</script>

<svelte:head>
	<title>{heading} | {SITE_NAME}</title>
</svelte:head>

<SiteHeader />

<main class="error-main">
	<p class="status-code">{page.status}</p>
	<h1>{heading}</h1>
	<p class="error-message">{message}</p>
	<p class="actions">
		<a class="home-link" href={resolve('/')}>홈으로 돌아가기</a>
	</p>
</main>

<style>
	.error-main {
		max-inline-size: var(--content-max-inline);
		margin-inline: auto;
		padding-block: var(--space-lg);
		padding-inline: var(--space-md);
	}

	.status-code {
		margin-block-start: 0;
		color: var(--color-text-muted);
		font-size: 0.875rem;
		font-weight: 600;
	}

	.error-main h1 {
		margin-block-start: var(--space-xs);
	}

	.error-message {
		margin-block-start: var(--space-sm);
		color: var(--color-text-muted);
	}

	.actions {
		margin-block-start: var(--space-lg);
	}

	.home-link {
		display: inline-flex;
		align-items: safe center;
		min-block-size: 2.5rem;
		padding-block: var(--space-sm);
		padding-inline: var(--space-md);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background-color: var(--color-surface);
		color: var(--color-text);
		text-decoration: none;
	}

	.home-link:hover {
		border-color: var(--color-accent);
		color: var(--color-accent);
	}
</style>

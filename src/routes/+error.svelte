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

<main class="site-container page-main" id="main-content" tabindex="-1">
	<p class="status-code">{page.status}</p>
	<h1>{heading}</h1>
	<p class="page-description">{message}</p>
	<p class="actions">
		<a class="button" href={resolve('/')}>홈으로 돌아가기</a>
	</p>
</main>

<style>
	.status-code {
		margin-block: 0 var(--space-sm);
		color: var(--color-accent);
		font: var(--weight-medium) var(--text-sm) / var(--line-height-body) var(--font-mono);
	}

	.actions {
		margin-block-start: var(--space-xl);
	}
</style>

import { expect, test } from '@playwright/test';

test('renders Korean home catalog with empty state', async ({ page }) => {
	await page.goto('/');

	await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
	await expect(page).toHaveTitle('Web.Collection');
	await expect(page.getByRole('heading', { level: 1, name: '도구 모음' })).toBeVisible();
	await expect(page.getByText('아직 등록된 도구가 없습니다.')).toBeVisible();
});

test('supports 3-state theme switcher with persistence across reloads', async ({ page }) => {
	await page.goto('/');

	const metaColorScheme = page.locator('meta[name="color-scheme"]');
	const systemRadio = page.getByRole('radio', { name: /^시스템/ });
	const lightRadio = page.getByRole('radio', { name: '라이트', exact: true });
	const darkRadio = page.getByRole('radio', { name: '다크', exact: true });

	await expect(systemRadio).toBeChecked();
	await expect(metaColorScheme).toHaveAttribute('content', 'light dark');
	await expect.poll(() => page.evaluate(() => localStorage.getItem('wc:site:theme'))).toBeNull();

	await page.locator('label', { hasText: /^다크$/ }).click();
	await expect(darkRadio).toBeChecked();
	await expect(metaColorScheme).toHaveAttribute('content', 'dark');
	await expect.poll(() => page.evaluate(() => localStorage.getItem('wc:site:theme'))).toBe('dark');

	await page.reload();
	await expect(darkRadio).toBeChecked();
	await expect(metaColorScheme).toHaveAttribute('content', 'dark');

	await page.locator('label', { hasText: /^라이트$/ }).click();
	await expect(lightRadio).toBeChecked();
	await expect(metaColorScheme).toHaveAttribute('content', 'light');
	await expect.poll(() => page.evaluate(() => localStorage.getItem('wc:site:theme'))).toBe('light');

	await page.locator('label', { hasText: /^시스템/ }).click();
	await expect(systemRadio).toBeChecked();
	await expect(metaColorScheme).toHaveAttribute('content', 'light dark');
	await expect.poll(() => page.evaluate(() => localStorage.getItem('wc:site:theme'))).toBeNull();
});

test('renders Korean 404 page and navigates back home', async ({ page }) => {
	await page.goto('/missing-page');

	await expect(
		page.getByRole('heading', { level: 1, name: '페이지를 찾을 수 없습니다' })
	).toBeVisible();
	await page.getByRole('link', { name: '홈으로 돌아가기' }).click();
	await expect(page).toHaveURL('/');
	await expect(page.getByRole('heading', { level: 1, name: '도구 모음' })).toBeVisible();
});

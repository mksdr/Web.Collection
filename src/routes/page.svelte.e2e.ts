import { expect, test } from '@playwright/test';

test('renders Korean home catalog with QR generator card and navigates to /qr', async ({
	page
}) => {
	await page.goto('/');

	await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
	await expect(page).toHaveTitle('Web.Collection');
	await expect(page.getByRole('heading', { level: 1, name: '도구 모음' })).toBeVisible();

	const qrCard = page.getByRole('link', { name: /QR 코드 생성기/ });
	await expect(qrCard).toBeVisible();
	await qrCard.click();

	await expect(page).toHaveURL('/qr');
	await expect(page).toHaveTitle('QR 코드 생성기 | Web.Collection');
	await expect(page.getByRole('heading', { level: 1, name: 'QR 코드 생성기' })).toBeVisible();
});

test('supports 3-state theme switcher with persistence across reloads', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.goto('/');

	const metaColorScheme = page.locator('meta[name="color-scheme"]');
	const systemRadio = page.getByRole('radio', { name: /^시스템/ });
	const lightRadio = page.getByRole('radio', { name: '라이트', exact: true });
	const darkRadio = page.getByRole('radio', { name: '다크', exact: true });

	await expect(systemRadio).toBeChecked();
	await expect(systemRadio).toHaveAccessibleName('시스템 (현재 다크)');
	await expect(metaColorScheme).toHaveAttribute('content', 'light dark');
	await expect.poll(() => page.evaluate(() => localStorage.getItem('wc:site:theme'))).toBeNull();

	await page.locator('label', { hasText: /^다크$/ }).click();
	await expect(darkRadio).toBeChecked();
	await expect(metaColorScheme).toHaveAttribute('content', 'dark');
	await expect.poll(() => page.evaluate(() => localStorage.getItem('wc:site:theme'))).toBe('dark');

	await page.reload();
	await expect(darkRadio).toBeChecked();
	await expect(metaColorScheme).toHaveAttribute('content', 'dark');

	await darkRadio.focus();
	await page.keyboard.press('ArrowLeft');
	await expect(lightRadio).toBeChecked();
	await expect(metaColorScheme).toHaveAttribute('content', 'light');
	await expect.poll(() => page.evaluate(() => localStorage.getItem('wc:site:theme'))).toBe('light');

	await page.locator('label', { hasText: /^시스템/ }).click();
	await expect(systemRadio).toBeChecked();
	await expect(metaColorScheme).toHaveAttribute('content', 'light dark');
	await expect.poll(() => page.evaluate(() => localStorage.getItem('wc:site:theme'))).toBeNull();
});

test('lets keyboard users skip the common header on the tool page', async ({ page }) => {
	await page.goto('/qr');
	await page.keyboard.press('Tab');
	await expect(page.getByRole('link', { name: '본문으로 건너뛰기' })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('main')).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('tab', { name: 'URL / 텍스트' })).toBeFocused();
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

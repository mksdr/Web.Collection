import { expect, test } from '@playwright/test';

test('renders Korean home catalog with QR generator card and navigates to /qr', async ({
	page
}) => {
	await page.goto('/');

	await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
	await expect(page).toHaveTitle('Web.Collection');
	await expect(page.getByRole('heading', { level: 1, name: '앱 모음' })).toBeVisible();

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

	await page.getByTitle('다크').click();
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

	await page.getByTitle('시스템').click();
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
	await expect(page.getByRole('heading', { level: 1, name: '앱 모음' })).toBeVisible();
});

test('searches locally, combines filters and restores focus on clear and reset', async ({
	page
}) => {
	await page.goto('/');
	const search = page.getByRole('searchbox', { name: '앱 검색' });
	const all = page.getByRole('radio', { name: '전체' });
	const utility = page.getByRole('radio', { name: '유틸리티' });
	const card = page.getByRole('link', { name: 'QR 코드 생성기' });
	const count = page.getByRole('status');
	await expect(all).toBeChecked();
	await expect(card).toHaveAccessibleDescription(/유틸리티.*Wi-Fi/);

	const requests: string[] = [];
	page.on('request', (request) => requests.push(request.url()));
	await search.fill('  qr코드 wifi sVg  ');
	await expect(card).toBeVisible();
	await page.getByRole('button', { name: '검색어 지우기' }).click();
	await expect(search).toHaveValue('');
	await expect(search).toBeFocused();

	await page.keyboard.press('Tab');
	await expect(all).toBeFocused();
	await page.keyboard.press('ArrowRight');
	await expect(all).not.toBeChecked();
	await utility.press('Space');
	await expect(utility).toBeChecked();
	await expect(card).toBeVisible();
	await search.fill('없는-검색어-12345');
	await expect(count).toHaveText('앱 0개');
	await expect(page.getByText('조건에 맞는 앱이 없습니다.')).toBeVisible();
	await expect(card).toHaveCount(0);
	await expect(utility).toBeChecked();
	await expect(page).toHaveURL('/');
	expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
	expect(requests).toEqual([]);

	await page.getByRole('button', { name: '검색 조건 초기화' }).click();
	await expect(search).toBeFocused();
	await expect(search).toHaveValue('');
	await expect(all).toBeChecked();
	await expect(card).toBeVisible();
});

test('supports skipping to search, filtering and opening a card with the keyboard in forced colors', async ({
	page
}) => {
	await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
	await page.goto('/');
	await page.keyboard.press('Tab');
	await page.keyboard.press('Enter');
	await expect(page.getByRole('main')).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('searchbox')).toBeFocused();
	await page.keyboard.type('QR wifi SVG');
	await page.keyboard.press('Tab');
	await expect(page.getByRole('button', { name: '검색어 지우기' })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('radio', { name: '전체' })).toBeFocused();
	await expect(page.locator('fieldset input:focus-visible + span')).toHaveCSS(
		'outline-style',
		'solid'
	);
	await page.keyboard.press('Tab');
	const card = page.getByRole('link', { name: 'QR 코드 생성기' });
	await expect(card).toBeFocused();
	expect(await card.evaluate((link) => getComputedStyle(link, '::after').outlineStyle)).toBe(
		'solid'
	);
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL('/qr');
});

test.describe('mobile catalog', () => {
	test.use({
		viewport: { width: 320, height: 640 },
		isMobile: true,
		hasTouch: true,
		colorScheme: 'dark'
	});

	test('keeps the header in one row and supports touch navigation', async ({ page }) => {
		await page.goto('/');
		const header = page.getByRole('banner');
		const system = header.getByRole('radio', { name: '시스템 (현재 다크)' });
		await expect(system).toBeChecked();
		const brand = header.getByRole('link', { name: 'Web.Collection' });
		const theme = header.getByRole('group', { name: '테마 선택' });
		const brandBox = await brand.boundingBox();
		const themeBox = await theme.boundingBox();
		expect(
			brandBox &&
				themeBox &&
				brandBox.y < themeBox.y + themeBox.height &&
				themeBox.y < brandBox.y + brandBox.height
		).toBe(true);
		const dark = await page
			.locator('body')
			.evaluate((body) => getComputedStyle(body).backgroundColor);
		await header.getByTitle('라이트').tap();
		await expect(header.getByRole('radio', { name: '라이트' })).toBeChecked();
		await expect(page.locator('body')).not.toHaveCSS('background-color', dark);
		await header.getByTitle('시스템').tap();
		await expect(page.locator('body')).toHaveCSS('background-color', dark);

		for (const text of ['찾을 수 없는 앱'.repeat(10), 'QR']) {
			await page.getByRole('searchbox').fill(text);
			expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
				true
			);
		}
		const card = page
			.locator('li')
			.filter({ has: page.getByRole('link', { name: 'QR 코드 생성기' }) });
		await card.tap({ position: { x: 20, y: 20 } });
		await expect(page).toHaveURL('/qr');
		await expect(system).toBeChecked();
	});
});

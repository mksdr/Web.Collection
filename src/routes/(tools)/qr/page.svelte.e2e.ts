import { expect, test } from '@playwright/test';

const TINY_WHITE_SVG = Buffer.from(
	'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#f5f5f5"/></svg>'
);
const TINY_LOGO_SVG = Buffer.from(
	'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="28" fill="#0b57d0"/></svg>'
);

test('generates default QR code and passes automatic decoder verification', async ({ page }) => {
	await page.goto('/qr');

	await expect(page.getByRole('heading', { level: 1, name: 'QR 코드 생성기' })).toBeVisible();
	await expect(page.getByTestId('contrast-badge')).toContainText('명암비 양호');
	await expect(page.getByTestId('verify-badge')).toContainText('스캔 가능');
});

test('switches between Wi-Fi and vCard tabs and verifies decoded payloads in tech panel', async ({
	page
}) => {
	await page.goto('/qr');

	// Open technical panel to inspect decoded output
	await page.getByText('기술 체험 · 마스크 패턴 · 구조 오버레이 · 디코더 상세').click();

	// Wi-Fi tab
	await page.getByRole('tab', { name: 'Wi-Fi' }).click();
	await page.getByLabel(/네트워크 이름/).fill('StudioGuest');
	await page.getByLabel('비밀번호').fill('pass1234');
	await expect(page.getByTestId('verify-badge')).toContainText('스캔 가능');
	await expect(page.locator('pre.decoded-output')).toContainText(
		'WIFI:T:WPA;S:StudioGuest;P:pass1234;;'
	);

	// vCard tab
	await page.getByRole('tab', { name: 'vCard' }).click();
	await page.getByRole('textbox', { name: '이름', exact: true }).fill('홍길동');
	await page.getByLabel('전화번호').fill('010-1234-5678');
	await expect(page.getByTestId('verify-badge')).toContainText('스캔 가능');
	await expect(page.locator('pre.decoded-output')).toContainText('FN:홍길동');
	await expect(page.locator('pre.decoded-output')).toContainText('TEL:010-1234-5678');
});

test('warns on low contrast and auto-bumps ECC to H on logo upload with background image support', async ({
	page
}) => {
	await page.goto('/qr');

	// Low contrast color combination
	await page.getByLabel('전경색 HEX 코드').fill('#777777');
	await page.getByLabel('배경색 HEX 코드').fill('#999999');
	await expect(page.getByTestId('contrast-badge')).toContainText('명암비 부족');

	// Restore default colors
	await page.getByRole('button', { name: '기본값 복원' }).click();
	await expect(page.getByTestId('contrast-badge')).toContainText('명암비 양호');

	// Upload background image
	await page.getByLabel('배경 이미지 파일').setInputFiles({
		name: 'bg.svg',
		mimeType: 'image/svg+xml',
		buffer: TINY_WHITE_SVG
	});
	await expect(page.getByText('선택됨: bg.svg')).toBeVisible();
	await expect(page.getByLabel('블러')).toBeVisible();
	await expect(page.getByLabel('밝기')).toBeVisible();

	// Upload center logo -> ECC should automatically bump to H
	await page.getByLabel('로고 이미지 파일').setInputFiles({
		name: 'logo.svg',
		mimeType: 'image/svg+xml',
		buffer: TINY_LOGO_SVG
	});
	await expect(page.getByRole('radio', { name: /H/ })).toBeChecked();
	await expect(page.getByTestId('verify-badge')).toContainText('스캔 가능');
});

test('supports mask selection, structure overlay, and PNG/SVG downloads', async ({ page }) => {
	await page.goto('/qr');

	await page.getByText('기술 체험 · 마스크 패턴 · 구조 오버레이 · 디코더 상세').click();

	// Manual mask 3
	await page.locator('label.mask-card', { hasText: '마스크 3' }).click();
	await expect(page.getByText(/#3 \(수동/)).toBeVisible();
	await expect(page.getByTestId('verify-badge')).toContainText('스캔 가능');

	// Structure overlay toggle
	const overlayToggle = page.getByLabel(/미리보기에 영역별 색상 오버레이 표시/);
	await overlayToggle.check();
	await expect(overlayToggle).toBeChecked();
	await expect(page.getByText('파인더 · 분리자')).toBeVisible();
	await expect(page.getByText('오류 정정 (ECC)')).toBeVisible();

	// PNG download
	const pngDownloadPromise = page.waitForEvent('download');
	await page.getByRole('button', { name: 'PNG 다운로드' }).click();
	const pngDownload = await pngDownloadPromise;
	expect(pngDownload.suggestedFilename()).toBe('qr-1024px.png');

	// SVG download
	const svgDownloadPromise = page.waitForEvent('download');
	await page.getByRole('button', { name: 'SVG 다운로드' }).click();
	const svgDownload = await svgDownloadPromise;
	expect(svgDownload.suggestedFilename()).toBe('qr.svg');
});

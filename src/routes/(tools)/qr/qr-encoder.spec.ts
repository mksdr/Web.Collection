import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { buildVCardPayload, buildWifiPayload } from './payloads';
import {
	QrCapacityError,
	encodeQr,
	type EccLevel,
	type MaskPattern,
	type QrEncodeResult
} from './qr-encoder';

function decodeEncodedQr(qr: QrEncodeResult, scale = 4, quietZone = 4): string | null {
	const totalModules = qr.size + quietZone * 2;
	const width = totalModules * scale;
	const data = new Uint8ClampedArray(width * width * 4);
	data.fill(255);

	for (let r = 0; r < qr.size; r += 1) {
		for (let c = 0; c < qr.size; c += 1) {
			if (!qr.modules[r][c]) continue;
			const startY = (r + quietZone) * scale;
			const startX = (c + quietZone) * scale;
			for (let dy = 0; dy < scale; dy += 1) {
				for (let dx = 0; dx < scale; dx += 1) {
					const idx = ((startY + dy) * width + (startX + dx)) * 4;
					data[idx] = 0;
					data[idx + 1] = 0;
					data[idx + 2] = 0;
					data[idx + 3] = 255;
				}
			}
		}
	}

	return jsQR(data, width, width)?.data ?? null;
}

describe('qr-encoder', () => {
	it('round-trips numeric, alphanumeric, URL, Korean UTF-8, Wi-Fi, and vCard payloads through jsQR', () => {
		const samples = [
			{ text: '01234567890123456789', expectedMode: 'numeric' },
			{ text: 'HELLO WORLD 2026', expectedMode: 'alphanumeric' },
			{ text: 'https://example.com/path?a=1&b=2#section', expectedMode: 'byte' },
			{ text: '안녕하세요 Web.Collection QR 테스트 🚀', expectedMode: 'byte' },
			{
				text: buildWifiPayload({
					ssid: 'Cafe;Guest:5G',
					encryption: 'WPA',
					password: 'p@ss\\word"123',
					hidden: true
				}),
				expectedMode: 'byte'
			},
			{
				text: buildVCardPayload({
					fullName: '홍길동',
					phone: '010-1234-5678',
					email: 'gildong@example.com',
					organization: '웹컬렉션',
					title: '개발자',
					url: 'https://example.com',
					address: '서울특별시 중구 세종대로 110'
				}),
				expectedMode: 'byte'
			}
		] as const;

		for (const sample of samples) {
			const qr = encodeQr(sample.text, { ecc: 'M' });
			expect(qr.mode).toBe(sample.expectedMode);
			expect(decodeEncodedQr(qr)).toBe(sample.text);
		}
	});

	it('decodes cleanly across all ECC levels and all 8 mask patterns while auto selects lowest penalty', () => {
		const eccLevels: readonly EccLevel[] = ['L', 'M', 'Q', 'H'];
		const masks: readonly MaskPattern[] = [0, 1, 2, 3, 4, 5, 6, 7];
		const text = 'https://example.com/qr-mask-test';

		for (const ecc of eccLevels) {
			const autoQr = encodeQr(text, { ecc, mask: 'auto' });
			const minTotal = Math.min(...autoQr.maskScores.map((s) => s.total));
			expect(autoQr.maskScores[autoQr.autoMask].total).toBe(minTotal);
			expect(autoQr.appliedMask).toBe(autoQr.autoMask);
			expect(decodeEncodedQr(autoQr)).toBe(text);
		}

		for (const mask of masks) {
			const manualQr = encodeQr(text, { ecc: 'Q', mask });
			expect(manualQr.appliedMask).toBe(mask);
			expect(decodeEncodedQr(manualQr)).toBe(text);
		}
	});

	it('encodes multi-block and version 7+ / 10+ payloads accurately', () => {
		const mediumText = 'A'.repeat(180) + '한글'; // Forces Version 7+ (version info BCH bits)
		const mediumQr = encodeQr(mediumText, { ecc: 'Q' });
		expect(mediumQr.version).toBeGreaterThanOrEqual(7);
		expect(decodeEncodedQr(mediumQr, 3)).toBe(mediumText);

		const largeText = 'https://example.com/?data=' + '0123456789abcdef'.repeat(30); // Forces Version 10+ (16-bit char count)
		const largeQr = encodeQr(largeText, { ecc: 'H' });
		expect(largeQr.version).toBeGreaterThanOrEqual(10);
		expect(decodeEncodedQr(largeQr, 3)).toBe(largeText);
	});

	it('tracks exact module roles and increases ECC share from L to H', () => {
		const text = 'https://example.com';
		const qrL = encodeQr(text, { ecc: 'L' });
		const qrH = encodeQr(text, { ecc: 'H' });

		const countRole = (qr: QrEncodeResult, role: string) =>
			qr.roles.flat().filter((cell) => cell === role).length;

		expect(countRole(qrL, 'finder')).toBe(3 * 49);
		expect(countRole(qrL, 'separator')).toBe(3 * 15);
		expect(countRole(qrL, 'timing')).toBe(2 * (qrL.size - 16));
		expect(countRole(qrL, 'dark')).toBe(1);
		expect(countRole(qrH, 'ecc')).toBeGreaterThan(countRole(qrL, 'ecc'));
	});

	it('throws QrCapacityError when payload exceeds version 40 capacity', () => {
		expect(() => encodeQr('a'.repeat(3000), { ecc: 'H' })).toThrow(QrCapacityError);
	});
});

import { describe, expect, it } from 'vitest';
import { encodeQr } from './qr-encoder';
import { buildQrSvg, QUIET_ZONE_MODULES, type QrRenderDesign } from './qr-render';

const baseDesign: QrRenderDesign = {
	foregroundColor: '#111111',
	backgroundColor: '#ffffff',
	backgroundImage: null,
	backgroundBlur: 4,
	backgroundBrightness: 135,
	logoImage: null,
	logoScale: 0.2
};

describe('buildQrSvg', () => {
	it('generates valid SVG markup preserving 4-module quiet zone offsets', () => {
		const qr = encodeQr('https://example.com', { ecc: 'M' });
		const exportSize = (qr.size + QUIET_ZONE_MODULES * 2) * 10;
		const svg = buildQrSvg(qr, baseDesign, exportSize);

		expect(svg).toContain(`viewBox="0 0 ${exportSize} ${exportSize}"`);
		expect(svg).toContain('fill="#111111"');
		expect(svg).toContain('fill="#ffffff"');
		// Top-left finder starts at exact quiet zone offset (4 * 10 = 40)
		expect(svg).toContain('M40 40h70v10h-70z');
	});

	it('embeds background image filter and center logo badge when configured', () => {
		const qr = encodeQr('https://example.com', { ecc: 'H' });
		const svg = buildQrSvg(
			qr,
			{
				...baseDesign,
				backgroundImage: {
					dataUrl: 'data:image/png;base64,AAAA',
					width: 100,
					height: 100,
					name: 'bg.png'
				},
				backgroundBlur: 6,
				backgroundBrightness: 150,
				logoImage: {
					dataUrl: 'data:image/png;base64,BBBB',
					width: 64,
					height: 64,
					name: 'logo.png'
				}
			},
			1024
		);

		expect(svg).toContain('<feGaussianBlur');
		expect(svg).toContain('<feComponentTransfer>');
		expect(svg).toContain('slope="1.5"');
		expect(svg).toContain('href="data:image/png;base64,AAAA"');
		expect(svg).toContain('href="data:image/png;base64,BBBB"');
	});
});

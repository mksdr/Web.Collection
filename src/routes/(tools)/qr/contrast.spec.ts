import { describe, expect, it } from 'vitest';
import { evaluateColorContrast, getContrastRatio, parseHexColor } from './contrast';

describe('contrast analyzer', () => {
	it('parses 3-digit and 6-digit hex strings', () => {
		expect(parseHexColor('#fff')).toEqual({ r: 255, g: 255, b: 255 });
		expect(parseHexColor('#0b57d0')).toEqual({ r: 11, g: 87, b: 208 });
		expect(parseHexColor('not-a-color')).toBeNull();
	});

	it('computes WCAG contrast ratio and flags low contrast or inverted colors', () => {
		expect(getContrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);

		const ok = evaluateColorContrast('#000000', '#ffffff');
		expect(ok.status).toBe('ok');
		expect(ok.isLowContrast).toBe(false);
		expect(ok.isInverted).toBe(false);

		const low = evaluateColorContrast('#777777', '#999999');
		expect(low.status).toBe('low-contrast');
		expect(low.isLowContrast).toBe(true);

		const inverted = evaluateColorContrast('#ffffff', '#111111');
		expect(inverted.status).toBe('inverted');
		expect(inverted.isInverted).toBe(true);
		expect(inverted.isLowContrast).toBe(false);
	});
});

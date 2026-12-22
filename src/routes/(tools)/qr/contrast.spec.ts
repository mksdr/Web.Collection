import { describe, expect, it } from 'vitest';
import {
	evaluateBackgroundPixelsContrast,
	evaluateColorContrast,
	getContrastRatio,
	parseHexColor
} from './contrast';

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

	it('evaluates effective contrast against sampled RGBA background pixels', () => {
		const size = 24;
		const brightBuffer = new Uint8ClampedArray(size * size * 4);
		brightBuffer.fill(245);
		const brightResult = evaluateBackgroundPixelsContrast('#111111', brightBuffer, size, size);
		expect(brightResult.status).toBe('ok');

		const darkBuffer = new Uint8ClampedArray(size * size * 4);
		for (let i = 0; i < darkBuffer.length; i += 4) {
			darkBuffer[i] = 40;
			darkBuffer[i + 1] = 40;
			darkBuffer[i + 2] = 40;
			darkBuffer[i + 3] = 255;
		}
		const darkResult = evaluateBackgroundPixelsContrast('#111111', darkBuffer, size, size);
		expect(darkResult.status).toBe('low-contrast');
	});
});

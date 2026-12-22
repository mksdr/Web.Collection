export interface RgbColor {
	r: number;
	g: number;
	b: number;
}

export type ContrastStatus = 'ok' | 'low-contrast' | 'inverted';

export interface ContrastAssessment {
	ratio: number;
	status: ContrastStatus;
	isInverted: boolean;
	isLowContrast: boolean;
	message: string;
}

export const RECOMMENDED_QR_CONTRAST = 4.5;

export function parseHexColor(hex: string): RgbColor | null {
	const normalized = hex.trim().replace(/^#/, '');
	if (/^[0-9a-fA-F]{3}$/.test(normalized)) {
		return {
			r: Number.parseInt(normalized[0] + normalized[0], 16),
			g: Number.parseInt(normalized[1] + normalized[1], 16),
			b: Number.parseInt(normalized[2] + normalized[2], 16)
		};
	}
	if (/^[0-9a-fA-F]{6}$/.test(normalized)) {
		return {
			r: Number.parseInt(normalized.slice(0, 2), 16),
			g: Number.parseInt(normalized.slice(2, 4), 16),
			b: Number.parseInt(normalized.slice(4, 6), 16)
		};
	}
	return null;
}

function linearizeChannel(channel: number): number {
	const srgb = channel / 255;
	return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function getRelativeLuminance(color: RgbColor): number {
	return (
		0.2126 * linearizeChannel(color.r) +
		0.7152 * linearizeChannel(color.g) +
		0.0722 * linearizeChannel(color.b)
	);
}

export function getContrastRatioFromLuminance(lumA: number, lumB: number): number {
	const lighter = Math.max(lumA, lumB);
	const darker = Math.min(lumA, lumB);
	return (lighter + 0.05) / (darker + 0.05);
}

export function getContrastRatio(foregroundHex: string, backgroundHex: string): number {
	const fg = parseHexColor(foregroundHex);
	const bg = parseHexColor(backgroundHex);
	if (!fg || !bg) return 1;
	return getContrastRatioFromLuminance(getRelativeLuminance(fg), getRelativeLuminance(bg));
}

export function assessContrastFromLuminance(
	foregroundLum: number,
	backgroundLum: number
): ContrastAssessment {
	const ratio = getContrastRatioFromLuminance(foregroundLum, backgroundLum);
	const isLowContrast = ratio < RECOMMENDED_QR_CONTRAST;
	const isInverted = foregroundLum > backgroundLum;

	if (isLowContrast) {
		return {
			ratio,
			status: 'low-contrast',
			isInverted,
			isLowContrast,
			message: `명암비 부족 (${ratio.toFixed(1)}:1 · 권장 ${RECOMMENDED_QR_CONTRAST}:1 이상)`
		};
	}
	if (isInverted) {
		return {
			ratio,
			status: 'inverted',
			isInverted,
			isLowContrast,
			message: `색상 반전 주의 (${ratio.toFixed(1)}:1 · 어두운 배경은 일부 스캐너에서 인식 저하)`
		};
	}
	return {
		ratio,
		status: 'ok',
		isInverted,
		isLowContrast,
		message: `명암비 양호 (${ratio.toFixed(1)}:1)`
	};
}

export function evaluateColorContrast(
	foregroundHex: string,
	backgroundHex: string
): ContrastAssessment {
	const fg = parseHexColor(foregroundHex);
	const bg = parseHexColor(backgroundHex);
	if (!fg || !bg) {
		return assessContrastFromLuminance(0, 0);
	}
	return assessContrastFromLuminance(getRelativeLuminance(fg), getRelativeLuminance(bg));
}

/**
 * Evaluates effective contrast between the foreground color and sampled RGBA pixels
 * of a rendered (blurred/brightness-adjusted) background image.
 * Uses the lower-contrast quartile of background luminance so dark pockets on a photo trigger warnings.
 */
export function evaluateBackgroundPixelsContrast(
	foregroundHex: string,
	rgbaData: Uint8ClampedArray,
	width: number,
	height: number
): ContrastAssessment {
	const fg = parseHexColor(foregroundHex);
	if (!fg || width <= 0 || height <= 0) {
		return assessContrastFromLuminance(0, 0);
	}
	const fgLum = getRelativeLuminance(fg);

	const step = Math.max(1, Math.floor(Math.min(width, height) / 24));
	const samples: number[] = [];

	for (let y = Math.floor(step / 2); y < height; y += step) {
		for (let x = Math.floor(step / 2); x < width; x += step) {
			const idx = (y * width + x) * 4;
			samples.push(
				getRelativeLuminance({
					r: rgbaData[idx],
					g: rgbaData[idx + 1],
					b: rgbaData[idx + 2]
				})
			);
		}
	}

	if (samples.length === 0) {
		return assessContrastFromLuminance(fgLum, 1);
	}

	samples.sort((a, b) => a - b);
	const medianLum = samples[Math.floor(samples.length / 2)];
	// Check lower-contrast quartile relative to foreground brightness
	const isForegroundDarker = fgLum <= medianLum;
	const criticalIndex = isForegroundDarker
		? Math.floor(samples.length * 0.25)
		: Math.min(samples.length - 1, Math.floor(samples.length * 0.75));

	return assessContrastFromLuminance(fgLum, samples[criticalIndex]);
}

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

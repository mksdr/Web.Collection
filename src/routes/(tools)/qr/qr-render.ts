import type { ModuleRole, QrEncodeResult } from './qr-encoder';

export const QUIET_ZONE_MODULES = 4;
export const PREVIEW_CANVAS_SIZE = 512;
const BACKGROUND_FRAME_FRACTION = 1 / 16;

export type ExportPngSize = 512 | 1024 | 2048;

export interface UploadedImageAsset {
	dataUrl: string;
	width: number;
	height: number;
	name: string;
	element?: HTMLImageElement;
}

export interface QrRenderDesign {
	foregroundColor: string;
	backgroundColor: string;
	backgroundImage: UploadedImageAsset | null;
	backgroundBlur: number;
	backgroundBrightness: number;
	logoImage: UploadedImageAsset | null;
	logoScale: number;
}

export type OverlayGroupKey = 'finder' | 'timing' | 'meta' | 'data' | 'ecc';

export interface OverlayGroupMeta {
	key: OverlayGroupKey;
	label: string;
	swatch: string;
	fill: string;
}

export const OVERLAY_GROUPS: readonly OverlayGroupMeta[] = [
	{
		key: 'finder',
		label: '파인더 · 분리자',
		swatch: '#2563eb',
		fill: 'rgba(37, 99, 235, 0.44)'
	},
	{
		key: 'timing',
		label: '타이밍 패턴',
		swatch: '#0d9488',
		fill: 'rgba(13, 148, 136, 0.48)'
	},
	{
		key: 'meta',
		label: '정렬 · 포맷 · 버전',
		swatch: '#9333ea',
		fill: 'rgba(147, 51, 234, 0.44)'
	},
	{
		key: 'data',
		label: '데이터',
		swatch: '#16a34a',
		fill: 'rgba(22, 163, 74, 0.4)'
	},
	{
		key: 'ecc',
		label: '오류 정정 (ECC)',
		swatch: '#ea580c',
		fill: 'rgba(234, 88, 12, 0.44)'
	}
];

const OVERLAY_BY_KEY: Record<OverlayGroupKey, OverlayGroupMeta> = {
	finder: OVERLAY_GROUPS[0],
	timing: OVERLAY_GROUPS[1],
	meta: OVERLAY_GROUPS[2],
	data: OVERLAY_GROUPS[3],
	ecc: OVERLAY_GROUPS[4]
};

export function roleToOverlayGroup(role: ModuleRole): OverlayGroupKey {
	if (role === 'finder' || role === 'separator') return 'finder';
	if (role === 'timing') return 'timing';
	if (role === 'data') return 'data';
	if (role === 'ecc') return 'ecc';
	return 'meta';
}

export function countOverlayGroups(qr: QrEncodeResult): Record<OverlayGroupKey, number> {
	const counts: Record<OverlayGroupKey, number> = {
		finder: 0,
		timing: 0,
		meta: 0,
		data: 0,
		ecc: 0
	};
	for (const row of qr.roles) {
		for (const role of row) {
			counts[roleToOverlayGroup(role)] += 1;
		}
	}
	return counts;
}

interface CoverRect {
	x: number;
	y: number;
	width: number;
	height: number;
}

function computeCoverRect(
	imgWidth: number,
	imgHeight: number,
	targetWidth: number,
	targetHeight: number
): CoverRect {
	if (imgWidth <= 0 || imgHeight <= 0) {
		return { x: 0, y: 0, width: targetWidth, height: targetHeight };
	}
	const scale = Math.max(targetWidth / imgWidth, targetHeight / imgHeight);
	const width = imgWidth * scale;
	const height = imgHeight * scale;
	return {
		x: (targetWidth - width) / 2,
		y: (targetHeight - height) / 2,
		width,
		height
	};
}

function computeQrLayout(size: number, qrSize: number, hasBackgroundImage: boolean) {
	const frame = hasBackgroundImage ? Math.floor(size * BACKGROUND_FRAME_FRACTION) : 0;
	const protectedSize = size - frame * 2;
	const moduleSize = protectedSize / (qrSize + QUIET_ZONE_MODULES * 2);
	const symbolStart = frame + QUIET_ZONE_MODULES * moduleSize;
	return { frame, protectedSize, moduleSize, symbolStart };
}

function computeLogoLayout(
	canvasSize: number,
	symbolSize: number,
	logoScale: number,
	logoWidth: number,
	logoHeight: number
) {
	const logoBox = symbolSize * logoScale;
	const padding = Math.max(4, Math.round(logoBox * 0.14));
	const badgeSize = logoBox + padding * 2;
	const badgeX = (canvasSize - badgeSize) / 2;
	const badgeY = (canvasSize - badgeSize) / 2;
	const badgeRadius = Math.max(4, Math.round(badgeSize * 0.12));

	const aspect = logoWidth > 0 && logoHeight > 0 ? logoWidth / logoHeight : 1;
	const drawWidth = aspect >= 1 ? logoBox : logoBox * aspect;
	const drawHeight = aspect >= 1 ? logoBox / aspect : logoBox;
	const drawX = (canvasSize - drawWidth) / 2;
	const drawY = (canvasSize - drawHeight) / 2;

	return { badgeX, badgeY, badgeSize, badgeRadius, drawX, drawY, drawWidth, drawHeight };
}

function drawBackgroundLayer(
	ctx: CanvasRenderingContext2D,
	size: number,
	design: QrRenderDesign
): void {
	ctx.fillStyle = design.backgroundColor;
	ctx.fillRect(0, 0, size, size);

	const bg = design.backgroundImage;
	if (!bg?.element) return;

	const blurPx = (design.backgroundBlur * size) / PREVIEW_CANVAS_SIZE;
	const pad = Math.ceil(blurPx * 2);
	const cover = computeCoverRect(bg.width, bg.height, size + pad * 2, size + pad * 2);

	ctx.save();
	ctx.beginPath();
	ctx.rect(0, 0, size, size);
	ctx.clip();
	ctx.filter = `blur(${blurPx.toFixed(2)}px) brightness(${design.backgroundBrightness}%)`;
	ctx.drawImage(bg.element, cover.x - pad, cover.y - pad, cover.width, cover.height);
	ctx.restore();
}

export interface CanvasRenderOptions {
	size?: number;
	showOverlay?: boolean;
}

export function renderQrToCanvas(
	canvas: HTMLCanvasElement,
	qr: QrEncodeResult,
	design: QrRenderDesign,
	options: CanvasRenderOptions = {}
): void {
	const size = options.size ?? PREVIEW_CANVAS_SIZE;
	if (canvas.width !== size) canvas.width = size;
	if (canvas.height !== size) canvas.height = size;

	const ctx = canvas.getContext('2d', { willReadFrequently: true });
	if (!ctx) return;

	const hasBackgroundImage = Boolean(design.backgroundImage?.element);
	const { frame, protectedSize, moduleSize, symbolStart } = computeQrLayout(
		size,
		qr.size,
		hasBackgroundImage
	);
	ctx.clearRect(0, 0, size, size);
	drawBackgroundLayer(ctx, size, design);

	if (hasBackgroundImage) {
		// Cover the symbol and its four-module quiet zone after filtering the photo.
		ctx.fillStyle = design.backgroundColor;
		ctx.fillRect(frame, frame, protectedSize, protectedSize);
	}

	// Draw QR modules with snapped integer edges to avoid hairline gaps
	ctx.fillStyle = design.foregroundColor;
	for (let r = 0; r < qr.size; r += 1) {
		const y0 = Math.floor(symbolStart + r * moduleSize);
		const y1 = Math.floor(symbolStart + (r + 1) * moduleSize);
		const h = Math.max(1, y1 - y0);
		for (let c = 0; c < qr.size; c += 1) {
			if (!qr.modules[r][c]) continue;
			const x0 = Math.floor(symbolStart + c * moduleSize);
			const x1 = Math.floor(symbolStart + (c + 1) * moduleSize);
			ctx.fillRect(x0, y0, Math.max(1, x1 - x0), h);
		}
	}

	// Draw center logo with solid background padding badge
	const logo = design.logoImage;
	if (logo?.element) {
		const layout = computeLogoLayout(
			size,
			qr.size * moduleSize,
			design.logoScale,
			logo.width,
			logo.height
		);
		ctx.save();
		ctx.fillStyle = design.backgroundColor;
		ctx.beginPath();
		ctx.roundRect(
			layout.badgeX,
			layout.badgeY,
			layout.badgeSize,
			layout.badgeSize,
			layout.badgeRadius
		);
		ctx.fill();
		ctx.drawImage(logo.element, layout.drawX, layout.drawY, layout.drawWidth, layout.drawHeight);
		ctx.restore();
	}

	// Optional structure overlay (preview-only)
	if (options.showOverlay) {
		for (let r = 0; r < qr.size; r += 1) {
			const y0 = Math.floor(symbolStart + r * moduleSize);
			const y1 = Math.floor(symbolStart + (r + 1) * moduleSize);
			const h = Math.max(1, y1 - y0);
			for (let c = 0; c < qr.size; c += 1) {
				const x0 = Math.floor(symbolStart + c * moduleSize);
				const x1 = Math.floor(symbolStart + (c + 1) * moduleSize);
				const group = OVERLAY_BY_KEY[roleToOverlayGroup(qr.roles[r][c])];
				ctx.fillStyle = group.fill;
				ctx.fillRect(x0, y0, Math.max(1, x1 - x0), h);
			}
		}
	}
}

function escapeXmlAttr(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}

function formatNum(value: number): string {
	return Number(value.toFixed(3)).toString();
}

export function buildQrSvg(qr: QrEncodeResult, design: QrRenderDesign, exportSize = 1024): string {
	const { frame, protectedSize, moduleSize, symbolStart } = computeQrLayout(
		exportSize,
		qr.size,
		design.backgroundImage !== null
	);
	const backgroundFill = escapeXmlAttr(design.backgroundColor);

	const defs: string[] = [];
	const layers: string[] = [
		`<rect width="${exportSize}" height="${exportSize}" fill="${backgroundFill}" />`
	];

	if (design.backgroundImage) {
		const blurStdDev = (design.backgroundBlur * exportSize) / PREVIEW_CANVAS_SIZE;
		const pad = Math.ceil(blurStdDev * 2);
		const slope = formatNum(design.backgroundBrightness / 100);
		const filterPrimitives: string[] = [];
		if (blurStdDev > 0) {
			filterPrimitives.push(`<feGaussianBlur stdDeviation="${formatNum(blurStdDev)}" />`);
		}
		if (design.backgroundBrightness !== 100) {
			filterPrimitives.push(
				`<feComponentTransfer><feFuncR type="linear" slope="${slope}" /><feFuncG type="linear" slope="${slope}" /><feFuncB type="linear" slope="${slope}" /></feComponentTransfer>`
			);
		}
		defs.push(
			`<clipPath id="qr-bg-clip"><rect width="${exportSize}" height="${exportSize}" /></clipPath>`
		);
		let filterAttr = '';
		if (filterPrimitives.length > 0) {
			defs.push(
				`<filter id="qr-bg-filter" x="-15%" y="-15%" width="130%" height="130%">${filterPrimitives.join('')}</filter>`
			);
			filterAttr = ' filter="url(#qr-bg-filter)"';
		}
		layers.push(
			`<g clip-path="url(#qr-bg-clip)"><image href="${escapeXmlAttr(design.backgroundImage.dataUrl)}" x="${-pad}" y="${-pad}" width="${exportSize + pad * 2}" height="${exportSize + pad * 2}" preserveAspectRatio="xMidYMid slice"${filterAttr} /></g>`,
			`<rect x="${frame}" y="${frame}" width="${protectedSize}" height="${protectedSize}" fill="${backgroundFill}" />`
		);
	}

	// Merge contiguous horizontal dark runs into a single compact path
	const pathParts: string[] = [];
	for (let r = 0; r < qr.size; r += 1) {
		const y = symbolStart + r * moduleSize;
		let c = 0;
		while (c < qr.size) {
			if (!qr.modules[r][c]) {
				c += 1;
				continue;
			}
			const start = c;
			while (c < qr.size && qr.modules[r][c]) {
				c += 1;
			}
			const x = symbolStart + start * moduleSize;
			const w = (c - start) * moduleSize;
			pathParts.push(
				`M${formatNum(x)} ${formatNum(y)}h${formatNum(w)}v${formatNum(moduleSize)}h-${formatNum(w)}z`
			);
		}
	}

	if (pathParts.length > 0) {
		layers.push(
			`<path d="${pathParts.join('')}" fill="${escapeXmlAttr(design.foregroundColor)}" shape-rendering="crispEdges" />`
		);
	}

	if (design.logoImage) {
		const layout = computeLogoLayout(
			exportSize,
			qr.size * moduleSize,
			design.logoScale,
			design.logoImage.width,
			design.logoImage.height
		);
		layers.push(
			`<rect x="${formatNum(layout.badgeX)}" y="${formatNum(layout.badgeY)}" width="${formatNum(layout.badgeSize)}" height="${formatNum(layout.badgeSize)}" rx="${formatNum(layout.badgeRadius)}" fill="${backgroundFill}" />`
		);
		layers.push(
			`<image href="${escapeXmlAttr(design.logoImage.dataUrl)}" x="${formatNum(layout.drawX)}" y="${formatNum(layout.drawY)}" width="${formatNum(layout.drawWidth)}" height="${formatNum(layout.drawHeight)}" preserveAspectRatio="xMidYMid meet" />`
		);
	}

	const defsMarkup = defs.length > 0 ? `<defs>${defs.join('')}</defs>` : '';
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${exportSize} ${exportSize}" width="${exportSize}" height="${exportSize}" role="img" aria-label="QR 코드">${defsMarkup}${layers.join('')}</svg>`;
}

export function loadImageFile(file: File): Promise<UploadedImageAsset> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onerror = () => reject(new Error('이미지 파일을 읽지 못했습니다.'));
		reader.onload = () => {
			if (typeof reader.result !== 'string') {
				reject(new Error('이미지 데이터를 변환하지 못했습니다.'));
				return;
			}
			const dataUrl = reader.result;
			const img = new Image();
			img.onload = () => {
				resolve({
					dataUrl,
					width: img.naturalWidth || img.width || 1,
					height: img.naturalHeight || img.height || 1,
					name: file.name,
					element: img
				});
			};
			img.onerror = () => reject(new Error('지원하지 않는 이미지 형식입니다.'));
			img.src = dataUrl;
		};
		reader.readAsDataURL(file);
	});
}

export function exportQrPngBlob(
	qr: QrEncodeResult,
	design: QrRenderDesign,
	size: ExportPngSize
): Promise<Blob> {
	const canvas = document.createElement('canvas');
	renderQrToCanvas(canvas, qr, design, { size, showOverlay: false });
	return new Promise((resolve, reject) => {
		canvas.toBlob((blob) => {
			if (!blob) {
				reject(new Error('PNG 이미지를 생성하지 못했습니다.'));
				return;
			}
			resolve(blob);
		}, 'image/png');
	});
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	document.body.append(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyPngBlobToClipboard(blob: Blob): Promise<void> {
	if (
		typeof navigator === 'undefined' ||
		!navigator.clipboard?.write ||
		typeof ClipboardItem === 'undefined'
	) {
		throw new Error('이 브라우저에서는 이미지 클립보드 복사를 지원하지 않습니다.');
	}
	await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}

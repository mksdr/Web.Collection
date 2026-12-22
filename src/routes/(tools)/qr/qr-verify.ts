import type { QrEncodeResult } from './qr-encoder';
import { PREVIEW_CANVAS_SIZE, renderQrToCanvas, type QrRenderDesign } from './qr-render';

export type DecoderEngine = 'BarcodeDetector' | 'jsQR';
export type VerifyStatus = 'idle' | 'verifying' | 'pass' | 'mismatch' | 'fail';

export interface QrVerificationResult {
	status: VerifyStatus;
	engine: DecoderEngine | null;
	decodedText: string | null;
	message: string;
}

interface BarcodeDetectorLike {
	detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorConstructor {
	new (options?: { formats?: string[] }): BarcodeDetectorLike;
	getSupportedFormats?: () => Promise<string[]>;
}

let nativeSupportPromise: Promise<boolean> | null = null;
let jsQrLoaderPromise: Promise<typeof import('jsqr').default> | null = null;

function getBarcodeDetectorCtor(): BarcodeDetectorConstructor | null {
	const candidate = (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector;
	return typeof candidate === 'function' ? (candidate as BarcodeDetectorConstructor) : null;
}

async function supportsNativeQrDetector(): Promise<boolean> {
	if (!nativeSupportPromise) {
		nativeSupportPromise = (async () => {
			const Ctor = getBarcodeDetectorCtor();
			if (!Ctor) return false;
			if (typeof Ctor.getSupportedFormats === 'function') {
				try {
					const formats = await Ctor.getSupportedFormats();
					return formats.includes('qr_code');
				} catch {
					return false;
				}
			}
			return true;
		})();
	}
	return nativeSupportPromise;
}

async function loadJsQr(): Promise<typeof import('jsqr').default> {
	if (!jsQrLoaderPromise) {
		jsQrLoaderPromise = import('jsqr').then((mod) => mod.default);
	}
	return jsQrLoaderPromise;
}

function buildResult(
	decodedText: string | null,
	expectedPayload: string,
	engine: DecoderEngine
): QrVerificationResult {
	if (decodedText === null) {
		return {
			status: 'fail',
			engine,
			decodedText: null,
			message: '스캔 인식 실패 — 명암비, 배경 밝기, 로고 크기 또는 오류 정정 레벨을 조정해 보세요.'
		};
	}

	if (decodedText === expectedPayload) {
		return {
			status: 'pass',
			engine,
			decodedText,
			message: `스캔 가능 (${engine} 검증 통과)`
		};
	}

	return {
		status: 'mismatch',
		engine,
		decodedText,
		message: `인식된 내용이 입력과 다릅니다 (${engine})`
	};
}

export async function verifyQrDesign(
	qr: QrEncodeResult,
	design: QrRenderDesign,
	expectedPayload: string
): Promise<QrVerificationResult> {
	const canvas = document.createElement('canvas');
	renderQrToCanvas(canvas, qr, design, {
		size: PREVIEW_CANVAS_SIZE,
		showOverlay: false
	});

	if (await supportsNativeQrDetector()) {
		const Ctor = getBarcodeDetectorCtor();
		if (Ctor) {
			try {
				const detector = new Ctor({ formats: ['qr_code'] });
				const detected = await detector.detect(canvas);
				const firstValue = detected.find((item) => typeof item.rawValue === 'string')?.rawValue;
				if (typeof firstValue === 'string') {
					return buildResult(firstValue, expectedPayload, 'BarcodeDetector');
				}
				return buildResult(null, expectedPayload, 'BarcodeDetector');
			} catch {
				// Fall through to jsQR if native BarcodeDetector fails at runtime
			}
		}
	}

	const ctx = canvas.getContext('2d', { willReadFrequently: true });
	if (!ctx) {
		return buildResult(null, expectedPayload, 'jsQR');
	}
	const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
	const jsQR = await loadJsQr();
	const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
		inversionAttempts: 'attemptBoth'
	});
	return buildResult(decoded?.data ?? null, expectedPayload, 'jsQR');
}

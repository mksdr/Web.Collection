<script lang="ts">
	import { browser } from '$app/env';
	import Button from '#lib/components/Button.svelte';
	import DesignControls from './DesignControls.svelte';
	import PayloadTabs from './PayloadTabs.svelte';
	import TechPanel from './TechPanel.svelte';
	import {
		evaluateBackgroundPixelsContrast,
		evaluateColorContrast,
		type ContrastAssessment
	} from './contrast';
	import {
		buildActivePayload,
		type PayloadTab,
		type VCardPayloadInput,
		type WifiPayloadInput
	} from './payloads';
	import {
		QrCapacityError,
		encodeQr,
		type EccLevel,
		type MaskChoice,
		type QrEncodeResult
	} from './qr-encoder';
	import {
		PREVIEW_CANVAS_SIZE,
		buildQrSvg,
		copyPngBlobToClipboard,
		exportQrPngBlob,
		loadImageFile,
		renderQrToCanvas,
		triggerBlobDownload,
		type ExportPngSize,
		type QrRenderDesign,
		type UploadedImageAsset
	} from './qr-render';
	import { verifyQrDesign, type DecoderEngine, type QrVerificationResult } from './qr-verify';

	const uid = $props.id();
	const DEFAULT_FG = '#000000';
	const DEFAULT_BG = '#ffffff';
	const PNG_SIZES: readonly ExportPngSize[] = [512, 1024, 2048];

	// Payload state (memory-only; never persisted for privacy)
	let payloadTab = $state<PayloadTab>('text');
	let textValue = $state('https://example.com');
	let wifi = $state<WifiPayloadInput>({
		ssid: '',
		encryption: 'WPA',
		password: '',
		hidden: false
	});
	let vcard = $state<VCardPayloadInput>({
		fullName: '',
		phone: '',
		email: '',
		organization: '',
		title: '',
		url: '',
		address: ''
	});

	// Design state
	let ecc = $state<EccLevel>('M');
	let foregroundColor = $state(DEFAULT_FG);
	let backgroundColor = $state(DEFAULT_BG);
	let backgroundImage = $state<UploadedImageAsset | null>(null);
	let backgroundBlur = $state(4);
	let backgroundBrightness = $state(135);
	let logoImage = $state<UploadedImageAsset | null>(null);
	let logoScale = $state(0.2);
	let eccAutoNote = $state<string | null>(null);
	let uploadError = $state<string | null>(null);

	// Technical inspection state
	let maskChoice = $state<MaskChoice>('auto');
	let showOverlay = $state(false);

	// Export state
	let exportPngSize = $state<ExportPngSize>(1024);
	let copyFeedback = $state('');
	let copyFailed = $state(false);
	let lastCopyAnnouncement = '';
	let copyTimer: ReturnType<typeof setTimeout> | null = null;

	// Preview & verification state
	let previewCanvas = $state<HTMLCanvasElement | null>(null);
	let sampledContrast = $state<ContrastAssessment | null>(null);
	let lastEngine: DecoderEngine | null = null;
	let verification = $state<QrVerificationResult>({
		status: 'idle',
		engine: null,
		decodedText: null,
		message: '입력 대기 중'
	});

	const payload = $derived(buildActivePayload(payloadTab, textValue, wifi, vcard));
	const byteLength = $derived(new TextEncoder().encode(payload).length);

	const encodeOutcome = $derived.by((): { qr: QrEncodeResult | null; error: string | null } => {
		if (!payload) {
			return { qr: null, error: null };
		}
		try {
			return { qr: encodeQr(payload, { ecc, mask: maskChoice }), error: null };
		} catch (error) {
			if (error instanceof QrCapacityError) {
				return { qr: null, error: error.message };
			}
			return { qr: null, error: 'QR 코드를 생성하는 중 오류가 발생했습니다.' };
		}
	});

	const qr = $derived(encodeOutcome.qr);

	const design = $derived<QrRenderDesign>({
		foregroundColor,
		backgroundColor,
		backgroundImage,
		backgroundBlur,
		backgroundBrightness,
		logoImage,
		logoScale
	});

	const baseContrast = $derived(evaluateColorContrast(foregroundColor, backgroundColor));
	const contrast = $derived(backgroundImage && sampledContrast ? sampledContrast : baseContrast);

	// Render preview canvas and sample blurred background contrast when a background image is active
	$effect(() => {
		if (!browser || !previewCanvas || !qr) {
			sampledContrast = null;
			return;
		}
		const bgPixels = renderQrToCanvas(previewCanvas, qr, design, {
			size: PREVIEW_CANVAS_SIZE,
			showOverlay,
			captureBackgroundPixels: design.backgroundImage !== null
		});
		sampledContrast = bgPixels
			? evaluateBackgroundPixelsContrast(
					design.foregroundColor,
					bgPixels.data,
					bgPixels.width,
					bgPixels.height
				)
			: null;
	});

	// Automatically re-verify rendered pixels via browser decoder after generation
	$effect(() => {
		if (!browser) return;
		const currentQr = qr;
		const currentDesign = design;
		const currentPayload = payload;

		if (!currentQr || !currentPayload) {
			verification = {
				status: 'idle',
				engine: null,
				decodedText: null,
				message: '입력 대기 중'
			};
			return;
		}

		let cancelled = false;
		verification = {
			status: 'verifying',
			engine: lastEngine,
			decodedText: null,
			message: '스캔 가능 여부 확인 중…'
		};

		const timer = setTimeout(() => {
			void verifyQrDesign(currentQr, currentDesign, currentPayload).then((result) => {
				if (!cancelled) {
					lastEngine = result.engine;
					verification = result;
				}
			});
		}, 60);

		return () => {
			cancelled = true;
			clearTimeout(timer);
		};
	});

	async function handleBackgroundUpload(file: File) {
		uploadError = null;
		try {
			backgroundImage = await loadImageFile(file);
		} catch (error) {
			uploadError = error instanceof Error ? error.message : '배경 이미지를 불러오지 못했습니다.';
		}
	}

	function handleBackgroundRemove() {
		backgroundImage = null;
		sampledContrast = null;
		uploadError = null;
	}

	async function handleLogoUpload(file: File) {
		uploadError = null;
		try {
			logoImage = await loadImageFile(file);
			if (ecc !== 'H') {
				ecc = 'H';
				eccAutoNote =
					'중앙 로고 삽입으로 오류 정정 레벨을 H(30%)로 자동 상향했습니다. 필요 시 직접 변경할 수 있습니다.';
			}
		} catch (error) {
			uploadError = error instanceof Error ? error.message : '로고 이미지를 불러오지 못했습니다.';
		}
	}

	function handleLogoRemove() {
		logoImage = null;
		eccAutoNote = null;
		uploadError = null;
	}

	function handleResetColors() {
		foregroundColor = DEFAULT_FG;
		backgroundColor = DEFAULT_BG;
	}

	function announceCopy(message: string, failed: boolean) {
		if (copyTimer) clearTimeout(copyTimer);
		let nextMessage = message;
		if (nextMessage === lastCopyAnnouncement) {
			nextMessage += '\u00A0';
		}
		lastCopyAnnouncement = nextMessage;
		copyFailed = failed;
		copyFeedback = '';
		requestAnimationFrame(() => {
			copyFeedback = nextMessage;
		});
		copyTimer = setTimeout(() => {
			copyFeedback = '';
			copyFailed = false;
		}, 2500);
	}

	async function handleDownloadPng() {
		if (!qr) return;
		const blob = await exportQrPngBlob(qr, design, exportPngSize);
		triggerBlobDownload(blob, `qr-${exportPngSize}px.png`);
	}

	function handleDownloadSvg() {
		if (!qr) return;
		const svgMarkup = buildQrSvg(qr, design, 1024);
		const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
		triggerBlobDownload(blob, 'qr.svg');
	}

	async function handleCopyPng() {
		if (!qr) return;
		try {
			const blob = await exportQrPngBlob(qr, design, exportPngSize);
			await copyPngBlobToClipboard(blob);
			announceCopy('PNG 이미지를 복사했습니다.', false);
		} catch (error) {
			announceCopy(error instanceof Error ? error.message : '클립보드 복사에 실패했습니다.', true);
		}
	}
</script>

<div class="workspace-shell">
	<div class="workspace-grid">
		<div class="controls-column">
			<PayloadTabs bind:tab={payloadTab} bind:textValue bind:wifi bind:vcard {byteLength} />
			<DesignControls
				bind:ecc
				bind:foregroundColor
				bind:backgroundColor
				{backgroundImage}
				bind:backgroundBlur
				bind:backgroundBrightness
				{logoImage}
				bind:logoScale
				{eccAutoNote}
				{uploadError}
				onBackgroundUpload={handleBackgroundUpload}
				onBackgroundRemove={handleBackgroundRemove}
				onLogoUpload={handleLogoUpload}
				onLogoRemove={handleLogoRemove}
				onResetColors={handleResetColors}
			/>
		</div>

		<aside class="preview-column" aria-labelledby={`${uid}-preview-title`}>
			<div class="preview-card surface-panel">
				<h2 id={`${uid}-preview-title`}>미리보기 및 내보내기</h2>
				<div class="canvas-frame">
					{#if qr}
						<canvas
							bind:this={previewCanvas}
							class="qr-canvas"
							width={PREVIEW_CANVAS_SIZE}
							height={PREVIEW_CANVAS_SIZE}
						>
							생성된 QR 코드 (버전 {qr.version}, 오류 정정 {qr.ecc})
						</canvas>
					{:else if encodeOutcome.error}
						<p class="placeholder-message error" role="alert">{encodeOutcome.error}</p>
					{:else}
						<p class="placeholder-message">
							{#if payloadTab === 'wifi'}
								Wi-Fi 네트워크 이름(SSID)을 입력하면 QR 코드가 생성됩니다.
							{:else if payloadTab === 'vcard'}
								연락처 이름을 입력하면 vCard QR 코드가 생성됩니다.
							{:else}
								URL 또는 텍스트를 입력하면 QR 코드가 생성됩니다.
							{/if}
						</p>
					{/if}
				</div>

				{#if qr}
					<div class="badge-stack">
						<div
							class="status-badge"
							class:badge-ok={contrast.status === 'ok'}
							class:badge-warn={contrast.status !== 'ok'}
							data-testid="contrast-badge"
						>
							<span aria-hidden="true">{contrast.status === 'ok' ? '✓' : '⚠'}</span>
							<span>{contrast.message}</span>
						</div>

						<div
							class="status-badge"
							class:badge-ok={verification.status === 'pass'}
							class:badge-fail={verification.status === 'fail' ||
								verification.status === 'mismatch'}
							class:badge-neutral={verification.status === 'idle' ||
								verification.status === 'verifying'}
							role="status"
							data-testid="verify-badge"
						>
							<span aria-hidden="true">
								{#if verification.status === 'pass'}
									✓
								{:else if verification.status === 'fail' || verification.status === 'mismatch'}
									✕
								{:else}
									…
								{/if}
							</span>
							<span>{verification.message}</span>
						</div>
					</div>
				{/if}

				<div class="export-section">
					<fieldset class="size-group">
						<legend>PNG 해상도</legend>
						<div class="size-options">
							{#each PNG_SIZES as size (size)}
								{@const sizeId = `${uid}-png-${size}`}
								<label class="size-option" for={sizeId}>
									<input
										id={sizeId}
										type="radio"
										name={`${uid}-png-size`}
										value={String(size)}
										checked={exportPngSize === size}
										onchange={() => (exportPngSize = size)}
									/>
									<span>{size}px</span>
								</label>
							{/each}
						</div>
					</fieldset>

					<div class="export-actions">
						<Button
							variant="primary"
							class="png-download"
							disabled={!qr}
							onclick={handleDownloadPng}
						>
							PNG 다운로드
						</Button>
						<Button disabled={!qr} onclick={handleDownloadSvg}>SVG 다운로드</Button>
						<Button disabled={!qr} onclick={handleCopyPng}>PNG 복사</Button>
					</div>
					<span
						class="copy-status"
						class:copy-error={copyFailed}
						role="status"
						data-testid="copy-status"
					>
						{copyFeedback}
					</span>
				</div>
			</div>
		</aside>
	</div>

	<TechPanel {qr} bind:maskChoice bind:showOverlay {verification} />
</div>

<style>
	.workspace-shell {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		gap: var(--space-lg);
	}

	.workspace-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-lg);
		align-items: start;
	}

	@container (min-width: 50rem) {
		.workspace-grid {
			grid-template-columns: minmax(0, 1.15fr) minmax(18rem, 0.85fr);
		}

		@media (min-height: 48rem) {
			.preview-column {
				position: sticky;
				inset-block-start: var(--space-md);
			}
		}
	}

	.controls-column {
		display: flex;
		flex-direction: column;
		gap: var(--space-lg);
	}

	.preview-card {
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
		padding: var(--panel-padding);
	}

	.canvas-frame {
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		inline-size: min(100%, 20rem);
		margin-inline: auto;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background-color: var(--color-surface-muted);
		overflow: hidden;
	}

	.qr-canvas {
		display: block;
		inline-size: 100%;
		block-size: 100%;
	}

	.placeholder-message {
		margin: 0;
		padding-inline: var(--space-md);
		color: var(--color-text-muted);
		text-align: center;
	}

	.placeholder-message.error {
		color: var(--color-danger);
	}

	.badge-stack {
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
	}

	.status-badge {
		display: flex;
		align-items: safe center;
		gap: var(--space-sm);
		padding-block: var(--space-xs);
		padding-inline: var(--space-sm);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		font-size: var(--text-sm);
	}

	.badge-ok {
		background-color: var(--color-success-bg);
		color: var(--color-success);
	}

	.badge-warn {
		background-color: var(--color-warning-bg);
		color: var(--color-warning);
	}

	.badge-fail {
		background-color: var(--color-danger-bg);
		color: var(--color-danger);
	}

	.badge-neutral {
		background-color: var(--color-surface-muted);
		color: var(--color-text-muted);
	}

	.export-section {
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
		padding-block-start: var(--space-md);
		border-block-start: 1px solid var(--color-border);
	}

	.size-group {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	.size-group legend {
		margin-block-end: var(--space-xs);
		font-size: var(--text-sm);
		font-weight: var(--weight-medium);
		color: var(--color-text-muted);
	}

	.size-options {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-sm);
	}

	.size-option {
		display: inline-flex;
		align-items: safe center;
		gap: var(--space-xs);
		min-block-size: var(--control-size-compact);
		padding-block: var(--space-xs);
		padding-inline: var(--space-sm);
		border: 1px solid var(--color-control-border);
		border-radius: var(--radius-sm);
		background-color: var(--color-surface);
		font-size: var(--text-sm);
		cursor: pointer;
	}

	.size-option:has(:checked) {
		border-color: var(--color-accent);
		background-color: var(--color-accent-soft);
	}

	.export-actions {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--space-sm);
	}

	.export-actions :global(.png-download) {
		grid-column: 1 / -1;
	}

	.copy-status {
		min-block-size: 1.25rem;
		font-size: var(--text-sm);
		color: var(--color-success);
	}

	.copy-status.copy-error {
		color: var(--color-danger);
	}
</style>

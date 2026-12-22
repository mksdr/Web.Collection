<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import { parseHexColor } from './contrast';
	import type { EccLevel } from './qr-encoder';
	import type { UploadedImageAsset } from './qr-render';

	interface Props {
		ecc: EccLevel;
		foregroundColor: string;
		backgroundColor: string;
		backgroundImage: UploadedImageAsset | null;
		backgroundBlur: number;
		backgroundBrightness: number;
		logoImage: UploadedImageAsset | null;
		logoScale: number;
		eccAutoNote: string | null;
		uploadError: string | null;
		onBackgroundUpload: (file: File) => void;
		onBackgroundRemove: () => void;
		onLogoUpload: (file: File) => void;
		onLogoRemove: () => void;
		onResetColors: () => void;
	}

	let {
		ecc = $bindable<EccLevel>('M'),
		foregroundColor = $bindable('#000000'),
		backgroundColor = $bindable('#ffffff'),
		backgroundImage,
		backgroundBlur = $bindable(4),
		backgroundBrightness = $bindable(135),
		logoImage,
		logoScale = $bindable(0.2),
		eccAutoNote,
		uploadError,
		onBackgroundUpload,
		onBackgroundRemove,
		onLogoUpload,
		onLogoRemove,
		onResetColors
	}: Props = $props();

	const uid = $props.id();
	let bgFileInput: HTMLInputElement | null = null;
	let logoFileInput: HTMLInputElement | null = null;

	const ECC_OPTIONS: readonly { value: EccLevel; label: string; recovery: string }[] = [
		{ value: 'L', label: 'L', recovery: '약 7%' },
		{ value: 'M', label: 'M', recovery: '약 15%' },
		{ value: 'Q', label: 'Q', recovery: '약 25%' },
		{ value: 'H', label: 'H', recovery: '약 30%' }
	];

	function handleHexInput(raw: string, setter: (hex: string) => void) {
		const trimmed = raw.trim();
		const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
		if (/^#[0-9a-fA-F]{6}$/.test(normalized) && parseHexColor(normalized)) {
			setter(normalized.toLowerCase());
		}
	}

	function handleBgChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (file) {
			onBackgroundUpload(file);
		}
	}

	function handleLogoChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (file) {
			onLogoUpload(file);
		}
	}

	function clearBackground() {
		if (bgFileInput) bgFileInput.value = '';
		onBackgroundRemove();
	}

	function clearLogo() {
		if (logoFileInput) logoFileInput.value = '';
		onLogoRemove();
	}
</script>

<section class="design-section surface-panel">
	<h2>디자인 및 오류 정정</h2>

	<fieldset class="control-group">
		<legend>오류 정정 레벨 (ECC)</legend>
		<div class="ecc-grid">
			{#each ECC_OPTIONS as option (option.value)}
				{@const eccId = `${uid}-ecc-${option.value}`}
				<label class="ecc-option" for={eccId}>
					<input
						id={eccId}
						type="radio"
						name={`${uid}-ecc`}
						value={option.value}
						checked={ecc === option.value}
						onchange={() => (ecc = option.value)}
					/>
					<span class="ecc-code">{option.label}</span>
					<span class="ecc-desc">{option.recovery}</span>
				</label>
			{/each}
		</div>
		{#if eccAutoNote}
			<p class="helper-note" role="status">{eccAutoNote}</p>
		{/if}
	</fieldset>

	<div class="control-group">
		<div class="group-header">
			<h3>색상</h3>
			<Button size="compact" onclick={onResetColors}>기본값 복원</Button>
		</div>
		<div class="color-grid">
			<div class="color-field">
				<label for={`${uid}-fg-color`}>전경색 (모듈)</label>
				<div class="color-inputs">
					<input
						id={`${uid}-fg-color`}
						type="color"
						bind:value={foregroundColor}
						aria-label="전경색 선택기"
					/>
					<input
						type="text"
						class="text-control hex-input"
						aria-label="전경색 HEX 코드"
						value={foregroundColor}
						oninput={(event) =>
							handleHexInput(event.currentTarget.value, (hex) => {
								foregroundColor = hex;
							})}
						autocorrect="off"
						autocapitalize="none"
						spellcheck="false"
					/>
				</div>
			</div>

			<div class="color-field">
				<label for={`${uid}-bg-color`}>배경색 (Quiet Zone)</label>
				<div class="color-inputs">
					<input
						id={`${uid}-bg-color`}
						type="color"
						bind:value={backgroundColor}
						aria-label="배경색 선택기"
					/>
					<input
						type="text"
						class="text-control hex-input"
						aria-label="배경색 HEX 코드"
						value={backgroundColor}
						oninput={(event) =>
							handleHexInput(event.currentTarget.value, (hex) => {
								backgroundColor = hex;
							})}
						autocorrect="off"
						autocapitalize="none"
						spellcheck="false"
					/>
				</div>
			</div>
		</div>
		<p class="quiet-note">배경색은 QR의 밝은 모듈과 상하좌우 4모듈 여백에 적용됩니다.</p>
	</div>

	<div class="control-group">
		<div class="group-header">
			<h3>뒷 배경 이미지</h3>
			{#if backgroundImage}
				<Button size="compact" onclick={clearBackground}>이미지 제거</Button>
			{/if}
		</div>
		<div class="file-row">
			<label class="file-label" for={`${uid}-bg-file`}>배경 이미지 파일</label>
			<input
				bind:this={bgFileInput}
				id={`${uid}-bg-file`}
				type="file"
				accept="image/*"
				aria-describedby={`${uid}-bg-note`}
				onchange={handleBgChange}
			/>
			<p class="helper-note" id={`${uid}-bg-note`}>배경 이미지는 4모듈 여백 바깥에 표시됩니다.</p>
		</div>
		{#if backgroundImage}
			<p class="file-name">선택됨: {backgroundImage.name}</p>
			<div class="slider-grid">
				<div class="slider-field">
					<div class="slider-label-row">
						<label for={`${uid}-bg-blur`}>블러</label>
						<output for={`${uid}-bg-blur`}>{backgroundBlur}px</output>
					</div>
					<input
						id={`${uid}-bg-blur`}
						type="range"
						min="0"
						max="20"
						step="1"
						bind:value={backgroundBlur}
					/>
				</div>

				<div class="slider-field">
					<div class="slider-label-row">
						<label for={`${uid}-bg-bright`}>밝기</label>
						<output for={`${uid}-bg-bright`}>{backgroundBrightness}%</output>
					</div>
					<input
						id={`${uid}-bg-bright`}
						type="range"
						min="50"
						max="200"
						step="5"
						bind:value={backgroundBrightness}
					/>
				</div>
			</div>
		{/if}
	</div>

	<div class="control-group">
		<div class="group-header">
			<h3>중앙 로고</h3>
			{#if logoImage}
				<Button size="compact" onclick={clearLogo}>로고 제거</Button>
			{/if}
		</div>
		<div class="file-row">
			<label class="file-label" for={`${uid}-logo-file`}>로고 이미지 파일</label>
			<input
				bind:this={logoFileInput}
				id={`${uid}-logo-file`}
				type="file"
				accept="image/*"
				onchange={handleLogoChange}
			/>
		</div>
		{#if logoImage}
			<p class="file-name">선택됨: {logoImage.name}</p>
			<div class="slider-field">
				<div class="slider-label-row">
					<label for={`${uid}-logo-scale`}>로고 크기</label>
					<output for={`${uid}-logo-scale`}>{Math.round(logoScale * 100)}%</output>
				</div>
				<input
					id={`${uid}-logo-scale`}
					type="range"
					min="0.12"
					max="0.26"
					step="0.01"
					bind:value={logoScale}
				/>
			</div>
		{/if}
	</div>

	{#if uploadError}
		<p class="upload-error" role="alert">{uploadError}</p>
	{/if}
</section>

<style>
	.design-section {
		display: flex;
		flex-direction: column;
		gap: var(--space-lg);
		padding: var(--panel-padding);
	}

	.control-group {
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
	}

	.control-group legend,
	.control-group h3 {
		font-size: var(--text-body);
		font-weight: var(--weight-medium);
	}

	.control-group legend {
		margin-block-end: var(--space-sm);
	}

	.group-header {
		display: flex;
		flex-wrap: wrap;
		align-items: safe center;
		justify-content: space-between;
		gap: var(--space-sm);
	}

	.ecc-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 6.5rem), 1fr));
		gap: var(--space-sm);
	}

	.ecc-option {
		display: flex;
		align-items: safe center;
		gap: var(--space-xs);
		min-block-size: var(--control-size-compact);
		padding-block: var(--space-xs);
		padding-inline: var(--space-sm);
		border: 1px solid var(--color-control-border);
		border-radius: var(--radius-sm);
		background-color: var(--color-surface);
		cursor: pointer;
	}

	.ecc-option:has(:checked) {
		border-color: var(--color-accent);
		background-color: var(--color-accent-soft);
	}

	.ecc-code {
		font-weight: var(--weight-bold);
	}

	.ecc-desc {
		color: var(--color-text-muted);
		font-size: var(--text-xs);
	}

	.color-grid,
	.slider-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
		gap: var(--space-sm) var(--space-md);
	}

	.color-field,
	.slider-field,
	.file-row {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	.color-field label,
	.file-label,
	.slider-label-row {
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.color-inputs {
		display: flex;
		align-items: safe center;
		gap: var(--space-sm);
	}

	.color-inputs input[type='color'] {
		inline-size: var(--control-size);
		block-size: var(--control-size);
		padding: var(--space-xs);
		border: 1px solid var(--color-control-border);
		border-radius: var(--radius-sm);
		background-color: var(--color-surface);
		cursor: pointer;
	}

	.hex-input {
		font-family: var(--font-mono);
	}

	.file-row input[type='file'] {
		max-inline-size: 100%;
		font-size: var(--text-sm);
	}

	.file-row input::file-selector-button {
		min-block-size: var(--control-size-compact);
		margin-inline-end: var(--space-sm);
		padding-inline: var(--space-sm);
		border: 1px solid var(--color-control-border);
		border-radius: var(--radius-sm);
		background-color: var(--color-surface-muted);
		color: var(--color-text);
		font: inherit;
		cursor: pointer;
	}

	.slider-label-row {
		display: flex;
		align-items: safe center;
		justify-content: space-between;
	}

	.slider-label-row output {
		font-variant-numeric: tabular-nums;
		color: var(--color-text);
		font-weight: var(--weight-medium);
	}

	.slider-field input[type='range'] {
		inline-size: 100%;
		min-block-size: var(--control-size-compact);
	}

	.helper-note,
	.quiet-note,
	.file-name {
		margin-block-start: 0;
		color: var(--color-text-muted);
		font-size: var(--text-xs);
	}

	.upload-error {
		margin-block-start: 0;
		padding-block: var(--space-sm);
		padding-inline: var(--space-sm);
		border: 1px solid var(--color-danger);
		border-radius: var(--radius-sm);
		background-color: var(--color-danger-bg);
		color: var(--color-danger);
		font-size: var(--text-sm);
	}
</style>

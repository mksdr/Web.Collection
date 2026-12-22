<script lang="ts">
	import type { MaskChoice, QrEncodeResult } from './qr-encoder';
	import { OVERLAY_GROUPS, countOverlayGroups } from './qr-render';
	import type { QrVerificationResult } from './qr-verify';

	interface Props {
		qr: QrEncodeResult | null;
		maskChoice: MaskChoice;
		showOverlay: boolean;
		verification: QrVerificationResult;
	}

	let {
		qr,
		maskChoice = $bindable<MaskChoice>('auto'),
		showOverlay = $bindable(false),
		verification
	}: Props = $props();

	const uid = $props.id();

	const MODE_LABELS: Record<QrEncodeResult['mode'], string> = {
		numeric: '숫자 (Numeric)',
		alphanumeric: '영숫자 (Alphanumeric)',
		byte: '바이트 (UTF-8)'
	};

	const overlayCounts = $derived(qr ? countOverlayGroups(qr) : null);
	const totalModules = $derived(qr ? qr.size * qr.size : 0);
</script>

<details class="tech-panel surface-panel">
	<summary class="tech-summary">기술 체험 · 마스크 패턴 · 구조 오버레이 · 디코더 상세</summary>

	<div class="tech-content">
		{#if !qr}
			<p class="empty-note">
				페이로드를 입력하면 마스크 패턴, 구조 오버레이, 디코더 결과를 확인할 수 있습니다.
			</p>
		{:else}
			<dl class="metrics-grid">
				<div class="metric-item">
					<dt>버전 · 크기</dt>
					<dd>v{qr.version} ({qr.size}×{qr.size})</dd>
				</div>
				<div class="metric-item">
					<dt>인코딩 모드</dt>
					<dd>{MODE_LABELS[qr.mode]}</dd>
				</div>
				<div class="metric-item">
					<dt>데이터 / ECC</dt>
					<dd>{qr.dataCodewords} / {qr.eccCodewords} 코드워드</dd>
				</div>
				<div class="metric-item">
					<dt>적용 마스크</dt>
					<dd>
						#{qr.appliedMask}{maskChoice === 'auto'
							? ' (자동 최적)'
							: ` (수동 · 최적 #${qr.autoMask})`}
					</dd>
				</div>
			</dl>

			<fieldset class="subsection">
				<legend>마스크 패턴 비교 및 선택 (페널티가 낮을수록 최적)</legend>
				<div class="mask-grid">
					<label class="mask-card" for={`${uid}-mask-auto`}>
						<input
							id={`${uid}-mask-auto`}
							type="radio"
							name={`${uid}-mask`}
							value="auto"
							checked={maskChoice === 'auto'}
							onchange={() => (maskChoice = 'auto')}
						/>
						<span class="mask-title">자동 선택</span>
						<span class="mask-score">최적 #{qr.autoMask}</span>
						<span class="mask-rules">
							총점 {qr.maskScores[qr.autoMask].total}
						</span>
					</label>

					{#each qr.maskScores as item (item.mask)}
						{@const maskId = `${uid}-mask-${item.mask}`}
						<label class="mask-card" for={maskId}>
							<input
								id={maskId}
								type="radio"
								name={`${uid}-mask`}
								value={String(item.mask)}
								checked={maskChoice === item.mask}
								onchange={() => (maskChoice = item.mask)}
							/>
							<span class="mask-title">
								마스크 {item.mask}
								{#if item.mask === qr.autoMask}
									<span class="optimal-tag">최적</span>
								{/if}
							</span>
							<span class="mask-score">총점 {item.total}</span>
							<span class="mask-rules">
								연속 {item.rule1} · 2×2 {item.rule2} · 유사 {item.rule3} · 비율 {item.rule4}
							</span>
						</label>
					{/each}
				</div>
			</fieldset>

			<div class="subsection">
				<h3>구조 오버레이</h3>
				<label class="overlay-toggle" for={`${uid}-overlay-toggle`}>
					<input id={`${uid}-overlay-toggle`} type="checkbox" bind:checked={showOverlay} />
					<span>미리보기에 영역별 색상 오버레이 표시 (내보내기 및 스캔 검증에는 미포함)</span>
				</label>

				{#if overlayCounts}
					<ul class="legend-list" role="list">
						{#each OVERLAY_GROUPS as group (group.key)}
							{@const count = overlayCounts[group.key]}
							{@const pct = totalModules > 0 ? ((count * 100) / totalModules).toFixed(1) : '0.0'}
							<li class="legend-item">
								<span class="legend-swatch" style:background-color={group.swatch} aria-hidden="true"
								></span>
								<span class="legend-name">{group.label}</span>
								<span class="legend-count">{count}모듈 ({pct}%)</span>
							</li>
						{/each}
					</ul>
				{/if}
			</div>

			<div class="subsection">
				<h3>브라우저 디코더 재검증 상세</h3>
				<p class="verify-meta">
					엔진: <strong>{verification.engine ?? '확인 중'}</strong> · 결과: {verification.message}
				</p>
				{#if verification.decodedText !== null}
					<pre class="decoded-output"><code>{verification.decodedText}</code></pre>
				{/if}
			</div>
		{/if}
	</div>
</details>

<style>
	.tech-summary {
		list-style: none;
		display: flex;
		align-items: safe center;
		gap: var(--space-sm);
		min-block-size: 3rem;
		padding-block: var(--space-sm);
		padding-inline: var(--panel-padding);
		border-radius: var(--radius-lg);
		font-weight: var(--weight-medium);
		cursor: pointer;
	}

	.tech-summary::-webkit-details-marker {
		display: none;
	}

	.tech-summary::before {
		content: '';
		inline-size: 0.55rem;
		block-size: 0.55rem;
		flex-shrink: 0;
		border-inline-end: 2px solid currentColor;
		border-block-end: 2px solid currentColor;
		rotate: -45deg;
		transition: rotate var(--motion-fast);
	}

	.tech-panel[open] > .tech-summary::before {
		rotate: 45deg;
	}

	.tech-content {
		display: flex;
		flex-direction: column;
		gap: var(--space-lg);
		padding: var(--panel-padding);
		border-block-start: 1px solid var(--color-border);
	}

	.empty-note,
	.verify-meta {
		margin-block-start: 0;
		color: var(--color-text-muted);
		font-size: var(--text-sm);
	}

	.metrics-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
		gap: var(--space-sm);
		margin: 0;
	}

	.metric-item {
		padding-block: var(--space-sm);
		padding-inline: var(--space-sm);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background-color: var(--color-surface-muted);
	}

	.metric-item dt {
		color: var(--color-text-muted);
		font-size: var(--text-xs);
	}

	.metric-item dd {
		margin: var(--space-xs) 0 0;
		font-weight: var(--weight-medium);
		font-variant-numeric: tabular-nums;
	}

	.subsection {
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
	}

	.subsection legend,
	.subsection h3 {
		font-size: var(--text-body);
		font-weight: var(--weight-medium);
	}

	.subsection legend {
		margin-block-end: var(--space-sm);
	}

	.mask-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 10.5rem), 1fr));
		gap: var(--space-sm);
	}

	.mask-card {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		padding-block: var(--space-sm);
		padding-inline: var(--space-sm);
		border: 1px solid var(--color-control-border);
		border-radius: var(--radius-sm);
		background-color: var(--color-surface);
		cursor: pointer;
	}

	.mask-card:has(:checked) {
		border-color: var(--color-accent);
		background-color: var(--color-accent-soft);
	}

	.mask-card input {
		align-self: flex-start;
		margin: 0;
	}

	.mask-title {
		display: inline-flex;
		align-items: safe center;
		gap: var(--space-xs);
		font-weight: var(--weight-medium);
		font-size: var(--text-sm);
	}

	.optimal-tag {
		padding-block: 0.1rem;
		padding-inline: 0.35rem;
		border: 1px solid var(--color-accent);
		border-radius: var(--radius-sm);
		color: var(--color-accent);
		font-size: var(--text-xs);
		font-weight: var(--weight-medium);
	}

	.mask-score {
		font-weight: var(--weight-bold);
		font-variant-numeric: tabular-nums;
	}

	.mask-rules {
		color: var(--color-text-muted);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
	}

	.overlay-toggle {
		display: inline-flex;
		align-items: safe center;
		gap: var(--space-sm);
		min-block-size: var(--control-size-compact);
		cursor: pointer;
	}

	.legend-list {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
		gap: var(--space-sm);
		padding: 0;
		list-style: none;
	}

	.legend-item {
		display: flex;
		align-items: safe center;
		gap: var(--space-sm);
		padding-block: var(--space-xs);
		padding-inline: var(--space-sm);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background-color: var(--color-surface-muted);
		font-size: var(--text-sm);
	}

	.legend-swatch {
		inline-size: 0.875rem;
		block-size: 0.875rem;
		flex-shrink: 0;
		border-radius: 2px;
	}

	.legend-name {
		font-weight: var(--weight-medium);
	}

	.legend-count {
		margin-inline-start: auto;
		color: var(--color-text-muted);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
	}

	.decoded-output {
		margin: 0;
		padding-block: var(--space-sm);
		padding-inline: var(--space-sm);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background-color: var(--color-surface-muted);
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
</style>

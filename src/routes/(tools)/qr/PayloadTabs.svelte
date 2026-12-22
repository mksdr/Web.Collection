<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import Input from '#lib/components/Input.svelte';
	import Textarea from '#lib/components/Textarea.svelte';
	import type { PayloadTab, VCardPayloadInput, WifiEncryption, WifiPayloadInput } from './payloads';

	interface Props {
		tab: PayloadTab;
		textValue: string;
		wifi: WifiPayloadInput;
		vcard: VCardPayloadInput;
		byteLength: number;
	}

	let {
		tab = $bindable<PayloadTab>('text'),
		textValue = $bindable(''),
		wifi = $bindable<WifiPayloadInput>({
			ssid: '',
			encryption: 'WPA',
			password: '',
			hidden: false
		}),
		vcard = $bindable<VCardPayloadInput>({
			fullName: '',
			phone: '',
			email: '',
			organization: '',
			title: '',
			url: '',
			address: ''
		}),
		byteLength
	}: Props = $props();

	const uid = $props.id();
	let showWifiPassword = $state(false);
	let tabButtons: (HTMLButtonElement | null)[] = [];

	const TABS: readonly { id: PayloadTab; label: string }[] = [
		{ id: 'text', label: 'URL / 텍스트' },
		{ id: 'wifi', label: 'Wi-Fi' },
		{ id: 'vcard', label: 'vCard' }
	];

	const WIFI_ENCRYPTIONS: readonly { value: WifiEncryption; label: string }[] = [
		{ value: 'WPA', label: 'WPA/WPA2/WPA3' },
		{ value: 'WEP', label: 'WEP' },
		{ value: 'nopass', label: '암호 없음' }
	];

	function handleTabKeydown(event: KeyboardEvent, index: number) {
		let nextIndex: number | null = null;
		if (event.key === 'ArrowRight') {
			nextIndex = (index + 1) % TABS.length;
		} else if (event.key === 'ArrowLeft') {
			nextIndex = (index - 1 + TABS.length) % TABS.length;
		} else if (event.key === 'Home') {
			nextIndex = 0;
		} else if (event.key === 'End') {
			nextIndex = TABS.length - 1;
		}

		if (nextIndex === null) return;
		event.preventDefault();
		tab = TABS[nextIndex].id;
		tabButtons[nextIndex]?.focus();
	}
</script>

<section class="payload-section surface-panel">
	<div class="section-header">
		<h2>입력 및 페이로드</h2>
		<span class="byte-counter">{byteLength} bytes</span>
	</div>

	<div class="tablist" role="tablist" aria-label="페이로드 유형">
		{#each TABS as item, index (item.id)}
			<button
				bind:this={tabButtons[index]}
				type="button"
				role="tab"
				id={`${uid}-tab-${item.id}`}
				class="tab-button"
				aria-selected={tab === item.id}
				aria-controls={`${uid}-panel-${item.id}`}
				tabindex={tab === item.id ? 0 : -1}
				onclick={() => (tab = item.id)}
				onkeydown={(event) => handleTabKeydown(event, index)}
			>
				{item.label}
			</button>
		{/each}
	</div>

	<div
		id={`${uid}-panel-text`}
		role="tabpanel"
		aria-labelledby={`${uid}-tab-text`}
		hidden={tab !== 'text'}
	>
		<div class="panel-body">
			<div class="field">
				<label for={`${uid}-text-input`}>URL 또는 텍스트</label>
				<Textarea
					id={`${uid}-text-input`}
					rows={4}
					bind:value={textValue}
					placeholder="https://example.com 또는 원하는 텍스트를 입력하세요"
					spellcheck="false"
				/>
			</div>
		</div>
	</div>

	<div
		id={`${uid}-panel-wifi`}
		role="tabpanel"
		aria-labelledby={`${uid}-tab-wifi`}
		hidden={tab !== 'wifi'}
	>
		<div class="panel-body">
			<div class="field">
				<label for={`${uid}-wifi-ssid`}>
					네트워크 이름 (SSID) <span aria-hidden="true">*</span>
				</label>
				<Input
					id={`${uid}-wifi-ssid`}
					type="text"
					bind:value={wifi.ssid}
					placeholder="예: MyHomeWiFi"
					autocorrect="off"
					autocapitalize="none"
					spellcheck="false"
					required
				/>
			</div>

			<fieldset class="radio-group">
				<legend>보안 방식</legend>
				<div class="radio-row">
					{#each WIFI_ENCRYPTIONS as option (option.value)}
						{@const encId = `${uid}-enc-${option.value}`}
						<label class="radio-pill" for={encId}>
							<input
								id={encId}
								type="radio"
								name={`${uid}-wifi-enc`}
								value={option.value}
								checked={wifi.encryption === option.value}
								onchange={() => (wifi.encryption = option.value)}
							/>
							<span>{option.label}</span>
						</label>
					{/each}
				</div>
			</fieldset>

			{#if wifi.encryption !== 'nopass'}
				<div class="field">
					<label for={`${uid}-wifi-pass`}>비밀번호</label>
					<div class="password-row">
						<Input
							id={`${uid}-wifi-pass`}
							type={showWifiPassword ? 'text' : 'password'}
							bind:value={wifi.password}
							autocomplete="off"
							autocorrect="off"
							autocapitalize="none"
							spellcheck="false"
						/>
						<Button
							aria-controls={`${uid}-wifi-pass`}
							onclick={() => (showWifiPassword = !showWifiPassword)}
						>
							{showWifiPassword ? '숨기기' : '표시'}
						</Button>
					</div>
				</div>
			{/if}

			<label class="checkbox-row" for={`${uid}-wifi-hidden`}>
				<input id={`${uid}-wifi-hidden`} type="checkbox" bind:checked={wifi.hidden} />
				<span>숨겨진 네트워크(Hidden SSID)</span>
			</label>
		</div>
	</div>

	<div
		id={`${uid}-panel-vcard`}
		role="tabpanel"
		aria-labelledby={`${uid}-tab-vcard`}
		hidden={tab !== 'vcard'}
	>
		<div class="panel-body">
			<div class="field">
				<label for={`${uid}-vc-name`}>이름 <span aria-hidden="true">*</span></label>
				<Input
					id={`${uid}-vc-name`}
					type="text"
					bind:value={vcard.fullName}
					placeholder="예: 홍길동"
					autocomplete="name"
					required
				/>
			</div>

			<div class="field-grid">
				<div class="field">
					<label for={`${uid}-vc-phone`}>전화번호</label>
					<Input
						id={`${uid}-vc-phone`}
						type="tel"
						bind:value={vcard.phone}
						placeholder="010-1234-5678"
						autocomplete="tel"
					/>
				</div>

				<div class="field">
					<label for={`${uid}-vc-email`}>이메일</label>
					<Input
						id={`${uid}-vc-email`}
						type="email"
						bind:value={vcard.email}
						placeholder="name@example.com"
						autocomplete="email"
						autocorrect="off"
						autocapitalize="none"
						spellcheck="false"
					/>
				</div>

				<div class="field">
					<label for={`${uid}-vc-org`}>소속</label>
					<Input
						id={`${uid}-vc-org`}
						type="text"
						bind:value={vcard.organization}
						placeholder="회사 또는 팀"
						autocomplete="organization"
					/>
				</div>

				<div class="field">
					<label for={`${uid}-vc-title`}>직함</label>
					<Input
						id={`${uid}-vc-title`}
						type="text"
						bind:value={vcard.title}
						placeholder="예: 소프트웨어 엔지니어"
						autocomplete="organization-title"
					/>
				</div>
			</div>

			<div class="field">
				<label for={`${uid}-vc-url`}>웹사이트</label>
				<Input
					id={`${uid}-vc-url`}
					type="url"
					bind:value={vcard.url}
					placeholder="https://example.com"
					autocomplete="url"
					autocorrect="off"
					autocapitalize="none"
					spellcheck="false"
				/>
			</div>

			<div class="field">
				<label for={`${uid}-vc-addr`}>주소</label>
				<Textarea
					id={`${uid}-vc-addr`}
					rows={2}
					bind:value={vcard.address}
					placeholder="도로명 주소 등"
					autocomplete="street-address"
				/>
			</div>
		</div>
	</div>
</section>

<style>
	.payload-section {
		padding: var(--panel-padding);
	}

	.section-header {
		display: flex;
		flex-wrap: wrap;
		align-items: safe center;
		justify-content: space-between;
		gap: var(--space-sm);
	}

	.byte-counter {
		color: var(--color-text-muted);
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}

	.tablist {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs);
		margin-block-start: var(--space-md);
		border-block-end: 1px solid var(--color-border);
	}

	.tab-button {
		position: relative;
		max-inline-size: 100%;
		min-block-size: var(--control-size);
		padding-block: var(--space-sm);
		padding-inline: var(--space-sm);
		border: 0;
		border-start-start-radius: var(--radius-sm);
		border-start-end-radius: var(--radius-sm);
		background: transparent;
		color: var(--color-text-muted);
		font-size: var(--text-sm);
		font-weight: var(--weight-medium);
		cursor: pointer;
	}

	@media (hover: hover) {
		.tab-button:hover {
			background: var(--color-hover);
		}
	}

	.tab-button[aria-selected='true'] {
		background: var(--color-accent-soft);
		color: var(--color-accent);
	}

	.tab-button[aria-selected='true']::after {
		content: '';
		position: absolute;
		inset-inline: 0;
		inset-block-end: 0;
		border-block-end: 3px solid var(--color-accent);
	}

	.panel-body {
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
		padding-block-start: var(--space-md);
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	.field label,
	.radio-group legend {
		font-size: var(--text-sm);
		font-weight: var(--weight-medium);
	}

	.field-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
		gap: var(--space-sm) var(--space-md);
	}

	.radio-group {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	.radio-group legend {
		margin-block-end: var(--space-xs);
	}

	.radio-row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-sm);
	}

	.radio-pill {
		display: inline-flex;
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

	.radio-pill:has(:checked) {
		border-color: var(--color-accent);
		background-color: var(--color-accent-soft);
	}

	.password-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: var(--space-sm);
	}

	.checkbox-row {
		display: inline-flex;
		align-items: safe center;
		gap: var(--space-sm);
		min-block-size: var(--control-size-compact);
		cursor: pointer;
	}
</style>

export type PayloadTab = 'text' | 'wifi' | 'vcard';
export type WifiEncryption = 'WPA' | 'WEP' | 'nopass';

export interface WifiPayloadInput {
	ssid: string;
	encryption: WifiEncryption;
	password: string;
	hidden: boolean;
}

export interface VCardPayloadInput {
	fullName: string;
	phone: string;
	email: string;
	organization: string;
	title: string;
	url: string;
	address: string;
}

export function escapeWifiValue(value: string): string {
	return value.replace(/([\\;,:"])/g, '\\$1');
}

export function buildWifiPayload(input: WifiPayloadInput): string {
	const ssid = input.ssid.trim();
	if (!ssid) return '';

	const parts = [`WIFI:T:${input.encryption};`, `S:${escapeWifiValue(ssid)};`];
	if (input.encryption !== 'nopass' && input.password.length > 0) {
		parts.push(`P:${escapeWifiValue(input.password)};`);
	}
	if (input.hidden) {
		parts.push('H:true;');
	}
	parts.push(';');
	return parts.join('');
}

export function escapeVCardValue(value: string): string {
	return value
		.replace(/\\/g, '\\\\')
		.replace(/\r\n|\r|\n/g, '\\n')
		.replace(/;/g, '\\;')
		.replace(/,/g, '\\,');
}

export function buildVCardPayload(input: VCardPayloadInput): string {
	const fullName = input.fullName.trim();
	if (!fullName) return '';

	const escapedName = escapeVCardValue(fullName);
	const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escapedName}`, `N:;${escapedName};;;`];

	const org = input.organization.trim();
	if (org) lines.push(`ORG:${escapeVCardValue(org)}`);

	const title = input.title.trim();
	if (title) lines.push(`TITLE:${escapeVCardValue(title)}`);

	const phone = input.phone.trim();
	if (phone) lines.push(`TEL:${phone}`);

	const email = input.email.trim();
	if (email) lines.push(`EMAIL:${email}`);

	const url = input.url.trim();
	if (url) lines.push(`URL:${url}`);

	const address = input.address.trim();
	if (address) lines.push(`ADR:;;${escapeVCardValue(address)};;;;`);

	lines.push('END:VCARD');
	return lines.join('\n');
}

export function buildActivePayload(
	tab: PayloadTab,
	textValue: string,
	wifi: WifiPayloadInput,
	vcard: VCardPayloadInput
): string {
	if (tab === 'text') {
		return textValue.trim().length > 0 ? textValue : '';
	}
	if (tab === 'wifi') {
		return buildWifiPayload(wifi);
	}
	return buildVCardPayload(vcard);
}

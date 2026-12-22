import { describe, expect, it } from 'vitest';
import {
	buildActivePayload,
	buildVCardPayload,
	buildWifiPayload,
	escapeVCardValue,
	escapeWifiValue
} from './payloads';

describe('payload builders', () => {
	it('escapes Wi-Fi special characters and handles open or hidden networks', () => {
		expect(escapeWifiValue('a\\b;c,d:e"f')).toBe('a\\\\b\\;c\\,d\\:e\\"f');

		expect(
			buildWifiPayload({
				ssid: 'Office;5G',
				encryption: 'WPA',
				password: 'pw:123',
				hidden: true
			})
		).toBe('WIFI:T:WPA;S:Office\\;5G;P:pw\\:123;H:true;;');

		expect(
			buildWifiPayload({
				ssid: 'OpenGuest',
				encryption: 'nopass',
				password: 'ignored',
				hidden: false
			})
		).toBe('WIFI:T:nopass;S:OpenGuest;;');

		expect(
			buildWifiPayload({
				ssid: '   ',
				encryption: 'WPA',
				password: 'secret',
				hidden: false
			})
		).toBe('');
	});

	it('preserves leading and trailing spaces around an escaped SSID', () => {
		expect(
			buildWifiPayload({
				ssid: '  Office;5G  ',
				encryption: 'nopass',
				password: '',
				hidden: false
			})
		).toBe('WIFI:T:nopass;S:  Office\\;5G  ;;');
	});

	it('builds vCard 3.0 payload omitting empty fields and escaping special characters', () => {
		expect(escapeVCardValue('A;B,C\\D\nE')).toBe('A\\;B\\,C\\\\D\\nE');

		const card = buildVCardPayload({
			fullName: '홍길동',
			phone: '010-1111-2222',
			email: 'test@example.com',
			organization: 'ACME, Inc.',
			title: '',
			url: '',
			address: '서울시\n중구'
		});

		expect(card).toBe(
			[
				'BEGIN:VCARD',
				'VERSION:3.0',
				'FN:홍길동',
				'N:;홍길동;;;',
				'ORG:ACME\\, Inc.',
				'TEL:010-1111-2222',
				'EMAIL:test@example.com',
				'ADR:;;서울시\\n중구;;;;',
				'END:VCARD'
			].join('\n')
		);

		expect(
			buildVCardPayload({
				fullName: '  ',
				phone: '010',
				email: '',
				organization: '',
				title: '',
				url: '',
				address: ''
			})
		).toBe('');
	});

	it('dispatches active payload based on selected tab', () => {
		const wifi = { ssid: 'Home', encryption: 'WPA' as const, password: 'pass', hidden: false };
		const vcard = {
			fullName: '김철수',
			phone: '',
			email: '',
			organization: '',
			title: '',
			url: '',
			address: ''
		};

		expect(buildActivePayload('text', '   ', wifi, vcard)).toBe('');
		expect(buildActivePayload('text', 'https://example.com', wifi, vcard)).toBe(
			'https://example.com'
		);
		expect(buildActivePayload('wifi', '', wifi, vcard)).toBe('WIFI:T:WPA;S:Home;P:pass;;');
		expect(buildActivePayload('vcard', '', wifi, vcard)).toContain('FN:김철수');
	});
});

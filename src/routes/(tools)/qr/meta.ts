import type { ToolMeta } from '#lib/catalog.ts';
import { qrIcon } from './icon.ts';

export const meta: ToolMeta = {
	title: 'QR 코드 생성기',
	description: '링크, Wi-Fi, 연락처를 QR 코드로 만들고 스캔 가능 여부를 확인하세요.',
	category: '유틸리티',
	tags: ['URL', 'vCard', 'PNG', 'SVG'],
	icon: qrIcon,
	status: 'stable'
};

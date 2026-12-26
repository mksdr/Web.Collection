import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { buildCatalog, filterTools, getCategories, type ToolMeta } from '#lib/catalog.ts';
import Catalog from './Catalog.svelte';

const entries = buildCatalog({
	'../routes/(tools)/one/meta.ts': {
		meta: {
			title: '가상 실험',
			description: '중력과 궤도',
			category: ' 시뮬레이션 ',
			tags: [' 물리 ', '물리', 'Orbit'],
			icon: ' M0 0h32v32H0Z ',
			status: 'experimental'
		}
	},
	'../routes/(tools)/two/meta.ts': {
		meta: {
			title: '단어 퍼즐',
			description: '단어 맞히기',
			category: '게임',
			tags: ['한글'],
			status: 'beta'
		}
	},
	'../routes/(tools)/three/meta.ts': {
		meta: { title: '퍼즐', description: '조각 맞히기', category: '게임' }
	}
});

describe('catalog metadata', () => {
	it('derives unique categories and tags only from available entries', () => {
		expect(getCategories([])).toEqual([]);
		expect(getCategories(entries)).toEqual(['게임', '시뮬레이션']);
		expect(entries[0]).toMatchObject({
			category: '시뮬레이션',
			tags: ['물리', 'Orbit'],
			icon: 'M0 0h32v32H0Z',
			status: 'experimental'
		});
	});

	it.each([
		{ category: ' ' },
		{ category: '전체' },
		{ tags: [' '] },
		{ tags: '게임' },
		{ icon: 'https://example.com/icon.svg' },
		{ icon: ' ' },
		{ status: 'unknown' }
	])('rejects invalid metadata %j', (invalid) => {
		const meta = { title: '제목', description: '설명', ...invalid } as ToolMeta;
		expect(() => buildCatalog({ '../routes/(tools)/bad/meta.ts': { meta } })).toThrow();
	});
});

describe('catalog search', () => {
	it('matches all terms across title, description, slug, tags and category', () => {
		expect(filterTools(entries, '  ＯＲＢＩＴ   궤도 one  시뮬 ', '')).toEqual([entries[0]]);
		expect(filterTools(entries, '단어퍼즐', '')).toEqual([entries[1]]);
		expect(filterTools(entries, '한글'.normalize('NFD'), '')).toEqual([entries[1]]);
	});

	it('intersects the query and category and retains catalog order', () => {
		expect(filterTools(entries, '  ', '')).toEqual(entries);
		expect(filterTools(entries, '퍼즐', '게임')).toEqual(entries.slice(1));
		expect(filterTools(entries, '맞히기 조각', '게임')).toEqual([entries[2]]);
		expect(filterTools(entries, '궤도', '게임')).toEqual([]);
		expect(filterTools([], '퍼즐', '')).toEqual([]);
	});
});

describe('prerendered catalog', () => {
	it('omits the controls and cards when there are no apps', () => {
		const { body } = render(Catalog, { props: { entries: [] } });
		expect(body).toContain('아직 등록된 앱이 없습니다.');
		expect(body).not.toContain('<input');
		expect(body).not.toContain('<a ');
	});

	it('displays only non-stable status labels and one link per app', () => {
		const { body } = render(Catalog, { props: { entries } });
		expect(body).toContain('실험</span>');
		expect(body).toContain('베타</span>');
		expect(body).not.toContain('정식');
		expect(body.match(/<a /g)).toHaveLength(entries.length);
	});
});

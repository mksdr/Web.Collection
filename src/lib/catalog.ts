import type { Path } from '$app/types';

export const SITE_NAME = 'Web.Collection';
export const SITE_DESCRIPTION = '브라우저에서 바로 실행하는 웹 앱 모음';

export type ToolStatus = 'stable' | 'beta' | 'experimental';

export interface ToolMeta {
	title: string;
	description: string;
	category?: string;
	tags?: readonly string[];
	/** 32 × 32 viewBox에서 evenodd 방식으로 채우는 SVG path의 d 값 */
	icon?: string;
	status?: ToolStatus;
}

export interface ToolEntry extends ToolMeta {
	slug: string;
	path: Path;
	category: string;
	tags: readonly string[];
	status: ToolStatus;
}

export interface ToolMetaModule {
	meta?: ToolMeta;
}

const TOOL_META_PATH_PATTERN = /^\.\.\/routes\/\(tools\)\/([^/]+)\/meta\.ts$/;
const TOOL_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidToolSlug(slug: string): boolean {
	return TOOL_SLUG_PATTERN.test(slug);
}

export function extractToolSlugFromRouteId(routeId: string | null): string | undefined {
	return routeId?.match(/^\/\(tools\)\/([^/]+)/)?.[1];
}

export function buildCatalog(modules: Record<string, ToolMetaModule>): readonly ToolEntry[] {
	const entries: ToolEntry[] = [];
	const seenSlugs = new Set<string>();

	for (const [modulePath, mod] of Object.entries(modules)) {
		const match = modulePath.match(TOOL_META_PATH_PATTERN);
		if (!match) {
			throw new Error(`예상하지 못한 도구 메타 경로입니다: ${modulePath}`);
		}

		const slug = match[1];
		if (!isValidToolSlug(slug)) {
			throw new Error(`유효하지 않은 도구 슬러그입니다: ${slug}`);
		}
		if (seenSlugs.has(slug)) {
			throw new Error(`중복된 도구 슬러그입니다: ${slug}`);
		}

		const title = mod.meta?.title?.trim();
		const description = mod.meta?.description?.trim();
		if (!title || !description) {
			throw new Error(`도구 메타데이터에 title과 description이 필요합니다: ${modulePath}`);
		}

		const category = (mod.meta?.category ?? '기타').trim().normalize();
		if (!category || category === '전체') {
			throw new Error(`유효하지 않은 카테고리입니다: ${modulePath}`);
		}

		const tags = mod.meta?.tags ?? [];
		if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string' || !tag.trim())) {
			throw new Error(`태그는 비어 있지 않은 문자열 배열이어야 합니다: ${modulePath}`);
		}

		const icon = mod.meta?.icon?.trim();
		if (icon !== undefined && !/^[Mm]/.test(icon)) {
			throw new Error(`아이콘은 SVG 경로여야 합니다: ${modulePath}`);
		}

		const status = mod.meta?.status ?? 'stable';
		if (!['stable', 'beta', 'experimental'].includes(status)) {
			throw new Error(`유효하지 않은 개발 상태입니다: ${modulePath}`);
		}

		seenSlugs.add(slug);
		entries.push({
			slug,
			path: slug as Path,
			title,
			description,
			category,
			tags: [...new Set(tags.map((tag: string) => tag.trim().normalize()))],
			status,
			icon
		});
	}

	entries.sort((a, b) => a.title.localeCompare(b.title, 'ko') || a.slug.localeCompare(b.slug));
	return entries;
}

export function getCategories(entries: readonly ToolEntry[]): string[] {
	return [...new Set(entries.map((entry) => entry.category))].sort((a, b) =>
		a.localeCompare(b, 'ko')
	);
}

function searchKey(value: string): string {
	return value.normalize('NFKC').toLowerCase().replace(/[\s-]/g, '');
}

export function filterTools(entries: readonly ToolEntry[], query: string, category: string) {
	const terms = query.trim().split(/\s+/).map(searchKey).filter(Boolean);

	return entries.filter((entry) => {
		if (category && entry.category !== category) return false;
		if (!terms.length) return true;

		const fields = [entry.title, entry.description, entry.slug, entry.category, ...entry.tags].map(
			searchKey
		);
		return terms.every((term) => fields.some((field) => field.includes(term)));
	});
}

const metaModules = import.meta.glob<ToolMetaModule>('../routes/[(]tools[)]/*/meta.ts', {
	eager: true
});

export const tools: readonly ToolEntry[] = buildCatalog(metaModules);

export function findToolBySlug(slug: string): ToolEntry | undefined {
	return tools.find((tool) => tool.slug === slug);
}

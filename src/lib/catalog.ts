import type { Path } from '$app/types';

export const SITE_NAME = 'Web.Collection';
export const SITE_DESCRIPTION = '브라우저에서 바로 실행되는 클라이언트 우선 웹 도구 모음';

export interface ToolMeta {
	title: string;
	description: string;
}

export interface ToolEntry extends ToolMeta {
	slug: string;
	path: Path;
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

		seenSlugs.add(slug);
		entries.push({
			slug,
			path: slug as Path,
			title,
			description
		});
	}

	entries.sort((a, b) => a.title.localeCompare(b.title, 'ko') || a.slug.localeCompare(b.slug));
	return entries;
}

const metaModules = import.meta.glob<ToolMetaModule>('../routes/[(]tools[)]/*/meta.ts', {
	eager: true
});

export const tools: readonly ToolEntry[] = buildCatalog(metaModules);

export function findToolBySlug(slug: string): ToolEntry | undefined {
	return tools.find((tool) => tool.slug === slug);
}

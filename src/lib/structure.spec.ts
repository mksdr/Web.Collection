import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
	buildCatalog,
	extractToolSlugFromRouteId,
	isValidToolSlug,
	tools,
	type ToolMetaModule
} from './catalog';

const ROUTES_DIR = path.resolve(import.meta.dirname, '../routes');
const TOOLS_DIR = path.join(ROUTES_DIR, '(tools)');
const SOURCE_EXTENSIONS = new Set(['.ts', '.js', '.mjs', '.svelte']);

function collectFiles(dir: string): string[] {
	if (!existsSync(dir)) return [];
	const files: string[] = [];
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const fullPath = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			files.push(...collectFiles(fullPath));
		} else {
			files.push(fullPath);
		}
	}
	return files;
}

function stripComments(source: string): string {
	return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
}

function extractScriptCode(filePath: string, source: string): string {
	if (!filePath.endsWith('.svelte')) {
		return source;
	}
	const scripts: string[] = [];
	for (const match of source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
		scripts.push(match[1]);
	}
	return scripts.join('\n');
}

function extractImportSpecifiers(filePath: string, source: string): string[] {
	const code = stripComments(extractScriptCode(filePath, source));
	const specifiers: string[] = [];
	const patterns = [
		/\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g,
		/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g
	];

	for (const pattern of patterns) {
		for (const match of code.matchAll(pattern)) {
			specifiers.push(match[1]);
		}
	}
	return specifiers;
}

function getToolSlugForFile(toolsRoot: string, filePath: string): string | undefined {
	const relative = path.relative(toolsRoot, filePath);
	if (relative.startsWith('..') || path.isAbsolute(relative)) {
		return undefined;
	}
	const segments = relative.split(path.sep);
	return segments.length >= 2 ? segments[0] : undefined;
}

function findCrossToolImports(
	toolsRoot: string,
	files: readonly { filePath: string; source: string }[]
): string[] {
	const violations: string[] = [];

	for (const { filePath, source } of files) {
		const ownerSlug = getToolSlugForFile(toolsRoot, filePath);
		if (!ownerSlug) continue;

		for (const specifier of extractImportSpecifiers(filePath, source)) {
			if (specifier.startsWith('.')) {
				const resolved = path.resolve(path.dirname(filePath), specifier);
				const targetSlug = getToolSlugForFile(toolsRoot, resolved);
				if (targetSlug && targetSlug !== ownerSlug) {
					violations.push(
						`${filePath} -> ${specifier} (cross-tool: ${ownerSlug} -> ${targetSlug})`
					);
				}
				continue;
			}

			const directMatch = specifier.match(/\(tools\)\/([^/]+)/);
			if (directMatch && directMatch[1] !== ownerSlug) {
				violations.push(
					`${filePath} -> ${specifier} (cross-tool: ${ownerSlug} -> ${directMatch[1]})`
				);
			}
		}
	}

	return violations;
}

describe('catalog', () => {
	it('returns an empty list when no tool metadata exists', () => {
		expect(buildCatalog({})).toEqual([]);
	});

	it('normalizes and sorts discovered tools by Korean title then slug', () => {
		const catalog = buildCatalog({
			'../routes/(tools)/uuid-gen/meta.ts': {
				meta: { title: '  UUID 생성기 ', description: ' 무작위 UUID를 생성합니다. ' }
			},
			'../routes/(tools)/json-fmt/meta.ts': {
				meta: { title: 'JSON 포맷터', description: 'JSON을 보기 좋게 정렬합니다.' }
			},
			'../routes/(tools)/alpha-note/meta.ts': {
				meta: { title: 'JSON 포맷터', description: '동일 제목 정렬 타이브레이크 확인' }
			}
		});

		const defaults = { category: '기타', tags: [], status: 'stable' };
		expect(catalog).toEqual([
			{
				...defaults,
				slug: 'alpha-note',
				path: 'alpha-note',
				title: 'JSON 포맷터',
				description: '동일 제목 정렬 타이브레이크 확인'
			},
			{
				...defaults,
				slug: 'json-fmt',
				path: 'json-fmt',
				title: 'JSON 포맷터',
				description: 'JSON을 보기 좋게 정렬합니다.'
			},
			{
				...defaults,
				slug: 'uuid-gen',
				path: 'uuid-gen',
				title: 'UUID 생성기',
				description: '무작위 UUID를 생성합니다.'
			}
		]);
	});

	it('rejects invalid slugs, paths, or missing metadata fields', () => {
		expect(isValidToolSlug('json-formatter')).toBe(true);
		expect(isValidToolSlug('JsonFormatter')).toBe(false);
		expect(isValidToolSlug('json_formatter')).toBe(false);
		expect(isValidToolSlug('-leading')).toBe(false);

		expect(() =>
			buildCatalog({
				'../routes/(tools)/Bad_Slug/meta.ts': {
					meta: { title: '잘못된 슬러그', description: '설명' }
				}
			})
		).toThrow();

		expect(() =>
			buildCatalog({
				'../routes/(tools)/empty-meta/meta.ts': {
					meta: { title: '   ', description: '설명' }
				}
			})
		).toThrow();

		expect(() =>
			buildCatalog({
				'../routes/other/meta.ts': {
					meta: { title: '경로 오류', description: '설명' }
				}
			})
		).toThrow();
	});

	it('extracts tool slugs from SvelteKit route IDs', () => {
		expect(extractToolSlugFromRouteId('/(tools)/json-formatter')).toBe('json-formatter');
		expect(extractToolSlugFromRouteId('/(tools)/json-formatter/preview')).toBe('json-formatter');
		expect(extractToolSlugFromRouteId('/')).toBeUndefined();
		expect(extractToolSlugFromRouteId(null)).toBeUndefined();
	});
});

describe('cross-tool import detection', () => {
	it('flags relative and direct imports across tool boundaries while allowing local and #lib imports', () => {
		const fakeToolsRoot = path.resolve('/virtual/src/routes/(tools)');
		const violations = findCrossToolImports(fakeToolsRoot, [
			{
				filePath: path.join(fakeToolsRoot, 'tool-a', '+page.svelte'),
				source: `
					<script lang="ts">
						import helper from './helper';
						import { SITE_NAME } from '#lib/catalog';
						import forbidden from '../tool-b/logic';
					</script>
					<p>import ignored from '../tool-c/text'</p>
				`
			},
			{
				filePath: path.join(fakeToolsRoot, 'tool-b', 'logic.ts'),
				source: `
					// import commentOnly from '../tool-a/helper';
					export const loadOther = () => import('../tool-a/helper');
				`
			}
		]);

		expect(violations).toHaveLength(2);
		expect(violations[0]).toContain('tool-a -> tool-b');
		expect(violations[1]).toContain('tool-b -> tool-a');
	});
});

describe('repository horizontal-expansion invariants', () => {
	it('keeps global prerendering enabled and forbids prerender = false in routes', () => {
		const rootLayoutTs = readFileSync(path.join(ROUTES_DIR, '+layout.ts'), 'utf8');
		expect(rootLayoutTs).toMatch(/\bexport\s+const\s+prerender\s*=\s*true\b/);

		const routeScripts = collectFiles(ROUTES_DIR).filter((filePath) =>
			/\.(?:ts|js)$/.test(filePath)
		);
		const disabledPrerender = routeScripts.filter((filePath) =>
			/\bexport\s+const\s+prerender\s*=\s*false\b/.test(
				stripComments(readFileSync(filePath, 'utf8'))
			)
		);
		expect(disabledPrerender).toEqual([]);
	});

	it('ensures every tool directory under (tools) has valid slug, +page.svelte, and meta.ts', async () => {
		const topLevelRoutes = new Set(
			readdirSync(ROUTES_DIR, { withFileTypes: true })
				.filter((entry) => entry.isDirectory() && !entry.name.startsWith('('))
				.map((entry) => entry.name)
		);

		const toolDirs = existsSync(TOOLS_DIR)
			? readdirSync(TOOLS_DIR, { withFileTypes: true }).filter((entry) => entry.isDirectory())
			: [];

		const violations: string[] = [];

		for (const entry of toolDirs) {
			const slug = entry.name;
			const dirPath = path.join(TOOLS_DIR, slug);

			if (!isValidToolSlug(slug)) {
				violations.push(`invalid slug: ${slug}`);
			}
			if (topLevelRoutes.has(slug)) {
				violations.push(`route collision with top-level route: ${slug}`);
			}
			if (!existsSync(path.join(dirPath, '+page.svelte'))) {
				violations.push(`missing +page.svelte: ${slug}`);
			}

			const metaPath = path.join(dirPath, 'meta.ts');
			if (!existsSync(metaPath)) {
				violations.push(`missing meta.ts: ${slug}`);
				continue;
			}

			const mod = (await import(pathToFileURL(metaPath).href)) as ToolMetaModule;
			if (!mod.meta?.title?.trim() || !mod.meta?.description?.trim()) {
				violations.push(`invalid meta export: ${slug}`);
			}
		}

		expect(violations).toEqual([]);
		expect(tools.map((tool) => tool.slug).sort()).toEqual(
			toolDirs.map((entry) => entry.name).sort()
		);
	});

	it('forbids direct imports between sibling tool directories', () => {
		const toolSourceFiles = collectFiles(TOOLS_DIR)
			.filter((filePath) => SOURCE_EXTENSIONS.has(path.extname(filePath)))
			.map((filePath) => ({
				filePath,
				source: readFileSync(filePath, 'utf8')
			}));

		expect(findCrossToolImports(TOOLS_DIR, toolSourceFiles)).toEqual([]);
	});
});

# Web.Collection 개발 환경

로컬과 GitHub Actions는 `.node-version`에 지정된 Node.js 26 LTS를 사용한다.
버전 관리자로 해당 버전을 선택한 뒤 저장소 루트에서 다음 명령을 실행한다.

```sh
npm ci
npx playwright install chromium --only-shell
npm run verify
```

Linux에서 브라우저 실행에 필요한 시스템 패키지도 설치하려면
`npx playwright install --with-deps chromium --only-shell`을 사용한다.
Playwright 버전을 바꾸면 브라우저 설치 명령을 다시 실행한다.

## 개발과 검증

- `npm run dev`로 개발 서버를 시작한다.
- `npm run check`는 TypeScript 6으로 Svelte와 TypeScript 파일을 검사한다.
- `npm run check:ts7`은 TypeScript 7.1로 같은 프로젝트를 검사한다. 단독 실행 시 오류가 있으면 실패한다.
- `npm run verify`는 PR과 같은 순서로 서식, 린트, 타입, 단위 테스트, 브라우저 테스트를 검사한다. Playwright가 정적 빌드와 미리보기 서버 실행을 맡는다.
- 단위 테스트는 Node 환경의 Vitest(`*.spec.ts`)로, UI와 브라우저 API 동작은 Playwright(`*.e2e.ts`)로 검증한다. `*.svelte.{test,spec}.ts` 실행 환경은 현재 두지 않는다.

통합 검사에서 TypeScript 7.1 진단은 경고로 보고한다. `check incomplete`가 표시되면 검사 결과를 얻지 못한 상태이므로 `npm run check:ts7`으로 원인을 확인한다.
두 버전 모두 `tsc`를 제공하므로 버전을 선택할 때는 위의 npm 명령을 사용한다.

## 구조와 도구 추가

기본 언어는 한국어(`lang="ko"`)이며, 각 도구는 `src/routes/(tools)/<slug>/` 아래에 독립된 폴더로 수평 확장한다. URL은 루트 기준 `/<slug>`가 된다.

- **필수 파일**: 각 도구 폴더는 `+page.svelte`와 `meta.ts`를 함께 둔다. 슬러그는 kebab-case(`^[a-z0-9]+(?:-[a-z0-9]+)*$`)를 사용한다.
- **카탈로그 자동 수집**: `src/lib/catalog.ts`가 `src/routes/(tools)/*/meta.ts`의 `meta`(`title`, `description`)를 `import.meta.glob`으로 자동 수집해 홈 목록과 `(tools)/+layout.svelte`의 `<title>`·`<meta name="description">`에 반영한다.
- **콜로케이션과 의존 경계**: 도구 전용 컴포넌트·로직·테스트는 해당 도구 폴더 안에 둔다. 도구 간 직접 import는 금지하며(`src/lib/structure.spec.ts`에서 검증), 2~3개 도구에서 실제로 중복될 때만 `src/lib/`(`#lib`)로 승격한다.
- **레이아웃 확장**: 루트 `src/routes/+layout.svelte`는 전역 CSS와 파비콘만 로드한다. 추후 헤더 없는 전체 화면 도구가 필요해지면 별도 라우트 그룹(예: `(fullscreen)/<slug>/`)을 추가해도 URL `/<slug>`는 그대로 유지된다.

## 정적 배포와 브라우저 규칙

- 루트 도메인(`/`) 정적 배포를 전제로 하며, `vite.config.ts`의 `@sveltejs/adapter-static`이 `build/`와 함께 `build/404.html`을 생성한다.
- 전역 `src/routes/+layout.ts`의 `export const prerender = true`를 유지한다. 하위 라우트에서 `prerender = false`로 비활성화하지 않는다.
- URL 쿼리나 해시로 도구 상태를 읽을 때는 프리렌더 시점 오류를 피하도록 브라우저 환경(`$app/env`의 `browser`, `$effect` 등)에서만 접근한다.
- 내부 링크는 `$app/paths`의 `resolve()`를 사용한다.
- 모든 도구가 같은 Origin을 공유하므로 브라우저 저장소 키는 네임스페이스를 지킨다.
  - 사이트 전역: `wc:site:<key>` (예: `wc:site:theme`)
  - 도구별 `localStorage`/`sessionStorage`: `wc:tool:<slug>:<key>`
  - 도구별 `IndexedDB`: `wc-<slug>`

## 스타일과 테마

[디자인 시스템](./DESIGN.md)을 기준으로 `src/app.css`에는 리셋, 디자인 토큰, 문서 기본 스타일, 공통 UI 스타일을 순서대로 둔다.
개별 컴포넌트 스타일은 각 Svelte 파일의 `<style>`에 작성한다. 일반 선언은 전역 레이어보다 컴포넌트 스타일이 우선한다.
여백과 크기는 쓰기 방향에 맞는 논리 속성으로 지정하고, 부모 영역의 크기에 따라 배치가 달라질 때 컨테이너 쿼리를 사용한다.
테마는 `<meta name="color-scheme">`와 `:root`의 `color-scheme`·`light-dark()` 토큰으로 제어하며, 기본값은 시스템 설정 추종(`light dark`)이고 수동 전환(`light` | `dark`) 시에만 `wc:site:theme`에 저장한다.

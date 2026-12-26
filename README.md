# Web.Collection

브라우저에서 바로 실행하는 웹 앱 모음입니다. 유틸리티, 개발 도구, 게임, 시뮬레이션, 실험을 같은 구조로 추가할 수 있습니다.

홈에서 카테고리를 선택하고 이름, 설명, 태그 등으로 앱을 검색할 수 있습니다. 검색어와 선택한 카테고리는 외부로 전송하거나 URL과 브라우저 저장소에 기록하지 않습니다.

별도의 백엔드나 사용자 데이터 수집 없이 정적 웹사이트로 배포할 수 있으며, 각 도구를 독립된 폴더 단위로 수평 확장할 수 있도록 설계했습니다.

## 핵심 원칙

- **Client-side first**: 모든 기능을 가능한 한 브라우저에서 직접 처리합니다.
- **Privacy by design**: 사용자의 입력 데이터를 외부로 전송하거나 수집하지 않습니다.
- **Local-first**: 저장이 꼭 필요한 경우에만 브라우저 내부 저장소를 사용합니다.
- **Minimal dependencies**: 브라우저 기본 API와 최소한의 의존성을 우선 활용합니다.
- **Static deployment**: 정적 파일(`build/`)로 빌드해 별도 백엔드 없이 운영합니다.
- **Progressive enhancement**: PWA, WebAssembly, 백엔드 등은 구체적인 요구가 생길 때만 도입합니다.

자세한 원칙은 [MANIFESTO.md](./MANIFESTO.md)에서 확인할 수 있습니다.

## 기술 스택

- **프레임워크**: SvelteKit 3, Svelte 5 (Runes), Vite 8
- **정적 배포**: `@sveltejs/adapter-static` (`build/` 및 `build/404.html` 생성)
- **언어 및 타입 검사**: TypeScript 6 (`svelte-check`) + TypeScript 7.1 보조 진단
- **테스트**: Vitest (Node 단위 테스트), Playwright (브라우저 E2E 테스트)
- **코드 품질**: ESLint, Prettier
- **런타임**: Node.js 26 LTS (`.node-version` 참고)

## 시작하기

### 사전 요구사항

`.node-version`에 지정된 Node.js 26 LTS가 필요합니다. 버전 관리자(`fnm` 등)로 Node.js 버전을 맞춘 뒤 의존성과 브라우저를 설치합니다.

```sh
npm ci
npx playwright install chromium --only-shell
```

Linux 환경에서 브라우저 실행에 필요한 시스템 패키지도 함께 설치하려면 다음 명령을 사용합니다.

```sh
npx playwright install --with-deps chromium --only-shell
```

### 개발 서버 실행

```sh
npm run dev
```

## 주요 명령어

| 명령어              | 설명                                                                    |
| ------------------- | ----------------------------------------------------------------------- |
| `npm run dev`       | 로컬 개발 서버 실행                                                     |
| `npm run build`     | 정적 사이트 빌드 (`build/` 출력)                                        |
| `npm run preview`   | 빌드된 정적 사이트 미리보기                                             |
| `npm run verify`    | 서식, 린트, 타입 검사(TS 6 · TS 7.1), 단위 테스트, E2E 테스트 전체 실행 |
| `npm run lint`      | Prettier 서식 확인 및 ESLint 검사                                       |
| `npm run format`    | Prettier 자동 서식 적용                                                 |
| `npm run check`     | TypeScript 6 기반 Svelte/TS 타입 검사                                   |
| `npm run check:ts7` | TypeScript 7.1 기반 단독 타입 검사                                      |
| `npm run test:unit` | Vitest 단위 테스트 실행                                                 |
| `npm run test:e2e`  | 정적 빌드 후 Playwright E2E 테스트 실행                                 |

## 프로젝트 구조

```text
.
├── src/
│   ├── app.html                  # 기본 문서 템플릿(lang="ko", 테마 FOUC 방지)
│   ├── app.css                   # 레이어 기반 리셋, light-dark() 디자인 토큰, 기본 스타일
│   ├── lib/
│   │   ├── catalog.ts            # (tools)/*/meta.ts 자동 수집 카탈로그
│   │   ├── theme.ts              # 테마 순수 유틸리티
│   │   ├── theme.svelte.ts       # 3상태 테마(시스템/라이트/다크) 브라우저 동기화
│   │   ├── structure.spec.ts     # 카탈로그·프리렌더·cross-import 구조 정합성 테스트
│   │   └── components/           # 공통 헤더 및 테마 전환기
│   └── routes/
│       ├── +layout.ts            # 전역 prerender = true 설정
│       ├── +layout.svelte        # 최소 루트 레이아웃(전역 CSS·파비콘)
│       ├── +page.svelte          # 홈 화면
│       ├── Catalog.svelte        # 검색, 필터, 결과 목록과 빈 상태
│       ├── AppCard.svelte        # 반응형 앱 카드
│       ├── +error.svelte         # 404 및 오류 안내 페이지
│       └── (tools)/
│           ├── +layout.svelte    # 도구 공통 셸 및 메타데이터 자동 주입
│           └── <slug>/           # 개별 도구 폴더(URL: /<slug>)
├── scripts/
│   └── check-ts7.mjs             # TypeScript 7.1 보조 진단 스크립트
├── MANIFESTO.md                  # 프로젝트 원칙
├── DEVELOPMENT.md                # 개발 환경, 구조, 스타일 및 배포 규약
└── AGENTS.md                     # 에이전트 작업 지침
```

## 새 앱 추가하기

각 앱은 `src/routes/(tools)/<slug>/` 아래에 독립 폴더로 추가합니다. 슬러그는 kebab-case를 사용하며 URL은 `/<slug>`로 연결됩니다.

1. `src/routes/(tools)/<slug>/meta.ts`에 메타데이터를 정의합니다. 제목과 설명만 필수입니다.
2. 같은 폴더에 `+page.svelte`와 앱 전용 컴포넌트·로직·테스트를 함께 배치합니다.
3. 중앙 등록 없이 카테고리 필터, 홈 카드와 페이지 `<title>`·`<meta name="description">`에 자동 반영됩니다.
4. 변경 후 `npm run verify`로 정합성과 테스트를 확인합니다.

[QR 코드 생성기](<./src/routes/(tools)/qr/meta.ts>)는 다음과 같이 메타데이터를 정의합니다.

```ts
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
```

메타데이터 기본값, 검색 규칙, 의존성 경계, 브라우저 저장소 키 네임스페이스, 스타일 규칙 등 자세한 기준은 [DEVELOPMENT.md](./DEVELOPMENT.md)를 참고하세요.

## 관련 문서

- [프로젝트 원칙 (MANIFESTO.md)](./MANIFESTO.md)
- [개발 안내서 (DEVELOPMENT.md)](./DEVELOPMENT.md)
- [디자인 시스템 (DESIGN.md)](./DESIGN.md)
- [작업 지침 (AGENTS.md)](./AGENTS.md)

## 라이선스

이 프로젝트는 [MIT 라이선스](./LICENSE)를 따릅니다.

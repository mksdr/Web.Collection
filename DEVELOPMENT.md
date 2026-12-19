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

통합 검사에서 TypeScript 7.1 진단은 경고로 보고한다. `check incomplete`가 표시되면 검사 결과를 얻지 못한 상태이므로 `npm run check:ts7`으로 원인을 확인한다.
두 버전 모두 `tsc`를 제공하므로 버전을 선택할 때는 위의 npm 명령을 사용한다.

## 스타일

`src/app.css`에는 요소별 리셋, 실제 사용하는 디자인 토큰, 문서 기본 스타일을 순서대로 둔다.
컴포넌트 스타일은 각 Svelte 파일의 `<style>`에 작성한다. 일반 선언은 전역 레이어보다 컴포넌트 스타일이 우선한다.
여백과 크기는 쓰기 방향에 맞는 논리 속성으로 지정하고, 부모 영역의 크기에 따라 배치가 달라질 때 컨테이너 쿼리를 사용한다.

---
id: SPEC-EXT-004
version: "1.0.0"
status: draft
created: 2026-04-02
updated: 2026-04-02
author: zerone
priority: high
issue_number: 0
lifecycle: spec-first
---

# SPEC-EXT-004: Sidepanel React + Tailwind CSS v4 마이그레이션

## HISTORY

| 날짜       | 버전  | 변경 내용                                       | 작성자  |
|-----------|-------|-------------------------------------------------|--------|
| 2026-04-02 | 1.0.0 | 초기 SPEC 작성                                   | zerone |

---

## 1. Overview

### 1.1 목적

zeroBOJ 사이드 패널의 렌더링 계층을 vanilla JS/DOM 조작에서 React 19 + Tailwind CSS v4로 마이그레이션한다. sidepanel.js의 ~50개 DOM 조작 지점, file-tree.js의 ~30개 DOM 조작 지점, sidepanel.css의 22개 CSS 변수 및 30+ 클래스를 React 컴포넌트와 Tailwind 유틸리티 클래스로 전환하여 유지보수성과 확장성을 향상시킨다.

### 1.2 범위

본 SPEC은 사이드 패널 렌더링 계층의 마이그레이션에 국한한다.

| 기능 모듈                    | 우선순위 | 설명                                                |
|-----------------------------|---------|-----------------------------------------------------|
| 빌드 시스템 설정             | P0      | Vite + React + Tailwind v4 빌드 파이프라인 구성       |
| React 애플리케이션 셸        | P0      | 사이드 패널 React 마운트 및 초기화                    |
| 컴포넌트 아키텍처            | P0      | UI를 React 컴포넌트로 분해 (Header, FileTree, Editor, ControlBar, TestCases) |
| Tailwind CSS v4 스타일링     | P0      | CSS 변수 및 클래스를 Tailwind 유틸리티 클래스로 전환    |
| CodeMirror 6 React 통합     | P0      | CodeMirror 6의 React 래퍼 구현                       |
| 테스트 마이그레이션          | P0      | 기존 테스트 유지 + React 컴포넌트 테스트 추가           |

### 1.3 마이그레이션 범위

**In Scope (React + Tailwind 마이그레이션 대상)**:
- `sidepanel/sidepanel.js` -> React 컴포넌트 + hooks
- `sidepanel/sidepanel.html` -> React 진입점
- `sidepanel/sidepanel.css` -> Tailwind v4 유틸리티 클래스
- `shared/file-tree.js` -> React FileTree 컴포넌트
- `build.js` -> Vite 기반 빌드 시스템으로 교체
- `vitest.config.js` -> Vite 환경에 맞게 업데이트

**Out of Scope (vanilla JS 유지)**:
- `content/content.js`, `content/extractor.js` - DOM 기반 콘텐츠 스크립트
- `background/service-worker.js` - Service Worker (DOM 없음)
- `shared/messages.js` - 순수 유틸리티
- `shared/storage.js` - 순수 유틸리티
- `shared/filesystem.js` - 순수 유틸리티 (DOM 없음)
- `editor/runner.js` - 샌드박스 실행 엔진
- `editor/sandbox.html` - CSP 샌드박스
- `editor/editor-cm6-entry.js` - 별도 IIFE 번들로 유지

### 1.4 참조 문서

- `.moai/specs/SPEC-EXT-001/spec.md` - MVP 기능 요구사항
- `.moai/specs/SPEC-EXT-003/spec.md` - CodeMirror 6 에디터 요구사항
- `.moai/specs/SPEC-EXT-004/research.md` - 마이그레이션 기술 조사
- `.moai/project/product.md` - 제품 정의
- `.moai/project/structure.md` - 프로젝트 구조
- `.moai/project/tech.md` - 기술 스택

### 1.5 용어 정의

| 용어                 | 정의                                                   |
|---------------------|-------------------------------------------------------|
| React 19            | Meta의 UI 라이브러리, Concurrent Features 지원          |
| Tailwind CSS v4     | CSS-first 설정(@theme)을 지원하는 유틸리티 우선 CSS 프레임워크 |
| Vite                | ESM 기반 차세대 프론트엔드 빌드 도구                     |
| CSP                 | Content Security Policy, Chrome Extension의 보안 정책     |
| IIFE                | Immediately Invoked Function Expression                 |
| React Context       | React의 전역 상태 관리 메커니즘                          |
| Design Token        | CSS 변수를 Tailwind 테마로 매핑한 디자인 시스템 값        |

---

## 2. Functional Requirements

### 2.1 Module: EXT-BUILD (빌드 시스템 설정)

> 구현 파일: `vite.config.js`, `tailwind.config.js`, `postcss.config.js`, `package.json`

#### REQ-EXT-BUILD-001: Vite 빌드 파이프라인 (Ubiquitous)

시스템은 **항상** Vite 기반 빌드 파이프라인을 제공하여 Chrome Extension Manifest V3 요구사항을 충족해야 한다. 빌드 결과물은 `dist/` 디렉토리에 출력되며, 사이드 패널(React 앱), 콘텐츠 스크립트(IIFE), 백그라운드 워커(IIFE)의 개별 번들을 생성한다.

빌드 출력 구조:
```
dist/
  sidepanel/           # React 앱 번들
    index.html
    assets/
      sidepanel-[hash].js
      sidepanel-[hash].css
  content/             # 콘텐츠 스크립트 (IIFE)
    content.js
  background/          # 서비스 워커 (IIFE)
    service-worker.js
  editor-bundle.js     # CodeMirror 6 (기존 유지)
```

#### REQ-EXT-BUILD-002: 프로덕션 빌드 (Event-Driven)

**When** 개발자가 `npm run build`를 실행하면, **시스템은** 모든 모듈의 프로덕션 번들을 생성해야 한다. React는 프로덕션 빌드만 사용해야 하며(개발 모드의 eval() 사용으로 CSP 위반), 번들은 minification과 tree-shaking이 적용되어야 한다.

#### REQ-EXT-BUILD-003: 개발 모드 (Event-Driven)

**When** 개발자가 `npm run dev`를 실행하면, **시스템은** Vite 개발 서버를 시작하고 HMR(Hot Module Replacement)을 지원해야 한다. 단, Chrome Extension 환경에서는 개발 서버 직접 접근이 불가능하므로 `npm run build -- --watch` 모드로 파일 변경 시 자동 재빌드를 지원한다.

#### REQ-EXT-BUILD-004: React JSX 컴파일 (Ubiquitous)

시스템은 **항상** `@vitejs/plugin-react`를 통해 JSX/TSX 파일의 컴파일을 지원해야 한다. React 19의 새로운 JSX Transform(automatic runtime)을 사용한다.

#### REQ-EXT-BUILD-005: Tailwind CSS v4 처리 (Ubiquitous)

시스템은 **항상** Tailwind CSS v4의 PostCSS 통합을 통해 스타일을 처리해야 한다. `@tailwindcss/vite` 플러그인을 사용하여 Vite와 직접 통합한다. CSS-first 설정(`@theme` directive)을 사용한다.

#### REQ-EXT-BUILD-006: 다중 진입점 번들링 (State-Driven)

**While** 빌드가 실행 중일 때, **시스템은** 각 진입점에 대해 독립적인 번들을 생성해야 한다:

- 사이드 패널: React 앱으로 번들링 (ESM -> IIFE 변환)
- 콘텐츠 스크립트: 기존 vanilla JS를 IIFE로 번들링 (React 포함 안 함)
- 백그라운드 워커: IIFE로 번들링
- CodeMirror 6 번들: 기존 esbuild IIFE 번들 유지

#### REQ-EXT-BUILD-007: Manifest V3 호환 (Ubiquitous)

시스템은 **항상** 빌드 후 `manifest.json`의 경로가 `dist/` 내 파일 구조와 일치하도록 해야 한다. manifest의 `side_panel.default_path`, `content_scripts.js`, `background.service_worker` 경로가 올바르게 참조되어야 한다.

---

### 2.2 Module: EXT-REACT-SHELL (React 애플리케이션 셸)

> 구현 파일: `src/main.jsx`, `src/App.jsx`

#### REQ-EXT-REACT-SHELL-001: React 마운트 (Event-Driven)

**When** 사이드 패널이 로드되면, **시스템은** `sidepanel.html`의 루트 DOM 노드에 React 19 애플리케이션을 마운트해야 한다. `createRoot` API를 사용하며, 엄격 모드(StrictMode)는 프로덕션 성능을 위해 비활성화한다.

#### REQ-EXT-REACT-SHELL-002: 기능 보존 (Ubiquitous)

시스템은 **항상** 마이그레이션 후 기존 SidePanel 클래스의 모든 기능을 동일하게 유지해야 한다. 기능의 회귀가 발생하지 않아야 한다:

- 테스트 케이스 CRUD (생성, 조회, 수정, 삭제)
- 코드 실행 (Run 버튼, 단축키)
- 파일 트리 조작 (선택, 생성, 삭제, 토글)
- 메시지 패싱 (Content Script <-> Sidepanel)
- VFS 영속화 (Chrome Storage)
- CodeMirror 6 에디터 연동

#### REQ-EXT-REACT-SHELL-003: 모듈 초기화 (Event-Driven)

**When** 사이드 패널이 로드되면, **시스템은** 다음 모듈을 순서대로 초기화해야 한다:

1. Editor 인스턴스 생성 (CodeMirror 6)
2. VFS(Virtual File System) 로드 (Chrome Storage)
3. FileTree 컴포넌트 렌더링
4. Chrome 메시지 리스너 등록 (UPDATE_TEST_CASES)
5. PANEL_READY 메시지 전송 및 초기 데이터 수신

---

### 2.3 Module: EXT-COMPONENTS (컴포넌트 아키텍처)

> 구현 파일: `src/components/`, `src/hooks/`, `src/context/`

#### REQ-EXT-COMP-001: 컴포넌트 분해 (Ubiquitous)

시스템은 **항상** 사이드 패널 UI를 다음 React 컴포넌트 계층으로 분해해야 한다:

```
App
  +-- Header                    # zeroBOJ 제목, 문제 번호
  +-- FileTreeSection
  |     +-- FileTreeHeader      # "Files" 타이틀, 토글, + New 버튼
  |     +-- FileTree            # 파일 목록
  |           +-- FileItem      # 개별 파일 (이름, 수정 표시, 삭제 버튼)
  |           +-- FileCreateInput # 새 파일 이름 입력
  +-- EditorSection             # CodeMirror 6 React 래퍼
  +-- ControlBar                # Run 버튼, 단축키 힌트
  +-- TestCasesSection
        +-- EmptyState          # 빈 상태 안내
        +-- TestCaseItem
        |     +-- TestCaseHeader  # 번호, 상태 배지, 실행 시간, 삭제 버튼
        |     +-- TestCaseBody    # 입력/기대출력 textarea
        |     +-- TestCaseResult  # 실제 출력 표시
        +-- AddTestCaseButton   # + 테스트 케이스 추가 버튼
```

#### REQ-EXT-COMP-002: 컴포넌트 로컬 상태 관리 (Ubiquitous)

시스템은 **항상** 각 컴포넌트가 자신의 로컬 상태를 관리하도록 해야 한다:

- `FileCreateInput`: 파일 이름 입력 값, 생성 프로세스 상태
- `TestCaseItem`: 개별 테스트 케이스 편집 상태

#### REQ-EXT-COMP-003: React Context 공유 상태 (Ubiquitous)

시스템은 **항상** React Context를 통해 다음 공유 상태를 관리해야 한다:

- `problemId`: 현재 문제 번호
- `activeFile`: 현재 활성 파일 경로
- `testCases[]`: 테스트 케이스 배열
- `isRunning`: 코드 실행 상태
- `vfs`: VirtualFileSystem 인스턴스
- `editor`: Editor 인스턴스 (CodeMirror 6)

Context 구조:
```jsx
SidePanelContext = {
  problemId, activeFile, testCases, isRunning, vfs, editor,
  // 액션
  setProblemId, setActiveFile, loadTestCases, addTestCase,
  removeTestCase, editTestCase, runAllTests,
  selectFile, createFile, deleteFile,
  toggleFileTree,
}
```

#### REQ-EXT-COMP-004: 커스텀 Hooks (Ubiquitous)

시스템은 **항상** 다음 커스텀 Hooks를 제공해야 한다:

- `useChromeMessages()`: Chrome Extension 메시지 패싱 리스너 관리
- `useVFS(problemId)`: 가상 파일 시스템 초기화 및 영속화 관리
- `useEditor(containerRef, options)`: CodeMirror 6 에디터 라이프사이클 관리
- `useFileTree(vfs, activeFile)`: 파일 트리 상태 및 조작 관리

---

### 2.4 Module: EXT-TAILWIND (Tailwind CSS v4 스타일링)

> 구현 파일: `src/index.css`, `tailwind.config.js`

#### REQ-EXT-TAILWIND-001: CSS 전환 (Ubiquitous)

시스템은 **항상** `sidepanel.css`의 모든 스타일을 Tailwind v4 유틸리티 클래스로 전환해야 한다. 커스텀 CSS 파일(`sidepanel.css`)은 제거되고, Tailwind의 `@import "tailwindcss"`만 사용한다.

#### REQ-EXT-TAILWIND-002: Design Token 매핑 (Ubiquitous)

시스템은 **항상** 기존 CSS 변수 22개를 Tailwind v4의 `@theme` directive로 매핑해야 한다:

```css
@theme {
  --color-bg: #ffffff;
  --color-surface: #f8f9fa;
  --color-border: #e0e0e0;
  --color-text: #1a1a1a;
  --color-text-secondary: #666666;
  --color-primary: #2196F3;
  --color-primary-hover: #1976D2;
  --color-pass: #4CAF50;
  --color-pass-bg: #e8f5e9;
  --color-fail: #f44336;
  --color-fail-bg: #ffebee;
  --color-waiting: #9e9e9e;
  --color-waiting-bg: #f5f5f5;
  --font-mono: 'SF Mono', 'Fira Code', 'Consolas', monospace;
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}
```

#### REQ-EXT-TAILWIND-003: 상태 색상 시스템 (Ubiquitous)

시스템은 **항상** 테스트 케이스 상태(pass/fail/waiting)에 대한 색상을 Tailwind 확장 테마로 정의해야 한다. 각 상태는 배경색과 텍스트 색상 쌍으로 구성된다:

- pass: `bg-pass-bg text-pass` (녹색 계열)
- fail: `bg-fail-bg text-fail` (적색 계열)
- waiting: `bg-waiting-bg text-waiting` (회색 계열)

#### REQ-EXT-TAILWIND-004: CSS-first 설정 (Ubiquitous)

시스템은 **항상** Tailwind v4의 CSS-first 설정 방식을 사용해야 한다. `tailwind.config.js` 대신 `@theme` directive를 CSS 파일 내에 직접 정의한다. JavaScript 설정 파일은 최소화한다.

---

### 2.5 Module: EXT-CM6-REACT (CodeMirror 6 React 통합)

> 구현 파일: `src/components/EditorSection.jsx`, `src/hooks/useEditor.js`

#### REQ-EXT-CM6-REACT-001: React 래퍼 (Event-Driven)

**When** EditorSection 컴포넌트가 마운트되면, **시스템은** CodeMirror 6 `EditorView`를 ref로 지정된 DOM 컨테이너에 생성해야 한다. 컴포넌트 언마운트 시 `editorView.destroy()`를 호출하여 리소스를 정리한다.

#### REQ-EXT-CM6-REACT-002: 퍼블릭 인터페이스 보존 (Ubiquitous)

시스템은 **항상** 기존 Editor 클래스의 퍼블릭 인터페이스를 유지해야 한다. `useEditor` hook은 다음 메서드를 반환한다:

- `getCode()` -> `editorView.state.doc.toString()`
- `setCode(code)` -> `editorView.dispatch({ changes: ... })`
- `onCodeChange(callback)` -> `EditorView.updateListener` 등록
- `focus()` -> `editorView.focus()`
- `destroy()` -> `editorView.destroy()` (cleanup 시 자동 호출)

#### REQ-EXT-CM6-REACT-003: IIFE 번들 유지 (Ubiquitous)

시스템은 **항상** 기존 CodeMirror 6 IIFE 번들(`dist/editor-bundle.js`)을 변경 없이 유지해야 한다. 이 번들은 `window.initCodeMirror` 함수를 노출하며, React 컴포넌트에서 이를 호출하여 에디터를 초기화한다.

#### REQ-EXT-CM6-REACT-004: 에디터 리렌더 방지 (State-Driven)

**While** React 컴포넌트가 리렌더링되는 동안, **시스템은** CodeMirror 6 에디터 인스턴스가 재생성되지 않도록 방지해야 한다. `useRef`와 `useEffect`를 사용하여 에디터 인스턴스 생명주기를 관리하고, 불필요한 리렌더를 차단한다.

---

### 2.6 Module: EXT-TEST-MIGRATION (테스트 마이그레이션)

> 구현 파일: `tests/` 디렉토리

#### REQ-EXT-TEST-001: 기존 테스트 유지 (Ubiquitous)

시스템은 **항상** 마이그레이션 후 기존 149개 테스트가 모두 통과해야 한다. 단, sidepanel 관련 테스트는 React 컴포넌트 테스트로 교체될 수 있다:

- `tests/content.test.js` (10개) - 변경 없음
- `tests/extractor.test.js` (10개) - 변경 없음
- `tests/editor.test.js` (11개) - 변경 없음
- `tests/runner.test.js` (25개) - 변경 없음
- `tests/messages.test.js` (16개) - 변경 없음
- `tests/storage.test.js` (16개) - 변경 없음
- `tests/service-worker.test.js` (9개) - 변경 없음
- `tests/filesystem.test.js` - 변경 없음
- `tests/file-tree.test.js` - React 컴포넌트 테스트로 교체
- `tests/sidepanel.test.js` - React 컴포넌트 테스트로 교체

#### REQ-EXT-TEST-002: React 컴포넌트 테스트 (Ubiquitous)

시스템은 **항상** Vitest + React Testing Library를 사용하여 React 컴포넌트에 대한 명세 기반 테스트를 작성해야 한다. 테스트 대상:

- 각 컴포넌트의 렌더링 검증
- 사용자 상호작용(클릭, 입력) 검증
- 상태 변경에 따른 UI 업데이트 검증
- Context Provider를 통한 통합 테스트

#### REQ-EXT-TEST-003: 테스트 커버리지 (Ubiquitous)

시스템은 **항상** 85% 이상의 테스트 커버리지를 유지해야 한다. React 컴포넌트, hooks, context를 포함한 마이그레이션 대상 코드의 커버리지를 측정한다.

---

## 3. Non-Functional Requirements

### 3.1 성능 요구사항

#### NFR-EXT-004-PERF-001: 초기 로딩 성능

React 마이그레이션 후에도 사이드 패널 열기 후 1초 이내에 UI 렌더링이 완료되어야 한다.

#### NFR-EXT-004-PERF-002: 번들 크기 제한

사이드 패널 React 앱 번들의 총 크기는 500KB(압축 전)를 초과하지 않아야 한다:
- React + ReactDOM: ~130KB (gzipped ~40KB)
- Tailwind CSS (사용된 클래스만): ~20KB
- 애플리케이션 코드: ~50KB
- CodeMirror 6 IIFE: ~197KB (기존 유지)

#### NFR-EXT-004-PERF-003: 런타임 성능

React 리렌더링으로 인한 UI 지연이 16ms(60fps)를 초과하지 않아야 한다. 특히 테스트 케이스 실행 중 상태 업데이트 시 프레임 드롭이 발생하지 않아야 한다.

### 3.2 보안 요구사항

#### NFR-EXT-004-SEC-001: CSP 준수

React 프로덕션 빌드만 사용하여 eval()을 포함하지 않아야 한다. Manifest V3의 Content Security Policy를 준수한다.

#### NFR-EXT-004-SEC-002: 인라인 스크립트 금지

Vite 빌드는 인라인 스크립트를 생성하지 않아야 한다. 모든 JavaScript는 외부 파일로 참조된다.

#### NFR-EXT-004-SEC-003: 외부 리소스 로딩 금지

빌드 결과물은 어떤 외부 CDN이나 리소스도 참조하지 않아야 한다. 모든 의존성은 번들에 포함된다.

### 3.3 호환성 요구사항

#### NFR-EXT-004-COMPAT-001: 기존 기능 보존

SPEC-EXT-001(MVP) 및 SPEC-EXT-003(CodeMirror 6)에서 정의된 모든 기능이 마이그레이션 후 동일하게 동작해야 한다.

#### NFR-EXT-004-COMPAT-002: 메시지 프로토콜 유지

Content Script <-> Service Worker <-> Side Panel 간의 메시지 프로토콜이 변경되지 않아야 한다. 기존 `MessageTypes` 상수와 메시지 형식을 그대로 유지한다.

#### NFR-EXT-004-COMPAT-003: Chrome 114+ 지원

Side Panel API 최소 버전인 Chrome 114 이상에서 React 앱이 정상 동작해야 한다.

### 3.4 사용성 요구사항

#### NFR-EXT-004-UX-001: 시각적 일관성

마이그레이션 전후의 UI가 시각적으로 동일해야 한다. 색상, 간격, 폰트, 레이아웃이 기존과 동일하게 유지된다.

#### NFR-EXT-004-UX-002: 반응형 레이아웃 유지

최소 300px 너비에서 모든 UI 요소가 정상 표시되는 기존 반응형 동작이 유지되어야 한다.

---

## 4. Technical Constraints

### 4.1 아키텍처 제약

- Chrome Extension Manifest V3 CSP 준수: 인라인 스크립트 불가, eval() 불가
- React는 프로덕션 빌드만 사용 (개발 모드는 CSP 위반)
- Content Script와 Background Worker는 vanilla JS 유지 (React 미적용)
- 기존 `Editor` 클래스 인터페이스(`getCode()`, `setCode()`, `onCodeChange()`, `focus()`, `destroy()`) 유지
- 메시지 패싱 프로토콜 변경 없음

### 4.2 빌드 시스템 제약

- Vite를 통한 다중 진입점 번들링 (sidepanel, content, background)
- Tailwind CSS v4의 CSS-first 설정 사용 (`@theme` directive)
- CodeMirror 6 IIFE 번들은 기존 esbuild 방식 유지
- 콘텐츠 스크립트는 React 의존성 없이 IIFE로 번들링

### 4.3 파일 시스템 제약

- 기존 `shared/messages.js`, `shared/storage.js`, `shared/filesystem.js`는 변경하지 않음
- 기존 `editor/runner.js`, `editor/sandbox.html`은 변경하지 않음
- React 컴포넌트는 새 `src/` 디렉토리에 생성

### 4.4 런타임 제약

- Side Panel HTML은 React root div만 포함
- CodeMirror 6 IIFE 번들을 `<script>` 태그로 로드 후 React에서 활용
- Chrome API(`chrome.runtime`, `chrome.storage`)는 React 컴포넌트에서 직접 호출 가능

---

## 5. Traceability Matrix

| 요구사항 ID              | EARS 유형     | 구현 파일                                    | 테스트 파일                        |
|-------------------------|--------------|----------------------------------------------|-----------------------------------|
| REQ-EXT-BUILD-001       | Ubiquitous   | vite.config.js                               | tests/build.test.js               |
| REQ-EXT-BUILD-002       | Event-Driven | vite.config.js                               | tests/build.test.js               |
| REQ-EXT-BUILD-003       | Event-Driven | vite.config.js                               | -                                 |
| REQ-EXT-BUILD-004       | Ubiquitous   | vite.config.js                               | -                                 |
| REQ-EXT-BUILD-005       | Ubiquitous   | vite.config.js, postcss.config.js            | -                                 |
| REQ-EXT-BUILD-006       | State-Driven | vite.config.js                               | tests/build.test.js               |
| REQ-EXT-BUILD-007       | Ubiquitous   | vite.config.js, scripts/manifest.js          | tests/build.test.js               |
| REQ-EXT-REACT-SHELL-001 | Event-Driven | src/main.jsx, src/App.jsx                    | tests/app.test.jsx                |
| REQ-EXT-REACT-SHELL-002 | Ubiquitous   | src/App.jsx, src/context/                    | tests/integration.test.jsx        |
| REQ-EXT-REACT-SHELL-003 | Event-Driven | src/hooks/useInitialization.js               | tests/hooks.test.jsx              |
| REQ-EXT-COMP-001        | Ubiquitous   | src/components/*                             | tests/components/*.test.jsx       |
| REQ-EXT-COMP-002        | Ubiquitous   | src/components/*                             | tests/components/*.test.jsx       |
| REQ-EXT-COMP-003        | Ubiquitous   | src/context/SidePanelContext.jsx             | tests/context.test.jsx            |
| REQ-EXT-COMP-004        | Ubiquitous   | src/hooks/*                                  | tests/hooks.test.jsx              |
| REQ-EXT-TAILWIND-001    | Ubiquitous   | src/index.css                                | -                                 |
| REQ-EXT-TAILWIND-002    | Ubiquitous   | src/index.css                                | -                                 |
| REQ-EXT-TAILWIND-003    | Ubiquitous   | src/index.css, src/components/*              | -                                 |
| REQ-EXT-TAILWIND-004    | Ubiquitous   | src/index.css                                | -                                 |
| REQ-EXT-CM6-REACT-001   | Event-Driven | src/components/EditorSection.jsx             | tests/EditorSection.test.jsx      |
| REQ-EXT-CM6-REACT-002   | Ubiquitous   | src/hooks/useEditor.js                       | tests/hooks.test.jsx              |
| REQ-EXT-CM6-REACT-003   | Ubiquitous   | src/hooks/useEditor.js                       | tests/hooks.test.jsx              |
| REQ-EXT-CM6-REACT-004   | State-Driven | src/components/EditorSection.jsx             | tests/EditorSection.test.jsx      |
| REQ-EXT-TEST-001        | Ubiquitous   | tests/*                                      | -                                 |
| REQ-EXT-TEST-002        | Ubiquitous   | tests/*.test.jsx                             | -                                 |
| REQ-EXT-TEST-003        | Ubiquitous   | tests/*                                      | -                                 |

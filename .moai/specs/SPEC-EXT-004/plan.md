---
id: SPEC-EXT-004
version: "1.0.0"
status: draft
created: 2026-04-02
updated: 2026-04-02
author: zerone
priority: high
---

# SPEC-EXT-004: Implementation Plan

## 1. Technology Stack

### Core Dependencies

| 패키지                  | 버전         | 용도                                    |
|------------------------|-------------|-----------------------------------------|
| react                  | ^19.0.0     | UI 라이브러리                            |
| react-dom              | ^19.0.0     | React DOM 렌더러                         |
| tailwindcss            | ^4.0.0      | CSS 유틸리티 프레임워크                   |

### Dev Dependencies

| 패키지                  | 버전         | 용도                                    |
|------------------------|-------------|-----------------------------------------|
| vite                   | ^6.0.0      | 빌드 도구                                |
| @vitejs/plugin-react   | ^4.0.0      | Vite React 플러그인 (JSX, Fast Refresh) |
| @tailwindcss/vite      | ^4.0.0      | Tailwind CSS v4 Vite 플러그인           |
| vitest                 | ^3.0.0      | 테스트 러너                              |
| @testing-library/react | ^16.0.0     | React 컴포넌트 테스트 유틸리티            |
| @testing-library/jest-dom | ^6.0.0   | DOM assertion 확장                       |
| jsdom                  | ^25.0.0     | 테스트 환경 DOM 구현                      |
| esbuild                | ^0.24.0     | CodeMirror 6 IIFE 번들링 (기존 유지)     |

---

## 2. File Structure

### 새 디렉토리 구조

```
zeroBOJ/
  src/                              # React 소스 코드
    main.jsx                        # React 진입점
    App.jsx                         # 루트 컴포넌트
    index.css                       # Tailwind v4 진입점 (@theme 포함)
    context/
      SidePanelContext.jsx           # 전역 상태 Context
    hooks/
      useChromeMessages.js           # Chrome 메시지 패싱 hook
      useVFS.js                      # 가상 파일 시스템 hook
      useEditor.js                   # CodeMirror 6 라이프사이클 hook
      useFileTree.js                 # 파일 트리 상태 관리 hook
    components/
      Header.jsx                     # zeroBOJ 헤더 + 문제 번호
      FileTreeSection.jsx            # 파일 트리 전체 영역
      FileTreeHeader.jsx             # Files 타이틀, 토글, +New 버튼
      FileTree.jsx                   # 파일 목록 컨테이너
      FileItem.jsx                   # 개별 파일 항목
      FileCreateInput.jsx            # 새 파일 이름 입력
      EditorSection.jsx              # CodeMirror 6 React 래퍼
      ControlBar.jsx                 # Run 버튼 + 단축키 힌트
      TestCasesSection.jsx           # 테스트 케이스 전체 영역
      EmptyState.jsx                 # 빈 상태 안내
      TestCaseItem.jsx               # 개별 테스트 케이스
      TestCaseHeader.jsx             # 테스트 케이스 헤더
      TestCaseBody.jsx               # 입력/기대출력 영역
      TestCaseResult.jsx             # 실제 출력 표시
      AddTestCaseButton.jsx          # 테스트 케이스 추가 버튼

  sidepanel/
    sidepanel.html                   # React 진입점 (수정)

  dist/                              # 빌드 결과물
    sidepanel/
      index.html
      assets/
    content/
    background/
    editor-bundle.js

  tests/                             # 테스트 파일
    components/                      # React 컴포넌트 테스트
      Header.test.jsx
      FileTreeSection.test.jsx
      EditorSection.test.jsx
      ControlBar.test.jsx
      TestCasesSection.test.jsx
      TestCaseItem.test.jsx
    hooks/
      useChromeMessages.test.jsx
      useVFS.test.jsx
      useEditor.test.jsx
    context/
      SidePanelContext.test.jsx
    integration.test.jsx             # 통합 테스트
    app.test.jsx                     # App 컴포넌트 테스트
    # 기존 테스트 파일 유지
    content.test.js
    extractor.test.js
    editor.test.js
    runner.test.js
    messages.test.js
    storage.test.js
    service-worker.test.js
    filesystem.test.js
```

### 삭제/대체 파일

| 기존 파일                 | 처리 방식           | 비고                              |
|-------------------------|--------------------|----------------------------------|
| `sidepanel/sidepanel.js` | 삭제 (React로 대체)  | `src/` 디렉토리로 이동             |
| `sidepanel/sidepanel.css` | 삭제 (Tailwind로 대체)| `src/index.css`로 통합            |
| `shared/file-tree.js`    | 삭제 (React로 대체)  | `src/components/FileTree*.jsx`로 대체 |
| `build.js`               | 삭제 (Vite로 대체)   | `vite.config.js`로 대체            |

### 변경 파일

| 파일                      | 변경 내용                                       |
|--------------------------|------------------------------------------------|
| `sidepanel/sidepanel.html` | React root div + Vite 빌드 스크립트 참조로 변경    |
| `manifest.json`           | 빌드 결과물 경로(`dist/`)로 업데이트               |
| `vitest.config.js`        | React/JSX 지원 설정 추가                          |
| `package.json`            | 새 의존성 및 스크립트 추가                          |

### 변경 없는 파일

- `content/content.js`, `content/extractor.js`
- `background/service-worker.js`
- `shared/messages.js`, `shared/storage.js`, `shared/filesystem.js`
- `editor/editor.js`, `editor/runner.js`, `editor/sandbox.html`
- `editor/editor-cm6-entry.js` (별도 IIFE 번들)
- `tests/` 내 기존 vanilla JS 테스트 파일들

---

## 3. Task Decomposition

### Priority 1 (Primary Goal): 빌드 시스템 및 React 셸

| Task ID | 작업                                      | 의존성     | 산출물                                   |
|---------|------------------------------------------|-----------|------------------------------------------|
| T-01    | Vite 설정 및 다중 진입점 빌드 구성          | 없음       | `vite.config.js`, `postcss.config.js`    |
| T-02    | Tailwind CSS v4 설정 및 design token 매핑  | T-01      | `src/index.css`                          |
| T-03    | `package.json` 업데이트 (의존성, 스크립트)  | T-01      | `package.json`                           |
| T-04    | `sidepanel.html` React 진입점으로 변경     | T-01      | `sidepanel/sidepanel.html`               |
| T-05    | React App 셸 + main.jsx                   | T-04      | `src/main.jsx`, `src/App.jsx`            |
| T-06    | `manifest.json` 빌드 경로 업데이트          | T-01      | `manifest.json`                          |
| T-07    | 빌드 시스템 검증 (npm run build 성공)       | T-01~T-06 | 빌드 결과물                              |

### Priority 2 (Primary Goal): 핵심 컴포넌트 구현

| Task ID | 작업                                      | 의존성     | 산출물                                   |
|---------|------------------------------------------|-----------|------------------------------------------|
| T-08    | SidePanelContext 구현                     | T-05      | `src/context/SidePanelContext.jsx`        |
| T-09    | Header 컴포넌트                           | T-08      | `src/components/Header.jsx`               |
| T-10    | ControlBar 컴포넌트                       | T-08      | `src/components/ControlBar.jsx`           |
| T-11    | useChromeMessages hook                   | T-08      | `src/hooks/useChromeMessages.js`          |
| T-12    | useVFS hook                              | T-08      | `src/hooks/useVFS.js`                     |
| T-13    | useEditor hook                           | T-08      | `src/hooks/useEditor.js`                  |
| T-14    | EditorSection 컴포넌트                    | T-13      | `src/components/EditorSection.jsx`        |

### Priority 3 (Secondary Goal): 파일 트리 및 테스트 케이스

| Task ID | 작업                                      | 의존성     | 산출물                                   |
|---------|------------------------------------------|-----------|------------------------------------------|
| T-15    | useFileTree hook                         | T-12      | `src/hooks/useFileTree.js`               |
| T-16    | FileItem 컴포넌트                         | T-15      | `src/components/FileItem.jsx`             |
| T-17    | FileCreateInput 컴포넌트                  | T-15      | `src/components/FileCreateInput.jsx`      |
| T-18    | FileTree + FileTreeHeader 컴포넌트        | T-16, T-17| `src/components/FileTree*.jsx`            |
| T-19    | FileTreeSection 컴포넌트                  | T-18      | `src/components/FileTreeSection.jsx`      |
| T-20    | TestCaseItem 하위 컴포넌트들               | T-08      | `src/components/TestCase*.jsx`            |
| T-21    | TestCasesSection + EmptyState 컴포넌트     | T-20      | `src/components/TestCasesSection.jsx`     |
| T-22    | AddTestCaseButton 컴포넌트                | T-08      | `src/components/AddTestCaseButton.jsx`    |

### Priority 4 (Secondary Goal): 통합 및 검증

| Task ID | 작업                                      | 의존성     | 산출물                                   |
|---------|------------------------------------------|-----------|------------------------------------------|
| T-23    | App.jsx 통합 (모든 컴포넌트 조립)          | T-14, T-19, T-21 | 완성된 React 앱                  |
| T-24    | 기존 shared/file-tree.js 제거              | T-19      | 파일 삭제                                |
| T-25    | 기존 sidepanel.js, sidepanel.css 제거      | T-23      | 파일 삭제                                |
| T-26    | 전체 기능 회귀 테스트                       | T-23      | 회귀 테스트 결과                          |

### Priority 5 (Final Goal): 테스트 마이그레이션

| Task ID | 작업                                      | 의존성     | 산출물                                   |
|---------|------------------------------------------|-----------|------------------------------------------|
| T-27    | vitest.config.js React 설정 업데이트       | T-01      | `vitest.config.js`                       |
| T-28    | React 컴포넌트 테스트 작성                 | T-23, T-27| `tests/components/*.test.jsx`             |
| T-29    | React hooks 테스트 작성                   | T-23, T-27| `tests/hooks/*.test.jsx`                 |
| T-30    | Context 통합 테스트 작성                   | T-23, T-27| `tests/context/*.test.jsx`               |
| T-31    | 통합 테스트 (전체 흐름)                    | T-28~T-30 | `tests/integration.test.jsx`             |
| T-32    | 커버리지 검증 (85%+)                      | T-28~T-31 | 커버리지 리포트                           |

---

## 4. Migration Strategy

### 접근 방식: 점진적 마이그레이션 (Sidepanel Only)

본 마이그레이션은 사이드 패널 렌더링 계층에만 국한한다. Content scripts, background worker, shared utilities는 vanilla JS를 유지한다.

### 마이그레이션 원칙

1. **기능 동등성**: 마이그레이션 전후의 기능이 완전히 동일해야 한다
2. **시각적 일관성**: UI의 외관이 변경되지 않아야 한다
3. **테스트 지속성**: 기존 테스트가 모두 통과해야 한다
4. **프로토콜 불변**: 메시지 패싱 프로토콜이 변경되지 않아야 한다

### 상태 관리 전략

**기존 (SidePanel 클래스)**:
- 단일 클래스 내 모든 상태 보관
- 직접 DOM 조작으로 UI 업데이트
- 수동 이벤트 리스너 관리

**마이그레이션 후 (React)**:
- React Context + useState/useReducer로 상태 관리
- React 렌더링으로 자동 UI 업데이트
- useEffect로 이벤트 리스너 생명주기 관리
- 커스텀 Hooks로 관심사 분리

### CSS 마이그레이션 전략

**기존 CSS -> Tailwind 매핑**:

| 기존 클래스/변수          | Tailwind 매핑                              |
|-------------------------|-------------------------------------------|
| `--color-primary`       | `text-primary`, `bg-primary`              |
| `--color-pass`          | `text-pass`                               |
| `--color-pass-bg`       | `bg-pass-bg`                              |
| `--spacing-md`          | `p-3`, `gap-3` (12px = 3 * 4px)          |
| `--font-mono`           | `font-mono`                               |
| `display: flex`         | `flex`                                    |
| `flex-direction: column`| `flex-col`                                |
| `border-radius: 4px`    | `rounded`                                 |
| `font-size: 13px`       | `text-[13px]`                             |

---

## 5. Risk Analysis

### Risk 1: 번들 크기 증가

| 항목   | 내용                                                |
|--------|----------------------------------------------------|
| 위험도  | 중간                                                |
| 설명    | React + ReactDOM이 ~130KB 추가되어 확장 프로그램 크기 증가 |
| 완화    | 프로덕션 빌드 minification, tree-shaking으로 최적화     |
| 영향    | 초기 로딩 시간 약간 증가 가능하나 1초 이내 목표 유지 가능 |

### Risk 2: CSP 위반

| 항목   | 내용                                                |
|--------|----------------------------------------------------|
| 위험도  | 높음                                                |
| 설명    | React 개발 모드는 eval()을 사용하여 Manifest V3 CSP 위반  |
| 완화    | 프로덕션 빌드만 사용, Vite 설정에서 개발 모드 eval 차단    |
| 영향    | 개발 중 HMR 미지원, watch 모드로 대체                   |

### Risk 3: CodeMirror 6 React 충돌

| 항목   | 내용                                                |
|--------|----------------------------------------------------|
| 위험도  | 중간                                                |
| 설명    | React 리렌더링과 CodeMirror 6의 DOM 관리 충돌 가능      |
| 완화    | useRef + useEffect로 에디터 생명주기 관리, React 외부 DOM 최소화 |
| 영향    | 에디터 초기화 실패 시 기존 IIFE 방식으로 fallback 가능   |

### Risk 4: 기존 테스트 회귀

| 항목   | 내용                                                |
|--------|----------------------------------------------------|
| 위험도  | 중간                                                |
| 설명    | sidepanel.js, file-tree.js 구조 변경으로 기존 테스트 실패 가능 |
| 완화    | shared/ 파일 변경 없음, sidepanel/file-tree 테스트만 React로 교체 |
| 영향    | 테스트 교체 작업 추가 소요                            |

### Risk 5: Tailwind v4 안정성

| 항목   | 내용                                                |
|--------|----------------------------------------------------|
| 위험도  | 낮음                                                |
| 설명    | Tailwind CSS v4는 2025년 정식 릴리스된 안정 버전       |
| 완화    | CSS-first 설정(@theme) 사용으로 설정 복잡도 최소화       |
| 영향    | 예상치 못한 호환성 문제 시 v4.1 패치로 해결 가능         |

---

## 6. Dependencies

### 업스트림 의존성

- SPEC-EXT-001 (MVP): 기능 베이스라인
- SPEC-EXT-003 (CodeMirror 6): 에디터 인터페이스 정의

### 다운스트림 영향

- 이 SPEC 완료 후 향후 UI 확장(다크 모드, 설정 패널 등)이 React 컴포넌트로 용이하게 구현 가능
- Tailwind 디자인 토큰 시스템으로 일관된 디자인 시스템 구축 기반 마련

---

## 7. Milestones

### Milestone 1: Primary Goal - 빌드 시스템 및 React 셸

- Vite 빌드 파이프라인 구축
- React 앱 마운트 성공
- `npm run build`로 확장 프로그램 로드 가능
- Header, ControlBar 컴포넌트 렌더링

### Milestone 2: Primary Goal - 핵심 기능 컴포넌트

- EditorSection (CodeMirror 6 React 래퍼) 동작
- FileTreeSection (파일 트리) 동작
- TestCasesSection (테스트 케이스 CRUD) 동작

### Milestone 3: Secondary Goal - 통합 및 검증

- 모든 컴포넌트 조립 완료
- 기존 기능 회귀 없음
- 메시지 패싱 정상 동작
- 시각적 일관성 확보

### Milestone 4: Final Goal - 테스트 커버리지

- React 컴포넌트 테스트 작성 완료
- Hooks 테스트 작성 완료
- 통합 테스트 작성 완료
- 85%+ 커버리지 달성

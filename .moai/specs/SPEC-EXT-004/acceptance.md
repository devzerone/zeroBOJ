---
id: SPEC-EXT-004
version: "1.0.0"
status: draft
created: 2026-04-02
updated: 2026-04-02
author: zerone
priority: high
---

# SPEC-EXT-004: Acceptance Criteria

## 1. Build System

### AC-EXT-BUILD-001: Vite 빌드 파이프라인 검증

**Given** 프로젝트에 Vite, React, Tailwind v4 의존성이 설치되어 있고
**When** `npm run build`를 실행하면
**Then** 다음 번들이 `dist/` 디렉토리에 생성된다:
- `dist/sidepanel/index.html` (React 앱 진입점)
- `dist/sidepanel/assets/sidepanel-[hash].js` (React 앱 번들)
- `dist/sidepanel/assets/sidepanel-[hash].css` (Tailwind CSS)
- `dist/editor-bundle.js` (CodeMirror 6 IIFE, 기존 유지)
- Content scripts 및 background worker 번들

### AC-EXT-BUILD-002: Chrome Extension 로드 검증

**Given** `npm run build`가 성공적으로 완료되고
**When** Chrome 브라우저에서 `dist/` 디렉토리를 확장 프로그램으로 로드하면
**Then** 확장 프로그램이 오류 없이 로드되고, 아이콘 클릭 시 사이드 패널이 정상 열린다.

### AC-EXT-BUILD-003: 프로덕션 빌드 CSP 준수

**Given** 빌드 결과물이 생성되고
**When** 빌드된 JavaScript 번들을 검사하면
**Then** `eval()`, `new Function()`, 인라인 스크립트가 포함되지 않는다.

### AC-EXT-BUILD-004: 다중 진입점 독립성

**Given** 빌드 결과물이 생성되고
**When** 각 번들을 분석하면
**Then** 콘텐츠 스크립트 번들에 React 의존성이 포함되지 않는다.

---

## 2. React Application

### AC-EXT-REACT-001: React 마운트 검증

**Given** 사이드 패널 HTML이 로드되고
**When** DOMContentLoaded 이벤트가 발생하면
**Then** React 앱이 루트 요소에 마운트되고, Header(FileTree, Editor, ControlBar, TestCases) 컴포넌트가 렌더링된다.

### AC-EXT-REACT-002: 초기 상태 렌더링

**Given** 사이드 패널이 처음 열리고
**When** PANEL_READY 메시지에 응답이 없는 경우
**Then** 다음이 표시된다:
- Header: "zeroBOJ" 제목 (문제 번호 없음)
- FileTree: `main.js` 파일 항목
- Editor: CodeMirror 6 에디터 (main.js 기본 템플릿)
- ControlBar: "Run" 버튼 + "Ctrl+Enter" 힌트
- TestCases: EmptyState ("백준 문제 페이지에서 예제를 불러오거나..." 안내)

---

## 3. Component Functionality

### AC-EXT-COMP-001: Header 컴포넌트

**Given** 사이드 패널이 열려 있고
**When** Content Script로부터 problemId가 전달되면
**Then** Header에 `#1000` 형식으로 문제 번호가 표시된다.

### AC-EXT-COMP-002: FileTree 파일 선택

**Given** 파일 트리에 `main.js`, `utils.js` 파일이 있고
**When** 사용자가 `utils.js`를 클릭하면
**Then** 다음이 발생한다:
- 이전 파일(main.js)의 내용이 VFS에 저장된다
- `utils.js` 내용이 CodeMirror 에디터에 로드된다
- 파일 트리에서 `utils.js`가 활성(active) 상태로 표시된다

### AC-EXT-COMP-003: FileTree 파일 생성

**Given** 파일 트리가 표시되고
**When** 사용자가 "+ New" 버튼을 클릭하고 "helper.js"를 입력한 후 Enter를 누르면
**Then** 다음이 발생한다:
- 새 빈 파일 `/helper.js`가 VFS에 생성된다
- 파일 트리에 `helper.js` 항목이 추가된다
- 자동으로 `helper.js`가 선택된다

### AC-EXT-COMP-004: FileTree 파일 삭제

**Given** 파일 트리에 `main.js`, `utils.js`가 있고
**When** 사용자가 `utils.js`의 삭제 버튼(x)을 클릭하면
**Then** `utils.js`가 VFS에서 삭제되고 파일 트리에서 제거된다.

### AC-EXT-COMP-005: FileTree main.js 삭제 방지

**Given** 파일 트리에 `main.js`가 있고
**When** 사용자가 `main.js`의 삭제 버튼(x)을 클릭하면
**Then** "메인 파일은 삭제할 수 없습니다." 메시지가 표시되고 삭제가 거부된다.

### AC-EXT-COMP-006: FileTree 토글

**Given** 파일 트리가 펼쳐진 상태이고
**When** 사용자가 토글 버튼(▼)을 클릭하면
**Then** 파일 트리 내용이 접히고 버튼이 ▶으로 변경된다.

### AC-EXT-COMP-007: ControlBar Run 버튼

**Given** 에디터에 코드가 입력되어 있고 테스트 케이스가 1개 이상 있고
**When** 사용자가 Run 버튼을 클릭하면
**Then** 다음이 발생한다:
- Run 버튼이 비활성화되고 "실행 중..."으로 변경된다
- 모든 테스트 케이스가 순차적으로 실행된다
- 각 테스트 케이스에 통과/실패 결과가 표시된다
- Run 버튼이 다시 활성화된다

### AC-EXT-COMP-008: TestCases 자동 로드

**Given** 백준 문제 페이지에서 예제가 추출되고
**When** UPDATE_TEST_CASES 메시지를 수신하면
**Then** 기존 테스트 케이스가 대체되고, 예제 데이터로 새 테스트 케이스가 생성된다.

### AC-EXT-COMP-009: TestCases 커스텀 추가

**Given** 테스트 케이스가 19개 이하이고
**When** 사용자가 "+ 테스트 케이스 추가" 버튼을 클릭하면
**Then** 빈 입력/기대출력을 가진 새 커스텀 테스트 케이스가 목록 끝에 추가된다.

### AC-EXT-COMP-010: TestCases 최대 개수 제한

**Given** 테스트 케이스가 20개이고
**When** 사용자가 "+ 테스트 케이스 추가" 버튼을 클릭하면
**Then** "테스트 케이스는 최대 20개까지 추가할 수 있습니다." 알림이 표시되고 추가가 차단된다.

### AC-EXT-COMP-011: TestCases 편집

**Given** 테스트 케이스가 표시되고
**When** 사용자가 입력 textarea의 내용을 수정하면
**Then** 해당 테스트 케이스의 상태가 'waiting'으로 초기화되고 이전 실행 결과가 제거된다.

### AC-EXT-COMP-012: TestCases 삭제

**Given** 테스트 케이스가 2개 있고
**When** 사용자가 첫 번째 테스트 케이스의 삭제 버튼(x)을 클릭하면
**Then** 해당 테스트 케이스만 목록에서 제거된다.

---

## 4. CodeMirror 6 Integration

### AC-EXT-CM6-001: 에디터 초기화

**Given** React 앱이 마운트되고
**When** EditorSection 컴포넌트가 렌더링되면
**Then** CodeMirror 6 에디터가 컨테이너에 마운트되고, 구문 강조와 줄 번호가 표시된다.

### AC-EXT-CM6-002: 에디터 인터페이스

**Given** CodeMirror 6 에디터가 마운트되고
**When** `useEditor` hook의 메서드를 호출하면
**Then** 다음이 정상 동작한다:
- `getCode()`: 현재 에디터 내용을 문자열로 반환
- `setCode("...")`: 에디터 내용을 설정
- `onCodeChange(cb)`: 코드 변경 시 콜백 호출
- `focus()`: 에디터에 포커스

### AC-EXT-CM6-003: 에디터 단축키

**Given** CodeMirror 6 에디터에 포커스가 있고
**When** Ctrl+Enter(Cmd+Enter)를 입력하면
**Then** 코드 실행이 트리거된다.

### AC-EXT-CM6-004: 에디터 리렌더 안정성

**Given** CodeMirror 6 에디터가 마운트되어 있고
**When** React 컴포넌트가 리렌더링되면 (예: 테스트 케이스 상태 변경)
**Then** CodeMirror 6 에디터 인스턴스가 재생성되지 않고, 커서 위치와 스크롤이 유지된다.

---

## 5. Message Passing

### AC-EXT-MSG-001: Content Script -> Sidepanel

**Given** 백준 문제 페이지에서 예제가 추출되고
**When** Content Script가 EXAMPLES_EXTRACTED 메시지를 전송하면
**Then** Service Worker를 거쳐 Sidepanel의 useChromeMessages hook이 UPDATE_TEST_CASES를 수신하고 테스트 케이스를 업데이트한다.

### AC-EXT-MSG-002: Sidepanel -> Service Worker

**Given** 사이드 패널이 초기화되고
**When** PANEL_READY 메시지를 전송하면
**Then** Service Worker가 응답으로 examples 및 problemId를 반환한다.

---

## 6. Tailwind CSS Styling

### AC-EXT-TAILWIND-001: Design Token 일관성

**Given** Tailwind v4 @theme에 design token이 정의되고
**When** 컴포넌트에서 `bg-primary`, `text-pass` 등의 유틸리티 클래스를 사용하면
**Then** 기존 CSS 변수와 동일한 색상/간격/폰트가 적용된다.

### AC-EXT-TAILWIND-002: 시각적 동등성

**Given** 마이그레이션 전후의 사이드 패널 스크린샷을 비교하고
**When** 동일한 상태(테스트 케이스 2개, pass 1개, fail 1개)를 표시하면
**Then** 레이아웃, 색상, 간격, 폰트가 시각적으로 동일하다.

### AC-EXT-TAILWIND-003: 반응형 레이아웃

**Given** 사이드 패널이 열려 있고
**When** 패널 너비를 300px로 조절하면
**Then** 모든 UI 요소가 정상 표시되고 가로 스크롤이 발생하지 않는다.

---

## 7. Test Coverage

### AC-EXT-TEST-001: 기존 테스트 유지

**Given** 마이그레이션이 완료되고
**When** `npm run test`를 실행하면
**Then** 기존 테스트 파일의 테스트가 모두 통과한다:
- content.test.js (10개)
- extractor.test.js (10개)
- editor.test.js (11개)
- runner.test.js (25개)
- messages.test.js (16개)
- storage.test.js (16개)
- service-worker.test.js (9개)
- filesystem.test.js

### AC-EXT-TEST-002: React 컴포넌트 테스트

**Given** React 컴포넌트 테스트가 작성되고
**When** Vitest를 실행하면
**Then** 다음 컴포넌트 테스트가 통과한다:
- Header 렌더링 및 problemId 표시
- FileTreeSection 파일 선택/생성/삭제/토글
- EditorSection 마운트/언마운트
- ControlBar Run 버튼 상태 변화
- TestCasesSection CRUD 및 상태 표시

### AC-EXT-TEST-003: Hooks 테스트

**Given** React hooks 테스트가 작성되고
**When** Vitest를 실행하면
**Then** 다음 hooks 테스트가 통과한다:
- useChromeMessages: 메시지 수신 및 전송
- useVFS: VFS 초기화, 영속화, 파일 조작
- useEditor: 에디터 라이프사이클 관리
- useFileTree: 파일 트리 상태 관리

### AC-EXT-TEST-004: 커버리지 기준

**Given** 모든 테스트가 작성되고
**When** 커버리지 리포트를 생성하면
**Then** `src/` 디렉토리의 코드 커버리지가 85% 이상이다.

### AC-EXT-TEST-005: 통합 테스트

**Given** 전체 React 앱이 렌더링되고
**When** 다음 시나리오를 실행하면
**Then** 각 시나리오가 정상 완료된다:
- 예제 수신 -> 테스트 케이스 표시 -> 코드 실행 -> 결과 표시
- 파일 생성 -> 파일 선택 -> 코드 편집 -> 실행
- 테스트 케이스 추가 -> 편집 -> 삭제

---

## 8. Performance

### AC-EXT-PERF-001: 초기 로딩 시간

**Given** 확장 프로그램이 설치되고
**When** 사이드 패널을 열면
**Then** 1초 이내에 UI 렌더링이 완료된다.

### AC-EXT-PERF-002: 번들 크기

**Given** 프로덕션 빌드가 완료되고
**When** 번들 크기를 측정하면
**Then** 사이드 패널 React 앱 번들의 총 크기가 500KB(압축 전)를 초과하지 않는다.

### AC-EXT-PERF-003: 런타임 반응성

**Given** 코드 실행 중이고
**When** 테스트 케이스의 상태가 순차적으로 업데이트되면
**Then** UI 업데이트에 16ms 이상의 지연이 발생하지 않는다.

---

## 9. Security

### AC-EXT-SEC-001: CSP 준수

**Given** 확장 프로그램이 Chrome에 로드되고
**When** 사이드 패널을 열면
**Then** CSP 위반 에러가 Chrome DevTools 콘솔에 표시되지 않는다.

### AC-EXT-SEC-002: 외부 리소스 미참조

**Given** 빌드 결과물을 분석하고
**When** JavaScript 및 CSS 번들의 내용을 검사하면
**Then** 외부 CDN URL이나 원격 리소스 참조가 포함되지 않는다.

---

## 10. Definition of Done

본 SPEC의 구현이 완료되려면 다음 기준을 모두 충족해야 한다:

- [ ] `npm run build`가 오류 없이 성공한다
- [ ] 빌드 결과물이 Chrome Extension으로 정상 로드된다
- [ ] 기존 149개 테스트가 모두 통과한다
- [ ] 새 React 컴포넌트/hooks 테스트가 모두 통과한다
- [ ] `src/` 디렉토리 커버리지가 85% 이상이다
- [ ] CSP 위반 에러가 발생하지 않는다
- [ ] 기존 기능(테스트 케이스 CRUD, 코드 실행, 파일 트리, 메시지 패싱)이 동일하게 동작한다
- [ ] 마이그레이션 전후의 UI가 시각적으로 동일하다
- [ ] 번들 크기가 500KB(압축 전) 이하이다
- [ ] Content scripts, background worker, shared utilities가 변경되지 않았다
- [ ] CodeMirror 6 IIFE 번들이 변경되지 않았다

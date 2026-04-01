---
id: SPEC-EXT-001
version: 1.0.0
status: Planned
created: 2026-04-01
updated: 2026-04-01
author: zerone
priority: High
spec_ref: SPEC-EXT-001
---

# SPEC-EXT-001: Implementation Plan

## HISTORY

| 날짜 | 버전 | 변경 내용 | 작성자 |
|------|------|-----------|--------|
| 2026-04-01 | 1.0.0 | 초기 구현 계획 작성 | zerone |

---

## 1. Technology Stack

### 1.1 핵심 기술

| 항목 | 기술 | 버전 | 비고 |
|------|------|------|------|
| 언어 | JavaScript (ES2022+) | - | Vanilla, 빌드 도구 없음 |
| Extension API | Chrome Manifest V3 | - | Chrome 114+ 요구 |
| 테스트 | Vitest | latest | Node.js 18+ 필요 |
| DOM 환경 | jsdom | latest | 테스트용 백준 페이지 시뮬레이션 |

### 1.2 사용하는 ES2022+ 기능

- `async/await` - Chrome API 비동기 처리
- `optional chaining` (`?.`) - 안전한 속성 접근
- `nullish coalescing` (`??`) - 기본값 처리
- `structuredClone()` - 객체 깊은 복사
- `Object.hasOwn()` - 속성 존재 확인

### 1.3 의존성 없음 (MVP)

MVP에서는 외부 라이브러리를 사용하지 않는다. 모든 기능을 Vanilla JavaScript로 구현한다.

---

## 2. Module Dependency Order

모듈 간 의존성을 고려하여 다음 순서로 구현한다. 하위 계층부터 상위 계층으로 진행한다.

```
Layer 1 (기반): shared/
    ├── messages.js    (메시지 타입, 송수신 유틸)
    └── storage.js     (Chrome Storage 래퍼)

Layer 2 (독립 모듈):
    ├── content/extractor.js   (예제 파싱 - DOM 의존, 다른 모듈 독립)
    └── editor/runner.js       (코드 실행 - DOM 의존, 다른 모듈 독립)
    └── editor/editor.js       (에디터 제어 - textarea 래핑)

Layer 3 (통합 모듈):
    ├── content/content.js     (extractor + messages 의존)
    └── background/service-worker.js  (messages + storage 의존)

Layer 4 (UI 통합):
    ├── sidepanel/sidepanel.css       (스타일)
    ├── sidepanel/sidepanel.html      (HTML 구조)
    └── sidepanel/sidepanel.js        (editor + runner + storage + messages 의존)

Layer 5 (설정):
    └── manifest.json          (모든 진입점 정의)
```

---

## 3. Milestones

### Primary Goal: 기반 인프라 구축

목표: shared 모듈과 manifest.json을 구성하여 다른 모듈이 의존할 기반을 마련한다.

| Task ID | 작업 내용 | 파일 | 관련 SPEC |
|---------|----------|------|-----------|
| T-001 | manifest.json 작성 (Manifest V3) | `manifest.json` | NFR-SEC-001, NFR-COMPAT-001 |
| T-002 | 메시지 타입 및 유틸리티 구현 | `shared/messages.js` | REQ-EXT-EXTRACT-001 |
| T-003 | Chrome Storage 래퍼 구현 | `shared/storage.js` | - |
| T-004 | 확장 프로그램 아이콘 리소스 준비 | `icons/icon*.png` | - |
| T-005 | 테스트 환경 초기화 (Vitest + jsdom) | `package.json`, `vitest.config.js` | - |

### Secondary Goal: 핵심 독립 모듈 구현

목표: 예제 추출기와 코드 실행 엔진을 독립적으로 구현하고 단위 테스트를 작성한다.

| Task ID | 작업 내용 | 파일 | 관련 SPEC |
|---------|----------|------|-----------|
| T-006 | 예제 추출기 구현 (다중 선택자 전략) | `content/extractor.js` | REQ-EXT-EXTRACT-001~006 |
| T-007 | 예제 추출기 단위 테스트 | `tests/extractor.test.js` | REQ-EXT-EXTRACT-001~006 |
| T-008 | 코드 에디터 모듈 구현 (textarea 기반) | `editor/editor.js` | REQ-EXT-UI-002 |
| T-009 | 샌드박스 실행 엔진 구현 | `editor/runner.js` | REQ-EXT-RUNNER-001~008 |
| T-010 | 실행 엔진 단위 테스트 | `tests/runner.test.js` | REQ-EXT-RUNNER-001~008 |

### Tertiary Goal: 통합 및 UI 구현

목표: 모듈을 통합하고 사이드 패널 UI를 구현하여 전체 흐름을 완성한다.

| Task ID | 작업 내용 | 파일 | 관련 SPEC |
|---------|----------|------|-----------|
| T-011 | Content Script 구현 | `content/content.js` | REQ-EXT-EXTRACT-001, 006 |
| T-012 | Content Script 단위 테스트 | `tests/content.test.js` | REQ-EXT-EXTRACT-004 |
| T-013 | Service Worker 구현 | `background/service-worker.js` | REQ-EXT-EXTRACT-001, REQ-EXT-UI-001 |
| T-014 | 사이드 패널 CSS 구현 | `sidepanel/sidepanel.css` | REQ-EXT-UI-002, 003 |
| T-015 | 사이드 패널 HTML 구조 작성 | `sidepanel/sidepanel.html` | REQ-EXT-UI-002, 004 |
| T-016 | 사이드 패널 JS 메인 로직 구현 | `sidepanel/sidepanel.js` | REQ-EXT-UI-001~005, REQ-EXT-TESTCASE-001~005, REQ-EXT-EXECUTE-001~006 |

### Final Goal: 통합 테스트 및 검증

목표: 전체 기능이 연동되는지 검증하고 MVP 완성도를 확인한다.

| Task ID | 작업 내용 | 파일 | 관련 SPEC |
|---------|----------|------|-----------|
| T-017 | 사이드 패널 통합 테스트 | `tests/sidepanel.test.js` | REQ-EXT-UI, REQ-EXT-TESTCASE, REQ-EXT-EXECUTE |
| T-018 | Chrome 확장 프로그램 수동 로드 테스트 | - | 전체 MVP |
| T-019 | 다양한 백준 문제 페이지 호환성 테스트 | - | REQ-EXT-EXTRACT-001~006 |
| T-020 | 성능 기준 검증 (로딩, 실행, 추출 속도) | - | NFR-PERF-001~005 |

---

## 4. File Implementation Order

각 파일의 구현 순서와 세부 내용을 정의한다.

### Phase 1: 기반 설정

```
1. manifest.json
   - manifest_version: 3
   - permissions: [activeTab, sidePanel, storage, scripting]
   - host_permissions: [https://www.acmicpc.net/*]
   - content_scripts 매칭 규칙
   - side_panel 설정
   - background service_worker 등록

2. shared/messages.js
   - MessageTypes 상수 객체 정의
   - sendMessage() 헬퍼 함수
   - onMessage() 리스너 등록 함수

3. shared/storage.js
   - StorageWrapper 클래스
   - get(key), set(key, value), remove(key)
   - 문제별 코드 CRUD (getProblemCode, saveProblemCode)
   - 설정 관리 (getSettings, saveSettings)

4. icons/
   - icon16.png, icon48.png, icon128.png 생성
```

### Phase 2: 핵심 로직

```
5. content/extractor.js
   - extractExamples(document) 함수
   - 다중 선택자 전략 (기본, 대체1, 대체2)
   - parseSampleData(elements) 파싱 함수
   - normalizeWhitespace(text) 정규화 함수

6. editor/editor.js
   - Editor 클래스
   - constructor(containerElement)
   - getCode(), setCode(code)
   - onCodeChange(callback)
   - handleTab(event) 탭 키 처리
   - handleBracketAutoClose(event) 괄호 자동 닫기

7. editor/runner.js
   - CodeRunner 클래스
   - constructor() - 샌드박스 iframe 사전 생성
   - run(code, input) -> Promise<ExecutionResult>
   - createSandbox() - iframe 생성
   - executeInSandbox(code, input) - postMessage 기반 실행
   - executeWithFunction(code, input) - fallback 실행
   - captureConsole(iframeWindow) - console.log 오버라이드
   - setupTimeout(ms) - 타임아웃 관리
   - validateCode(code) - 빈 코드 검증
   - blockDangerousGlobals(env) - 보안 차단
```

### Phase 3: 통합 모듈

```
8. content/content.js
   - DOM 로드 감지
   - extractor.js 호출 및 결과 메시지 전송
   - URL 변경 감지 (SPA 대응)

9. background/service-worker.js
   - chrome.action.onClicked -> 사이드 패널 열기
   - chrome.runtime.onMessage -> 메시지 라우팅
   - chrome.runtime.onInstalled -> 초기 설정
   - chrome.sidePanel.setPanelBehavior() 설정
```

### Phase 4: UI

```
10. sidepanel/sidepanel.css
    - CSS 변수 정의 (색상, 간격, 폰트)
    - .side-panel-container 레이아웃
    - .editor-area 에디터 스타일
    - .control-bar 실행 버튼 스타일
    - .test-case-list 테스트 케이스 목록 스타일
    - .test-case-item 개별 테스트 케이스 스타일
    - .result-pass / .result-fail 상태 스타일
    - .result-waiting 대기 상태 스타일

11. sidepanel/sidepanel.html
    - 헤더 (제목, 문제 정보)
    - 에디터 컨테이너 (textarea)
    - 실행 제어 바 (Run 버튼, 단축키 안내)
    - 테스트 케이스 컨테이너
    - 빈 상태 안내 영역

12. sidepanel/sidepanel.js
    - init() - UI 초기화
    - loadTestCases(examples) - 추출 결과 로드
    - addTestCase() - 커스텀 테스트 케이스 추가
    - removeTestCase(id) - 테스트 케이스 삭제
    - editTestCase(id, field, value) - 테스트 케이스 수정
    - runAllTests() - 전체 테스트 실행
    - runSingleTest(id) - 개별 테스트 실행
    - compareResults(actual, expected) - 결과 비교
    - renderResult(testCase, result) - 결과 UI 렌더링
    - handleKeyboardShortcut(event) - 단축키 처리
    - setLoading(isLoading) - 로딩 상태 관리
```

---

## 5. Risk Analysis

### 5.1 기술적 리스크

| 리스크 | 영향도 | 발생 가능성 | 대응 방안 |
|--------|--------|------------|----------|
| 백준 페이지 DOM 구조 변경 | 높음 | 중간 | 다중 선택자 전략, 회귀 테스트 |
| CSP 제약으로 샌드박스 iframe 실행 불가 | 높음 | 낮음 | Function 생성자 fallback 제공 |
| Side Panel API 브라우저 버전 호환성 | 중간 | 낮음 | Chrome 114+ 최소 요구사항 명시 |
| Service Worker 수명 주기로 상태 손실 | 중간 | 높음 | Chrome Storage에 모든 상태 저장 |
| 무한 루프 코드로 브라우저 응답 불가 | 높음 | 중간 | 5초 타임아웃 강제 적용 |

### 5.2 UX 리스크

| 리스크 | 영향도 | 발생 가능성 | 대응 방안 |
|--------|--------|------------|----------|
| textarea 에디터의 낮은 사용성 | 중간 | 높음 | 탭 처리, 괄호 자동 닫기 제공 |
| 사이드 패널 너비 협소로 UI 깨짐 | 중간 | 중간 | 최소 300px 반응형 레이아웃 |
| 예제 추출 실패 시 사용자 혼란 | 중간 | 낮음 | 명확한 안내 메시지와 수동 입력 옵션 |

---

## 6. MX Tag Planning

### 6.1 MX 태그 대상 식별

구현 시 다음 위치에 @MX 태그를 적용한다.

| 파일 | 함수/영역 | MX 태그 | 이유 |
|------|-----------|---------|------|
| `content/extractor.js` | `extractExamples()` | `@MX:ANCHOR` | 핵심 파싱 로직, 다중 호출자 |
| `content/extractor.js` | 선택자 fallback 로직 | `@MX:WARN` | 백준 DOM 구조 변경 위험 |
| `editor/runner.js` | `run()` | `@MX:ANCHOR` | 코드 실행 진입점, 다중 호출자 |
| `editor/runner.js` | 타임아웃 처리 | `@MX:WARN` | 무한 루프 위험 |
| `editor/runner.js` | 보안 차단 로직 | `@MX:WARN` | 보안 민감 영역 |
| `shared/messages.js` | `MessageTypes` | `@MX:NOTE` | 메시지 프로토콜 명세 |
| `sidepanel/sidepanel.js` | `compareResults()` | `@MX:NOTE` | 비교 로직 의도 설명 |
| `background/service-worker.js` | 메시지 라우팅 | `@MX:NOTE` | 메시지 흐름 명세 |

### 6.2 MX 태그 적용 원칙

- `@MX:ANCHOR`: 3개 이상의 호출자를 가지는 공통 함수
- `@MX:WARN`: 보안, 타임아웃, 외부 의존성 등 위험 영역
- `@MX:NOTE`: 복잡한 비즈니스 로직의 의도와 맥락 설명
- `@MX:TODO`: MVP에서 미구현된 기능 (Phase 2+ 확장 포인트)

---

## 7. Expert Consultation Recommendations

### 7.1 Frontend Expert (expert-frontend)

본 SPEC은 Chrome Extension UI 구현을 포함하므로, 다음 사항에 대해 frontend 전문가 상담을 권장한다.

- 사이드 패널 반응형 레이아웃 설계
- CSS 변수 기반 테마 시스템 설계
- textarea 기반 에디터의 사용성 개선 방안
- 실행 결과 PASS/FAIL 상태 시각적 피드백 설계

### 7.2 Backend/Security Expert (expert-backend)

코드 실행 샌드박스 설계는 보안에 민감하므로, 다음 사항에 대해 상담을 권장한다.

- 샌드박스 iframe CSP 설정 검토
- 차단해야 할 전역 객체 목록 검증
- 실행 시간 제한 메커니즘의 안정성 검토
- `new Function()` fallback의 보안 강화 방안

### 7.3 DevOps Expert (expert-devops)

Chrome Web Store 배포를 위해 다음 사항에 대해 상담을 권장한다.

- Chrome Web Store 심사 기준 준수 확인
- 확장 프로그램 버전 관리 전략
- 자동 테스트 및 배포 파이프라인 구성

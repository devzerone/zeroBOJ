---
id: SPEC-EXT-001
version: 1.0.0
status: Planned
created: 2026-04-01
updated: 2026-04-01
author: zerone
priority: High
issue_number: ""
lifecycle: spec-first
---

# SPEC-EXT-001: zeroBOJ Chrome Extension MVP

## HISTORY

| 날짜 | 버전 | 변경 내용 | 작성자 |
|------|------|-----------|--------|
| 2026-04-01 | 1.0.0 | 초기 SPEC 작성 | zerone |

---

## 1. Overview

### 1.1 목적

zeroBOJ는 백준 온라인 저지(BOJ) 문제 페이지에서 동작하는 Chrome 확장 프로그램이다. 문제 페이지의 예제 입출력을 자동 추출하고, 사이드 패널에서 JavaScript 코드를 작성 및 실행할 수 있는 경량 IDE 환경을 제공하여, 사용자의 빈번한 화면 전환과 수동 복사/붙여넣기를 제거한다.

### 1.2 범위

본 SPEC은 zeroBOJ Chrome Extension의 MVP(Minimum Viable Product) 기능을 정의한다.

| 기능 | 우선순위 | 관련 사용자 스토리 |
|------|---------|-------------------|
| 예제 입출력 자동 추출 | P0 | US-001 |
| 사이드 패널 IDE UI | P0 | US-002 |
| JavaScript 코드 실행 | P0 | US-003 |
| 테스트 케이스 관리 | P0 | US-004 |
| 빠른 재실행 및 통과/실패 비교 | P0/P1 | US-005 |

### 1.3 참조 문서

- `.moai/project/product.md` - 제품 정의, 사용자 스토리 (US-001 ~ US-005)
- `.moai/project/structure.md` - 디렉토리 구조, 모듈 설계
- `.moai/project/tech.md` - 기술 스택, 아키텍처 결정

### 1.4 용어 정의

| 용어 | 정의 |
|------|------|
| BOJ | Baekjoon Online Judge, 백준 온라인 저지 |
| Content Script | 웹페이지 컨텍스트에서 실행되는 확장 프로그램 스크립트 |
| Side Panel | Chrome 브라우저 우측에 표시되는 확장 프로그램 UI 패널 |
| Service Worker | Manifest V3 백그라운드 이벤트 핸들러 |
| 샌드박스 | 코드 실행이 외부 환경에 영향을 주지 않도록 격리된 환경 |
| stdin | 표준 입력 (테스트 케이스의 입력 데이터) |
| stdout | 표준 출력 (코드 실행 결과) |

---

## 2. Functional Requirements

### 2.1 Module: EXT-EXTRACT (예제 입출력 자동 추출)

> 관련 사용자 스토리: US-001
> 구현 파일: `content/content.js`, `content/extractor.js`

#### REQ-EXT-EXTRACT-001: 예제 데이터 자동 추출 (Event-Driven)

**When** 사용자가 백준 문제 페이지(`https://www.acmicpc.net/problem/*`)를 로드하면, **시스템은** 페이지 DOM에서 예제 입력/출력 블록을 식별하고 파싱하여 구조화된 데이터로 추출해야 한다.

추출 결과 형식:
```javascript
[
  { id: 1, input: "5\n1 2 3 4 5", output: "15" },
  { id: 2, input: "3\n10 20 30", output: "60" }
]
```

#### REQ-EXT-EXTRACT-002: 모든 예제 일괄 추출 (Ubiquitous)

시스템은 **항상** 문제 페이지 내의 모든 예제 입출력 쌍을 탐지하여 누락 없이 추출해야 한다. 백준 페이지의 `sampledata` 클래스 요소를 기준으로 입출력 쌍을 식별한다.

#### REQ-EXT-EXTRACT-003: 다중 선택자 fallback 전략 (State-Driven)

**While** 기본 DOM 선택자가 예제 요소를 찾지 못하는 경우, **시스템은** 대체 선택자 전략을 순차적으로 시도하여 예제 데이터를 추출해야 한다.

대체 선택자 우선순위:
1. `#problem-body` 영역 내 `sampledata` 클래스
2. `pre[id^="sample-input-"]` / `pre[id^="sample-output-"]` 패턴
3. 예제 섹션 헤더 기반 탐색

#### REQ-EXT-EXTRACT-004: 추출 실패 처리 (Unwanted Behavior)

**If** 모든 선택자 전략으로도 예제 데이터를 추출할 수 없는 경우, **시스템은** 에러를 발생시키지 않고 사이드 패널에 "예제를 자동 추출할 수 없습니다. 수동으로 테스트 케이스를 추가해주세요."라는 안내 메시지를 표시해야 한다.

#### REQ-EXT-EXTRACT-005: 특수문자 및 공백 처리 (Ubiquitous)

시스템은 **항상** 예제 데이터에 포함된 특수문자, 빈 줄, 연속 공백, 유니코드 문자를 원본 그대로 보존하여 추출해야 한다. 공백 문자의 trimming은 줄 끝(trailing whitespace)에만 적용한다.

#### REQ-EXT-EXTRACT-006: 추출 성능 요구사항 (Ubiquitous)

시스템은 **항상** 페이지 로드 완료 후 2초 이내에 예제 데이터 추출을 완료해야 한다. Content Script는 `document_idle` 시점에 실행되어 DOM 접근을 보장받는다.

---

### 2.2 Module: EXT-UI (사이드 패널 IDE UI)

> 관련 사용자 스토리: US-002
> 구현 파일: `sidepanel/sidepanel.html`, `sidepanel/sidepanel.js`, `sidepanel/sidepanel.css`

#### REQ-EXT-UI-001: 사이드 패널 열기 (Event-Driven)

**When** 사용자가 확장 프로그램 아이콘을 클릭하면, **시스템은** Chrome Side Panel API를 통해 문제 페이지 우측에 IDE 패널을 표시해야 한다. 아이콘 클릭 후 1초 이내에 패널 UI가 렌더링되어야 한다.

#### REQ-EXT-UI-002: 패널 레이아웃 구성 (Ubiquitous)

시스템은 **항상** 사이드 패널 내에 다음 3개 영역을 수직으로 배치해야 한다:

1. **코드 에디터 영역** - textarea 기반 코드 편집 공간 (최소 높이 200px)
2. **실행 제어 영역** - Run 버튼, 실행 상태 표시, 단축키 안내
3. **테스트 케이스 영역** - 테스트 케이스 목록, 결과 표시, 추가/삭제 버튼

#### REQ-EXT-UI-003: 반응형 너비 대응 (State-Driven)

**While** 사용자가 사이드 패널의 너비를 조절하는 경우, **시스템은** 최소 300px 너비에서도 모든 UI 요소가 정상적으로 표시되고 기능이 동작하도록 Flexbox 레이아웃을 유지해야 한다.

#### REQ-EXT-UI-004: 빈 상태 안내 (State-Driven)

**While** 추출된 예제 데이터가 없는 상태에서 사이드 패널이 열리는 경우, **시스템은** 빈 테스트 케이스 영역 대신 "백준 문제 페이지에서 예제를 불러오거나, 테스트 케이스를 직접 추가할 수 있습니다."라는 안내 메시지와 [+ 테스트 케이스 추가] 버튼을 표시해야 한다.

#### REQ-EXT-UI-005: 로딩 상태 표시 (Event-Driven)

**When** 코드 실행이 시작되면, **시스템은** Run 버튼을 비활성화하고 "실행 중..." 상태 표시로 전환해야 한다. 실행이 완료되면 버튼을 다시 활성화하고 결과를 표시해야 한다.

---

### 2.3 Module: EXT-RUNNER (JavaScript 코드 실행)

> 관련 사용자 스토리: US-003
> 구현 파일: `editor/runner.js`

#### REQ-EXT-RUNNER-001: 샌드박스 코드 실행 (Event-Driven)

**When** 사용자가 Run 버튼을 클릭하거나 단축키를 입력하면, **시스템은** 작성된 JavaScript 코드를 샌드박스 환경에서 실행하고 결과를 반환해야 한다.

실행 결과 형식:
```javascript
{
  success: true,
  stdout: "15\n",
  stderr: "",
  error: null,
  executionTime: 12,
  timedOut: false
}
```

#### REQ-EXT-RUNNER-002: 표준 출력 캡처 (Ubiquitous)

시스템은 **항상** 실행 코드 내의 `console.log`, `console.warn`, `console.error` 출력을 캡처하여 stdout에 포함해야 한다. 각 `console.log` 호출의 출력은 개행 문자로 구분된다.

#### REQ-EXT-RUNNER-003: 표준 입력 전달 (Event-Driven)

**When** 코드가 실행될 때, **시스템은** 각 테스트 케이스의 `input` 데이터를 코드에서 읽을 수 있는 형태로 제공해야 한다. 사용자 코드는 `require('fs').readFileSync(0, 'utf-8')` 또는 유사한 방식으로 입력 데이터에 접근할 수 있어야 한다.

#### REQ-EXT-RUNNER-004: 실행 시간 제한 (Unwanted Behavior)

**If** 코드 실행이 5초를 초과하는 경우, **시스템은** 실행을 강제로 중단하고 `timedOut: true`와 함께 타임아웃 에러 메시지를 반환해야 한다. 무한 루프 및 과도한 재귀 호출을 방지한다.

#### REQ-EXT-RUNNER-005: 런타임 에러 캡처 (Unwanted Behavior)

**If** 코드 실행 중 런타임 에러가 발생하는 경우, **시스템은** 에러 메시지, 에러 타입(SyntaxError, TypeError, ReferenceError 등), 그리고 가능한 경우 라인 번호를 포함하여 `error` 필드에 담아 반환해야 한다. 실행 엔진 자체가 중단되어서는 안 된다.

#### REQ-EXT-RUNNER-006: 보안 격리 (Ubiquitous)

시스템은 **항상** 사용자 코드 실행 환경에서 다음 전역 객체 접근을 차단해야 한다:

- `chrome` - Chrome Extension API
- `fetch`, `XMLHttpRequest` - 네트워크 요청
- `WebSocket` - 웹소켓 연결
- `Worker`, `SharedArrayBuffer` - 스레드/메모리 접근
- `importScripts` - 외부 스크립트 로딩

#### REQ-EXT-RUNNER-007: 샌드박스 실행 전략 (State-Driven)

**While** 샌드박스 iframe 방식이 사용 가능한 경우, **시스템은** iframe의 `sandbox="allow-scripts"` 속성을 적용하고 `postMessage`로 코드와 입력을 전달하여 실행한다. iframe 방식이 실패하는 경우 `new Function()` 방식을 fallback으로 사용한다.

#### REQ-EXT-RUNNER-008: 빈 코드 실행 방지 (Unwanted Behavior)

**If** 에디터의 코드가 비어 있거나 공백만으로 구성된 경우, **시스템은** 실행을 시도하지 않고 "실행할 코드가 없습니다."라는 메시지를 표시해야 한다.

---

### 2.4 Module: EXT-TESTCASE (테스트 케이스 관리)

> 관련 사용자 스토리: US-004
> 구현 파일: `sidepanel/sidepanel.js`

#### REQ-EXT-TESTCASE-001: 자동 추출 테스트 케이스 로드 (Event-Driven)

**When** Content Script로부터 예제 데이터가 추출되어 전달되면, **시스템은** 각 예제를 개별 테스트 케이스로 변환하여 UI에 표시해야 한다. 각 테스트 케이스는 읽기 전용 입력 영역과 기대 출력 영역을 포함한다.

#### REQ-EXT-TESTCASE-002: 커스텀 테스트 케이스 추가 (Event-Driven)

**When** 사용자가 [+ 테스트 케이스 추가] 버튼을 클릭하면, **시스템은** 빈 입력과 기대 출력 필드를 가진 새로운 테스트 케이스를 목록 끝에 추가해야 한다. 사용자는 입력과 기대 출력을 자유롭게 편집할 수 있다.

#### REQ-EXT-TESTCASE-003: 테스트 케이스 삭제 (Event-Driven)

**When** 사용자가 특정 테스트 케이스의 삭제 버튼을 클릭하면, **시스템은** 해당 테스트 케이스를 목록에서 제거해야 한다. 단, 추출된 예제 기반 테스트 케이스는 삭제 전 확인 프롬프트 없이 즉시 삭제된다.

#### REQ-EXT-TESTCASE-004: 테스트 케이스 수정 (Ubiquitous)

시스템은 **항상** 사용자가 기존 테스트 케이스의 입력과 기대 출력을 인라인 편집할 수 있도록 해야 한다. 편집은 textarea 요소를 통해 직접 수행된다.

#### REQ-EXT-TESTCASE-005: 최대 테스트 케이스 수 제한 (Unwanted Behavior)

**If** 테스트 케이스 수가 20개를 초과하려는 경우, **시스템은** 새로운 테스트 케이스 추가를 차단하고 "테스트 케이스는 최대 20개까지 추가할 수 있습니다."라는 안내 메시지를 표시해야 한다.

---

### 2.5 Module: EXT-EXECUTE (빠른 재실행 및 통과/실패 비교)

> 관련 사용자 스토리: US-005
> 구현 파일: `sidepanel/sidepanel.js`, `editor/runner.js`

#### REQ-EXT-EXECUTE-001: Run 버튼 실행 (Event-Driven)

**When** 사용자가 Run 버튼을 클릭하면, **시스템은** 현재 에디터의 코드를 모든 활성 테스트 케이스에 대해 순차적으로 실행하고 각 결과를 표시해야 한다.

#### REQ-EXT-EXECUTE-002: 단축키 실행 (Event-Driven)

**When** 사용자가 `Ctrl+Enter`(Windows/Linux) 또는 `Cmd+Enter`(macOS)를 입력하면, **시스템은** Run 버튼 클릭과 동일하게 코드를 실행해야 한다. 단축키는 에디터에 포커스가 있는 경우에만 동작한다.

#### REQ-EXT-EXECUTE-003: 이전 결과 대체 (Ubiquitous)

시스템은 **항상** 새로운 실행 결과가 이전 실행 결과를 완전히 대체하도록 해야 한다. 이전 결과는 누적되지 않고 덮어쓰기된다.

#### REQ-EXT-EXECUTE-004: 통과/실패 비교 표시 (Optional)

**Where** 기대 출력(expected output)이 설정된 테스트 케이스의 경우, **시스템은** 실제 출력과 기대 출력을 문자열 단위로 비교하여 통과(PASS) 또는 실패(FAIL) 상태를 표시해야 한다.

비교 결과 표시:
- PASS: 녹색 배경, 체크 아이콘, "통과" 텍스트
- FAIL: 적색 배경, X 아이콘, "실패" 텍스트, diff 하이라이트

#### REQ-EXT-EXECUTE-005: 실행 시간 표시 (Ubiquitous)

시스템은 **항상** 각 테스트 케이스의 실행 결과에 실행 시간을 밀리초(ms) 단위로 표시해야 한다.

#### REQ-EXT-EXECUTE-006: 실행 중 코드 수정 허용 (State-Driven)

**While** 코드가 실행 중인 상태에서도, **시스템은** 사용자가 에디터에서 코드를 수정할 수 있도록 허용해야 한다. 단, 실행 중인 코드는 수정 사항이 반영되지 않으며 다음 실행 시 반영된다.

---

## 3. Non-Functional Requirements

### 3.1 성능 요구사항

#### NFR-PERF-001: 사이드 패널 초기 렌더링

사이드 패널 열기 후 1초 이내에 UI 렌더링이 완료되어야 한다.

#### NFR-PERF-002: 코드 실행 응답

Run 버튼 클릭 후 3초 이내에 결과가 표시되어야 한다. (타임아웃 5초 제외)

#### NFR-PERF-003: 예제 추출 속도

페이지 로드 완료 후 2초 이내에 예제 데이터 추출이 완료되어야 한다.

#### NFR-PERF-004: 확장 프로그램 크기

CSS 파일 크기는 5KB 이하, JS 파일 총 크기는 30KB 이하(압축 전)를 유지해야 한다.

#### NFR-PERF-005: 메모리 사용량

확장 프로그램 전체 메모리 사용량은 50MB 이하를 유지해야 한다.

### 3.2 보안 요구사항

#### NFR-SEC-001: Content Security Policy 준수

확장 프로그램은 Manifest V3의 CSP 제약을 준수해야 한다. 인라인 스크립트는 허용되지 않는다.

#### NFR-SEC-002: 최소 권한 원칙

필요한 권한(activeTab, sidePanel, storage, scripting)만 요청하고, host_permissions는 `https://www.acmicpc.net/*`로 제한한다.

#### NFR-SEC-002: 코드 실행 격리

사용자 코드는 샌드박스 환경에서만 실행되며, Chrome API, 네트워크 요청, 파일 시스템 접근이 차단되어야 한다.

#### NFR-SEC-003: 외부 데이터 전송 금지

MVP에서는 어떤 사용자 데이터도 외부 서버로 전송하지 않는다. 모든 데이터는 브라우저 내에서 처리된다.

### 3.3 호환성 요구사항

#### NFR-COMPAT-001: 최소 Chrome 버전

Chrome 114 이상을 지원한다. Side Panel API 지원이 최소 버전의 기준이다.

#### NFR-COMPAT-002: 대상 웹사이트

`https://www.acmicpc.net/problem/*` URL 패턴에서만 동작한다.

#### NFR-COMPAT-003: 모바일 미지원

모바일 Chrome에서는 Side Panel API 미지원으로 인해 동작하지 않는다.

### 3.4 사용성 요구사항

#### NFR-UX-001: 학습 곡선 최소화

설명서 없이도 직관적으로 사용 가능한 UI를 제공해야 한다.

#### NFR-UX-002: 모노스페이스 폰트

코드 에디터 및 실행 결과 영역은 모노스페이스 폰트를 사용하여 가독성을 확보한다.

---

## 4. Technical Constraints

### 4.1 아키텍처 제약

- Chrome Extension Manifest V3 규격 준수 필수
- Service Worker는 이벤트 간 상태를 유지하지 않으며, 모든 상태는 Chrome Storage에 저장
- Content Script와 Side Panel은 직접 통신하지 않고 Service Worker를 경유하여 메시지를 중계
- 빌드 도구 없이 Vanilla JavaScript로 구현 (ES2022+)

### 4.2 실행 환경 제약

- 코드 실행은 샌드박스 iframe(우선) 또는 `new Function()`(fallback) 방식 사용
- 실행 시간 제한: 5초
- 외부 라이브러리 의존성 없음 (MVP)

### 4.3 데이터 제약

- Chrome Storage Local: 문제별 코드 저장 (10MB 한도)
- Chrome Storage Sync: 사용자 설정 (100KB 한도)
- 테스트 케이스 최대 20개

---

## 5. Traceability Matrix

| 요구사항 ID | EARS 유형 | 사용자 스토리 | 구현 모듈 | 테스트 파일 |
|------------|-----------|--------------|-----------|------------|
| REQ-EXT-EXTRACT-001 | Event-Driven | US-001 | content/extractor.js | tests/extractor.test.js |
| REQ-EXT-EXTRACT-002 | Ubiquitous | US-001 | content/extractor.js | tests/extractor.test.js |
| REQ-EXT-EXTRACT-003 | State-Driven | US-001 | content/extractor.js | tests/extractor.test.js |
| REQ-EXT-EXTRACT-004 | Unwanted | US-001 | content/content.js | tests/content.test.js |
| REQ-EXT-EXTRACT-005 | Ubiquitous | US-001 | content/extractor.js | tests/extractor.test.js |
| REQ-EXT-EXTRACT-006 | Ubiquitous | US-001 | content/content.js | tests/content.test.js |
| REQ-EXT-UI-001 | Event-Driven | US-002 | sidepanel/sidepanel.js | tests/sidepanel.test.js |
| REQ-EXT-UI-002 | Ubiquitous | US-002 | sidepanel/sidepanel.html | tests/sidepanel.test.js |
| REQ-EXT-UI-003 | State-Driven | US-002 | sidepanel/sidepanel.css | tests/sidepanel.test.js |
| REQ-EXT-UI-004 | State-Driven | US-002 | sidepanel/sidepanel.js | tests/sidepanel.test.js |
| REQ-EXT-UI-005 | Event-Driven | US-002 | sidepanel/sidepanel.js | tests/sidepanel.test.js |
| REQ-EXT-RUNNER-001 | Event-Driven | US-003 | editor/runner.js | tests/runner.test.js |
| REQ-EXT-RUNNER-002 | Ubiquitous | US-003 | editor/runner.js | tests/runner.test.js |
| REQ-EXT-RUNNER-003 | Event-Driven | US-003 | editor/runner.js | tests/runner.test.js |
| REQ-EXT-RUNNER-004 | Unwanted | US-003 | editor/runner.js | tests/runner.test.js |
| REQ-EXT-RUNNER-005 | Unwanted | US-003 | editor/runner.js | tests/runner.test.js |
| REQ-EXT-RUNNER-006 | Ubiquitous | US-003 | editor/runner.js | tests/runner.test.js |
| REQ-EXT-RUNNER-007 | State-Driven | US-003 | editor/runner.js | tests/runner.test.js |
| REQ-EXT-RUNNER-008 | Unwanted | US-003 | editor/runner.js | tests/runner.test.js |
| REQ-EXT-TESTCASE-001 | Event-Driven | US-004 | sidepanel/sidepanel.js | tests/sidepanel.test.js |
| REQ-EXT-TESTCASE-002 | Event-Driven | US-004 | sidepanel/sidepanel.js | tests/sidepanel.test.js |
| REQ-EXT-TESTCASE-003 | Event-Driven | US-004 | sidepanel/sidepanel.js | tests/sidepanel.test.js |
| REQ-EXT-TESTCASE-004 | Ubiquitous | US-004 | sidepanel/sidepanel.js | tests/sidepanel.test.js |
| REQ-EXT-TESTCASE-005 | Unwanted | US-004 | sidepanel/sidepanel.js | tests/sidepanel.test.js |
| REQ-EXT-EXECUTE-001 | Event-Driven | US-005 | sidepanel/sidepanel.js | tests/sidepanel.test.js |
| REQ-EXT-EXECUTE-002 | Event-Driven | US-005 | sidepanel/sidepanel.js | tests/sidepanel.test.js |
| REQ-EXT-EXECUTE-003 | Ubiquitous | US-005 | sidepanel/sidepanel.js | tests/sidepanel.test.js |
| REQ-EXT-EXECUTE-004 | Optional | US-005 | sidepanel/sidepanel.js | tests/sidepanel.test.js |
| REQ-EXT-EXECUTE-005 | Ubiquitous | US-005 | editor/runner.js | tests/runner.test.js |
| REQ-EXT-EXECUTE-006 | State-Driven | US-005 | sidepanel/sidepanel.js | tests/sidepanel.test.js |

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

# SPEC-EXT-001: Acceptance Criteria

## HISTORY

| 날짜 | 버전 | 변경 내용 | 작성자 |
|------|------|-----------|--------|
| 2026-04-01 | 1.0.0 | 초기 수용 기준 작성 | zerone |

---

## 1. Module: EXT-EXTRACT (예제 입출력 자동 추출)

### AC-EXT-EXTRACT-001: 표준 예제 구조에서 추출

**REQ-EXT-EXTRACT-001, REQ-EXT-EXTRACT-002**

**Scenario 1: 단일 예제 추출**
```
Given 백준 문제 페이지에 1개의 예제 입출력이 존재한다
When 페이지 로드가 완료된다
Then 1개의 테스트 케이스가 추출된다
And 추출된 테스트 케이스의 input과 output이 페이지의 예제 데이터와 일치한다
```

**Scenario 2: 다중 예제 추출**
```
Given 백준 문제 페이지에 3개의 예제 입출력이 존재한다
When 페이지 로드가 완료된다
Then 3개의 테스트 케이스가 순서대로 추출된다
And 각 테스트 케이스의 id가 1, 2, 3으로 할당된다
And 모든 예제의 입출력 데이터가 누락 없이 추출된다
```

### AC-EXT-EXTRACT-002: Fallback 선택자 전략

**REQ-EXT-EXTRACT-003**

**Scenario 1: 기본 선택자 성공**
```
Given 백준 문제 페이지에 sampledata 클래스 요소가 존재한다
When 예제 추출이 실행된다
Then 기본 선택자(#problem-body .sampledata)로 예제가 추출된다
And 대체 선택자는 시도되지 않는다
```

**Scenario 2: 기본 선택자 실패 후 대체 선택자 성공**
```
Given 백준 문제 페이지의 DOM 구조가 변경되어 sampledata 클래스가 존재하지 않는다
And pre[id^="sample-input-"] 패턴의 요소가 존재한다
When 예제 추출이 실행된다
Then 대체 선택자로 예제가 성공적으로 추출된다
```

### AC-EXT-EXTRACT-003: 추출 실패 처리

**REQ-EXT-EXTRACT-004**

**Scenario 1: 예제가 없는 페이지**
```
Given 현재 페이지가 백준 문제 URL 패턴이지만 예제 데이터가 없다
When 예제 추출이 실행된다
Then JavaScript 에러가 발생하지 않는다
And 사이드 패널에 수동 입력 안내 메시지가 표시된다
```

### AC-EXT-EXTRACT-004: 특수문자 및 공백 보존

**REQ-EXT-EXTRACT-005**

**Scenario 1: 빈 줄이 포함된 입력**
```
Given 예제 입력에 연속된 빈 줄이 포함되어 있다 ("line1\n\n\nline2")
When 예제 추출이 실행된다
Then 추출된 input 데이터의 빈 줄이 그대로 보존된다
```

**Scenario 2: 유니코드 문자 포함**
```
Given 예제 데이터에 한글, 이모지, 특수기호가 포함되어 있다
When 예제 추출이 실행된다
Then 모든 유니코드 문자가 손상 없이 추출된다
```

**Scenario 3: 매우 긴 입출력**
```
Given 예제 입력이 10,000자 이상이다
When 예제 추출이 실행된다
Then 전체 데이터가 잘림 없이 추출된다
```

### AC-EXT-EXTRACT-005: 추출 성능

**REQ-EXT-EXTRACT-006**

**Scenario 1: 추출 시간 측정**
```
Given 백준 문제 페이지가 로드되었다
When Content Script가 실행된다 (document_idle 시점)
Then 예제 데이터 추출이 2초 이내에 완료된다
```

---

## 2. Module: EXT-UI (사이드 패널 IDE UI)

### AC-EXT-UI-001: 사이드 패널 열기

**REQ-EXT-UI-001**

**Scenario 1: 아이콘 클릭으로 패널 열기**
```
Given 백준 문제 페이지가 열려 있다
When 사용자가 확장 프로그램 아이콘을 클릭한다
Then 사이드 패널이 브라우저 우측에 열린다
And 1초 이내에 UI가 렌더링된다
And 에디터, 실행 버튼, 테스트 케이스 영역이 모두 표시된다
```

**Scenario 2: 비백준 페이지에서 아이콘 클릭**
```
Given 현재 탭이 백준 문제 페이지가 아니다
When 사용자가 확장 프로그램 아이콘을 클릭한다
Then 사이드 패널이 열린다
And 추출된 예제가 없음을 나타내는 안내 메시지가 표시된다
```

### AC-EXT-UI-002: 패널 레이아웃

**REQ-EXT-UI-002**

**Scenario 1: 3개 영역 표시**
```
Given 사이드 패널이 열려 있다
When 패널이 렌더링된다
Then 상단에 코드 에디터 영역이 표시된다
And 중간에 실행 제어 영역(Run 버튼)이 표시된다
And 하단에 테스트 케이스 영역이 표시된다
```

### AC-EXT-UI-003: 반응형 너비

**REQ-EXT-UI-003**

**Scenario 1: 최소 너비에서 동작**
```
Given 사이드 패널 너비가 300px로 조절되었다
When 사용자가 패널을 사용한다
Then 모든 UI 요소가 겹치지 않고 표시된다
And 코드 에디터가 정상적으로 동작한다
And Run 버튼이 클릭 가능하다
```

### AC-EXT-UI-004: 빈 상태 안내

**REQ-EXT-UI-004**

**Scenario 1: 추출된 예제 없이 패널 열기**
```
Given 추출된 예제 데이터가 없다
When 사이드 패널이 열린다
Then 테스트 케이스 영역에 안내 메시지가 표시된다
And [+ 테스트 케이스 추가] 버튼이 표시된다
```

### AC-EXT-UI-005: 로딩 상태 표시

**REQ-EXT-UI-005**

**Scenario 1: 실행 중 상태 전환**
```
Given 사용자가 코드를 작성했다
When Run 버튼을 클릭한다
Then Run 버튼이 비활성화된다
And 버튼 텍스트가 "실행 중..."으로 변경된다
```

**Scenario 2: 실행 완료 후 상태 복원**
```
Given 코드가 실행 중이다
When 실행이 완료된다
Then Run 버튼이 다시 활성화된다
And 버튼 텍스트가 "Run"으로 복원된다
And 실행 결과가 표시된다
```

---

## 3. Module: EXT-RUNNER (JavaScript 코드 실행)

### AC-EXT-RUNNER-001: 정상 코드 실행

**REQ-EXT-RUNNER-001, REQ-EXT-RUNNER-002**

**Scenario 1: console.log 출력 캡처**
```
Given 에디터에 "console.log('hello')" 코드가 작성되어 있다
When 코드가 실행된다
Then stdout에 "hello\n"이 포함된다
And success가 true이다
```

**Scenario 2: 다중 console.log 출력 병합**
```
Given 에디터에 "console.log('a'); console.log('b');" 코드가 작성되어 있다
When 코드가 실행된다
Then stdout에 "a\nb\n"이 포함된다
```

**Scenario 3: 반환값이 있는 함수 실행**
```
Given 에디터에 "function solution(input) { return input.split('\\n').length; } console.log(solution('a\\nb\\nc'));" 코드가 작성되어 있다
When 코드가 실행된다
Then stdout에 "3"이 포함된다
```

### AC-EXT-RUNNER-002: 표준 입력 전달

**REQ-EXT-RUNNER-003**

**Scenario 1: 입력 데이터를 코드에서 읽기**
```
Given 테스트 케이스의 input이 "5\n1 2 3 4 5"이다
And 에디터에 입력을 읽는 코드가 작성되어 있다
When 코드가 실행된다
Then 코드에서 input 데이터 "5\n1 2 3 4 5"를 읽을 수 있다
And 올바른 결과를 출력한다
```

### AC-EXT-RUNNER-003: 타임아웃 처리

**REQ-EXT-RUNNER-004**

**Scenario 1: 무한 루프 타임아웃**
```
Given 에디터에 "while(true) {}" 코드가 작성되어 있다
When 코드가 실행된다
Then 5초 후 실행이 강제로 중단된다
And timedOut이 true이다
And 타임아웃 에러 메시지가 표시된다
```

**Scenario 2: 정상 완료 코드**
```
Given 에디터에 "console.log('done')" 코드가 작성되어 있다
When 코드가 실행된다
Then 5초 이내에 실행이 완료된다
And timedOut이 false이다
```

### AC-EXT-RUNNER-004: 런타임 에러 캡처

**REQ-EXT-RUNNER-005**

**Scenario 1: ReferenceError 처리**
```
Given 에디터에 "console.log(undefinedVariable)" 코드가 작성되어 있다
When 코드가 실행된다
Then success가 false이다
And error 필드에 ReferenceError 정보가 포함된다
And 실행 엔진이 중단되지 않고 다음 실행이 가능하다
```

**Scenario 2: TypeError 처리**
```
Given 에디터에 "null.toString()" 코드가 작성되어 있다
When 코드가 실행된다
Then success가 false이다
And error 필드에 TypeError 정보가 포함된다
```

**Scenario 3: SyntaxError 처리**
```
Given 에디터에 "function {" 코드가 작성되어 있다 (잘못된 문법)
When 코드가 실행된다
Then success가 false이다
And error 필드에 SyntaxError 정보가 포함된다
```

### AC-EXT-RUNNER-005: 보안 격리

**REQ-EXT-RUNNER-006**

**Scenario 1: Chrome API 접근 차단**
```
Given 에디터에 "chrome.storage.local.get('key')" 코드가 작성되어 있다
When 코드가 실행된다
Then chrome 객체에 접근할 수 없어 에러가 발생한다
And 실행 엔진이 중단되지 않는다
```

**Scenario 2: 네트워크 요청 차단**
```
Given 에디터에 "fetch('https://example.com')" 코드가 작성되어 있다
When 코드가 실행된다
Then fetch 함수에 접근할 수 없어 에러가 발생한다
```

**Scenario 3: Worker 생성 차단**
```
Given 에디터에 "new Worker('worker.js')" 코드가 작성되어 있다
When 코드가 실행된다
Then Worker 생성자에 접근할 수 없어 에러가 발생한다
```

### AC-EXT-RUNNER-006: 빈 코드 방지

**REQ-EXT-RUNNER-008**

**Scenario 1: 빈 코드 실행 시도**
```
Given 에디터에 아무런 코드가 작성되어 있지 않다
When 사용자가 Run 버튼을 클릭한다
Then 코드가 실행되지 않는다
And "실행할 코드가 없습니다." 메시지가 표시된다
```

**Scenario 2: 공백만 있는 코드**
```
Given 에디터에 공백과 줄바꿈만 있다
When 사용자가 Run 버튼을 클릭한다
Then 코드가 실행되지 않는다
And "실행할 코드가 없습니다." 메시지가 표시된다
```

---

## 4. Module: EXT-TESTCASE (테스트 케이스 관리)

### AC-EXT-TESTCASE-001: 자동 추출 테스트 케이스 로드

**REQ-EXT-TESTCASE-001**

**Scenario 1: 추출 결과 자동 로드**
```
Given Content Script에서 2개의 예제 데이터가 추출되었다
When 데이터가 Service Worker를 거쳐 Side Panel에 전달된다
Then 2개의 테스트 케이스가 UI에 표시된다
And 각 테스트 케이스에 입력과 기대 출력이 표시된다
```

### AC-EXT-TESTCASE-002: 커스텀 테스트 케이스 추가

**REQ-EXT-TESTCASE-002**

**Scenario 1: 새 테스트 케이스 추가**
```
Given 사이드 패널에 2개의 테스트 케이스가 표시되어 있다
When 사용자가 [+ 테스트 케이스 추가] 버튼을 클릭한다
Then 목록 끝에 빈 입력/기대 출력 필드를 가진 새 테스트 케이스가 추가된다
And 새 테스트 케이스의 id는 3이다
```

**Scenario 2: 커스텀 테스트 케이스 편집**
```
Given 빈 커스텀 테스트 케이스가 추가되었다
When 사용자가 입력 필드에 "10"을 입력하고 기대 출력에 "20"을 입력한다
Then 테스트 케이스의 input이 "10"으로 저장된다
And 테스트 케이스의 expectedOutput이 "20"으로 저장된다
```

### AC-EXT-TESTCASE-003: 테스트 케이스 삭제

**REQ-EXT-TESTCASE-003**

**Scenario 1: 테스트 케이스 삭제**
```
Given 사이드 패널에 3개의 테스트 케이스가 있다
When 사용자가 두 번째 테스트 케이스의 삭제 버튼을 클릭한다
Then 두 번째 테스트 케이스가 목록에서 제거된다
And 나머지 2개의 테스트 케이스가 정상 표시된다
```

**Scenario 2: 마지막 테스트 케이스 삭제**
```
Given 사이드 패널에 1개의 테스트 케이스가 있다
When 사용자가 삭제 버튼을 클릭한다
Then 테스트 케이스가 제거된다
And 빈 상태 안내 메시지가 표시된다
```

### AC-EXT-TESTCASE-004: 테스트 케이스 수정

**REQ-EXT-TESTCASE-004**

**Scenario 1: 기존 테스트 케이스 편집**
```
Given 추출된 예제 기반 테스트 케이스의 입력이 "5"이다
When 사용자가 입력 필드를 클릭하여 "10"으로 수정한다
Then 테스트 케이스의 input이 "10"으로 업데이트된다
```

### AC-EXT-TESTCASE-005: 최대 개수 제한

**REQ-EXT-TESTCASE-005**

**Scenario 1: 최대 20개 제한**
```
Given 사이드 패널에 20개의 테스트 케이스가 있다
When 사용자가 [+ 테스트 케이스 추가] 버튼을 클릭한다
Then 새 테스트 케이스가 추가되지 않는다
And "테스트 케이스는 최대 20개까지 추가할 수 있습니다." 메시지가 표시된다
```

---

## 5. Module: EXT-EXECUTE (빠른 재실행 및 통과/실패 비교)

### AC-EXT-EXECUTE-001: Run 버튼 전체 실행

**REQ-EXT-EXECUTE-001**

**Scenario 1: 모든 테스트 케이스 일괄 실행**
```
Given 에디터에 코드가 작성되어 있다
And 3개의 테스트 케이스가 존재한다
When 사용자가 Run 버튼을 클릭한다
Then 3개의 테스트 케이스가 순차적으로 실행된다
And 각 테스트 케이스의 결과가 개별적으로 표시된다
```

### AC-EXT-EXECUTE-002: 단축키 실행

**REQ-EXT-EXECUTE-002**

**Scenario 1: Ctrl+Enter 단축키**
```
Given 에디터에 포커스가 있다
When 사용자가 Ctrl+Enter를 입력한다 (또는 macOS에서 Cmd+Enter)
Then Run 버튼 클릭과 동일하게 코드가 실행된다
```

**Scenario 2: 에디터 외부에서 단축키 무시**
```
Given 에디터에 포커스가 없다
When 사용자가 Ctrl+Enter를 입력한다
Then 코드가 실행되지 않는다
```

### AC-EXT-EXECUTE-003: 이전 결과 대체

**REQ-EXT-EXECUTE-003**

**Scenario 1: 결과 덮어쓰기**
```
Given 첫 번째 실행 결과가 표시되어 있다 (stdout: "5")
When 사용자가 코드를 수정하고 재실행한다
Then 이전 결과가 완전히 대체된다
And 새로운 결과만 표시된다
```

### AC-EXT-EXECUTE-004: 통과/실패 비교

**REQ-EXT-EXECUTE-004**

**Scenario 1: 기대 출력과 일치 (PASS)**
```
Given 테스트 케이스의 기대 출력이 "15"이다
When 코드를 실행한 결과 stdout이 "15\n"이다
Then 비교 결과가 PASS로 표시된다
And 녹색 배경과 "통과" 텍스트가 표시된다
```

**Scenario 2: 기대 출력과 불일치 (FAIL)**
```
Given 테스트 케이스의 기대 출력이 "15"이다
When 코드를 실행한 결과 stdout이 "10"이다
Then 비교 결과가 FAIL로 표시된다
And 적색 배경과 "실패" 텍스트가 표시된다
And 기대 출력과 실제 출력의 차이가 하이라이트된다
```

**Scenario 3: 기대 출력이 없는 테스트 케이스**
```
Given 테스트 케이스에 기대 출력이 비어 있다
When 코드를 실행한다
Then PASS/FAIL 비교가 수행되지 않는다
And stdout 결과만 표시된다
```

**Scenario 4: 공백 차이 처리**
```
Given 기대 출력이 "15"이고 실제 출력이 "15\n"이다
When 비교가 수행된다
Then trailing newline은 무시하고 PASS로 판정한다
```

### AC-EXT-EXECUTE-005: 실행 시간 표시

**REQ-EXT-EXECUTE-005**

**Scenario 1: 실행 시간 표시**
```
Given 코드가 정상 실행되었다
When 결과가 표시된다
Then 실행 시간이 "12ms" 형식으로 표시된다
And 실행 시간이 0 이상의 정수(ms)이다
```

### AC-EXT-EXECUTE-006: 실행 중 코드 수정

**REQ-EXT-EXECUTE-006**

**Scenario 1: 실행 중 에디터 수정**
```
Given 코드가 실행 중이다 (아직 결과가 반환되지 않음)
When 사용자가 에디터에서 코드를 수정한다
Then 에디터가 수정 가능한 상태로 유지된다
And 현재 실행에는 수정 사항이 반영되지 않는다
```

---

## 6. Performance Acceptance Criteria

### AC-PERF-001: 사이드 패널 초기 렌더링

```
Given 확장 프로그램이 설치되어 있다
When 사용자가 아이콘을 클릭하여 사이드 패널을 연다
Then 1초 이내에 모든 UI 요소가 렌더링된다
```

### AC-PERF-002: 코드 실행 응답

```
Given 에디터에 간단한 코드("console.log('hello')")가 작성되어 있다
When Run 버튼을 클릭한다
Then 3초 이내에 결과가 화면에 표시된다
```

### AC-PERF-003: 예제 추출 속도

```
Given 백준 문제 페이지가 완전히 로드되었다
When Content Script가 실행된다
Then 2초 이내에 예제 데이터 추출이 완료된다
```

### AC-PERF-004: 확장 프로그램 리소스 크기

```
Given 확장 프로그램이 빌드되었다
When 파일 크기를 측정한다
Then CSS 파일이 5KB 이하이다
And JS 파일 총합이 30KB 이하이다 (압축 전)
```

---

## 7. Security Acceptance Criteria

### AC-SEC-001: CSP 준수

```
Given 확장 프로그램이 Chrome에 로드되었다
When manifest.json의 CSP 정책을 확인한다
Then 인라인 스크립트가 허용되지 않는다
And 외부 스크립트 로딩이 허용되지 않는다
```

### AC-SEC-002: 최소 권한

```
Given manifest.json이 작성되었다
When 권한을 확인한다
Then permissions에 activeTab, sidePanel, storage, scripting만 포함된다
And host_permissions가 https://www.acmicpc.net/*로 제한된다
```

### AC-SEC-003: 코드 실행 격리

```
Given 샌드박스 실행 환경이 구성되었다
When 사용자 코드가 실행된다
Then chrome 전역 객체에 접근할 수 없다
And fetch/XHR 네트워크 요청을 보낼 수 없다
And WebSocket 연결을 생성할 수 없다
And Worker를 생성할 수 없다
```

### AC-SEC-004: 외부 데이터 전송 금지

```
Given 확장 프로그램이 동작 중이다
When 네트워크 트래픽을 모니터링한다
Then 사용자 코드나 테스트 데이터가 외부 서버로 전송되지 않는다
```

---

## 8. Compatibility Acceptance Criteria

### AC-COMPAT-001: Chrome 버전 호환성

```
Given Chrome 114 이상의 브라우저가 설치되어 있다
When 확장 프로그램을 로드한다
Then 모든 기능이 정상 동작한다
```

### AC-COMPAT-002: 대상 웹사이트 한정

```
Given 현재 탭이 https://www.acmicpc.net/problem/* 패턴이 아니다
When 확장 프로그램이 로드된다
Then Content Script가 실행되지 않는다
And 사이드 패널은 열리지만 예제 데이터가 추출되지 않는다
```

---

## 9. Edge Case Scenarios

### EC-001: 매우 긴 코드 실행

```
Given 에디터에 50,000자 이상의 JavaScript 코드가 작성되어 있다
When Run 버튼을 클릭한다
Then 코드가 정상적으로 실행되거나 타임아웃 처리된다
And 브라우저가 응답 불가 상태가 되지 않는다
```

### EC-002: 매우 긴 표준 입력

```
Given 테스트 케이스의 입력이 100,000자 이상이다
When 코드를 실행한다
Then 입력 데이터가 정상적으로 코드에 전달된다
```

### EC-003: 재귀 깊이 초과

```
Given 에디터에 "function f() { return f(); } f();" 코드가 작성되어 있다
When 코드가 실행된다
Then RangeError/StackOverflow 에러가 캡처된다
And 실행 엔진이 중단되지 않는다
```

### EC-004: 동시에 여러 문제 페이지 열기

```
Given 2개의 백준 문제 탭이 열려 있다
When 각 탭에서 예제 추출이 실행된다
Then 각 탭의 예제 데이터가 독립적으로 추출된다
And 사이드 패널은 현재 활성 탭의 데이터를 표시한다
```

### EC-005: 빠른 연속 실행

```
Given 코드가 실행 중이다
When 사용자가 Run 버튼을 연속으로 빠르게 클릭한다
Then 첫 번째 실행이 완료될 때까지 추가 실행이 무시된다
또는 첫 번째 실행이 취소되고 마지막 실행만 처리된다
```

### EC-006: UTF-8 BOM 포함 입력

```
Given 테스트 케이스의 입력에 UTF-8 BOM 문자가 포함되어 있다
When 코드를 실행한다
Then BOM 문자가 정상적으로 처리된다
```

---

## 10. Definition of Done

본 SPEC의 구현이 완료되었다고 판단하기 위한 기준이다.

### 필수 기준 (모두 충족 필요)

- [ ] spec.md에 정의된 모든 P0 요구사항이 구현됨
- [ ] 모든 단위 테스트가 통과함 (extractor.test.js, runner.test.js, content.test.js)
- [ ] 보안 수용 기준 AC-SEC-001 ~ AC-SEC-004가 모두 충족됨
- [ ] 성능 수용 기준 AC-PERF-001 ~ AC-PERF-003이 모두 충족됨
- [ ] Chrome 확장 프로그램으로 수동 로드 후 정상 동작 확인
- [ ] 최소 3개 이상의 백준 문제 페이지에서 예제 추출 동작 확인
- [ ] 코드 실행 및 결과 표시가 정상 동작함
- [ ] 테스트 케이스 추가/수정/삭제가 정상 동작함

### 선택 기준 (P1)

- [ ] REQ-EXT-EXECUTE-004 (통과/실패 비교) 기능 구현됨
- [ ] AC-EXT-EXECUTE-004 시나리오가 모두 통과함

### 품질 기준

- [ ] 테스트 커버리지 85% 이상
- [ ] ESLint/Prettier 경고 0건
- [ ] manifest.json 권한 최소화 검증 완료

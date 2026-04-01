---
id: SPEC-EXT-003
version: "1.0.0"
status: draft
created: 2026-04-02
updated: 2026-04-02
author: zerone
priority: high
issue_number: 0
lifecycle: spec-first
---

# SPEC-EXT-003: CodeMirror 6 에디터 및 가상 파일 시스템 통합

## HISTORY

| 날짜       | 버전  | 변경 내용                     | 작성자  |
|-----------|-------|-------------------------------|--------|
| 2026-04-02 | 1.0.0 | 초기 SPEC 작성                 | zerone |

---

## 1. Overview

### 1.1 목적

zeroBOJ의 MVP(SPEC-EXT-001)에서 구현된 textarea 기반 에디터를 CodeMirror 6 기반 고급 코드 에디터로 교체하고, 가상 파일 시스템(Virtual File System)과 파일 트리 UI를 도입한다. 또한 백준 문제 풀이에서 널리 사용되는 Node.js 스타일의 `fs.readFileSync('/dev/stdin')` 입력 방식을 샌드박스 환경에서 지원하도록 fs 모듈 모킹을 구현한다.

### 1.2 범위

본 SPEC은 다음 5개 기능 모듈의 요구사항을 정의한다.

| 기능 모듈               | 우선순위 | 설명                                          |
|------------------------|---------|-----------------------------------------------|
| CodeMirror 6 에디터 통합 | P0      | textarea를 CodeMirror 6로 교체                 |
| 가상 파일 시스템         | P0      | Chrome Storage 기반 가상 파일 시스템            |
| 파일 트리 UI             | P1      | 사이드 패널 내 파일 트리 컴포넌트               |
| /dev/stdin 시뮬레이션    | P0      | 샌드박스 내 fs 모듈 모킹                        |
| 멀티 파일 편집 통합      | P1      | 다중 파일 탭 편집 및 실행 통합                  |

### 1.3 참조 문서

- `.moai/specs/SPEC-EXT-001/spec.md` - MVP 기능 요구사항 (기존 인터페이스 정의)
- `.moai/specs/SPEC-EXT-003/research.md` - 기술 조사 및 아키텍처 분석
- `.moai/project/product.md` - 제품 정의 (Phase 4: CodeMirror 에디터)
- `.moai/project/tech.md` - 기술 스택 (향후 검토 의존성)
- `.moai/project/structure.md` - 프로젝트 구조

### 1.4 용어 정의

| 용어              | 정의                                                    |
|-------------------|--------------------------------------------------------|
| CodeMirror 6      | 경량 확장형 코드 에디터 라이브러리 (tree-shaking 지원)   |
| Virtual FS        | 브라우저 메모리 및 Chrome Storage에 구현된 가상 파일 시스템 |
| File Tree         | 가상 파일 시스템의 디렉토리 구조를 시각적으로 표현하는 UI |
| /dev/stdin        | Node.js 환경에서 표준 입력을 읽는 경로                   |
| fs 모듈 모킹      | 샌드박스 내에서 Node.js fs API를 흉내내는 구현           |
| esbuild           | CodeMirror 6 번들링을 위한 JavaScript 빌드 도구          |
| Tab               | 멀티 파일 편집 시 개별 파일의 편집 영역 (브라우저 탭이 아님) |

---

## 2. Functional Requirements

### 2.1 Module: EXT-CM6 (CodeMirror 6 에디터 통합)

> 구현 파일: `editor/editor.js`, `build.js`, `manifest.json`
> 기존 인터페이스: `Editor` class (`getCode()`, `setCode()`, `onCodeChange()`, `focus()`, `destroy()`)

#### REQ-EXT-CM6-001: CodeMirror 6 에디터 마운트 (Event-Driven)

**When** 사이드 패널이 초기화되면, **시스템은** 기존 textarea 대신 CodeMirror 6 `EditorView`를 `.editor-area` 컨테이너에 마운트해야 한다. 초기 마운트 시 `basicSetup` 확장과 `@codemirror/lang-javascript` 구문 강조를 적용한다.

#### REQ-EXT-CM6-002: 기존 Editor 인터페이스 호환 (Ubiquitous)

시스템은 **항상** 기존 `Editor` 클래스의 퍼블릭 인터페이스를 유지해야 한다. `getCode()`, `setCode(code)`, `onCodeChange(callback)`, `focus()`, `destroy()` 메서드가 CodeMirror 6 `EditorView` 내부 구현으로 동일하게 동작해야 한다.

인터페이스 매핑:
- `getCode()` -> `editorView.state.doc.toString()`
- `setCode(code)` -> `editorView.dispatch({ changes: { from: 0, to: editorView.state.doc.length, insert: code } })`
- `onCodeChange(cb)` -> `EditorView.updateListener` 확장 등록
- `focus()` -> `editorView.focus()`
- `destroy()` -> `editorView.destroy()`

#### REQ-EXT-CM6-003: 구문 강조 및 줄 번호 표시 (Ubiquitous)

시스템은 **항상** JavaScript 코드에 대한 구문 강조(syntax highlighting)와 줄 번호 표시를 제공해야 한다. CodeMirror 6의 `@codemirror/lang-javascript` 패키지와 `basicSetup`에 포함된 `lineNumbers` 확장을 사용한다.

#### REQ-EXT-CM6-004: 들여쓰기 및 편집 기능 (Ubiquitous)

시스템은 **항상** 다음 편집 기능을 제공해야 한다:
- 탭 키 입력 시 2칸 스페이스 들여쓰기 (`tabSize: 2`, `indentUnit: "  "`)
- 자동 들여쓰기 (`indentOnInput`)
- 괄호 자동 닫기 (`closeBrackets`)
- 매칭 괄호 하이라이트 (`bracketMatching`)
- 기본 키바인딩 (`@codemirror/commands`의 `defaultKeymap`, `indentWithTab`)

#### REQ-EXT-CM6-005: 에디터 테마 스타일링 (State-Driven)

**While** 사이드 패널이 표시되는 동안, **시스템은** 에디터가 사이드 패널 너비에 맞게 100% 너비로 렌더링하고, 최소 높이 200px을 유지해야 한다. CodeMirror 6의 기본 테마를 사용하되 CSS 변수를 통해 폰트 패밀리(`var(--font-mono)`)와 폰트 크기(13px)를 프로젝트 기존 스타일과 통일한다.

#### REQ-EXT-CM6-006: 단축키 호환성 유지 (Event-Driven)

**When** 사용자가 에디터에서 `Ctrl+Enter` 또는 `Cmd+Enter`를 입력하면, **시스템은** 코드 실행이 트리거되어야 한다. CodeMirror 6의 키맵에 `Ctrl-Enter` / `Cmd-Enter` 바인딩을 등록하여 기존 단축키 동작을 보존한다.

#### REQ-EXT-CM6-007: 빌드 시스템 설정 (Ubiquitous)

시스템은 **항상** esbuild를 사용하여 CodeMirror 6 패키지를 단일 번들로 묶어야 한다. 번들 결과물은 `dist/editor-bundle.js`로 출력되며, tree-shaking을 통해 필요한 모듈만 포함하여 번들 크기를 최소화한다. 목표 번들 크기는 200KB(압축 전) 이하이다.

#### REQ-EXT-CM6-008: Manifest V3 번들 참조 (Event-Driven)

**When** 확장 프로그램이 로드되면, **시스템은** `sidepanel.html`에서 번들된 `dist/editor-bundle.js`를 참조하여 CodeMirror 6 에디터를 로드해야 한다. `manifest.json`의 `web_accessible_resources`에 필요한 리소스를 포함한다.

---

### 2.2 Module: EXT-VFS (가상 파일 시스템)

> 구현 파일: `shared/filesystem.js`, `shared/storage.js` (확장)

#### REQ-EXT-VFS-001: 가상 파일 시스템 초기화 (Event-Driven)

**When** 사이드 패널이 열리면, **시스템은** 문제 ID 기반의 가상 파일 시스템을 초기화해야 한다. 각 문제 ID에 대해 독립적인 파일 시스템 인스턴스가 생성된다.

기본 파일 구조:
```
/
  main.js          // 메인 솔루션 파일
  input.txt        // 현재 테스트 케이스 입력
```

#### REQ-EXT-VFS-002: 파일 CRUD 연산 (Ubiquitous)

시스템은 **항상** 다음 파일 연산을 지원해야 한다:

- `readFile(path)` - 파일 내용 읽기
- `writeFile(path, content)` - 파일 생성 또는 내용 덮어쓰기
- `deleteFile(path)` - 파일 삭제
- `listDir(path)` - 디렉토리 내 파일/폴더 목록 조회
- `exists(path)` - 파일/디렉토리 존재 여부 확인
- `mkdir(path)` - 디렉토리 생성
- `stat(path)` - 파일 메타데이터(크기, 수정 시간) 조회

#### REQ-EXT-VFS-003: Chrome Storage 영속화 (Event-Driven)

**When** 파일 내용이 변경되면, **시스템은** 변경 사항을 `chrome.storage.local`에 저장해야 한다. 스토리지 키 형식은 `vfs_{problemId}`이며, 값은 직렬화된 파일 트리 JSON이다.

저장 데이터 구조:
```javascript
{
  "vfs_1000": {
    "files": {
      "/main.js": { "content": "...", "updatedAt": "2026-04-02T00:00:00Z" },
      "/input.txt": { "content": "5\n1 2 3 4 5", "updatedAt": "2026-04-02T00:00:00Z" }
    },
    "tree": {
      "name": "/",
      "type": "directory",
      "children": [
        { "name": "main.js", "type": "file" },
        { "name": "input.txt", "type": "file" }
      ]
    }
  }
}
```

#### REQ-EXT-VFS-004: 파일 크기 제한 (Unwanted Behavior)

**If** 단일 파일 크기가 1MB를 초과하는 경우, **시스템은** 파일 쓰기를 거부하고 "파일 크기가 1MB를 초과할 수 없습니다." 에러를 반환해야 한다. 전체 가상 파일 시스템 크기는 5MB를 초과할 수 없다.

#### REQ-EXT-VFS-005: 경로 순회 공격 방지 (Unwanted Behavior)

**If** 파일 경로에 `..` 또는 null byte가 포함된 경우, **시스템은** 해당 연산을 거부하고 보안 에러를 반환해야 한다. 모든 경로는 절대 경로로 정규화된 후 연산이 수행된다.

#### REQ-EXT-VFS-006: 문제 전환 시 파일 시스템 전환 (Event-Driven)

**When** 사용자가 다른 백준 문제 페이지로 이동하면, **시스템은** 현재 파일 시스템 상태를 저장하고 새 문제 ID에 해당하는 파일 시스템을 로드해야 한다. 해당 문제의 파일 시스템이 없으면 기본 구조로 초기화한다.

---

### 2.3 Module: EXT-FTREE (파일 트리 UI)

> 구현 파일: `shared/file-tree.js`, `sidepanel/sidepanel.html`, `sidepanel/sidepanel.css`

#### REQ-EXT-FTREE-001: 파일 트리 컴포넌트 렌더링 (Event-Driven)

**When** 가상 파일 시스템이 초기화되면, **시스템은** 사이드 패널의 에디터 영역 상단에 파일 트리 컴포넌트를 렌더링해야 한다. 파일 트리는 트리 구조로 파일과 디렉토리를 표시하며, 현재 활성 파일을 하이라이트한다.

#### REQ-EXT-FTREE-002: 파일 선택 및 편집 (Event-Driven)

**When** 사용자가 파일 트리에서 파일을 클릭하면, **시스템은** 해당 파일의 내용을 CodeMirror 에디터에 로드해야 한다. 이전에 편집 중이던 파일의 내용은 자동으로 저장된다.

#### REQ-EXT-FTREE-003: 파일 생성 (Event-Driven)

**When** 사용자가 파일 트리에서 [+ 새 파일] 버튼을 클릭하면, **시스템은** 파일 이름 입력 대화상자를 표시하고, 이름 입력 후 새 빈 파일을 생성하여 파일 트리에 추가해야 한다.

#### REQ-EXT-FTREE-004: 파일 삭제 (Event-Driven)

**When** 사용자가 파일 트리에서 파일의 삭제 버튼을 클릭하면, **시스템은** 확인 프롬프트 없이 파일을 즉시 삭제해야 한다. 단, `main.js` 파일은 삭제할 수 없다.

#### REQ-EXT-FTREE-005: main.js 삭제 방지 (Unwanted Behavior)

**If** 사용자가 `main.js` 파일을 삭제하려고 하면, **시스템은** 삭제를 거부하고 "메인 파일은 삭제할 수 없습니다." 메시지를 표시해야 한다.

#### REQ-EXT-FTREE-006: 사이드 패널 레이아웃 조정 (State-Driven)

**While** 파일 트리가 표시되는 동안, **시스템은** 사이드 패널 레이아웃을 파일 트리(상단, 높이 자동 조절) + 에디터(중간, flex-grow) + 테스트 케이스(하단)의 3단 구조로 유지해야 한다. 파일 트리 영역은 접기/펼치기 토글이 가능하다.

---

### 2.4 Module: EXT-STDIN (/dev/stdin 시뮬레이션)

> 구현 파일: `editor/sandbox.html`, `editor/runner.js`

#### REQ-EXT-STDIN-001: fs 모듈 모킹 (Ubiquitous)

시스템은 **항상** 샌드박스 환경에서 Node.js `fs` 모듈의 `readFileSync` 함수를 모킹하여 제공해야 한다. 사용자 코드에서 `require('fs').readFileSync('/dev/stdin', 'utf-8')` 또는 `require('fs').readFileSync(0, 'utf-8')` 호출 시 테스트 케이스의 입력 데이터를 반환한다.

모킹 지원 API:
- `require('fs').readFileSync('/dev/stdin', 'utf-8')` - 테스트 케이스 입력 반환
- `require('fs').readFileSync(0, 'utf-8')` - 파일 디스크립터 0 (stdin) 입력 반환
- `require('fs').readFileSync('./input.txt')` - 가상 파일 시스템의 `/input.txt` 내용 반환
- `require('fs').readFileSync(path)` - 가상 파일 시스템의 임의 파일 경로 지원

#### REQ-EXT-STDIN-002: 기존 input 글로벌 변수 호환 (State-Driven)

**While** fs 모듈 모킹이 활성화된 상태에서도, **시스템은** 기존 MVP에서 사용하던 글로벌 `input` 변수 방식을 계속 지원해야 한다. 사용자가 `fs.readFileSync`를 사용하지 않고 `input` 변수를 직접 참조하는 코드도 정상 동작한다.

#### REQ-EXT-STDIN-003: require 함수 모킹 (Ubiquitous)

시스템은 **항상** 샌드박스 환경에서 `require('fs')` 호출 시 fs 모킹 객체를 반환해야 한다. `require`는 fs 모듈에 대해서만 동작하며, 다른 모듈(`require('http')` 등) 호출 시에는 `Error: Module 'http' is not supported in sandbox` 에러를 발생시킨다.

#### REQ-EXT-STDIN-004: 가상 파일 시스템과 샌드박스 연동 (Event-Driven)

**When** 코드가 실행될 때, **시스템은** 가상 파일 시스템의 현재 파일 목록과 내용을 postMessage를 통해 샌드박스에 전달해야 한다. 샌드박스 내의 fs 모킹은 전달받은 가상 파일 시스템 데이터를 기반으로 파일 읽기를 수행한다.

postMessage 데이터 형식 확장:
```javascript
{
  id: "unique-id",
  code: "...",
  input: "...",         // 기존 방식 (후환 호환)
  virtualFiles: {       // 새 필드
    "/main.js": "코드 내용",
    "/input.txt": "입력 데이터",
    "/data.txt": "추가 데이터"
  },
  stdinContent: "..."   // /dev/stdin으로 제공할 명시적 입력
}
```

#### REQ-EXT-STDIN-005: 존재하지 않는 파일 접근 처리 (Unwanted Behavior)

**If** 사용자 코드에서 `fs.readFileSync`로 존재하지 않는 파일 경로를 읽으려 하면, **시스템은** `Error: ENOENT: no such file or directory, '{path}'` 에러를 발생시켜야 한다. 이 에러는 런타임 에러로 처리되어 테스트 케이스 결과에 표시된다.

---

### 2.5 Module: EXT-MULTI (멀티 파일 편집 통합)

> 구현 파일: `sidepanel/sidepanel.js`, `editor/editor.js`

#### REQ-EXT-MULTI-001: 다중 파일 탭 편집 (Event-Driven)

**When** 사용자가 파일 트리에서 다른 파일을 선택하면, **시스템은** 현재 편집 중인 파일의 변경 사항을 가상 파일 시스템에 저장하고, 선택한 파일의 내용을 에디터에 로드해야 한다. 파일 전환 시 커서 위치와 스크롤 상태는 초기화된다.

#### REQ-EXT-MULTI-002: 파일 저장 상태 표시 (State-Driven)

**While** 파일이 수정된 후 저장되지 않은 상태이면, **시스템은** 파일 트리의 해당 파일 이름 옆에 수정 표시(dot indicator)를 표시해야 한다. 파일 내용이 가상 파일 시스템에 저장되면 수정 표시가 제거된다.

#### REQ-EXT-MULTI-003: 코드 실행 시 다중 파일 병합 (Event-Driven)

**When** 사용자가 Run 버튼을 클릭하면, **시스템은** `main.js` 파일의 내용을 기본 실행 코드로 사용하고, 가상 파일 시스템의 모든 파일을 샌드박스에 전달하여 `require` 모킹을 통해 다른 파일의 접근을 가능하게 해야 한다.

#### REQ-EXT-MULTI-004: 파일 간 의존성 지원 (Ubiquitous)

시스템은 **항상** 사용자 코드 내에서 `require('./utils.js')` 형식의 상대 경로 파일 로드를 지원해야 한다. 샌드박스의 fs 모킹은 가상 파일 시스템에서 해당 경로의 파일을 찾아 내용을 반환한다.

#### REQ-EXT-MULTI-005: 탭 전환 시 자동 저장 (Event-Driven)

**When** 사용자가 실행(Run) 버튼을 클릭하거나 다른 파일로 전환하면, **시스템은** 현재 에디터의 내용을 가상 파일 시스템에 자동 저장해야 한다. 별도의 저장 버튼이나 단축키 없이도 항상 최신 상태가 유지된다.

---

## 3. Non-Functional Requirements

### 3.1 성능 요구사항

#### NFR-EXT-003-PERF-001: 에디터 로딩 성능

CodeMirror 6 번들 로드 후 에디터 초기화는 500ms 이내에 완료되어야 한다.

#### NFR-EXT-003-PERF-002: 번들 크기 제한

CodeMirror 6 번들 크기는 tree-shaking 후 200KB(압축 전)를 초과하지 않아야 한다.

#### NFR-EXT-003-PERF-003: 파일 트리 렌더링

파일 수가 50개 이하인 경우 파일 트리 렌더링은 100ms 이내에 완료되어야 한다.

#### NFR-EXT-003-PERF-004: 스토리지 읽기/쓰기

가상 파일 시스템의 Chrome Storage 읽기/쓰기 연산은 200ms 이내에 완료되어야 한다.

### 3.2 보안 요구사항

#### NFR-EXT-003-SEC-001: 샌드박스 격리 유지

fs 모듈 모킹 추가 후에도 기존 보안 제약(Chrome API 차단, 네트워크 차단, 5초 타임아웃)이 그대로 유지되어야 한다.

#### NFR-EXT-003-SEC-002: 경로 순회 방지

가상 파일 시스템의 모든 경로 연산에 대해 경로 순회 공격(`..`, null byte)을 차단해야 한다.

#### NFR-EXT-003-SEC-003: 실제 파일 시스템 격리

가상 파일 시스템은 실제 파일 시스템에 접근하지 않아야 한다. 모든 파일 연산은 메모리와 Chrome Storage 내에서만 수행된다.

### 3.3 호환성 요구사항

#### NFR-EXT-003-COMPAT-001: 기존 인터페이스 호환

Editor 클래스의 퍼블릭 인터페이스(`getCode()`, `setCode()`, `onCodeChange()`, `focus()`, `destroy()`)는 변경 없이 유지되어야 한다.

#### NFR-EXT-003-COMPAT-002: 기존 테스트 호환

SPEC-EXT-001에서 작성된 기존 97개 테스트가 모두 통과해야 한다. 단, `editor/editor.js` 관련 테스트는 CodeMirror 6 래퍼에 맞게 업데이트될 수 있다.

#### NFR-EXT-003-COMPAT-003: 이전 입력 방식 호환

기존 `input` 글로벌 변수 방식을 사용하는 코드가 fs 모듈 모킹 환경에서도 정상 동작해야 한다.

### 3.4 사용성 요구사항

#### NFR-EXT-003-UX-001: 최소 레이아웃 너비

파일 트리가 표시되는 상태에서도 최소 300px 너비에서 모든 UI가 정상 표시되어야 한다.

#### NFR-EXT-003-UX-002: 파일 트리 접기

파일 트리 영역은 접기/펼치기 토글 버튼을 제공하여 에디터 공간을 확보할 수 있어야 한다.

---

## 4. Technical Constraints

### 4.1 아키텍처 제약

- Chrome Extension Manifest V3 CSP 준수: 인라인 스크립트 불가, 번들된 스크립트만 로드
- esbuild를 통한 CodeMirror 6 번들링 필수 (ES Module 기반 패키지이므로 직접 로드 불가)
- 기존 `Editor` 클래스 인터페이스 유지 (SidePanel과의 결합도 최소화)
- 가상 파일 시스템은 Chrome Storage API만 사용 (IndexedDB, OPFS 불사용)

### 4.2 빌드 시스템 제약

- esbuild로 번들링 시 CodeMirror 6 패키지의 tree-shaking이 활성화되어야 함
- 번들 결과물은 IIFE 또는 ESM 형식으로 Chrome Extension에서 로드 가능해야 함
- 개발 시에는 esbuild watch 모드로 빠른 피드백 루프 제공

### 4.3 샌드박스 제약

- fs 모듈 모킹은 `editor/sandbox.html` 내에 구현
- postMessage로 전달되는 가상 파일 데이터는 JSON 직렬화 가능해야 함
- 파일 내용에 바이너리 데이터는 지원하지 않음 (텍스트만)

### 4.4 데이터 제약

- 가상 파일 시스템 전체 크기: 문제당 5MB 이하
- 단일 파일 크기: 1MB 이하
- 파일 이름: 255자 이하, 영문/숫자/하이픈/언더스코어/점만 허용
- 파일 수: 문제당 최대 20개

---

## 5. Traceability Matrix

| 요구사항 ID             | EARS 유형       | 구현 파일                              | 테스트 파일                    |
|------------------------|----------------|----------------------------------------|-------------------------------|
| REQ-EXT-CM6-001        | Event-Driven   | editor/editor.js                       | tests/editor.test.js          |
| REQ-EXT-CM6-002        | Ubiquitous     | editor/editor.js                       | tests/editor.test.js          |
| REQ-EXT-CM6-003        | Ubiquitous     | editor/editor.js, build.js             | tests/editor.test.js          |
| REQ-EXT-CM6-004        | Ubiquitous     | editor/editor.js                       | tests/editor.test.js          |
| REQ-EXT-CM6-005        | State-Driven   | editor/editor.js, sidepanel.css        | tests/editor.test.js          |
| REQ-EXT-CM6-006        | Event-Driven   | editor/editor.js, sidepanel.js         | tests/editor.test.js          |
| REQ-EXT-CM6-007        | Ubiquitous     | build.js                               | -                             |
| REQ-EXT-CM6-008        | Event-Driven   | manifest.json, sidepanel.html          | -                             |
| REQ-EXT-VFS-001        | Event-Driven   | shared/filesystem.js                   | tests/filesystem.test.js      |
| REQ-EXT-VFS-002        | Ubiquitous     | shared/filesystem.js                   | tests/filesystem.test.js      |
| REQ-EXT-VFS-003        | Event-Driven   | shared/filesystem.js, shared/storage.js| tests/filesystem.test.js      |
| REQ-EXT-VFS-004        | Unwanted       | shared/filesystem.js                   | tests/filesystem.test.js      |
| REQ-EXT-VFS-005        | Unwanted       | shared/filesystem.js                   | tests/filesystem.test.js      |
| REQ-EXT-VFS-006        | Event-Driven   | shared/filesystem.js                   | tests/filesystem.test.js      |
| REQ-EXT-FTREE-001      | Event-Driven   | shared/file-tree.js                    | tests/file-tree.test.js       |
| REQ-EXT-FTREE-002      | Event-Driven   | shared/file-tree.js                    | tests/file-tree.test.js       |
| REQ-EXT-FTREE-003      | Event-Driven   | shared/file-tree.js                    | tests/file-tree.test.js       |
| REQ-EXT-FTREE-004      | Event-Driven   | shared/file-tree.js                    | tests/file-tree.test.js       |
| REQ-EXT-FTREE-005      | Unwanted       | shared/file-tree.js                    | tests/file-tree.test.js       |
| REQ-EXT-FTREE-006      | State-Driven   | sidepanel/sidepanel.css                | tests/file-tree.test.js       |
| REQ-EXT-STDIN-001      | Ubiquitous     | editor/sandbox.html                    | tests/runner.test.js          |
| REQ-EXT-STDIN-002      | State-Driven   | editor/sandbox.html                    | tests/runner.test.js          |
| REQ-EXT-STDIN-003      | Ubiquitous     | editor/sandbox.html                    | tests/runner.test.js          |
| REQ-EXT-STDIN-004      | Event-Driven   | editor/runner.js, editor/sandbox.html  | tests/runner.test.js          |
| REQ-EXT-STDIN-005      | Unwanted       | editor/sandbox.html                    | tests/runner.test.js          |
| REQ-EXT-MULTI-001      | Event-Driven   | sidepanel/sidepanel.js                 | tests/sidepanel.test.js       |
| REQ-EXT-MULTI-002      | State-Driven   | shared/file-tree.js                    | tests/file-tree.test.js       |
| REQ-EXT-MULTI-003      | Event-Driven   | sidepanel/sidepanel.js, editor/runner.js| tests/sidepanel.test.js      |
| REQ-EXT-MULTI-004      | Ubiquitous     | editor/sandbox.html                    | tests/runner.test.js          |
| REQ-EXT-MULTI-005      | Event-Driven   | sidepanel/sidepanel.js                 | tests/sidepanel.test.js       |

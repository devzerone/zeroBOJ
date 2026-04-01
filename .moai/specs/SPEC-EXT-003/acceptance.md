---
id: SPEC-EXT-003
version: "1.0.0"
status: draft
created: 2026-04-02
updated: 2026-04-02
author: zerone
priority: high
---

# SPEC-EXT-003: 수용 기준

## 1. CodeMirror 6 에디터 통합 (EXT-CM6)

### AC-EXT-CM6-001: CodeMirror 6 에디터 마운트

```gherkin
Given 사이드 패널이 열려 있고 .editor-area 컨테이너가 존재한다
When SidePanel.init()이 호출된다
Then CodeMirror 6 EditorView가 .editor-area 내에 마운트된다
And 기존 textarea 요소는 DOM에서 제거된다
And 에디터에 basicSetup 확장이 적용된다
And JavaScript 구문 강조가 활성화된다
```

### AC-EXT-CM6-002: 기존 인터페이스 호환성

```gherkin
Given CodeMirror 6 기반 Editor 인스턴스가 생성되어 있다
When editor.setCode("const x = 1;")를 호출한다
Then editor.getCode()가 "const x = 1;"을 반환한다
When editor.onCodeChange(callback)로 콜백을 등록한다
And editor.setCode("const y = 2;")를 호출한다
Then 등록된 callback이 "const y = 2;"를 인자로 호출된다
When editor.focus()를 호출한다
Then CodeMirror 에디터가 포커스를 받는다
When editor.destroy()를 호출한다
Then CodeMirror EditorView가 정리되고 이벤트 리스너가 제거된다
```

### AC-EXT-CM6-003: 단축키 실행 보존

```gherkin
Given CodeMirror 6 에디터에 JavaScript 코드가 입력되어 있다
And 테스트 케이스가 1개 이상 존재한다
When 사용자가 Ctrl+Enter (Windows) 또는 Cmd+Enter (macOS)를 입력한다
Then 코드 실행이 트리거되어 테스트 케이스가 실행된다
```

### AC-EXT-CM6-004: 번들 빌드 검증

```gherkin
Given package.json에 CodeMirror 6 의존성이 정의되어 있다
When "npm run build"를 실행한다
Then dist/editor-bundle.js 파일이 생성된다
And 번들 크기가 200KB(압축 전) 이하이다
And 번들에 tree-shaking이 적용되어 미사용 모듈이 제외된다
```

---

## 2. 가상 파일 시스템 (EXT-VFS)

### AC-EXT-VFS-001: 파일 CRUD 연산

```gherkin
Given 문제 ID "1000"에 대한 가상 파일 시스템이 초기화되어 있다
When vfs.writeFile("/main.js", "console.log('hello');")를 호출한다
And vfs.readFile("/main.js")를 호출한다
Then "console.log('hello');"가 반환된다
When vfs.deleteFile("/main.js")를 호출한다
And vfs.exists("/main.js")를 호출한다
Then false가 반환된다
When vfs.writeFile("/utils.js", "export const add = (a,b) => a+b;")를 호출한다
And vfs.listDir("/")를 호출한다
Then 결과 배열에 "utils.js"가 포함된다
```

### AC-EXT-VFS-002: Chrome Storage 영속화

```gherkin
Given 문제 ID "1000"에 대한 가상 파일 시스템이 초기화되어 있다
When vfs.writeFile("/main.js", "const x = 42;")를 호출한다
And Chrome Storage에 저장이 완료된다
And 새로운 VirtualFileSystem 인스턴스를 동일한 문제 ID로 생성한다
Then vfs.readFile("/main.js")가 "const x = 42;"를 반환한다
```

### AC-EXT-VFS-003: 경로 순회 공격 방지

```gherkin
Given 가상 파일 시스템이 초기화되어 있다
When vfs.readFile("/../../etc/passwd")를 호출한다
Then 보안 에러가 발생한다
When vfs.readFile("/main.js\x00.txt")를 호출한다
Then 보안 에러가 발생한다
When vfs.writeFile("../hidden.js", "code")를 호출한다
Then 보안 에러가 발생한다
```

### AC-EXT-VFS-004: 파일 크기 제한

```gherkin
Given 가상 파일 시스템이 초기화되어 있다
When 1MB를 초과하는 내용으로 vfs.writeFile("/large.js", largeContent)를 호출한다
Then "파일 크기가 1MB를 초과할 수 없습니다." 에러가 반환된다
And 파일은 생성되지 않는다
```

### AC-EXT-VFS-005: 문제 전환 시 파일 시스템 전환

```gherkin
Given 문제 ID "1000"의 파일 시스템에 "/main.js"에 "코드A"가 저장되어 있다
And 문제 ID "2000"의 파일 시스템에 "/main.js"에 "코드B"가 저장되어 있다
When 문제 ID가 "1000"에서 "2000"으로 전환된다
Then 파일 시스템이 문제 "2000"의 데이터를 로드한다
And vfs.readFile("/main.js")가 "코드B"를 반환한다
```

---

## 3. 파일 트리 UI (EXT-FTREE)

### AC-EXT-FTREE-001: 파일 트리 렌더링

```gherkin
Given 가상 파일 시스템에 main.js, input.txt, utils.js 파일이 존재한다
When 파일 트리 컴포넌트가 렌더링된다
Then 3개의 파일 항목이 트리 구조로 표시된다
And 각 파일 항목에 파일 아이콘이 표시된다
And main.js가 기본 활성 파일로 하이라이트된다
```

### AC-EXT-FTREE-002: 파일 선택 및 편집

```gherkin
Given 파일 트리에 main.js와 utils.js가 표시되어 있다
And main.js가 현재 활성 파일이다
When 사용자가 utils.js 파일 항목을 클릭한다
Then main.js의 현재 내용이 가상 파일 시스템에 저장된다
And 에디터에 utils.js의 내용이 로드된다
And utils.js가 활성 파일로 하이라이트된다
```

### AC-EXT-FTREE-003: 파일 생성

```gherkin
Given 파일 트리가 표시되어 있다
When 사용자가 [+ 새 파일] 버튼을 클릭한다
Then 파일 이름 입력 필드가 표시된다
When 사용자가 "helper.js"를 입력하고 확인한다
Then 가상 파일 시스템에 /helper.js 파일이 생성된다
And 파일 트리에 helper.js 항목이 추가된다
```

### AC-EXT-FTREE-004: main.js 삭제 방지

```gherkin
Given 파일 트리에 main.js가 표시되어 있다
When 사용자가 main.js 파일의 삭제 버튼을 클릭한다
Then "메인 파일은 삭제할 수 없습니다." 메시지가 표시된다
And main.js 파일이 가상 파일 시스템에 그대로 유지된다
```

### AC-EXT-FTREE-005: 파일 트리 접기/펼치기

```gherkin
Given 파일 트리가 펼쳐진 상태로 표시되어 있다
When 사용자가 파일 트리 토글 버튼을 클릭한다
Then 파일 트리가 접혀 에디터 영역이 확장된다
When 사용자가 토글 버튼을 다시 클릭한다
Then 파일 트리가 다시 펼쳐진다
```

---

## 4. /dev/stdin 시뮬레이션 (EXT-STDIN)

### AC-EXT-STDIN-001: fs.readFileSync('/dev/stdin') 지원

```gherkin
Given 샌드박스 환경에 테스트 케이스 입력 "5\n1 2 3 4 5"가 설정되어 있다
When 사용자 코드가 "const fs = require('fs'); const input = fs.readFileSync('/dev/stdin', 'utf-8'); console.log(input);"를 실행한다
Then stdout에 "5\n1 2 3 4 5"가 출력된다
```

### AC-EXT-STDIN-002: fs.readFileSync(0, 'utf-8') 지원

```gherkin
Given 샌드박스 환경에 테스트 케이스 입력 "3\n10 20 30"이 설정되어 있다
When 사용자 코드가 "const fs = require('fs'); const data = fs.readFileSync(0, 'utf-8'); console.log(data);"를 실행한다
Then stdout에 "3\n10 20 30"이 출력된다
```

### AC-EXT-STDIN-003: 기존 input 변수 후방 호환

```gherkin
Given 샌드박스 환경에 테스트 케이스 입력 "100"이 설정되어 있다
When 사용자 코드가 "console.log(input.split('\\n').map(Number));"를 실행한다
Then stdout에 "100"이 포함된 출력이 표시된다
```

### AC-EXT-STDIN-004: require('fs') 전용 모킹

```gherkin
Given 샌드박스 환경이 초기화되어 있다
When 사용자 코드가 "const fs = require('fs');"를 실행한다
Then fs 객체에 readFileSync 메서드가 존재한다
When 사용자 코드가 "const http = require('http');"를 실행한다
Then "Module 'http' is not supported in sandbox" 에러가 발생한다
```

### AC-EXT-STDIN-005: 존재하지 않는 파일 에러

```gherkin
Given 샌드박스 환경에 가상 파일 시스템에 /main.js만 존재한다
When 사용자 코드가 "const fs = require('fs'); fs.readFileSync('/nonexistent.txt');"를 실행한다
Then "ENOENT: no such file or directory, '/nonexistent.txt'" 에러가 stderr에 표시된다
And 테스트 케이스 결과가 실패로 표시된다
```

### AC-EXT-STDIN-006: 가상 파일 시스템 파일 읽기

```gherkin
Given 가상 파일 시스템에 /data.txt 파일이 "Hello World" 내용으로 존재한다
And 샌드박스에 virtualFiles가 전달된다
When 사용자 코드가 "const fs = require('fs'); console.log(fs.readFileSync('./data.txt', 'utf-8'));"를 실행한다
Then stdout에 "Hello World"가 출력된다
```

---

## 5. 멀티 파일 편집 통합 (EXT-MULTI)

### AC-EXT-MULTI-001: 다중 파일 탭 전환

```gherkin
Given 가상 파일 시스템에 main.js에 "console.log('main');"이 저장되어 있다
And utils.js에 "export const add = (a,b) => a+b;"가 저장되어 있다
And 현재 main.js가 에디터에 표시되어 있다
When 사용자가 파일 트리에서 utils.js를 선택한다
Then main.js의 내용이 가상 파일 시스템에 자동 저장된다
And 에디터에 utils.js의 내용이 로드된다
```

### AC-EXT-MULTI-002: 수정 상태 표시

```gherkin
Given main.js가 에디터에 로드되어 있고 파일 트리에 표시되어 있다
When 사용자가 에디터에서 코드를 수정한다
Then 파일 트리의 main.js 항목 옆에 수정 표시(dot)가 나타난다
When 사용자가 Run 버튼을 클릭한다 (자동 저장 트리거)
Then 수정 표시가 사라진다
```

### AC-EXT-MULTI-003: 다중 파일 코드 실행

```gherkin
Given 가상 파일 시스템에 main.js에 다음 코드가 있다:
  "const fs = require('fs'); const {add} = require('./utils.js'); console.log(add(1,2));"
And utils.js에 다음 코드가 있다:
  "module.exports = { add: (a, b) => a + b };"
And 가상 파일 시스템의 모든 파일이 샌드박스에 전달된다
When 사용자가 Run 버튼을 클릭한다
Then stdout에 "3"이 출력된다
```

### AC-EXT-MULTI-004: 자동 저장 트리거

```gherkin
Given main.js가 에디터에 로드되어 있고 수정이 발생했다
When 사용자가 Run 버튼을 클릭한다
Then 현재 에디터 내용이 가상 파일 시스템의 main.js에 저장된다
And 저장된 내용이 샌드박스로 전달된다
```

---

## 6. 품질 게이트

### 6.1 기능적 게이트

| 게이트                          | 기준                                            | 검증 방법                    |
|--------------------------------|------------------------------------------------|-----------------------------|
| Editor 인터페이스 호환          | getCode, setCode, onCodeChange, focus, destroy 모두 동작 | 단위 테스트                  |
| 기존 테스트 회귀                | 기존 97개 테스트 모두 통과                        | `npm run test`               |
| fs 모킹 동작                   | readFileSync('/dev/stdin'), readFileSync(0) 모두 동작 | 통합 테스트                  |
| 후방 호환                      | 기존 input 변수 방식 코드가 정상 실행              | 회귀 테스트                  |

### 6.2 성능 게이트

| 게이트                          | 기준                                            | 검증 방법                    |
|--------------------------------|------------------------------------------------|-----------------------------|
| 번들 크기                      | 200KB 이하 (minified)                            | `ls -la dist/editor-bundle.js` |
| 에디터 로딩                    | 500ms 이내                                       | 수동 측정 (DevTools Performance) |
| 파일 트리 렌더링               | 100ms 이내 (50개 파일)                            | 단위 테스트 (performance.now) |
| 스토리지 읽기/쓰기             | 200ms 이내                                       | 단위 테스트                  |

### 6.3 보안 게이트

| 게이트                          | 기준                                            | 검증 방법                    |
|--------------------------------|------------------------------------------------|-----------------------------|
| 경로 순회 방지                  | `..`, null byte 포함 경로 모두 차단               | 단위 테스트                  |
| 실제 파일 시스템 격리           | 브라우저 파일 시스템 API 미사용                   | 코드 리뷰                    |
| 샌드박스 보안 유지              | Chrome API, 네트워크 접근 차단                    | 회귀 테스트                  |
| 파일 크기 제한                  | 1MB 단일, 5MB 전체 초과 시 쓰기 거부              | 단위 테스트                  |

### 6.4 Definition of Done

- [ ] 모든 EARS 요구사항에 대한 구현 완료
- [ ] 모든 수용 기준(Given/When/Then) 시나리오 통과
- [ ] 기존 97개 테스트 회귀 통과
- [ ] 새로운 단위 테스트 커버리지 85% 이상
- [ ] 번들 크기 200KB 이하 확인
- [ ] Chrome 114+에서 정상 동작 확인
- [ ] 보안 게이트 모두 통과
- [ ] 최소 300px 너비에서 UI 정상 표시 확인

# zeroBOJ - 프로젝트 구조 문서

## 1. 프로젝트 디렉토리 트리

```
zeroBOJ/
├── manifest.json              # Chrome Extension Manifest V3 설정 파일
├── package.json               # npm 설정 (Vitest 테스트 의존성)
├── vitest.config.js            # Vitest 테스트 러너 설정
├── background/
│   └── service-worker.js      # 백그라운드 서비스 워커
├── content/
│   ├── content.js             # 콘텐츠 스크립트 (페이지 상호작용)
│   └── extractor.js           # 백준 문제 페이지 예제 추출기
├── sidepanel/
│   ├── sidepanel.html         # 사이드 패널 HTML 진입점
│   ├── sidepanel.js           # 사이드 패널 메인 로직
│   └── sidepanel.css          # 사이드 패널 스타일시트
├── editor/
│   ├── editor.js              # 코드 에디터 모듈
│   ├── runner.js              # JavaScript 코드 실행 엔진 (sandboxed iframe)
│   └── sandbox.html           # CSP 우회용 샌드박스 iframe
├── shared/
│   ├── storage.js             # Chrome Storage API 래퍼
│   └── messages.js            # 메시지 패싱 유틸리티
├── icons/
│   ├── icon16.png             # 16x16 확장 프로그램 아이콘
│   ├── icon48.png             # 48x48 확장 프로그램 아이콘
│   └── icon128.png            # 128x128 확장 프로그램 아이콘
└── tests/
    ├── content.test.js         # 콘텐츠 스크립트 테스트 (10개)
    ├── extractor.test.js       # 예제 추출기 테스트 (10개)
    ├── editor.test.js          # 코드 에디터 테스트 (11개)
    ├── runner.test.js          # 코드 실행 엔진 테스트 (25개)
    ├── messages.test.js        # 메시지 유틸리티 테스트 (16개)
    ├── storage.test.js         # 스토리지 테스트 (16개)
    └── service-worker.test.js  # 서비스 워커 테스트 (9개)
```

---

## 2. 디렉토리 및 파일 설명

### 2.1 루트 파일

#### manifest.json

확장 프로그램의 핵심 설정 파일입니다. Chrome Extension Manifest V3 형식을 따릅니다.

**주요 설정 항목**:
- 확장 프로그램 메타데이터 (이름, 버전, 설명)
- 권한 선언 (activeTab, sidePanel, storage, scripting)
- 콘텐츠 스크립트 매칭 규칙 (백준 도메인)
- 사이드 패널 설정
- 서비스 워커 등록
- 아이콘 리소스 매핑

**예시 구조**:
```json
{
  "manifest_version": 3,
  "name": "zeroBOJ",
  "version": "1.0.0",
  "description": "백준 온라인 저지 코딩 테스트 보조 확장 프로그램",
  "permissions": ["activeTab", "sidePanel", "storage", "scripting"],
  "host_permissions": ["https://www.acmicpc.net/*"],
  "background": {
    "service_worker": "background/service-worker.js"
  },
  "content_scripts": [
    {
      "matches": ["https://www.acmicpc.net/problem/*"],
      "js": ["shared/messages.js", "content/extractor.js", "content/content.js"],
      "run_at": "document_idle"
    }
  ],
  "side_panel": {
    "default_path": "sidepanel/sidepanel.html"
  },
  "sandbox": {
    "pages": ["editor/sandbox.html"]
  },
  "action": {
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}
```

---

### 2.2 background/ - 백그라운드 서비스 워커

#### service-worker.js

확장 프로그램의 백그라운드 이벤트 핸들러입니다. Manifest V3에서는 Service Worker 형태로 동작합니다.

**주요 역할**:
- 확장 프로그램 아이콘 클릭 시 사이드 패널 열기
- 콘텐츠 스크립트와 사이드 패널 간 메시지 중계
- 확장 프로그램 수명 주기 이벤트 처리 (install, activate)
- Chrome Storage를 통한 설정 관리

**핵심 이벤트 핸들러**:
```
chrome.action.onClicked    -> 사이드 패널 열기
chrome.runtime.onMessage   -> 메시지 라우팅
chrome.runtime.onInstalled -> 초기 설정
```

**설계 원칙**:
- Service Worker는 이벤트 기반으로 동작하며, 이벤트 간 상태를 유지하지 않음
- 모든 상태는 Chrome Storage에 저장하여 다음 이벤트에서 복원
- 최소한의 로직만 유지하고, 복잡한 처리는 콘텐츠 스크립트나 사이드 패널로 위임

---

### 2.3 content/ - 콘텐츠 스크립트

#### content.js

백준 문제 페이지 DOM에 직접 접근하는 콘텐츠 스크립트입니다.

**주요 역할**:
- 백준 문제 페이지 로드 완료 감지
- 페이지 내 예제 데이터 영역 탐지
- extractor.js를 호출하여 예제 데이터 추출
- 추출된 데이터를 백그라운드 서비스 워커에 전달
- 페이지 URL 변경 감지 및 대응

**메시지 프로토콜**:
```
content.js -> service-worker.js:
  { type: "EXAMPLES_EXTRACTED", data: { examples: [...] } }

service-worker.js -> sidepanel.js:
  { type: "UPDATE_TEST_CASES", data: { examples: [...] } }
```

**DOM 탐색 전략**:
- 백준 문제 페이지의 `#problem-body` 영역 내에서 예제 데이터 탐색
- `sampledata` 클래스를 가진 요소에서 입출력 쌍 추출
- 페이지 구조 변경에 대응하기 위해 다중 선택자 전략 사용

#### extractor.js

백준 문제 페이지의 HTML 구조에서 예제 입출력을 추출하는 전용 모듈입니다.

**주요 역할**:
- 백준 페이지 DOM에서 예제 입력/출력 블록 식별
- HTML 요소에서 텍스트 데이터 파싱 및 정제
- 추출 결과를 구조화된 객체 배열로 반환
- 페이지 구조 변화에 대한 fallback 전략 제공

**추출 결과 형식**:
```javascript
// extractor.js의 반환 형식
[
  {
    id: 1,
    input: "5\n1 2 3 4 5",
    output: "15"
  },
  {
    id: 2,
    input: "3\n10 20 30",
    output: "60"
  }
]
```

**설계 원칙**:
- content.js와 분리하여 단위 테스트 용이
- 순수 함수로 구성하여 부작용 최소화
- DOM 파싱 로직과 데이터 정제 로직의 명확한 분리

---

### 2.4 sidepanel/ - 사이드 패널 UI

#### sidepanel.html

사이드 패널의 HTML 진입점입니다.

**주요 구조**:
```
┌─────────────────────────────────┐
│  zeroBOJ 헤더                    │
│  [문제 번호] [언어: JavaScript]   │
├─────────────────────────────────┤
│  코드 에디터 영역                  │
│  ┌─────────────────────────────┐│
│  │                             ││
│  │  function solution(input) { ││
│  │    // 코드를 작성하세요      ││
│  │  }                          ││
│  │                             ││
│  └─────────────────────────────┘│
├─────────────────────────────────┤
│  [Run] 버튼  |  단축키: Ctrl+Enter│
├─────────────────────────────────┤
│  테스트 케이스 영역                │
│  ┌─────┬───────────────────────┐│
│  │ #1  │ 입력: 5\n1 2 3 4 5    ││
│  │     │ 기대: 15              ││
│  │     │ 결과: 15    [PASS]    ││
│  ├─────┼───────────────────────┤│
│  │ #2  │ 입력: 3\n10 20 30     ││
│  │     │ 기대: 60              ││
│  │     │ 결과: --     [대기]    ││
│  └─────┴───────────────────────┘│
├─────────────────────────────────┤
│  [+ 테스트 케이스 추가]            │
└─────────────────────────────────┘
```

**핵심 HTML 요소**:
- 에디터 컨테이너 (textarea 또는 CodeMirror 마운트 포인트)
- 실행 버튼 및 상태 표시 영역
- 테스트 케이스 리스트 컨테이너
- 실행 결과 표시 영역

#### sidepanel.js

사이드 패널의 메인 로직을 담당합니다.

**주요 역할**:
- UI 초기화 및 이벤트 리스너 등록
- 백그라운드 서비스 워커로부터 테스트 케이스 수신
- 에디터 모듈 및 실행 엔진 모듈과의 연동
- 테스트 케이스 CRUD 조작
- 실행 결과를 UI에 반영

**모듈 의존성**:
```
sidepanel.js
├── editor.js     (코드 에디터 제어)
├── runner.js     (코드 실행 요청)
├── storage.js    (데이터 영속화)
└── messages.js   (메시지 송수신)
```

**이벤트 흐름**:
```
1. 페이지 로드 -> sidepanel.js 초기화
2. content.js에서 예제 추출 -> service-worker.js 중계 -> sidepanel.js 수신
3. 사용자가 Run 버튼 클릭 -> sidepanel.js -> runner.js 실행
4. runner.js에서 결과 반환 -> sidepanel.js가 UI 업데이트
```

#### sidepanel.css

사이드 패널의 스타일시트입니다.

**설계 원칙**:
- CSS 변수를 활용한 일관된 테마 관리
- Flexbox/Grid 레이아웃으로 사이드 패널 너비에 맞는 반응형 디자인
- 최소 너비 300px, 권장 너비 400px 기준
- 모노스페이스 폰트를 사용한 코드 가독성 확보
- 통과(녹색)/실패(적색)/대기(회색) 상태 색상 정의

---

### 2.5 editor/ - 코드 에디터 및 실행

#### editor.js

코드 편집 기능을 제공하는 모듈입니다.

**주요 역할**:
- MVP에서는 `<textarea>` 요소를 기반으로 한 간단한 에디터 구현
- 탭 키 입력 처리 (기본 동작 방지, 들여쓰기 삽입)
- 자동 들여쓰기 지원
- 괄호 자동 닫기
- 코드 내용 getter/setter 제공
- 향후 CodeMirror 통합을 위한 인터페이스 추상화

**MVP 에디터 인터페이스**:
```javascript
class Editor {
  constructor(containerElement)
  getCode()           // 현재 코드 반환
  setCode(code)       // 코드 설정
  onCodeChange(cb)    // 코드 변경 콜백 등록
  focus()             // 에디터에 포커스
  destroy()           // 리소스 정리
}
```

**향후 확장 포인트**:
- CodeMirror 6 마이그레이션을 위한 동일한 인터페이스 유지
- 구문 강조, 줄 번호, 코드 접기 등 고급 기능 추가 가능

#### runner.js

JavaScript 코드를 안전하게 실행하는 샌드박스 실행 엔진입니다.

**주요 역할**:
- 사용자 코드를 샌드박스 환경에서 실행
- 표준 입력(stdin)을 코드에 전달
- `console.log` 출력을 캡처하여 표준 출력(stdout)으로 반환
- 실행 시간 제한 (5초) 및 무한 루프 방지
- 런타임 에러 캡처 및 포맷팅

**실행 전략 (MVP)**:

샌드박스 iframe 방식을 기본으로 하되, fallback으로 Function 생성자를 사용합니다.

```
방식 1 (우선): 샌드박스 iframe
  - CSP가 허용하는 범위 내에서 iframe 생성
  - sandbox 속성으로 권한 제한
  - postMessage로 입출력 통신

방식 2 (fallback): Function 생성자
  - new Function()으로 코드 래핑
  - console.log를 오버라이드하여 출력 캡처
  - try-catch로 에러 핸들링
```

**실행 결과 형식**:
```javascript
{
  success: true,          // 실행 성공 여부
  stdout: "15\n",         // 표준 출력
  stderr: "",             // 표준 에러
  error: null,            // 런타임 에러 객체
  executionTime: 12,      // 실행 시간 (ms)
  timedOut: false         // 타임아웃 여부
}
```

---

### 2.6 shared/ - 공유 유틸리티

#### storage.js

Chrome Storage API의 래퍼 모듈입니다.

**주요 역할**:
- Chrome Storage Local 및 Sync API의 Promise 기반 래핑
- 문제별 코드 저장 및 불러오기
- 사용자 설정 관리
- 데이터 만료 정책 (선택적)

**저장 데이터 구조**:
```javascript
// Chrome Storage Local
{
  "problem_1000": {         // 문제 번호별 코드 저장
    "code": "...",           // 사용자가 작성한 코드
    "updatedAt": "2026-04-01T00:00:00Z"
  },
  "settings": {             // 사용자 설정
    "fontSize": 14,
    "tabSize": 2,
    "autoSave": true
  }
}
```

#### messages.js

Chrome Extension 메시지 패싱 유틸리티입니다.

**주요 역할**:
- 메시지 타입 정의 (상수)
- 메시지 송수신 헬퍼 함수
- 타입 안전한 메시지 인터페이스 제공

**메시지 타입 정의**:
```javascript
const MessageTypes = {
  // 예제 추출 관련
  EXAMPLES_EXTRACTED: "EXAMPLES_EXTRACTED",
  UPDATE_TEST_CASES: "UPDATE_TEST_CASES",

  // 코드 실행 관련
  RUN_CODE: "RUN_CODE",
  RUN_RESULT: "RUN_RESULT",

  // 설정 관련
  GET_SETTINGS: "GET_SETTINGS",
  SAVE_SETTINGS: "SAVE_SETTINGS",

  // 상태 관련
  PANEL_READY: "PANEL_READY",
  PAGE_CHANGED: "PAGE_CHANGED"
};
```

---

### 2.7 icons/ - 확장 프로그램 아이콘

Chrome Web Store 및 브라우저 UI에서 사용하는 아이콘 리소스입니다.

| 파일 | 크기 | 용도 |
|------|------|------|
| icon16.png | 16x16 | 확장 프로그램 바(툴바) 아이콘 |
| icon48.png | 48x48 | 확장 프로그램 관리 페이지 |
| icon128.png | 128x128 | Chrome Web Store 등록용 |

**디자인 가이드라인**:
- 단순하고 인식하기 쉬운 디자인
- "0BOJ" 또는 "zB" 텍스트 로고
- 밝은 배경과 어두운 배경 모두에서 잘 보이는 색상
- PNG 형식, 투명 배경

---

### 2.8 tests/ - 테스트 파일

각 모듈에 대응하는 단위 테스트 파일입니다.

#### content.test.js

- 콘텐츠 스크립트 초기화 로직 테스트
- 메시지 전송 로직 테스트
- DOM 변경 감지 테스트 (jsdom 환경)

#### extractor.test.js

- 예제 데이터 추출 로직 테스트
- 다양한 백준 페이지 구조에 대한 파싱 테스트
- 엣지 케이스 테스트 (빈 입력, 특수문자, 긴 입력 등)
- **가장 중요한 테스트 파일**: 백준 페이지 구조 변경에 대한 회귀 테스트

#### runner.test.js

- 코드 실행 엔진 테스트
- 정상 실행, 런타임 에러, 타임아웃 시나리오 테스트
- 출력 캡처 정확성 테스트
- 보안 샌드박싱 검증 테스트

---

## 3. 모듈 의존성 그래프

```
┌─────────────────────────────────────────────────┐
│                  manifest.json                   │
│         (모든 모듈의 진입점을 정의)                │
└─────────────────────────────────────────────────┘
          │                │               │
          ▼                ▼               ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ service-      │  │ content.js   │  │ sidepanel.   │
│ worker.js    │  │              │  │ html/js/css  │
│              │  │ extractor.js │  │              │
└──────┬───────┘  └──────┬───────┘  └──────┬───────┘
       │                 │                  │
       │    messages.js  │   messages.js    │
       │◄────────────────┤◄─────────────────┤
       │                 │                  │
       │                 │           ┌──────┴───────┐
       │                 │           │              │
       │                 │           ▼              ▼
       │                 │    ┌──────────┐  ┌──────────┐
       │                 │    │ editor.js│  │ runner.js│
       │                 │    └──────────┘  └──────────┘
       │                 │           │              │
       │                 │           ▼              ▼
       │                 │    ┌──────────────────────────┐
       │◄────────────────┤    │      storage.js          │
       │  storage.js     │    └──────────────────────────┘
       └─────────────────┘
```

**의존성 규칙**:
- `shared/` 모듈은 다른 모듈에 의존하지 않음 (최하위 계층)
- `content/` 모듈은 `shared/` 모듈만 의존
- `editor/` 모듈은 `shared/` 모듈만 의존
- `sidepanel/` 모듈은 `editor/`와 `shared/` 모듈에 의존
- `background/` 모듈은 `shared/` 모듈만 의존
- 순환 의존성 금지

---

## 4. 데이터 흐름

### 4.1 예제 추출 흐름

```
[백준 페이지 로드]
       │
       ▼
[content.js: DOM 감지]
       │
       ▼
[extractor.js: 예제 파싱]
       │
       ▼
[content.js: 메시지 전송]
       │  type: EXAMPLES_EXTRACTED
       ▼
[service-worker.js: 메시지 중계]
       │  type: UPDATE_TEST_CASES
       ▼
[sidepanel.js: UI 업데이트]
       │
       ▼
[테스트 케이스 표시]
```

### 4.2 코드 실행 흐름

```
[사용자: Run 버튼 클릭 또는 Ctrl+Enter]
       │
       ▼
[sidepanel.js: 실행 요청]
       │
       ├──▶ [editor.js: 코드 가져오기]
       │
       ├──▶ [테스트 케이스 데이터 준비]
       │
       ▼
[runner.js: 샌드박스 실행]
       │
       ├──▶ 코드 + 입력 → 샌드박스
       │
       ├──▶ 출력 캡처
       │
       ├──▶ 타임아웃 체크
       │
       ▼
[sidepanel.js: 결과 표시]
       │
       ├──▶ stdout/stderr 표시
       ├──▶ 기대 출력과 비교 (PASS/FAIL)
       └──▶ 실행 시간 표시
```

---

## 5. 진입점 요약

| 진입점 | 파일 | 역할 | 로드 시점 |
|--------|------|------|----------|
| Manifest | manifest.json | 확장 프로그램 설정 | 설치 시 |
| Service Worker | background/service-worker.js | 백그라운드 이벤트 처리 | 확장 활성화 시 |
| Content Script | content/content.js | 페이지 DOM 상호작용 | 백준 문제 페이지 로드 시 |
| Side Panel | sidepanel/sidepanel.html | IDE UI 렌더링 | 사용자가 패널 열 때 |
| 추출기 | content/extractor.js | 예제 데이터 파싱 | content.js 로드 시 |
| 에디터 | editor/editor.js | 코드 편집 기능 | sidepanel 로드 시 |
| 실행 엔진 | editor/runner.js | 코드 실행 및 결과 수집 | sidepanel 로드 시 |

# zeroBOJ - 기술 스택 문서

## 1. 기술 스택 개요

### 1.1 주요 언어

**JavaScript (ES2022+)**

MVP에서는 순수 JavaScript만을 사용하여 모든 기능을 구현합니다. TypeScript 도입은 향후 검토합니다.

**선택 이유**:
- Chrome Extension API가 네이티브로 JavaScript 지원
- 빌드 도구 없이 즉시 실행 가능 (MVP 속도 중시)
- 사용자 코드 실행 언어가 JavaScript이므로 동일 언어로 통일
- 브라우저 내 JavaScript 실행 환경이 별도 설정 없이 사용 가능

**사용하는 ES2022+ 기능**:
- `async/await` - 비동기 처리 (Chrome API 호출)
- `optional chaining` (`?.`) - 안전한 속성 접근
- `nullish coalescing` (`??`) - 기본값 처리
- `structuredClone()` - 객체 깊은 복사
- `Array.at()` - 배열 끝 요소 접근
- `Object.hasOwn()` - 속성 존재 확인
- `top-level await` - 모듈 최상단 await (필요시)

---

## 2. Chrome Extension API

### 2.1 Manifest V3

**버전**: Manifest V3 (manifest_version: 3)

**선택 이유**:
- Chrome Web Store가 2024년 6월부터 Manifest V2 지원 중단
- Manifest V3는 보안, 성능, 프라이버시 측면에서 개선
- Service Worker 기반 백그라운드 처리로 리소스 효율성 향상

**필수 권한**:

| 권한 | 용도 | 필요성 |
|------|------|--------|
| `activeTab` | 현재 탭 정보 접근 | 문제 페이지 URL 확인 |
| `sidePanel` | 사이드 패널 UI 표시 | IDE 인터페이스 |
| `storage` | Chrome Storage API | 설정 및 코드 저장 |
| `scripting` | 프로그래밍 방식 스크립트 주입 | 동적 콘텐츠 스크립트 실행 |

**호스트 권한**:

| 패턴 | 용도 |
|------|------|
| `https://www.acmicpc.net/*` | 백준 도메인 접근 |
| `https://www.acmicpc.net/problem/*` | 문제 페이지 DOM 조작 |

### 2.2 Side Panel API

**최소 버전**: Chrome 114+

**용도**: 문제 페이지 우측에 IDE 패널을 표시합니다.

**주요 기능**:
- `chrome.sidePanel.setOptions()` - 패널 설정 (경로, 활성화 여부)
- `chrome.sidePanel.setPanelBehavior()` - 패널 동작 설정 (자동 열기 등)
- Service Worker에서 `chrome.sidePanel.open()` 호출 가능

**설정 예시**:
```javascript
// service-worker.js
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
```

**제약 사항**:
- 한 번에 하나의 사이드 패널만 열 수 있음
- 패널 너비는 사용자가 조절 가능 (최소 약 300px)
- 모바일 Chrome에서는 미지원

### 2.3 Content Scripts

**용도**: 백준 문제 페이지의 DOM에 직접 접근하여 예제 데이터를 추출합니다.

**매칭 규칙**:
```json
{
  "matches": ["https://www.acmicpc.net/problem/*"],
  "js": ["content/content.js", "content/extractor.js"],
  "run_at": "document_idle"
}
```

**실행 시점**: `document_idle` - 페이지 로드 완료 후 실행하여 DOM 접근 보장

**격리 환경**:
- Content Script는 isolated world에서 실행
- 페이지의 JavaScript 변수와 충돌하지 않음
- DOM은 공유하므로 페이지 요소에 직접 접근 가능

### 2.4 Chrome Storage API

**용도**: 사용자 코드, 설정, 문제별 데이터를 영속화합니다.

**스토리지 선택**:

| 스토리지 | 용량 | 동기화 | 용도 |
|---------|------|--------|------|
| `chrome.storage.local` | 10MB | 불가 | 코드, 설정 (대용량) |
| `chrome.storage.session` | 10MB | 불가 | 임시 상태 (세션 내) |
| `chrome.storage.sync` | 100KB | 가능 | 소량 설정 (다른 기기 동기화) |

**MVP 사용 전략**:
- `chrome.storage.local`: 문제별 코드 저장 (주 데이터)
- `chrome.storage.sync`: 사용자 설정 (폰트 크기, 탭 크기 등)

### 2.5 Chrome Tabs API

**용도**: 현재 활성 탭의 정보를 확인하고 제어합니다.

**주요 사용**:
- `chrome.tabs.query()` - 현재 탭 URL 확인 (백준 문제 페이지 여부)
- `chrome.tabs.sendMessage()` - 콘텐츠 스크립트에 메시지 전송
- `chrome.tabs.onUpdated` - 탭 URL 변경 감지 (문제 이동 시)

---

## 3. 외부 의존성

### 3.1 MVP 의존성 (없음)

MVP에서는 외부 라이브러리 의존성을 최소화합니다. 모든 기능을 Vanilla JavaScript로 구현합니다.

**의존성 없는 이유**:
- 빌드 도구 설정 불필요로 개발 속도 향상
- 번들 사이즈 최소화 (확장 프로그램 로딩 속도)
- 보안 공격 표면 감소 (서드파티 라이브러리 취약점 방지)
- Chrome Extension 승인 심사 간소화

### 3.2 향후 검토 의존성

| 라이브러리 | 용도 | 도입 시기 |
|-----------|------|----------|
| CodeMirror 6 | 고급 코드 에디터 | Phase 4 |
| Vitest | 단위 테스트 프레임워크 | 개발 초기 |
| esbuild | 빌드 및 번들링 | Phase 2 |

---

## 4. 코드 실행 전략

### 4.1 실행 아키텍처

JavaScript 코드를 브라우저 내에서 안전하게 실행하기 위해 샌드박스 환경을 구성합니다.

### 4.2 방식 1: 샌드박스 iframe (우선)

**원리**: CSP 제한이 완화된 iframe 환경에서 코드를 실행합니다.

**장점**:
- 완전한 격리 환경 (DOM, 글로벌 변수 분리)
- Content Security Policy와 독립적인 실행
- 실행 컨텍스트가 명확히 분리됨

**단점**:
- 메시지 패싱 오버헤드
- iframe 생성/삭제 관리 필요

**구현 방식**:
```
1. sidepanel.html에 숨겨진 iframe 생성
   - sandbox="allow-scripts" 속성으로 권한 제한
   - srcdoc로 실행 환경 HTML 주입

2. postMessage로 코드와 입력 전달
   parent -> iframe: { code, input }
   iframe -> parent: { stdout, stderr, error, time }

3. iframe 내에서 코드 실행
   - new Function()으로 코드 래핑
   - console.log를 오버라이드하여 출력 캡처
   - setTimeout으로 타임아웃 구현 (5초)

4. 결과를 parent로 전송
```

### 4.3 방식 2: Function 생성자 (fallback)

**원리**: `new Function()` 생성자를 사용하여 코드를 동적으로 실행합니다.

**장점**:
- 구현이 간단
- 추가 DOM 요소 불필요
- 디버깅이 용이

**단점**:
- CSP 제약에 따라 차단될 수 있음
- 격리 수준이 낮음 (글로벌 스코프 접근 가능)

**보안 대책**:
- 실행 전 코드 검증 (위험한 패턴 차단)
- `chrome` 전역 객체 접근 차단
- 네트워크 요청 차단
- 실행 시간 제한 (5초 타임아웃)

### 4.4 보안 고려사항

**실행 환경 제한**:

```javascript
// 차단해야 할 전역 접근
const BLOCKED_GLOBALS = [
  'chrome',           // Chrome API 접근 차단
  'XMLHttpRequest',   // 네트워크 요청 차단
  'fetch',            // fetch API 차단
  'WebSocket',        // WebSocket 차단
  'importScripts',    // 워커 스크립트 로딩 차단
  'Worker',           // Web Worker 생성 차단
  'SharedArrayBuffer' // 고급 메모리 접근 차단
];
```

**실행 시간 제한**:
- 최대 실행 시간: 5초
- 타임아웃 초과 시 에러 메시지와 함께 실행 중단
- `AbortController` 또는 `setTimeout` + `clearTimeout` 활용

---

## 5. 테스트 전략

### 5.1 테스트 프레임워크

**Vitest** (권장) 또는 **Jest**

**Vitest 선택 이유**:
- 설정 없이 ES Module 지원
- 빠른 실행 속도 (Vite 기반)
- Jest와 호환되는 API (마이그레이션 용이)

### 5.2 테스트 분류

| 테스트 유형 | 대상 | 도구 | 커버리지 목표 |
|------------|------|------|--------------|
| 단위 테스트 | extractor.js, runner.js, storage.js | Vitest | 85%+ |
| 통합 테스트 | 메시지 패싱, 전체 흐름 | Vitest | 70%+ |
| E2E 테스트 | Chrome Extension 동작 | Playwright (Puppeteer) | 주요 시나리오 |

### 5.3 테스트 환경 설정

**Chrome API 모킹**:
- `chrome.storage` 모킹 (sinon 또는 직접 구현)
- `chrome.runtime` 메시지 패싱 모킹
- `chrome.tabs` API 모킹

**DOM 환경**:
- jsdom을 사용한 백준 페이지 HTML 시뮬레이션
- 예제 데이터 영역의 HTML 스니펫을 테스트 픽스처로 관리

### 5.4 핵심 테스트 케이스

**extractor.js 테스트**:
- 표준 예제 구조에서 1개 예제 추출
- 표준 예제 구조에서 N개 예제 추출
- 예제가 없는 페이지 처리
- 특수문자가 포함된 입출력 처리
- 빈 줄이 포함된 입출력 처리
- 매우 긴 입출력 (10000자 이상) 처리

**runner.js 테스트**:
- 정상 코드 실행 및 출력 캡처
- console.log 다중 호출 출력 병합
- 런타임 에러 발생 시 에러 메시지 반환
- 무한 루프 타임아웃 처리
- 빈 코드 실행
- 표준 입력 전달 및 처리

---

## 6. 빌드 및 개발 환경

### 6.1 개발 환경 요구사항

| 항목 | 요구사항 |
|------|---------|
| 브라우저 | Google Chrome 114 이상 |
| 개발자 도구 | Chrome DevTools (F12) |
| 개발자 모드 | chrome://extensions에서 개발자 모드 활성화 |
| 텍스트 에디터 | VS Code (권장) 또는 임의의 편집기 |
| Node.js | 18 이상 (테스트 실행용) |
| 패키지 매니저 | npm 또는 pnpm |

### 6.2 MVP 빌드 도구 (없음)

MVP에서는 빌드 도구를 사용하지 않습니다. 소스 코드를 그대로 Chrome에 로드합니다.

**개발 워크플로우**:
```
1. 코드 수정
2. chrome://extensions에서 "다시 로드" 클릭
3. 백준 문제 페이지에서 변경 사항 확인
4. 반복
```

**장점**:
- 빌드 설정 불필요
- 수정-테스트 사이클이 매우 짧음
- 디버깅이 직관적 (소스 맵 불필요)

### 6.3 향후 빌드 도구 (Phase 2+)

**esbuild** 또는 **Vite** 도입 예정

**빌드 도구 도입 시기**:
- CodeMirror 6 도입 시 (ES Module 번들링 필요)
- TypeScript 도입 시
- 다중 언어 지원 시 (WebAssembly 번들링 필요)

### 6.4 프로젝트 초기 설정

```bash
# 프로젝트 디렉토리 생성
mkdir zeroBOJ && cd zeroBOJ

# 디렉토리 구조 생성
mkdir -p background content sidepanel editor shared icons tests

# 테스트 환경 초기화
npm init -y
npm install -D vitest

# Chrome에 확장 프로그램 로드
# 1. chrome://extensions 접속
# 2. "개발자 모드" 활성화
# 3. "압축해제된 확장 프로그램을 로드합니다" 클릭
# 4. zeroBOJ 디렉토리 선택
```

---

## 7. 주요 아키텍처 결정

### 7.1 Manifest V3 선택

**결정**: Manifest V3 사용

**이유**:
- Chrome Web Store가 Manifest V2의 지원을 중단
- Service Worker 기반으로 리소스 효율성 향상
- 향후 3년 이상 안정적인 지원 보장

**트레이드오프**:
- Service Worker는 이벤트 간 상태 유지 불가 (Chrome Storage로 보완)
- 백그라운드 실행 시간 제한 (짧은 이벤트 처리에 적합)

### 7.2 Side Panel API 선택

**결정**: Side Panel API를 사용하여 IDE UI 표시

**대안 검토**:
| 대안 | 장점 | 단점 |
|------|------|------|
| 팝업 (popup) | 구현 간단 | 공간 제한, 포커스 잃으면 닫힘 |
| DevTools 패널 | 개발자 친숙 | 진입 장벽 높음 |
| iframe 오버레이 | 자유로운 위치 | z-index 충돌, 레이아웃 침범 |
| **Side Panel** | **넓은 공간, 지속적 표시** | **Chrome 114+ 필요** |

**선택 이유**:
- 문제 페이지와 나란히 표시되어 컨텍스트 유지
- 사용자가 너비를 조절 가능
- 포커스 전환 시에도 유지
- Chrome Extension의 공식 UI 패턴

### 7.3 Vanilla JavaScript 선택

**결정**: React, Vue 등 프레임워크 없이 순수 JavaScript 사용

**이유**:
- MVP에서 UI가 단순하여 프레임워크 오버헤드 불필요
- 빌드 도구 없이 개발 가능
- 확장 프로그램 크기 최소화
- 로딩 속도 최적화

**트레이드오프**:
- 복잡한 상태 관리가 필요해지면 코드가 장황해질 수 있음
- Phase 4 이후 UI가 복잡해지면 프레임워크 도입 검토

### 7.4 샌드박스 iframe 실행 전략

**결정**: 샌드박스 iframe을 기본 코드 실행 방식으로 채택

**대안 검토**:
| 대안 | 보안성 | 성능 | 구현 복잡도 |
|------|--------|------|------------|
| eval() | 낮음 | 높음 | 낮음 |
| new Function() | 중간 | 높음 | 낮음 |
| Web Worker | 높음 | 높음 | 중간 |
| **샌드박스 iframe** | **높음** | **중간** | **중간** |
| 원격 API | 최고 | 낮음 | 높음 |

**선택 이유**:
- CSP와 독립적인 실행 환경 보장
- DOM/글로벌 스코프 완전 분리
- 브라우저 내 완전 실행 (오프라인 동작)

### 7.5 메시지 패싱 아키텍처

**결정**: Chrome Extension 메시지 패싱을 통한 모듈 간 통신

**메시지 흐름**:
```
Content Script <---> Service Worker <---> Side Panel
     (추출)           (중계)              (UI/실행)
```

**설계 원칙**:
- Content Script와 Side Panel은 직접 통신하지 않음
- Service Worker가 중계 역할을 수행
- 모든 메시지는 타입 필드를 포함하는 구조화된 객체
- 비동기 메시지에 응답이 필요한 경우 `sendResponse` 콜백 사용

---

## 8. 성능 고려사항

### 8.1 확장 프로그램 로딩

- 목표: 사이드 패널 열기 후 1초 이내에 UI 렌더링 완료
- 전략: CSS와 JS를 최소한으로 유지, 외부 리소스 로딩 없음
- CSS 파일 크기 목표: 5KB 이하
- JS 파일 총 크기 목표: 30KB 이하 (압축 전)

### 8.2 코드 실행 성능

- 목표: Run 버튼 클릭 후 3초 이내에 결과 표시
- 전략: 샌드박스 iframe을 사전 생성하여 실행 대기 상태 유지
- 타임아웃: 5초 (무한 루프 방지)

### 8.3 예제 추출 성능

- 목표: 페이지 로드 후 2초 이내에 예제 데이터 추출 완료
- 전략: `document_idle` 시점에 실행하여 DOM 접근 보장
- DOM 탐색 최적화: querySelectorAll 대신 getElementById 우선 사용

### 8.4 메모리 사용량

- 목표: 확장 프로그램 전체 메모리 사용량 50MB 이하
- 전략: 사용하지 않는 데이터는 Chrome Storage로 오프로드
- 큰 텍스트 데이터는 참조 해제 후 GC 유도

---

## 9. 브라우저 호환성

### 9.1 지원 브라우저

| 브라우저 | 지원 여부 | 비고 |
|---------|----------|------|
| Chrome 114+ | 지원 | Side Panel API 지원 |
| Chrome 110-113 | 부분 지원 | Side Panel 대신 팝업 사용 필요 |
| Edge 114+ | 지원 (예정) | Chromium 기반, 향후 테스트 |
| Firefox | 미지원 | WebExtension API 차이 |
| Safari | 미지원 | Extension API 차이 |

### 9.2 최소 Chrome 버전 근거

- Chrome 114: Side Panel API 정식 지원
- Chrome 110: Manifest V3 정식 지원
- Chrome 92: `structuredClone()` 지원
- Chrome 93: `Object.hasOwn()` 지원

---

## 10. 보안 체크리스트

### 10.1 확장 프로그램 보안

- [ ] `content_security_policy` 설정으로 인라인 스크립트 제한
- [ ] 최소 권한 원칙에 따른 권한 요청
- [ ] host_permissions를 필요한 도메인으로만 제한
- [ ] 사용자 데이터 암호화 없이 민감 정보 저장 금지

### 10.2 코드 실행 보안

- [ ] 샌드박스 환경에서만 사용자 코드 실행
- [ ] `chrome` 전역 객체 접근 차단
- [ ] 네트워크 요청 (fetch, XHR) 차단
- [ ] 실행 시간 제한 (5초) 적용
- [ ] 메모리 과다 사용 방지

### 10.3 데이터 보안

- [ ] Chrome Storage에 민감 정보 저장 금지
- [ ] 메시지 패싱 시 데이터 검증
- [ ] 외부 서비스로 데이터 전송 금지 (MVP)

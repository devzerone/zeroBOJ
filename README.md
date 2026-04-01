# zeroBOJ

백준 온라인 저지(BOJ) 문제 페이지에서 동작하는 Chrome 확장 프로그램입니다. 문제 페이지의 예제 입출력을 자동 추출하고, 사이드 패널에서 JavaScript 코드를 작성 및 실행할 수 있는 경량 IDE 환경을 제공합니다.

## 기능

- **예제 자동 추출**: 백준 문제 페이지의 예제 입출력을 자동으로 감지하여 테스트 케이스로 로드
- **사이드 패널 IDE**: 문제 페이지 우측에 코드 에디터, 실행 버튼, 테스트 케이스 영역 제공
- **JavaScript 코드 실행**: 샌드박스 iframe에서 안전하게 코드 실행 (Manifest V3 CSP 준수)
- **테스트 케이스 관리**: 자동 추출 + 커스텀 테스트 케이스 추가/수정/삭제 (최대 20개)
- **통과/실패 비교**: 기대 출력과 실제 출력을 비교하여 PASS/FAIL 표시
- **단축키 실행**: `Ctrl+Enter` / `Cmd+Enter`로 빠른 코드 실행

## 설치

1. Chrome에서 `chrome://extensions/` 접속
2. 우측 상단 **개발자 모드** 활성화
3. **"압축해제된 확장 프로그램을 로드합니다"** 클릭
4. `zeroBOJ` 디렉토리 선택

## 사용 방법

1. [백준 온라인 저지](https://www.acmicpc.net)에서 문제 페이지 접속
2. 확장 프로그램 아이콘 클릭 → 사이드 패널 열기
3. 예제 입출력이 자동으로 테스트 케이스로 로드됨
4. JavaScript 코드 작성 후 **Run** 버튼 또는 `Ctrl+Enter`로 실행
5. 실행 결과와 기대 출력 비교 확인

## 프로젝트 구조

```
zeroBOJ/
├── manifest.json           # Chrome Extension Manifest V3
├── background/
│   └── service-worker.js   # 백그라운드 서비스 워커 (메시지 중계)
├── content/
│   ├── content.js          # 콘텐츠 스크립트 (페이지 상호작용)
│   └── extractor.js        # 백준 예제 입출력 추출기
├── sidepanel/
│   ├── sidepanel.html      # 사이드 패널 UI
│   ├── sidepanel.js        # 사이드 패널 로직
│   └── sidepanel.css       # 스타일시트
├── editor/
│   ├── editor.js           # textarea 기반 코드 에디터
│   ├── runner.js           # 샌드박스 코드 실행 엔진
│   └── sandbox.html        # CSP 샌드박스 iframe
├── shared/
│   ├── messages.js         # 메시지 타입 및 통신 유틸리티
│   └── storage.js          # Chrome Storage 래퍼
├── icons/                  # 확장 프로그램 아이콘
└── tests/                  # Vitest 단위 테스트 (97개)
```

## 개발

### 요구사항

- Chrome 114+
- Node.js 18+ (테스트 실행용)

### 테스트 실행

```bash
npm install
npm test
```

### 아키텍처

```
Content Script <---> Service Worker <---> Side Panel
   (추출)            (중계)              (UI/실행)
```

- Content Script와 Side Panel은 직접 통신하지 않고 Service Worker를 경유
- 코드 실행은 Manifest V3 CSP를 우회하기 위해 sandboxed iframe + postMessage 방식 사용
- 모든 데이터는 브라우저 내에서 처리 (외부 서버 전송 없음)

## 기술 스택

- **Chrome Extension Manifest V3**
- **Vanilla JavaScript** (ES2022+, 빌드 도구 없음)
- **Vitest** (테스트 프레임워크)
- **Side Panel API** (Chrome 114+)

## 라이선스

MIT

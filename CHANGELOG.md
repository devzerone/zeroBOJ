# Changelog

## [1.0.0] - 2026-04-02

### Added

- 예제 입출력 자동 추출 (`content/extractor.js`)
  - 백준 문제 페이지 DOM에서 `sampledata` 블록 파싱
  - 다중 선택자 fallback 전략 (3단계)
  - 특수문자, 유니코드, 빈 줄 보존
- 사이드 패널 IDE UI (`sidepanel/`)
  - 코드 에디터 (textarea 기반, 탭/괄호 자동 닫기)
  - 실행 버튼 + `Ctrl+Enter` / `Cmd+Enter` 단축키
  - 테스트 케이스 목록 (PASS/FAIL/WAITING 상태 표시)
  - 커스텀 테스트 케이스 추가/수정/삭제 (최대 20개)
  - 빈 상태 안내 UI
- JavaScript 코드 실행 (`editor/runner.js`)
  - sandboxed iframe + postMessage 방식 (Manifest V3 CSP 준수)
  - `console.log`/`warn`/`error` 출력 캡처
  - 5초 실행 타임아웃
  - 런타임 에러 캡처 (SyntaxError, TypeError, ReferenceError 등)
  - 보안: `fetch`, `XMLHttpRequest`, `WebSocket`, `Worker`, `chrome` 등 차단
- Service Worker 메시지 중계 (`background/service-worker.js`)
  - Content Script <-> Side Panel 메시지 라우팅
  - 탭별 예제 데이터 캐시 (종료 시 자동 정리)
- Chrome Storage 래퍼 (`shared/storage.js`)
  - 문제별 코드 저장/불러오기
  - 사용자 설정 관리
- 메시지 통신 유틸리티 (`shared/messages.js`)
  - ES module export + 전역 객체 노출 (Content Script / Side Panel / 테스트 호환)
- 테스트 스위트 (97개 테스트, 7개 파일)
  - extractor: 10개 (DOM 파싱, fallback, 엣지 케이스)
  - content: 10개 (URL 파싱, 초기화, 메시지 전송)
  - editor: 11개 (코드 편집, 이벤트 핸들링)
  - runner: 25개 (실행, 타임아웃, 에러, 보안)
  - messages: 16개 (메시지 타입, 송수신)
  - storage: 16개 (CRUD, 설정, 문제 코드)
  - service-worker: 9개 (초기화, 메시지 라우팅)

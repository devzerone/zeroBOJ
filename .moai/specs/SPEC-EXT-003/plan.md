---
id: SPEC-EXT-003
version: "1.0.0"
status: draft
created: 2026-04-02
updated: 2026-04-02
author: zerone
priority: high
---

# SPEC-EXT-003: 구현 계획

## 1. 구현 단계

### Phase 1: 빌드 시스템 및 CodeMirror 6 기본 통합 (Priority High)

**목표**: esbuild 빌드 파이프라인 구축, textarea를 CodeMirror 6로 교체

**작업 항목**:

1. **package.json 생성**
   - 의존성: `codemirror`, `@codemirror/view`, `@codemirror/state`, `@codemirror/lang-javascript`, `@codemirror/commands`, `@codemirror/theme-one-dark`
   - 개발 의존성: `esbuild`, `vitest`
   - 스크립트: `build`, `watch`, `test`

2. **build.js (esbuild 설정)**
   - 진입점: `editor/editor-cm6-entry.js`
   - 출력: `dist/editor-bundle.js`
   - format: IIFE (Chrome Extension 호환)
   - tree-shaking 활성화
   - minify 옵션 (production)

3. **editor/editor.js 재작성**
   - 기존 `Editor` 클래스 내부를 CodeMirror 6로 교체
   - 퍼블릭 인터페이스 유지: `getCode()`, `setCode()`, `onCodeChange()`, `focus()`, `destroy()`
   - CodeMirror 6 초기화 로직은 별도 진입점(`editor-cm6-entry.js`)에서 처리
   - Editor 클래스는 CodeMirror 6의 래퍼 역할 수행
   - 기존 기능 보존: 탭 들여쓰기(2칸), 괄호 자동 닫기, 코드 변경 콜백

4. **sidepanel/sidepanel.html 수정**
   - textarea 제거, CodeMirror 마운트용 div로 교체
   - `dist/editor-bundle.js` 스크립트 참조 추가

5. **manifest.json 수정**
   - `web_accessible_resources`에 `dist/*` 추가 (필요시)

### Phase 2: 가상 파일 시스템 (Priority High)

**목표**: Chrome Storage 기반 가상 파일 시스템 구현

**작업 항목**:

1. **shared/filesystem.js 신규 생성**
   - `VirtualFileSystem` 클래스 구현
   - 파일 CRUD: readFile, writeFile, deleteFile, listDir, exists, mkdir, stat
   - 메모리 내 파일 트리 데이터 구조 관리
   - Chrome Storage 영속화 연동
   - 경로 정규화 및 보안 검증 (순회 공격 방지)
   - 파일 크기 제한 검증 (1MB 단일, 5MB 전체)
   - 문제 ID 기반 인스턴스 격리

2. **shared/storage.js 확장**
   - `getVFS(problemId)` 메서드 추가
   - `saveVFS(problemId, data)` 메서드 추가
   - 기존 `getProblemCode`, `saveProblemCode`와의 통합 고려

### Phase 3: /dev/stdin 시뮬레이션 및 fs 모킹 (Priority High)

**목표**: 샌드박스 내 Node.js 스타일 fs 모듈 지원

**작업 항목**:

1. **editor/sandbox.html 수정**
   - `require` 함수 모킹 추가
   - `fs.readFileSync` 모킹 구현:
     - `/dev/stdin` 및 fd 0 -> 테스트 케이스 입력 데이터
     - 상대 경로 -> 가상 파일 시스템 데이터에서 조회
   - postMessage 프로토콜 확장: `virtualFiles` 필드 수신
   - 기존 `input` 글로벌 변수 방식과의 후방 호환 유지
   - `ENOENT` 에러 발생 로직

2. **editor/runner.js 수정**
   - `run()` 메서드 시그니처 확장: `virtualFiles` 파라미터 추가
   - postMessage 전송 시 `virtualFiles` 필드 포함
   - 기존 `input` 파라미터와의 호환성 유지

### Phase 4: 파일 트리 UI (Priority Medium)

**목표**: 사이드 패널 내 파일 트리 컴포넌트 구현

**작업 항목**:

1. **shared/file-tree.js 신규 생성**
   - `FileTree` 클래스 구현 (Custom Element 또는 DOM 조작)
   - 파일 트리 렌더링 (파일 아이콘, 디렉토리 아이콘)
   - 파일 클릭 이벤트 처리 (파일 선택 콜백)
   - 파일 생성 UI (이름 입력)
   - 파일 삭제 UI (삭제 버튼)
   - main.js 삭제 방지 로직
   - 수정 상태 표시 (dot indicator)
   - 접기/펼치기 토글

2. **sidepanel/sidepanel.html 수정**
   - 파일 트리 컨테이너 요소 추가 (에디터 영역 상단)
   - 토글 버튼 추가

3. **sidepanel/sidepanel.css 수정**
   - 파일 트리 스타일 (트리 구조, 아이콘, hover, active 상태)
   - 파일 트리 + 에디터 + 테스트 케이스 레이아웃 조정
   - 접힌/펼친 상태 스타일

### Phase 5: 멀티 파일 편집 통합 (Priority Medium)

**목표**: SidePanel과 가상 파일 시스템, 파일 트리, 에디터 간 통합

**작업 항목**:

1. **sidepanel/sidepanel.js 수정**
   - `VirtualFileSystem` 인스턴스 관리
   - `FileTree` 컴포넌트 초기화
   - 파일 선택 시 에디터 내용 전환 로직
   - 실행 시 가상 파일 시스템 데이터를 Runner에 전달
   - 파일 간 의존성(상대 경로 require) 지원을 위한 데이터 준비
   - 자동 저장 로직 (파일 전환 시, 실행 시)

---

## 2. 기술 스택

### 2.1 추가 의존성

| 패키지                      | 버전        | 용도                              | 크기 (tree-shaken) |
|----------------------------|------------|-----------------------------------|-------------------|
| `codemirror`               | ^6.0.1     | CodeMirror 6 기본 설정 번들        | 포함됨             |
| `@codemirror/view`         | ^6.36.0    | 에디터 뷰 렌더링                   | ~50KB             |
| `@codemirror/state`        | ^6.5.0     | 에디터 상태 관리                    | ~30KB             |
| `@codemirror/lang-javascript` | ^6.2.0  | JavaScript 구문 강조               | ~30KB             |
| `@codemirror/commands`     | ^6.8.0     | 기본 키바인딩 및 명령              | ~20KB             |
| `@codemirror/theme-one-dark` | ^6.1.0   | 다크 테마 (선택적)                 | ~5KB              |
| `esbuild`                  | ^0.25.0    | 빌드 도구 (devDependency)          | N/A               |

**총 예상 번들 크기**: ~160KB (minified, tree-shaken)

### 2.2 빌드 시스템

```javascript
// build.js (esbuild 설정)
const esbuild = require('esbuild');

esbuild.build({
  entryPoints: ['editor/editor-cm6-entry.js'],
  bundle: true,
  minify: true,
  format: 'IIFE',
  outfile: 'dist/editor-bundle.js',
  treeShaking: true,
  target: ['chrome114'],
});
```

### 2.3 런타임 환경

- Chrome Extension Manifest V3
- Chrome 114+ (Side Panel API)
- ES2022+ (기존과 동일)
- 빌드된 IIFE 번들 + ES Module (sidepanel.js 등 기존 모듈)

---

## 3. 파일별 변경 사항

### 3.1 신규 파일

| 파일                          | 모듈      | 설명                                        |
|-------------------------------|----------|---------------------------------------------|
| `package.json`                | 빌드     | npm 의존성 및 스크립트 정의                   |
| `build.js`                    | 빌드     | esbuild 설정 파일                            |
| `editor/editor-cm6-entry.js`  | EXT-CM6  | CodeMirror 6 초기화 진입점 (번들링 대상)      |
| `shared/filesystem.js`        | EXT-VFS  | 가상 파일 시스템 모듈                         |
| `shared/file-tree.js`         | EXT-FTREE| 파일 트리 UI 컴포넌트                         |
| `dist/editor-bundle.js`       | 빌드     | 빌드 출력물 (gitignore)                       |
| `tests/filesystem.test.js`    | 테스트   | 가상 파일 시스템 단위 테스트                  |
| `tests/file-tree.test.js`     | 테스트   | 파일 트리 UI 단위 테스트                      |

### 3.2 수정 파일

| 파일                          | 모듈          | 변경 유형  | 변경 내용                                    |
|-------------------------------|--------------|-----------|----------------------------------------------|
| `editor/editor.js`            | EXT-CM6      | Major      | textarea 로직을 CodeMirror 6 래퍼로 교체       |
| `editor/runner.js`            | EXT-STDIN    | Enhancement| virtualFiles 파라미터 추가, postMessage 확장  |
| `editor/sandbox.html`         | EXT-STDIN    | Enhancement| fs 모듈 모킹, require 함수 추가               |
| `sidepanel/sidepanel.html`    | EXT-CM6, FTREE| Major    | textarea -> div 교체, 파일 트리 컨테이너 추가  |
| `sidepanel/sidepanel.js`      | EXT-MULTI    | Major      | VFS/FTREE 통합, 다중 파일 편집 로직            |
| `sidepanel/sidepanel.css`     | EXT-FTREE    | Enhancement| 파일 트리 스타일, 레이아웃 조정               |
| `shared/storage.js`           | EXT-VFS      | Enhancement| VFS 영속화 메서드 추가                        |
| `manifest.json`               | EXT-CM6      | Minor      | web_accessible_resources 업데이트             |
| `.gitignore`                  | 빌드         | Minor      | `dist/`, `node_modules/` 추가                 |
| `tests/editor.test.js`        | EXT-CM6      | Update     | CodeMirror 6 래퍼에 맞게 테스트 업데이트       |
| `tests/runner.test.js`        | EXT-STDIN    | Enhancement| fs 모킹 관련 테스트 케이스 추가                |

---

## 4. 위험 분석

### 4.1 기술적 위험

| 위험                          | 확률  | 영향  | 대응 전략                                              |
|-------------------------------|------|------|--------------------------------------------------------|
| CodeMirror 6 CSP 충돌         | 중간 | 높음 | 샌드박스가 아닌 일반 페이지에서 로드 확인; 인라인 스타일 CSP 허용 여부 검증 |
| 번들 크기 초과 (200KB)         | 낮음 | 중간 | 불필요한 확장 제거, @codemirror/theme-one-dark 제외 고려    |
| 기존 테스트 호환성 깨짐        | 높음 | 중간 | Editor 인터페이스 유지, 테스트 먼저 수정 후 구현             |
| 사이드 패널 레이아웃 공간 부족  | 중간 | 중간 | 파일 트리 접기/펼치기, 최소 너비 300px에서 동작 보장        |
| Chrome Storage 용량 초과      | 낮음 | 낮음 | 파일 크기 제한(1MB/5MB)으로 사전 방지                      |

### 4.2 마이그레이션 위험

| 위험                          | 확률  | 영향  | 대응 전략                                              |
|-------------------------------|------|------|--------------------------------------------------------|
| textarea에서 CodeMirror 전환 시 데이터 손실 | 낮음 | 높음 | 마이그레이션 시 기존 Chrome Storage 데이터 자동 변환   |
| 기존 `input` 변수 방식 미지원   | 낮음 | 높음 | 후방 호환 레이어 유지 (sandbox.html에서 input 변수 계속 제공) |
| 샌드박스 postMessage 프로토콜 변경 | 중간 | 중간 | 새 필드 추가 방식으로 기존 필드 유지 (v1 호환)          |

---

## 5. 테스트 전략

### 5.1 단위 테스트

| 테스트 파일                | 대상 모듈     | 테스트 수 (예상) | 핵심 테스트 항목                          |
|---------------------------|--------------|----------------|------------------------------------------|
| tests/editor.test.js      | EXT-CM6      | 15-20          | 인터페이스 호환, 구문 강조, 키바인딩       |
| tests/filesystem.test.js  | EXT-VFS      | 20-25          | CRUD, 경로 순회 방지, 크기 제한, 영속화   |
| tests/file-tree.test.js   | EXT-FTREE    | 10-15          | 렌더링, 파일 선택, 생성/삭제, main.js 보호 |
| tests/runner.test.js      | EXT-STDIN    | 10-15 (추가)   | fs 모킹, /dev/stdin, require, 후방 호환   |

### 5.2 통합 테스트

- 파일 트리 선택 -> 에디터 내용 전환 -> 코드 실행 흐름
- 가상 파일 시스템 저장 -> Chrome Storage 확인 -> 재로드
- 다중 파일: main.js + utils.js -> require('./utils.js') 실행

### 5.3 회귀 테스트

- 기존 97개 테스트가 모두 통과해야 함
- 특히 editor.test.js, runner.test.js는 높은 우선순위로 검증

### 5.4 테스트 환경

- Vitest + jsdom (기존과 동일)
- CodeMirror 6 모킹: EditorView 생성을 mock하여 jsdom에서 테스트
- Chrome Storage API 모킹: 기존 모킹 유틸리티 활용
- DOM 테스트: 파일 트리 렌더링 검증

---

## 6. 마일스톤

### Primary Goal (Phase 1-3)

- CodeMirror 6 에디터로 교체 완료
- 가상 파일 시스템 구현 및 Chrome Storage 영속화
- /dev/stdin 시뮬레이션 (fs 모킹) 구현
- 기존 테스트 모두 통과

### Secondary Goal (Phase 4-5)

- 파일 트리 UI 컴포넌트 구현
- 멀티 파일 편집 통합
- 접기/펼치기 토글
- 파일 간 의존성(require) 지원

### Final Goal

- 전체 기능 통합 테스트 통과
- 성능 기준 충족 (에디터 로딩 500ms, 번들 크기 200KB 이하)
- 보안 검증 완료

### Optional Goal

- 다크 테마 지원 (@codemirror/theme-one-dark)
- 파일 이름 변경 기능
- 디렉토리 생성 기능

# SPEC-EXT-004 Research: React + Tailwind v4 Migration

## Executive Summary

Deep analysis of zeroBOJ's rendering layer for migration from vanilla JS/DOM to React + Tailwind CSS v4.

## 1. DOM Manipulation Inventory

### 1.1 sidepanel/sidepanel.js (Primary Migration Target)

**DOM Selection**: `getElementById`, `querySelector` for editor-area, file-tree-content, run-btn, add-test-case-btn

**innerHTML Usage**:
- Test case rendering (lines 279-342): Complex HTML template injection with status badges, input/output areas, execution results
- Empty state display: Dynamic message with add button

**createElement Usage**:
- Test case items with nested elements (header, body, status badges, delete buttons)

**Event Listeners**:
- File tree toggle/add clicks
- Run button click
- Add test case click
- Per-test-case delete/input/expected-output change events
- Chrome message handler for test case updates

**Style Manipulation**:
- File tree collapse: `content.style.display` toggle
- Toggle button text: `\u25BC` / `\u25B6`

### 1.2 shared/file-tree.js (Full DOM Component)

**createElement Heavy**: File items, name spans, modified dots, delete buttons, creation input
**innerHTML**: Container clearing, message display
**Event Listeners**: Item clicks, delete clicks, keydown (Enter/Escape) for file creation, blur
**Style Toggles**: Modified dot display, active class, message auto-removal

### 1.3 editor/editor.js (Minimal DOM)

**DOM Interaction**: Removes existing textarea, mounts CodeMirror 6 via `initCodeMirror(container, options)`
**React Integration**: Clean mount/unmount lifecycle, well-suited for React wrapper

## 2. State Management Analysis

### SidePanel State
- `testCases[]`: Array of {id, input, expectedOutput, actualOutput, status, executionTime}
- `isRunning`: Boolean
- `activeFile`: String path
- `problemId`: String
- `vfs`: VirtualFileSystem instance
- `fileTree`: FileTree instance

### FileTree State
- `files[]`: Sorted file path array
- `activeFile`: String
- `modifiedFiles`: Set of paths

### Persistence
- Chrome Storage via `shared/storage.js` (saveVFS, getVFS, saveCode, getCode)
- VFS serialization via `toJSON()/fromJSON()`

## 3. CSS Analysis (sidepanel.css)

**CSS Variables (22 tokens)**: Colors (8), spacing (4), fonts (2), borders, shadows
**Layout**: Flex column, 3-column file-tree/editor/tests layout
**Component Classes**: 30+ CSS classes for file tree, test cases, status badges, controls

### Tailwind v4 Mapping
- Colors → Tailwind design tokens with `@theme`
- Spacing → Standard Tailwind scale
- Status colors → Custom theme extension (pass/fail/waiting)
- Fonts → Tailwind font families

## 4. Component Decomposition

```
App
├── Header (problem title, ID)
├── FileTreeSection
│   ├── FileTreeHeader (title, toggle, add button)
│   └── FileTree
│       ├── FileItem (name, modified dot, delete button)
│       └── FileCreateInput (inline new file input)
├── EditorSection (CodeMirror 6 React wrapper)
├── ControlBar (Run button, shortcut hint)
└── TestCasesSection
    ├── EmptyState
    ├── TestCaseItem
    │   ├── TestCaseHeader (ID, status badge, execution time, delete)
    │   ├── TestCaseBody (input textarea, expected output textarea)
    │   └── TestCaseResult (actual output display)
    └── AddTestCaseButton
```

## 5. Build System Impact

### Current
- esbuild IIFE bundle for CodeMirror 6 (197KB)
- No build for sidepanel (direct ES module)
- Vitest for testing

### Required Changes
- Vite + React plugin for JSX compilation
- Tailwind CSS v4 PostCSS integration
- Separate bundles: content scripts (IIFE), sidepanel (React app), background (IIFE)
- CodeMirror 6 integration via @codemirror/react or custom hook

## 6. Chrome Extension CSP Constraints

- No inline scripts/styles → React build must output external bundles
- `sandbox` pages (sandbox.html) exempt from CSP but need separate handling
- Side panel loads as HTML page → React app entry point
- Content scripts remain vanilla JS (no React in content scripts)
- Service worker remains vanilla JS

## 7. Risks

1. **Bundle size**: React + ReactDOM adds ~130KB gzipped. Target: total < 500KB
2. **CSP compliance**: React dev mode uses eval() → must use production builds
3. **CodeMirror 6**: Need careful React wrapper to avoid re-render issues
4. **Content script boundary**: Content scripts stay vanilla; message passing unchanged
5. **Test migration**: 149 existing tests need React component test adaptation

## 8. Migration Scope

### In Scope (React + Tailwind migration)
- sidepanel/sidepanel.js → React components + hooks
- sidepanel/sidepanel.html → React entry point
- sidepanel/sidepanel.css → Tailwind v4 utility classes
- shared/file-tree.js → React FileTree component

### Out of Scope (remain vanilla)
- content/ scripts (DOM-based, no React)
- background/service-worker.js (Service Worker, no DOM)
- shared/messages.js (pure utility)
- shared/storage.js (pure utility)
- shared/filesystem.js (pure utility, no DOM)
- editor/runner.js (sandbox execution)
- editor/sandbox.html (CSP sandbox)
- editor/editor-cm6-entry.js (bundled separately as IIFE)

## 9. Migration Order Recommendation

1. Build system setup (Vite + React + Tailwind v4)
2. React entry point + App shell
3. Header + ControlBar (simple components)
4. FileTree component (shared/file-tree.js → React)
5. TestCases component (most complex DOM manipulation)
6. CodeMirror 6 React wrapper
7. Integration + message passing hooks
8. Test migration

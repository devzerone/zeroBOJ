# Research: SPEC-EXT-003

## Architecture Analysis

### Current State

**Editor**: Simple textarea-based (`editor/editor.js:4-84`)
- Class `Editor` wrapping `<textarea>` element
- Basic features: tab insertion, bracket auto-closing, change callbacks
- No syntax highlighting, line numbers, or language support

**Runner**: Sandboxed iframe execution (`editor/runner.js:1-243`)
- `CodeRunner` class with dual execution paths:
  - Chrome Extension: sandboxed iframe + postMessage (line 172-181)
  - Test environment: `new Function()` fallback (line 187-226)
- Input via global `input` variable (line 46 in sandbox.html)
- 5-second timeout enforcement

**Side Panel**: Main UI orchestration (`sidepanel/sidepanel.js:1-283`)
- `SidePanel` class managing editor, runner, and test cases
- Sequential test execution (line 145-162)
- Chrome message passing for example extraction

### Key Integration Points

```
sidepanel.html
  ├── Editor (textarea-based) → getCode() / setCode()
  ├── CodeRunner → run(code, input)
  │     └── sandbox.html (iframe)
  │           └── new Function(console, wrappedCode)
  └── Test Cases → [{id, input, expectedOutput, actualOutput, status}]
```

### Technology Stack

- Chrome Extension Manifest V3
- Vanilla JavaScript (ES modules)
- No build system (direct file references)
- Vitest for testing (97 tests passing)
- No CSS framework

## Reference: CodeMirror 6 in Chrome Extensions

### Compatibility
- CodeMirror 6 is pure JavaScript with no DOM framework dependency
- Compatible with Manifest V3 CSP when bundled properly
- Tree-shaking support for minimal bundle size
- Supports multiple language modes via @codemirror/lang-* packages

### Key Packages
- `@codemirror/state`: Editor state management
- `@codemirror/view`: DOM rendering
- `@codemirror/commands`: Default keybindings
- `@codemirror/lang-javascript`: JS syntax highlighting
- `@codemirror/lang-python`: Python syntax highlighting (future)
- `@codemirror/theme-one-dark`: Dark theme

### Bundle Size
- Core: ~130KB minified
- With JS language: ~160KB
- With Python language: ~200KB
- Acceptable for Chrome Extension side panel

### Integration Pattern
```javascript
import { EditorView, basicSetup } from "codemirror";
import { javascript } from "@codemirror/lang-javascript";

const view = new EditorView({
  doc: "// code here",
  extensions: [basicSetup, javascript()],
  parent: document.querySelector(".editor-area"),
});
```

## Reference: Virtual File System

### Requirements
- In-memory file tree with directory hierarchy
- Chrome Storage persistence (problem-scoped)
- File CRUD operations
- stdin simulation from file content

### Data Structure
```javascript
const fileTree = {
  name: "project",
  type: "directory",
  children: [
    { name: "main.js", type: "file", content: "..." },
    { name: "input.txt", type: "file", content: "1 2 3" },
  ],
};
```

### /dev/stdin Simulation
- Mock `fs` module in sandbox environment
- `fs.readFileSync("/dev/stdin", "utf-8")` returns test case input
- `fs.readFileSync("./input.txt")` reads from virtual file system
- Backward compatible with existing `input` global variable

### Existing Patterns
- `shared/storage.js`: Chrome Storage API wrapper (can be extended)
- `editor/runner.js`: Code execution with input injection (line 77-95)
- `editor/sandbox.html`: Wrapped code execution with variable injection (line 45-56)

## Risks and Constraints

### Technical Risks
1. **Bundle Size**: CodeMirror 6 adds ~160KB. Must use tree-shaking build step.
2. **Build System**: Current project has no bundler. Need to add esbuild or Rollup.
3. **CSP Compliance**: CodeMirror 6 uses inline styles. Must verify CSP compatibility.
4. **Side Panel Width**: File tree + editor in narrow panel (~400px). Layout challenge.

### Security Considerations
1. Virtual file system must not expose real file system
2. Mocked `fs` module must be scoped to sandbox only
3. File content must be validated before execution
4. Path traversal prevention in virtual file system

### Compatibility
- Chrome 114+ (Side Panel API)
- CodeMirror 6 requires modern browser APIs
- No mobile support needed (Side Panel limitation)

## Recommendations

1. **Build System**: Add esbuild for CodeMirror 6 bundling and tree-shaking
2. **Editor Module**: Replace `Editor` class with CodeMirror 6 wrapper maintaining same API
3. **File System Module**: New module with virtual file tree data structure and Chrome Storage persistence
4. **File Tree UI**: New component in sidepanel with collapsible directory tree
5. **Runner Enhancement**: Add `fs` module mocking in sandbox.html for `/dev/stdin` support
6. **Backward Compatibility**: Keep existing `input` variable alongside new `fs.readFileSync`

## Affected Files

| File | Change Type | Description |
|------|------------|-------------|
| `editor/editor.js` | Major Rewrite | Replace textarea with CodeMirror 6 |
| `editor/runner.js` | Enhancement | Add fs module mocking support |
| `editor/sandbox.html` | Enhancement | Add fs mock implementation |
| `sidepanel/sidepanel.html` | Major Update | Add file tree UI structure |
| `sidepanel/sidepanel.js` | Major Update | Integrate file tree, multi-file editing |
| `sidepanel/sidepanel.css` | Major Update | File tree + editor layout styles |
| `shared/storage.js` | Enhancement | Add file tree persistence methods |
| `shared/filesystem.js` | New File | Virtual file system module |
| `shared/file-tree.js` | New File | File tree UI component |
| `build.js` | New File | esbuild configuration for CodeMirror bundling |
| `manifest.json` | Minor Update | Add build output references |
| `package.json` | New File | NPM dependencies (CodeMirror, esbuild) |

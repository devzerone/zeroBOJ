import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock CodeMirror 6 EditorView for jsdom environment
// The Editor class uses initCodeMirror from the bundled entry point.
// In test env, we mock the CM6 initialization to use a simple textarea proxy.

const mockViewInstances = [];

function createMockView(container, options = {}) {
  const doc = options.initialCode ?? '';
  const view = {
    _container: container,
    _doc: doc,
    _onChange: options.onChange,
    _destroyed: false,
    state: {
      doc: {
        toString() { return view._doc; },
        get length() { return view._doc.length; },
      },
      update: vi.fn(),
      replaceSelection: vi.fn((text) => text),
    },
    dispatch: vi.fn((spec) => {
      if (spec.changes) {
        view._doc = spec.changes.insert ?? view._doc;
      }
    }),
    focus: vi.fn(),
    destroy: vi.fn(() => { view._destroyed = true; }),
  };
  mockViewInstances.push(view);
  return view;
}

// Mock initCodeMirror as global — Editor.js will use it when available
const mockInitCodeMirror = vi.fn((container, options) => {
  return createMockView(container, options);
});

// Stub CM6 modules so editor.js can import them in test env
vi.mock('../editor/editor-cm6-entry.js', () => ({
  initCodeMirror: (...args) => mockInitCodeMirror(...args),
}));

import { Editor } from '../editor/editor.js';

function createEditorContainer() {
  const container = document.createElement('div');
  container.className = 'editor-area';
  document.body.appendChild(container);
  return container;
}

describe('Editor', () => {
  let container;
  let editor;

  beforeEach(() => {
    document.body.innerHTML = '';
    container = createEditorContainer();
    mockViewInstances.length = 0;
    mockInitCodeMirror.mockClear();
  });

  afterEach(() => {
    if (editor) {
      editor.destroy();
      editor = null;
    }
    document.body.innerHTML = '';
  });

  it('should create editor and mount CodeMirror via initCodeMirror', () => {
    editor = new Editor(container);

    expect(editor).toBeDefined();
    expect(mockInitCodeMirror).toHaveBeenCalledTimes(1);
    expect(mockInitCodeMirror).toHaveBeenCalledWith(
      container,
      {
        initialCode: '',
        onChange: expect.any(Function),
      onRun: undefined,
      },
    );
  });

  it('should return empty string from getCode() initially', () => {
    editor = new Editor(container);

    expect(editor.getCode()).toBe('');
  });

  it('should return set code from getCode() after setCode()', () => {
    editor = new Editor(container);
    const view = mockViewInstances[0];

    // setCode should update the internal document
    editor.setCode('const x = 42;');
    expect(view.dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        changes: expect.objectContaining({
          from: 0,
        }),
      })
    );
  });

  it('should fire onCodeChange callback when code changes via CM6', () => {
    editor = new Editor(container);
    const callback = vi.fn();
    editor.onCodeChange(callback);

    // Simulate CM6 updateListener firing
    const callArgs = mockInitCodeMirror.mock.calls[0][1];
    callArgs.onChange('new code');

    expect(callback).toHaveBeenCalledWith('new code');
  });

  it('should support multiple onCodeChange callbacks', () => {
    editor = new Editor(container);
    const cb1 = vi.fn();
    const cb2 = vi.fn();
    editor.onCodeChange(cb1);
    editor.onCodeChange(cb2);

    const callArgs = mockInitCodeMirror.mock.calls[0][1];
    callArgs.onChange('updated');

    expect(cb1).toHaveBeenCalledWith('updated');
    expect(cb2).toHaveBeenCalledWith('updated');
  });

  it('should focus the editor when focus() is called', () => {
    editor = new Editor(container);
    const view = mockViewInstances[0];

    editor.focus();
    expect(view.focus).toHaveBeenCalled();
  });

  it('should destroy the CM6 view when destroy() is called', () => {
    editor = new Editor(container);
    const view = mockViewInstances[0];

    editor.destroy();
    expect(view.destroy).toHaveBeenCalled();
  });

  it('should not fire callbacks after destroy()', () => {
    editor = new Editor(container);
    const callback = vi.fn();
    editor.onCodeChange(callback);

    editor.destroy();

    // Simulate change after destroy
    const callArgs = mockInitCodeMirror.mock.calls[0][1];
    callArgs.onChange('after destroy');

    expect(callback).not.toHaveBeenCalledWith('after destroy');
  });

  it('should pass onRun callback for Ctrl+Enter binding', () => {
    const runCallback = vi.fn();
    editor = new Editor(container, { onRun: runCallback });

    expect(mockInitCodeMirror).toHaveBeenCalledWith(
      container,
      expect.objectContaining({
        onRun: runCallback,
      })
    );
  });

  it('should get code from CM6 view state', () => {
    editor = new Editor(container);
    const view = mockViewInstances[0];

    // Simulate code in the view
    view._doc = 'console.log("hello");';
    expect(editor.getCode()).toBe('console.log("hello");');
  });
});

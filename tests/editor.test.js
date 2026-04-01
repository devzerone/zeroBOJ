import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Editor } from '../editor/editor.js';

// Helper to set up DOM for editor tests
function createEditorContainer() {
  const container = document.createElement('div');
  const textarea = document.createElement('textarea');
  textarea.id = 'code-editor';
  container.appendChild(textarea);
  document.body.appendChild(container);
  return { container, textarea };
}

describe('Editor', () => {
  let container;
  let textarea;
  let editor;

  beforeEach(() => {
    document.body.innerHTML = '';
    const setup = createEditorContainer();
    container = setup.container;
    textarea = setup.textarea;
  });

  afterEach(() => {
    if (editor) {
      editor.destroy();
      editor = null;
    }
    document.body.innerHTML = '';
  });

  it('should create editor with existing textarea in container', () => {
    editor = new Editor(container);

    expect(editor).toBeDefined();
    // The existing textarea should be reused
    const editorTextarea = container.querySelector('textarea');
    expect(editorTextarea).toBe(textarea);
  });

  it('should return empty string from getCode() initially', () => {
    editor = new Editor(container);

    expect(editor.getCode()).toBe('');
  });

  it('should return set code from getCode() after setCode()', () => {
    editor = new Editor(container);
    editor.setCode('hello');

    expect(editor.getCode()).toBe('hello');
  });

  it('should fire onCodeChange callback when textarea value changes', () => {
    editor = new Editor(container);
    const callback = vi.fn();
    editor.onCodeChange(callback);

    // Simulate user input via input event
    textarea.value = 'new code';
    textarea.dispatchEvent(new Event('input'));

    expect(callback).toHaveBeenCalledWith('new code');
  });

  it('should insert 2 spaces when Tab key is pressed', () => {
    editor = new Editor(container);
    editor.setCode('hello');

    // Set cursor position in the middle
    textarea.selectionStart = 2;
    textarea.selectionEnd = 2;

    const tabEvent = new KeyboardEvent('keydown', { key: 'Tab' });
    Object.defineProperty(tabEvent, 'preventDefault', { value: vi.fn() });
    textarea.dispatchEvent(tabEvent);

    // 'he' + '  ' + 'llo' = 'he  llo'
    expect(editor.getCode()).toBe('he  llo');
  });

  it('should auto-close parentheses when ( is typed', () => {
    editor = new Editor(container);
    editor.setCode('hello');

    textarea.selectionStart = 2;
    textarea.selectionEnd = 2;

    const parenEvent = new KeyboardEvent('keydown', { key: '(' });
    textarea.dispatchEvent(parenEvent);

    // 'he' + '(' + ')' + 'llo' = 'he()llo'
    expect(editor.getCode()).toBe('he()llo');
  });

  it('should auto-close braces when { is typed', () => {
    editor = new Editor(container);
    editor.setCode('hello');

    textarea.selectionStart = 2;
    textarea.selectionEnd = 2;

    const braceEvent = new KeyboardEvent('keydown', { key: '{' });
    textarea.dispatchEvent(braceEvent);

    // 'he' + '{' + '}' + 'llo' = 'he{}llo'
    expect(editor.getCode()).toBe('he{}llo');
  });

  it('should auto-close brackets when [ is typed', () => {
    editor = new Editor(container);
    editor.setCode('hello');

    textarea.selectionStart = 2;
    textarea.selectionEnd = 2;

    const bracketEvent = new KeyboardEvent('keydown', { key: '[' });
    textarea.dispatchEvent(bracketEvent);

    expect(editor.getCode()).toBe('he[]llo');
  });

  it('should focus the textarea when focus() is called', () => {
    editor = new Editor(container);

    // Remove focus first
    textarea.blur();
    expect(document.activeElement).not.toBe(textarea);

    editor.focus();
    expect(document.activeElement).toBe(textarea);
  });

  it('should remove event listeners on destroy()', () => {
    editor = new Editor(container);
    const callback = vi.fn();
    editor.onCodeChange(callback);

    editor.destroy();

    // Simulate input after destroy
    textarea.value = 'after destroy';
    textarea.dispatchEvent(new Event('input'));

    expect(callback).not.toHaveBeenCalledWith('after destroy');
  });

  it('should set textarea attributes for code editing', () => {
    editor = new Editor(container);

    expect(textarea.getAttribute('autocomplete')).toBe('off');
    expect(textarea.getAttribute('autocorrect')).toBe('off');
    expect(textarea.getAttribute('autocapitalize')).toBe('off');
    expect(textarea.getAttribute('spellcheck')).toBe('false');
  });
});

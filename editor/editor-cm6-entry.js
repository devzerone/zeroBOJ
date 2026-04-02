// @MX:NOTE - CodeMirror 6 editor entry point for Chrome extension bundling
// @MX:SPEC: SPEC-EXT-003
// Provides initCodeMirror() for creating a CM6 editor instance.
// Bundled via esbuild into dist/editor-bundle.js as IIFE.

import { EditorView, keymap } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { javascript } from '@codemirror/lang-javascript';
import {
  defaultKeymap,
  indentWithTab,
  history,
  historyKeymap,
} from '@codemirror/commands';
import {
  lineNumbers,
  highlightActiveLineGutter,
  highlightSpecialChars,
  drawSelection,
  dropCursor,
  rectangularSelection,
  crosshairCursor,
  highlightActiveLine,
  bracketMatching,
  closeBrackets,
  closeBracketsKeymap,
  indentOnInput,
} from '@codemirror/language';
import { highlightSelectionMatches } from '@codemirror/search';

/**
 * Initialize a CodeMirror 6 editor in the given container element.
 * @param {HTMLElement} container - DOM element to mount the editor into
 * @param {object} [options] - Optional configuration
 * @param {string} [options.initialCode=''] - Initial code content
 * @param {Function} [options.onChange] - Callback fired when code changes
 * @param {Function} [options.onRun] - Callback for Ctrl+Enter / Cmd+Enter
 * @returns {EditorView} The CodeMirror EditorView instance
 */
export function initCodeMirror(container, options = {}) {
  const {
    initialCode = '',
    onChange,
    onRun,
  } = options;

  const runBinding = onRun
    ? keymap.of([{
        key: 'Mod-Enter',
        run: () => { onRun(); return true; },
      }])
    : [];

  const extensions = [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightSpecialChars(),
    history(),
    drawSelection(),
    dropCursor(),
    EditorState.allowMultipleSelections.of(true),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    rectangularSelection(),
    crosshairCursor(),
    highlightActiveLine(),
    highlightSelectionMatches(),
    keymap.of([
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...historyKeymap,
      indentWithTab,
    ]),
    javascript(),
    EditorState.tabSize.of(2),
    // Tab inserts 2 spaces
    keymap.of([{
      key: 'Tab',
      run: (view) => {
        view.dispatch(view.state.update(view.state.replaceSelection('  ')));
        return true;
      },
    }]),
    runBinding,
    EditorView.updateListener.of((update) => {
      if (update.docChanged && typeof onChange === 'function') {
        onChange(update.state.doc.toString());
      }
    }),
    EditorView.theme({
      '&': {
        height: '100%',
        fontSize: '13px',
        fontFamily: 'var(--font-mono, monospace)',
      },
      '.cm-scroller': { overflow: 'auto' },
    }),
  ];

  const state = EditorState.create({
    doc: initialCode,
    extensions,
  });

  const view = new EditorView({
    state,
    parent: container,
  });

  return view;
}

// Expose globally for IIFE bundle (Chrome Extension context)
if (typeof window !== 'undefined') {
  window.ZeroBOJEditor = { initCodeMirror };
}

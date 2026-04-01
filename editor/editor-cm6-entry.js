// @MX:NOTE: CodeMirror 6 editor entry point for Chrome extension
// @MX:SPEC: SPEC-EXT-003 TASK-006 will expand this module
// Provides initCodeMirror() for creating a minimal CM6 editor instance in a container element.
// Core view+state only; additional features loaded via extensions option.

import { EditorView, keymap } from '@codemirror/view';
import { EditorState } from '@codemirror/state';

/** Custom tab indent key binding to avoid pulling in heavy @codemirror/commands */
const indentWithTab = keymap.of([{
  key: 'Tab',
  run: (view) => {
    view.dispatch(view.state.update(view.state.replaceSelection('  ')));
    return true;
  },
}]);

/**
 * Initialize a CodeMirror 6 editor in the given container element.
 * @param {HTMLElement} container - DOM element to mount the editor into
 * @param {object} [options] - Optional configuration
 * @param {string} [options.initialCode=''] - Initial code content
 * @param {Function} [options.onChange] - Callback fired when code changes
 * @param {Array} [options.extensions=[]] - Additional CM6 extensions
 *   (e.g. javascript() from @codemirror/lang-javascript, history from @codemirror/commands,
 *    drawSelection, bracketMatching, etc.)
 * @returns {EditorView} The CodeMirror EditorView instance
 */
export function initCodeMirror(container, options = {}) {
  const { initialCode = '', onChange, extensions: extraExtensions = [] } = options;

  const extensions = [
    indentWithTab,
    EditorView.updateListener.of((update) => {
      if (update.docChanged && typeof onChange === 'function') {
        onChange(update.state.doc.toString());
      }
    }),
    EditorView.theme({
      '&': { height: '100%' },
      '.cm-scroller': { overflow: 'auto' },
    }),
    ...extraExtensions,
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

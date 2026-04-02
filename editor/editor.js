// CodeMirror 6 wrapper editor module
// Provides the same public interface as the original textarea Editor
// Internally delegates to CodeMirror 6 EditorView

import { initCodeMirror } from './editor-cm6-entry.js';

export class Editor {
  /**
   * @param {HTMLElement} container - DOM element to mount the editor into
   * @param {Object} [options] - Configuration options
   * @param {Function} [options.onRun] - Callback for Ctrl+Enter / Cmd+Enter
   */
  constructor(container, options = {}) {
    this._container = container;
    this._view = null;
    this._changeCallbacks = [];
    this._onRun = options.onRun || null;

    // Remove existing textarea if present
    const existingTextarea = container.querySelector('textarea');
    if (existingTextarea) {
      existingTextarea.remove();
    }

    this._view = initCodeMirror(container, {
      initialCode: '',
      onChange: (code) => this._handleChange(code),
      onRun: this._onRun || undefined,
    });
  }

  getCode() {
    return this._view.state.doc.toString();
  }

  setCode(code) {
    this._view.dispatch({
      changes: { from: 0, to: this._view.state.doc.length, insert: code },
    });
  }

  onCodeChange(callback) {
    this._changeCallbacks.push(callback);
  }

  focus() {
    this._view.focus();
  }

  destroy() {
    this._changeCallbacks = [];
    this._onRun = null;
    if (this._view) {
      this._view.destroy();
      this._view = null;
    }
  }

  _handleChange(code) {
    for (const cb of this._changeCallbacks) {
      cb(code);
    }
  }
}

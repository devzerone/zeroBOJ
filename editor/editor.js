// textarea 기반 코드 에디터 모듈
// 탭 처리, 괄호 자동 닫기, 코드 변경 콜백 제공

export class Editor {
  constructor(container) {
    this._textarea =
      container.querySelector('textarea') ||
      document.createElement('textarea');
    if (!container.querySelector('textarea')) {
      container.appendChild(this._textarea);
    }
    this._textarea.setAttribute('autocomplete', 'off');
    this._textarea.setAttribute('autocorrect', 'off');
    this._textarea.setAttribute('autocapitalize', 'off');
    this._textarea.setAttribute('spellcheck', 'false');
    this._changeCallbacks = [];
    this._handleKeydown = this._handleKeydown.bind(this);
    this._handleChange = this._handleChange.bind(this);
    this._textarea.addEventListener('keydown', this._handleKeydown);
    this._textarea.addEventListener('input', this._handleChange);
  }

  getCode() {
    return this._textarea.value;
  }

  setCode(code) {
    this._textarea.value = code;
    this._handleChange();
  }

  onCodeChange(callback) {
    this._changeCallbacks.push(callback);
  }

  focus() {
    this._textarea.focus();
  }

  destroy() {
    this._textarea.removeEventListener('keydown', this._handleKeydown);
    this._textarea.removeEventListener('input', this._handleChange);
    this._changeCallbacks = [];
  }

  _handleChange() {
    const code = this.getCode();
    this._changeCallbacks.forEach((cb) => cb(code));
  }

  _handleKeydown(e) {
    if (e.key === 'Tab') {
      e.preventDefault();
      this._insertText('  ');
    } else if (e.key === '(') {
      e.preventDefault();
      this._insertPair('(', ')');
    } else if (e.key === '{') {
      e.preventDefault();
      this._insertPair('{', '}');
    } else if (e.key === '[') {
      e.preventDefault();
      this._insertPair('[', ']');
    }
  }

  _insertText(text) {
    const start = this._textarea.selectionStart;
    const end = this._textarea.selectionEnd;
    const value = this._textarea.value;
    this._textarea.value = value.substring(0, start) + text + value.substring(end);
    this._textarea.selectionStart = this._textarea.selectionEnd = start + text.length;
    this._handleChange();
  }

  _insertPair(open, close) {
    const start = this._textarea.selectionStart;
    const end = this._textarea.selectionEnd;
    const value = this._textarea.value;
    this._textarea.value = value.substring(0, start) + open + close + value.substring(end);
    this._textarea.selectionStart = this._textarea.selectionEnd = start + 1;
    this._handleChange();
  }
}

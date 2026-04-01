// @MX:NOTE - Side Panel UI: code editor, test case management, and code execution

import { Editor } from '../editor/editor.js';
import { CodeRunner } from '../editor/runner.js';
import { MessageTypes, sendMessage, onMessage } from '../shared/messages.js';

class SidePanel {
  constructor() {
    this.editor = null;
    this.runner = new CodeRunner({ timeout: 5000 });
    this.testCases = [];
    this.isRunning = false;
    this.maxTestCases = 20;
  }

  async init() {
    // Initialize editor
    const editorContainer = document.querySelector('.editor-area');
    this.editor = new Editor(editorContainer);

    // Bind events
    document.getElementById('run-btn').addEventListener('click', () => this.runAllTests());
    document.getElementById('add-test-case-btn').addEventListener('click', () => this.addTestCase());

    // Keyboard shortcut: Ctrl+Enter or Cmd+Enter to run
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const activeEl = document.activeElement;
        if (activeEl?.tagName === 'TEXTAREA') {
          e.preventDefault();
          this.runAllTests();
        }
      }
    });

    // Listen for test case updates from service worker
    onMessage(MessageTypes.UPDATE_TEST_CASES, (data) => {
      if (data?.examples) {
        this.loadTestCases(data.examples);
      }
    });

    // Request stored examples from service worker
    sendMessage({ type: MessageTypes.PANEL_READY }, (response) => {
      if (response?.examples?.length > 0) {
        this.loadTestCases(response.examples);
      }
      if (response?.problemId) {
        document.getElementById('problem-id').textContent = `#${response.problemId}`;
      }
    });
  }

  /**
   * 예제 데이터를 테스트 케이스로 로드합니다.
   * @param {Array<{id: number, input: string, output: string}>} examples
   */
  loadTestCases(examples) {
    this.testCases = examples.map((ex, i) => ({
      id: i + 1,
      input: ex.input ?? '',
      expectedOutput: ex.output ?? '',
      actualOutput: '',
      status: 'waiting', // waiting | pass | fail
      executionTime: null,
      isCustom: false,
    }));
    this.renderTestCases();
  }

  /**
   * 새 테스트 케이스를 추가합니다.
   */
  addTestCase() {
    if (this.testCases.length >= this.maxTestCases) {
      alert('테스트 케이스는 최대 20개까지 추가할 수 있습니다.');
      return;
    }
    const newId = this.testCases.length > 0
      ? Math.max(...this.testCases.map((tc) => tc.id)) + 1
      : 1;
    this.testCases.push({
      id: newId,
      input: '',
      expectedOutput: '',
      actualOutput: '',
      status: 'waiting',
      executionTime: null,
      isCustom: true,
    });
    this.renderTestCases();
  }

  /**
   * 테스트 케이스를 삭제합니다.
   * @param {number} id - 삭제할 테스트 케이스 ID
   */
  removeTestCase(id) {
    this.testCases = this.testCases.filter((tc) => tc.id !== id);
    this.renderTestCases();
  }

  /**
   * 테스트 케이스의 필드를 수정합니다.
   * @param {number} id - 테스트 케이스 ID
   * @param {string} field - 수정할 필드명
   * @param {string} value - 새 값
   */
  editTestCase(id, field, value) {
    const tc = this.testCases.find((tc) => tc.id === id);
    if (tc) {
      tc[field] = value;
      // Reset status when editing
      tc.status = 'waiting';
      tc.actualOutput = '';
      tc.executionTime = null;
    }
  }

  /**
   * 모든 테스트 케이스를 순차적으로 실행합니다.
   */
  async runAllTests() {
    if (this.isRunning) return;

    const code = this.editor.getCode();
    if (!code || !code.trim()) {
      return;
    }

    this.isRunning = true;
    const runBtn = document.getElementById('run-btn');
    runBtn.disabled = true;
    runBtn.textContent = '실행 중...';

    // Reset all test case statuses
    for (const tc of this.testCases) {
      tc.actualOutput = '';
      tc.status = 'waiting';
      tc.executionTime = null;
    }
    this.renderTestCases();

    // Run tests sequentially
    for (const tc of this.testCases) {
      const result = await this.runner.run(code, tc.input);
      tc.actualOutput = result.success ? result.stdout : (result.error?.message ?? '');
      tc.executionTime = result.executionTime;

      if (result.timedOut) {
        tc.status = 'fail';
        tc.actualOutput = '실행 시간 초과';
      } else if (!result.success) {
        tc.status = 'fail';
      } else if (tc.expectedOutput) {
        tc.status = this.compareResults(tc.actualOutput, tc.expectedOutput) ? 'pass' : 'fail';
      } else {
        tc.status = 'waiting'; // No expected output, just show result
      }

      this.renderTestCases();
    }

    this.isRunning = false;
    runBtn.disabled = false;
    runBtn.textContent = 'Run';
  }

  /**
   * 실제 출력과 기대 출력을 비교합니다.
   * 줄 끝 공백과 CRLF/LF 차이는 무시합니다.
   * @param {string} actual - 실제 출력
   * @param {string} expected - 기대 출력
   * @returns {boolean} 일치 여부
   */
  compareResults(actual, expected) {
    const normalize = (str) => str.trimEnd().replace(/\r\n/g, '\n');
    return normalize(actual) === normalize(expected);
  }

  /**
   * 테스트 케이스 목록을 렌더링합니다.
   */
  renderTestCases() {
    const container = document.getElementById('test-cases-area');

    if (this.testCases.length === 0) {
      container.innerHTML = '';
      container.appendChild(this._createEmptyState());
      return;
    }

    container.innerHTML = '';

    for (const tc of this.testCases) {
      const item = this._createTestCaseElement(tc);
      container.appendChild(item);
    }

    // Add button at bottom
    const addBtn = document.createElement('button');
    addBtn.className = 'add-btn';
    addBtn.textContent = '+ 테스트 케이스 추가';
    addBtn.addEventListener('click', () => this.addTestCase());
    container.appendChild(addBtn);
  }

  /**
   * 빈 상태 UI를 생성합니다.
   * @returns {HTMLElement}
   */
  _createEmptyState() {
    const div = document.createElement('div');
    div.className = 'empty-state';
    div.id = 'empty-state';
    div.innerHTML = `
      <p>백준 문제 페이지에서 예제를 불러오거나,<br>테스트 케이스를 직접 추가할 수 있습니다.</p>
    `;
    const addBtn = document.createElement('button');
    addBtn.className = 'add-btn';
    addBtn.textContent = '+ 테스트 케이스 추가';
    addBtn.addEventListener('click', () => this.addTestCase());
    div.appendChild(addBtn);
    return div;
  }

  /**
   * 개별 테스트 케이스 요소를 생성합니다.
   * @param {Object} tc - 테스트 케이스 데이터
   * @returns {HTMLElement}
   */
  _createTestCaseElement(tc) {
    const item = document.createElement('div');
    item.className = 'test-case-item';

    // Status class
    const statusClass = tc.status === 'pass' ? 'status-pass' :
                        tc.status === 'fail' ? 'status-fail' : 'status-waiting';
    const statusText = tc.status === 'pass' ? '통과' :
                       tc.status === 'fail' ? '실패' : '대기';

    item.innerHTML = `
      <div class="test-case-header">
        <span>#${tc.id}</span>
        <span>
          ${tc.executionTime !== null ? `<span class="execution-time">${Math.round(tc.executionTime)}ms</span>` : ''}
          <span class="status-badge ${statusClass}">${statusText}</span>
          <button class="delete-btn" data-id="${tc.id}">&times;</button>
        </span>
      </div>
      <div class="test-case-body">
        <label>입력</label>
        <textarea class="tc-input" data-id="${tc.id}" rows="2">${tc.input}</textarea>
        <label>기대 출력</label>
        <textarea class="tc-expected" data-id="${tc.id}" rows="2">${tc.expectedOutput}</textarea>
        ${tc.actualOutput ? `
          <label>실제 출력</label>
          <div class="result-output">${tc.actualOutput}</div>
        ` : ''}
      </div>
    `;

    // Event listeners
    item.querySelector('.delete-btn').addEventListener('click', () => {
      this.removeTestCase(tc.id);
    });
    item.querySelector('.tc-input').addEventListener('input', (e) => {
      this.editTestCase(tc.id, 'input', e.target.value);
    });
    item.querySelector('.tc-expected').addEventListener('input', (e) => {
      this.editTestCase(tc.id, 'expectedOutput', e.target.value);
    });

    return item;
  }
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  const panel = new SidePanel();
  panel.init();
});

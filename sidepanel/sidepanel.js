// @MX:NOTE - Side Panel UI: CodeMirror 6 editor, file tree, virtual file system, code execution

import { Editor } from '../editor/editor.js';
import { CodeRunner } from '../editor/runner.js';
import { MessageTypes, sendMessage, onMessage } from '../shared/messages.js';
import { VirtualFileSystem } from '../shared/filesystem.js';
import { FileTree } from '../shared/file-tree.js';
import { saveVFS, getVFS } from '../shared/storage.js';

class SidePanel {
  constructor() {
    this.editor = null;
    this.runner = new CodeRunner({ timeout: 5000 });
    this.testCases = [];
    this.isRunning = false;
    this.maxTestCases = 20;
    this.vfs = null;
    this.fileTree = null;
    this.activeFile = '/main.js';
    this.problemId = null;
  }

  async init() {
    const editorContainer = document.getElementById('editor-area') || document.querySelector('.editor-area');
    this.editor = new Editor(editorContainer, {
      onRun: () => this.runAllTests(),
    });

    const fileTreeContainer = document.getElementById('file-tree-content');
    if (fileTreeContainer) {
      this.fileTree = new FileTree(fileTreeContainer, {
        onFileSelect: (path) => this.selectFile(path),
        onFileCreate: (path) => this.createFile(path),
        onFileDelete: (path) => this.deleteFile(path),
      });

      const toggleBtn = document.getElementById('file-tree-toggle');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', () => this.toggleFileTree());
      }

      const addFileBtn = document.getElementById('file-tree-add');
      if (addFileBtn) {
        addFileBtn.addEventListener('click', () => {
          if (this.fileTree) this.fileTree.showCreateInput();
        });
      }
    }

    document.getElementById('run-btn').addEventListener('click', () => this.runAllTests());
    document.getElementById('add-test-case-btn').addEventListener('click', () => this.addTestCase());

    onMessage(MessageTypes.UPDATE_TEST_CASES, (data) => {
      if (data?.examples) {
        this.loadTestCases(data.examples);
      }
    });

    sendMessage({ type: MessageTypes.PANEL_READY }, async (response) => {
      if (response?.examples?.length > 0) {
        this.loadTestCases(response.examples);
      }
      if (response?.problemId) {
        document.getElementById('problem-id').textContent = `#${response.problemId}`;
        this.problemId = response.problemId;
      }
      await this.initVFS();
    });
  }

  async initVFS() {
    const pid = this.problemId || 'default';
    this.vfs = new VirtualFileSystem(pid);

    try {
      const savedData = await getVFS(pid);
      if (savedData) {
        const restored = VirtualFileSystem.fromJSON(savedData);
        if (restored) {
          this.vfs = restored;
        }
      }
    } catch {
      // No saved data, use default
    }

    this.vfs.init();
    const content = this.vfs.readFile('/main.js');
    this.editor.setCode(content);
    this.refreshFileTree();
  }

  async persistVFS() {
    if (!this.vfs) return;
    try {
      await saveVFS(this.vfs._problemId, this.vfs.toJSON());
    } catch {
      // Storage save failed silently
    }
  }

  saveCurrentFile() {
    if (!this.vfs || !this.activeFile) return;
    try {
      const code = this.editor.getCode();
      this.vfs.writeFile(this.activeFile, code);
      if (this.fileTree) this.fileTree.clearModified(this.activeFile);
    } catch {
      // File save failed
    }
  }

  selectFile(path) {
    if (path === this.activeFile) return;
    if (!this.vfs) return;

    this.saveCurrentFile();

    try {
      const content = this.vfs.readFile(path);
      this.activeFile = path;
      this.editor.setCode(content);
      this.refreshFileTree();
    } catch {
      // File not found
    }
  }

  async createFile(path) {
    if (!this.vfs) return;

    try {
      if (this.vfs.exists(path)) return;
      this.vfs.writeFile(path, '');
      await this.persistVFS();
      this.refreshFileTree();
      this.selectFile(path);
    } catch {
      // Create failed
    }
  }

  async deleteFile(path) {
    if (!this.vfs) return;

    try {
      this.vfs.deleteFile(path);
      await this.persistVFS();
      this.refreshFileTree();
      if (this.activeFile === path) {
        this.selectFile('/main.js');
      }
    } catch {
      // Delete failed
    }
  }

  toggleFileTree() {
    const content = document.getElementById('file-tree-content');
    const toggleBtn = document.getElementById('file-tree-toggle');
    if (!content || !toggleBtn) return;

    const isCollapsed = content.style.display === 'none';
    content.style.display = isCollapsed ? 'block' : 'none';
    toggleBtn.textContent = isCollapsed ? '\u25BC' : '\u25B6';
  }

  refreshFileTree() {
    if (!this.fileTree || !this.vfs) return;
    const files = [...this.vfs._files.keys()];
    this.fileTree.updateFiles(files, this.activeFile);
  }

  loadTestCases(examples) {
    this.testCases = examples.map((ex, i) => ({
      id: i + 1,
      input: ex.input ?? '',
      expectedOutput: ex.output ?? '',
      actualOutput: '',
      status: 'waiting',
      executionTime: null,
      isCustom: false,
    }));
    this.renderTestCases();
  }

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

  removeTestCase(id) {
    this.testCases = this.testCases.filter((tc) => tc.id !== id);
    this.renderTestCases();
  }

  editTestCase(id, field, value) {
    const tc = this.testCases.find((tc) => tc.id === id);
    if (tc) {
      tc[field] = value;
      tc.status = 'waiting';
      tc.actualOutput = '';
      tc.executionTime = null;
    }
  }

  async runAllTests() {
    if (this.isRunning) return;

    this.saveCurrentFile();
    await this.persistVFS();

    const code = this.vfs ? this.vfs.readFile('/main.js') : this.editor.getCode();
    if (!code || !code.trim()) {
      return;
    }

    this.isRunning = true;
    const runBtn = document.getElementById('run-btn');
    runBtn.disabled = true;
    runBtn.textContent = '실행 중...';

    for (const tc of this.testCases) {
      tc.actualOutput = '';
      tc.status = 'waiting';
      tc.executionTime = null;
    }
    this.renderTestCases();

    const virtualFiles = this.vfs ? this.vfs.getAllFiles() : null;

    for (const tc of this.testCases) {
      const result = await this.runner.run(code, tc.input, { virtualFiles });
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
        tc.status = 'waiting';
      }

      this.renderTestCases();
    }

    this.isRunning = false;
    runBtn.disabled = false;
    runBtn.textContent = 'Run';
  }

  compareResults(actual, expected) {
    const normalize = (str) => str.trimEnd().replace(/\r\n/g, '\n');
    return normalize(actual) === normalize(expected);
  }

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

    const addBtn = document.createElement('button');
    addBtn.className = 'add-btn';
    addBtn.textContent = '+ 테스트 케이스 추가';
    addBtn.addEventListener('click', () => this.addTestCase());
    container.appendChild(addBtn);
  }

  _createEmptyState() {
    const div = document.createElement('div');
    div.className = 'empty-state';
    div.id = 'empty-state';
    div.innerHTML = '<p>백준 문제 페이지에서 예제를 불러오거나,<br>테스트 케이스를 직접 추가할 수 있습니다.</p>';
    const addBtn = document.createElement('button');
    addBtn.className = 'add-btn';
    addBtn.textContent = '+ 테스트 케이스 추가';
    addBtn.addEventListener('click', () => this.addTestCase());
    div.appendChild(addBtn);
    return div;
  }

  _createTestCaseElement(tc) {
    const item = document.createElement('div');
    item.className = 'test-case-item';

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

document.addEventListener('DOMContentLoaded', () => {
  const panel = new SidePanel();
  panel.init();
});

// @MX:NOTE - File tree UI component for virtual file system
// @MX:SPEC: SPEC-EXT-003
// Renders file list, handles file selection, creation, deletion

export class FileTree {
  /**
   * @param {HTMLElement} container - DOM element to render the file tree into
   * @param {Object} options
   * @param {Function} options.onFileSelect - Called when a file is clicked (path: string)
   * @param {Function} options.onFileCreate - Called when a new file is created (path: string)
   * @param {Function} options.onFileDelete - Called when a file is deleted (path: string)
   */
  constructor(container, options = {}) {
    this._container = container;
    this._onFileSelect = options.onFileSelect || (() => {});
    this._onFileCreate = options.onFileCreate || (() => {});
    this._onFileDelete = options.onFileDelete || (() => {});
    this._files = [];
    this._activeFile = null;
    this._modifiedFiles = new Set();
    this._isCreating = false;
  }

  /**
   * Update the file list and re-render.
   * @param {string[]} files - List of file paths (e.g. ['/main.js', '/input.txt'])
   * @param {string} activeFile - Currently active file path
   */
  updateFiles(files, activeFile) {
    this._files = [...files].sort();
    this._activeFile = activeFile;
    this._render();
  }

  /**
   * Mark a file as modified (unsaved).
   * @param {string} path - File path to mark
   */
  markModified(path) {
    this._modifiedFiles.add(path);
    this._updateModifiedIndicators();
  }

  /**
   * Clear modified indicator for a file.
   * @param {string} path - File path to unmark
   */
  clearModified(path) {
    this._modifiedFiles.delete(path);
    this._updateModifiedIndicators();
  }

  /**
   * Clear all modified indicators.
   */
  clearAllModified() {
    this._modifiedFiles.clear();
    this._updateModifiedIndicators();
  }

  /**
   * Check if a file can be deleted.
   * @param {string} path
   * @returns {boolean}
   */
  canDelete(path) {
    const fileName = path.split('/').pop();
    return fileName !== 'main.js';
  }

  _render() {
    this._container.innerHTML = '';

    for (const filePath of this._files) {
      const item = this._createFileItem(filePath);
      this._container.appendChild(item);
    }
  }

  _createFileItem(filePath) {
    const item = document.createElement('div');
    item.className = 'file-tree-item' + (filePath === this._activeFile ? ' active' : '');
    item.dataset.path = filePath;

    const fileName = filePath.split('/').pop();
    const nameSpan = document.createElement('span');
    nameSpan.className = 'file-name';
    nameSpan.textContent = fileName;
    item.appendChild(nameSpan);

    // Modified indicator (dot)
    const dot = document.createElement('span');
    dot.className = 'file-modified-dot';
    dot.dataset.path = filePath;
    dot.style.display = this._modifiedFiles.has(filePath) ? 'inline-block' : 'none';
    item.appendChild(dot);

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'file-delete';
    deleteBtn.innerHTML = '&times;';
    deleteBtn.title = 'Delete file';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.canDelete(filePath)) {
        // main.js cannot be deleted
        this._showMessage('메인 파일은 삭제할 수 없습니다.');
        return;
      }
      this._onFileDelete(filePath);
    });
    item.appendChild(deleteBtn);

    // File selection
    item.addEventListener('click', () => {
      this._onFileSelect(filePath);
    });

    return item;
  }

  _updateModifiedIndicators() {
    const dots = this._container.querySelectorAll('.file-modified-dot');
    dots.forEach((dot) => {
      dot.style.display = this._modifiedFiles.has(dot.dataset.path) ? 'inline-block' : 'none';
    });
  }

  _showMessage(text) {
    // Brief inline message near the file tree
    const msg = document.createElement('div');
    msg.className = 'file-tree-message';
    msg.textContent = text;
    this._container.appendChild(msg);
    setTimeout(() => msg.remove(), 2000);
  }

  /**
   * Show the new file input.
   */
  showCreateInput() {
    if (this._isCreating) return;
    this._isCreating = true;

    const wrapper = document.createElement('div');
    wrapper.className = 'file-tree-item';
    wrapper.style.padding = '2px 4px';

    const input = document.createElement('input');
    input.className = 'file-tree-new-input';
    input.placeholder = 'filename.js';
    input.type = 'text';

    const handleCreate = () => {
      const name = input.value.trim();
      if (name && /^[\w.\-]+$/.test(name)) {
        this._onFileCreate('/' + name);
      }
      this._isCreating = false;
      if (wrapper.parentNode) wrapper.remove();
    };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleCreate();
      if (e.key === 'Escape') {
        this._isCreating = false;
        wrapper.remove();
      }
    });

    input.addEventListener('blur', () => {
      setTimeout(() => {
        this._isCreating = false;
        if (wrapper.parentNode) wrapper.remove();
      }, 100);
    });

    wrapper.appendChild(input);
    this._container.appendChild(wrapper);
    input.focus();
  }
}

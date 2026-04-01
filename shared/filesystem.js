// @MX:NOTE - Virtual File System for browser-based file management
// Uses in-memory storage with Chrome Storage persistence

const MAX_FILE_SIZE = 1024 * 1024; // 1MB
const MAX_TOTAL_SIZE = 5 * 1024 * 1024; // 5MB

export class VirtualFileSystem {
  constructor(problemId) {
    this._problemId = problemId;
    this._files = new Map(); // path -> { content, updatedAt }
    this._directories = new Set(); // path set
  }

  init() {
    // Default file structure
    this._files.set('/main.js', {
      content: '// JavaScript 코드를 입력하세요\n',
      updatedAt: new Date().toISOString(),
    });
    this._files.set('/input.txt', {
      content: '',
      updatedAt: new Date().toISOString(),
    });
  }

  readFile(path) {
    const normalized = this._normalizePath(path);
    this._validatePath(normalized);
    const entry = this._files.get(normalized);
    if (!entry) {
      throw new Error(`ENOENT: no such file or directory, '${normalized}'`);
    }
    return entry.content;
  }

  writeFile(path, content) {
    const normalized = this._normalizePath(path);
    this._validatePath(normalized);

    if (typeof content !== 'string') {
      throw new Error('Content must be a string');
    }

    // Size validation
    if (content.length > MAX_FILE_SIZE) {
      throw new Error('파일 크기가 1MB를 초과할 수 없습니다.');
    }

    // Total size validation
    const currentTotal = this._getTotalSize();
    const existingSize = this._files.has(normalized) ? this._files.get(normalized).content.length : 0;
    const newTotal = currentTotal - existingSize + content.length;
    if (newTotal > MAX_TOTAL_SIZE) {
      throw new Error('전체 파일 시스템 크기가 5MB를 초과할 수 없습니다.');
    }

    this._files.set(normalized, {
      content,
      updatedAt: new Date().toISOString(),
    });
  }

  deleteFile(path) {
    const normalized = this._normalizePath(path);
    this._validatePath(normalized);
    if (!this._files.has(normalized)) {
      throw new Error(`ENOENT: no such file or directory, '${normalized}'`);
    }
    this._files.delete(normalized);
  }

  listDir(path) {
    const normalized = this._normalizePath(path);
    this._validatePath(normalized);

    const entries = [];
    const prefix = normalized === '/' ? '/' : normalized + '/';

    // Add directories
    for (const dirPath of this._directories) {
      if (dirPath.startsWith(prefix) && dirPath !== normalized) {
        const relativePath = dirPath.slice(prefix.length);
        if (!relativePath.includes('/')) {
          entries.push({ name: relativePath, type: 'directory' });
        }
      }
    }

    // Add files
    for (const [filePath] of this._files) {
      if (filePath.startsWith(prefix)) {
        const relativePath = filePath.slice(prefix.length);
        if (!relativePath.includes('/')) {
          entries.push({ name: relativePath, type: 'file' });
        }
      }
    }

    return entries;
  }

  exists(path) {
    const normalized = this._normalizePath(path);
    return this._files.has(normalized) || this._directories.has(normalized);
  }

  mkdir(path) {
    const normalized = this._normalizePath(path);
    this._validatePath(normalized);
    this._directories.add(normalized);
  }

  stat(path) {
    const normalized = this._normalizePath(path);
    this._validatePath(normalized);

    const fileEntry = this._files.get(normalized);
    if (fileEntry) {
      return {
        type: 'file',
        size: fileEntry.content.length,
        updatedAt: fileEntry.updatedAt,
      };
    }

    if (this._directories.has(normalized)) {
      return {
        type: 'directory',
        size: 0,
        updatedAt: new Date().toISOString(),
      };
    }

    throw new Error(`ENOENT: no such file or directory, '${normalized}'`);
  }

  getAllFiles() {
    const result = {};
    for (const [path, entry] of this._files) {
      result[path] = entry.content;
    }
    return result;
  }

  toJSON() {
    return {
      problemId: this._problemId,
      files: Object.fromEntries(this._files),
      directories: [...this._directories],
    };
  }

  static fromJSON(data) {
    const vfs = new VirtualFileSystem(data.problemId);
    vfs._files = new Map(Object.entries(data.files || {}));
    vfs._directories = new Set(data.directories || []);
    return vfs;
  }

  _normalizePath(path) {
    if (!path.startsWith('/')) {
      return '/' + path;
    }
    return path;
  }

  _validatePath(path) {
    // Check for path traversal
    if (path.includes('..')) {
      throw new Error(`Security error: path traversal detected in '${path}'`);
    }
    // Check for null bytes
    if (path.includes('\0')) {
      throw new Error(`Security error: null byte detected in '${path}'`);
    }
  }

  _getTotalSize() {
    let total = 0;
    for (const entry of this._files.values()) {
      total += entry.content.length;
    }
    return total;
  }
}

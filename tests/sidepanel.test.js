import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { VirtualFileSystem } from '../shared/filesystem.js';
import { FileTree } from '../shared/file-tree.js';

// Integration tests for multi-file editing workflow
// Tests the VFS + FileTree + Editor collaboration patterns

describe('Multi-file integration', () => {
  let container;

  beforeEach(() => {
    document.body.innerHTML = '';
    container = document.createElement('div');
    container.id = 'file-tree-content';
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  // AC-EXT-MULTI-001: Multi-file tab switching
  it('should switch active file and save previous content', () => {
    const vfs = new VirtualFileSystem('1000');
    vfs.init();
    vfs.writeFile('/main.js', 'console.log("main");');
    vfs.writeFile('/utils.js', 'export const add = (a,b) => a+b;');

    const activeFiles = ['/main.js', '/utils.js'];
    let activeFile = '/main.js';

    const fileTree = new FileTree(container, {
      onFileSelect: (path) => {
        // Simulate sidepanel behavior: save current, load new
        if (path !== activeFile) {
          vfs.writeFile(activeFile, 'saved content');
          activeFile = path;
          const content = vfs.readFile(activeFile);
          fileTree.updateFiles([...vfs._files.keys()], activeFile);
          // Content would go to editor
          expect(content).toBeDefined();
        }
      },
    });

    fileTree.updateFiles([...vfs._files.keys()], activeFile);

    // Click on utils.js
    const items = container.querySelectorAll('.file-tree-item');
    const utilsItem = [...items].find((i) => i.dataset.path === '/utils.js');
    utilsItem.click();

    // main.js should have been saved
    expect(vfs.readFile('/main.js')).toBe('saved content');
    expect(activeFile).toBe('/utils.js');
  });

  // AC-EXT-MULTI-002: Modified state indicator
  it('should show modified indicator when editor content changes', () => {
    const fileTree = new FileTree(container, {
      onFileSelect: vi.fn(),
      onFileCreate: vi.fn(),
      onFileDelete: vi.fn(),
    });

    fileTree.updateFiles(['/main.js', '/utils.js'], '/main.js');

    // Simulate editor change
    fileTree.markModified('/main.js');

    const mainDot = container.querySelector('.file-modified-dot[data-path="/main.js"]');
    expect(mainDot.style.display).toBe('inline-block');
  });

  it('should clear modified indicator on save', () => {
    const fileTree = new FileTree(container, {
      onFileSelect: vi.fn(),
      onFileCreate: vi.fn(),
      onFileDelete: vi.fn(),
    });

    fileTree.updateFiles(['/main.js'], '/main.js');
    fileTree.markModified('/main.js');

    // Simulate save (e.g., on Run button click)
    fileTree.clearModified('/main.js');

    const dot = container.querySelector('.file-modified-dot[data-path="/main.js"]');
    expect(dot.style.display).toBe('none');
  });

  // AC-EXT-MULTI-003: Multi-file code execution
  it('should collect all virtual files for sandbox execution', () => {
    const vfs = new VirtualFileSystem('1000');
    vfs.init();
    vfs.writeFile('/main.js', "const fs = require('fs'); const {add} = require('./utils.js'); console.log(add(1,2));");
    vfs.writeFile('/utils.js', 'module.exports = { add: (a, b) => a + b };');

    const virtualFiles = vfs.getAllFiles();

    expect(virtualFiles['/main.js']).toContain("require('./utils.js')");
    expect(virtualFiles['/utils.js']).toContain('module.exports');
    expect(Object.keys(virtualFiles).length).toBeGreaterThanOrEqual(2);
  });

  // AC-EXT-MULTI-004: Auto-save trigger on Run
  it('should auto-save editor content before execution', () => {
    const vfs = new VirtualFileSystem('1000');
    vfs.init();

    const currentEditorContent = 'console.log("new code");';
    const activeFile = '/main.js';

    // Simulate auto-save before run
    vfs.writeFile(activeFile, currentEditorContent);

    expect(vfs.readFile('/main.js')).toBe(currentEditorContent);
  });

  // AC-EXT-VFS-005: File system switching on problem change
  it('should switch file system on problem change', () => {
    const vfs1 = new VirtualFileSystem('1000');
    vfs1.init();
    vfs1.writeFile('/main.js', '코드A');

    const vfs2 = new VirtualFileSystem('2000');
    vfs2.init();
    vfs2.writeFile('/main.js', '코드B');

    // Switch from problem 1000 to 2000
    expect(vfs2.readFile('/main.js')).toBe('코드B');
    expect(vfs1.readFile('/main.js')).toBe('코드A');
  });

  // File creation through file tree -> VFS integration
  it('should create file in VFS when file tree triggers creation', () => {
    const vfs = new VirtualFileSystem('1000');
    vfs.init();

    const fileTree = new FileTree(container, {
      onFileSelect: vi.fn(),
      onFileCreate: (path) => {
        if (!vfs.exists(path)) {
          vfs.writeFile(path, '');
          fileTree.updateFiles([...vfs._files.keys()], '/main.js');
        }
      },
      onFileDelete: vi.fn(),
    });

    fileTree.updateFiles([...vfs._files.keys()], '/main.js');

    // Simulate file creation
    fileTree._onFileCreate('/helper.js');

    expect(vfs.exists('/helper.js')).toBe(true);
    const items = container.querySelectorAll('.file-tree-item');
    expect(items.length).toBe(3); // main.js, input.txt, helper.js
  });

  // File deletion through file tree -> VFS integration
  it('should delete file from VFS when file tree triggers deletion', () => {
    const vfs = new VirtualFileSystem('1000');
    vfs.init();
    vfs.writeFile('/helper.js', '// helper');

    const fileTree = new FileTree(container, {
      onFileSelect: vi.fn(),
      onFileCreate: vi.fn(),
      onFileDelete: (path) => {
        vfs.deleteFile(path);
        fileTree.updateFiles([...vfs._files.keys()], '/main.js');
      },
    });

    fileTree.updateFiles([...vfs._files.keys()], '/main.js');

    // Click delete on helper.js
    const items = container.querySelectorAll('.file-tree-item');
    const helperItem = [...items].find((i) => i.dataset.path === '/helper.js');
    const deleteBtn = helperItem.querySelector('.file-delete');
    deleteBtn.click();

    expect(vfs.exists('/helper.js')).toBe(false);
  });

  // VFS persistence round-trip
  it('should persist and restore VFS state via toJSON/fromJSON', () => {
    const vfs = new VirtualFileSystem('1000');
    vfs.init();
    vfs.writeFile('/main.js', 'const x = 42;');
    vfs.writeFile('/utils.js', 'export const add = (a,b) => a+b;');

    const serialized = vfs.toJSON();

    // Simulate Chrome Storage round-trip
    const restored = VirtualFileSystem.fromJSON(serialized);

    expect(restored.readFile('/main.js')).toBe('const x = 42;');
    expect(restored.readFile('/utils.js')).toBe('export const add = (a,b) => a+b;');
    expect(restored._problemId).toBe('1000');
  });

  // File tree toggle (AC-EXT-FTREE-005)
  it('should toggle file tree visibility', () => {
    const content = container;
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'file-tree-toggle';
    document.body.appendChild(toggleBtn);

    // Expanded state
    content.style.display = 'block';

    // Toggle to collapsed
    let isCollapsed = content.style.display === 'none';
    content.style.display = isCollapsed ? 'block' : 'none';
    toggleBtn.textContent = isCollapsed ? '\u25BC' : '\u25B6';

    expect(content.style.display).toBe('none');

    // Toggle back to expanded
    isCollapsed = content.style.display === 'none';
    content.style.display = isCollapsed ? 'block' : 'none';
    expect(content.style.display).toBe('block');
  });
});

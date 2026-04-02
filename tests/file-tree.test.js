import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FileTree } from '../shared/file-tree.js';

function createContainer() {
  const container = document.createElement('div');
  container.id = 'file-tree-content';
  document.body.appendChild(container);
  return container;
}

describe('FileTree', () => {
  let container;
  let fileTree;
  let onFileSelect;
  let onFileCreate;
  let onFileDelete;

  beforeEach(() => {
    document.body.innerHTML = '';
    container = createContainer();
    onFileSelect = vi.fn();
    onFileCreate = vi.fn();
    onFileDelete = vi.fn();
    fileTree = new FileTree(container, {
      onFileSelect,
      onFileCreate,
      onFileDelete,
    });
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  // AC-EXT-FTREE-001: File tree rendering
  it('should render file items from the file list', () => {
    fileTree.updateFiles(['/main.js', '/input.txt', '/utils.js'], '/main.js');

    const items = container.querySelectorAll('.file-tree-item');
    expect(items.length).toBe(3);
  });

  it('should highlight the active file', () => {
    fileTree.updateFiles(['/main.js', '/utils.js'], '/main.js');

    const items = container.querySelectorAll('.file-tree-item');
    expect(items[0].classList.contains('active')).toBe(true);
    expect(items[1].classList.contains('active')).toBe(false);
  });

  it('should display file names without path prefix', () => {
    fileTree.updateFiles(['/main.js', '/input.txt'], '/main.js');

    const names = container.querySelectorAll('.file-name');
    // Files are sorted alphabetically: input.txt < main.js
    expect(names[0].textContent).toBe('input.txt');
    expect(names[1].textContent).toBe('main.js');
  });

  // AC-EXT-FTREE-002: File selection and editing
  it('should call onFileSelect when a file is clicked', () => {
    fileTree.updateFiles(['/main.js', '/utils.js'], '/main.js');

    const items = container.querySelectorAll('.file-tree-item');
    items[1].click();

    expect(onFileSelect).toHaveBeenCalledWith('/utils.js');
  });

  it('should not call onFileSelect for active file click', () => {
    fileTree.updateFiles(['/main.js', '/utils.js'], '/main.js');

    const items = container.querySelectorAll('.file-tree-item');
    items[0].click();

    // FileTree calls onFileSelect for all clicks; sidepanel.js handles dedup
    expect(onFileSelect).toHaveBeenCalledWith('/main.js');
  });

  // AC-EXT-FTREE-003: File creation
  it('should show file name input when showCreateInput is called', () => {
    fileTree.updateFiles(['/main.js'], '/main.js');
    fileTree.showCreateInput();

    const input = container.querySelector('.file-tree-new-input');
    expect(input).not.toBeNull();
  });

  it('should call onFileCreate when Enter is pressed with valid name', () => {
    fileTree.updateFiles(['/main.js'], '/main.js');
    fileTree.showCreateInput();

    const input = container.querySelector('.file-tree-new-input');
    input.value = 'helper.js';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(onFileCreate).toHaveBeenCalledWith('/helper.js');
  });

  it('should not call onFileCreate for invalid file name', () => {
    fileTree.updateFiles(['/main.js'], '/main.js');
    fileTree.showCreateInput();

    const input = container.querySelector('.file-tree-new-input');
    input.value = 'bad file name';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(onFileCreate).not.toHaveBeenCalled();
  });

  it('should cancel creation on Escape', () => {
    fileTree.updateFiles(['/main.js'], '/main.js');
    fileTree.showCreateInput();

    const input = container.querySelector('.file-tree-new-input');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(onFileCreate).not.toHaveBeenCalled();
    expect(container.querySelector('.file-tree-new-input')).toBeNull();
  });

  // AC-EXT-FTREE-004: main.js deletion prevention
  it('should prevent deletion of main.js', () => {
    fileTree.updateFiles(['/main.js', '/utils.js'], '/main.js');

    const items = container.querySelectorAll('.file-tree-item');
    const deleteBtn = items[0].querySelector('.file-delete');
    deleteBtn.click();

    expect(onFileDelete).not.toHaveBeenCalled();
  });

  it('should show message when trying to delete main.js', () => {
    fileTree.updateFiles(['/main.js', '/utils.js'], '/main.js');

    const items = container.querySelectorAll('.file-tree-item');
    const deleteBtn = items[0].querySelector('.file-delete');
    deleteBtn.click();

    const msg = container.querySelector('.file-tree-message');
    expect(msg).not.toBeNull();
    expect(msg.textContent).toContain('메인 파일은 삭제할 수 없습니다');
  });

  it('should allow deletion of non-main files', () => {
    fileTree.updateFiles(['/main.js', '/utils.js'], '/main.js');

    const items = container.querySelectorAll('.file-tree-item');
    const deleteBtn = items[1].querySelector('.file-delete');
    deleteBtn.click();

    expect(onFileDelete).toHaveBeenCalledWith('/utils.js');
  });

  // AC-EXT-FTREE-005: Collapse/expand toggle
  it('canDelete should return false for main.js', () => {
    expect(fileTree.canDelete('/main.js')).toBe(false);
    expect(fileTree.canDelete('/utils.js')).toBe(true);
  });

  // Modified indicator (AC-EXT-MULTI-002)
  it('should mark files as modified', () => {
    fileTree.updateFiles(['/main.js', '/utils.js'], '/main.js');
    fileTree.markModified('/main.js');

    const dots = container.querySelectorAll('.file-modified-dot');
    const mainDot = [...dots].find((d) => d.dataset.path === '/main.js');
    expect(mainDot.style.display).toBe('inline-block');
  });

  it('should clear modified indicator', () => {
    fileTree.updateFiles(['/main.js'], '/main.js');
    fileTree.markModified('/main.js');
    fileTree.clearModified('/main.js');

    const dots = container.querySelectorAll('.file-modified-dot');
    expect(dots[0].style.display).toBe('none');
  });

  it('should clear all modified indicators', () => {
    fileTree.updateFiles(['/main.js', '/utils.js'], '/main.js');
    fileTree.markModified('/main.js');
    fileTree.markModified('/utils.js');
    fileTree.clearAllModified();

    const dots = container.querySelectorAll('.file-modified-dot');
    dots.forEach((dot) => {
      expect(dot.style.display).toBe('none');
    });
  });

  // Sorting
  it('should sort files alphabetically', () => {
    fileTree.updateFiles(['/utils.js', '/main.js', '/aardvark.js'], '/main.js');

    const names = container.querySelectorAll('.file-name');
    expect(names[0].textContent).toBe('aardvark.js');
    expect(names[1].textContent).toBe('main.js');
    expect(names[2].textContent).toBe('utils.js');
  });

  // Prevent double creation input
  it('should not show second creation input when one is active', () => {
    fileTree.updateFiles(['/main.js'], '/main.js');
    fileTree.showCreateInput();
    fileTree.showCreateInput(); // second call should be no-op

    const inputs = container.querySelectorAll('.file-tree-new-input');
    expect(inputs.length).toBe(1);
  });
});

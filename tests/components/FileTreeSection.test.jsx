// @MX:NOTE: FileTreeSection component tests - file tree with items, create, delete
// @MX:SPEC: SPEC-EXT-004 TASK-010

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { FileTreeSection } from '../../src/components/FileTreeSection.jsx';

describe('FileTreeSection', () => {
  let onFileSelect;
  let onFileCreate;
  let onFileDelete;
  let onToggleCollapse;

  beforeEach(() => {
    global.chrome = {
      runtime: { sendMessage: vi.fn(), onMessage: { addListener: vi.fn() } },
      storage: { local: { get: vi.fn(), set: vi.fn() } },
    };

    onFileSelect = vi.fn();
    onFileCreate = vi.fn();
    onFileDelete = vi.fn();
    onToggleCollapse = vi.fn();
  });

  function createProps(overrides = {}) {
    return {
      files: ['/main.js', '/utils.js'],
      activeFile: '/main.js',
      modifiedFiles: new Set(),
      collapsed: false,
      onFileSelect,
      onFileCreate,
      onFileDelete,
      onToggleCollapse,
      ...overrides,
    };
  }

  it('renders file tree header with Files text', () => {
    render(React.createElement(FileTreeSection, createProps()));
    expect(screen.getByText('Files')).toBeInTheDocument();
  });

  it('renders all files sorted alphabetically', () => {
    render(React.createElement(FileTreeSection, createProps()));
    const items = screen.getAllByTestId('file-item');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('main.js');
    expect(items[1]).toHaveTextContent('utils.js');
  });

  it('highlights active file', () => {
    render(React.createElement(FileTreeSection, createProps()));
    const items = screen.getAllByTestId('file-item');
    expect(items[0]).toHaveClass('active');
  });

  it('calls onFileSelect when file is clicked', () => {
    render(React.createElement(FileTreeSection, createProps()));
    const items = screen.getAllByTestId('file-item');
    fireEvent.click(items[1]);
    expect(onFileSelect).toHaveBeenCalledWith('/utils.js');
  });

  it('calls onFileDelete for non-main files', () => {
    render(React.createElement(FileTreeSection, createProps()));
    const items = screen.getAllByTestId('file-item');
    const utilsItem = items[1];
    const deleteBtn = utilsItem.querySelector('[data-testid="file-delete"]');
    fireEvent.click(deleteBtn);
    expect(onFileDelete).toHaveBeenCalledWith('/utils.js');
  });

  it('prevents deleting main.js with alert', () => {
    const alertSpy = vi.spyOn(global, 'alert').mockImplementation(() => {});
    render(React.createElement(FileTreeSection, createProps()));
    const items = screen.getAllByTestId('file-item');
    const mainItem = items[0];
    const deleteBtn = mainItem.querySelector('[data-testid="file-delete"]');
    fireEvent.click(deleteBtn);
    expect(onFileDelete).not.toHaveBeenCalled();
    expect(alertSpy).toHaveBeenCalledWith('메인 파일은 삭제할 수 없습니다.');
    alertSpy.mockRestore();
  });

  it('shows New button for creating files', () => {
    render(React.createElement(FileTreeSection, createProps()));
    expect(screen.getByText('+ New')).toBeInTheDocument();
  });

  it('shows create input when New is clicked', () => {
    render(React.createElement(FileTreeSection, createProps()));
    fireEvent.click(screen.getByText('+ New'));
    expect(screen.getByPlaceholderText('filename.js')).toBeInTheDocument();
  });

  it('calls onFileCreate when Enter pressed with valid name', () => {
    render(React.createElement(FileTreeSection, createProps()));
    fireEvent.click(screen.getByText('+ New'));
    const input = screen.getByPlaceholderText('filename.js');
    fireEvent.change(input, { target: { value: 'helper.js' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onFileCreate).toHaveBeenCalledWith('/helper.js');
  });

  it('cancels create on Escape key', () => {
    render(React.createElement(FileTreeSection, createProps()));
    fireEvent.click(screen.getByText('+ New'));
    const input = screen.getByPlaceholderText('filename.js');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByPlaceholderText('filename.js')).not.toBeInTheDocument();
  });

  it('calls onToggleCollapse when toggle button clicked', () => {
    render(React.createElement(FileTreeSection, createProps()));
    const toggleBtn = screen.getByTestId('file-tree-toggle');
    fireEvent.click(toggleBtn);
    expect(onToggleCollapse).toHaveBeenCalled();
  });

  it('shows correct toggle icon based on collapsed state', () => {
    const { rerender } = render(
      React.createElement(FileTreeSection, createProps({ collapsed: false }))
    );
    expect(screen.getByTestId('file-tree-toggle')).toHaveTextContent('\u25BC');

    rerender(
      React.createElement(FileTreeSection, createProps({ collapsed: true }))
    );
    expect(screen.getByTestId('file-tree-toggle')).toHaveTextContent('\u25B6');
  });

  it('hides file list when collapsed', () => {
    render(React.createElement(FileTreeSection, createProps({ collapsed: true })));
    expect(screen.queryAllByTestId('file-item')).toHaveLength(0);
  });

  it('shows modified dot for modified files', () => {
    render(React.createElement(FileTreeSection, createProps({
      modifiedFiles: new Set(['/main.js']),
    })));
    const dots = screen.getAllByTestId('file-modified-dot');
    expect(dots[0]).toHaveClass('visible');
  });

  it('hides modified dot for unmodified files', () => {
    render(React.createElement(FileTreeSection, createProps()));
    const dots = screen.queryAllByTestId('file-modified-dot');
    if (dots.length > 0) {
      expect(dots[0]).not.toHaveClass('visible');
    }
  });
});

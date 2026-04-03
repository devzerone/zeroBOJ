// @MX:NOTE: FileTreeSection - file tree with dark theme, supports create/delete/select/collapse

import React, { useState, useCallback } from 'react';

export function FileTreeSection({
  files,
  activeFile,
  modifiedFiles,
  collapsed,
  onFileSelect,
  onFileCreate,
  onFileDelete,
  onToggleCollapse,
}) {
  const [isCreating, setIsCreating] = useState(false);
  const sortedFiles = [...files].sort();

  const handleCreate = useCallback((fileName) => {
    if (fileName && /^[\w.\-]+$/.test(fileName)) {
      onFileCreate('/' + fileName);
    }
    setIsCreating(false);
  }, [onFileCreate]);

  const handleCancelCreate = useCallback(() => {
    setIsCreating(false);
  }, []);

  const headerEl = React.createElement('div', {
    className: 'file-tree-header',
  },
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '4px' } },
      React.createElement('button', {
        onClick: onToggleCollapse,
        'data-testid': 'file-tree-toggle',
        className: 'file-tree-toggle-btn',
      }, collapsed ? '\u25B6' : '\u25BC'),
      React.createElement('span', { className: 'file-tree-title' }, 'Files')
    ),
    React.createElement('button', {
      onClick: () => setIsCreating(true),
      className: 'file-tree-new-btn',
    }, '+ New')
  );

  const treeContent = collapsed ? null : React.createElement('div', { className: 'file-tree-content' },
    ...sortedFiles.map((filePath) => {
      const fileName = filePath.split('/').pop();
      const isActive = filePath === activeFile;
      const isModified = modifiedFiles && modifiedFiles.has(filePath);
      const canDelete = fileName !== 'main.js';

      const handleDelete = (e) => {
        e.stopPropagation();
        if (!canDelete) {
          alert('\uBA54\uC778 \uD30C\uC77C\uC740 \uC0AD\uC81C\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.');
          return;
        }
        onFileDelete(filePath);
      };

      return React.createElement('div', {
        key: filePath,
        'data-testid': 'file-item',
        className: 'file-tree-item' + (isActive ? ' active' : '') + (isModified ? ' modified' : ''),
        onClick: () => onFileSelect(filePath),
      },
        React.createElement('span', { className: 'file-name' }, fileName),
        React.createElement('span', {
          'data-testid': 'file-modified-dot',
          className: 'modified-dot' + (isModified ? ' visible' : ''),
        }),
        React.createElement('button', {
          'data-testid': 'file-delete',
          className: 'file-delete',
          onClick: handleDelete,
          title: 'Delete file',
        }, '\u00D7')
      );
    }),
    isCreating && React.createElement('input', {
      key: '__new__',
      type: 'text',
      className: 'file-tree-new-input',
      placeholder: 'filename.js',
      autoFocus: true,
      onKeyDown: (e) => {
        if (e.key === 'Enter') handleCreate(e.target.value.trim());
        else if (e.key === 'Escape') handleCancelCreate();
      },
    })
  );

  return React.createElement('div', { className: 'file-tree-area' },
    headerEl,
    treeContent,
  );
}

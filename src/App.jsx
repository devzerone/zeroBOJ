// @MX:NOTE: Main App - VS Code dark theme IDE layout
import React, { useCallback, useMemo, useRef, useEffect } from 'react';
import { SidePanelProvider, useSidePanelContext } from './context/SidePanelContext.jsx';
import { useChromeMessages } from './hooks/useChromeMessages.js';
import { useVFS } from './hooks/useVFS.js';
import { CodeRunner } from '../editor/runner.js';
import { Header } from './components/Header.jsx';
import { ControlBar } from './components/ControlBar.jsx';
import { FileTreeSection } from './components/FileTreeSection.jsx';
import { TestCasesSection } from './components/TestCasesSection.jsx';
import { EditorSection } from './components/EditorSection.jsx';

function AppContent() {
  const ctx = useChromeMessages();
  const vfs = useVFS(ctx.problemId);
  const runnerRef = useRef(null);

  useEffect(() => {
    runnerRef.current = new CodeRunner({ timeout: 5000 });
    return () => {
      runnerRef.current?.destroy();
      runnerRef.current = null;
    };
  }, []);

  const handleRun = useCallback(() => {
    const code = vfs.readFile('/main.js');
    if (!code || !code.trim()) return;
    const virtualFiles = vfs.getAllFiles();
    if (!runnerRef.current) return;
    ctx.runAllTests(runnerRef.current, code, virtualFiles);
  }, [ctx, vfs]);

  const handleFileSelect = useCallback((path) => {
    if (path === ctx.activeFile) return;
    ctx.setActiveFile(path);
  }, [ctx]);

  const handleFileCreate = useCallback((path) => {
    vfs.writeFile(path, '');
    vfs.persistVFS();
  }, [vfs]);

  const handleFileDelete = useCallback((path) => {
    vfs.deleteFile(path);
    vfs.persistVFS();
    if (ctx.activeFile === path) {
      ctx.setActiveFile('/main.js');
    }
  }, [vfs, ctx]);

  const handleCodeChange = useCallback((code) => {
    vfs.writeFile(ctx.activeFile, code);
  }, [vfs, ctx.activeFile]);

  const files = useMemo(() => {
    return Object.keys(vfs.getAllFiles());
  }, [vfs.version]);

  return React.createElement('div', { className: 'ide-root' },
    React.createElement(Header),
    React.createElement('div', { className: 'ide-main' },
      React.createElement(FileTreeSection, {
        files,
        activeFile: ctx.activeFile,
        modifiedFiles: vfs.modifiedFiles,
        collapsed: ctx.fileTreeCollapsed,
        onFileSelect: handleFileSelect,
        onFileCreate: handleFileCreate,
        onFileDelete: handleFileDelete,
        onToggleCollapse: ctx.toggleFileTree,
      }),
      React.createElement('div', { className: 'ide-editor-pane' },
        React.createElement(EditorSection, {
          onRun: handleRun,
          onCodeChange: handleCodeChange,
        })
      )
    ),
    React.createElement(ControlBar, { onRun: handleRun }),
    React.createElement('div', { className: 'ide-bottom' },
      React.createElement(TestCasesSection, {
        testCases: ctx.testCases,
        maxTestCases: 20,
        onAdd: ctx.addTestCase,
        onRemove: ctx.removeTestCase,
        onEdit: ctx.editTestCase,
      })
    )
  );
}

export default function App() {
  return React.createElement(SidePanelProvider, null,
    React.createElement(AppContent)
  );
}

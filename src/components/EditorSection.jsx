// @MX:NOTE: EditorSection - Monaco Editor with VS Code dark theme
// CSP workaround: Configure @monaco-editor/react loader to use locally bundled Monaco
// instead of loading from CDN (which violates Chrome Extension CSP script-src 'self')

import React from 'react';
import Editor from '@monaco-editor/react';
import { useEditor } from '../hooks/useEditor.js';

// Configure Monaco loader BEFORE any Editor component renders
// This prevents the CDN fetch that causes CSP violations
import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';

loader.config({ monaco });

// CSP workaround: Monaco workers on main thread for Chrome Extension
self.MonacoEnvironment = {
  getWorker: function () {
    return null;
  },
};

export function EditorSection({ onRun, onCodeChange }) {
  const { handleEditorMount } = useEditor(onRun, onCodeChange);

  return React.createElement(Editor, {
    height: '100%',
    defaultLanguage: 'javascript',
    theme: 'vs-dark',
    onMount: handleEditorMount,
    options: {
      fontSize: 13,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      wordWrap: 'on',
      padding: { top: 8 },
      lineNumbers: 'on',
      automaticLayout: true,
    },
  });
}

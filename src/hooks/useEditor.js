// @MX:NOTE: useEditor hook - Monaco Editor lifecycle management
// Returns handleEditorMount, getCode, setCode, focus

import { useRef, useCallback } from 'react';

export function useEditor(onRun, onCodeChange) {
  const editorRef = useRef(null);
  const onCodeChangeRef = useRef(onCodeChange);
  const onRunRef = useRef(onRun);

  onCodeChangeRef.current = onCodeChange;
  onRunRef.current = onRun;

  const handleEditorMount = useCallback((editor, monaco) => {
    editorRef.current = editor;

    editor.onDidChangeModelContent(() => {
      if (onCodeChangeRef.current) {
        onCodeChangeRef.current(editor.getValue());
      }
    });

    // Ctrl+Enter / Cmd+Enter shortcut for running code
    if (onRunRef.current && monaco) {
      editor.addCommand(
        monaco.KeyModifier.CtrlCmd | monaco.KeyCode.Enter,
        () => onRunRef.current(),
      );
    }
  }, []);

  const getCode = useCallback(() => {
    if (!editorRef.current) return '';
    return editorRef.current.getValue();
  }, []);

  const setCode = useCallback((code) => {
    if (!editorRef.current) return;
    const model = editorRef.current.getModel();
    if (model) {
      editorRef.current.executeEdits('setCode', [{
        range: model.getFullModelRange(),
        text: code,
      }]);
    }
  }, []);

  const focus = useCallback(() => {
    if (editorRef.current) editorRef.current.focus();
  }, []);

  return { handleEditorMount, getCode, setCode, focus };
}

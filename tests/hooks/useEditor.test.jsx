// @MX:NOTE: useEditor hook tests - Monaco Editor integration

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useEditor } from '../../src/hooks/useEditor.js';

describe('useEditor', () => {
  it('should return handleEditorMount, getCode, setCode, focus', () => {
    const { result } = renderHook(() => useEditor());
    expect(result.current.handleEditorMount).toBeDefined();
    expect(result.current.getCode).toBeDefined();
    expect(result.current.setCode).toBeDefined();
    expect(result.current.focus).toBeDefined();
  });

  it('should store editor ref on handleEditorMount', () => {
    const { result } = renderHook(() => useEditor());
    const mockEditor = { getValue: () => 'hello', focus: vi.fn(), onDidChangeModelContent: vi.fn() };
    act(() => {
      result.current.handleEditorMount(mockEditor);
    });
    const code = result.current.getCode();
    expect(code).toBe('hello');
  });

  it('should update code via setCode', () => {
    const { result } = renderHook(() => useEditor());
    const mockEditor = {
      getValue: () => 'old code',
      focus: vi.fn(),
      onDidChangeModelContent: vi.fn(),
    };
    const mockModel = { getFullModelRange: () => ({ startLineNumber: 1, endLineNumber: 1, startColumn: 1, endColumn: 1 }) };
    mockEditor.getModel = vi.fn(() => mockModel);
    mockEditor.executeEdits = vi.fn();
    act(() => {
      result.current.handleEditorMount(mockEditor);
    });
    act(() => {
      result.current.setCode('new code');
    });
    expect(mockEditor.executeEdits).toHaveBeenCalled();
  });

  it('should focus editor via focus', () => {
    const { result } = renderHook(() => useEditor());
    const mockEditor = { getValue: () => '', focus: vi.fn(), onDidChangeModelContent: vi.fn() };
    act(() => {
      result.current.handleEditorMount(mockEditor);
    });
    result.current.focus();
    expect(mockEditor.focus).toHaveBeenCalled();
  });

  it('should register Ctrl+Enter run shortcut', () => {
    const onRun = vi.fn();
    const { result } = renderHook(() => useEditor(onRun));
    const mockEditor = { getValue: () => '', onDidChangeModelContent: vi.fn() };
    const mockMonaco = {
      KeyModifier: { CtrlCmd: 2048 },
      KeyCode: { Enter: 3 },
    };
    const addCommand = vi.fn();
    mockEditor.addCommand = addCommand;
    act(() => {
      result.current.handleEditorMount(mockEditor, mockMonaco);
    });
    expect(addCommand).toHaveBeenCalled();
  });

  it('should register onDidChangeModelContent for onCodeChange', () => {
    const onCodeChange = vi.fn();
    const { result } = renderHook(() => useEditor(undefined, onCodeChange));
    const mockEditor = { getValue: () => '' };
    const listeners = [];
    mockEditor.onDidChangeModelContent = vi.fn((cb) => listeners.push(cb));
    act(() => {
      result.current.handleEditorMount(mockEditor);
    });
    expect(mockEditor.onDidChangeModelContent).toHaveBeenCalled();
  });
});

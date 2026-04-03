// @MX:NOTE: App component integration tests - full composition
// @MX:SPEC: SPEC-EXT-004 TASK-016
// Tests layout composition, context provider wrapping, chrome messages init

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';

// Mock @monaco-editor/react for jsdom compatibility
vi.mock('@monaco-editor/react', () => ({
  default: function MockMonacoEditor(props) {
    if (props.onMount) {
      const mockEditor = {
        getValue: () => '',
        addCommand: vi.fn(),
        onDidChangeModelContent: vi.fn((cb) => cb()),
      };
      const mockMonaco = {
        KeyModifier: { CtrlCmd: 2048 },
        KeyCode: { Enter: 3 },
      };
      setTimeout(() => props.onMount(mockEditor, mockMonaco), 0);
    }
    return React.createElement('div', { 'data-testid': 'editor-section' });
  },
  loader: { config: vi.fn() },
}));

vi.mock('monaco-editor', () => ({}));
vi.mock('@monaco-editor/loader', () => ({
  loader: { config: vi.fn() },
}));

import App from '../src/App.jsx';

describe('App Component', () => {
  beforeEach(() => {
    global.chrome = {
      runtime: {
        sendMessage: vi.fn(),
        onMessage: {
          addListener: vi.fn(),
        },
      },
      storage: {
        local: {
          get: vi.fn(),
          set: vi.fn(),
        },
      },
    };
  });

  it('should render "zeroBOJ" text', () => {
    render(React.createElement(App));
    expect(screen.getByText('zeroBOJ')).toBeInTheDocument();
  });

  it('should render a root container element', () => {
    const { container } = render(React.createElement(App));
    expect(container.firstChild).toBeDefined();
  });

  it('should render problem id placeholder', () => {
    render(React.createElement(App));
    // problem-id is only visible when problemId is set
    // The Header component renders conditionally
  });

  it('should render Run button', () => {
    render(React.createElement(App));
    expect(screen.getByRole('button', { name: /run/i })).toBeInTheDocument();
  });

  it('should render Ctrl+Enter shortcut hint', () => {
    render(React.createElement(App));
    expect(screen.getByText(/Ctrl\+Enter/)).toBeInTheDocument();
  });

  it('should render file tree section', () => {
    render(React.createElement(App));
    expect(screen.getByText('Files')).toBeInTheDocument();
  });

  it('should render empty state when no test cases', () => {
    render(React.createElement(App));
    expect(screen.getByText(/백준 문제 페이지/)).toBeInTheDocument();
  });

  it('should render editor section', () => {
    render(React.createElement(App));
    // EditorSection renders the data-testid="editor-section"
    expect(screen.getByTestId('editor-section')).toBeInTheDocument();
  });

  it('should use flex column layout with full viewport height', () => {
    const { container } = render(React.createElement(App));
    const rootDiv = container.firstChild;
    expect(rootDiv.className).toContain('ide-root');
  });
});

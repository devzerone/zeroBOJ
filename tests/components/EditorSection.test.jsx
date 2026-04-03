// @MX:NOTE: EditorSection component tests - Monaco Editor integration

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import React from 'react';

// Mock @monaco-editor/react
vi.mock('@monaco-editor/react', () => ({
  default: function MockMonacoEditor(props) {
    // Simulate onMount call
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

import { EditorSection } from '../../src/components/EditorSection.jsx';
import { SidePanelProvider } from '../../src/context/SidePanelContext.jsx';

function wrapper({ children }) {
  return React.createElement(SidePanelProvider, null, children);
}

describe('EditorSection', () => {
  beforeEach(() => {
    global.chrome = {
      runtime: { sendMessage: vi.fn(), onMessage: { addListener: vi.fn() } },
      storage: { local: { get: vi.fn((key, cb) => cb({})), set: vi.fn((data, cb) => cb && cb()) } },
    };
  });

  it('should render Monaco editor', () => {
    render(React.createElement(EditorSection), { wrapper });
    expect(screen.getByTestId('editor-section')).toBeInTheDocument();
  });

  it('should pass onRun and onCodeChange props', () => {
    const onRun = vi.fn();
    const onCodeChange = vi.fn();
    render(React.createElement(EditorSection, { onRun, onCodeChange }), { wrapper });
    // Monaco editor renders (mock handles onMount internally)
  });
});

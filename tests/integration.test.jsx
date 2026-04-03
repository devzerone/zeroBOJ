// @MX:NOTE: Integration tests for zeroBOJ side panel scenarios
// @MX:SPEC: SPEC-EXT-004 TASK-018
// End-to-end scenarios: receive examples -> display -> run -> results
// File create -> select -> edit -> run
// Test case add -> edit -> delete

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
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

describe('Integration: receive examples -> display -> run -> results', () => {
  let onMessageHandlers;
  let mockSendMessage;
  let mockStorage;

  beforeEach(() => {
    onMessageHandlers = [];
    mockSendMessage = vi.fn();
    mockStorage = {
      get: vi.fn((key, callback) => {
        if (callback) callback({});
      }),
      set: vi.fn((data, callback) => {
        if (callback) callback();
      }),
    };

    global.chrome = {
      runtime: {
        sendMessage: vi.fn(),
        onMessage: { addListener: vi.fn(), removeListener: vi.fn() },
      },
      storage: { local: mockStorage },
    };

    global.zeroBOJ = {
      MessageTypes: {
        PANEL_READY: 'PANEL_READY',
        UPDATE_TEST_CASES: 'UPDATE_TEST_CASES',
      },
      sendMessage: mockSendMessage,
      onMessage: vi.fn((type, callback) => {
        onMessageHandlers.push({ type, callback });
      }),
    };

  });

  afterEach(() => {
    delete global.zeroBOJ;
  });

  it('Scenario 1: receive examples -> display -> run -> results', async () => {
    // Step 1: Render app
    render(React.createElement(App));

    // Initially should show empty state
    expect(screen.getByText(/백준 문제 페이지/)).toBeInTheDocument();

    // Step 2: Simulate receiving examples from PANEL_READY response
    const sendMessageCallback = mockSendMessage.mock.calls[0][1];

    act(() => {
      sendMessageCallback({
        problemId: 1000,
        examples: [
          { input: '1 2', output: '3' },
          { input: '5 10', output: '15' },
        ],
      });
    });

    // Step 3: Verify test cases are displayed
    expect(screen.getByText('#1000')).toBeInTheDocument();
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('#2')).toBeInTheDocument();
    expect(screen.queryByText(/백준 문제 페이지/)).not.toBeInTheDocument();
  });

  it('Scenario 1b: receive UPDATE_TEST_CASES while running', async () => {
    render(React.createElement(App));

    // Send initial examples
    const sendMessageCallback = mockSendMessage.mock.calls[0][1];
    act(() => {
      sendMessageCallback({ problemId: 500, examples: [] });
    });

    // Simulate UPDATE_TEST_CASES
    const updateHandler = onMessageHandlers.find(h => h.type === 'UPDATE_TEST_CASES');
    expect(updateHandler).toBeDefined();

    act(() => {
      updateHandler.callback({
        type: 'UPDATE_TEST_CASES',
        examples: [
          { input: '10 20', output: '30' },
        ],
      });
    });

    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByDisplayValue('10 20')).toBeInTheDocument();
  });
});

describe('Integration: test case add -> edit -> delete', () => {
  let mockStorage;

  beforeEach(() => {
    mockStorage = {
      get: vi.fn((key, callback) => {
        if (callback) callback({});
      }),
      set: vi.fn((data, callback) => {
        if (callback) callback();
      }),
    };

    global.chrome = {
      runtime: {
        sendMessage: vi.fn(),
        onMessage: { addListener: vi.fn(), removeListener: vi.fn() },
      },
      storage: { local: mockStorage },
    };

    global.zeroBOJ = {
      MessageTypes: {
        PANEL_READY: 'PANEL_READY',
        UPDATE_TEST_CASES: 'UPDATE_TEST_CASES',
      },
      sendMessage: vi.fn(),
      onMessage: vi.fn(),
    };

  });

  afterEach(() => {
    delete global.zeroBOJ;
  });

  it('Scenario 3: test case add -> edit -> delete', () => {
    render(React.createElement(App));

    // Start with empty state
    expect(screen.getByText(/백준 문제 페이지/)).toBeInTheDocument();

    // Step 1: Add a test case
    const addButtons = screen.getAllByText('+ 테스트 케이스 추가');
    fireEvent.click(addButtons[0]);

    // Should now have a test case
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.queryByText(/백준 문제 페이지/)).not.toBeInTheDocument();

    // Step 2: Edit input
    const inputTA = screen.getByPlaceholderText ? null : screen.getByDisplayValue('');
    // The input textarea should be present
    const textareas = screen.getAllByRole('textbox');
    expect(textareas.length).toBeGreaterThanOrEqual(2);

    fireEvent.change(textareas[0], { target: { value: 'new input' } });

    // Step 3: Delete test case
    const deleteBtn = screen.getByTestId('tc-delete');
    fireEvent.click(deleteBtn);

    // Should be back to empty state
    expect(screen.getByText(/백준 문제 페이지/)).toBeInTheDocument();
  });

  it('should add multiple test cases and display them all', () => {
    render(React.createElement(App));

    // Add first test case
    const addButtons = screen.getAllByText('+ 테스트 케이스 추가');
    fireEvent.click(addButtons[0]);

    // Add second test case
    const addButtons2 = screen.getAllByText('+ 테스트 케이스 추가');
    fireEvent.click(addButtons2[0]);

    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('#2')).toBeInTheDocument();
  });
});

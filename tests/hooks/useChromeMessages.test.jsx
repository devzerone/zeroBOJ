// @MX:NOTE: useChromeMessages hook tests - Chrome message integration
// @MX:SPEC: SPEC-EXT-004 TASK-006

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { useChromeMessages } from '../../src/hooks/useChromeMessages.js';
import { SidePanelProvider } from '../../src/context/SidePanelContext.jsx';

function wrapper({ children }) {
  return React.createElement(SidePanelProvider, null, children);
}

describe('useChromeMessages', () => {
  let onMessageHandlers;
  let mockSendMessage;

  beforeEach(() => {
    onMessageHandlers = [];
    mockSendMessage = vi.fn();

    // Mock chrome API
    global.chrome = {
      runtime: {
        sendMessage: vi.fn(),
        onMessage: {
          addListener: vi.fn(),
          removeListener: vi.fn(),
        },
      },
      storage: {
        local: {
          get: vi.fn(),
          set: vi.fn(),
        },
      },
    };

    // Mock window.zeroBOJ with sendMessage, onMessage, and MessageTypes
    // This mirrors how messages.js exposes these on the global object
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

  it('should send PANEL_READY message on mount', () => {
    renderHook(() => useChromeMessages(), { wrapper });

    expect(mockSendMessage).toHaveBeenCalledWith(
      { type: 'PANEL_READY' },
      expect.any(Function)
    );
  });

  it('should register onMessage listener for UPDATE_TEST_CASES', () => {
    renderHook(() => useChromeMessages(), { wrapper });

    expect(global.zeroBOJ.onMessage).toHaveBeenCalledWith(
      'UPDATE_TEST_CASES',
      expect.any(Function)
    );
  });

  it('should load test cases when receiving UPDATE_TEST_CASES with examples', () => {
    const { result } = renderHook(() => useChromeMessages(), { wrapper });

    // Find the UPDATE_TEST_CASES handler
    const handler = onMessageHandlers.find(h => h.type === 'UPDATE_TEST_CASES');
    expect(handler).toBeDefined();

    act(() => {
      handler.callback({
        type: 'UPDATE_TEST_CASES',
        examples: [
          { input: '1 2', output: '3' },
          { input: '5', output: '10' },
        ],
      });
    });

    expect(result.current.testCases).toHaveLength(2);
    expect(result.current.testCases[0].input).toBe('1 2');
  });

  it('should set problemId from PANEL_READY response', () => {
    const { result } = renderHook(() => useChromeMessages(), { wrapper });

    // Get the callback passed to sendMessage
    const sendMessageCallback = mockSendMessage.mock.calls[0][1];

    act(() => {
      sendMessageCallback({ problemId: 1000, examples: [] });
    });

    expect(result.current.problemId).toBe(1000);
  });

  it('should load test cases from PANEL_READY response', () => {
    const { result } = renderHook(() => useChromeMessages(), { wrapper });

    const sendMessageCallback = mockSendMessage.mock.calls[0][1];

    act(() => {
      sendMessageCallback({
        problemId: 2000,
        examples: [{ input: 'hello', output: 'world' }],
      });
    });

    expect(result.current.problemId).toBe(2000);
    expect(result.current.testCases).toHaveLength(1);
    expect(result.current.testCases[0].input).toBe('hello');
  });

  it('should ignore UPDATE_TEST_CASES without examples', () => {
    const { result } = renderHook(() => useChromeMessages(), { wrapper });

    const handler = onMessageHandlers.find(h => h.type === 'UPDATE_TEST_CASES');

    act(() => {
      handler.callback({ type: 'UPDATE_TEST_CASES' });
    });

    expect(result.current.testCases).toHaveLength(0);
  });

  it('should handle null response from sendMessage', () => {
    renderHook(() => useChromeMessages(), { wrapper });

    const sendMessageCallback = mockSendMessage.mock.calls[0][1];

    expect(() => sendMessageCallback(null)).not.toThrow();
    expect(() => sendMessageCallback(undefined)).not.toThrow();
  });

  it('should handle empty examples array from PANEL_READY', () => {
    const { result } = renderHook(() => useChromeMessages(), { wrapper });

    const sendMessageCallback = mockSendMessage.mock.calls[0][1];

    act(() => {
      sendMessageCallback({ problemId: 3000, examples: [] });
    });

    expect(result.current.problemId).toBe(3000);
    expect(result.current.testCases).toHaveLength(0);
  });
});

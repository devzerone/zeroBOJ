// @MX:NOTE: SidePanelContext tests - state management via useReducer
// @MX:SPEC: SPEC-EXT-004 TASK-005

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { SidePanelProvider, useSidePanelContext } from '../../src/context/SidePanelContext.jsx';

// Wrapper helper for hooks that need Provider context
function wrapper({ children }) {
  return React.createElement(SidePanelProvider, null, children);
}

describe('SidePanelContext', () => {
  beforeEach(() => {
    // Chrome API mocking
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

  describe('Initial State', () => {
    it('should have correct initial state', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      expect(result.current.problemId).toBeNull();
      expect(result.current.activeFile).toBe('/main.js');
      expect(result.current.testCases).toEqual([]);
      expect(result.current.isRunning).toBe(false);
      expect(result.current.fileTreeCollapsed).toBe(false);
    });
  });

  describe('setProblemId', () => {
    it('should set problemId', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      act(() => {
        result.current.setProblemId(1000);
      });

      expect(result.current.problemId).toBe(1000);
    });

    it('should update problemId to null', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      act(() => {
        result.current.setProblemId(1000);
      });
      act(() => {
        result.current.setProblemId(null);
      });

      expect(result.current.problemId).toBeNull();
    });
  });

  describe('setActiveFile', () => {
    it('should set active file', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      act(() => {
        result.current.setActiveFile('/utils.js');
      });

      expect(result.current.activeFile).toBe('/utils.js');
    });
  });

  describe('loadTestCases', () => {
    it('should load test cases from examples array', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      const examples = [
        { input: '1 2', output: '3' },
        { input: '5 10', output: '15' },
      ];

      act(() => {
        result.current.loadTestCases(examples);
      });

      expect(result.current.testCases).toHaveLength(2);
      expect(result.current.testCases[0]).toEqual({
        id: 1,
        input: '1 2',
        expectedOutput: '3',
        actualOutput: '',
        status: 'waiting',
        executionTime: null,
        isCustom: false,
      });
      expect(result.current.testCases[1]).toEqual({
        id: 2,
        input: '5 10',
        expectedOutput: '15',
        actualOutput: '',
        status: 'waiting',
        executionTime: null,
        isCustom: false,
      });
    });

    it('should replace existing test cases', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      act(() => {
        result.current.loadTestCases([{ input: 'a', output: 'b' }]);
      });
      act(() => {
        result.current.loadTestCases([{ input: 'c', output: 'd' }, { input: 'e', output: 'f' }]);
      });

      expect(result.current.testCases).toHaveLength(2);
      expect(result.current.testCases[0].input).toBe('c');
    });
  });

  describe('addTestCase', () => {
    it('should add a custom test case', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      act(() => {
        result.current.addTestCase();
      });

      expect(result.current.testCases).toHaveLength(1);
      expect(result.current.testCases[0]).toEqual({
        id: 1,
        input: '',
        expectedOutput: '',
        actualOutput: '',
        status: 'waiting',
        executionTime: null,
        isCustom: true,
      });
    });

    it('should add test case with incrementing id', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      act(() => {
        result.current.loadTestCases([{ input: 'a', output: 'b' }]);
      });
      act(() => {
        result.current.addTestCase();
      });

      expect(result.current.testCases).toHaveLength(2);
      // New test case id should be greater than existing max id
      expect(result.current.testCases[1].id).toBeGreaterThan(result.current.testCases[0].id);
    });

    it('should not add beyond max 20 test cases', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      // Add 20 test cases via examples
      const examples = Array.from({ length: 20 }, (_, i) => ({
        input: `input${i}`,
        output: `output${i}`,
      }));

      act(() => {
        result.current.loadTestCases(examples);
      });

      // Spy on global alert
      const alertSpy = vi.spyOn(global, 'alert').mockImplementation(() => {});

      act(() => {
        result.current.addTestCase();
      });

      expect(result.current.testCases).toHaveLength(20);
      expect(alertSpy).toHaveBeenCalledWith('테스트 케이스는 최대 20개까지 추가할 수 있습니다.');

      alertSpy.mockRestore();
    });
  });

  describe('removeTestCase', () => {
    it('should remove test case by id', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      act(() => {
        result.current.loadTestCases([
          { input: 'a', output: 'b' },
          { input: 'c', output: 'd' },
          { input: 'e', output: 'f' },
        ]);
      });

      act(() => {
        result.current.removeTestCase(2);
      });

      expect(result.current.testCases).toHaveLength(2);
      expect(result.current.testCases.find(tc => tc.id === 2)).toBeUndefined();
    });
  });

  describe('editTestCase', () => {
    it('should edit test case field and reset status', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      act(() => {
        result.current.loadTestCases([{ input: 'a', output: 'b' }]);
      });

      // Simulate a pass status first
      act(() => {
        result.current.updateTestCase(1, { status: 'pass', actualOutput: 'b' });
      });

      expect(result.current.testCases[0].status).toBe('pass');

      // Edit input - should reset status to waiting
      act(() => {
        result.current.editTestCase(1, 'input', 'new input');
      });

      expect(result.current.testCases[0].input).toBe('new input');
      expect(result.current.testCases[0].status).toBe('waiting');
      expect(result.current.testCases[0].actualOutput).toBe('');
      expect(result.current.testCases[0].executionTime).toBeNull();
    });

    it('should edit expectedOutput field', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      act(() => {
        result.current.loadTestCases([{ input: 'a', output: 'b' }]);
      });

      act(() => {
        result.current.editTestCase(1, 'expectedOutput', 'new output');
      });

      expect(result.current.testCases[0].expectedOutput).toBe('new output');
      expect(result.current.testCases[0].status).toBe('waiting');
    });
  });

  describe('setIsRunning', () => {
    it('should set running state', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      act(() => {
        result.current.setIsRunning(true);
      });

      expect(result.current.isRunning).toBe(true);

      act(() => {
        result.current.setIsRunning(false);
      });

      expect(result.current.isRunning).toBe(false);
    });
  });

  describe('toggleFileTree', () => {
    it('should toggle file tree collapsed state', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      expect(result.current.fileTreeCollapsed).toBe(false);

      act(() => {
        result.current.toggleFileTree();
      });

      expect(result.current.fileTreeCollapsed).toBe(true);

      act(() => {
        result.current.toggleFileTree();
      });

      expect(result.current.fileTreeCollapsed).toBe(false);
    });
  });

  describe('updateTestCase', () => {
    it('should update test case with partial data', () => {
      const { result } = renderHook(() => useSidePanelContext(), { wrapper });

      act(() => {
        result.current.loadTestCases([{ input: 'a', output: 'b' }]);
      });

      act(() => {
        result.current.updateTestCase(1, {
          status: 'pass',
          actualOutput: 'b',
          executionTime: 42,
        });
      });

      expect(result.current.testCases[0].status).toBe('pass');
      expect(result.current.testCases[0].actualOutput).toBe('b');
      expect(result.current.testCases[0].executionTime).toBe(42);
      // input and expectedOutput should remain unchanged
      expect(result.current.testCases[0].input).toBe('a');
      expect(result.current.testCases[0].expectedOutput).toBe('b');
    });
  });

  describe('Provider requirements', () => {
    it('should throw error when useSidePanelContext used outside Provider', () => {
      // Suppress console.error for expected error
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => {
        renderHook(() => useSidePanelContext());
      }).toThrow();

      spy.mockRestore();
    });
  });
});

// @MX:NOTE: runAllTests integration tests - code execution via CodeRunner
// @MX:SPEC: SPEC-EXT-004 TASK-013
// Tests sequential test execution, result comparison, timeout handling

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { SidePanelProvider, useSidePanelContext } from '../../src/context/SidePanelContext.jsx';

function wrapper({ children }) {
  return React.createElement(SidePanelProvider, null, children);
}

describe('runAllTests', () => {
  let hookResult;

  beforeEach(() => {
    global.chrome = {
      runtime: { sendMessage: vi.fn(), onMessage: { addListener: vi.fn() } },
      storage: { local: { get: vi.fn(), set: vi.fn() } },
    };
  });

  afterEach(() => {
    if (hookResult) {
      hookResult.unmount();
      hookResult = null;
    }
  });

  it('should set isRunning to true during execution', async () => {
    hookResult = renderHook(() => useSidePanelContext(), { wrapper });
    const { result } = hookResult;

    act(() => {
      result.current.loadTestCases([{ input: '1', output: '1' }]);
    });

    let resolveRun;
    const mockRunner = {
      run: vi.fn(() => new Promise(resolve => { resolveRun = resolve; })),
    };

    let isRunningDuringExecution = false;

    // Start execution inside act so dispatch flushes
    await act(async () => {
      result.current.runAllTests(mockRunner, 'console.log(1);', {});
      // Give React a tick to process the dispatch
    });

    // Now isRunning should be true (dispatch flushed by act)
    isRunningDuringExecution = result.current.isRunning;

    // Complete the runner
    await act(async () => {
      resolveRun({
        success: true, stdout: '1', stderr: '', error: null,
        executionTime: 10, timedOut: false,
      });
      // Wait for runAllTests to finish
      await new Promise(r => setTimeout(r, 0));
    });

    expect(isRunningDuringExecution).toBe(true);
    expect(result.current.isRunning).toBe(false);
  });

  it('should set test case status to pass when output matches', async () => {
    hookResult = renderHook(() => useSidePanelContext(), { wrapper });
    const { result } = hookResult;

    act(() => {
      result.current.loadTestCases([{ input: '1 2', output: '3' }]);
    });

    const mockRunner = {
      run: vi.fn(() => Promise.resolve({
        success: true, stdout: '3', stderr: '', error: null,
        executionTime: 15, timedOut: false,
      })),
    };

    await act(async () => {
      await result.current.runAllTests(mockRunner, 'console.log(3);', {});
    });

    expect(result.current.testCases[0].status).toBe('pass');
    expect(result.current.testCases[0].actualOutput).toBe('3');
    expect(result.current.testCases[0].executionTime).toBe(15);
  });

  it('should set test case status to fail when output does not match', async () => {
    hookResult = renderHook(() => useSidePanelContext(), { wrapper });
    const { result } = hookResult;

    act(() => {
      result.current.loadTestCases([{ input: '1', output: '2' }]);
    });

    const mockRunner = {
      run: vi.fn(() => Promise.resolve({
        success: true, stdout: '5', stderr: '', error: null,
        executionTime: 10, timedOut: false,
      })),
    };

    await act(async () => {
      await result.current.runAllTests(mockRunner, 'console.log(5);', {});
    });

    expect(result.current.testCases[0].status).toBe('fail');
    expect(result.current.testCases[0].actualOutput).toBe('5');
  });

  it('should set test case status to fail on runtime error', async () => {
    hookResult = renderHook(() => useSidePanelContext(), { wrapper });
    const { result } = hookResult;

    act(() => {
      result.current.loadTestCases([{ input: '1', output: '1' }]);
    });

    const mockRunner = {
      run: vi.fn(() => Promise.resolve({
        success: false, stdout: '', stderr: '',
        error: { name: 'Error', message: 'Something went wrong' },
        executionTime: 5, timedOut: false,
      })),
    };

    await act(async () => {
      await result.current.runAllTests(mockRunner, 'throw new Error("oops");', {});
    });

    expect(result.current.testCases[0].status).toBe('fail');
    expect(result.current.testCases[0].actualOutput).toBe('Something went wrong');
  });

  it('should set test case status to fail on timeout', async () => {
    hookResult = renderHook(() => useSidePanelContext(), { wrapper });
    const { result } = hookResult;

    act(() => {
      result.current.loadTestCases([{ input: '1', output: '1' }]);
    });

    const mockRunner = {
      run: vi.fn(() => Promise.resolve({
        success: false, stdout: '', stderr: '',
        error: { name: 'TimeoutError', message: '실행 시간이 초과되었습니다.' },
        executionTime: 5000, timedOut: true,
      })),
    };

    await act(async () => {
      await result.current.runAllTests(mockRunner, 'while(true){}', {});
    });

    expect(result.current.testCases[0].status).toBe('fail');
    expect(result.current.testCases[0].actualOutput).toBe('실행 시간 초과');
  });

  it('should execute test cases sequentially with correct inputs', async () => {
    hookResult = renderHook(() => useSidePanelContext(), { wrapper });
    const { result } = hookResult;

    act(() => {
      result.current.loadTestCases([
        { input: 'first_input', output: 'first_output' },
        { input: 'second_input', output: 'second_output' },
      ]);
    });

    const mockRunner = {
      run: vi.fn((code, input) => Promise.resolve({
        success: true, stdout: input + '_result', stderr: '', error: null,
        executionTime: 1, timedOut: false,
      })),
    };

    await act(async () => {
      await result.current.runAllTests(mockRunner, 'code', {});
    });

    expect(mockRunner.run).toHaveBeenCalledTimes(2);
    expect(mockRunner.run).toHaveBeenCalledWith('code', 'first_input', { virtualFiles: {} });
    expect(mockRunner.run).toHaveBeenCalledWith('code', 'second_input', { virtualFiles: {} });
  });

  it('should not run when already running', async () => {
    hookResult = renderHook(() => useSidePanelContext(), { wrapper });
    const { result } = hookResult;

    act(() => {
      result.current.loadTestCases([{ input: '1', output: '1' }]);
    });

    const mockRunner = {
      run: vi.fn(() => new Promise(resolve => {
        setTimeout(() => resolve({
          success: true, stdout: '1', stderr: '', error: null,
          executionTime: 10, timedOut: false,
        }), 100);
      })),
    };

    await act(async () => {
      // Start first run
      const firstRun = result.current.runAllTests(mockRunner, 'code', {});
      // Wait for dispatch to flush so isRunning becomes true
      await new Promise(r => setTimeout(r, 10));
      // Second call should be no-op while first is still running
      await result.current.runAllTests(mockRunner, 'code2', {});
      // Wait for first run to complete
      await firstRun;
    });

    // Should only have been called once (for the first run's test case)
    expect(mockRunner.run).toHaveBeenCalledTimes(1);
  });

  it('should not run when testCases is empty', async () => {
    hookResult = renderHook(() => useSidePanelContext(), { wrapper });
    const { result } = hookResult;

    const mockRunner = {
      run: vi.fn(),
    };

    await act(async () => {
      await result.current.runAllTests(mockRunner, 'code', {});
    });

    expect(mockRunner.run).not.toHaveBeenCalled();
    expect(result.current.isRunning).toBe(false);
  });

  it('should pass virtualFiles to runner', async () => {
    hookResult = renderHook(() => useSidePanelContext(), { wrapper });
    const { result } = hookResult;

    act(() => {
      result.current.loadTestCases([{ input: '1', output: '1' }]);
    });

    const mockRunner = {
      run: vi.fn(() => Promise.resolve({
        success: true, stdout: '1', stderr: '', error: null,
        executionTime: 1, timedOut: false,
      })),
    };

    const virtualFiles = { '/main.js': 'code', '/input.txt': 'data' };

    await act(async () => {
      await result.current.runAllTests(mockRunner, 'code', virtualFiles);
    });

    expect(mockRunner.run).toHaveBeenCalledWith('code', '1', { virtualFiles });
  });

  it('should normalize output for comparison (trailing whitespace/newlines)', async () => {
    hookResult = renderHook(() => useSidePanelContext(), { wrapper });
    const { result } = hookResult;

    act(() => {
      result.current.loadTestCases([{ input: '1', output: '3\n' }]);
    });

    const mockRunner = {
      run: vi.fn(() => Promise.resolve({
        success: true, stdout: '3  \n', stderr: '', error: null,
        executionTime: 1, timedOut: false,
      })),
    };

    await act(async () => {
      await result.current.runAllTests(mockRunner, 'code', {});
    });

    // Should pass because both get trimmed
    expect(result.current.testCases[0].status).toBe('pass');
  });
});

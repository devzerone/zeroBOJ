// @MX:NOTE: SidePanel state management via React Context + useReducer
// @MX:SPEC: SPEC-EXT-004 TASK-005, TASK-013
// Central state: problemId, activeFile, testCases, isRunning, fileTreeCollapsed
// runAllTests: sequential code execution against test cases via CodeRunner

import React, { createContext, useContext, useReducer, useRef, useCallback } from 'react';

const MAX_TEST_CASES = 20;

const SidePanelContext = createContext(null);

// Action types
const ACTIONS = {
  SET_PROBLEM_ID: 'SET_PROBLEM_ID',
  SET_ACTIVE_FILE: 'SET_ACTIVE_FILE',
  LOAD_TEST_CASES: 'LOAD_TEST_CASES',
  ADD_TEST_CASE: 'ADD_TEST_CASE',
  REMOVE_TEST_CASE: 'REMOVE_TEST_CASE',
  EDIT_TEST_CASE: 'EDIT_TEST_CASE',
  UPDATE_TEST_CASE: 'UPDATE_TEST_CASE',
  SET_IS_RUNNING: 'SET_IS_RUNNING',
  TOGGLE_FILE_TREE: 'TOGGLE_FILE_TREE',
};

const initialState = {
  problemId: null,
  activeFile: '/main.js',
  testCases: [],
  isRunning: false,
  fileTreeCollapsed: false,
};

function sidePanelReducer(state, action) {
  switch (action.type) {
    case ACTIONS.SET_PROBLEM_ID:
      return { ...state, problemId: action.payload };

    case ACTIONS.SET_ACTIVE_FILE:
      return { ...state, activeFile: action.payload };

    case ACTIONS.LOAD_TEST_CASES: {
      const testCases = action.payload.map((ex, i) => ({
        id: i + 1,
        input: ex.input ?? '',
        expectedOutput: ex.output ?? '',
        actualOutput: '',
        status: 'waiting',
        executionTime: null,
        isCustom: false,
      }));
      return { ...state, testCases };
    }

    case ACTIONS.ADD_TEST_CASE: {
      if (state.testCases.length >= MAX_TEST_CASES) {
        alert('테스트 케이스는 최대 20개까지 추가할 수 있습니다.');
        return state;
      }
      const newId = state.testCases.length > 0
        ? Math.max(...state.testCases.map(tc => tc.id)) + 1
        : 1;
      const newTestCase = {
        id: newId,
        input: '',
        expectedOutput: '',
        actualOutput: '',
        status: 'waiting',
        executionTime: null,
        isCustom: true,
      };
      return { ...state, testCases: [...state.testCases, newTestCase] };
    }

    case ACTIONS.REMOVE_TEST_CASE:
      return {
        ...state,
        testCases: state.testCases.filter(tc => tc.id !== action.payload),
      };

    case ACTIONS.EDIT_TEST_CASE: {
      const { id, field, value } = action.payload;
      return {
        ...state,
        testCases: state.testCases.map(tc =>
          tc.id === id
            ? { ...tc, [field]: value, status: 'waiting', actualOutput: '', executionTime: null }
            : tc
        ),
      };
    }

    case ACTIONS.UPDATE_TEST_CASE: {
      const { id, updates } = action.payload;
      return {
        ...state,
        testCases: state.testCases.map(tc =>
          tc.id === id ? { ...tc, ...updates } : tc
        ),
      };
    }

    case ACTIONS.SET_IS_RUNNING:
      return { ...state, isRunning: action.payload };

    case ACTIONS.TOGGLE_FILE_TREE:
      return { ...state, fileTreeCollapsed: !state.fileTreeCollapsed };

    default:
      return state;
  }
}

export function SidePanelProvider({ children }) {
  const [state, dispatch] = useReducer(sidePanelReducer, initialState);

  const actions = React.useMemo(() => ({
    setProblemId: (id) => dispatch({ type: ACTIONS.SET_PROBLEM_ID, payload: id }),
    setActiveFile: (file) => dispatch({ type: ACTIONS.SET_ACTIVE_FILE, payload: file }),
    loadTestCases: (examples) => dispatch({ type: ACTIONS.LOAD_TEST_CASES, payload: examples }),
    addTestCase: () => dispatch({ type: ACTIONS.ADD_TEST_CASE }),
    removeTestCase: (id) => dispatch({ type: ACTIONS.REMOVE_TEST_CASE, payload: id }),
    editTestCase: (id, field, value) =>
      dispatch({ type: ACTIONS.EDIT_TEST_CASE, payload: { id, field, value } }),
    updateTestCase: (id, updates) =>
      dispatch({ type: ACTIONS.UPDATE_TEST_CASE, payload: { id, updates } }),
    setIsRunning: (running) => dispatch({ type: ACTIONS.SET_IS_RUNNING, payload: running }),
    toggleFileTree: () => dispatch({ type: ACTIONS.TOGGLE_FILE_TREE }),
  }), [dispatch]);

  // Ref to track running state synchronously (dispatch is async)
  const isRunningRef = useRef(false);
  // Ref to track test cases for synchronous access
  const testCasesRef = useRef([]);

  const compareResults = useCallback((actual, expected) => {
    const normalize = (str) => str.trimEnd().replace(/\r\n/g, '\n');
    return normalize(actual) === normalize(expected);
  }, []);

  const runAllTests = useCallback(async (runner, code, virtualFiles) => {
    // Guard: synchronous check using ref (dispatch-based check has race condition)
    if (isRunningRef.current) return;
    if (testCasesRef.current.length === 0) return;

    isRunningRef.current = true;
    dispatch({ type: ACTIONS.SET_IS_RUNNING, payload: true });

    // Snapshot test cases at the start of execution
    const testCases = testCasesRef.current;

    // Reset all test cases to waiting
    for (const tc of testCases) {
      dispatch({
        type: ACTIONS.UPDATE_TEST_CASE,
        payload: { id: tc.id, updates: { actualOutput: '', status: 'waiting', executionTime: null } },
      });
    }

    // Execute sequentially
    for (const tc of testCases) {
      const result = await runner.run(code, tc.input, { virtualFiles });
      const actualOutput = result.success ? result.stdout : (result.error?.message ?? '');

      let status;
      if (result.timedOut) {
        status = 'fail';
      } else if (!result.success) {
        status = 'fail';
      } else if (tc.expectedOutput) {
        status = compareResults(actualOutput, tc.expectedOutput) ? 'pass' : 'fail';
      } else {
        status = 'waiting';
      }

      dispatch({
        type: ACTIONS.UPDATE_TEST_CASE,
        payload: {
          id: tc.id,
          updates: {
            actualOutput: result.timedOut ? '실행 시간 초과' : actualOutput,
            status,
            executionTime: result.executionTime,
          },
        },
      });
    }

    isRunningRef.current = false;
    dispatch({ type: ACTIONS.SET_IS_RUNNING, payload: false });
  }, [dispatch, compareResults]);

  const value = React.useMemo(() => {
    // Keep refs in sync with state for synchronous access in runAllTests
    testCasesRef.current = state.testCases;
    return {
      ...state,
      ...actions,
      runAllTests,
    };
  }, [state, actions, runAllTests]);

  return React.createElement(SidePanelContext.Provider, { value }, children);
}

export function useSidePanelContext() {
  const context = useContext(SidePanelContext);
  if (!context) {
    throw new Error('useSidePanelContext must be used within a SidePanelProvider');
  }
  return context;
}

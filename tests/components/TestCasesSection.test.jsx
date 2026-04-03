// @MX:NOTE: TestCasesSection component tests
// @MX:SPEC: SPEC-EXT-004 TASK-012

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { TestCasesSection } from '../../src/components/TestCasesSection.jsx';

function makeTC(id, input, output) {
  return {
    id: id,
    input: input || '',
    expectedOutput: output || '',
    actualOutput: '',
    status: 'waiting',
    executionTime: null,
  };
}

describe('TestCasesSection', () => {
  let onAdd;
  let onRemove;
  let onEdit;

  beforeEach(() => {
    onAdd = vi.fn();
    onRemove = vi.fn();
    onEdit = vi.fn();
  });

  it('shows empty state when testCases is empty', () => {
    var el = React.createElement(TestCasesSection, {
      testCases: [],
      maxTestCases: 20,
      onAdd: onAdd,
      onRemove: onRemove,
      onEdit: onEdit,
    });
    render(el);
    expect(screen.getByText(/백준 문제 페이지/)).toBeInTheDocument();
  });

  it('shows add button in empty state', () => {
    var el = React.createElement(TestCasesSection, {
      testCases: [],
      maxTestCases: 20,
      onAdd: onAdd,
      onRemove: onRemove,
      onEdit: onEdit,
    });
    render(el);
    expect(screen.getByText('+ 테스트 케이스 추가')).toBeInTheDocument();
  });

  it('renders test case items when present', () => {
    var tcs = [makeTC(1, 'in1', 'out1'), makeTC(2, 'in2', 'out2')];
    var el = React.createElement(TestCasesSection, {
      testCases: tcs,
      maxTestCases: 20,
      onAdd: onAdd,
      onRemove: onRemove,
      onEdit: onEdit,
    });
    render(el);
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('#2')).toBeInTheDocument();
  });

  it('shows add button at bottom when test cases exist', () => {
    var tcs = [makeTC(1)];
    var el = React.createElement(TestCasesSection, {
      testCases: tcs,
      maxTestCases: 20,
      onAdd: onAdd,
      onRemove: onRemove,
      onEdit: onEdit,
    });
    render(el);
    expect(screen.getByText('+ 테스트 케이스 추가')).toBeInTheDocument();
  });

  it('calls onAdd when add button clicked', () => {
    var tcs = [makeTC(1)];
    var el = React.createElement(TestCasesSection, {
      testCases: tcs,
      maxTestCases: 20,
      onAdd: onAdd,
      onRemove: onRemove,
      onEdit: onEdit,
    });
    render(el);
    fireEvent.click(screen.getByText('+ 테스트 케이스 추가'));
    expect(onAdd).toHaveBeenCalled();
  });

  it('calls onRemove when test case delete clicked', () => {
    var tcs = [makeTC(5, 'x', 'y')];
    var el = React.createElement(TestCasesSection, {
      testCases: tcs,
      maxTestCases: 20,
      onAdd: onAdd,
      onRemove: onRemove,
      onEdit: onEdit,
    });
    render(el);
    fireEvent.click(screen.getByTestId('tc-delete'));
    expect(onRemove).toHaveBeenCalledWith(5);
  });

  it('calls onEdit when input changes', () => {
    var tcs = [makeTC(1, 'old', 'out')];
    var el = React.createElement(TestCasesSection, {
      testCases: tcs,
      maxTestCases: 20,
      onAdd: onAdd,
      onRemove: onRemove,
      onEdit: onEdit,
    });
    render(el);
    var ta = screen.getByDisplayValue('old');
    fireEvent.change(ta, { target: { value: 'new' } });
    expect(onEdit).toHaveBeenCalledWith(1, 'input', 'new');
  });

  it('does not show empty state when test cases exist', () => {
    var tcs = [makeTC(1)];
    var el = React.createElement(TestCasesSection, {
      testCases: tcs,
      maxTestCases: 20,
      onAdd: onAdd,
      onRemove: onRemove,
      onEdit: onEdit,
    });
    render(el);
    expect(screen.queryByText(/백준 문제 페이지/)).not.toBeInTheDocument();
  });

  it('alerts when at max capacity', () => {
    var alertSpy = vi.spyOn(global, 'alert').mockImplementation(function() {});
    var tcs = [];
    for (var i = 0; i < 20; i++) {
      tcs.push(makeTC(i + 1));
    }
    var el = React.createElement(TestCasesSection, {
      testCases: tcs,
      maxTestCases: 20,
      onAdd: onAdd,
      onRemove: onRemove,
      onEdit: onEdit,
    });
    render(el);
    fireEvent.click(screen.getByText('+ 테스트 케이스 추가'));
    expect(onAdd).not.toHaveBeenCalled();
    expect(alertSpy).toHaveBeenCalledWith('테스트 케이스는 최대 20개까지 추가할 수 있습니다.');
    alertSpy.mockRestore();
  });
});

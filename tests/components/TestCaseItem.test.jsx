import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { TestCaseItem } from '../../src/components/TestCaseItem.jsx';

describe('TestCaseItem', () => {
  let onDelete, onEdit;

  beforeEach(() => {
    onDelete = vi.fn();
    onEdit = vi.fn();
  });

  const tc = {
    id: 1, input: '1 2', expectedOutput: '3',
    actualOutput: '', status: 'waiting', executionTime: null,
  };

  it('renders test case number', () => {
    render(React.createElement(TestCaseItem, {
      testCase: { ...tc, id: 5 }, onDelete, onEdit,
    }));
    expect(screen.getByText('#5')).toBeInTheDocument();
  });

  it('renders waiting badge', () => {
    render(React.createElement(TestCaseItem, { testCase: tc, onDelete, onEdit }));
    expect(screen.getByText('대기')).toBeInTheDocument();
    expect(screen.getByText('대기')).toHaveClass('status-waiting');
  });

  it('renders pass badge', () => {
    render(React.createElement(TestCaseItem, {
      testCase: { ...tc, status: 'pass' }, onDelete, onEdit,
    }));
    expect(screen.getByText('통과')).toHaveClass('status-pass');
  });

  it('renders fail badge', () => {
    render(React.createElement(TestCaseItem, {
      testCase: { ...tc, status: 'fail' }, onDelete, onEdit,
    }));
    expect(screen.getByText('실패')).toHaveClass('status-fail');
  });

  it('renders execution time', () => {
    render(React.createElement(TestCaseItem, {
      testCase: { ...tc, executionTime: 42 }, onDelete, onEdit,
    }));
    expect(screen.getByText('42ms')).toBeInTheDocument();
  });

  it('hides execution time when null', () => {
    render(React.createElement(TestCaseItem, { testCase: tc, onDelete, onEdit }));
    expect(screen.queryByText(/ms$/)).not.toBeInTheDocument();
  });

  it('renders delete button', () => {
    render(React.createElement(TestCaseItem, { testCase: tc, onDelete, onEdit }));
    expect(screen.getByTestId('tc-delete')).toBeInTheDocument();
  });

  it('calls onDelete', () => {
    render(React.createElement(TestCaseItem, { testCase: tc, onDelete, onEdit }));
    fireEvent.click(screen.getByTestId('tc-delete'));
    expect(onDelete).toHaveBeenCalledWith(1);
  });

  it('renders input textarea', () => {
    render(React.createElement(TestCaseItem, { testCase: tc, onDelete, onEdit }));
    expect(screen.getByDisplayValue('1 2')).toBeInTheDocument();
  });

  it('renders expected output textarea', () => {
    render(React.createElement(TestCaseItem, { testCase: tc, onDelete, onEdit }));
    expect(screen.getByDisplayValue('3')).toBeInTheDocument();
  });

  it('calls onEdit for input change', () => {
    render(React.createElement(TestCaseItem, { testCase: tc, onDelete, onEdit }));
    const ta = screen.getByDisplayValue('1 2');
    fireEvent.change(ta, { target: { value: 'new input' } });
    expect(onEdit).toHaveBeenCalledWith(1, 'input', 'new input');
  });

  it('calls onEdit for expected output change', () => {
    render(React.createElement(TestCaseItem, { testCase: tc, onDelete, onEdit }));
    const ta = screen.getByDisplayValue('3');
    fireEvent.change(ta, { target: { value: 'new output' } });
    expect(onEdit).toHaveBeenCalledWith(1, 'expectedOutput', 'new output');
  });

  it('renders actual output when present', () => {
    render(React.createElement(TestCaseItem, {
      testCase: { ...tc, expectedOutput: '5', actualOutput: '3' },
      onDelete, onEdit,
    }));
    expect(screen.getByText('실제 출력')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('hides actual output when empty', () => {
    render(React.createElement(TestCaseItem, { testCase: tc, onDelete, onEdit }));
    expect(screen.queryByText('실제 출력')).not.toBeInTheDocument();
  });
});

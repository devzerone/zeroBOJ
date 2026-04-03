// @MX:NOTE: TestCaseItem component - individual test case display and editing
// @MX:SPEC: SPEC-EXT-004 TASK-011

import React from 'react';

const STATUS_MAP = {
  pass: { text: '통과', className: 'status-pass' },
  fail: { text: '실패', className: 'status-fail' },
  waiting: { text: '대기', className: 'status-waiting' },
};

export function TestCaseItem({ testCase, onDelete, onEdit }) {
  const statusInfo = STATUS_MAP[testCase.status] || STATUS_MAP.waiting;

  const handleInputChange = (e) => {
    onEdit(testCase.id, 'input', e.target.value);
  };

  const handleExpectedChange = (e) => {
    onEdit(testCase.id, 'expectedOutput', e.target.value);
  };

  const handleDelete = () => {
    onDelete(testCase.id);
  };

  const headerEl = React.createElement('div', {
    className: 'test-case-header',
  },
    React.createElement('span', null, `#${testCase.id}`),
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '4px' } },
      testCase.executionTime !== null && React.createElement('span', {
        className: 'execution-time',
      }, `${Math.round(testCase.executionTime)}ms`),
      React.createElement('span', {
        className: `status-badge ${statusInfo.className}`,
      }, statusInfo.text),
      React.createElement('button', {
        'data-testid': 'tc-delete',
        onClick: handleDelete,
        className: 'delete-btn',
      }, '×')
    )
  );

  const bodyEl = React.createElement('div', { className: 'test-case-body' },
    React.createElement('label', null, '입력'),
    React.createElement('textarea', {
      value: testCase.input,
      onChange: handleInputChange,
      rows: 2,
    }),
    React.createElement('label', null, '기대 출력'),
    React.createElement('textarea', {
      value: testCase.expectedOutput,
      onChange: handleExpectedChange,
      rows: 2,
    }),
    testCase.actualOutput && React.createElement(React.Fragment, null,
      React.createElement('label', null, '실제 출력'),
      React.createElement('div', {
        className: 'result-output',
      }, testCase.actualOutput)
    )
  );

  return React.createElement('div', {
    className: 'test-case-item',
    'data-testid': 'test-case-item',
  }, headerEl, bodyEl);
}

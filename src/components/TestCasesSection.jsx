// @MX:NOTE: TestCasesSection component - list of test cases with empty state
// @MX:SPEC: SPEC-EXT-004 TASK-012

import React from 'react';
import { TestCaseItem } from './TestCaseItem.jsx';

const MAX_TEST_CASES = 20;

export function TestCasesSection({ testCases, maxTestCases, onAdd, onRemove, onEdit }) {
  const limit = maxTestCases ?? MAX_TEST_CASES;

  if (testCases.length === 0) {
    return React.createElement(EmptyState, { onAdd, limit });
  }

  const items = testCases.map(tc =>
    React.createElement(TestCaseItem, {
      key: tc.id,
      testCase: tc,
      onDelete: onRemove,
      onEdit,
    })
  );

  const addButton = React.createElement('button', {
    onClick: () => {
      if (testCases.length >= limit) {
        alert('테스트 케이스는 최대 20개까지 추가할 수 있습니다.');
        return;
      }
      onAdd();
    },
    className: 'add-btn',
  }, '+ 테스트 케이스 추가');

  return React.createElement('div', {
    className: 'test-cases-area',
  }, ...items, addButton);
}

export function EmptyState({ onAdd, limit }) {
  const textEl = React.createElement('p', null,
    '백준 문제 페이지에서 예제를 불러오거나, 테스트 케이스를 직접 추가할 수 있습니다.'
  );

  const addButton = React.createElement('button', {
    onClick: () => {
      if (limit <= 0) {
        alert('테스트 케이스는 최대 20개까지 추가할 수 있습니다.');
        return;
      }
      onAdd();
    },
    className: 'add-btn',
  }, '+ 테스트 케이스 추가');

  return React.createElement('div', {
    className: 'empty-state',
  }, textEl, addButton);
}

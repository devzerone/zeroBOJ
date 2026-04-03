// @MX:NOTE: Header component - zeroBOJ title and problem ID display
// @MX:SPEC: SPEC-EXT-004 TASK-007

import React from 'react';
import { useSidePanelContext } from '../context/SidePanelContext.jsx';

export function Header() {
  const { problemId } = useSidePanelContext();

  return React.createElement('div', { className: 'header' },
    React.createElement('h1', null, 'zeroBOJ'),
    problemId !== null
      ? React.createElement('span', {
          className: 'problem-id',
          'data-testid': 'problem-id',
        }, `#${problemId}`)
      : null
  );
}

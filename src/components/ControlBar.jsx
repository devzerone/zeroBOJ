// @MX:NOTE: ControlBar component - run button with keyboard shortcut hint
// @MX:SPEC: SPEC-EXT-004 TASK-008

import React from 'react';
import { useSidePanelContext } from '../context/SidePanelContext.jsx';

export function ControlBar({ onRun }) {
  const { isRunning } = useSidePanelContext();

  return React.createElement('div', { className: 'control-bar' },
    React.createElement('button', {
      onClick: isRunning ? undefined : onRun,
      disabled: isRunning,
      className: 'run-btn',
      'data-testid': 'run-btn',
    }, isRunning ? '실행 중...' : 'Run'),
    React.createElement('span', { className: 'shortcut-hint' }, 'Ctrl+Enter')
  );
}

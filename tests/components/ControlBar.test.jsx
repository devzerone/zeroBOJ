// @MX:NOTE: ControlBar component tests - run button and keyboard hint
// @MX:SPEC: SPEC-EXT-004 TASK-008

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { ControlBar } from '../../src/components/ControlBar.jsx';
import { SidePanelProvider, useSidePanelContext } from '../../src/context/SidePanelContext.jsx';

function wrapper({ children }) {
  return React.createElement(SidePanelProvider, null, children);
}

describe('ControlBar', () => {
  beforeEach(() => {
    global.chrome = {
      runtime: { sendMessage: vi.fn(), onMessage: { addListener: vi.fn() } },
      storage: { local: { get: vi.fn(), set: vi.fn() } },
    };
  });

  it('should render a "Run" button', () => {
    render(React.createElement(ControlBar), { wrapper });
    expect(screen.getByRole('button', { name: /run/i })).toBeInTheDocument();
  });

  it('should display Ctrl+Enter hint text', () => {
    render(React.createElement(ControlBar), { wrapper });
    expect(screen.getByText(/Ctrl\+Enter/)).toBeInTheDocument();
  });

  it('should call onRun when Run button is clicked', () => {
    const onRun = vi.fn();
    render(React.createElement(ControlBar, { onRun }), { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /run/i }));
    expect(onRun).toHaveBeenCalledTimes(1);
  });

  it('should show "실행 중..." text when isRunning is true', () => {
    function ControlBarRunning() {
      const { setIsRunning } = useSidePanelContext();
      React.useEffect(() => {
        setIsRunning(true);
      }, []);
      return React.createElement(ControlBar, { onRun: vi.fn() });
    }

    render(React.createElement(ControlBarRunning), { wrapper });

    expect(screen.getByText('실행 중...')).toBeInTheDocument();
  });

  it('should disable Run button when isRunning is true', () => {
    function ControlBarRunning() {
      const { setIsRunning } = useSidePanelContext();
      React.useEffect(() => {
        setIsRunning(true);
      }, []);
      return React.createElement(ControlBar, { onRun: vi.fn() });
    }

    render(React.createElement(ControlBarRunning), { wrapper });

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
  });

  it('should enable Run button when isRunning is false', () => {
    render(React.createElement(ControlBar, { onRun: vi.fn() }), { wrapper });

    const button = screen.getByRole('button', { name: /run/i });
    expect(button).not.toBeDisabled();
  });

  it('should not call onRun when button is disabled and clicked', () => {
    const onRun = vi.fn();

    function ControlBarRunning() {
      const { setIsRunning } = useSidePanelContext();
      React.useEffect(() => {
        setIsRunning(true);
      }, []);
      return React.createElement(ControlBar, { onRun });
    }

    render(React.createElement(ControlBarRunning), { wrapper });

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    // A disabled button should not fire click events
    fireEvent.click(button);
    expect(onRun).not.toHaveBeenCalled();
  });
});

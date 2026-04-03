// @MX:NOTE: Header component tests - title and problem ID display
// @MX:SPEC: SPEC-EXT-004 TASK-007

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { Header } from '../../src/components/Header.jsx';
import { SidePanelProvider, useSidePanelContext } from '../../src/context/SidePanelContext.jsx';

function wrapper({ children }) {
  return React.createElement(SidePanelProvider, null, children);
}

describe('Header', () => {
  beforeEach(() => {
    global.chrome = {
      runtime: { sendMessage: vi.fn(), onMessage: { addListener: vi.fn() } },
      storage: { local: { get: vi.fn(), set: vi.fn() } },
    };
  });

  it('should render "zeroBOJ" title', () => {
    render(React.createElement(Header), { wrapper });
    expect(screen.getByText('zeroBOJ')).toBeInTheDocument();
  });

  it('should render h1 element for title', () => {
    const { container } = render(React.createElement(Header), { wrapper });
    const h1 = container.querySelector('h1');
    expect(h1).toBeInTheDocument();
    expect(h1.textContent).toBe('zeroBOJ');
  });

  it('should not display problem ID when problemId is null', () => {
    render(React.createElement(Header), { wrapper });
    expect(screen.queryByTestId('problem-id')).not.toBeInTheDocument();
  });

  it('should display problem ID when set in context', () => {
    // Component that sets problemId and renders Header
    function HeaderWithProblemId() {
      const { setProblemId } = useSidePanelContext();
      React.useEffect(() => {
        setProblemId(1000);
      }, []);
      return React.createElement(Header);
    }

    render(React.createElement(HeaderWithProblemId), { wrapper });

    expect(screen.getByText('#1000')).toBeInTheDocument();
    expect(screen.getByTestId('problem-id')).toBeInTheDocument();
  });
});

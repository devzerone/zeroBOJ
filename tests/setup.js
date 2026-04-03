// @MX:NOTE: Vitest setup file for React Testing Library matchers
// @MX:SPEC: SPEC-EXT-004

import '@testing-library/jest-dom';

// Polyfill for Monaco Editor compatibility in jsdom
if (typeof document !== 'undefined' && !document.queryCommandSupported) {
  document.queryCommandSupported = () => false;
}

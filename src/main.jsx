// @MX:NOTE: React app entry point
// @MX:SPEC: SPEC-EXT-004
// Mounts App component to #root via createRoot

import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(React.createElement(App));
}

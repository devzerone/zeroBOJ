import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('service-worker.js', () => {
  let messageListener;

  beforeEach(() => {
    vi.clearAllMocks();
    messageListener = null;

    global.chrome = {
      runtime: {
        onMessage: {
          addListener: vi.fn((cb) => {
            messageListener = cb;
          }),
        },
      },
      sidePanel: {
        setPanelBehavior: vi.fn(),
        open: vi.fn(),
      },
      tabs: {
        query: vi.fn(),
        sendMessage: vi.fn(),
        onRemoved: {
          addListener: vi.fn(),
        },
        onReplaced: {
          addListener: vi.fn(),
        },
      },
    };

    // Import the module fresh for each test
    vi.resetModules();
  });

  async function loadServiceWorker() {
    await import('../background/service-worker.js');
  }

  describe('initServiceWorker', () => {
    it('should set openPanelOnActionClick to true', async () => {
      await loadServiceWorker();

      expect(chrome.sidePanel.setPanelBehavior).toHaveBeenCalledWith({
        openPanelOnActionClick: true,
      });
    });

    it('should register a message listener', async () => {
      await loadServiceWorker();

      expect(chrome.runtime.onMessage.addListener).toHaveBeenCalledTimes(1);
      expect(messageListener).toBeTypeOf('function');
    });
  });

  describe('message handling - EXAMPLES_EXTRACTED', () => {
    it('should store examples and respond with received:true', async () => {
      await loadServiceWorker();

      const sendResponse = vi.fn();
      const sender = { tab: { id: 42 } };
      const message = {
        type: 'EXAMPLES_EXTRACTED',
        data: {
          examples: [{ id: 1, input: '5', output: '15' }],
          url: 'https://www.acmicpc.net/problem/1000',
          problemId: '1000',
        },
      };

      // The listener returns true to keep channel open
      const result = messageListener(message, sender, sendResponse);

      expect(sendResponse).toHaveBeenCalledWith({ received: true });
      // Should return true to keep message channel open for async
      expect(result).toBe(true);
    });

    it('should handle EXAMPLES_EXTRACTED without tab sender gracefully', async () => {
      await loadServiceWorker();

      const sendResponse = vi.fn();
      const sender = {}; // no tab
      const message = {
        type: 'EXAMPLES_EXTRACTED',
        data: {
          examples: [{ id: 1, input: '5', output: '15' }],
        },
      };

      messageListener(message, sender, sendResponse);

      expect(sendResponse).toHaveBeenCalledWith({ received: true });
    });

    it('should handle EXAMPLES_EXTRACTED without data gracefully', async () => {
      await loadServiceWorker();

      const sendResponse = vi.fn();
      const sender = { tab: { id: 1 } };
      const message = {
        type: 'EXAMPLES_EXTRACTED',
      };

      messageListener(message, sender, sendResponse);

      expect(sendResponse).toHaveBeenCalledWith({ received: true });
    });
  });

  describe('message handling - PANEL_READY', () => {
    it('should respond with stored examples for active tab', async () => {
      await loadServiceWorker();

      // First, store examples via EXAMPLES_EXTRACTED
      const sender1 = { tab: { id: 42 } };
      const storeMsg = {
        type: 'EXAMPLES_EXTRACTED',
        data: {
          examples: [{ id: 1, input: '5', output: '15' }],
          url: 'https://www.acmicpc.net/problem/1000',
          problemId: '1000',
        },
      };
      messageListener(storeMsg, sender1, vi.fn());

      // Now query with PANEL_READY
      chrome.tabs.query.mockImplementation((query, callback) => {
        callback([{ id: 42 }]);
      });

      const sendResponse = vi.fn();
      const sender2 = {};
      const panelMsg = { type: 'PANEL_READY' };

      messageListener(panelMsg, sender2, sendResponse);

      // Wait for async query callback
      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(sendResponse).toHaveBeenCalledWith({
        examples: [{ id: 1, input: '5', output: '15' }],
        problemId: '1000',
      });
    });

    it('should respond with empty examples when no data stored for tab', async () => {
      await loadServiceWorker();

      chrome.tabs.query.mockImplementation((query, callback) => {
        callback([{ id: 99 }]);
      });

      const sendResponse = vi.fn();
      const message = { type: 'PANEL_READY' };

      messageListener(message, {}, sendResponse);

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(sendResponse).toHaveBeenCalledWith({
        examples: [],
        problemId: null,
      });
    });

    it('should respond with empty examples when no active tab found', async () => {
      await loadServiceWorker();

      chrome.tabs.query.mockImplementation((query, callback) => {
        callback([]);
      });

      const sendResponse = vi.fn();
      const message = { type: 'PANEL_READY' };

      messageListener(message, {}, sendResponse);

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(sendResponse).toHaveBeenCalledWith({
        examples: [],
        problemId: null,
      });
    });
  });

  describe('message handling - unknown type', () => {
    it('should respond with error for unknown message type', async () => {
      await loadServiceWorker();

      const sendResponse = vi.fn();
      const message = { type: 'UNKNOWN_TYPE' };

      messageListener(message, {}, sendResponse);

      expect(sendResponse).toHaveBeenCalledWith({ error: 'Unknown message type' });
    });
  });
});

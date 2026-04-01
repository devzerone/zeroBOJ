import { describe, it, expect, vi, beforeEach } from 'vitest';

// Import the IIFE module - it populates window.zeroBOJ
import '../shared/messages.js';

const { MessageTypes, sendMessage, onMessage } = window.zeroBOJ;

describe('MessageTypes', () => {
  it('should define EXAMPLES_EXTRACTED type', () => {
    expect(MessageTypes.EXAMPLES_EXTRACTED).toBe('EXAMPLES_EXTRACTED');
  });

  it('should define UPDATE_TEST_CASES type', () => {
    expect(MessageTypes.UPDATE_TEST_CASES).toBe('UPDATE_TEST_CASES');
  });

  it('should define RUN_CODE type', () => {
    expect(MessageTypes.RUN_CODE).toBe('RUN_CODE');
  });

  it('should define RUN_RESULT type', () => {
    expect(MessageTypes.RUN_RESULT).toBe('RUN_RESULT');
  });

  it('should define GET_SETTINGS type', () => {
    expect(MessageTypes.GET_SETTINGS).toBe('GET_SETTINGS');
  });

  it('should define SAVE_SETTINGS type', () => {
    expect(MessageTypes.SAVE_SETTINGS).toBe('SAVE_SETTINGS');
  });

  it('should define PANEL_READY type', () => {
    expect(MessageTypes.PANEL_READY).toBe('PANEL_READY');
  });

  it('should define PAGE_CHANGED type', () => {
    expect(MessageTypes.PAGE_CHANGED).toBe('PAGE_CHANGED');
  });

  it('should have exactly 8 message types', () => {
    const keys = Object.keys(MessageTypes);
    expect(keys).toHaveLength(8);
  });
});

describe('sendMessage', () => {
  beforeEach(() => {
    global.chrome = {
      runtime: {
        sendMessage: vi.fn(),
      },
    };
  });

  it('should call chrome.runtime.sendMessage with the message object', () => {
    const msg = { type: MessageTypes.EXAMPLES_EXTRACTED, data: { examples: [] } };

    sendMessage(msg);

    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(msg, expect.any(Function));
  });

  it('should pass the message as-is to chrome runtime', () => {
    const msg = { type: MessageTypes.RUN_CODE, code: 'console.log("hello")' };

    sendMessage(msg);

    expect(chrome.runtime.sendMessage).toHaveBeenCalledTimes(1);
    const sentArg = chrome.runtime.sendMessage.mock.calls[0][0];
    expect(sentArg).toEqual(msg);
  });
});

describe('onMessage', () => {
  let listenerCallback;

  beforeEach(() => {
    listenerCallback = null;
    global.chrome = {
      runtime: {
        onMessage: {
          addListener: vi.fn((cb) => {
            listenerCallback = cb;
          }),
        },
      },
    };
  });

  it('should register a listener via chrome.runtime.onMessage.addListener', () => {
    const callback = vi.fn();

    onMessage(MessageTypes.EXAMPLES_EXTRACTED, callback);

    expect(chrome.runtime.onMessage.addListener).toHaveBeenCalledTimes(1);
  });

  it('should invoke callback when message type matches', () => {
    const callback = vi.fn();
    const message = { type: MessageTypes.EXAMPLES_EXTRACTED, data: { examples: ['a', 'b'] } };

    onMessage(MessageTypes.EXAMPLES_EXTRACTED, callback);

    // Simulate chrome calling the registered listener
    listenerCallback(message, {}, vi.fn());

    expect(callback).toHaveBeenCalledWith(message, {}, expect.any(Function));
  });

  it('should NOT invoke callback when message type does not match', () => {
    const callback = vi.fn();
    const message = { type: MessageTypes.RUN_CODE, data: {} };

    onMessage(MessageTypes.EXAMPLES_EXTRACTED, callback);

    listenerCallback(message, {}, vi.fn());

    expect(callback).not.toHaveBeenCalled();
  });

  it('should return true from the listener to support async responses', () => {
    const callback = vi.fn();
    const message = { type: MessageTypes.EXAMPLES_EXTRACTED, data: {} };

    onMessage(MessageTypes.EXAMPLES_EXTRACTED, callback);

    const result = listenerCallback(message, {}, vi.fn());

    expect(result).toBe(true);
  });

  it('should return false from the listener when type does not match', () => {
    const callback = vi.fn();
    const message = { type: MessageTypes.RUN_CODE, data: {} };

    onMessage(MessageTypes.EXAMPLES_EXTRACTED, callback);

    const result = listenerCallback(message, {}, vi.fn());

    expect(result).toBe(false);
  });
});

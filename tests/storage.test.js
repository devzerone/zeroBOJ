import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  get,
  set,
  remove,
  getProblemCode,
  saveProblemCode,
  getSettings,
  saveSettings,
} from '../shared/storage.js';

describe('storage', () => {
  beforeEach(() => {
    global.chrome = {
      storage: {
        local: {
          get: vi.fn(),
          set: vi.fn(),
          remove: vi.fn(),
        },
      },
    };
  });

  describe('get', () => {
    it('should retrieve value from chrome.storage.local by key', async () => {
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ myKey: 'myValue' });
      });

      const result = await get('myKey');

      expect(chrome.storage.local.get).toHaveBeenCalledWith('myKey', expect.any(Function));
      expect(result).toBe('myValue');
    });

    it('should return null when key does not exist', async () => {
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({});
      });

      const result = await get('nonExistent');

      expect(result).toBeNull();
    });

    it('should return the full object when key is null (get all)', async () => {
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ a: 1, b: 2 });
      });

      const result = await get(null);

      expect(result).toEqual({ a: 1, b: 2 });
    });
  });

  describe('set', () => {
    it('should store a key-value pair in chrome.storage.local', async () => {
      chrome.storage.local.set.mockImplementation((items, callback) => {
        callback();
      });

      await set('myKey', 'myValue');

      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        { myKey: 'myValue' },
        expect.any(Function)
      );
    });

    it('should store an object value', async () => {
      chrome.storage.local.set.mockImplementation((items, callback) => {
        callback();
      });

      const obj = { name: 'test', count: 5 };
      await set('myObj', obj);

      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        { myObj: obj },
        expect.any(Function)
      );
    });
  });

  describe('remove', () => {
    it('should remove a key from chrome.storage.local', async () => {
      chrome.storage.local.remove.mockImplementation((keys, callback) => {
        callback();
      });

      await remove('myKey');

      expect(chrome.storage.local.remove).toHaveBeenCalledWith('myKey', expect.any(Function));
    });

    it('should remove multiple keys when given an array', async () => {
      chrome.storage.local.remove.mockImplementation((keys, callback) => {
        callback();
      });

      await remove(['key1', 'key2']);

      expect(chrome.storage.local.remove).toHaveBeenCalledWith(
        ['key1', 'key2'],
        expect.any(Function)
      );
    });
  });

  describe('getProblemCode', () => {
    it('should retrieve saved code for a problem ID', async () => {
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ 'problem_1000': 'console.log("hello")' });
      });

      const result = await getProblemCode('1000');

      expect(chrome.storage.local.get).toHaveBeenCalledWith('problem_1000', expect.any(Function));
      expect(result).toBe('console.log("hello")');
    });

    it('should return null when no code is saved for the problem', async () => {
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({});
      });

      const result = await getProblemCode('9999');

      expect(result).toBeNull();
    });
  });

  describe('saveProblemCode', () => {
    it('should save code for a problem ID', async () => {
      chrome.storage.local.set.mockImplementation((items, callback) => {
        callback();
      });

      await saveProblemCode('1000', 'console.log("hello")');

      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        { problem_1000: 'console.log("hello")' },
        expect.any(Function)
      );
    });

    it('should overwrite existing saved code', async () => {
      chrome.storage.local.set.mockImplementation((items, callback) => {
        callback();
      });

      await saveProblemCode('1000', 'new code');

      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        { problem_1000: 'new code' },
        expect.any(Function)
      );
    });
  });

  describe('getSettings', () => {
    it('should retrieve user settings', async () => {
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({
          settings: {
            language: 'python',
            theme: 'dark',
          },
        });
      });

      const result = await getSettings();

      expect(chrome.storage.local.get).toHaveBeenCalledWith('settings', expect.any(Function));
      expect(result).toEqual({ language: 'python', theme: 'dark', fontSize: 14, autoSave: true });
    });

    it('should return default settings when no settings are saved', async () => {
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({});
      });

      const result = await getSettings();

      expect(result).toEqual({
        language: 'python',
        theme: 'dark',
        fontSize: 14,
        autoSave: true,
      });
    });

    it('should merge saved settings with defaults for missing keys', async () => {
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({
          settings: { language: 'javascript' },
        });
      });

      const result = await getSettings();

      expect(result).toEqual({
        language: 'javascript',
        theme: 'dark',
        fontSize: 14,
        autoSave: true,
      });
    });
  });

  describe('saveSettings', () => {
    it('should save user settings', async () => {
      chrome.storage.local.set.mockImplementation((items, callback) => {
        callback();
      });

      const settings = { language: 'cpp', theme: 'light' };
      await saveSettings(settings);

      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        { settings },
        expect.any(Function)
      );
    });

    it('should save partial settings update', async () => {
      chrome.storage.local.set.mockImplementation((items, callback) => {
        callback();
      });

      await saveSettings({ fontSize: 16 });

      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        { settings: { fontSize: 16 } },
        expect.any(Function)
      );
    });
  });
});

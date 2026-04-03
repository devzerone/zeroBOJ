// @MX:NOTE: useVFS hook tests - virtual file system management
// @MX:SPEC: SPEC-EXT-004 TASK-009

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useVFS } from '../../src/hooks/useVFS.js';

describe('useVFS', () => {
  let mockStorage;

  beforeEach(() => {
    // Chrome storage mock with callback pattern
    // storage.js uses: chrome.storage.local.set({ [key]: value }, resolve)
    // So the mock must call the callback to resolve the Promise
    mockStorage = {
      get: vi.fn((key, callback) => {
        // Default: return empty result
        if (callback) callback({});
      }),
      set: vi.fn((data, callback) => {
        if (callback) callback();
      }),
    };

    global.chrome = {
      runtime: { sendMessage: vi.fn(), onMessage: { addListener: vi.fn() } },
      storage: { local: mockStorage },
    };
  });

  it('should initialize VFS with default files', () => {
    const { result } = renderHook(() => useVFS(null));

    expect(result.current.vfs).toBeDefined();
    expect(result.current.vfs).not.toBeNull();
  });

  it('should read default main.js content', () => {
    const { result } = renderHook(() => useVFS(null));

    const content = result.current.readFile('/main.js');
    expect(content).toBeDefined();
    expect(typeof content).toBe('string');
  });

  it('should write file to VFS', () => {
    const { result } = renderHook(() => useVFS(null));

    act(() => {
      result.current.writeFile('/main.js', 'console.log("hello")');
    });

    expect(result.current.readFile('/main.js')).toBe('console.log("hello")');
  });

  it('should track modified files', () => {
    const { result } = renderHook(() => useVFS(null));

    expect(result.current.modifiedFiles).toBeInstanceOf(Set);
    expect(result.current.modifiedFiles.size).toBe(0);

    act(() => {
      result.current.writeFile('/main.js', 'new code');
    });

    expect(result.current.modifiedFiles.has('/main.js')).toBe(true);
  });

  it('should clear modified status for a file', () => {
    const { result } = renderHook(() => useVFS(null));

    act(() => {
      result.current.writeFile('/main.js', 'new code');
    });
    expect(result.current.modifiedFiles.has('/main.js')).toBe(true);

    act(() => {
      result.current.clearModified('/main.js');
    });
    expect(result.current.modifiedFiles.has('/main.js')).toBe(false);
  });

  it('should delete a file from VFS', () => {
    const { result } = renderHook(() => useVFS(null));

    act(() => {
      result.current.writeFile('/test.js', 'test');
    });

    const files = result.current.getAllFiles();
    expect('/test.js' in files).toBe(true);

    act(() => {
      result.current.deleteFile('/test.js');
    });

    const filesAfter = result.current.getAllFiles();
    expect('/test.js' in filesAfter).toBe(false);
  });

  it('should return all files', () => {
    const { result } = renderHook(() => useVFS(null));

    const files = result.current.getAllFiles();
    expect(files).toBeInstanceOf(Object);
    expect('/main.js' in files).toBe(true);
    expect('/input.txt' in files).toBe(true);
  });

  it('should persist VFS to Chrome Storage', async () => {
    const { result } = renderHook(() => useVFS(null));

    await result.current.persistVFS();

    expect(mockStorage.set).toHaveBeenCalled();
  });

  it('should create new file', () => {
    const { result } = renderHook(() => useVFS(null));

    act(() => {
      result.current.writeFile('/utils.js', 'export function add(a, b) { return a + b; }');
    });

    expect(result.current.readFile('/utils.js')).toBe('export function add(a, b) { return a + b; }');
    expect(result.current.modifiedFiles.has('/utils.js')).toBe(true);
  });
});

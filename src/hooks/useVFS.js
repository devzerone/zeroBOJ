// @MX:NOTE: Virtual File System hook for managing files in memory
// @MX:SPEC: SPEC-EXT-004 TASK-009
// Wraps VirtualFileSystem with React state tracking

import { useState, useRef, useCallback } from 'react';
import { VirtualFileSystem } from '../../shared/filesystem.js';
import { saveVFS, getVFS } from '../../shared/storage.js';

export function useVFS(problemId) {
  const vfsRef = useRef(null);
  const [modifiedFiles, setModifiedFiles] = useState(new Set());
  const [version, setVersion] = useState(0);

  const bump = useCallback(() => setVersion(v => v + 1), []);

  // Initialize VFS if not yet created or problemId changed
  if (vfsRef.current === null) {
    const pid = problemId || 'default';
    const vfs = new VirtualFileSystem(pid);
    vfs.init();
    vfsRef.current = vfs;
    // Trigger async restore from storage
    restoreFromStorage(vfs, pid, bump);
  } else if (problemId && vfsRef.current._problemId !== problemId) {
    const pid = problemId || 'default';
    const vfs = new VirtualFileSystem(pid);
    vfs.init();
    vfsRef.current = vfs;
    setModifiedFiles(new Set());
    restoreFromStorage(vfs, pid, bump);
  }

  const writeFile = useCallback((path, content) => {
    vfsRef.current?.writeFile(path, content);
    setModifiedFiles(prev => {
      const next = new Set(prev);
      next.add(path);
      return next;
    });
    bump();
  }, [bump]);

  const readFile = useCallback((path) => {
    return vfsRef.current?.readFile(path);
  }, []);

  const deleteFile = useCallback((path) => {
    vfsRef.current?.deleteFile(path);
    setModifiedFiles(prev => {
      const next = new Set(prev);
      next.delete(path);
      return next;
    });
    bump();
  }, [bump]);

  const getAllFiles = useCallback(() => {
    return vfsRef.current?.getAllFiles() || {};
  }, []);

  const clearModified = useCallback((path) => {
    setModifiedFiles(prev => {
      const next = new Set(prev);
      next.delete(path);
      return next;
    });
  }, []);

  const persistVFS = useCallback(async () => {
    if (!vfsRef.current) return;
    try {
      await saveVFS(vfsRef.current._problemId, vfsRef.current.toJSON());
    } catch {
      // Storage save failed silently
    }
  }, []);

  return {
    vfs: vfsRef.current,
    readFile,
    writeFile,
    deleteFile,
    getAllFiles,
    modifiedFiles,
    clearModified,
    persistVFS,
    version, // expose for consumers that need to react to changes
  };
}

async function restoreFromStorage(vfs, pid, bump) {
  try {
    const savedData = await getVFS(pid);
    if (savedData) {
      const restored = VirtualFileSystem.fromJSON(savedData);
      if (restored) {
        // Copy restored data into the current vfs instance
        vfs._files = restored._files;
        vfs._directories = restored._directories;
        // Trigger React re-render so file tree and editor update
        bump();
      }
    }
  } catch {
    // No saved data, use default
  }
}

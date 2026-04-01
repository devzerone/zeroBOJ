import { describe, it, expect, beforeEach } from 'vitest';
import { VirtualFileSystem } from '../shared/filesystem.js';

describe('VirtualFileSystem', () => {
  let vfs;

  beforeEach(() => {
    vfs = new VirtualFileSystem('1000'); // problem ID
  });

  describe('initialization', () => {
    it('should create default file structure on init', () => {
      vfs.init();
      expect(vfs.exists('/main.js')).toBe(true);
      expect(vfs.exists('/input.txt')).toBe(true);
    });

    it('should have default main.js content', () => {
      vfs.init();
      const content = vfs.readFile('/main.js');
      expect(typeof content).toBe('string');
    });
  });

  describe('writeFile + readFile', () => {
    it('should write and read file content', () => {
      vfs.writeFile('/test.js', 'console.log("hello");');
      expect(vfs.readFile('/test.js')).toBe('console.log("hello");');
    });

    it('should overwrite existing file', () => {
      vfs.writeFile('/test.js', 'original');
      vfs.writeFile('/test.js', 'updated');
      expect(vfs.readFile('/test.js')).toBe('updated');
    });
  });

  describe('deleteFile', () => {
    it('should delete existing file', () => {
      vfs.writeFile('/test.js', 'content');
      vfs.deleteFile('/test.js');
      expect(vfs.exists('/test.js')).toBe(false);
    });

    it('should throw when deleting non-existent file', () => {
      expect(() => vfs.deleteFile('/nonexistent.js')).toThrow();
    });
  });

  describe('listDir', () => {
    it('should list files in root directory', () => {
      vfs.writeFile('/a.js', 'a');
      vfs.writeFile('/b.js', 'b');
      const files = vfs.listDir('/');
      expect(files).toContainEqual(expect.objectContaining({ name: 'a.js' }));
      expect(files).toContainEqual(expect.objectContaining({ name: 'b.js' }));
    });
  });

  describe('exists', () => {
    it('should return true for existing file', () => {
      vfs.writeFile('/test.js', '');
      expect(vfs.exists('/test.js')).toBe(true);
    });

    it('should return false for non-existent file', () => {
      expect(vfs.exists('/nope.js')).toBe(false);
    });
  });

  describe('mkdir', () => {
    it('should create a directory', () => {
      vfs.mkdir('/lib');
      expect(vfs.exists('/lib')).toBe(true);
    });
  });

  describe('stat', () => {
    it('should return file metadata', () => {
      vfs.writeFile('/test.js', 'hello world');
      const stat = vfs.stat('/test.js');
      expect(stat.size).toBe(11);
      expect(stat.type).toBe('file');
      expect(stat.updatedAt).toBeDefined();
    });
  });

  describe('path security', () => {
    it('should reject paths with ..', () => {
      expect(() => vfs.readFile('/../../etc/passwd')).toThrow(/security|invalid|traversal/i);
    });

    it('should reject paths with null bytes', () => {
      expect(() => vfs.readFile('/test.js\x00.txt')).toThrow(/security|invalid|null/i);
    });

    it('should reject relative paths starting with ..', () => {
      expect(() => vfs.writeFile('../hidden.js', 'code')).toThrow(/security|invalid|traversal/i);
    });
  });

  describe('file size limits', () => {
    it('should reject files over 1MB', () => {
      const largeContent = 'x'.repeat(1024 * 1024 + 1); // 1MB + 1 byte
      expect(() => vfs.writeFile('/large.js', largeContent)).toThrow(/1MB|size/i);
    });

    it('should reject total VFS over 5MB', () => {
      // Create multiple files totaling over 5MB (each under 1MB limit)
      const content1MB = 'x'.repeat(1024 * 1024); // exactly 1MB (under the limit)
      for (let i = 0; i < 5; i++) {
        vfs.writeFile(`/big${i}.js`, content1MB);
      }
      // 5MB already used, adding even 1 byte more should fail
      expect(() => vfs.writeFile('/overflow.js', 'x')).toThrow(/5MB|total/i);
    });
  });

  describe('problem isolation', () => {
    it('should isolate files between different problem IDs', () => {
      const vfs1 = new VirtualFileSystem('1000');
      vfs1.init();
      vfs1.writeFile('/main.js', 'code A');

      const vfs2 = new VirtualFileSystem('2000');
      vfs2.init();
      vfs2.writeFile('/main.js', 'code B');

      expect(vfs1.readFile('/main.js')).toBe('code A');
      expect(vfs2.readFile('/main.js')).toBe('code B');
    });
  });
});

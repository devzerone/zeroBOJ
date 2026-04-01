import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CodeRunner } from '../editor/runner.js';

describe('CodeRunner', () => {
  let runner;

  beforeEach(() => {
    runner = new CodeRunner({ timeout: 3000 });
  });

  describe('normal execution', () => {
    it('should execute simple console.log and return stdout', async () => {
      const result = await runner.run("console.log('hello')");

      expect(result.success).toBe(true);
      expect(result.stdout).toBe('hello\n');
      expect(result.timedOut).toBe(false);
    });

    it('should capture multiple console.log calls', async () => {
      const result = await runner.run("console.log('a'); console.log('b');");

      expect(result.success).toBe(true);
      expect(result.stdout).toBe('a\nb\n');
    });

    it('should capture console.warn and console.error output', async () => {
      const result = await runner.run("console.warn('w'); console.error('e');");

      expect(result.success).toBe(true);
      expect(result.stdout).toContain('w');
      expect(result.stdout).toContain('e');
    });
  });

  describe('stdin provision', () => {
    it('should provide input via global variable', async () => {
      const code = "console.log(typeof input);";
      const result = await runner.run(code, "5\n1 2 3 4 5");

      expect(result.success).toBe(true);
      expect(result.stdout).toContain('string');
    });

    it('should allow code to read the input data', async () => {
      const code = "console.log(input);";
      const result = await runner.run(code, "hello world");

      expect(result.success).toBe(true);
      expect(result.stdout).toBe('hello world\n');
    });

    it('should provide input as empty string when not provided', async () => {
      const code = "console.log(input === '');";
      const result = await runner.run(code);

      expect(result.success).toBe(true);
      expect(result.stdout).toBe('true\n');
    });
  });

  describe('timeout', () => {
    it('should return timedOut flag in result structure', async () => {
      const result = await runner.run("console.log('ok')");

      expect(result).toHaveProperty('timedOut');
      expect(result.timedOut).toBe(false);
    });

    it('should have configurable timeout in constructor', () => {
      const fastRunner = new CodeRunner({ timeout: 100 });
      expect(fastRunner._timeout).toBe(100);
    });

    it('should use default timeout of 5000ms', () => {
      const defaultRunner = new CodeRunner();
      expect(defaultRunner._timeout).toBe(5000);
    });
  });

  describe('error handling', () => {
    it('should catch ReferenceError for undefined variable', async () => {
      const result = await runner.run('undefinedVar');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error.name).toBe('ReferenceError');
    });

    it('should catch SyntaxError for invalid syntax', async () => {
      const result = await runner.run('function {');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error.name).toBe('SyntaxError');
    });

    it('should catch TypeError for null access', async () => {
      const result = await runner.run('null.toString()');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error.name).toBe('TypeError');
    });
  });

  describe('security', () => {
    it('should shadow fetch so calling it throws or returns undefined', async () => {
      // Verify that fetch is shadowed in the sandbox
      const result = await runner.run('try { fetch("http://test"); } catch(e) { console.log("blocked:" + e.message); }');

      expect(result.success).toBe(true);
      expect(result.stdout).toContain('blocked');
    });

    it('should shadow Worker so creating one throws', async () => {
      const result = await runner.run('try { new Worker("test.js"); } catch(e) { console.log("blocked:" + e.message); }');

      expect(result.success).toBe(true);
      expect(result.stdout).toContain('blocked');
    });

    it('should shadow XMLHttpRequest so accessing it throws', async () => {
      const result = await runner.run('try { new XMLHttpRequest(); } catch(e) { console.log("blocked:" + e.message); }');

      expect(result.success).toBe(true);
      expect(result.stdout).toContain('blocked');
    });

    it('should shadow WebSocket so creating one throws', async () => {
      const result = await runner.run('try { new WebSocket("ws://test"); } catch(e) { console.log("blocked:" + e.message); }');

      expect(result.success).toBe(true);
      expect(result.stdout).toContain('blocked');
    });

    it('should shadow importScripts so calling it throws', async () => {
      const result = await runner.run('try { importScripts("test.js"); } catch(e) { console.log("blocked:" + e.message); }');

      expect(result.success).toBe(true);
      expect(result.stdout).toContain('blocked');
    });

    it('should allow require("fs") but block require("http")', async () => {
      // require('fs') should return a mock object with readFileSync
      // require('http') should throw "not supported" error
      const code = `
        var fs = require("fs");
        console.log(typeof fs.readFileSync);
        try { require("http"); } catch(e) { console.log("blocked:" + e.message); }
      `;
      const result = await runner.run(code, '');

      expect(result.success).toBe(true);
      expect(result.stdout).toContain('function');
      expect(result.stdout).toContain('blocked');
    });

    it('should shadow process global', async () => {
      const result = await runner.run('try { process.env; } catch(e) { console.log("blocked:" + e.message); }');

      expect(result.success).toBe(true);
      expect(result.stdout).toContain('blocked');
    });
  });

  describe('edge cases', () => {
    it('should return error for empty code', async () => {
      const result = await runner.run('');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error.message).toContain('실행할 코드가 없습니다');
    });

    it('should return error for whitespace-only code', async () => {
      const result = await runner.run('   \n  ');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error.message).toContain('실행할 코드가 없습니다');
    });

    it('should include executionTime in result', async () => {
      const result = await runner.run("console.log('hi')");

      expect(result).toHaveProperty('executionTime');
      expect(result.executionTime).toBeGreaterThanOrEqual(0);
    });

    it('should recover from error and run next code successfully', async () => {
      await runner.run('undefinedVar');
      const result = await runner.run("console.log('recovered')");

      expect(result.success).toBe(true);
      expect(result.stdout).toBe('recovered\n');
    });

    it('should return result object with all required fields', async () => {
      const result = await runner.run("console.log('test')");

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('stdout');
      expect(result).toHaveProperty('stderr');
      expect(result).toHaveProperty('error');
      expect(result).toHaveProperty('executionTime');
      expect(result).toHaveProperty('timedOut');
    });
  });

  describe('console output formatting', () => {
    it('should join multiple arguments with space', async () => {
      const result = await runner.run("console.log('a', 'b', 'c')");

      expect(result.success).toBe(true);
      expect(result.stdout).toBe('a b c\n');
    });

    it('should handle non-string arguments', async () => {
      const result = await runner.run("console.log(1, true, null, undefined)");

      expect(result.success).toBe(true);
      expect(result.stdout).toContain('1');
      expect(result.stdout).toContain('true');
    });
  });

  describe('fs module mocking', () => {
    it('should support fs.readFileSync("/dev/stdin", "utf-8")', async () => {
      const code = 'const fs = require("fs"); const input = fs.readFileSync("/dev/stdin", "utf-8"); console.log(input);';
      const result = await runner.run(code, 'test input data');
      expect(result.success).toBe(true);
      expect(result.stdout).toContain('test input data');
    });

    it('should support fs.readFileSync(0, "utf-8") as stdin', async () => {
      const code = 'const fs = require("fs"); const data = fs.readFileSync(0, "utf-8"); console.log(data);';
      const result = await runner.run(code, 'fd0 content');
      expect(result.success).toBe(true);
      expect(result.stdout).toContain('fd0 content');
    });

    it('should return fs object from require("fs")', async () => {
      const code = 'const fs = require("fs"); console.log(typeof fs.readFileSync);';
      const result = await runner.run(code, '');
      expect(result.success).toBe(true);
      expect(result.stdout).toContain('function');
    });

    it('should throw for require("http")', async () => {
      const code = 'const http = require("http");';
      const result = await runner.run(code, '');
      expect(result.success).toBe(false);
      expect(result.error.message).toContain('not supported');
    });

    it('should keep global input variable working', async () => {
      const code = 'console.log(input.split("\\n").map(Number));';
      const result = await runner.run(code, '100\n200\n300');
      expect(result.success).toBe(true);
      expect(result.stdout).toContain('100');
    });

    it('should throw ENOENT for non-existent file', async () => {
      const code = 'const fs = require("fs"); fs.readFileSync("/nonexistent.txt");';
      const result = await runner.run(code, '', { virtualFiles: {} });
      expect(result.success).toBe(false);
      expect(result.error.message).toContain('ENOENT');
    });

    it('should read virtual files via fs.readFileSync', async () => {
      const code = 'const fs = require("fs"); console.log(fs.readFileSync("./data.txt", "utf-8"));';
      const virtualFiles = { '/data.txt': 'Hello World' };
      const result = await runner.run(code, '', { virtualFiles });
      expect(result.success).toBe(true);
      expect(result.stdout).toContain('Hello World');
    });
  });
});

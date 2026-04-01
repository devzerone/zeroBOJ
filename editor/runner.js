// 샌드박스 JavaScript 코드 실행 엔진
// Manifest V3 CSP 준수: iframe sandbox에서 코드 실행 (postMessage 통신)
// 테스트 환경(Node.js)에서는 new Function() 폴백 사용

/**
 * 샌드박스에서 JavaScript 코드를 실행하는 러너 클래스
 * Chrome Extension에서는 sandboxed iframe + postMessage 방식 사용
 */
export class CodeRunner {
  /**
   * @param {Object} options - 실행 옵션
   * @param {number} [options.timeout=5000] - 실행 타임아웃 (ms)
   */
  constructor(options = {}) {
    this._timeout = options.timeout ?? 5000;
    this._sandbox = null;
    this._pendingRequests = new Map();
    this._messageHandler = null;
    this._initPromise = null;
  }

  /**
   * 샌드박스 iframe을 초기화합니다.
   * @returns {Promise<void>}
   */
  async _ensureSandbox() {
    if (this._sandbox && this._sandbox.parentNode) return;

    if (this._initPromise) return this._initPromise;

    this._initPromise = new Promise((resolve, reject) => {
      try {
        // 이미 존재하는 sandbox 제거
        const existing = document.getElementById('zeroboj-sandbox');
        if (existing) existing.remove();

        const iframe = document.createElement('iframe');
        iframe.id = 'zeroboj-sandbox';
        iframe.sandbox.add('allow-scripts');
        iframe.style.display = 'none';
        iframe.src = chrome.runtime.getURL('editor/sandbox.html');

        this._messageHandler = (event) => {
          if (event.data && event.data.id && this._pendingRequests.has(event.data.id)) {
            const { resolve: reqResolve } = this._pendingRequests.get(event.data.id);
            this._pendingRequests.delete(event.data.id);
            reqResolve(event.data);
          }
        };

        window.addEventListener('message', this._messageHandler);

        iframe.addEventListener('load', () => {
          this._sandbox = iframe;
          resolve();
        });

        iframe.addEventListener('error', (err) => {
          reject(new Error('샌드박스 iframe 로드 실패'));
        });

        document.body.appendChild(iframe);
      } catch (err) {
        reject(err);
      }
    });

    return this._initPromise;
  }

  /**
   * 코드를 샌드박스에서 실행합니다.
   * @param {string} code - 실행할 JavaScript 코드
   * @param {string} [input=''] - stdin으로 전달할 입력 데이터
   * @param {Object} [options={}] - 실행 옵션
   * @param {Object|null} [options.virtualFiles=null] - 가상 파일 시스템 (경로 -> 내용 매핑)
   * @returns {Promise<{success: boolean, stdout: string, stderr: string, error: Object|null, executionTime: number, timedOut: boolean}>}
   */
  async run(code, input = '', options = {}) {
    const startTime = performance.now();

    // Validate code
    const validationError = this._validateCode(code);
    if (validationError) {
      return {
        success: false,
        stdout: '',
        stderr: '',
        error: validationError,
        executionTime: performance.now() - startTime,
        timedOut: false,
      };
    }

    const virtualFiles = options.virtualFiles || null;

    let timeoutId;
    try {
      const executePromise = this._execute(code, input, virtualFiles);
      const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(() => {
          const err = new Error('Execution timed out');
          err.timedOut = true;
          reject(err);
        }, this._timeout);
      });

      const result = await Promise.race([executePromise, timeoutPromise]);

      clearTimeout(timeoutId);
      return {
        success: !result.error,
        stdout: result.stdout || '',
        stderr: result.stderr || '',
        error: result.error || null,
        executionTime: performance.now() - startTime,
        timedOut: false,
      };
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.timedOut) {
        return {
          success: false,
          stdout: '',
          stderr: '',
          error: { name: 'TimeoutError', message: '실행 시간이 초과되었습니다.' },
          executionTime: performance.now() - startTime,
          timedOut: true,
        };
      }

      return {
        success: false,
        stdout: '',
        stderr: '',
        error: {
          name: err.name,
          message: err.message,
        },
        executionTime: performance.now() - startTime,
        timedOut: false,
      };
    }
  }

  /**
   * 코드가 비어있거나 공백만 있는지 검증합니다.
   * @param {string} code - 검증할 코드
   * @returns {Object|null} 에러 객체 또는 null
   */
  _validateCode(code) {
    if (!code || code.trim().length === 0) {
      return { name: 'ValidationError', message: '실행할 코드가 없습니다.' };
    }
    return null;
  }

  /**
   * 실행 환경에 따라 적절한 방식으로 코드를 실행합니다.
   * Chrome Extension: iframe sandbox + postMessage
   * 테스트(Node.js): new Function() 폴백
   */
  async _execute(code, input, virtualFiles) {
    // Chrome Extension 환경 감지
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
      return this._executeWithSandbox(code, input, virtualFiles);
    }
    // Node.js / 테스트 환경 폴백
    return this._executeWithFunction(code, input, virtualFiles);
  }

  /**
   * iframe sandbox에서 postMessage로 코드를 실행합니다.
   * @MX:NOTE - Manifest V3 CSP 준수, new Function() 대신 sandboxed iframe 사용
   */
  async _executeWithSandbox(code, input, virtualFiles) {
    await this._ensureSandbox();

    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);

    return new Promise((resolve) => {
      this._pendingRequests.set(id, { resolve });
      this._sandbox.contentWindow.postMessage({ id, code, input, virtualFiles }, '*');
    });
  }

  /**
   * Function constructor를 사용하여 코드를 실행합니다. (테스트 전용 폴백)
   * @MX:WARN - CSP 환경에서는 차단됨, 테스트 환경에서만 사용
   */
  _executeWithFunction(code, input, virtualFiles) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          const logs = [];
          const customConsole = {
            log: (...args) => logs.push(args.map(String).join(' ')),
            warn: (...args) => logs.push(args.map(String).join(' ')),
            error: (...args) => logs.push(args.map(String).join(' ')),
          };

          const blockedGlobals = [
            'fetch', 'XMLHttpRequest', 'WebSocket', 'Worker',
            'SharedArrayBuffer', 'importScripts',
          ];

          // @MX:NOTE - require('fs')는 가상 파일시스템 mock을 반환, 다른 모듈은 차단
          // var를 사용하여 사용자 코드의 const 재선언을 허용
          const wrappedCode = `
            "use strict";
            var __stdinData = ${JSON.stringify(input ?? '')};
            var input = __stdinData;
            var virtualFiles = ${JSON.stringify(virtualFiles || null)};
            var require = function(moduleName) {
              if (moduleName === 'fs') {
                return {
                  readFileSync: function(path, encoding) {
                    if (path === '/dev/stdin' || path === 0) {
                      return __stdinData;
                    }
                    var resolvedPath = path;
                    if (typeof path === 'string' && (path.startsWith('./') || path.startsWith('../'))) {
                      resolvedPath = '/' + path.replace(/^\\.\\//, '').replace(/^\\.\\.\\//, '');
                    }
                    if (virtualFiles && virtualFiles[resolvedPath]) {
                      return virtualFiles[resolvedPath];
                    }
                    var err = new Error("ENOENT: no such file or directory, '" + path + "'");
                    err.code = 'ENOENT';
                    throw err;
                  }
                };
              }
              throw new Error("Module '" + moduleName + "' is not supported in sandbox");
            };
            var process = undefined;
            var module = undefined;
            var exports = undefined;
            var __filename = undefined;
            var __dirname = undefined;
            ${blockedGlobals.map((k) => `var ${k} = undefined;`).join('\n')}
            (function() {
              ${code}
            })();
          `;

          const fn = new Function('console', wrappedCode);
          fn(customConsole);

          const stdout = logs.join('\n') + (logs.length > 0 ? '\n' : '');
          resolve({ stdout, stderr: '', error: null });
        } catch (err) {
          reject(err);
        }
      }, 0);
    });
  }

  /**
   * 리소스를 정리합니다.
   */
  destroy() {
    if (this._messageHandler) {
      window.removeEventListener('message', this._messageHandler);
      this._messageHandler = null;
    }
    if (this._sandbox) {
      this._sandbox.remove();
      this._sandbox = null;
    }
    this._pendingRequests.clear();
    this._initPromise = null;
  }
}

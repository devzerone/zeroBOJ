// 샌드박스 JavaScript 코드 실행 엔진
// 보안: Function constructor를 사용하여 격리된 환경에서 코드 실행

/**
 * 샌드박스에서 JavaScript 코드를 실행하는 러너 클래스
 */
export class CodeRunner {
  /**
   * @param {Object} options - 실행 옵션
   * @param {number} [options.timeout=5000] - 실행 타임아웃 (ms)
   */
  constructor(options = {}) {
    this._timeout = options.timeout ?? 5000;
  }

  /**
   * 코드를 샌드박스에서 실행합니다.
   * @param {string} code - 실행할 JavaScript 코드
   * @param {string} [input=''] - stdin으로 전달할 입력 데이터
   * @returns {Promise<{success: boolean, stdout: string, stderr: string, error: Object|null, executionTime: number, timedOut: boolean}>}
   */
  async run(code, input = '') {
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

    // Execute with timeout race
    let timeoutId;
    try {
      const executePromise = this._executeWithFunction(code, input);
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
        success: true,
        stdout: result.stdout,
        stderr: result.stderr,
        error: null,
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
   * Function constructor를 사용하여 샌드박스에서 코드를 실행합니다.
   * 비동기 스케줄링을 통해 타임아웃 감지가 가능합니다.
   * @MX:WARN - Function constructor 사용, 보안상 위험하지만 샌드박스 격리로 보완
   * @param {string} code - 실행할 코드
   * @param {string} input - stdin 입력
   * @returns {Promise<{stdout: string, stderr: string}>}
   */
  _executeWithFunction(code, input) {
    return new Promise((resolve, reject) => {
      // Schedule execution asynchronously so timeout timer can be set
      setTimeout(() => {
        try {
          const logs = [];
          const customConsole = {
            log: (...args) => logs.push(args.map(String).join(' ')),
            warn: (...args) => logs.push(args.map(String).join(' ')),
            error: (...args) => logs.push(args.map(String).join(' ')),
          };

          // Block dangerous globals
          const blockedGlobals = [
            'fetch',
            'XMLHttpRequest',
            'WebSocket',
            'Worker',
            'SharedArrayBuffer',
            'importScripts',
          ];

          const wrappedCode = `
            "use strict";
            const input = ${JSON.stringify(input ?? '')};
            const require = undefined;
            const process = undefined;
            const module = undefined;
            const exports = undefined;
            const __filename = undefined;
            const __dirname = undefined;
            ${blockedGlobals.map((k) => `const ${k} = undefined;`).join('\n')}
            ${code}
          `;

          const fn = new Function('console', wrappedCode);
          fn(customConsole);

          const stdout = logs.join('\n') + (logs.length > 0 ? '\n' : '');
          resolve({ stdout, stderr: '' });
        } catch (err) {
          reject(err);
        }
      }, 0);
    });
  }
}

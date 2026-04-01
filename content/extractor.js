// @MX:ANCHOR - Core extraction logic, multiple callers
// DOM에서 백준 문제 페이지의 예제 입출력을 자동 추출
// Content script에서는 ES module을 사용할 수 없으므로 전역 객체(zeroBOJ)로 노출

/**
 * 문제 페이지 DOM에서 예제 입출력을 추출합니다.
 * @param {Document} doc - 파싱할 Document 객체
 * @returns {Array<{id: number, input: string, output: string}>} 추출된 예제 목록
 */
function extractExamples(doc) {
  // Strategy 1: #problem-body pre.sampledata[id^="sample-input-"] (primary)
  let inputElements = doc.querySelectorAll(
    '#problem-body pre.sampledata[id^="sample-input-"]'
  );
  let outputElements = doc.querySelectorAll(
    '#problem-body pre.sampledata[id^="sample-output-"]'
  );

  // Strategy 2: Fallback to pre[id^="sample-input-"] without sampledata class
  if (inputElements.length === 0) {
    inputElements = doc.querySelectorAll('pre[id^="sample-input-"]');
    outputElements = doc.querySelectorAll('pre[id^="sample-output-"]');
  }

  // No examples found
  if (inputElements.length === 0) {
    return [];
  }

  const examples = [];
  for (let i = 0; i < inputElements.length; i++) {
    const input = normalizeWhitespace(inputElements[i].textContent);
    const output = outputElements[i]
      ? normalizeWhitespace(outputElements[i].textContent)
      : '';
    examples.push({ id: i + 1, input, output });
  }
  return examples;
}

/**
 * 내부 공백은 유지하고 줄 끝 공백만 제거합니다.
 * @MX:NOTE - Preserve internal whitespace, trim trailing only
 * @param {string|null|undefined} text - 정규화할 텍스트
 * @returns {string} 정규화된 텍스트
 */
function normalizeWhitespace(text) {
  if (!text) return '';
  return text
    .split('\n')
    .map(function (line) {
      return line.trimEnd();
    })
    .join('\n');
}

// ES module exports for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { extractExamples, normalizeWhitespace };
}

// Export to global scope for Chrome extension content script
if (typeof window !== 'undefined') {
  window.zeroBOJ = window.zeroBOJ || {};
  window.zeroBOJ.extractExamples = extractExamples;
  window.zeroBOJ.normalizeWhitespace = normalizeWhitespace;
}

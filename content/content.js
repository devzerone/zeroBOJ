// @MX:NOTE - Content script: extracts examples from BOJ page and sends to Service Worker
// manifest.json의 content_scripts에 의해 acmicpc.net/problem/* 에서 자동 실행됨
// 테스트 환경에서는 ES module import로, 확장 프로그램에서는 전역 객체(zeroBOJ)로 사용

/**
 * URL에서 문제 번호를 추출합니다.
 * @param {string} url - 현재 페이지 URL
 * @returns {string|null} 문제 번호 또는 null
 */
function extractProblemId(url) {
  var match = url.match(/\/problem\/(\d+)/);
  return match ? match[1] : null;
}

/**
 * 콘텐츠 스크립트 초기화 함수.
 * DOM에서 예제를 추출하여 Service Worker에 전달합니다.
 * 테스트 환경에서는 extractor와 messages를 직접 주입받을 수 있습니다.
 */
function initContentScript(deps) {
  var extractor = (deps && deps.extractExamples) || (window.zeroBOJ && window.zeroBOJ.extractExamples);
  var msgSender = (deps && deps.sendMessage) || (window.zeroBOJ && window.zeroBOJ.sendMessage);
  var msgTypes = (deps && deps.MessageTypes) || (window.zeroBOJ && window.zeroBOJ.MessageTypes);

  if (!extractor || !msgSender || !msgTypes) return;

  var examples = extractor(document);
  var problemId = extractProblemId(window.location.href);

  msgSender({
    type: msgTypes.EXAMPLES_EXTRACTED,
    data: {
      examples: examples,
      url: window.location.href,
      problemId: problemId,
    },
  });
}

// ES module exports for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { extractProblemId, initContentScript };
}

// Export to global scope for Chrome extension content script
if (typeof window !== 'undefined') {
  window.zeroBOJ = window.zeroBOJ || {};
  window.zeroBOJ.extractProblemId = extractProblemId;
  window.zeroBOJ.initContentScript = initContentScript;

  // Auto-initialize on page load (only when running as Chrome extension)
  if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.id) {
    // Not in Chrome extension context, skip auto-init
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initContentScript);
  } else {
    initContentScript();
  }
}

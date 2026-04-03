// Message types for communication between extension components
// Content scripts: 전역 객체(zeroBOJ)로 노출
// Side Panel / 테스트: ES module export 제공

const MessageTypes = Object.freeze({
  EXAMPLES_EXTRACTED: 'EXAMPLES_EXTRACTED',
  UPDATE_TEST_CASES: 'UPDATE_TEST_CASES',
  RUN_CODE: 'RUN_CODE',
  RUN_RESULT: 'RUN_RESULT',
  GET_SETTINGS: 'GET_SETTINGS',
  SAVE_SETTINGS: 'SAVE_SETTINGS',
  PANEL_READY: 'PANEL_READY',
  PAGE_CHANGED: 'PAGE_CHANGED',
});

/**
 * Chrome runtime 메시지를 전송합니다.
 * @param {Object} msg - 전송할 메시지 객체
 * @param {Function} [callback] - 응답 콜백 (선택)
 */
function sendMessage(msg, callback) {
  if (callback) {
    chrome.runtime.sendMessage(msg, callback);
  } else {
    chrome.runtime.sendMessage(msg, function () {
      /* void */
    });
  }
}

/**
 * 특정 메시지 타입에 대한 리스너를 등록합니다.
 * @param {string} type - 필터링할 메시지 타입
 * @param {Function} callback - 일치 시 호출할 콜백
 */
function onMessage(type, callback) {
  chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (message && message.type === type) {
      callback(message, sender, sendResponse);
      return true; // Keep channel open for async response
    }
    return false;
  });
}

// Export to global scope for content scripts and side panel
if (typeof window !== 'undefined') {
  window.zeroBOJ = window.zeroBOJ || {};
  window.zeroBOJ.MessageTypes = MessageTypes;
  window.zeroBOJ.sendMessage = sendMessage;
  window.zeroBOJ.onMessage = onMessage;
}

// CommonJS for test environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MessageTypes, sendMessage, onMessage };
}

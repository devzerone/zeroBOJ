// @MX:NOTE - Message routing: Content Script <-> Service Worker <-> Side Panel
// Service Worker는 상태를 유지하지 않으므로, 임시 캐시만 사용

const tabExamples = new Map(); // tabId -> examples data
const MAX_TAB_CACHE = 50; // @MX:NOTE - 탭 캐시 상한선, 메모리 누수 방지

/**
 * 탭이 닫히거나 이동할 때 캐시에서 제거합니다.
 */
function cleanupTab(tabId) {
  tabExamples.delete(tabId);
}

/**
 * 캐시 크기를 관리합니다. 상한선 초과 시 가장 오래된 항목을 제거합니다.
 */
function evictIfNeeded() {
  if (tabExamples.size > MAX_TAB_CACHE) {
    const oldestKey = tabExamples.keys().next().value;
    tabExamples.delete(oldestKey);
  }
}

/**
 * Service Worker 초기화.
 * 사이드 패널 열기 설정 및 메시지 리스너 등록.
 */
function initServiceWorker() {
  // Open side panel on icon click
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

  // Clean up tab cache when tabs close or navigate
  chrome.tabs.onRemoved.addListener((tabId) => cleanupTab(tabId));
  chrome.tabs.onReplaced.addListener((addedTabId, removedTabId) => {
    cleanupTab(removedTabId);
  });

  // Listen for messages
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message, sender, sendResponse);
    return true; // Keep channel open for async response
  });
}

/**
 * 수신된 메시지를 타입에 따라 처리합니다.
 * @param {Object} message - 수신된 메시지
 * @param {Object} sender - 메시지 발신자 정보
 * @param {Function} sendResponse - 응답 콜백
 * @returns {boolean|undefined} true for async response
 */
function handleMessage(message, sender, sendResponse) {
  switch (message.type) {
    case 'EXAMPLES_EXTRACTED':
      handleExamplesExtracted(message, sender, sendResponse);
      break;

    case 'PANEL_READY':
      handlePanelReady(sendResponse);
      return true; // async response due to chrome.tabs.query

    default:
      sendResponse({ error: 'Unknown message type' });
  }
}

/**
 * EXAMPLES_EXTRACTED 메시지를 처리합니다.
 * 탭별로 추출된 예제를 저장합니다.
 */
function handleExamplesExtracted(message, sender, sendResponse) {
  const tabId = sender.tab?.id;
  if (tabId && message.data?.examples) {
    tabExamples.set(tabId, message.data);
  }
  sendResponse({ received: true });
}

/**
 * PANEL_READY 메시지를 처리합니다.
 * 활성 탭에 저장된 예제를 반환합니다.
 */
function handlePanelReady(sendResponse) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const activeTab = tabs[0];
    const data = activeTab ? tabExamples.get(activeTab.id) : null;
    sendResponse({
      examples: data?.examples ?? [],
      problemId: data?.problemId ?? null,
    });
  });
}

// Initialize
initServiceWorker();

// @MX:NOTE: Chrome message listener hook for side panel communication
// @MX:SPEC: SPEC-EXT-004 TASK-006
// Handles PANEL_READY, UPDATE_TEST_CASES messages via chrome.runtime API

import { useEffect } from 'react';
import { useSidePanelContext } from '../context/SidePanelContext.jsx';

export function useChromeMessages() {
  const { loadTestCases, setProblemId } = useSidePanelContext();

  useEffect(() => {
    // Access message types through global zeroBOJ (loaded via script tag)
    const MessageTypes = window.zeroBOJ?.MessageTypes;
    if (!MessageTypes) return;

    const { sendMessage, onMessage } = window.zeroBOJ;

    // Listen for UPDATE_TEST_CASES messages
    onMessage(MessageTypes.UPDATE_TEST_CASES, (data) => {
      if (data?.examples) {
        loadTestCases(data.examples);
      }
    });

    // Send PANEL_READY and handle response
    sendMessage({ type: MessageTypes.PANEL_READY }, (response) => {
      if (!response) return;

      if (response.problemId) {
        setProblemId(response.problemId);
      }
      if (response.examples?.length > 0) {
        loadTestCases(response.examples);
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return useSidePanelContext();
}

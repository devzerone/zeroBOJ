import { describe, it, expect, vi, beforeEach } from 'vitest';
import { extractProblemId, initContentScript } from '../content/content.js';

describe('content.js', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
    delete window.location;
    window.location = { href: 'https://www.acmicpc.net/problem/1000' };
  });

  describe('extractProblemId', () => {
    it('should extract problem ID from /problem/1000 URL', () => {
      expect(extractProblemId('https://www.acmicpc.net/problem/1000')).toBe('1000');
    });

    it('should extract problem ID from /problem/2750 URL', () => {
      expect(extractProblemId('https://www.acmicpc.net/problem/2750')).toBe('2750');
    });

    it('should return null for URL without problem path', () => {
      expect(extractProblemId('https://www.acmicpc.net/')).toBeNull();
    });

    it('should return null for non-matching URL', () => {
      expect(extractProblemId('https://example.com/other/123')).toBeNull();
    });

    it('should extract problem ID with query parameters', () => {
      expect(extractProblemId('https://www.acmicpc.net/problem/1000?lang=ko')).toBe('1000');
    });
  });

  describe('initContentScript', () => {
    it('should call extractExamples with document', () => {
      var extractExamples = vi.fn().mockReturnValue([]);
      var sendMessage = vi.fn();
      var MessageTypes = { EXAMPLES_EXTRACTED: 'EXAMPLES_EXTRACTED' };

      initContentScript({ extractExamples, sendMessage, MessageTypes });

      expect(extractExamples).toHaveBeenCalledWith(document);
    });

    it('should send EXAMPLES_EXTRACTED message when examples found', () => {
      var examples = [
        { id: 1, input: '5', output: '15' },
        { id: 2, input: '3', output: '6' },
      ];
      var extractExamples = vi.fn().mockReturnValue(examples);
      var sendMessage = vi.fn();
      var MessageTypes = { EXAMPLES_EXTRACTED: 'EXAMPLES_EXTRACTED' };

      initContentScript({ extractExamples, sendMessage, MessageTypes });

      expect(sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'EXAMPLES_EXTRACTED',
          data: expect.objectContaining({
            examples,
            url: 'https://www.acmicpc.net/problem/1000',
            problemId: '1000',
          }),
        })
      );
    });

    it('should send message with empty examples array when no examples found', () => {
      var extractExamples = vi.fn().mockReturnValue([]);
      var sendMessage = vi.fn();
      var MessageTypes = { EXAMPLES_EXTRACTED: 'EXAMPLES_EXTRACTED' };
      window.location = { href: 'https://www.acmicpc.net/problem/9999' };

      initContentScript({ extractExamples, sendMessage, MessageTypes });

      expect(sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'EXAMPLES_EXTRACTED',
          data: expect.objectContaining({
            examples: [],
            url: 'https://www.acmicpc.net/problem/9999',
          }),
        })
      );
    });

    it('should include problemId extracted from URL in message data', () => {
      var extractExamples = vi.fn().mockReturnValue([]);
      var sendMessage = vi.fn();
      var MessageTypes = { EXAMPLES_EXTRACTED: 'EXAMPLES_EXTRACTED' };
      window.location = { href: 'https://www.acmicpc.net/problem/2750' };

      initContentScript({ extractExamples, sendMessage, MessageTypes });

      expect(sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'EXAMPLES_EXTRACTED',
          data: expect.objectContaining({
            problemId: '2750',
          }),
        })
      );
    });

    it('should include URL in message data', () => {
      var extractExamples = vi.fn().mockReturnValue([]);
      var sendMessage = vi.fn();
      var MessageTypes = { EXAMPLES_EXTRACTED: 'EXAMPLES_EXTRACTED' };
      window.location = { href: 'https://www.acmicpc.net/problem/1000' };

      initContentScript({ extractExamples, sendMessage, MessageTypes });

      expect(sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'EXAMPLES_EXTRACTED',
          data: expect.objectContaining({
            url: 'https://www.acmicpc.net/problem/1000',
          }),
        })
      );
    });
  });
});

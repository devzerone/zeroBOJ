import { describe, it, expect, beforeEach } from 'vitest';
import { extractExamples, normalizeWhitespace } from '../content/extractor.js';

// Fixture 1: Standard BOJ page with 2 examples (most common)
const standardBOJPage = `
<div id="problem-body">
  <section>
    <p>예제 입력 1</p>
    <pre class="sampledata" id="sample-input-1">5
1 2 3 4 5</pre>
    <p>예제 출력 1</p>
    <pre class="sampledata" id="sample-output-1">15</pre>
  </section>
  <section>
    <p>예제 입력 2</p>
    <pre class="sampledata" id="sample-input-2">3
10 20 30</pre>
    <p>예제 출력 2</p>
    <pre class="sampledata" id="sample-output-2">60</pre>
  </section>
</div>`;

// Fixture 2: Single example
const singleExamplePage = `
<div id="problem-body">
  <pre class="sampledata" id="sample-input-1">Hello</pre>
  <pre class="sampledata" id="sample-output-1">Hello</pre>
</div>`;

// Fixture 3: No examples (empty page)
const noExamplePage = `<div id="problem-body"><p>No examples here</p></div>`;

// Fixture 4: Alternative structure (no sampledata class, using pre[id] pattern)
const alternativePage = `
<div id="problem-body">
  <pre id="sample-input-1">10</pre>
  <pre id="sample-output-1">20</pre>
</div>`;

// Fixture 5: Special characters and whitespace
const specialCharsPage = `
<div id="problem-body">
  <pre class="sampledata" id="sample-input-1">line1

line3</pre>
  <pre class="sampledata" id="sample-output-1">안녕하세요 🎉</pre>
</div>`;

// Helper to set up document with HTML fixture
function setupDocument(html) {
  document.body.innerHTML = html;
  return document;
}

describe('extractExamples', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('should extract 2 examples from standard BOJ page', () => {
    const doc = setupDocument(standardBOJPage);
    const result = extractExamples(doc);

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      id: 1,
      input: '5\n1 2 3 4 5',
      output: '15',
    });
    expect(result[1]).toEqual({
      id: 2,
      input: '3\n10 20 30',
      output: '60',
    });
  });

  it('should extract single example from page with one example', () => {
    const doc = setupDocument(singleExamplePage);
    const result = extractExamples(doc);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: 1,
      input: 'Hello',
      output: 'Hello',
    });
  });

  it('should return objects with correct format { id, input, output }', () => {
    const doc = setupDocument(standardBOJPage);
    const result = extractExamples(doc);

    for (const example of result) {
      expect(example).toHaveProperty('id');
      expect(example).toHaveProperty('input');
      expect(example).toHaveProperty('output');
      expect(typeof example.id).toBe('number');
      expect(typeof example.input).toBe('string');
      expect(typeof example.output).toBe('string');
    }
  });

  it('should return empty array when no examples exist', () => {
    const doc = setupDocument(noExamplePage);
    const result = extractExamples(doc);

    expect(result).toEqual([]);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should preserve special characters, unicode, and empty lines', () => {
    const doc = setupDocument(specialCharsPage);
    const result = extractExamples(doc);

    expect(result).toHaveLength(1);
    expect(result[0].input).toBe('line1\n\nline3');
    expect(result[0].output).toBe('안녕하세요 🎉');
  });

  it('should use fallback selector when sampledata class is missing', () => {
    const doc = setupDocument(alternativePage);
    const result = extractExamples(doc);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: 1,
      input: '10',
      output: '20',
    });
  });

  it('should handle long input (10000+ chars) without truncation', () => {
    const longText = 'A'.repeat(10000);
    const longInputPage = `
<div id="problem-body">
  <pre class="sampledata" id="sample-input-1">${longText}</pre>
  <pre class="sampledata" id="sample-output-1">ok</pre>
</div>`;
    const doc = setupDocument(longInputPage);
    const result = extractExamples(doc);

    expect(result).toHaveLength(1);
    expect(result[0].input).toBe(longText);
    expect(result[0].input.length).toBe(10000);
  });
});

describe('normalizeWhitespace', () => {
  it('should trim trailing whitespace while preserving internal whitespace', () => {
    expect(normalizeWhitespace('hello   ')).toBe('hello');
    expect(normalizeWhitespace('  hello  ')).toBe('  hello');
    expect(normalizeWhitespace('line1  \nline2  ')).toBe('line1\nline2');
  });

  it('should preserve empty lines', () => {
    expect(normalizeWhitespace('a\n\nb')).toBe('a\n\nb');
  });

  it('should return empty string for null/undefined/empty input', () => {
    expect(normalizeWhitespace(null)).toBe('');
    expect(normalizeWhitespace(undefined)).toBe('');
    expect(normalizeWhitespace('')).toBe('');
  });
});

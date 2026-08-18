import { describe, expect, it } from 'vitest';
import { escapeHtml, formatCounts, formatPercent, truncate } from '../../../src/utils/format';

describe('format utilities', () => {
  it('escapes HTML', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;',
    );
  });

  it('truncates long strings', () => {
    expect(truncate('short', 100)).toBe('short');
    const truncated = truncate('a'.repeat(50), 10);
    expect(truncated).toHaveLength(11);
    expect(truncated.endsWith('…')).toBe(true);
  });

  it('formats percentages', () => {
    expect(formatPercent(58.0223)).toBe('58.0%');
    expect(formatPercent(undefined)).toBe('N/A');
  });

  it('formats test case counts', () => {
    expect(formatCounts(4, 5)).toBe('4/5');
    expect(formatCounts(null, 5)).toBe('N/A');
  });
});
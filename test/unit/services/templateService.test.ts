import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TemplateService } from '../../../src/services/templateService';
import type { Problem } from '../../../src/models/problem';
import { LeetBroError } from '../../../src/utils/errors';

function makeProblem(snippets: Array<{ lang: string; langSlug: string; code: string }>): Problem {
  return {
    frontendId: '1',
    title: 'Two Sum',
    slug: 'two-sum',
    difficulty: 'Easy',
    paidOnly: false,
    acRate: 50,
    tags: [],
    solvedStatus: null,
    hasSolution: true,
    hasVideoSolution: false,
    questionId: '1',
    description: '',
    exampleTestcases: '',
    codeSnippets: snippets,
    hints: [],
    url: '',
  };
}

describe('TemplateService', () => {
  it('builds predictable solution paths', () => {
    const service = new TemplateService();
    const result = service.buildSolutionPath('/ws', 'leetbro', { frontendId: '1', slug: 'two-sum' }, service.languageFromSlug('python3')!);
    expect(path.basename(result)).toBe('1.two-sum.py');
    expect(path.dirname(result)).toBe(path.join('/ws', 'leetbro'));
  });

  it('returns the template for the default language when available', () => {
    const service = new TemplateService();
    const problem = makeProblem([
      { lang: 'Python3', langSlug: 'python3', code: 'class Solution:' },
      { lang: 'C++', langSlug: 'cpp', code: 'class Solution {};' },
    ]);
    expect(service.getTemplate(problem, 'python3')).toBe('class Solution:');
    expect(service.getTemplate(problem, 'cpp')).toBe('class Solution {};');
    expect(service.getTemplate(problem, 'java')).toBeUndefined();
  });

  it('resolves the default language or falls back to the first available', () => {
    const service = new TemplateService();
    const problem = makeProblem([{ lang: 'Go', langSlug: 'golang', code: 'func f()' }]);
    const available = service.availableLanguages(problem);
    expect(available.map((l) => l.leetcodeSlug)).toEqual(['golang']);

    // Default (python3) unavailable → first available wins.
    expect(service.resolveLanguage(problem, 'python3', available)?.leetcodeSlug).toBe('golang');
    // Explicit default available → used.
    expect(service.resolveLanguage(problem, 'golang', available)?.leetcodeSlug).toBe('golang');
  });

  it('assertLanguage rejects unsupported or template-less languages', () => {
    const service = new TemplateService();
    const problem = makeProblem([{ lang: 'Python3', langSlug: 'python3', code: 'x' }]);
    expect(() => service.assertLanguage(problem, 'brainfuck')).toThrow(LeetBroError);
    expect(() => service.assertLanguage(problem, 'java')).toThrow(LeetBroError);
    expect(service.assertLanguage(problem, 'python3').leetcodeSlug).toBe('python3');
  });

  it('resolves languages from file extensions', () => {
    const service = new TemplateService();
    expect(service.languageFromFile('/x/1.two-sum.kt')?.leetcodeSlug).toBe('kotlin');
    expect(service.languageFromFile('/x/readme.md')).toBeUndefined();
  });
});
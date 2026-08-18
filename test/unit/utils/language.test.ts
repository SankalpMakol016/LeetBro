import { describe, expect, it } from 'vitest';
import {
  findSnippet,
  getDefaultLanguageSlugs,
  getLanguageByExtension,
  getLanguageBySlug,
  snippetLanguages,
} from '../../../src/utils/language';

describe('language utilities', () => {
  it('maps LeetCode slugs to language info', () => {
    expect(getLanguageBySlug('python3')).toMatchObject({ vscodeLanguageId: 'python', extension: '.py' });
    expect(getLanguageBySlug('golang')).toMatchObject({ vscodeLanguageId: 'go', extension: '.go' });
    expect(getLanguageBySlug('cpp')).toMatchObject({ extension: '.cpp' });
    expect(getLanguageBySlug('nonsense')).toBeUndefined();
  });

  it('is case-insensitive for slugs', () => {
    expect(getLanguageBySlug('Python3')).toBeDefined();
  });

  it('maps file extensions to language info', () => {
    expect(getLanguageByExtension('.ts')).toMatchObject({ leetcodeSlug: 'typescript' });
    expect(getLanguageByExtension('.rs')).toMatchObject({ leetcodeSlug: 'rust' });
    expect(getLanguageByExtension('.wat')).toBeUndefined();
  });

  it('finds snippets case-insensitively', () => {
    const snippets = [
      { lang: 'Python3', langSlug: 'python3', code: 'def f():' },
      { lang: 'Go', langSlug: 'golang', code: 'func f() {' },
    ];
    expect(findSnippet(snippets, 'PYTHON3')).toBe('def f():');
    expect(findSnippet(snippets, 'golang')).toBe('func f() {');
    expect(findSnippet(snippets, 'java')).toBeUndefined();
  });

  it('returns only known languages, deduplicated per LeetCode slug', () => {
    const snippets = [
      { lang: 'Python3', langSlug: 'python3', code: 'a' },
      { lang: 'Python', langSlug: 'python', code: 'b' },
      { lang: 'UnknownLang', langSlug: 'brainfuck', code: 'c' },
      { lang: 'Go', langSlug: 'golang', code: 'd' },
    ];
    const result = snippetLanguages(snippets);
    expect(result.map((l) => l.leetcodeSlug)).toEqual(['python3', 'python', 'golang']);
  });

  it('exposes all supported slugs for the settings schema', () => {
    expect(getDefaultLanguageSlugs()).toContain('python3');
    expect(getDefaultLanguageSlugs()).toContain('rust');
  });
});
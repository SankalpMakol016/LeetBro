import type { CodeSnippet } from '../models/problem';

export interface LanguageInfo {
  /** Language slug as used by the LeetCode API (e.g. "python3"). */
  leetcodeSlug: string;
  displayName: string;
  /** VS Code language id (e.g. "python"). */
  vscodeLanguageId: string;
  /** File extension including the leading dot (e.g. ".py"). */
  extension: string;
}

export const SUPPORTED_LANGUAGES: readonly LanguageInfo[] = [
  { leetcodeSlug: 'python3', displayName: 'Python 3', vscodeLanguageId: 'python', extension: '.py' },
  { leetcodeSlug: 'python', displayName: 'Python', vscodeLanguageId: 'python', extension: '.py' },
  { leetcodeSlug: 'cpp', displayName: 'C++', vscodeLanguageId: 'cpp', extension: '.cpp' },
  { leetcodeSlug: 'c', displayName: 'C', vscodeLanguageId: 'c', extension: '.c' },
  { leetcodeSlug: 'java', displayName: 'Java', vscodeLanguageId: 'java', extension: '.java' },
  { leetcodeSlug: 'csharp', displayName: 'C#', vscodeLanguageId: 'csharp', extension: '.cs' },
  { leetcodeSlug: 'javascript', displayName: 'JavaScript', vscodeLanguageId: 'javascript', extension: '.js' },
  { leetcodeSlug: 'typescript', displayName: 'TypeScript', vscodeLanguageId: 'typescript', extension: '.ts' },
  { leetcodeSlug: 'golang', displayName: 'Go', vscodeLanguageId: 'go', extension: '.go' },
  { leetcodeSlug: 'rust', displayName: 'Rust', vscodeLanguageId: 'rust', extension: '.rs' },
  { leetcodeSlug: 'kotlin', displayName: 'Kotlin', vscodeLanguageId: 'kotlin', extension: '.kt' },
];

const BY_SLUG = new Map(SUPPORTED_LANGUAGES.map((l) => [l.leetcodeSlug, l]));
const BY_EXTENSION = new Map(
  SUPPORTED_LANGUAGES.map((l) => [l.extension.toLowerCase(), l]),
);

export function getLanguageBySlug(slug: string): LanguageInfo | undefined {
  return BY_SLUG.get(slug.toLowerCase());
}

export function getLanguageByExtension(extension: string): LanguageInfo | undefined {
  return BY_EXTENSION.get(extension.toLowerCase());
}

export function getDefaultLanguageSlugs(): string[] {
  return SUPPORTED_LANGUAGES.map((l) => l.leetcodeSlug);
}

export function getLanguageSlugByExtension(extension: string): string | undefined {
  return getLanguageByExtension(extension)?.leetcodeSlug;
}

/** Finds the code template for a language in a problem's snippet list. */
export function findSnippet(snippets: readonly CodeSnippet[], langSlug: string): string | undefined {
  const wanted = langSlug.toLowerCase();
  const snippet = snippets.find((s) => s.langSlug.toLowerCase() === wanted);
  return snippet?.code;
}

/** Languages of a problem's templates, restricted to the ones LeetBro knows. */
export function snippetLanguages(snippets: readonly CodeSnippet[]): LanguageInfo[] {
  const seen = new Set<string>();
  const result: LanguageInfo[] = [];
  for (const snippet of snippets) {
    const info = getLanguageBySlug(snippet.langSlug);
    if (info && !seen.has(info.leetcodeSlug)) {
      seen.add(info.leetcodeSlug);
      result.push(info);
    }
  }
  return result;
}
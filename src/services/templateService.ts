import path from 'node:path';
import type { Problem } from '../models/problem';
import { findSnippet, getLanguageByExtension, getLanguageBySlug, snippetLanguages, type LanguageInfo } from '../utils/language';
import { LeetBroError } from '../utils/errors';

/**
 * Pure file/template logic: where solution files live, how they are named and
 * how templates are chosen. No vscode imports, fully unit-testable.
 */
export class TemplateService {
  /**
   * Builds the canonical solution file path:
   * `{workspaceRoot}/{folder}/{frontendId}.{titleSlug}{extension}`.
   */
  buildSolutionPath(
    workspaceRoot: string,
    folder: string,
    problem: { frontendId: string; slug: string },
    language: LanguageInfo,
  ): string {
    return path.join(workspaceRoot, folder, `${problem.frontendId}.${problem.slug}${language.extension}`);
  }

  /** The template for a language, if the problem provides one. */
  getTemplate(problem: Problem, langSlug: string): string | undefined {
    return findSnippet(problem.codeSnippets, langSlug);
  }

  /** Languages the problem provides templates for, restricted to supported ones. */
  availableLanguages(problem: Problem): LanguageInfo[] {
    return snippetLanguages(problem.codeSnippets);
  }

  /** Resolves a language from a file extension (".py" → python3, etc.). */
  languageFromFile(filePath: string): LanguageInfo | undefined {
    return getLanguageByExtension(path.extname(filePath));
  }

  /** Resolves a supported language by its LeetCode slug. */
  languageFromSlug(slug: string): LanguageInfo | undefined {
    return getLanguageBySlug(slug);
  }

  /**
   * Picks the language to use for a problem: the user's default when the
   * problem has a template for it, otherwise the preferred of the available
   * snippet languages.
   */
  resolveLanguage(
    problem: Problem,
    defaultLangSlug: string,
    available: LanguageInfo[],
  ): LanguageInfo | undefined {
    const defaultLang = getLanguageBySlug(defaultLangSlug);
    if (defaultLang && findSnippet(problem.codeSnippets, defaultLang.leetcodeSlug)) {
      return defaultLang;
    }
    return available[0];
  }

  assertLanguage(problem: Problem, langSlug: string): LanguageInfo {
    const info = getLanguageBySlug(langSlug);
    if (!info) {
      throw new LeetBroError(
        `Unsupported language: ${langSlug}`,
        'language-not-supported',
        `Language "${langSlug}" is not supported by LeetBro yet.`,
      );
    }
    if (!this.getTemplate(problem, langSlug)) {
      throw new LeetBroError(
        `No template for ${info.displayName}`,
        'language-not-supported',
        `This problem has no template for ${info.displayName}.`,
      );
    }
    return info;
  }
}
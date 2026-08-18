import path from 'node:path';
import type { Problem, ProblemSummary } from '../models/problem';
import { CACHE_KEYS, PROBLEM_DETAIL_CACHE_TTL_MS, PROBLEM_LIST_CACHE_TTL_MS } from '../constants';
import type { StateStore } from '../storage/stateStore';
import type { Logger } from '../utils/logger';

interface ProblemListCacheEntry {
  fetchedAt: number;
  problems: ProblemSummary[];
}

interface ProblemDetailCacheEntry {
  fetchedAt: number;
  problem: Problem;
}

export interface ProblemFileMapping {
  slug: string;
  frontendId: string;
  langSlug: string;
}

type ProblemMap = Record<string, ProblemFileMapping>;

/**
 * Fetches, caches and resolves problems. Caching is keyed with a fetch
 * timestamp and falls back to a fresh fetch when a cache entry is corrupted.
 */
export class ProblemService {
  private inFlightList: Promise<ProblemSummary[]> | null = null;

  constructor(
    private readonly api: {
      getAllProblems(): Promise<ProblemSummary[]>;
      getProblemDetail(slug: string): Promise<Problem>;
    },
    private readonly store: StateStore,
    private readonly logger: Logger,
  ) {}

  /** Full problem list, from cache unless expired or force-refreshed. */
  async listProblems(force = false): Promise<ProblemSummary[]> {
    if (force) {
      this.inFlightList = null;
    }
    if (!this.inFlightList) {
      this.inFlightList = this.fetchListWithCache(force).finally(() => {
        this.inFlightList = null;
      });
    }
    return this.inFlightList;
  }

  async getProblemDetail(slug: string): Promise<Problem> {
    const key = `${CACHE_KEYS.problemDetailPrefix}${slug}`;
    const cached = await this.store.get<ProblemDetailCacheEntry>(key);
    if (cached && isFresh(cached.fetchedAt, PROBLEM_DETAIL_CACHE_TTL_MS) && cached.problem) {
      return cached.problem;
    }
    const problem = await this.api.getProblemDetail(slug);
    await this.store.set(key, { fetchedAt: Date.now(), problem });
    return problem;
  }

  /** Search over the cached list; returns up to `limit` matches. */
  async searchProblems(query: string, limit = 50): Promise<ProblemSummary[]> {
    const needle = query.trim().toLowerCase();
    const problems = await this.listProblems();
    if (!needle) {
      return problems.slice(0, limit);
    }
    return problems
      .filter(
        (p) =>
          p.title.toLowerCase().includes(needle) ||
          p.frontendId === needle ||
          p.tags.some((t) => t.name.toLowerCase().includes(needle)),
      )
      .slice(0, limit);
  }

  /** Records which problem a solution file belongs to. */
  async rememberProblem(filePath: string, mapping: ProblemFileMapping): Promise<void> {
    const map = await this.readProblemMap();
    map[normalizePath(filePath)] = mapping;
    await this.store.set(CACHE_KEYS.problemMap, map);
  }

  /**
   * Resolves the problem a solution file belongs to. Primary source is the
   * remembered mapping; fallback is the file name convention
   * `{frontendId}.{titleSlug}.{ext}`.
   */
  async resolveProblem(filePath: string): Promise<ProblemFileMapping | null> {
    const map = await this.readProblemMap();
    const remembered = map[normalizePath(filePath)];
    if (remembered) {
      return remembered;
    }
    const match = /^(\d+)\.([a-z0-9-]+)\./.exec(path.basename(filePath));
    if (match) {
      return { frontendId: match[1], slug: match[2], langSlug: '' };
    }
    return null;
  }

  private async fetchListWithCache(force: boolean): Promise<ProblemSummary[]> {
    if (!force) {
      const cached = await this.store.get<ProblemListCacheEntry>(CACHE_KEYS.problemList);
      if (cached && isFresh(cached.fetchedAt, PROBLEM_LIST_CACHE_TTL_MS) && Array.isArray(cached.problems)) {
        return cached.problems;
      }
      this.logger.debug('Problem list cache missing or expired; fetching from LeetCode.');
    }
    try {
      const problems = await this.api.getAllProblems();
      await this.store.set(CACHE_KEYS.problemList, { fetchedAt: Date.now(), problems });
      return problems;
    } catch (error) {
      // A corrupted/expired cache must never leave the user with nothing:
      // fall back to whatever is stored, otherwise rethrow.
      const cached = await this.store.get<ProblemListCacheEntry>(CACHE_KEYS.problemList);
      if (cached && Array.isArray(cached.problems) && cached.problems.length > 0) {
        this.logger.warn(`Problem list refresh failed; using cached data. ${describe(error)}`);
        return cached.problems;
      }
      throw error;
    }
  }

  private async readProblemMap(): Promise<ProblemMap> {
    const map = await this.store.get<ProblemMap>(CACHE_KEYS.problemMap);
    return map && typeof map === 'object' ? map : {};
  }
}

function isFresh(fetchedAt: number, ttlMs: number): boolean {
  return typeof fetchedAt === 'number' && Date.now() - fetchedAt < ttlMs;
}

function normalizePath(filePath: string): string {
  return path.normalize(filePath);
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
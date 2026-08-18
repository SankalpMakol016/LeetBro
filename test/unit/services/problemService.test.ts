import { describe, expect, it, vi } from 'vitest';
import { ProblemService } from '../../../src/services/problemService';
import type { StateStore } from '../../../src/storage/stateStore';
import type { Problem, ProblemSummary } from '../../../src/models/problem';
import { silentLogger } from '../../../src/utils/logger';

class MemoryStateStore implements StateStore {
  private values = new Map<string, unknown>();
  async get<T>(key: string): Promise<T | undefined> {
    return this.values.get(key) as T | undefined;
  }
  async set<T>(key: string, value: T): Promise<void> {
    this.values.set(key, value);
  }
  async delete(key: string): Promise<void> {
    this.values.delete(key);
  }
}

function makeSummary(id: string, title: string): ProblemSummary {
  return {
    frontendId: id,
    title,
    slug: title.toLowerCase().replaceAll(' ', '-'),
    difficulty: 'Easy',
    paidOnly: false,
    acRate: 50,
    tags: [],
    solvedStatus: null,
    hasSolution: true,
    hasVideoSolution: false,
  };
}

function makeProblem(summary: ProblemSummary): Problem {
  return { ...summary, questionId: summary.frontendId, description: '', exampleTestcases: '', codeSnippets: [], hints: [], url: '' };
}

const PROBLEMS = [makeSummary('1', 'Two Sum'), makeSummary('2', 'Add Two Numbers')];

describe('ProblemService', () => {
  it('returns the cached list without hitting the API', async () => {
    const store = new MemoryStateStore();
    const api = { getAllProblems: vi.fn(async () => PROBLEMS), getProblemDetail: vi.fn() };
    const service = new ProblemService(api, store, silentLogger);

    await service.listProblems();
    expect(api.getAllProblems).toHaveBeenCalledTimes(1);
    await service.listProblems();
    expect(api.getAllProblems).toHaveBeenCalledTimes(1);
  });

  it('refetches when the cache is expired', async () => {
    const store = new MemoryStateStore();
    const api = { getAllProblems: vi.fn(async () => PROBLEMS), getProblemDetail: vi.fn() };
    const service = new ProblemService(api, store, silentLogger);

    await service.listProblems();
    await store.set('leetbro.problemListCache', { fetchedAt: 0, problems: PROBLEMS });
    const result = await service.listProblems();
    expect(api.getAllProblems).toHaveBeenCalledTimes(2);
    expect(result).toHaveLength(2);
  });

  it('refetches when the cache is corrupted', async () => {
    const store = new MemoryStateStore();
    await store.set('leetbro.problemListCache', { fetchedAt: Date.now(), problems: 'not-an-array' });
    const api = { getAllProblems: vi.fn(async () => PROBLEMS), getProblemDetail: vi.fn() };
    const service = new ProblemService(api, store, silentLogger);

    const result = await service.listProblems();
    expect(result).toHaveLength(2);
  });

  it('falls back to stale cache when refresh fails', async () => {
    const store = new MemoryStateStore();
    await store.set('leetbro.problemListCache', { fetchedAt: 0, problems: PROBLEMS });
    const api = {
      getAllProblems: vi.fn(async () => {
        throw new Error('network down');
      }),
      getProblemDetail: vi.fn(),
    };
    const service = new ProblemService(api, store, silentLogger);

    const result = await service.listProblems();
    expect(result).toHaveLength(2);
  });

  it('rethrows when refresh fails and no cache exists', async () => {
    const store = new MemoryStateStore();
    const api = {
      getAllProblems: vi.fn(async () => {
        throw new Error('network down');
      }),
      getProblemDetail: vi.fn(),
    };
    const service = new ProblemService(api, store, silentLogger);

    await expect(service.listProblems()).rejects.toThrow('network down');
  });

  it('caches problem details', async () => {
    const store = new MemoryStateStore();
    const detail = makeProblem(makeSummary('1', 'Two Sum'));
    const api = {
      getAllProblems: vi.fn(),
      getProblemDetail: vi.fn(async () => detail),
    };
    const service = new ProblemService(api, store, silentLogger);

    const first = await service.getProblemDetail('two-sum');
    const second = await service.getProblemDetail('two-sum');
    expect(first).toBe(detail);
    expect(second).toBe(detail);
    expect(api.getProblemDetail).toHaveBeenCalledTimes(1);
  });

  it('searches by title, number and tag', async () => {
    const store = new MemoryStateStore();
    await store.set('leetbro.problemListCache', {
      fetchedAt: Date.now(),
      problems: [
        { ...makeSummary('1', 'Two Sum'), tags: [{ name: 'Array', slug: 'array' }] },
        makeSummary('2', 'Add Two Numbers'),
      ],
    });
    const service = new ProblemService({ getAllProblems: vi.fn(), getProblemDetail: vi.fn() }, store, silentLogger);

    expect((await service.searchProblems('two sum')).map((p) => p.slug)).toEqual(['two-sum']);
    expect((await service.searchProblems('2')).map((p) => p.slug)).toEqual(['add-two-numbers']);
    expect((await service.searchProblems('array')).map((p) => p.slug)).toEqual(['two-sum']);
    expect((await service.searchProblems('')).length).toBeGreaterThan(0);
  });

  it('remembers and resolves the problem for a file', async () => {
    const store = new MemoryStateStore();
    const service = new ProblemService({ getAllProblems: vi.fn(), getProblemDetail: vi.fn() }, store, silentLogger);

    await service.rememberProblem('/ws/leetbro/1.two-sum.py', { slug: 'two-sum', frontendId: '1', langSlug: 'python3' });
    const resolved = await service.resolveProblem('/ws/leetbro/1.two-sum.py');
    expect(resolved).toEqual({ slug: 'two-sum', frontendId: '1', langSlug: 'python3' });
  });

  it('falls back to the file name convention when not remembered', async () => {
    const store = new MemoryStateStore();
    const service = new ProblemService({ getAllProblems: vi.fn(), getProblemDetail: vi.fn() }, store, silentLogger);

    const resolved = await service.resolveProblem('/ws/leetbro/42.trapping-rain-water.py');
    expect(resolved).toEqual({ frontendId: '42', slug: 'trapping-rain-water', langSlug: '' });
    expect(await service.resolveProblem('/ws/some-other-file.txt')).toBeNull();
  });
});
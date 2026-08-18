import { describe, expect, it, vi } from 'vitest';
import { LeetCodeApi } from '../../../src/leetcode/leetcodeApi';
import { HttpClient } from '../../../src/leetcode/httpClient';
import { LeetCodeParseError } from '../../../src/leetcode/errors';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeApi(fetchImpl: typeof fetch, session?: { leetcodeSession: string; csrfToken?: string }): LeetCodeApi {
  const http = new HttpClient({ baseUrl: 'https://leetcode.com', fetchImpl });
  const api = new LeetCodeApi(http);
  if (session) {
    api.setSessionProvider(() => session);
  }
  return api;
}

describe('LeetCodeApi', () => {
  describe('getUserStatus', () => {
    it('reports signed-in with username', async () => {
      const fetchImpl = vi.fn(async () =>
        jsonResponse({ data: { userStatus: { isSignedIn: true, username: 'leetbro' } } }),
      );
      const status = await makeApi(fetchImpl).getUserStatus();
      expect(status).toEqual({ isSignedIn: true, username: 'leetbro' });
    });

    it('reports signed-out', async () => {
      const fetchImpl = vi.fn(async () =>
        jsonResponse({ data: { userStatus: { isSignedIn: false, username: null } } }),
      );
      const status = await makeApi(fetchImpl).getUserStatus();
      expect(status.isSignedIn).toBe(false);
    });
  });

  describe('getProblemDetail', () => {
    it('converts raw detail into a domain Problem', async () => {
      const fetchImpl = vi.fn(async () =>
        jsonResponse({
          data: {
            question: {
              questionId: '1',
              questionFrontendId: '1',
              title: 'Two Sum',
              titleSlug: 'two-sum',
              difficulty: 'Easy',
              content: '<p>Hello</p>',
              isPaidOnly: false,
              stats: '{"totalAccepted":"23.1M","totalSubmission":"39.9M","totalAcceptedRaw":23128116,"totalSubmissionRaw":39860761,"acRate":"58.0%"}',
              codeSnippets: [{ lang: 'Python3', langSlug: 'python3', code: 'class Solution: ...' }],
              topicTags: [{ name: 'Array', id: 'x', slug: 'array' }],
              hints: ['Hint 1'],
              exampleTestcases: '[1,2]\n3',
            },
          },
        }),
      );
      const problem = await makeApi(fetchImpl).getProblemDetail('two-sum');
      expect(problem.frontendId).toBe('1');
      expect(problem.slug).toBe('two-sum');
      expect(problem.difficulty).toBe('Easy');
      expect(problem.description).toBe('<p>Hello</p>');
      expect(problem.codeSnippets).toHaveLength(1);
      expect(problem.codeSnippets[0]?.langSlug).toBe('python3');
      expect(problem.exampleTestcases).toBe('[1,2]\n3');
      expect(problem.stats?.acRate).toBe('58.0%');
      expect(problem.url).toBe('https://leetcode.com/problems/two-sum/');
    });

    it('survives malformed fields (missing stats, unknown difficulty, null content)', async () => {
      const fetchImpl = vi.fn(async () =>
        jsonResponse({
          data: {
            question: {
              questionId: '9',
              questionFrontendId: '9',
              title: 'X',
              titleSlug: 'x',
              difficulty: 'Impossible',
              content: null,
              stats: 'not json',
              codeSnippets: [{ lang: 'Go', langSlug: 'golang' }],
              topicTags: [],
              hints: null,
            },
          },
        }),
      );
      const problem = await makeApi(fetchImpl).getProblemDetail('x');
      expect(problem.description).toBe('');
      expect(problem.difficulty).toBe('Medium');
      expect(problem.stats).toBeUndefined();
      expect(problem.codeSnippets).toEqual([]);
      expect(problem.hints).toEqual([]);
    });

    it('throws a parse error when the question is missing', async () => {
      const fetchImpl = vi.fn(async () => jsonResponse({ data: { question: null } }));
      await expect(makeApi(fetchImpl).getProblemDetail('missing')).rejects.toBeInstanceOf(LeetCodeParseError);
    });
  });

  describe('getProblemList / getAllProblems', () => {
    it('filters entries without required fields', async () => {
      const fetchImpl = vi.fn(async () =>
        jsonResponse({
          data: {
            problemsetQuestionList: {
              total: 2,
              questions: [
                { frontendQuestionId: '1', title: 'A', titleSlug: 'a', difficulty: 'Easy', acRate: 50 },
                { frontendQuestionId: '2', title: 'B', titleSlug: 'b', difficulty: 'Hard', acRate: 25 },
                { title: 'Broken', acRate: 10 },
              ],
            },
          },
        }),
      );
      const page = await makeApi(fetchImpl).getProblemList(1000, 0);
      expect(page.total).toBe(2);
      expect(page.problems).toHaveLength(2);
      expect(page.problems[0]?.slug).toBe('a');
    });

    it('pages until all problems are fetched', async () => {
      const makePage = (skip: number) => ({
        data: {
          problemsetQuestionList: {
            total: 3,
            questions: [
              { frontendQuestionId: `${skip + 1}`, title: `P${skip + 1}`, titleSlug: `p${skip + 1}` },
              { frontendQuestionId: `${skip + 2}`, title: `P${skip + 2}`, titleSlug: `p${skip + 2}` },
            ],
          },
        },
      });
      const fetchImpl = vi
        .fn()
        .mockImplementationOnce(async () => jsonResponse(makePage(0)))
        .mockImplementationOnce(async () => jsonResponse(makePage(2)))
        .mockImplementationOnce(async () => jsonResponse({ data: { problemsetQuestionList: { total: 3, questions: [] } } }));
      const problems = await makeApi(fetchImpl).getAllProblems();
      expect(problems).toHaveLength(4);
    });
  });

  describe('runCode / submitCode / checkSubmission', () => {
    it('sends session cookies and returns the interpret id', async () => {
      const fetchImpl = vi.fn(async () => jsonResponse({ interpret_id: 'abc123' }));
      const api = makeApi(fetchImpl, { leetcodeSession: 'SESSION_SECRET', csrfToken: 'TOKEN' });
      const result = await api.runCode({ slug: 'two-sum', questionId: '1', lang: 'python3', code: 'x = 1' });
      expect(result.interpretId).toBe('abc123');
      const call = fetchImpl.mock.calls[0] as unknown as [string, RequestInit] | undefined;
      const headers = call?.[1]?.headers as Record<string, string> | undefined;
      expect(headers?.Cookie).toContain('LEETCODE_SESSION=SESSION_SECRET');
      expect(headers?.['x-csrftoken']).toBe('TOKEN');
    });

    it('throws a parse error when interpret_id is missing', async () => {
      const fetchImpl = vi.fn(async () => jsonResponse({}));
      const api = makeApi(fetchImpl, { leetcodeSession: 'SESSION_SECRET' });
      await expect(
        api.runCode({ slug: 'two-sum', questionId: '1', lang: 'python3', code: 'x' }),
      ).rejects.toBeInstanceOf(LeetCodeParseError);
    });

    it('throws a parse error when submission_id is missing', async () => {
      const fetchImpl = vi.fn(async () => jsonResponse({}));
      const api = makeApi(fetchImpl, { leetcodeSession: 'SESSION_SECRET' });
      await expect(
        api.submitCode({ slug: 'two-sum', questionId: '1', lang: 'python3', code: 'x' }),
      ).rejects.toBeInstanceOf(LeetCodeParseError);
    });

    it('returns the raw check payload', async () => {
      const fetchImpl = vi.fn(async () => jsonResponse({ state: 'PENDING' }));
      const api = makeApi(fetchImpl, { leetcodeSession: 'SESSION_SECRET' });
      const check = await api.checkSubmission('42');
      expect(check.state).toBe('PENDING');
    });

    it('never leaks the session cookie into error messages', async () => {
      const fetchImpl = vi.fn(async () => jsonResponse({}, 401));
      const api = makeApi(fetchImpl, { leetcodeSession: 'SUPER_SECRET_VALUE' });
      try {
        await api.checkSubmission('42');
        expect.unreachable('expected an error');
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        expect(message).not.toContain('SUPER_SECRET_VALUE');
      }
    });
  });
});
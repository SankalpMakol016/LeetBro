import { describe, expect, it, vi } from 'vitest';
import { SubmissionService } from '../../../src/services/submissionService';
import type { RawCheckResponse } from '../../../src/leetcode/apiTypes';
import { LeetCodeCancelledError, LeetCodeTimeoutError } from '../../../src/leetcode/errors';
import { silentLogger } from '../../../src/utils/logger';
import { acceptedRunCheck, compileErrorCheck, pendingCheck } from '../../fixtures/checkResponses';

function makeApi(sequence: RawCheckResponse[]) {
  return {
    runCode: vi.fn(async () => ({ interpretId: 'run-1' })),
    submitCode: vi.fn(async () => ({ submissionId: 1 })),
    checkSubmission: vi.fn(async () => {
      const next = sequence.shift();
      if (!next) {
        throw new Error('check called too many times');
      }
      return next;
    }),
  };
}

const REQUEST = { slug: 'two-sum', questionId: '1', lang: 'python3', code: 'x = 1' };

describe('SubmissionService', () => {
  it('polls until SUCCESS and returns the parsed result', async () => {
    const api = makeApi([{ ...pendingCheck }, acceptedRunCheck]);
    const service = new SubmissionService(api, silentLogger);
    const progress: string[] = [];
    const result = await service.runTests(REQUEST, { onProgress: (m) => progress.push(m) });

    expect(api.checkSubmission).toHaveBeenCalledTimes(2);
    expect(api.checkSubmission).toHaveBeenCalledWith('run-1');
    expect(result.accepted).toBe(true);
    expect(result.passedTestCases).toBe(3);
    expect(progress.length).toBeGreaterThan(0);
  });

  it('parses a compile error verdict', async () => {
    const api = makeApi([compileErrorCheck]);
    const service = new SubmissionService(api, silentLogger);
    const result = await service.submit(REQUEST);
    expect(result.accepted).toBe(false);
    expect(result.status).toBe('Compile Error');
  });

  it('honours cancellation between polls', async () => {
    const api = makeApi([{ ...pendingCheck }, { ...pendingCheck }]);
    const service = new SubmissionService(api, silentLogger);
    let cancelled = false;
    await expect(
      service.runTests(REQUEST, {
        isCancelled: () => {
          cancelled = true;
          return cancelled;
        },
      }),
    ).rejects.toBeInstanceOf(LeetCodeCancelledError);
  });

  it('times out when the judge never finishes', async () => {
    const api = makeApi([{ ...pendingCheck }, { ...pendingCheck }, { ...pendingCheck }]);
    const service = new SubmissionService(api, silentLogger);
    await expect(
      service.runTests(REQUEST, { timeoutMs: 2500 }),
    ).rejects.toBeInstanceOf(LeetCodeTimeoutError);
  });

  it('rejects unknown check states', async () => {
    const api = makeApi([{ state: 'WEIRD' }]);
    const service = new SubmissionService(api, silentLogger);
    await expect(service.runTests(REQUEST)).rejects.toThrow(/WEIRD/);
  });

  it('submits through the submit endpoint', async () => {
    const api = makeApi([{ state: 'SUCCESS', status_msg: 'Accepted', run_success: true, total_testcases: 58, passed_testcases: 58 }]);
    const service = new SubmissionService(api, silentLogger);
    const result = await service.submit(REQUEST);
    expect(api.submitCode).toHaveBeenCalledWith(REQUEST);
    expect(result.accepted).toBe(true);
    expect(result.totalTestCases).toBe(58);
  });
});
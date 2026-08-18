import { POLL_INTERVAL_MS, RUN_TIMEOUT_MS, SUBMIT_TIMEOUT_MS } from '../constants';
import type { SubmissionMode, SubmissionResult } from '../models/submission';
import type { RawCheckResponse } from '../leetcode/apiTypes';
import type { RunCodeRequest, SubmitCodeRequest } from '../leetcode/leetcodeApi';
import { LeetCodeCancelledError, LeetCodeParseError, LeetCodeTimeoutError } from '../leetcode/errors';
import { parseCheckResponse } from '../leetcode/resultParser';
import type { Logger } from '../utils/logger';

export interface SubmissionRequest {
  slug: string;
  questionId: string;
  lang: string;
  code: string;
}

export interface SubmissionOptions {
  timeoutMs?: number;
  onProgress?: (message: string) => void;
  isCancelled?: () => boolean;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs and submits solutions via LeetCode's asynchronous judge: sends the
 * code, polls the check endpoint until the verdict is ready, then converts
 * the raw response into a SubmissionResult.
 */
export class SubmissionService {
  constructor(
    private readonly api: {
      runCode(request: RunCodeRequest): Promise<{ interpretId: string }>;
      submitCode(request: SubmitCodeRequest): Promise<{ submissionId: number }>;
      checkSubmission(id: string | number): Promise<RawCheckResponse>;
    },
    private readonly logger: Logger,
  ) {}

  async runTests(request: SubmissionRequest, options: SubmissionOptions = {}): Promise<SubmissionResult> {
    const { interpretId } = await this.api.runCode(request);
    return this.pollAndParse('run', interpretId, options, RUN_TIMEOUT_MS);
  }

  async submit(request: SubmissionRequest, options: SubmissionOptions = {}): Promise<SubmissionResult> {
    const { submissionId } = await this.api.submitCode(request);
    return this.pollAndParse('submit', submissionId, options, SUBMIT_TIMEOUT_MS);
  }

  private async pollAndParse(
    mode: SubmissionMode,
    id: string | number,
    options: SubmissionOptions,
    defaultTimeoutMs: number,
  ): Promise<SubmissionResult> {
    const deadline = Date.now() + (options.timeoutMs ?? defaultTimeoutMs);
    while (true) {
      if (options.isCancelled?.()) {
        throw new LeetCodeCancelledError();
      }
      if (Date.now() > deadline) {
        throw new LeetCodeTimeoutError(
          `The judge did not respond within ${Math.round((options.timeoutMs ?? defaultTimeoutMs) / 1000)}s.`,
        );
      }

      options.onProgress?.(mode === 'run' ? 'Running tests…' : 'Submitting…');
      const check = await this.api.checkSubmission(id);

      if (check.state === 'SUCCESS') {
        const result = parseCheckResponse(check, mode);
        this.logger.debug(`${mode} result: ${result.status} (${result.passedTestCases ?? '?'}/${result.totalTestCases ?? '?'})`);
        return result;
      }
      if (check.state !== 'STARTED' && check.state !== 'PENDING') {
        throw new LeetCodeParseError(`Judge returned unknown state: ${String(check.state)}`);
      }

      await sleep(POLL_INTERVAL_MS);
    }
  }
}
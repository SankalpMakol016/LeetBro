import type {
  SubmissionMode,
  SubmissionResult,
  SubmissionStatus,
} from '../models/submission';
import type { RawCheckResponse } from './apiTypes';
import { LeetCodeParseError } from './errors';

const STATUS_MAP: Readonly<Record<string, SubmissionStatus>> = {
  accepted: 'Accepted',
  'wrong answer': 'Wrong Answer',
  'compile error': 'Compile Error',
  'runtime error': 'Runtime Error',
  'time limit exceeded': 'Time Limit Exceeded',
  'memory limit exceeded': 'Memory Limit Exceeded',
  'output limit exceeded': 'Output Limit Exceeded',
  'internal error': 'Internal Error',
};

/**
 * Converts a successful judge check response into a domain SubmissionResult.
 *
 * Must only be called when `state === 'SUCCESS'`. Defensive: unknown status
 * messages map to `Unknown` instead of crashing.
 */
export function parseCheckResponse(raw: RawCheckResponse, mode: SubmissionMode): SubmissionResult {
  if (raw.state !== 'SUCCESS') {
    throw new LeetCodeParseError(`Judge check ended in unexpected state: ${String(raw.state)}`);
  }

  const rawStatus = raw.status_msg ?? 'Unknown';
  const status = normalizeStatus(rawStatus);
  const passedTestCases = raw.passed_testcases ?? null;
  const totalTestCases = raw.total_testcases ?? null;

  if (status === 'Accepted') {
    return {
      mode,
      accepted: true,
      status,
      rawStatus,
      passedTestCases,
      totalTestCases,
      runtime: raw.status_runtime ?? raw.runtime,
      memory: raw.status_memory ?? raw.memory,
    };
  }

  return {
    mode,
    accepted: false,
    status,
    rawStatus,
    passedTestCases,
    totalTestCases,
    errorMessage: errorMessageFor(status, raw),
    lastTestCase: raw.last_testcase,
    expectedOutput: raw.expected_output,
    codeOutput: stringOrArray(raw.code_output),
  };
}

function normalizeStatus(raw: string): SubmissionStatus {
  const key = raw.trim().toLowerCase();
  return STATUS_MAP[key] ?? 'Unknown';
}

function errorMessageFor(status: SubmissionStatus, raw: RawCheckResponse): string | undefined {
  switch (status) {
    case 'Compile Error':
      return raw.full_compile_error ?? raw.compile_error;
    case 'Runtime Error':
      return raw.full_runtime_error ?? raw.runtime_error;
    default:
      return undefined;
  }
}

function stringOrArray(value: string | string[] | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  return Array.isArray(value) ? value.join('\n') : value;
}
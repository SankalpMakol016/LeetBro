import { describe, expect, it } from 'vitest';
import { parseCheckResponse } from '../../../src/leetcode/resultParser';
import { LeetCodeParseError } from '../../../src/leetcode/errors';
import {
  acceptedRunCheck,
  acceptedSubmitCheck,
  compileErrorCheck,
  pendingCheck,
  runtimeErrorCheck,
  timeLimitCheck,
  unknownStatusCheck,
  wrongAnswerCheck,
} from '../../fixtures/checkResponses';

describe('parseCheckResponse', () => {
  it('parses an accepted run result', () => {
    const result = parseCheckResponse(acceptedRunCheck, 'run');
    expect(result.accepted).toBe(true);
    expect(result.mode).toBe('run');
    expect(result.status).toBe('Accepted');
    expect(result.passedTestCases).toBe(3);
    expect(result.totalTestCases).toBe(3);
    if (result.accepted) {
      expect(result.runtime).toBe('45 ms');
      expect(result.memory).toBe('16.2 MB');
    }
  });

  it('parses an accepted submit result', () => {
    const result = parseCheckResponse(acceptedSubmitCheck, 'submit');
    if (result.accepted) {
      expect(result.runtime).toBe('57 ms');
      expect(result.memory).toBe('14.1 MB');
    }
  });

  it('parses a wrong answer result with expected and actual output', () => {
    const result = parseCheckResponse(wrongAnswerCheck, 'run');
    expect(result.accepted).toBe(false);
    expect(result.status).toBe('Wrong Answer');
    expect(result.passedTestCases).toBe(4);
    expect(result.totalTestCases).toBe(5);
    if (!result.accepted) {
      expect(result.expectedOutput).toBe('1');
      expect(result.codeOutput).toBe('0');
      expect(result.lastTestCase).toBe('[1,2,3]\n6');
    }
  });

  it('parses a compile error with the full message', () => {
    const result = parseCheckResponse(compileErrorCheck, 'submit');
    expect(result.accepted).toBe(false);
    expect(result.status).toBe('Compile Error');
    if (!result.accepted) {
      expect(result.errorMessage).toContain('SyntaxError');
    }
  });

  it('parses a runtime error', () => {
    const result = parseCheckResponse(runtimeErrorCheck, 'run');
    expect(result.status).toBe('Runtime Error');
    if (!result.accepted) {
      expect(result.errorMessage).toContain('IndexError');
      expect(result.lastTestCase).toBe('[1]\n2');
    }
  });

  it('parses time limit exceeded', () => {
    const result = parseCheckResponse(timeLimitCheck, 'submit');
    expect(result.status).toBe('Time Limit Exceeded');
    expect(result.accepted).toBe(false);
  });

  it('maps unknown statuses to Unknown instead of crashing', () => {
    const result = parseCheckResponse(unknownStatusCheck, 'run');
    expect(result.status).toBe('Unknown');
    expect(result.rawStatus).toBe('Some New Verdict LeetCode Added');
  });

  it('rejects non-SUCCESS states', () => {
    expect(() => parseCheckResponse(pendingCheck, 'run')).toThrow(LeetCodeParseError);
  });
});
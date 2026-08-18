import type { RawCheckResponse } from '../../src/leetcode/apiTypes';

export const acceptedRunCheck: RawCheckResponse = {
  state: 'SUCCESS',
  status_msg: 'Accepted',
  run_success: true,
  total_testcases: 3,
  passed_testcases: 3,
  status_runtime: '45 ms',
  status_memory: '16.2 MB',
};

export const acceptedSubmitCheck: RawCheckResponse = {
  state: 'SUCCESS',
  status_msg: 'Accepted',
  run_success: true,
  total_testcases: 58,
  passed_testcases: 58,
  runtime: '57 ms',
  memory: '14.1 MB',
};

export const wrongAnswerCheck: RawCheckResponse = {
  state: 'SUCCESS',
  status_msg: 'Wrong Answer',
  run_success: false,
  total_testcases: 5,
  passed_testcases: 4,
  last_testcase: '[1,2,3]\n6',
  expected_output: '1',
  code_output: '0',
  compare_result: '11110',
};

export const compileErrorCheck: RawCheckResponse = {
  state: 'SUCCESS',
  status_msg: 'Compile Error',
  run_success: false,
  compile_error: 'Line 3: SyntaxError: unexpected token',
  full_compile_error: 'Compile Error: Line 3: SyntaxError: unexpected token\n',
  total_testcases: 0,
  passed_testcases: 0,
};

export const runtimeErrorCheck: RawCheckResponse = {
  state: 'SUCCESS',
  status_msg: 'Runtime Error',
  run_success: false,
  runtime_error: 'IndexError: list index out of range',
  full_runtime_error: 'IndexError: list index out of range\n  at line 7',
  last_testcase: '[1]\n2',
  total_testcases: 1,
  passed_testcases: 0,
};

export const timeLimitCheck: RawCheckResponse = {
  state: 'SUCCESS',
  status_msg: 'Time Limit Exceeded',
  run_success: false,
  last_testcase: '[99999, 99998, …]',
  total_testcases: 5,
  passed_testcases: 4,
};

export const unknownStatusCheck: RawCheckResponse = {
  state: 'SUCCESS',
  status_msg: 'Some New Verdict LeetCode Added',
  run_success: false,
  total_testcases: 1,
  passed_testcases: 0,
};

export const pendingCheck: RawCheckResponse = {
  state: 'PENDING',
};

export const startedCheck: RawCheckResponse = {
  state: 'STARTED',
};
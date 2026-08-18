export type SubmissionMode = 'run' | 'submit';

export type SubmissionStatus =
  | 'Accepted'
  | 'Wrong Answer'
  | 'Compile Error'
  | 'Runtime Error'
  | 'Time Limit Exceeded'
  | 'Memory Limit Exceeded'
  | 'Output Limit Exceeded'
  | 'Internal Error'
  | 'Unknown';

/** Intermediate state of a judge request while polling. */
export type CheckState = 'PENDING' | 'STARTED' | 'SUCCESS';

interface BaseSubmissionResult {
  mode: SubmissionMode;
  accepted: boolean;
  status: SubmissionStatus;
  /** Original status message returned by LeetCode, kept for debugging. */
  rawStatus: string;
  passedTestCases: number | null;
  totalTestCases: number | null;
}

export interface AcceptedSubmissionResult extends BaseSubmissionResult {
  accepted: true;
  runtime?: string;
  memory?: string;
}

export interface RejectedSubmissionResult extends BaseSubmissionResult {
  accepted: false;
  errorMessage?: string;
  lastTestCase?: string;
  expectedOutput?: string;
  codeOutput?: string;
}

export type SubmissionResult = AcceptedSubmissionResult | RejectedSubmissionResult;
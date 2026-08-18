export const EXTENSION_ID = 'leetbro';

export const PROBLEMS_VIEW_ID = 'leetbro.problems';

export const OUTPUT_CHANNEL_NAME = 'LeetBro';

export const DEFAULT_SOLUTION_FOLDER = 'leetbro';

export const LEETCODE_BASE_URL = 'https://leetcode.com';

export const API_PATHS = {
  graphql: '/graphql',
  interpret: (slug: string): string => `/problems/${slug}/interpret_solution/`,
  submit: (slug: string): string => `/problems/${slug}/submit/`,
  check: (id: string | number): string => `/submissions/detail/${id}/check/`,
};

export const POLL_INTERVAL_MS = 1000;
export const RUN_TIMEOUT_MS = 60_000;
export const SUBMIT_TIMEOUT_MS = 120_000;
export const HTTP_TIMEOUT_MS = 30_000;

export const PROBLEM_LIST_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const PROBLEM_DETAIL_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const PROBLEM_LIST_PAGE_SIZE = 1000;
export const PROBLEM_LIST_MAX_PAGES = 5;

export const CACHE_KEYS = {
  problemList: 'leetbro.problemListCache',
  problemDetailPrefix: 'leetbro.problemDetail.',
  problemMap: 'leetbro.problemMap',
} as const;

export const COMMANDS = {
  signIn: 'leetbro.signIn',
  signOut: 'leetbro.signOut',
  pickProblem: 'leetbro.pickProblem',
  refreshProblems: 'leetbro.refreshProblems',
  runTests: 'leetbro.runTests',
  submitSolution: 'leetbro.submitSolution',
  openDescription: 'leetbro.openDescription',
  openProblem: 'leetbro.openProblem',
} as const;
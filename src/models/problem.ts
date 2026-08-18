export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface ProblemTag {
  name: string;
  slug: string;
}

export interface CodeSnippet {
  lang: string;
  langSlug: string;
  code: string;
}

export interface ProblemStats {
  totalAccepted: string;
  totalSubmission: string;
  totalAcceptedRaw: number;
  totalSubmissionRaw: number;
  acRate: string;
}

/** Lightweight problem entry used for listing/searching. */
export interface ProblemSummary {
  frontendId: string;
  title: string;
  slug: string;
  difficulty: Difficulty;
  paidOnly: boolean;
  acRate: number;
  tags: ProblemTag[];
  solvedStatus: 'ac' | 'notac' | null;
  hasSolution: boolean;
  hasVideoSolution: boolean;
}

/** Full problem including description, templates and examples. */
export interface Problem extends ProblemSummary {
  questionId: string;
  description: string;
  /** Raw example test cases as provided by LeetCode (may be multi-line). */
  exampleTestcases: string;
  stats?: ProblemStats;
  codeSnippets: CodeSnippet[];
  hints: string[];
  url: string;
}
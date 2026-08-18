import type { Problem, ProblemStats, ProblemSummary } from '../models/problem';
import type { Difficulty } from '../models/problem';
import { LEETCODE_BASE_URL } from '../constants';
import type {
  RawCheckResponse,
  RawCodeSnippet,
  RawInterpretResponse,
  RawQuestionDetail,
  RawQuestionListData,
  RawQuestionSummary,
  RawSubmitResponse,
  RawUserStatus,
} from './apiTypes';
import { LeetCodeParseError } from './errors';
import { graphqlRequest } from './graphql';
import type { HttpClient } from './httpClient';
import { parseJson } from './httpClient';
import {
  PROBLEMSET_QUESTION_LIST_QUERY,
  QUESTION_DETAIL_QUERY,
  USER_STATUS_QUERY,
  type ProblemListVariables,
  type QuestionDetailVariables,
} from './queries';

/** Session credentials. Never logged, never stored outside SecretStorage. */
export interface LeetCodeSession {
  /** Value of the `LEETCODE_SESSION` cookie. */
  leetcodeSession: string;
  /** Value of the `csrftoken` cookie, when available. */
  csrfToken?: string;
}

export interface UserStatus {
  isSignedIn: boolean;
  username: string | null;
}

export interface ProblemListPage {
  total: number;
  problems: ProblemSummary[];
}

export interface RunCodeRequest {
  slug: string;
  questionId: string;
  lang: string;
  code: string;
}

export type SubmitCodeRequest = RunCodeRequest;

export interface CheckResult {
  /** Raw check payload; parse with parseCheckResponse once state is SUCCESS. */
  raw: RawCheckResponse;
}

function parseStats(statsJson: string | undefined): ProblemStats | undefined {
  if (!statsJson) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(statsJson) as Partial<ProblemStats>;
    return {
      totalAccepted: String(parsed.totalAccepted ?? ''),
      totalSubmission: String(parsed.totalSubmission ?? ''),
      totalAcceptedRaw: Number(parsed.totalAcceptedRaw ?? 0),
      totalSubmissionRaw: Number(parsed.totalSubmissionRaw ?? 0),
      acRate: String(parsed.acRate ?? ''),
    };
  } catch {
    return undefined;
  }
}

function normalizeDifficulty(raw: string | undefined): Difficulty {
  if (raw === 'Easy' || raw === 'Medium' || raw === 'Hard') {
    return raw;
  }
  // Unknown values fall back to Medium rather than crashing. This is a
  // deliberate, logged-in-the-caller choice: a changed enum on LeetCode's
  // side must never take down the extension.
  return 'Medium';
}

function convertSummary(raw: RawQuestionSummary): ProblemSummary | null {
  if (!raw.frontendQuestionId || !raw.titleSlug) {
    return null;
  }
  return {
    frontendId: raw.frontendQuestionId,
    title: raw.title ?? raw.titleSlug,
    slug: raw.titleSlug,
    difficulty: normalizeDifficulty(raw.difficulty),
    paidOnly: raw.paidOnly ?? false,
    acRate: typeof raw.acRate === 'number' ? raw.acRate : 0,
    tags: (raw.topicTags ?? [])
      .filter((t) => t.name && t.slug)
      .map((t) => ({ name: t.name as string, slug: t.slug as string })),
    solvedStatus: raw.status === 'ac' || raw.status === 'notac' ? raw.status : null,
    hasSolution: raw.hasSolution ?? false,
    hasVideoSolution: raw.hasVideoSolution ?? false,
  };
}

function convertDetail(raw: RawQuestionDetail): Problem {
  const summary = convertSummary({
    frontendQuestionId: raw.questionFrontendId,
    title: raw.title,
    titleSlug: raw.titleSlug,
    difficulty: raw.difficulty,
    paidOnly: raw.isPaidOnly,
    topicTags: raw.topicTags,
    status: null,
  });

  if (!summary) {
    throw new LeetCodeParseError('Problem detail is missing required fields (frontend id or slug).');
  }

  return {
    ...summary,
    questionId: raw.questionId ?? '',
    description: raw.content ?? '',
    exampleTestcases: raw.exampleTestcases ?? '',
    stats: parseStats(raw.stats),
    codeSnippets: (raw.codeSnippets ?? [])
      .filter((s): s is RawCodeSnippet => Boolean(s.langSlug && s.code))
      .map((s) => ({ lang: s.lang as string, langSlug: s.langSlug as string, code: s.code as string })),
    hints: raw.hints ?? [],
    url: `${LEETCODE_BASE_URL}/problems/${summary.slug}/`,
  };
}

/**
 * The LeetCode integration layer.
 *
 * This class owns every interaction with LeetCode's unofficial API and is the
 * only place that knows the exact queries/endpoints. If LeetCode changes its
 * platform, fixes are isolated here.
 */
export class LeetCodeApi {
  private sessionProvider: () => LeetCodeSession | null = () => null;

  constructor(private readonly http: HttpClient) {}

  setSessionProvider(provider: () => LeetCodeSession | null): void {
    this.sessionProvider = provider;
  }

  async getUserStatus(session?: LeetCodeSession): Promise<UserStatus> {
    const effectiveSession = session ?? this.sessionProvider();
    const headers = effectiveSession ? sessionHeaders(effectiveSession) : undefined;
    const data = await graphqlRequest<{ userStatus?: RawUserStatus }>(
      this.http,
      USER_STATUS_QUERY,
      undefined,
      headers ? { headers } : undefined,
    );
    const status = data?.userStatus;
    if (!status) {
      throw new LeetCodeParseError('User status response is missing userStatus.');
    }
    return {
      isSignedIn: status.isSignedIn === true,
      username: status.username ?? null,
    };
  }

  async getProblemList(limit: number, skip: number): Promise<ProblemListPage> {
    const variables: ProblemListVariables = {
      categorySlug: '',
      limit,
      skip,
      filters: {},
    };
    const data = await graphqlRequest<RawQuestionListData & { problemsetQuestionList?: RawQuestionListData }>(
      this.http,
      PROBLEMSET_QUESTION_LIST_QUERY,
      variables,
    );
    const list = data.problemsetQuestionList ?? data;
    const questions = list.questions ?? [];
    return {
      total: list.total ?? questions.length,
      problems: questions
        .map(convertSummary)
        .filter((p): p is ProblemSummary => p !== null),
    };
  }

  /** Fetches every problem by paging through the problem list. */
  async getAllProblems(): Promise<ProblemSummary[]> {
    const problems: ProblemSummary[] = [];
    let skip = 0;
    const pageSize = 1000;
    const maxPages = 5;
    for (let page = 0; page < maxPages; page += 1) {
      const result = await this.getProblemList(pageSize, skip);
      problems.push(...result.problems);
      skip += result.problems.length;
      if (skip >= result.total || result.problems.length === 0) {
        break;
      }
    }
    return problems;
  }

  async getProblemDetail(slug: string): Promise<Problem> {
    const variables: QuestionDetailVariables = { titleSlug: slug };
    const data = await graphqlRequest<{ question?: RawQuestionDetail | null }>(
      this.http,
      QUESTION_DETAIL_QUERY,
      variables,
    );
    const question = data?.question;
    if (!question) {
      throw new LeetCodeParseError(`Problem detail not found for slug "${slug}".`);
    }
    return convertDetail(question);
  }

  async runCode(request: RunCodeRequest): Promise<{ interpretId: string }> {
    const body = {
      lang: request.lang,
      question_id: request.questionId,
      typed_code: request.code,
    };
    const response = await this.http.request(`/problems/${request.slug}/interpret_solution/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Referer: `${LEETCODE_BASE_URL}/problems/${request.slug}/`, ...sessionHeaders(this.requireSession()) },
      body: JSON.stringify(body),
    });
    const json = parseJson(response.body) as RawInterpretResponse;
    if (!json.interpret_id) {
      throw new LeetCodeParseError('Run response is missing interpret_id.');
    }
    return { interpretId: json.interpret_id };
  }

  async submitCode(request: SubmitCodeRequest): Promise<{ submissionId: number }> {
    const body = {
      lang: request.lang,
      question_id: request.questionId,
      typed_code: request.code,
    };
    const response = await this.http.request(`/problems/${request.slug}/submit/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Referer: `${LEETCODE_BASE_URL}/problems/${request.slug}/`, ...sessionHeaders(this.requireSession()) },
      body: JSON.stringify(body),
    });
    const json = parseJson(response.body) as RawSubmitResponse;
    if (typeof json.submission_id !== 'number') {
      throw new LeetCodeParseError('Submit response is missing submission_id.');
    }
    return { submissionId: json.submission_id };
  }

  async checkSubmission(id: string | number): Promise<RawCheckResponse> {
    const response = await this.http.request(`/submissions/detail/${id}/check/`, {
      headers: sessionHeaders(this.requireSession()),
    });
    const json = parseJson(response.body) as RawCheckResponse;
    if (typeof json.state !== 'string') {
      throw new LeetCodeParseError('Check response is missing state.');
    }
    return json;
  }

  private requireSession(): LeetCodeSession {
    const session = this.sessionProvider();
    if (!session || !session.leetcodeSession) {
      throw new LeetCodeParseError('No LeetCode session available. Please sign in first.');
    }
    return session;
  }
}

function sessionHeaders(session: LeetCodeSession): Record<string, string> {
  const headers: Record<string, string> = {
    Cookie: `LEETCODE_SESSION=${session.leetcodeSession}${session.csrfToken ? `; csrftoken=${session.csrfToken}` : ''}`,
  };
  if (session.csrfToken) {
    headers['x-csrftoken'] = session.csrfToken;
  }
  return headers;
}
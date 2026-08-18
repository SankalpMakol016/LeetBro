/**
 * Raw response shapes from LeetCode's unofficial GraphQL/REST endpoints.
 *
 * Every field is optional because LeetCode changes its responses without
 * notice. Parsing must be defensive: the conversion layer never crashes on a
 * missing or differently-typed field, it just drops it.
 */

export interface RawTopicTag {
  name?: string;
  id?: string;
  slug?: string;
}

export interface RawCodeSnippet {
  lang?: string;
  langSlug?: string;
  code?: string;
}

export interface RawQuestionSummary {
  acRate?: number;
  difficulty?: string;
  frontendQuestionId?: string;
  isFavor?: boolean;
  paidOnly?: boolean;
  status?: string | null;
  title?: string;
  titleSlug?: string;
  topicTags?: RawTopicTag[];
  hasSolution?: boolean;
  hasVideoSolution?: boolean;
}

export interface RawQuestionListData {
  total?: number;
  questions?: RawQuestionSummary[];
}

export interface RawQuestionListResponse {
  data?: {
    problemsetQuestionList?: RawQuestionListData;
  };
}

export interface RawQuestionDetail {
  questionId?: string;
  questionFrontendId?: string;
  title?: string;
  titleSlug?: string;
  difficulty?: string;
  content?: string | null;
  isPaidOnly?: boolean;
  stats?: string;
  codeSnippets?: RawCodeSnippet[];
  topicTags?: RawTopicTag[];
  hints?: string[];
  exampleTestcases?: string | null;
}

export interface RawQuestionDetailResponse {
  data?: {
    question?: RawQuestionDetail | null;
  };
}

export interface RawUserStatus {
  isSignedIn?: boolean;
  username?: string | null;
}

export interface RawUserStatusResponse {
  data?: {
    userStatus?: RawUserStatus;
  };
}

export interface RawInterpretResponse {
  interpret_id?: string | null;
}

export interface RawSubmitResponse {
  submission_id?: number | null;
}

export interface RawCheckResponse {
  state?: string;
  status_msg?: string;
  run_success?: boolean;
  runtime?: string;
  memory?: string;
  status_runtime?: string;
  status_memory?: string;
  total_testcases?: number;
  passed_testcases?: number;
  code_output?: string | string[];
  expected_output?: string;
  compile_error?: string;
  full_compile_error?: string;
  runtime_error?: string;
  full_runtime_error?: string;
  last_testcase?: string;
  compare_result?: string;
}

export interface RawGraphQLErrorResponse {
  errors?: Array<{ message?: string }>;
}
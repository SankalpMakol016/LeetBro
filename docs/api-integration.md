# LeetCode API Integration

> LeetCode does **not** provide an official public API for the functionality
> this extension needs. Everything documented here is based on LeetCode's
> public web application behavior, as observed by this project and the wider
> open-source community. **These interfaces are unofficial and can change or
> disappear without notice.**

All API knowledge is confined to `src/leetcode/`. If something breaks after a
LeetCode change, the fix should be entirely within that directory.

## Endpoints in use

Base URL: `https://leetcode.com`

### GraphQL — `POST /graphql` (content-type: `application/json`)

| Query | Purpose | Auth required |
| --- | --- | --- |
| `problemsetQuestionList` | Paginated problem list (acRate, difficulty, id, tags, …) | No |
| `questionData` | Full problem: description HTML, code templates, hints, example test cases, stats | No |
| `userStatus` | `isSignedIn` + `username` | Yes (verifies cookies) |

Status: **verified live** against leetcode.com during development.

Request example:

```json
{
  "query": "query questionData($titleSlug: String!) { question(titleSlug: $titleSlug) { questionId titleSlug content codeSnippets { langSlug code } } }",
  "variables": { "titleSlug": "two-sum" }
}
```

Response: `{ "data": { … } }`; errors arrive as `{ "errors": [{ "message": … }] }`.

### Judge (asynchronous REST + polling)

1. **Run**: `POST /problems/{titleSlug}/interpret_solution/`
   body: `{ "lang", "question_id", "typed_code" }`
   → `{ "interpret_id" }`
2. **Submit**: `POST /problems/{titleSlug}/submit/`
   body: `{ "lang", "question_id", "typed_code" }`
   → `{ "submission_id" }`
3. **Poll**: `GET /submissions/detail/{id}/check/` (both run and submit)

   Polling states: `"PENDING"` → `"STARTED"` → `"SUCCESS"`. Verdict fields on
   SUCCESS include `status_msg` (`Accepted`, `Wrong Answer`, `Compile Error`,
   `Runtime Error`, `Time Limit Exceeded`, `Memory Limit Exceeded`, …),
   `run_success`, `passed_testcases`, `total_testcases`, `status_runtime`,
   `status_memory`, `compile_error`, `runtime_error`, `last_testcase`,
   `expected_output`, `code_output`.

Status: pattern is **community-verified** and used by long-standing projects
(vscode-leetcode, LeetCode-Query). It was **not** exercised end-to-end against
a real account during development, because these endpoints sit behind
Cloudflare and require a valid session cookie. The behavior is isolated
behind `LeetCodeApi` + `parseCheckResponse` so corrections are localized.

### Cloudflare

Unauthenticated or suspicious requests can be answered with an HTML
challenge page (HTTP 200!). The HTTP client detects `text/html` responses and
raises a dedicated `LeetCodeCloudflareError` with a clear user message.

## Authentication headers

Requests carry:

- `Cookie: LEETCODE_SESSION=…; csrftoken=…` (when signed in)
- `x-csrftoken: …` (when a CSRF token was provided)
- Browser-like `User-Agent` and `Referer` headers

Session material is supplied at runtime from SecretStorage — never from
configuration, code or git.

## Defensive parsing

Raw response types (`src/leetcode/apiTypes.ts`) have **every field optional**.
The conversion layer:

- drops list entries missing required fields (`frontendQuestionId`,
  `titleSlug`) instead of crashing;
- falls back to `'Medium'` for unknown difficulties (logged by callers);
- tolerates `null` content, missing stats, empty snippets and unknown verdict
  strings (mapped to `Unknown`);
- throws typed `LeetCodeParseError`s (never raw `TypeError`s) when a response
  is structurally unusable.

## Rate limiting & failures

- HTTP 429 → `LeetCodeRateLimitError` with a user message.
- 401/403 → `LeetCodeAuthError` ("sign in again").
- 5xx/other → `LeetCodeApiError` (HTTP status + body snippet).
- Timeouts: 30 s default per request, 60 s for run polling, 120 s for submit
  polling; user cancellation is honored between polls.
- The problem list and problem details are cached for 24 h; polling results
  are never cached.

## Maintenance risks

1. **Schema drift** — GraphQL fields can be renamed/removed. Mitigation:
   optional fields + typed conversion + `ParseError`s instead of crashes.
2. **Endpoint changes** — run/submit/check paths could change. Mitigation:
   all paths live in `src/constants.ts` + `src/leetcode/leetcodeApi.ts`.
3. **Cloudflare escalation** — stronger bot protection would break
   submissions. Mitigation: clear error surface, isolated code, documented
   limitation.
4. **Terms of service** — using unofficial interfaces may conflict with
   LeetCode's terms. This is a known, documented risk of every LeetCode tool;
   see the README disclaimer.
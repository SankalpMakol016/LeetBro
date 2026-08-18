# Architecture

LeetBro is a layered VS Code extension. The guiding rule:

> **The LeetCode layer must not import `vscode`.**

That single rule makes the API layer independently testable, keeps UI logic
out of business logic, and confines platform changes to one directory.

## Layers

```
┌──────────────────────────────────────────────────────┐
│ Layer 1 — VS Code UI                                 │
│ src/extension.ts (composition root)                  │
│ src/commands/   thin command handlers                │
│ src/ui/         tree view, webviews, status bar      │
├──────────────────────────────────────────────────────┤
│ Layer 2 — Application services (no UI)               │
│ src/services/   auth, problems, submissions,         │
│                 templates                            │
│ src/storage/    SecretStorage + workspaceState       │
│                 adapters (interfaces, injectable)    │
├──────────────────────────────────────────────────────┤
│ Layer 3 — LeetCode API (no vscode, no services)      │
│ src/leetcode/   http client, GraphQL, queries,       │
│                 response types, result parsing,      │
│                 error taxonomy                       │
├──────────────────────────────────────────────────────┤
│ Shared                                          │
│ src/models/     domain types (Problem, Submission)   │
│ src/utils/      logger, errors, language, format     │
│ src/constants.ts                                     │
└──────────────────────────────────────────────────────┘
```

### Layer 1 — VS Code

- `extension.ts` is the composition root: it constructs every object with
  plain constructor injection and registers commands/views/status bar. No
  logic lives here.
- `commands/` translate user intent into service calls and map errors to
  notifications. Handlers are wrapped by `guard()` which shows the
  user-friendly message and logs the technical detail.
- `ui/` renders everything: the problems tree (`problemExplorer.ts`), the
  description panel (`descriptionView.ts`), the result panel (`resultView.ts`)
  and the status bar item (`statusBar.ts`).

### Layer 2 — Services

Services orchestrate; they contain no UI code and no vscode imports (except
the storage adapters, which are thin wrappers).

| Service | Responsibility |
| --- | --- |
| `AuthService` | Owns the session: verify, persist (via injected `SessionStore`), expose, sign out. Emits change events. |
| `ProblemService` | Fetch + cache problem list/details; search; remember/resolve problem↔file mappings. |
| `TemplateService` | Pure file naming, template lookup and language resolution. |
| `SubmissionService` | Run/submit + poll loop, cancellation and timeouts, result parsing. |

Storage is behind small interfaces (`SessionStore`, `StateStore`) so services
are testable with in-memory implementations.

### Layer 3 — LeetCode API

Everything that knows LeetCode's exact endpoints lives here:

- `httpClient.ts` — fetch wrapper with timeouts and error classification
  (network, timeout, auth, rate limit, Cloudflare challenge, HTTP status).
- `graphql.ts` — GraphQL transport: unwraps `data`, converts GraphQL errors.
- `queries.ts` — the GraphQL query strings and variable types.
- `apiTypes.ts` — **raw** response shapes; every field optional.
- `resultParser.ts` — judge verdict → domain `SubmissionResult`.
- `leetcodeApi.ts` — the public surface: `getUserStatus`, `getProblemList`,
  `getAllProblems`, `getProblemDetail`, `runCode`, `submitCode`,
  `checkSubmission`. Converts raw responses into `src/models/` domain types.

If LeetCode changes its API, fixes belong here.

## Error handling

Three error families, all carrying a `code` and a user-safe `userMessage`:

1. `LeetCodeError` subclasses (`src/leetcode/errors.ts`) — platform errors
   with tailored messages ("Your LeetCode session is invalid…", "LeetCode is
   rate limiting requests…").
2. `LeetBroError` (`src/utils/errors.ts`) — application errors
   ("Open a workspace folder first…").
3. Anything else — handled by `describeError()` in the command layer.

Users see the `userMessage`; technical details (never credentials) go to the
**LeetBro** output channel via `Logger`.

## State & secrets

- **Secrets** (session cookie, CSRF token) → VS Code `SecretStorage` via
  `SecretSessionStore`. Never logged, never in settings/workspace.
- **Non-sensitive state** (caches, problem↔file map) → `workspaceState`
  via `WorkspaceStateStore`.

## Testing

- **Unit tests** (`test/unit/`) target layers 2–3 and utils with injected
  fakes; no vscode, no network. Network is mocked at the `fetch` level.
- **Integration tests** (`test/integration/`) launch a real VS Code instance
  with `@vscode/test-electron` and verify activation + command registration.
  The extension skips network calls when `LEETBRO_TEST_DISABLE_NETWORK=1`
  (see `extension.ts`).

## Data flow examples

See the README section "Architecture" → the flows are:

- **Open problem**: command → `ProblemService.getProblemDetail` → API layer →
  GraphQL → parse → `Problem` → `TemplateService` builds the path →
  description webview + editor.
- **Run tests**: command → resolve problem from file → `AuthService` check →
  `SubmissionService.runTests` → `runCode` → poll `checkSubmission` →
  `parseCheckResponse` → `SubmissionResult` → result webview + notification.
- **Submit**: identical flow through `submitCode`.
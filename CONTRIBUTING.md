# Contributing to LeetBro

Thanks for considering a contribution! This project aims to stay small,
modular and easy to understand. Please read this before opening issues or PRs.

## Code of conduct

Be respectful and constructive. Harassment, trolling and personal attacks are
not welcome.

## Reporting bugs

Before opening an issue:

1. Check the [Known limitations](README.md#known-limitations) — some behavior
   is a consequence of LeetCode's unofficial API.
2. Search existing issues.

In the report, include:

- VS Code version (`Help → About`) and OS
- LeetBro version
- Steps to reproduce
- The relevant output from the **LeetBro** output channel
  (View → Output → LeetBro). **Do not paste session cookies or any account
  credentials** — sanitize logs first.

## Feature requests

Explain the problem you want to solve and a suggested UX. Small, focused
features are more likely to be accepted. See the issue template.

## Development setup

See the [Development](README.md#development) section of the README.

Checks before opening a PR:

```bash
npm test                 # typecheck + lint + unit tests
npm run test:integration # extension-level tests in a real VS Code instance
npm run package          # build + package the .vsix
```

## Architecture rules

- **The LeetCode layer (`src/leetcode/`) must not import `vscode`.** It is
  independently testable; keep it that way.
- Keep modules small and focused; no giant files or classes.
- Strong TypeScript typing; avoid `any`.
- No new runtime dependencies unless Node.js/VS Code cannot do the job.
- Every user-facing error must be understandable; technical details go to the
  output channel only.
- Never log, store or commit session cookies or credentials.
- Preserve user code: solution files are never overwritten.

## Testing

- Unit tests for all parsing/error/caching logic go in `test/unit/`.
- Integration tests go in `test/integration/suite/`.
- Tests must never depend on a real LeetCode account or network access.

## Commit messages

Practical and descriptive, e.g.:

```
feat: add problem search to quick picker
fix: handle malformed check responses without crashing
test: cover result parsing for all verdict types
```

## Branch strategy

`main` is the default branch. Work on short feature branches
(`feat/…`, `fix/…`) and open a pull request. That's it — no heavy workflows.

## Release process

Maintainers only. Releases are cut by tagging a version; see
`.github/workflows/release.yml`. Publishing to the VS Code Marketplace is a
manual, intentional step that requires a publisher token (never committed).
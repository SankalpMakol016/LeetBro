# Changelog

All notable changes to LeetBro are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project
uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Project foundation: TypeScript + esbuild build, Vitest unit tests,
  @vscode/test-electron integration tests, ESLint, GitHub Actions CI.
- Secure sign-in using the LEETCODE_SESSION cookie stored in VS Code
  SecretStorage; sign-out deletes it.
- LeetCode API layer (GraphQL + REST, fully isolated from VS Code):
  problem list, problem details, user status, run (interpret), submit and
  check-polling with typed, defensive parsing.
- Problem explorer view with difficulty colors and refresh action.
- "Open Problem…" search (title, number, tag) from the command palette.
- Problem description webview with strict CSP, tags, acceptance rate, hints
  and safe external links.
- Solution files with official code templates for Python, C, C++, Java, C#,
  JavaScript, TypeScript, Go, Rust and Kotlin; existing files are never
  overwritten; problem↔file mapping is remembered.
- Run tests workflow (example test cases) and submit workflow with progress,
  cancellation and timeouts.
- Result webview with verdicts: accepted, wrong answer, compile error,
  runtime error, time/memory limit exceeded, output limit exceeded.
- Status bar integration showing sign-in state with one-click sign in/out.
- Caching for problem list and details (24 h, safe fallback on corrupted
  cache).
- Documentation: README, architecture, authentication, API integration,
  contributing, security.
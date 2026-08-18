# Security Policy

LeetBro stores a LeetCode **session cookie** for you. This document explains
how that data is handled and how to report security problems.

## Security posture

- **The session cookie never leaves the machine.** It is sent only to
  `https://leetcode.com` in HTTP request headers, as any browser session would.
- **Storage.** The cookie is stored via VS Code
  [SecretStorage](https://code.visualstudio.com/api/references/vscode-api#SecretStorage)
  (OS-level secure storage), never in settings, workspace files, logs or git.
- **No logging of secrets.** Log lines, error messages and notifications never
  contain the cookie value or CSRF token. See the test
  `never leaks the session cookie into error messages` in
  `test/unit/leetcode/leetcodeApi.test.ts`.
- **Webviews.** Problem descriptions are rendered with a strict Content
  Security Policy (`script-src 'none'` except a nonce-gated link handler, no
  frames/forms, https-only images). Webview messages are validated before any
  action is taken.
- **No code execution.** LeetBro never executes user code or runs shell
  commands; it sends the code text to LeetCode's judge, like the website does.
- **No telemetry.** LeetBro collects nothing.
- **Dependencies.** There are no runtime dependencies; everything is built on
  Node.js/VS Code built-ins. Dev-only dependencies are pinned by
  `package-lock.json` and checked on CI.

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Email the maintainers privately (addresses are listed on the GitHub
organization page) or, if you prefer, open a GitHub Security Advisory draft.
Include:

- A description of the issue and its impact
- Steps to reproduce
- Whether any credential material was involved (and that you have rotated it)

You should receive a response within 7 days.

## Responsible disclosure

We will acknowledge the report, fix it in a private branch, and publish a
release with a description of the vulnerability once fixed. Please allow time
for the fix to ship before public disclosure.
# Authentication

LeetBro authenticates to LeetCode with your **session cookie**. This is the
same cookie your browser holds after logging in to leetcode.com. It is the
only practical mechanism: LeetCode offers no official API or OAuth flow, and
username/password login would be brittle and risky to implement ourselves.

## How signing in works

1. Run **LeetBro: Sign In** (or click the status bar item).
2. In your browser, log in to <https://leetcode.com>.
3. Open Developer Tools → *Application* → *Cookies* →
   `https://leetcode.com`.
4. Copy the **value** of the `LEETCODE_SESSION` cookie and paste it into the
   password prompt (it is masked).
5. Optionally paste the value of the `csrftoken` cookie (some endpoints use
   it; if you skip it, sign-in still works for most operations).
6. LeetBro verifies the session by querying your user status. On success you
   are signed in; otherwise you get a clear error and nothing is stored.

## How the session is stored

- The cookie is written to VS Code's
  [SecretStorage](https://code.visualstudio.com/api/references/vscode-api#SecretStorage),
  which delegates to the OS secure credential store (Keychain, Credential
  Manager, libsecret).
- It is **never** written to `settings.json`, workspace files, logs, or
  anywhere under version control.
- **LeetBro: Sign Out** deletes it and drops the in-memory copy.

## What the session is used for

The cookie is attached as an HTTP `Cookie` header only to requests against
`https://leetcode.com` (problem fetching, run, submit, check). It is never
sent anywhere else, never embedded in webview HTML, and never exposed to the
UI except as a masked input.

## Security notes

- Treat your `LEETCODE_SESSION` cookie like a password: anyone who has it can
  act on your LeetCode account.
- The cookie expires — LeetCode sessions are short-lived by default. When it
  expires you'll see a clear message asking you to sign in again.
- Logs and error messages never contain cookie values; this is covered by a
  unit test.
- If you believe your cookie was compromised, sign out (or log out on
  leetcode.com) and sign in again with a fresh session.

## Why not username/password?

LeetCode has no documented login API for third-party clients. Login flows
also require handling CAPTCHAs and CSRF tokens, and storing any password (or
plaintext session) would be worse than the status quo. Cookie-based auth is
the established pattern used by every successful LeetCode tool, including
the official LeetCode VS Code extension.

## Future directions

- A browser-extension-assisted sign-in (never touches credentials directly).
- Multiple saved sessions/accounts.
- Token-based auth if LeetCode ever ships one.
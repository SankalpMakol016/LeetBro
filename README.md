# LeetBro

> Solve LeetCode problems directly inside VS Code.

LeetBro brings the LeetCode problem-solving workflow into VS Code: browse and
search problems, read descriptions, open solution files with the language
template, run tests, and submit — without leaving the editor.

![Screenshot placeholder: the LeetBro problems view, description panel, editor with a solution, and result panel.](assets/screenshots/description.png)

> ⚠️ **Disclaimer:** LeetBro is an independent, unofficial project. It is not
> affiliated with, endorsed by, or supported by LeetCode. It interacts with
> LeetCode's **unofficial** GraphQL/REST interfaces, which can change at any
> time. See [Known limitations](#known-limitations).

## Features

- **Problem explorer** — browse all LeetCode problems in a dedicated view with
  difficulty colors.
- **Search** — open any problem by title, number or tag via the command palette.
- **Problem description** — rich description panel with tags, acceptance rate,
  hints and links (opened side-by-side with your code).
- **Solution files** — one click opens a solution file with the official
  LeetCode template in your language (Python, C, C++, Java, C#, JavaScript,
  TypeScript, Go, Rust, Kotlin). Existing files are **never overwritten**.
- **Run tests** — run your solution against the problem's example test cases
  and see a detailed verdict.
- **Submit** — submit your solution and see runtime, memory and test results.
- **Secure authentication** — session cookies are stored in VS Code
  SecretStorage, never in settings, files or git.

## Installation

Not yet published to the VS Code Marketplace.

Until then, build from source (see [Development](#development)) and run the
Extension Development Host, or package a `.vsix` with `npm run package` and
install it via *Extensions → … → Install from VSIX…*.

## Usage

1. **Sign in** — run `LeetBro: Sign In` (status bar shows *LeetBro: Signed out*).
   Follow the cookie instructions in [Authentication](docs/authentication.md).
2. **Open a problem** — run `LeetBro: Open Problem…` and search, or click a
   problem in the LeetBro view.
3. **Solve** — write your solution in the opened file.
4. **Run tests** — click **Run Tests** in the editor title bar (or
   `LeetBro: Run Tests`).
5. **Submit** — click **Submit Solution** in the editor title bar.

### Commands

| Command | Description |
| --- | --- |
| `LeetBro: Sign In` | Sign in with a LeetCode session cookie |
| `LeetBro: Sign Out` | Sign out and delete the stored cookie |
| `LeetBro: Open Problem…` | Search and open a problem |
| `LeetBro: Refresh Problems` | Refetch the problem list |
| `LeetBro: Run Tests` | Run the active solution against example test cases |
| `LeetBro: Submit Solution` | Submit the active solution |
| `LeetBro: Open Problem Description` | Reopen the description of the current solution |

### Settings

| Setting | Default | Description |
| --- | --- | --- |
| `leetbro.defaultLanguage` | `python3` | Default language when opening a problem (a picker is shown when the problem has no template for it) |
| `leetbro.workspaceFolder` | `leetbro` | Folder (relative to the workspace root) where solution files are stored |

## Supported languages

Python (2/3), C, C++, Java, C#, JavaScript, TypeScript, Go, Rust and Kotlin —
any language LeetCode offers a template for, among these. The language list
lives in `src/utils/language.ts` and is easy to extend.

## Authentication

LeetBro authenticates with your LeetCode **session cookie**, pasted once into
a password prompt. The cookie is stored in VS Code's
[SecretStorage](https://code.visualstudio.com/api/references/vscode-api#SecretStorage)
and used only for requests to LeetCode.

- It is never written to disk in plain text, never logged, and never included
  in error messages or configuration files.
- Signing out deletes it.
- See [docs/authentication.md](docs/authentication.md) for details and
  security notes.

## Architecture

```
VS Code UI (commands, views, webviews)
        ↓
Application services (auth, problems, submissions, templates)
        ↓
LeetCode API layer (HTTP, GraphQL, parsing — no vscode imports)
        ↓
LeetCode (unofficial API)
```

The LeetCode API layer is fully isolated: if LeetCode changes its platform,
the fix is contained in `src/leetcode/`. It is unit-tested without any VS Code
dependency. See [docs/architecture.md](docs/architecture.md) and
[docs/api-integration.md](docs/api-integration.md).

## Development

Requires Node.js ≥ 20 and npm.

```bash
npm install
npm run build        # compile dist/extension.js
npm run watch        # rebuild on change (for F5 debugging)
npm test             # typecheck + lint + unit tests
npm run test:integration
```

Open the repository in VS Code and press `F5` to launch the Extension
Development Host.

## Testing

- **Unit tests** (Vitest): API parsing, error mapping, language mapping,
  caching, services — no network, no VS Code.
- **Integration tests** (`@vscode/test-electron`): the extension activates and
  registers all commands in a real VS Code instance. Network access is
  disabled during these tests, so CI never needs a LeetCode account.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Known limitations

- **Unofficial API.** LeetCode does not publish an API for this use case.
  LeetBro uses LeetCode's public web interfaces (GraphQL + REST), which may
  break or change without notice. API knowledge is centralized in
  `src/leetcode/` so breakage is easy to fix.
- **Cloudflare protection.** Requests without valid session cookies can be
  challenged. Signing in with a fresh cookie normally resolves this; the
  extension surfaces these cases with a clear message.
- **Session-based auth only.** There is no username/password login yet.
  Sessions can also expire; you will be asked to sign in again.
- **Run tests use the example test cases** of the problem. Custom test case
  input is not supported yet.
- **`leetcode.cn` endpoint** is not supported.
- **Language defaults.** Languages outside the supported list are ignored
  (they simply do not appear in pickers).
- No telemetry is collected, ever.

## License

[MIT](LICENSE) © 2026 LeetBro contributors.
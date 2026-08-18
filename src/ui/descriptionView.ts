import * as vscode from 'vscode';
import type { Problem } from '../models/problem';
import { escapeHtml, formatPercent } from '../utils/format';
import { LEETCODE_BASE_URL } from '../constants';

/**
 * Renders a problem's description in a webview.
 *
 * Security notes:
 * - Strict CSP: no scripts except the inline link-interceptor (nonce-gated),
 *   no frames, no forms, only https/data images and inline styles.
 * - LeetCode's `content` is raw HTML but is inert because script execution is
 *   blocked entirely; all other fields are HTML-escaped.
 * - Messages from the webview are validated (http/https only).
 */
export class DescriptionView implements vscode.Disposable {
  private panel: vscode.WebviewPanel | undefined;

  async show(problem: Problem): Promise<void> {
    if (!this.panel) {
      this.panel = vscode.window.createWebviewPanel(
        'leetbro.description',
        'LeetBro: Problem',
        vscode.ViewColumn.Beside,
        {
          enableScripts: true,
          retainContextWhenHidden: true,
          localResourceRoots: [],
        },
      );
      this.panel.onDidDispose(() => {
        this.panel = undefined;
      });
      this.panel.webview.onDidReceiveMessage((message) => {
        this.handleMessage(message);
      });
    }
    this.panel.title = `LeetBro: ${problem.frontendId}. ${problem.title}`;
    this.panel.webview.html = this.render(problem);
    this.panel.reveal();
  }

  reveal(): void {
    this.panel?.reveal();
  }

  dispose(): void {
    this.panel?.dispose();
  }

  private handleMessage(message: unknown): void {
    if (!isOpenExternalMessage(message)) {
      return;
    }
    let url: URL;
    try {
      url = new URL(message.url);
    } catch {
      return;
    }
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      void vscode.env.openExternal(vscode.Uri.parse(url.toString()));
    }
  }

  private render(problem: Problem): string {
    const nonce = randomNonce();
    const difficultyClass = problem.difficulty.toLowerCase();
    const tags = problem.tags.map((t) => `<span class="tag">${escapeHtml(t.name)}</span>`).join('');
    const hints = problem.hints.length > 0
      ? `<details><summary>Hints (${problem.hints.length})</summary>${problem.hints.map((h, i) => `<p><strong>Hint ${i + 1}:</strong> ${escapeHtml(h)}</p>`).join('')}</details>`
      : '';
    const paidBadge = problem.paidOnly ? '<span class="paid">Paid only</span>' : '';
    const url = `${LEETCODE_BASE_URL}/problems/${problem.slug}/`;

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy"
        content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; font-src https:; base-uri 'none'; form-action 'none'; frame-src 'none'">
  <style>
    body { font-family: var(--vscode-font-family); padding: 0 20px 20px; color: var(--vscode-foreground); }
    h1 { font-size: 1.4em; margin: 16px 0 4px; }
    .meta { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 8px; }
    .badge { padding: 2px 10px; border-radius: 10px; font-size: 0.85em; font-weight: 600; }
    .easy { background: rgba(63, 185, 80, 0.18); color: var(--vscode-foreground); }
    .medium { background: rgba(210, 153, 34, 0.18); color: var(--vscode-foreground); }
    .hard { background: rgba(248, 81, 73, 0.18); color: var(--vscode-foreground); }
    .paid { background: rgba(210, 153, 34, 0.25); }
    .tag { display: inline-block; margin: 2px 4px 2px 0; padding: 1px 8px; border: 1px solid var(--vscode-badge-background); border-radius: 8px; font-size: 0.85em; }
    a { color: var(--vscode-textLink-foreground); }
    pre { background: var(--vscode-textBlockQuote-background); padding: 10px; border-radius: 4px; overflow-x: auto; }
    code { font-family: var(--vscode-editor-font-family); }
    hr { border: none; border-top: 1px solid var(--vscode-panel-border); }
  </style>
</head>
<body>
  <h1>${escapeHtml(problem.frontendId)}. ${escapeHtml(problem.title)}</h1>
  <div class="meta">
    <span class="badge ${difficultyClass}">${escapeHtml(problem.difficulty)}</span>
    <span>${formatPercent(problem.acRate)} acceptance</span>
    ${paidBadge}
    <a href="${escapeHtml(url)}">Open on LeetCode</a>
  </div>
  <div>${tags}</div>
  <hr>
  <div class="content">${problem.description || '<p><em>No description available.</em></p>'}</div>
  ${hints}
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    document.addEventListener('click', (event) => {
      const anchor = event.target instanceof Element ? event.target.closest('a') : null;
      if (anchor && anchor.href) {
        event.preventDefault();
        vscode.postMessage({ type: 'openExternal', url: anchor.href });
      }
    });
  </script>
</body>
</html>`;
  }
}

function isOpenExternalMessage(message: unknown): message is { type: 'openExternal'; url: string } {
  return (
    typeof message === 'object' &&
    message !== null &&
    (message as { type?: unknown }).type === 'openExternal' &&
    typeof (message as { url?: unknown }).url === 'string'
  );
}

function randomNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
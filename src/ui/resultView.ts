import * as vscode from 'vscode';
import type { SubmissionResult } from '../models/submission';
import type { SubmissionMode } from '../models/submission';
import { escapeHtml, formatCounts, truncate } from '../utils/format';

/**
 * Shows run/submit verdicts in a webview. All values rendered here come from
 * the judge and are HTML-escaped before insertion; no scripts at all.
 */
export class ResultView implements vscode.Disposable {
  private panel: vscode.WebviewPanel | undefined;

  show(result: SubmissionResult, meta: { problemTitle: string; language: string }): void {
    if (!this.panel) {
      this.panel = vscode.window.createWebviewPanel(
        'leetbro.results',
        'LeetBro: Result',
        vscode.ViewColumn.Beside,
        {
          enableScripts: false,
          retainContextWhenHidden: true,
          localResourceRoots: [],
        },
      );
      this.panel.onDidDispose(() => {
        this.panel = undefined;
      });
    }
    this.panel.title = `LeetBro: ${modeLabel(result.mode)} — ${truncate(meta.problemTitle, 40)}`;
    this.panel.webview.html = this.render(result, meta);
    this.panel.reveal();
  }

  dispose(): void {
    this.panel?.dispose();
  }

  private render(result: SubmissionResult, meta: { problemTitle: string; language: string }): string {
    const statusClass = result.accepted ? 'accepted' : 'rejected';
    const counts = formatCounts(result.passedTestCases, result.totalTestCases);
    const details = result.accepted
      ? `
        <div class="row"><span>Runtime</span><strong>${escapeHtml(result.runtime ?? 'N/A')}</strong></div>
        <div class="row"><span>Memory</span><strong>${escapeHtml(result.memory ?? 'N/A')}</strong></div>`
      : '';

    const rejection = result.accepted ? '' : this.renderRejection(result);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy"
        content="default-src 'none'; style-src 'unsafe-inline'; img-src https: data:; script-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'">
  <style>
    body { font-family: var(--vscode-font-family); padding: 0 20px 20px; color: var(--vscode-foreground); }
    h1 { font-size: 1.3em; }
    .status { font-size: 1.4em; font-weight: 700; margin: 8px 0; }
    .accepted { color: #3fb950; }
    .rejected { color: #f85149; }
    .meta { color: var(--vscode-descriptionForeground); margin-bottom: 12px; }
    .row { display: flex; justify-content: space-between; max-width: 420px; padding: 4px 0; border-bottom: 1px solid var(--vscode-panel-border); }
    .block { margin-top: 14px; }
    .block h3 { margin: 0 0 4px; font-size: 1em; }
    pre { background: var(--vscode-textBlockQuote-background); padding: 10px; border-radius: 4px; white-space: pre-wrap; word-break: break-word; max-height: 320px; overflow: auto; }
    .muted { color: var(--vscode-descriptionForeground); }
  </style>
</head>
<body>
  <div class="meta">${escapeHtml(modeLabel(result.mode))} · ${escapeHtml(meta.problemTitle)} · ${escapeHtml(meta.language)}</div>
  <div class="status ${statusClass}">${escapeHtml(result.status)}</div>
  <div class="row"><span>Test cases</span><strong>${counts}</strong></div>
  ${details}
  ${rejection}
</body>
</html>`;
  }

  private renderRejection(result: Extract<SubmissionResult, { accepted: false }>): string {
    const blocks: string[] = [];
    if (result.errorMessage) {
      blocks.push(`<div class="block"><h3>Error</h3><pre>${escapeHtml(result.errorMessage)}</pre></div>`);
    }
    if (result.lastTestCase) {
      blocks.push(`<div class="block"><h3>Last test case</h3><pre>${escapeHtml(result.lastTestCase)}</pre></div>`);
    }
    if (result.expectedOutput) {
      blocks.push(`<div class="block"><h3>Expected output</h3><pre>${escapeHtml(result.expectedOutput)}</pre></div>`);
    }
    if (result.codeOutput) {
      blocks.push(`<div class="block"><h3>Your output</h3><pre>${escapeHtml(result.codeOutput)}</pre></div>`);
    }
    return blocks.join('');
  }
}

function modeLabel(mode: SubmissionMode): string {
  return mode === 'run' ? 'Run' : 'Submit';
}
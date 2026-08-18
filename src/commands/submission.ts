import * as vscode from 'vscode';
import { COMMANDS } from '../constants';
import type { SubmissionMode } from '../models/submission';
import { formatCounts, truncate } from '../utils/format';
import type { CommandDeps } from './index';
import { guard } from './index';

export function registerSubmissionCommands(deps: CommandDeps): vscode.Disposable[] {
  return [
    vscode.commands.registerCommand(COMMANDS.runTests, () =>
      guard(deps.logger, () => runOrSubmit(deps, 'run')),
    ),
    vscode.commands.registerCommand(COMMANDS.submitSolution, () =>
      guard(deps.logger, () => runOrSubmit(deps, 'submit')),
    ),
  ];
}

async function runOrSubmit(deps: CommandDeps, mode: SubmissionMode): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    void vscode.window.showErrorMessage(
      'Open a LeetBro solution file first, then run "LeetBro: Run Tests" from the editor title bar.',
    );
    return;
  }

  const language = deps.templates.languageFromFile(editor.document.fileName);
  if (!language) {
    void vscode.window.showErrorMessage(
      'This file type is not supported by LeetBro. Open a problem from the LeetBro view to create a solution file.',
    );
    return;
  }

  const mapping = await deps.problems.resolveProblem(editor.document.fileName);
  if (!mapping) {
    void vscode.window.showErrorMessage(
      'This file is not a LeetBro solution file. Open a problem from the LeetBro view first.',
    );
    return;
  }

  // Throws a user-friendly error when no session is available.
  deps.auth.requireSession();

  const detail = await deps.problems.getProblemDetail(mapping.slug);
  const code = editor.document.getText();
  const request = {
    slug: mapping.slug,
    questionId: detail.questionId,
    lang: language.leetcodeSlug,
    code,
  };

  const title = mode === 'run' ? 'Running tests…' : 'Submitting solution…';
  const result = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title, cancellable: true },
    (progress, token) =>
      mode === 'run'
        ? deps.submissions.runTests(request, {
            isCancelled: () => token.isCancellationRequested,
            onProgress: (message) => progress.report({ message }),
          })
        : deps.submissions.submit(request, {
            isCancelled: () => token.isCancellationRequested,
            onProgress: (message) => progress.report({ message }),
          }),
  );

  deps.resultView.show(result, {
    problemTitle: detail.title,
    language: language.displayName,
  });

  if (result.accepted) {
    void vscode.window.showInformationMessage(
      `${result.status} — ${formatCounts(result.passedTestCases, result.totalTestCases)} tests passed.`,
    );
  } else {
    void vscode.window.showErrorMessage(
      `${result.status}. ${truncate(result.errorMessage ?? 'See the result panel for details.', 140)}`,
    );
  }
}
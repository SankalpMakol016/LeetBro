import * as vscode from 'vscode';
import { COMMANDS, DEFAULT_SOLUTION_FOLDER } from '../constants';
import type { Problem, ProblemSummary } from '../models/problem';
import type { LanguageInfo } from '../utils/language';
import type { CommandDeps } from './index';
import { guard } from './index';
import type { ProblemNode } from '../ui/problemExplorer';

export function registerProblemCommands(deps: CommandDeps): vscode.Disposable[] {
  return [
    vscode.commands.registerCommand(COMMANDS.openProblem, (node?: ProblemNode) =>
      guard(deps.logger, () => openProblem(deps, node?.problem)),
    ),
    vscode.commands.registerCommand(COMMANDS.pickProblem, () => guard(deps.logger, () => pickProblem(deps))),
    vscode.commands.registerCommand(COMMANDS.refreshProblems, () => guard(deps.logger, () => refreshProblems(deps))),
    vscode.commands.registerCommand(COMMANDS.openDescription, (node?: ProblemNode) =>
      guard(deps.logger, () => openDescription(deps, node?.problem)),
    ),
  ];
}

async function pickProblem(deps: CommandDeps): Promise<void> {
  const problems = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: 'Loading problems…' },
    () => deps.problems.listProblems(),
  );
  if (problems.length === 0) {
    void vscode.window.showErrorMessage(
      'No problems available. Run "LeetBro: Refresh Problems" and try again.',
    );
    return;
  }

  const picked = await vscode.window.showQuickPick(
    problems.map((p) => ({
      label: `${p.frontendId}. ${p.title}`,
      description: p.difficulty,
      detail: `${p.acRate.toFixed(1)}% acceptance · ${p.tags.map((t) => t.name).join(', ')}`,
      problem: p,
    })),
    {
      placeHolder: 'Search problems by title, number or tag…',
      matchOnDetail: true,
      ignoreFocusOut: true,
    },
  );
  if (picked) {
    await openProblem(deps, picked.problem);
  }
}

async function refreshProblems(deps: CommandDeps): Promise<void> {
  await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: 'Refreshing problems…' },
    () => deps.problems.listProblems(true),
  );
  await deps.treeProvider.refresh();
}

async function openProblem(deps: CommandDeps, problem: ProblemSummary | undefined): Promise<void> {
  if (!problem) {
    void vscode.window.showErrorMessage('No problem selected.');
    return;
  }

  const workspace = vscode.workspace.workspaceFolders?.[0];
  if (!workspace) {
    void vscode.window.showErrorMessage(
      'Open a workspace folder first (File → Open Folder…) to store solution files.',
    );
    return;
  }

  const detail = await deps.problems.getProblemDetail(problem.slug);
  const language = await chooseLanguage(deps, detail);
  if (!language) {
    return;
  }

  const config = vscode.workspace.getConfiguration('leetbro');
  const folder = config.get<string>('workspaceFolder', DEFAULT_SOLUTION_FOLDER);
  const filePath = deps.templates.buildSolutionPath(workspace.uri.fsPath, folder, problem, language);
  const fileUri = vscode.Uri.file(filePath);

  const template = deps.templates.getTemplate(detail, language.leetcodeSlug) ?? '';
  if (!(await pathExists(fileUri))) {
    await vscode.workspace.fs.writeFile(fileUri, Buffer.from(`${template}\n`, 'utf8'));
  }

  const document = await vscode.workspace.openTextDocument(fileUri);
  await vscode.window.showTextDocument(document, { preview: false });
  await deps.problems.rememberProblem(filePath, {
    slug: detail.slug,
    frontendId: detail.frontendId,
    langSlug: language.leetcodeSlug,
  });
  await deps.descriptionView.show(detail);
}

async function openDescription(deps: CommandDeps, problem?: ProblemSummary): Promise<void> {
  if (problem) {
    await deps.descriptionView.show(await deps.problems.getProblemDetail(problem.slug));
    return;
  }
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    void vscode.window.showErrorMessage(
      'Open a LeetBro solution file first, or pick a problem from the LeetBro view.',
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
  const detail = await deps.problems.getProblemDetail(mapping.slug);
  await deps.descriptionView.show(detail);
}

async function chooseLanguage(deps: CommandDeps, problem: Problem): Promise<LanguageInfo | undefined> {
  const available = deps.templates.availableLanguages(problem);
  if (available.length === 0) {
    void vscode.window.showErrorMessage(
      `LeetBro supports no template language for "${problem.title}".`,
    );
    return undefined;
  }

  const config = vscode.workspace.getConfiguration('leetbro');
  const defaultSlug = config.get<string>('defaultLanguage', 'python3');
  const resolved = deps.templates.resolveLanguage(problem, defaultSlug, available);
  if (resolved && deps.templates.getTemplate(problem, resolved.leetcodeSlug)) {
    return resolved;
  }

  const picked = await vscode.window.showQuickPick(
    available.map((l) => ({ label: l.displayName, language: l })),
    { title: `Choose a language for "${problem.title}"`, ignoreFocusOut: true },
  );
  return picked?.language;
}

async function pathExists(uri: vscode.Uri): Promise<boolean> {
  try {
    await vscode.workspace.fs.stat(uri);
    return true;
  } catch {
    return false;
  }
}
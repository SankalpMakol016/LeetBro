import * as vscode from 'vscode';
import { OUTPUT_CHANNEL_NAME, PROBLEMS_VIEW_ID } from './constants';
import { registerCommands } from './commands';
import { AuthService } from './services/authService';
import { ProblemService } from './services/problemService';
import { SubmissionService } from './services/submissionService';
import { TemplateService } from './services/templateService';
import { DescriptionView } from './ui/descriptionView';
import { ResultView } from './ui/resultView';
import { ProblemTreeProvider } from './ui/problemExplorer';
import { StatusBarController } from './ui/statusBar';
import { SecretSessionStore } from './storage/sessionStore';
import { WorkspaceStateStore } from './storage/stateStore';
import { HttpClient } from './leetcode/httpClient';
import { LeetCodeApi } from './leetcode/leetcodeApi';
import { OutputLogger } from './utils/logger';
import { LEETCODE_BASE_URL } from './constants';

export function activate(context: vscode.ExtensionContext): void {
  const channel = vscode.window.createOutputChannel(OUTPUT_CHANNEL_NAME);
  const logger = new OutputLogger((line) => channel.appendLine(line));

  // Layer wiring (composition root — no framework, plain constructor injection).
  const sessionStore = new SecretSessionStore(context.secrets);
  const stateStore = new WorkspaceStateStore(context.workspaceState);
  const api = new LeetCodeApi(new HttpClient({ baseUrl: LEETCODE_BASE_URL }));

  const auth = new AuthService(sessionStore, api, logger);
  api.setSessionProvider(() => auth.getCachedSession());

  const problems = new ProblemService(api, stateStore, logger);
  const templates = new TemplateService();
  const submissions = new SubmissionService(api, logger);

  // UI.
  const statusBar = new StatusBarController(vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100));
  auth.onDidChange((state) => statusBar.update(state));

  const treeProvider = new ProblemTreeProvider(() => problems.listProblems(), logger);
  const treeView = vscode.window.createTreeView(PROBLEMS_VIEW_ID, {
    treeDataProvider: treeProvider,
  });
  const descriptionView = new DescriptionView();
  const resultView = new ResultView();

  // Commands.
  const commandDisposables = registerCommands({
    auth,
    problems,
    submissions,
    templates,
    descriptionView,
    resultView,
    treeProvider,
    logger,
  });

  context.subscriptions.push(
    channel,
    statusBar,
    treeProvider,
    treeView,
    descriptionView,
    resultView,
    auth,
    ...commandDisposables,
  );

  // Startup: restore the session and populate the problem list.
  void (async () => {
    try {
      await auth.restore();
      statusBar.update(await auth.getState());
    } catch (error) {
      logger.error('Failed to restore the LeetCode session.', error);
    }
    // Test seam: integration tests run with network access disabled so the
    // extension never performs real LeetCode calls during CI.
    if (process.env.LEETBRO_TEST_DISABLE_NETWORK !== '1') {
      void treeProvider.refresh();
    }
  })();
}

export function deactivate(): void {
  // Nothing to clean up: all resources are disposed via context.subscriptions.
}
import * as vscode from 'vscode';
import type { AuthService } from '../services/authService';
import type { ProblemService } from '../services/problemService';
import type { SubmissionService } from '../services/submissionService';
import type { TemplateService } from '../services/templateService';
import type { DescriptionView } from '../ui/descriptionView';
import type { ResultView } from '../ui/resultView';
import type { ProblemTreeProvider } from '../ui/problemExplorer';
import type { Logger } from '../utils/logger';
import { describeError } from '../utils/errors';
import { registerSessionCommands } from './session';
import { registerProblemCommands } from './problem';
import { registerSubmissionCommands } from './submission';

export interface CommandDeps {
  auth: AuthService;
  problems: ProblemService;
  submissions: SubmissionService;
  templates: TemplateService;
  descriptionView: DescriptionView;
  resultView: ResultView;
  treeProvider: ProblemTreeProvider;
  logger: Logger;
}

export function registerCommands(deps: CommandDeps): vscode.Disposable[] {
  return [
    ...registerSessionCommands(deps),
    ...registerProblemCommands(deps),
    ...registerSubmissionCommands(deps),
  ];
}

/**
 * Runs a command handler, translating every failure into a user-facing
 * notification while logging the technical detail.
 */
export async function guard(
  logger: Logger,
  action: () => Promise<void>,
): Promise<void> {
  try {
    await action();
  } catch (error) {
    const { userMessage, detail } = describeError(error);
    if (detail && detail !== userMessage) {
      logger.error(`Command failed: ${userMessage}`, error);
    } else {
      logger.error(`Command failed: ${userMessage}`);
    }
    if (isCancellation(error)) {
      return;
    }
    void vscode.window.showErrorMessage(userMessage);
  }
}

function isCancellation(error: unknown): boolean {
  return describeError(error).userMessage === 'Operation cancelled.';
}
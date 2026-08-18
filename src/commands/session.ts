import * as vscode from 'vscode';
import { COMMANDS } from '../constants';
import type { CommandDeps } from './index';
import { guard } from './index';

export function registerSessionCommands(deps: CommandDeps): vscode.Disposable[] {
  return [
    vscode.commands.registerCommand(COMMANDS.signIn, () => guard(deps.logger, () => signIn(deps))),
    vscode.commands.registerCommand(COMMANDS.signOut, () => guard(deps.logger, () => signOut(deps))),
  ];
}

async function signIn(deps: CommandDeps): Promise<void> {
  const state = await deps.auth.getState();
  if (state.signedIn) {
    void vscode.window.showInformationMessage(
      `Already signed in as ${state.username ?? 'unknown user'}. Sign out first to switch accounts.`,
    );
    return;
  }

  const sessionCookie = await vscode.window.showInputBox({
    title: 'LeetCode session cookie (LEETCODE_SESSION)',
    prompt:
      'Sign in to leetcode.com in your browser, open DevTools → Application → Cookies, then paste the value of the LEETCODE_SESSION cookie. It is stored in VS Code SecretStorage and never written to disk.',
    password: true,
    ignoreFocusOut: true,
  });
  if (sessionCookie === undefined) {
    return; // cancelled
  }
  if (!sessionCookie.trim()) {
    void vscode.window.showErrorMessage('The session cookie cannot be empty.');
    return;
  }

  const csrfToken = await vscode.window.showInputBox({
    title: 'CSRF token (csrftoken cookie) — optional',
    prompt: 'Paste the value of the csrftoken cookie if you have it. Some endpoints require it.',
    password: true,
    ignoreFocusOut: true,
  });
  if (csrfToken === undefined) {
    return; // cancelled
  }

  const newState = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: 'Verifying LeetCode session…' },
    () => deps.auth.signIn({ leetcodeSession: sessionCookie.trim(), csrfToken: csrfToken.trim() || undefined }),
  );
  void vscode.window.showInformationMessage(`Signed in as ${newState.username ?? 'unknown user'}.`);
}

async function signOut(deps: CommandDeps): Promise<void> {
  const choice = await vscode.window.showWarningMessage(
    'Sign out of LeetCode? The stored session cookie will be deleted.',
    { modal: true },
    'Sign Out',
  );
  if (choice !== 'Sign Out') {
    return;
  }
  await deps.auth.signOut();
  void vscode.window.showInformationMessage('Signed out of LeetCode.');
}
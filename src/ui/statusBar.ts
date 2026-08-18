import * as vscode from 'vscode';
import type { AuthState } from '../services/authService';
import { COMMANDS } from '../constants';

/**
 * Status bar integration: shows the sign-in state and provides one-click
 * sign in / sign out.
 */
export class StatusBarController implements vscode.Disposable {
  constructor(private readonly item: vscode.StatusBarItem) {
    item.text = '$(law) LeetBro';
    item.tooltip = 'LeetBro';
    item.command = COMMANDS.signIn;
    item.show();
  }

  update(state: AuthState): void {
    if (state.signedIn) {
      this.item.text = `$(check) LeetBro: ${state.username ?? 'signed in'}`;
      this.item.tooltip = `Signed in as ${state.username ?? 'unknown user'}. Click to sign out.`;
      this.item.command = COMMANDS.signOut;
    } else {
      this.item.text = '$(law) LeetBro: Signed out';
      this.item.tooltip = 'Click to sign in to LeetCode.';
      this.item.command = COMMANDS.signIn;
    }
  }

  dispose(): void {
    this.item.dispose();
  }
}
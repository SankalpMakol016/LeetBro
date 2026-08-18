import * as vscode from 'vscode';
import type { ProblemSummary } from '../models/problem';
import type { Logger } from '../utils/logger';

export class ProblemNode extends vscode.TreeItem {
  constructor(
    public readonly problem: ProblemSummary,
    collapsibleState: vscode.TreeItemCollapsibleState,
  ) {
    super(`${problem.frontendId}. ${problem.title}`, collapsibleState);
    this.description = problem.difficulty;
    this.tooltip = `${problem.title}\n${problem.difficulty} · ${problem.acRate.toFixed(1)}% acceptance\n${problem.tags.map((t) => t.name).join(', ')}`;
    this.contextValue = 'problem';
    this.iconPath = new vscode.ThemeIcon(
      'circle-filled',
      new vscode.ThemeColor(`leetbro.${problem.difficulty.toLowerCase()}`),
    );
  }
}

export class PlaceholderNode extends vscode.TreeItem {
  constructor(label: string) {
    super(label, vscode.TreeItemCollapsibleState.None);
    this.contextValue = 'placeholder';
    this.iconPath = new vscode.ThemeIcon('info');
  }
}

/**
 * Tree view of all LeetCode problems. Placeholder nodes explain loading,
 * empty and error states instead of silently showing nothing.
 */
export class ProblemTreeProvider implements vscode.TreeDataProvider<ProblemNode | PlaceholderNode> {
  private readonly onDidChangeEmitter = new vscode.EventEmitter<ProblemNode | PlaceholderNode | undefined>();
  readonly onDidChangeTreeData = this.onDidChangeEmitter.event;

  private problems: ProblemSummary[] = [];
  private placeholder: string | null = 'Loading problems…';

  constructor(
    private readonly load: () => Promise<ProblemSummary[]>,
    private readonly logger: Logger,
  ) {}

  getTreeItem(element: ProblemNode | PlaceholderNode): vscode.TreeItem {
    return element;
  }

  async getChildren(): Promise<Array<ProblemNode | PlaceholderNode>> {
    if (this.placeholder) {
      return [new PlaceholderNode(this.placeholder)];
    }
    return this.problems.map((p) => new ProblemNode(p, vscode.TreeItemCollapsibleState.None));
  }

  async refresh(): Promise<void> {
    this.placeholder = 'Loading problems…';
    this.onDidChangeEmitter.fire(undefined);
    try {
      this.problems = await this.load();
      this.placeholder = null;
    } catch (error) {
      this.logger.error('Failed to load problems.', error);
      this.placeholder = 'Could not load problems. Check the output channel or run "LeetBro: Refresh Problems".';
    }
    this.onDidChangeEmitter.fire(undefined);
  }

  dispose(): void {
    this.onDidChangeEmitter.dispose();
  }
}
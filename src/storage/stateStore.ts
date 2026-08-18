/**
 * Key-value store for non-sensitive extension state.
 * Production uses VS Code workspaceState; tests use memory.
 */
export interface StateStore {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
}

export class WorkspaceStateStore implements StateStore {
  constructor(private readonly memento: {
    get<T>(key: string): T | undefined;
    update(key: string, value: unknown): Thenable<void>;
  }) {}

  async get<T>(key: string): Promise<T | undefined> {
    return this.memento.get<T>(key);
  }

  async set<T>(key: string, value: T): Promise<void> {
    await this.memento.update(key, value);
  }

  async delete(key: string): Promise<void> {
    await this.memento.update(key, undefined);
  }
}
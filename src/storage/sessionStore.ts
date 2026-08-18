import type { LeetCodeSession } from '../leetcode/leetcodeApi';
import { LeetCodeParseError } from '../leetcode/errors';

/**
 * Abstraction over where the session credentials live.
 * The production implementation uses VS Code SecretStorage; tests use memory.
 */
export interface SessionStore {
  get(): Promise<LeetCodeSession | null>;
  set(session: LeetCodeSession): Promise<void>;
  clear(): Promise<void>;
}

const SESSION_KEY = 'leetbro.session';

export class SecretSessionStore implements SessionStore {
  constructor(private readonly secrets: {
    get(key: string): Thenable<string | undefined>;
    store(key: string, value: string): Thenable<void>;
    delete(key: string): Thenable<void>;
  }) {}

  async get(): Promise<LeetCodeSession | null> {
    const raw = await this.secrets.get(SESSION_KEY);
    if (!raw) {
      return null;
    }
    try {
      const parsed = JSON.parse(raw) as Partial<LeetCodeSession>;
      if (typeof parsed.leetcodeSession === 'string' && parsed.leetcodeSession.length > 0) {
        return { leetcodeSession: parsed.leetcodeSession, csrfToken: parsed.csrfToken };
      }
      return null;
    } catch {
      return null;
    }
  }

  async set(session: LeetCodeSession): Promise<void> {
    if (!session.leetcodeSession || session.leetcodeSession.length === 0) {
      throw new LeetCodeParseError('Cannot store an empty session cookie.');
    }
    await this.secrets.store(SESSION_KEY, JSON.stringify(session));
  }

  async clear(): Promise<void> {
    await this.secrets.delete(SESSION_KEY);
  }
}
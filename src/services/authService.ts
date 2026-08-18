import { EventEmitter } from 'node:events';
import type { SessionStore } from '../storage/sessionStore';
import type { LeetCodeSession, UserStatus } from '../leetcode/leetcodeApi';
import { LeetCodeAuthError } from '../leetcode/errors';
import { LeetBroError } from '../utils/errors';
import type { Logger } from '../utils/logger';

export interface AuthState {
  signedIn: boolean;
  username: string | null;
}

const SIGNED_OUT: AuthState = { signedIn: false, username: null };

/**
 * Owns the LeetCode session: verifies it, stores it via a SessionStore and
 * exposes the current session to the rest of the application.
 *
 * No vscode imports — the store is injected.
 */
export class AuthService {
  private readonly emitter = new EventEmitter();
  private cachedSession: LeetCodeSession | null = null;
  private cachedState: AuthState = SIGNED_OUT;

  constructor(
    private readonly store: SessionStore,
    private readonly api: { getUserStatus(session?: LeetCodeSession): Promise<UserStatus> },
    private readonly logger: Logger,
  ) {}

  /** Current session without any network call (may be stale). */
  getCachedSession(): LeetCodeSession | null {
    return this.cachedSession;
  }

  async getState(): Promise<AuthState> {
    if (!this.cachedSession) {
      return this.cachedState;
    }
    try {
      const status = await this.api.getUserStatus(this.cachedSession);
      this.cachedState = status.isSignedIn
        ? { signedIn: true, username: status.username }
        : SIGNED_OUT;
    } catch (error) {
      // Network hiccups should not break the extension; keep last known state.
      this.logger.warn(`Could not verify session status: ${describe(error)}`);
    }
    return this.cachedState;
  }

  /** Verifies and persists a session. Throws LeetCodeAuthError if invalid. */
  async signIn(session: LeetCodeSession): Promise<AuthState> {
    const status = await this.api.getUserStatus(session);
    if (!status.isSignedIn) {
      throw new LeetCodeAuthError(
        'The provided cookies do not correspond to a signed-in LeetCode account.',
      );
    }
    await this.store.set(session);
    this.cachedSession = session;
    this.cachedState = { signedIn: true, username: status.username };
    this.emitter.emit('change', this.cachedState);
    return this.cachedState;
  }

  async signOut(): Promise<void> {
    try {
      await this.store.clear();
    } catch (error) {
      this.logger.error('Failed to delete the session from SecretStorage.', error);
    }
    // Always drop the in-memory session so the user is never left half-signed-in.
    this.cachedSession = null;
    this.cachedState = SIGNED_OUT;
    this.emitter.emit('change', this.cachedState);
  }

  /** Restores the persisted session into memory (called once at startup). */
  async restore(): Promise<void> {
    try {
      this.cachedSession = await this.store.get();
    } catch (error) {
      this.logger.error('Failed to restore session from storage.', error);
      this.cachedSession = null;
    }
  }

  /** Returns the session or throws a user-friendly not-signed-in error. */
  requireSession(): LeetCodeSession {
    const session = this.cachedSession;
    if (!session || !session.leetcodeSession) {
      throw new LeetBroError(
        'No LeetCode session available.',
        'not-signed-in',
        'You are not signed in to LeetCode. Run "LeetBro: Sign In" first.',
      );
    }
    return session;
  }

  onDidChange(listener: (state: AuthState) => void): { dispose(): void } {
    this.emitter.on('change', listener);
    return {
      dispose: (): void => {
        this.emitter.off('change', listener);
      },
    };
  }

  dispose(): void {
    this.emitter.removeAllListeners();
  }
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
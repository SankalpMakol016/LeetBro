import { describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../src/services/authService';
import type { SessionStore } from '../../../src/storage/sessionStore';
import type { LeetCodeSession, UserStatus } from '../../../src/leetcode/leetcodeApi';
import { LeetCodeAuthError } from '../../../src/leetcode/errors';
import { LeetBroError } from '../../../src/utils/errors';
import { silentLogger } from '../../../src/utils/logger';

class MemorySessionStore implements SessionStore {
  private value: LeetCodeSession | null = null;
  async get(): Promise<LeetCodeSession | null> {
    return this.value;
  }
  async set(session: LeetCodeSession): Promise<void> {
    this.value = session;
  }
  async clear(): Promise<void> {
    this.value = null;
  }
}

function makeApi(overrides: Partial<Record<'getUserStatus', (s?: LeetCodeSession) => Promise<UserStatus>>> = {}) {
  return {
    getUserStatus: vi.fn(async (): Promise<UserStatus> => ({ isSignedIn: true, username: 'bro' })),
    ...overrides,
  };
}

const SESSION: LeetCodeSession = { leetcodeSession: 'cookie-value' };

describe('AuthService', () => {
  it('signs in, verifies and persists the session', async () => {
    const store = new MemorySessionStore();
    const api = makeApi();
    const auth = new AuthService(store, api, silentLogger);

    const state = await auth.signIn(SESSION);
    expect(state).toEqual({ signedIn: true, username: 'bro' });
    expect(api.getUserStatus).toHaveBeenCalledWith(SESSION);
    expect(await store.get()).toEqual(SESSION);
    expect(auth.getCachedSession()).toEqual(SESSION);
  });

  it('rejects invalid sessions without storing them', async () => {
    const store = new MemorySessionStore();
    const api = makeApi({
      getUserStatus: async () => ({ isSignedIn: false, username: null }),
    });
    const auth = new AuthService(store, api, silentLogger);

    await expect(auth.signIn(SESSION)).rejects.toBeInstanceOf(LeetCodeAuthError);
    expect(await store.get()).toBeNull();
  });

  it('signs out and removes the persisted session', async () => {
    const store = new MemorySessionStore();
    const auth = new AuthService(store, makeApi(), silentLogger);
    await auth.signIn(SESSION);
    await auth.signOut();
    expect(auth.getCachedSession()).toBeNull();
    expect(await store.get()).toBeNull();
  });

  it('restores a persisted session into memory', async () => {
    const store = new MemorySessionStore();
    await store.set(SESSION);
    const auth = new AuthService(store, makeApi(), silentLogger);
    await auth.restore();
    expect(auth.getCachedSession()).toEqual(SESSION);
  });

  it('requireSession throws a friendly error when signed out', () => {
    const auth = new AuthService(new MemorySessionStore(), makeApi(), silentLogger);
    const error = ((): unknown => {
      try {
        auth.requireSession();
      } catch (e) {
        return e;
      }
      return undefined;
    })();
    expect(error).toBeInstanceOf(LeetBroError);
    expect((error as LeetBroError).userMessage).toContain('Sign In');
  });

  it('keeps last known state when the network check fails', async () => {
    const api = makeApi();
    const auth = new AuthService(new MemorySessionStore(), api, silentLogger);
    await auth.signIn(SESSION);
    (api.getUserStatus as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('network down'));
    const state = await auth.getState();
    expect(state).toEqual({ signedIn: true, username: 'bro' });
  });

  it('emits change events on sign-in and sign-out', async () => {
    const auth = new AuthService(new MemorySessionStore(), makeApi(), silentLogger);
    const changes: Array<{ signedIn: boolean }> = [];
    const listener = auth.onDidChange((state) => changes.push(state));
    await auth.signIn(SESSION);
    await auth.signOut();
    listener.dispose();
    expect(changes).toHaveLength(2);
    expect(changes[0]?.signedIn).toBe(true);
    expect(changes[1]?.signedIn).toBe(false);
  });
});
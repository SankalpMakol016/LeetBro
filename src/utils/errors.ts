export type ErrorCode =
  | 'not-signed-in'
  | 'session-invalid'
  | 'network'
  | 'timeout'
  | 'rate-limit'
  | 'api'
  | 'parse'
  | 'cloudflare'
  | 'no-workspace'
  | 'problem-not-found'
  | 'not-a-solution-file'
  | 'language-not-supported'
  | 'cancelled'
  | 'unknown';

/**
 * Marker implemented by all errors that carry a user-facing message.
 * Kept in `utils` (no vscode imports) so both the LeetCode layer and the
 * services can produce errors the UI knows how to display.
 */
export interface UserFacingError {
  readonly code: ErrorCode;
  readonly userMessage: string;
}

export function isUserFacingError(value: unknown): value is UserFacingError {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as UserFacingError).userMessage === 'string' &&
    typeof (value as UserFacingError).code === 'string'
  );
}

/** Application-level error with a message safe to show to the user. */
export class LeetBroError extends Error implements UserFacingError {
  constructor(
    message: string,
    public readonly code: ErrorCode,
    public readonly userMessage: string = message,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'LeetBroError';
  }
}

/** Extracts a user-safe message and a debug detail string from any thrown value. */
export function describeError(error: unknown): { userMessage: string; detail: string } {
  if (isUserFacingError(error)) {
    const detail = error instanceof Error ? error.message : String(error);
    return { userMessage: error.userMessage, detail };
  }
  if (error instanceof Error) {
    return { userMessage: error.message, detail: `${error.message}${error.stack ? `\n${error.stack}` : ''}` };
  }
  return { userMessage: String(error), detail: String(error) };
}
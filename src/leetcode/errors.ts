import type { ErrorCode, UserFacingError } from '../utils/errors';

interface LeetCodeErrorOptions {
  code?: ErrorCode;
  userMessage?: string;
  cause?: unknown;
  status?: number;
  body?: string;
}

/**
 * Base error for everything originating from the LeetCode integration.
 * The `userMessage` is safe to show to users; it never contains secrets.
 */
export class LeetCodeError extends Error implements UserFacingError {
  readonly code: ErrorCode;
  readonly userMessage: string;
  readonly status?: number;
  readonly body?: string;

  constructor(message: string, options: LeetCodeErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.name = 'LeetCodeError';
    this.code = options.code ?? 'api';
    this.userMessage = options.userMessage ?? message;
    this.status = options.status;
    this.body = options.body;
  }
}

export class LeetCodeAuthError extends LeetCodeError {
  constructor(message = 'Your LeetCode session is invalid or has expired.', options: LeetCodeErrorOptions = {}) {
    super(message, { ...options, code: 'session-invalid', userMessage: options.userMessage ?? 'Your LeetCode session is invalid or has expired. Please sign in again.' });
    this.name = 'LeetCodeAuthError';
  }
}

export class LeetCodeNetworkError extends LeetCodeError {
  constructor(message = 'Could not reach LeetCode. Check your network connection.', options: LeetCodeErrorOptions = {}) {
    super(message, { ...options, code: 'network', userMessage: options.userMessage ?? 'Could not reach LeetCode. Check your network connection.' });
    this.name = 'LeetCodeNetworkError';
  }
}

export class LeetCodeTimeoutError extends LeetCodeError {
  constructor(message = 'The request timed out.', options: LeetCodeErrorOptions = {}) {
    super(message, { ...options, code: 'timeout', userMessage: options.userMessage ?? 'The request timed out. Please try again.' });
    this.name = 'LeetCodeTimeoutError';
  }
}

export class LeetCodeRateLimitError extends LeetCodeError {
  constructor(message = 'LeetCode is rate limiting requests. Please wait a moment and try again.', options: LeetCodeErrorOptions = {}) {
    super(message, { ...options, code: 'rate-limit', userMessage: options.userMessage ?? 'LeetCode is rate limiting requests. Please wait a moment and try again.' });
    this.name = 'LeetCodeRateLimitError';
  }
}

export class LeetCodeCloudflareError extends LeetCodeError {
  constructor(message = 'LeetCode challenged this request (Cloudflare). This usually means the session cookies are missing or no longer valid.', options: LeetCodeErrorOptions = {}) {
    super(message, { ...options, code: 'cloudflare', userMessage: options.userMessage ?? 'LeetCode challenged this request (Cloudflare). Please sign in again with a fresh session cookie.' });
    this.name = 'LeetCodeCloudflareError';
  }
}

export class LeetCodeApiError extends LeetCodeError {
  constructor(message: string, options: LeetCodeErrorOptions = {}) {
    super(message, { ...options, code: 'api', userMessage: options.userMessage ?? `LeetCode returned an unexpected response${options.status ? ` (HTTP ${options.status})` : ''}. Please try again.` });
    this.name = 'LeetCodeApiError';
  }
}

export class LeetCodeParseError extends LeetCodeError {
  constructor(message = 'LeetCode returned a response that could not be understood.', options: LeetCodeErrorOptions = {}) {
    super(message, { ...options, code: 'parse', userMessage: options.userMessage ?? 'LeetCode returned an unexpected response format. This may be caused by a change on LeetCode\u2019s side; please report the issue.' });
    this.name = 'LeetCodeParseError';
  }
}

export class LeetCodeCancelledError extends LeetCodeError {
  constructor(message = 'Operation cancelled.') {
    super(message, { code: 'cancelled', userMessage: message });
    this.name = 'LeetCodeCancelledError';
  }
}
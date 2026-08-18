import {
  LeetCodeApiError,
  LeetCodeAuthError,
  LeetCodeCloudflareError,
  LeetCodeNetworkError,
  LeetCodeParseError,
  LeetCodeRateLimitError,
  LeetCodeTimeoutError,
} from './errors';

export interface HttpRequestOptions {
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
}

export interface HttpResponse {
  status: number;
  body: string;
  contentType: string;
}

export interface HttpClientOptions {
  baseUrl: string;
  defaultHeaders?: Record<string, string>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const DEFAULT_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
};

/** Thin fetch wrapper: timeouts, error classification, no vscode imports. */
export class HttpClient {
  private readonly defaultTimeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: HttpClientOptions) {
    this.defaultTimeoutMs = options.timeoutMs ?? 30_000;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async request(path: string, options: HttpRequestOptions = {}): Promise<HttpResponse> {
    const url = `${this.options.baseUrl}${path}`;
    const timeoutMs = options.timeoutMs ?? this.defaultTimeoutMs;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const headers: Record<string, string> = {
      ...DEFAULT_HEADERS,
      ...this.options.defaultHeaders,
      ...options.headers,
    };

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        method: options.method ?? 'GET',
        headers,
        body: options.body,
        signal: controller.signal,
        redirect: 'follow',
      });
    } catch (error) {
      if (isAbortError(error)) {
        throw new LeetCodeTimeoutError('Request timed out.', { cause: error });
      }
      throw new LeetCodeNetworkError('Could not reach LeetCode.', { cause: error });
    } finally {
      clearTimeout(timer);
    }

    const body = await response.text();
    const contentType = response.headers.get('content-type') ?? '';

    if (contentType.startsWith('text/html')) {
      throw new LeetCodeCloudflareError();
    }

    if (!response.ok) {
      throw classifyHttpError(response.status, body);
    }

    return { status: response.status, body, contentType };
  }
}

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new LeetCodeParseError(`Invalid JSON response: ${truncateForLog(text, 200)}`);
  }
}

function classifyHttpError(status: number, body: string): LeetCodeApiError {
  const snippet = truncateForLog(body, 200);
  if (status === 401 || status === 403) {
    return new LeetCodeAuthError(`HTTP ${status}: ${snippet}`);
  }
  if (status === 429) {
    return new LeetCodeRateLimitError();
  }
  return new LeetCodeApiError(`HTTP ${status}: ${snippet}`, { status });
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function truncateForLog(text: string, maxLength: number): string {
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}
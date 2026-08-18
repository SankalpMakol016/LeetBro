import { describe, expect, it, vi } from 'vitest';
import { HttpClient } from '../../../src/leetcode/httpClient';
import {
  LeetCodeAuthError,
  LeetCodeCloudflareError,
  LeetCodeNetworkError,
  LeetCodeRateLimitError,
  LeetCodeTimeoutError,
} from '../../../src/leetcode/errors';

function makeClient(fetchImpl: typeof fetch): HttpClient {
  return new HttpClient({ baseUrl: 'https://leetcode.com', fetchImpl });
}

describe('HttpClient', () => {
  it('returns status, body and content type for successful requests', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response('{"ok":true}', { status: 200, headers: { 'Content-Type': 'application/json' } }),
    );
    const response = await makeClient(fetchImpl).request('/graphql');
    expect(response.status).toBe(200);
    expect(response.body).toBe('{"ok":true}');
    expect(response.contentType).toContain('application/json');
  });

  it('classifies 401/403 as auth errors', async () => {
    const fetchImpl = vi.fn(async () => new Response('forbidden', { status: 403 }));
    await expect(makeClient(fetchImpl).request('/x')).rejects.toBeInstanceOf(LeetCodeAuthError);
  });

  it('classifies 429 as a rate limit error', async () => {
    const fetchImpl = vi.fn(async () => new Response('slow down', { status: 429 }));
    await expect(makeClient(fetchImpl).request('/x')).rejects.toBeInstanceOf(LeetCodeRateLimitError);
  });

  it('classifies HTML responses as Cloudflare challenges', async () => {
    const fetchImpl = vi.fn(
      async () => new Response('<!DOCTYPE html><html>Just a moment...</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
    );
    await expect(makeClient(fetchImpl).request('/x')).rejects.toBeInstanceOf(LeetCodeCloudflareError);
  });

  it('maps aborted requests to timeout errors', async () => {
    const fetchImpl = vi.fn(async (_url: unknown, init?: RequestInit) => {
      await new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      });
    }) as unknown as typeof fetch;
    const client = new HttpClient({ baseUrl: 'https://leetcode.com', fetchImpl, timeoutMs: 20 });
    await expect(client.request('/x')).rejects.toBeInstanceOf(LeetCodeTimeoutError);
  });

  it('maps network failures to network errors', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('fetch failed');
    });
    await expect(makeClient(fetchImpl).request('/x')).rejects.toBeInstanceOf(LeetCodeNetworkError);
  });

  it('sends method, body and headers as provided', async () => {
    const fetchImpl = vi.fn(async () => new Response('ok', { status: 200 }));
    const client = makeClient(fetchImpl);
    await client.request('/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: 'LEETCODE_SESSION=abc' },
      body: '{"query":"q"}',
    });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://leetcode.com/graphql');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"query":"q"}');
    expect((init.headers as Record<string, string>)['Cookie']).toBe('LEETCODE_SESSION=abc');
  });
});
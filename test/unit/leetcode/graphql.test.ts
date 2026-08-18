import { describe, expect, it, vi } from 'vitest';
import { HttpClient } from '../../../src/leetcode/httpClient';
import { graphqlRequest } from '../../../src/leetcode/graphql';
import {
  LeetCodeApiError,
  LeetCodeParseError,
} from '../../../src/leetcode/errors';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeClient(fetchImpl: typeof fetch): HttpClient {
  return new HttpClient({ baseUrl: 'https://leetcode.com', fetchImpl });
}

describe('graphqlRequest', () => {
  it('returns the data payload on success', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ data: { answer: 42 } }));
    const result = await graphqlRequest<{ answer: number }>(makeClient(fetchImpl), 'query { x }');
    expect(result).toEqual({ answer: 42 });
  });

  it('throws a typed error when GraphQL reports errors', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ data: null, errors: [{ message: 'Oops' }] }),
    );
    await expect(
      graphqlRequest(makeClient(fetchImpl), 'query { x }'),
    ).rejects.toMatchObject({ code: 'api' });
    await expect(
      graphqlRequest(makeClient(fetchImpl), 'query { x }'),
    ).rejects.toThrow(/Oops/);
  });

  it('throws a parse error when data is missing', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ nothing: true }));
    await expect(
      graphqlRequest(makeClient(fetchImpl), 'query { x }'),
    ).rejects.toBeInstanceOf(LeetCodeParseError);
  });

  it('throws a parse error on invalid JSON', async () => {
    const fetchImpl = vi.fn(
      async () => new Response('not json', { status: 200, headers: { 'Content-Type': 'application/json' } }),
    );
    await expect(
      graphqlRequest(makeClient(fetchImpl), 'query { x }'),
    ).rejects.toBeInstanceOf(LeetCodeParseError);
  });

  it('propagates HTTP errors', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ error: 'bad' }, 500));
    await expect(
      graphqlRequest(makeClient(fetchImpl), 'query { x }'),
    ).rejects.toBeInstanceOf(LeetCodeApiError);
  });
});
import { LeetCodeApiError, LeetCodeParseError } from './errors';
import type { HttpClient } from './httpClient';
import { parseJson } from './httpClient';
import type { RawGraphQLErrorResponse } from './apiTypes';

/**
 * Sends a GraphQL request and returns the `data` payload.
 * GraphQL-level errors and malformed responses become typed LeetCodeErrors.
 */
export async function graphqlRequest<T>(
  client: HttpClient,
  query: string,
  variables?: object,
  options?: { headers?: Record<string, string>; timeoutMs?: number },
): Promise<T> {
  const response = await client.request('/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    body: JSON.stringify({ query, variables }),
    timeoutMs: options?.timeoutMs,
  });

  const json = parseJson(response.body) as RawGraphQLErrorResponse & { data?: unknown };

  if (json === null || typeof json !== 'object') {
    throw new LeetCodeParseError('GraphQL response was not an object.');
  }

  if (Array.isArray(json.errors) && json.errors.length > 0) {
    const message = json.errors[0]?.message ?? 'Unknown GraphQL error';
    throw new LeetCodeApiError(`GraphQL error: ${message}`, {
      status: response.status,
      body: response.body,
    });
  }

  if (typeof json.data === 'undefined') {
    throw new LeetCodeParseError('GraphQL response is missing the "data" field.');
  }

  return json.data as T;
}
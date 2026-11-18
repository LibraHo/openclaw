// Memory Host SDK module implements post json behavior.
import { formatErrorMessage } from "./error-utils.js";
import type { SsrFPolicy } from "./openclaw-runtime-network.js";
import { withRemoteHttpResponse } from "./remote-http.js";
import {
  formatMemoryHostErrorPreview,
  readMemoryHostResponseTextSnippet,
  readResponseJsonWithLimit,
} from "./response-snippet.js";

// Shared JSON POST helper for guarded remote memory provider calls.

/** POST JSON, parse bounded response JSON, and attach status metadata when requested. */
export async function postJson<T>(params: {
  url: string;
  headers: Record<string, string>;
  ssrfPolicy?: SsrFPolicy;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  body: unknown;
  errorPrefix: string;
  attachStatus?: boolean;
  captureErrorBody?: boolean;
  maxResponseBytes?: number;
  parse: (payload: unknown) => T | Promise<T>;
}): Promise<T> {
  return await withRemoteHttpResponse({
    url: params.url,
    ssrfPolicy: params.ssrfPolicy,
    fetchImpl: params.fetchImpl,
    signal: params.signal,
    init: {
      method: "POST",
      headers: params.headers,
      body: JSON.stringify(params.body),
    },
    onResponse: async (res) => {
      if (!res.ok) {
        const keepErrorBody = params.captureErrorBody && res.status === 400;
        const text = await readMemoryHostResponseTextSnippet(res, {
          signal: params.signal,
          ...(keepErrorBody ? { maxChars: 4_000 } : {}),
        });
        const preview = keepErrorBody ? formatMemoryHostErrorPreview(text) : text;
        const err = new Error(
          `${params.errorPrefix}: ${res.status} ${formatErrorMessage(preview)}`,
        ) as Error & {
          status?: number;
        };
        if (params.attachStatus) {
          err.status = res.status;
        }
        if (keepErrorBody && text !== preview) {
          Object.defineProperty(err, "errorBody", { value: text });
        }
        throw err;
      }
      const payload = await readResponseJsonWithLimit(res, {
        errorPrefix: params.errorPrefix,
        maxBytes: params.maxResponseBytes,
        signal: params.signal,
      });
      return await params.parse(payload);
    },
  });
}

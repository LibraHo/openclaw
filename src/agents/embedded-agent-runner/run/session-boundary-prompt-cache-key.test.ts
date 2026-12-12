import { describe, expect, it } from "vitest";
import { resolveSessionBoundaryPromptCacheKey } from "./session-boundary-prompt-cache-key.js";

describe("resolveSessionBoundaryPromptCacheKey", () => {
  const route = {
    agentId: "invest",
    provider: "openai",
    modelId: "gpt-test",
    baseUrl: "https://api.openai.com/v1",
    authProfileId: "profile-private",
  };
  const input = { api: "openai-responses", sessionId: "s1", boundaryCount: 1, route };

  it("reuses a scoped prefix across sessions and boundaries without exposing raw routing labels", () => {
    const key = resolveSessionBoundaryPromptCacheKey(input);
    expect(key).toMatch(/^openclaw-route-[a-f0-9]{32}$/u);
    expect(
      resolveSessionBoundaryPromptCacheKey({ ...input, sessionId: "s2", boundaryCount: 4 }),
    ).toBe(key);
    expect(resolveSessionBoundaryPromptCacheKey({ ...input, promptCacheKey: " cron-key " })).toBe(
      "cron-key",
    );
    expect(
      resolveSessionBoundaryPromptCacheKey({ ...input, api: "anthropic-messages" }),
    ).toBeUndefined();
  });

  it("isolates each agent, provider, transport, endpoint, model and auth profile", () => {
    const variants = [
      {},
      { agentId: "main" },
      { provider: "openai-codex" },
      { baseUrl: "https://api.openai.com/v2" },
      { modelId: "gpt-alt" },
      { authProfileId: "another-profile" },
    ];
    const keys = variants.map((change) =>
      resolveSessionBoundaryPromptCacheKey({ ...input, route: { ...route, ...change } }),
    );
    keys.push(resolveSessionBoundaryPromptCacheKey({ ...input, api: "openai-completions" }));
    expect(new Set(keys).size).toEqual(keys.length);
  });

  it("retains lifecycle keys for unscoped, invalid and proxy endpoints", () => {
    for (const change of [
      { authProfileId: undefined },
      { agentId: "" },
      { provider: "proxy" },
      { baseUrl: "invalid" },
      { baseUrl: "https://api.openai.com.example/v1" },
      { baseUrl: "http://api.openai.com/v1" },
    ]) {
      expect(
        resolveSessionBoundaryPromptCacheKey({ ...input, route: { ...route, ...change } }),
      ).toBe("s1:1");
    }
  });

  it("is stable within a lifecycle window and changes across reset or compaction boundaries", () => {
    const resolve = (boundaryCount: number) =>
      resolveSessionBoundaryPromptCacheKey({
        api: "openai-responses",
        boundaryCount,
        sessionId: "session-1",
      });

    expect([resolve(0), resolve(0), resolve(1), resolve(2)]).toEqual([
      "session-1:0",
      "session-1:0",
      "session-1:1",
      "session-1:2",
    ]);
  });

  it("preserves an explicit caller cache key", () => {
    expect(
      resolveSessionBoundaryPromptCacheKey({
        api: "openai-responses",
        boundaryCount: 4,
        promptCacheKey: "caller-key",
        sessionId: "session-1",
      }),
    ).toBe("caller-key");
  });

  it("keeps long Unicode derived keys distinct across boundaries within the 64-char limit", () => {
    const longSessionId = `internal-session-effects-${"🦞".repeat(64)}`;
    const keys = [0, 1, 2].map((boundaryCount) =>
      resolveSessionBoundaryPromptCacheKey({
        api: "openai-responses",
        boundaryCount,
        sessionId: longSessionId,
      }),
    );

    expect(new Set(keys).size).toBe(keys.length);
    for (const [boundaryCount, key] of keys.entries()) {
      expect(key).toBeDefined();
      expect(Array.from(key ?? "").length).toBeLessThanOrEqual(64);
      expect(key?.endsWith(`:${boundaryCount}`)).toBe(true);
    }
  });
});

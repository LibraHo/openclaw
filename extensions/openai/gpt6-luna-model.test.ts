import type { ProviderResolveDynamicModelContext } from "openclaw/plugin-sdk/plugin-entry";
import { describe, expect, it } from "vitest";
import { buildOpenAIProvider } from "./openai-provider.js";
import manifest from "./openclaw.plugin.json" with { type: "json" };
import { resolveModelRoutes } from "./provider-policy-api.js";
import { resolveUnifiedOpenAIThinkingProfile } from "./thinking-policy.js";

const id = "gpt-6-luna";
const efforts = ["none", "low", "medium", "high", "xhigh", "max"];
const modelRegistry: ProviderResolveDynamicModelContext["modelRegistry"] = {
  find: () => undefined,
  getAll: () => [],
  getAvailable: () => [],
  hasConfiguredAuth: () => false,
};

describe("GPT-6 Luna", () => {
  it("declares the distinct model and its official capabilities", () => {
    const models = manifest.modelCatalog.providers.openai.models;
    expect(models.find((model) => model.id === id)).toMatchObject({
      name: "GPT-6 Luna",
      input: ["text", "image"],
      contextWindow: 1_050_000,
      contextTokens: 272_000,
      maxTokens: 128_000,
      cost: { input: 0.1, cacheRead: 0.01, cacheWrite: 0.125, output: 0.5 },
      thinkingLevelMap: { off: "none" },
      compat: { supportedReasoningEfforts: efforts },
    });
    expect(models.some((model) => model.id === "gpt-6.1-luna")).toBe(false);
  });

  it("resolves Platform and subscription routes", () => {
    expect(resolveModelRoutes({ provider: "openai", modelId: id, env: {} })).toMatchObject({
      kind: "routes",
      routes: [
        { api: "openai-responses", authRequirement: "api-key" },
        { api: "openai-chatgpt-responses", authRequirement: "subscription" },
      ],
    });
  });

  it.each([
    ["openai-responses", "https://api.openai.com/v1"],
    ["openai-chatgpt-responses", "https://chatgpt.com/backend-api/codex"],
  ] as const)("materializes Luna directly on %s", (api, baseUrl) => {
    expect(
      buildOpenAIProvider().resolveDynamicModel?.({
        provider: "openai",
        modelId: id,
        providerConfig: { api, baseUrl, models: [] },
        modelRegistry,
      }),
    ).toMatchObject({ id, api, baseUrl, compat: { supportedReasoningEfforts: efforts } });
  });

  it("uses the Platform default effort and honors the native runtime's advertised efforts", () => {
    expect(resolveUnifiedOpenAIThinkingProfile(id, "openclaw")).toEqual({
      levels: ["off", ...efforts.slice(1)].map((id) => ({ id })),
      defaultLevel: "medium",
    });
    expect(
      resolveUnifiedOpenAIThinkingProfile(id, "codex", { supportedReasoningEfforts: ["low"] }),
    ).toEqual({ levels: [{ id: "off" }, { id: "low" }] });
  });
});

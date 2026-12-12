import type { ProviderResolveDynamicModelContext } from "openclaw/plugin-sdk/plugin-entry";
import { describe, expect, it } from "vitest";
import { OPENAI_DEFAULT_MODEL } from "./default-models.js";
import { isOpenAIDualRouteModelId } from "./model-route-contract.js";
import { buildOpenAIProvider } from "./openai-provider.js";
import manifest from "./openclaw.plugin.json" with { type: "json" };
import { resolveModelRoutes } from "./provider-policy-api.js";
import { resolveUnifiedOpenAIThinkingProfile } from "./thinking-policy.js";

const efforts = ["low", "medium", "high", "xhigh", "max"];
const modelRegistry: ProviderResolveDynamicModelContext["modelRegistry"] = {
  find: () => undefined,
  getAll: () => [],
  getAvailable: () => [],
  hasConfiguredAuth: () => false,
};

describe.each([
  { id: "gpt-6.3-astra", name: "GPT-6.3 Astra", input: 8, output: 40 },
  { id: "gpt-6.2-sol", name: "GPT-6.2 Sol", input: 2, output: 10 },
  { id: "gpt-6.2-astra", name: "GPT-6.2 Astra", input: 8, output: 40 },
])("$name", ({ id, name, input, output }) => {
  it("declares exact catalog metadata and preserves setup defaults", () => {
    expect(
      manifest.modelCatalog.providers.openai.models.find((model) => model.id === id),
    ).toMatchObject({
      id,
      name,
      input: ["text", "image"],
      contextWindow: 1_050_000,
      contextTokens: 272_000,
      maxTokens: 128_000,
      cost: { input, output, cacheRead: input / 20, cacheWrite: input * 1.25 },
      thinkingLevelMap: { off: null, minimal: "low" },
      compat: { supportedReasoningEfforts: efforts, supportsTemperature: false },
    });
    expect(OPENAI_DEFAULT_MODEL).toBe("openai/gpt-5.6-sol");
    expect(manifest.modelCatalog.providers.openai.defaultUtilityModel).toBe("gpt-5.6-luna");
  });

  it("offers account-specific Platform and subscription routes", () => {
    expect(isOpenAIDualRouteModelId(id)).toBe(true);
    const routes = resolveModelRoutes({ provider: "openai", modelId: id, env: {} });
    expect(routes).toMatchObject({
      kind: "routes",
      routes: [
        { api: "openai-responses", authRequirement: "api-key" },
        { api: "openai-chatgpt-responses", authRequirement: "subscription" },
      ],
    });
  });

  it("keeps tools on Responses for the official Platform but preserves custom adapters", () => {
    for (const [baseUrl, api] of [
      ["https://api.openai.com/v1", "openai-responses"],
      ["https://proxy.example/v1", "openai-completions"],
    ] as const) {
      const config = {
        models: {
          providers: { openai: { api: "openai-completions" as const, baseUrl, models: [] } },
        },
      };
      const routes = resolveModelRoutes({
        provider: "openai",
        modelId: id,
        configuredProvider: config.models.providers.openai,
        env: {},
      });
      expect(routes).toMatchObject({
        kind: "routes",
        routes: [{ api, baseUrl, authRequirement: "api-key" }],
      });
      const normalized = buildOpenAIProvider().normalizeTransport?.({
        provider: "openai",
        modelId: id,
        api: "openai-completions",
        baseUrl,
        config,
      });
      expect(normalized?.api ?? "openai-completions").toBe(api);
    }
  });

  it.each([
    ["openai-responses", "https://api.openai.com/v1"],
    ["openai-chatgpt-responses", "https://chatgpt.com/backend-api/codex"],
  ] as const)("materializes exact model metadata on %s", (api, baseUrl) => {
    const model = buildOpenAIProvider().resolveDynamicModel?.({
      provider: "openai",
      modelId: id,
      providerConfig: { api, baseUrl, models: [] },
      modelRegistry,
    });
    expect(model).toMatchObject({
      id,
      api,
      baseUrl,
      contextWindow: 1_050_000,
      contextTokens: 272_000,
      maxTokens: 128_000,
      cost: { input, output },
      compat: { supportedReasoningEfforts: efforts },
    });
  });

  it("uses medium by default when available and honors observed native efforts", () => {
    expect(resolveUnifiedOpenAIThinkingProfile(id, "openclaw")).toEqual({
      levels: ["off", ...efforts].map((level) => ({ id: level })),
      defaultLevel: "medium",
    });
    expect(
      resolveUnifiedOpenAIThinkingProfile(id, "codex", {
        supportedReasoningEfforts: ["low", "ultra"],
      }),
    ).toEqual({ levels: [{ id: "off" }, { id: "low" }, { id: "ultra" }] });
    expect(
      resolveUnifiedOpenAIThinkingProfile(id, "codex", { supportedReasoningEfforts: [] }),
    ).toEqual({ levels: [{ id: "off" }] });
  });
});

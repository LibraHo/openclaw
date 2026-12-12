import { OPENAI_PROMPT_CACHE_KEY_MAX_LENGTH } from "@openclaw/ai/providers";
import { sha256HexPrefixCore } from "../../../infra/crypto-digest.js";

type PromptCacheRoute = {
  agentId: string;
  provider: string;
  modelId: string;
  baseUrl?: string;
  authProfileId?: string;
};

function canShareOpenAIPrefix(route: PromptCacheRoute): boolean {
  if (!route.agentId || !route.modelId || !route.authProfileId?.trim()) {
    return false;
  }
  if (route.provider !== "openai" && route.provider !== "openai-codex") {
    return false;
  }
  const origin = route.baseUrl && URL.parse(route.baseUrl)?.origin;
  return origin === "https://api.openai.com" || origin === "https://chatgpt.com";
}

export function resolveSessionBoundaryPromptCacheKey(params: {
  api: string;
  boundaryCount: number;
  promptCacheKey?: string;
  route?: PromptCacheRoute;
  sessionId: string;
}): string | undefined {
  const explicit = params.promptCacheKey?.trim();
  if (explicit) {
    return explicit;
  }
  const usesOpenAIPromptCacheKey =
    params.api === "openai-completions" ||
    params.api === "openai-responses" ||
    params.api.includes("openai");
  if (!usesOpenAIPromptCacheKey) {
    return undefined;
  }
  // This controls provider prefix affinity only. Session identity, transcript
  // boundaries, and explicit keys (including isolated cron runs) stay intact.
  const route = params.route;
  if (route && canShareOpenAIPrefix(route)) {
    const scope = JSON.stringify([
      route.agentId,
      route.provider,
      params.api,
      route.baseUrl,
      route.modelId,
      route.authProfileId,
    ]);
    return `openclaw-route-${sha256HexPrefixCore(scope, 32)}`;
  }
  // Reserve the lifecycle suffix inside OpenAI's 64-code-point limit for proxy runtimes.
  const suffix = `:${params.boundaryCount}`;
  const maxSessionIdLength = OPENAI_PROMPT_CACHE_KEY_MAX_LENGTH - suffix.length;
  return `${Array.from(params.sessionId).slice(0, maxSessionIdLength).join("")}${suffix}`;
}

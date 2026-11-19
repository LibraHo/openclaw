import path from "node:path";
import { truncateUtf16Safe } from "@openclaw/normalization-core/utf16-slice";
import { Type } from "typebox";
import { readLocalFileSafely } from "../infra/fs-safe.js";
import {
  hasUnavailableSkillSecretOwners,
  isSkillSecretOwnerUnavailable,
} from "../skills/loading/config.js";
import type { Skill } from "../skills/loading/skill-contract.js";
import type { SkillSnapshot } from "../skills/types.js";
import { DEFAULT_CONTEXT_TOKENS } from "./defaults.js";
import type { SandboxFsBridge } from "./sandbox/fs-bridge.types.js";
import { resolveToolResultBudget, toolResultFitsBudget } from "./tool-result-limits.js";
import {
  buildLexicalIndex,
  scoreLexical,
  tokenizeDocument,
  tokenizeQuery,
} from "./tool-search-ranking.js";
import { asToolParamsRecord, type AnyAgentTool, jsonResult } from "./tools/common.js";

const MAX_INSTRUCTION_BYTES = 256 * 1024;
const MAX_DESCRIPTION_CHARS = 512;

type SkillToolSandbox = true | { bridge: SandboxFsBridge; cwd: string };

export function createInstalledSkillTools(options: {
  snapshot?: SkillSnapshot;
  sandbox?: SkillToolSandbox;
  contextWindowTokens?: number;
}): AnyAgentTool[] {
  const { snapshot, sandbox } = options;
  if (!snapshot?.resolvedSkills?.length || sandbox === true) {
    return [];
  }
  const identities = new Map(snapshot.skills.map(({ name, skillKey }) => [name, skillKey]));
  const catalog = new Map<string, Skill>();
  for (const skill of snapshot.resolvedSkills) {
    if (
      !skill.disableModelInvocation &&
      identities.has(skill.name) &&
      path.isAbsolute(skill.filePath) &&
      path.basename(skill.filePath) === "SKILL.md"
    ) {
      catalog.set(skill.name, skill);
    }
  }
  if (catalog.size === 0) {
    return [];
  }
  const isAvailable = (skill: Skill): boolean => {
    const key = identities.get(skill.name);
    return key ? !isSkillSecretOwnerUnavailable(key) : !hasUnavailableSkillSecretOwners();
  };
  const indexDocuments = () =>
    buildLexicalIndex(
      [...catalog.values()].map((skill) => ({
        value: skill,
        terms: tokenizeDocument(
          `${skill.name} ${skill.name} ${truncateUtf16Safe(skill.description, MAX_DESCRIPTION_CHARS)}`,
        ),
      })),
    );
  let index: ReturnType<typeof indexDocuments> | undefined;
  const resultBudget =
    resolveToolResultBudget(options.contextWindowTokens) ??
    resolveToolResultBudget(DEFAULT_CONTEXT_TOKENS);

  return [
    {
      name: "skills_search",
      label: "Search installed skills",
      catalogMode: "direct-only",
      description:
        "Find eligible installed skills by name or description, including skills omitted from the prompt directory. Use skills_read with an exact name to load instructions.",
      parameters: Type.Object({
        query: Type.String({ minLength: 1, maxLength: 512 }),
        limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 20 })),
      }),
      execute: async (_toolCallId, args, signal) => {
        signal?.throwIfAborted();
        const { query: requestedQuery, limit: requestedLimit } = asToolParamsRecord(args);
        const query = typeof requestedQuery === "string" ? requestedQuery.trim().slice(0, 512) : "";
        const limit =
          typeof requestedLimit === "number" && Number.isInteger(requestedLimit)
            ? Math.min(20, Math.max(1, requestedLimit))
            : 10;
        index ??= indexDocuments();
        const skills = scoreLexical(index, tokenizeQuery(query))
          .filter(({ value }) => isAvailable(value))
          .toSorted(
            (a, b) =>
              Number(b.value.name === query) - Number(a.value.name === query) ||
              Number(b.matchedLiteral) - Number(a.matchedLiteral) ||
              b.score - a.score ||
              a.value.name.localeCompare(b.value.name),
          )
          .slice(0, limit)
          .map(({ value }) => ({
            name: value.name,
            description: truncateUtf16Safe(value.description, MAX_DESCRIPTION_CHARS),
          }));
        return jsonResult({ skills });
      },
    },
    {
      name: "skills_read",
      label: "Read installed skill",
      catalogMode: "direct-only",
      description:
        "Read complete instructions for an eligible installed skill by its exact name. A known skill name does not require search first.",
      parameters: Type.Object({ name: Type.String({ minLength: 1, maxLength: 256 }) }),
      execute: async (_toolCallId, args, signal) => {
        signal?.throwIfAborted();
        const { name } = asToolParamsRecord(args);
        const skill = typeof name === "string" ? catalog.get(name) : undefined;
        if (!skill || !isAvailable(skill)) {
          throw new Error("Provide the exact name of an available installed skill.");
        }
        const buffer = sandbox
          ? await sandbox.bridge.readFile({
              filePath: skill.filePath,
              cwd: sandbox.cwd,
              signal,
              maxBytes: MAX_INSTRUCTION_BYTES,
            })
          : (
              await readLocalFileSafely({
                filePath: skill.filePath,
                maxBytes: MAX_INSTRUCTION_BYTES,
              })
            ).buffer;
        signal?.throwIfAborted();
        if (!isAvailable(skill) || buffer.length > MAX_INSTRUCTION_BYTES) {
          throw new Error("Complete instructions are unavailable for this skill.");
        }
        const text = buffer.toString("utf8");
        if (!toolResultFitsBudget(text, resultBudget)) {
          throw new Error(
            "The complete skill instructions exceed this model's tool output budget.",
          );
        }
        return {
          content: [{ type: "text", text }],
          details: { name: skill.name, location: skill.filePath },
        };
      },
    },
  ];
}

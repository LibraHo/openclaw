import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSyntheticSourceInfo, type Skill } from "../skills/loading/skill-contract.js";
import type { SkillSnapshot } from "../skills/types.js";
import { resolveSandboxInstalledSkillSnapshot } from "./embedded-agent-runner/sandbox-skills.js";
import { createInstalledSkillTools } from "./installed-skill-tools.js";
import type { SandboxContext } from "./sandbox/types.js";

let directory: string | undefined;

afterEach(async () => {
  if (directory) {
    await fs.rm(directory, { recursive: true, force: true });
    directory = undefined;
  }
});

async function setup() {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), "openclaw-installed-skill-"));
  const snapshot: SkillSnapshot = { prompt: "", skills: [], resolvedSkills: [] };
  for (const [name, description, disableModelInvocation] of [
    ["release-guide", "Compile and publish a project", false],
    ["portfolio-guide", "Track equity allocations", false],
    ["manual-only", "Track equity allocations", true],
  ] as const) {
    const baseDir = path.join(directory, name);
    await fs.mkdir(baseDir);
    const filePath = path.join(baseDir, "SKILL.md");
    await fs.writeFile(filePath, `# ${name}\nComplete instructions.\n`);
    const skill: Skill = {
      name,
      description,
      disableModelInvocation,
      filePath,
      baseDir,
      source: "test",
      sourceInfo: createSyntheticSourceInfo(filePath, { source: "test", baseDir }),
    };
    snapshot.skills.push({ name, skillKey: name });
    snapshot.resolvedSkills?.push(skill);
  }
  return snapshot;
}

describe("installed skill tools", () => {
  it("finds skills past the prompt budget by metadata and reads an exact name", async () => {
    const snapshot = await setup();
    const [search, read] = createInstalledSkillTools({ snapshot });
    const found = await search.execute("search", { query: "equity allocations" });
    expect(found.details).toEqual({
      skills: [{ name: "portfolio-guide", description: "Track equity allocations" }],
    });
    const result = await read.execute("read", { name: "portfolio-guide" });
    expect(result.content).toEqual([
      { type: "text", text: "# portfolio-guide\nComplete instructions.\n" },
    ]);
    for (const name of ["portfolio", "manual-only", "../portfolio-guide/SKILL.md"]) {
      await expect(read.execute("invalid", { name })).rejects.toThrow("available installed skill");
    }
  });

  it("never falls back to host reads if sandbox access is unavailable", async () => {
    const snapshot = await setup();
    expect(createInstalledSkillTools({ snapshot, sandbox: true })).toEqual([]);
  });

  it("limits sandbox discovery and reads to delivered instructions", async () => {
    const snapshot = await setup();
    const bridge = { readFile: vi.fn(async () => Buffer.from("Sandbox instructions.")) };
    const skillsWorkspaceDir = path.resolve("sandbox-skills-test");
    const sand = {
      enabled: true,
      agentWorkspaceDir: skillsWorkspaceDir,
      skillsWorkspaceDir,
      containerWorkdir: "/workspace",
      workspaceAccess: "rw",
      fsBridge: bridge,
      skillUsagePaths: [
        {
          readPath: path.join(skillsWorkspaceDir, "skills", "release-guide", "SKILL.md"),
          skillName: "release-guide",
        },
      ],
    } as unknown as SandboxContext;
    const [search, read] = createInstalledSkillTools({
      snapshot: resolveSandboxInstalledSkillSnapshot(snapshot, sand),
      sandbox: { bridge: sand.fsBridge!, cwd: sand.containerWorkdir },
    });
    expect((await search.execute("search", { query: "equity" })).details).toEqual({ skills: [] });
    expect((await read.execute("read", { name: "release-guide" })).content).toEqual([
      { type: "text", text: "Sandbox instructions." },
    ]);
    expect(bridge.readFile).toHaveBeenCalledWith({
      filePath: "/workspace/.openclaw/sandbox-skills/skills/release-guide/SKILL.md",
      cwd: "/workspace",
      maxBytes: 256 * 1024,
      signal: undefined,
    });
  });

  it("refuses an oversized file without returning partial instructions", async () => {
    const snapshot = await setup();
    const skill = snapshot.resolvedSkills?.[0];
    expect(skill).toBeDefined();
    await fs.writeFile(skill!.filePath, "a".repeat(256 * 1024 + 1));
    const [, read] = createInstalledSkillTools({ snapshot });
    await expect(read.execute("oversized", { name: "release-guide" })).rejects.toThrow();
  });

  it("refuses a valid-sized file when the model cannot receive it whole", async () => {
    const snapshot = await setup();
    const skill = snapshot.resolvedSkills?.[0];
    expect(skill).toBeDefined();
    await fs.writeFile(skill!.filePath, "a".repeat(5_000));
    const [, read] = createInstalledSkillTools({ snapshot, contextWindowTokens: 2_000 });
    await expect(read.execute("small-context", { name: "release-guide" })).rejects.toThrow(
      "complete skill instructions exceed",
    );
  });
});

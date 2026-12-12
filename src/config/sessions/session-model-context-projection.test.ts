import { describe, expect, it } from "vitest";
import { DEFAULT_MISSING_TOOL_RESULT_TEXT } from "../../../packages/agent-core/src/harness/session/tool-result-pairing.js";
import { executeSqliteQueryTakeFirstSync, getNodeSqliteKysely } from "../../infra/kysely-sync.js";
import { openNodeSqliteDatabase } from "../../infra/node-sqlite.js";
import { supportsSqliteJsonbEach } from "../../infra/sqlite-runtime-version.js";
import { projectModelContextNavigationSql } from "./session-model-context-projection.js";

describe("transcript navigation projection", () => {
  it("uses binary intermediates only on SQLite 3.51+ without changing the persisted format", () => {
    expect(
      ["3.44.6", "3.50.7", "3.51.0", "3.51.3", undefined, "unknown"].map(supportsSqliteJsonbEach),
    ).toEqual([false, false, true, true, false, false]);
  });

  it("preserves the text projection across compaction and tool pairing while stripping private bodies", () => {
    const database = openNodeSqliteDatabase(":memory:");
    try {
      const db = getNodeSqliteKysely(database);
      const privateBody = "PRIVATE".repeat(1000);
      const records = [
        {
          type: "message",
          id: "a",
          parentId: null,
          message: {
            role: "assistant",
            excludeFromContext: false,
            content: [
              { type: "toolCall", id: "call", name: "read", arguments: { path: privateBody } },
            ],
            providerReplay: { type: "checkpoint", data: privateBody },
            __openclaw: { upstreamUserText: privateBody },
          },
        },
        {
          type: "message",
          id: "b",
          parentId: "a",
          message: {
            role: "toolResult",
            toolCallId: "call",
            toolName: "read",
            isError: true,
            content: [{ type: "text", text: DEFAULT_MISSING_TOOL_RESULT_TEXT }],
            details: { privateBody },
          },
        },
        {
          type: "compaction",
          id: "c",
          parentId: "b",
          firstKeptEntryId: "a",
          tokensBefore: 123,
          summary: privateBody,
        },
        { type: "custom_message", id: "d", parentId: "c", display: true, content: [privateBody] },
        { type: "reset", id: "e", parentId: "d", reason: { nested: [false, null, 3] } },
      ];
      for (const record of records) {
        const project = (version?: string) =>
          db.selectNoFrom((eb) =>
            projectModelContextNavigationSql(eb.val(JSON.stringify(record)), version).as(
              "navigation",
            ),
          );
        const legacy = project("3.50.7");
        const runtime = project();
        expect(legacy.compile().sql).not.toContain("jsonb_");
        expect(runtime.compile().sql.includes("jsonb_each")).toBe(
          supportsSqliteJsonbEach(process.versions.sqlite),
        );
        const actual = executeSqliteQueryTakeFirstSync(database, runtime)?.navigation;
        expect(actual).toBe(executeSqliteQueryTakeFirstSync(database, legacy)?.navigation);
        expect(actual).not.toContain("PRIVATE");
      }
    } finally {
      database.close();
    }
  });
});

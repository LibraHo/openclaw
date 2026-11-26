import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { assertCronStateSchemaSupported } from "../commands/doctor/cron/schema-safety.js";
import * as gatewayLock from "../infra/gateway-lock.js";
import { openNodeSqliteDatabase } from "../infra/node-sqlite.js";
import { withTempDir } from "../test-utils/temp-dir.js";

const snapshotMocks = vi.hoisted(() => ({
  isolated: vi.fn(),
  inProcess: vi.fn(),
}));

vi.mock("../infra/sqlite-readonly-location.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../infra/sqlite-readonly-location.js")>();
  snapshotMocks.isolated.mockImplementation(actual.prepareSqliteReadOnlyLocationSync);
  snapshotMocks.inProcess.mockImplementation(actual.prepareSqliteReadOnlyLocationSyncInProcess);
  return {
    ...actual,
    prepareSqliteReadOnlyLocationSync: snapshotMocks.isolated,
    prepareSqliteReadOnlyLocationSyncInProcess: snapshotMocks.inProcess,
  };
});

const { withExistingOpenClawStateDatabaseArtifactPreservingReadOnly } =
  await import("./openclaw-state-db-readonly.js");
const { closeOpenClawStateDatabaseForTest, openOpenClawStateDatabase } =
  await import("./openclaw-state-db.js");

function createOptions(stateDir: string) {
  return {
    env: { OPENCLAW_STATE_DIR: stateDir, OPENCLAW_TEST_FAST: "1" },
    path: path.join(stateDir, "state", "openclaw.sqlite"),
  };
}

beforeEach(() => {
  snapshotMocks.isolated.mockClear();
  snapshotMocks.inProcess.mockClear();
});

afterEach(() => {
  closeOpenClawStateDatabaseForTest();
  vi.restoreAllMocks();
});

describe("artifact-preserving shared-state reads", () => {
  it("checks the committed live WAL without copying the verified Gateway state", async () => {
    await withTempDir("doctor-state-live-", async (stateDir) => {
      const options = createOptions(stateDir);
      openOpenClawStateDatabase(options);
      closeOpenClawStateDatabaseForTest();
      const writer = openNodeSqliteDatabase(options.path);
      const owner = vi.spyOn(gatewayLock, "readActiveGatewayLockIdentity").mockResolvedValue({
        pid: 123,
        port: 18789,
        createdAt: "2026-11-26T00:00:00Z",
      });
      try {
        writer.exec(
          "PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; PRAGMA user_version=9999",
        );
        expect(fs.existsSync(`${options.path}-wal`)).toBe(true);
        await expect(async () => await assertCronStateSchemaSupported(options.env)).rejects.toThrow(
          /9999/u,
        );
        expect(owner).toHaveBeenCalledOnce();
        expect(snapshotMocks.inProcess).not.toHaveBeenCalled();
        expect(snapshotMocks.isolated).not.toHaveBeenCalled();
        owner.mockResolvedValue(undefined);
        await expect(async () => await assertCronStateSchemaSupported(options.env)).rejects.toThrow(
          /9999/u,
        );
        expect(snapshotMocks.inProcess).toHaveBeenCalledOnce();
      } finally {
        writer.close();
      }
    });
  });

  it("prepares snapshots in-process when this process has no writable handle", async () => {
    await withTempDir("openclaw-state-readonly-in-process-", async (stateDir) => {
      const options = createOptions(stateDir);
      openOpenClawStateDatabase(options);
      closeOpenClawStateDatabaseForTest();

      expect(
        withExistingOpenClawStateDatabaseArtifactPreservingReadOnly(() => "read", options),
      ).toBe("read");
      expect(snapshotMocks.inProcess).toHaveBeenCalledOnce();
      expect(snapshotMocks.isolated).not.toHaveBeenCalled();
    });
  });

  it("keeps snapshot preparation isolated while a writable handle has a transaction", async () => {
    await withTempDir("openclaw-state-readonly-isolated-", async (stateDir) => {
      const options = createOptions(stateDir);
      const opened = openOpenClawStateDatabase(options);
      opened.db.exec("BEGIN");
      try {
        expect(
          withExistingOpenClawStateDatabaseArtifactPreservingReadOnly(() => "read", options),
        ).toBe("read");
        expect(snapshotMocks.isolated).toHaveBeenCalledOnce();
        expect(snapshotMocks.inProcess).not.toHaveBeenCalled();
      } finally {
        opened.db.exec("ROLLBACK");
        closeOpenClawStateDatabaseForTest();
      }
    });
  });

  it("reuses an idle writable handle without preparing a snapshot", async () => {
    await withTempDir("openclaw-state-readonly-reuse-", async (stateDir) => {
      const options = createOptions(stateDir);
      openOpenClawStateDatabase(options);
      try {
        expect(
          withExistingOpenClawStateDatabaseArtifactPreservingReadOnly(() => "read", options),
        ).toBe("read");
        expect(snapshotMocks.isolated).not.toHaveBeenCalled();
        expect(snapshotMocks.inProcess).not.toHaveBeenCalled();
      } finally {
        closeOpenClawStateDatabaseForTest();
      }
    });
  });
});

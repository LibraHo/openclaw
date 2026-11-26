import { lstatSync, statSync } from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { clearNodeSqliteKyselyCacheForDatabase } from "../infra/kysely-sync-cache-state.js";
import { openNodeSqliteDatabase } from "../infra/node-sqlite.js";
import {
  prepareSqliteReadOnlyLocationSync,
  prepareSqliteReadOnlyLocationSyncInProcess,
} from "../infra/sqlite-readonly-location.js";
import {
  createNewerSqliteSchemaVersionError,
  readSqliteUserVersion,
} from "../infra/sqlite-user-version.js";
import { openClawStateDatabaseCache } from "./openclaw-state-db-cache.js";
import {
  OPENCLAW_SQLITE_BUSY_TIMEOUT_MS,
  OPENCLAW_STATE_SCHEMA_VERSION,
  type OpenClawStateDatabaseOptions,
} from "./openclaw-state-db-contract.js";
import { resolveOpenClawStateSqlitePath } from "./openclaw-state-db.paths.js";

type OpenClawStateReadOnlyDatabase = {
  db: DatabaseSync;
  path: string;
};

type ReusedOpenClawStateReadOnlyDatabase<T> = { reused: false } | { reused: true; value: T };

function resolveReadOnlyPath(options: OpenClawStateDatabaseOptions): string {
  return path.resolve(options.path ?? resolveOpenClawStateSqlitePath(options.env ?? process.env));
}

function existingPathOrUndefined(pathname: string): string | undefined {
  try {
    statSync(pathname);
    return pathname;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return undefined;
    }
    throw error;
  }
}

function assertSupportedSchemaVersion(db: DatabaseSync, pathname: string): void {
  const userVersion = readSqliteUserVersion(db);
  if (userVersion > OPENCLAW_STATE_SCHEMA_VERSION) {
    throw createNewerSqliteSchemaVersionError(
      "OpenClaw state database",
      pathname,
      userVersion,
      OPENCLAW_STATE_SCHEMA_VERSION,
    );
  }
}

function withOpenClawStateDatabaseReadOnlyIfOpen<T>(
  operation: (database: OpenClawStateReadOnlyDatabase) => T,
  options: OpenClawStateDatabaseOptions,
  pathname: string,
): ReusedOpenClawStateReadOnlyDatabase<T> {
  const opened = openClawStateDatabaseCache.getOpenClawStateDatabaseIfOpenAtPath(
    resolveReadOnlyPath(options),
  );
  if (!opened || opened.db.isTransaction) {
    return { reused: false };
  }
  try {
    // Process-local terminal failures evict this handle. Persisted quarantine
    // is checked on the next physical open so hot reads do not poll metadata.
    // A newer build can migrate this file while the handle stays open, so the
    // forward-compatibility gate still runs before any reused read.
    assertSupportedSchemaVersion(opened.db, pathname);
    return { reused: true, value: operation(opened) };
  } catch (error) {
    openClawStateDatabaseCache.evictOpenClawStateDatabaseAfterCorruption(opened, error);
    throw error;
  }
}

function withFreshOpenClawStateDatabaseReadOnly<T>(
  operation: (database: OpenClawStateReadOnlyDatabase) => T,
  options: OpenClawStateDatabaseOptions,
  pathname: string,
  location = pathname,
): T {
  const env = options.env ?? process.env;
  openClawStateDatabaseCache.assertOpenClawStateDatabaseFreshOpenAllowedAtPath(
    resolveReadOnlyPath(options),
    env,
  );
  const db = openNodeSqliteDatabase(location, { readOnly: true });
  try {
    db.exec(`PRAGMA busy_timeout = ${OPENCLAW_SQLITE_BUSY_TIMEOUT_MS};`);
    assertSupportedSchemaVersion(db, pathname);
    return operation({ db, path: pathname });
  } finally {
    clearNodeSqliteKyselyCacheForDatabase(db);
    db.close();
  }
}

/**
 * Read shared state without joining the writable lifecycle.
 *
 * CLI metadata reads can overlap a live Gateway. Keep them off schema repair,
 * journal-mode setup, checkpoints, and permission mutation owned by writers.
 */
export function withOpenClawStateDatabaseReadOnly<T>(
  operation: (database: OpenClawStateReadOnlyDatabase) => T,
  options: OpenClawStateDatabaseOptions = {},
): T {
  const pathname = resolveReadOnlyPath(options);
  // Reusing a handle this process already holds keeps row loops cheap: opening
  // and closing a connection per call made shared-state reads scale with row
  // count. An in-flight transaction is skipped so callers never observe
  // uncommitted rows a fresh read-only connection could not have seen.
  const reused = withOpenClawStateDatabaseReadOnlyIfOpen(operation, options, pathname);
  if (reused.reused) {
    return reused.value;
  }
  return withFreshOpenClawStateDatabaseReadOnly(operation, options, pathname);
}

/** Read existing shared state while preserving non-missing filesystem failures. */
export function withExistingOpenClawStateDatabaseReadOnly<T>(
  operation: (database: OpenClawStateReadOnlyDatabase) => T,
  options: OpenClawStateDatabaseOptions = {},
): T | undefined {
  const pathname = resolveReadOnlyPath(options);
  const reused = withOpenClawStateDatabaseReadOnlyIfOpen(operation, options, pathname);
  if (reused.reused) {
    return reused.value;
  }
  const existingPath = existingPathOrUndefined(pathname);
  return existingPath === undefined
    ? undefined
    : withFreshOpenClawStateDatabaseReadOnly(
        operation,
        { ...options, path: existingPath },
        existingPath,
      );
}

/** Read existing shared state without creating or updating its SQLite sidecars. */
export function withExistingOpenClawStateDatabaseArtifactPreservingReadOnly<T>(
  operation: (database: OpenClawStateReadOnlyDatabase) => T,
  options: OpenClawStateDatabaseOptions = {},
): T | undefined {
  const pathname = resolveReadOnlyPath(options);
  const reused = withOpenClawStateDatabaseReadOnlyIfOpen(operation, options, pathname);
  if (reused.reused) {
    return reused.value;
  }
  const existingPath = existingPathOrUndefined(pathname);
  if (existingPath === undefined) {
    return undefined;
  }
  // In-process preparation is safe only when this process holds no writable
  // handle. Otherwise closing the snapshot source can drop the writer's POSIX locks.
  const prepare = openClawStateDatabaseCache.getOpenClawStateDatabaseIfOpenAtPath(
    resolveReadOnlyPath(options),
  )
    ? prepareSqliteReadOnlyLocationSync
    : prepareSqliteReadOnlyLocationSyncInProcess;
  const prepared = prepare(existingPath);
  try {
    return withFreshOpenClawStateDatabaseReadOnly(
      operation,
      { ...options, path: existingPath },
      existingPath,
      prepared.location,
    );
  } finally {
    prepared.cleanup();
  }
}

/** Optimize Doctor's selected read-only probe while preserving unowned SQLite artifacts. */
export async function withExistingOpenClawStateDatabaseDoctorReadOnly<T>(
  operation: (database: OpenClawStateReadOnlyDatabase) => T,
  env: NodeJS.ProcessEnv = process.env,
): Promise<T | undefined> {
  const pathname = resolveReadOnlyPath({ env });
  const options = { env, path: pathname };
  const reused = withOpenClawStateDatabaseReadOnlyIfOpen(operation, options, pathname);
  if (reused.reused) {
    return reused.value;
  }
  if (!existingPathOrUndefined(pathname)) {
    return undefined;
  }
  const hasCurrentWalPair = () =>
    lstatSync(pathname, { throwIfNoEntry: false })?.isFile() &&
    lstatSync(`${pathname}-wal`, { throwIfNoEntry: false })?.isFile() &&
    lstatSync(`${pathname}-shm`, { throwIfNoEntry: false })?.isFile() &&
    !lstatSync(`${pathname}-journal`, { throwIfNoEntry: false });
  // A verified live owner already holds these SQLite artifacts. A private
  // snapshot remains necessary when ownership or the WAL pair is uncertain.
  if (hasCurrentWalPair()) {
    const { readActiveGatewayLockIdentity } = await import("../infra/gateway-lock.js");
    if (
      (await readActiveGatewayLockIdentity({ env, requireStateOwner: true })) &&
      hasCurrentWalPair() &&
      !openClawStateDatabaseCache.getOpenClawStateDatabaseIfOpenAtPath(pathname)
    ) {
      return withFreshOpenClawStateDatabaseReadOnly(operation, options, pathname);
    }
  }
  return withExistingOpenClawStateDatabaseArtifactPreservingReadOnly(operation, options);
}

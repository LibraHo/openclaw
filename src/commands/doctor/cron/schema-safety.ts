import { isSqliteSchemaVersionError } from "../../../infra/sqlite-user-version.js";
import { withExistingOpenClawStateDatabaseDoctorReadOnly } from "../../../state/openclaw-state-db-readonly.js";

export async function assertCronStateSchemaSupported(env?: NodeJS.ProcessEnv): Promise<void> {
  await withExistingOpenClawStateDatabaseDoctorReadOnly(() => undefined, env);
}

export function rethrowSqliteSchemaVersionError(error: unknown): void {
  if (isSqliteSchemaVersionError(error)) {
    throw error;
  }
}

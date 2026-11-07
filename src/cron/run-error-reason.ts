import { resolveFailoverReasonFromError } from "../agents/failover-error.js";
import type { FailoverReason } from "../agents/failover/signal.js";
import type { CronRunErrorClassification } from "./types.js";

/** Resolve one cron-owned classification before falling back to provider error inference. */
export function resolveCronRunErrorReason(
  error: unknown,
  provider?: string,
  classification?: CronRunErrorClassification,
): FailoverReason | undefined {
  if (classification?.kind === "permanent") {
    return undefined;
  }
  if (classification?.kind === "reason") {
    return classification.reason;
  }
  // Channel failures lack model-provider provenance.
  if (!provider?.trim()) {
    return undefined;
  }
  return resolveFailoverReasonFromError(error, provider) ?? undefined;
}

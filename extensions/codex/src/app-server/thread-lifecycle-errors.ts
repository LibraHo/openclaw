import {
  AgentHarnessPreflightError,
  formatErrorMessage,
} from "openclaw/plugin-sdk/agent-harness-runtime";

export class CodexThreadStartRequestError extends Error {
  constructor(cause: unknown) {
    super(`thread/start: ${formatErrorMessage(cause)}`, { cause });
    this.name = "CodexThreadStartRequestError";
  }
}

export class CodexThreadBindingConflictError extends Error {
  constructor(threadId: string, operation: string) {
    super(`Codex thread binding changed while ${operation}: ${threadId}`);
    this.name = "CodexThreadBindingConflictError";
  }
}

export class CodexRestrictedToolSurfaceAttestationError extends Error {
  constructor(cause: unknown) {
    super("Codex restricted-tool-surface MCP attestation failed", { cause });
    this.name = "CodexRestrictedToolSurfaceAttestationError";
  }
}

/** Restricted to thread preparation, before turn/start or a steer is sent. */
export class CodexThreadBusyError extends AgentHarnessPreflightError {
  override readonly code = "NATIVE_THREAD_BUSY";
}

export class CodexAdoptedThreadActiveError extends CodexThreadBusyError {
  constructor() {
    super("Codex session became active in another runner; wait for it to finish before continuing");
    this.name = "CodexAdoptedThreadActiveError";
  }
}

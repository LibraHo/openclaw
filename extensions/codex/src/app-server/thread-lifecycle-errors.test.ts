import { describe, expect, it } from "vitest";
import { CodexAdoptedThreadActiveError, CodexThreadBusyError } from "./thread-lifecycle-errors.js";

describe("Codex busy-thread certification", () => {
  it("certifies busy refusals that sent no native turn", () => {
    expect(new CodexAdoptedThreadActiveError()).toMatchObject({ code: "NATIVE_THREAD_BUSY" });
    expect(new CodexThreadBusyError("Codex thread t is claimed by active work")).toMatchObject({
      code: "NATIVE_THREAD_BUSY",
    });
  });
});

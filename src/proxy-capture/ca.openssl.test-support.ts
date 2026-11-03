import fs from "node:fs";
import path from "node:path";
import { vi } from "vitest";
import * as systemBin from "../infra/resolve-system-bin.js";

export const testOpenSsl =
  process.platform === "win32"
    ? path.join(process.env.ProgramFiles ?? "C:\\Program Files", "Git", "usr", "bin", "openssl.exe")
    : "openssl";

export function installTestOpenSsl(): void {
  if (process.platform !== "win32") {
    return;
  }
  // Git supplies the fixture's real OpenSSL; production binary trust stays strict.
  fs.accessSync(testOpenSsl, fs.constants.R_OK);
  const resolve = systemBin.resolveSystemBin;
  vi.spyOn(systemBin, "resolveSystemBin").mockImplementation((name, options) =>
    name === "openssl" ? testOpenSsl : resolve(name, options),
  );
}

/** Keep immediate policy denials distinguishable from execution and transport errors. */
export function execDeniedError(message: string): Error {
  return Object.assign(new Error(message), { code: "SYSTEM_RUN_DENIED" });
}

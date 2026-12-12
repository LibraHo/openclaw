/** Simulate procfs partial reads without exposing real process state. */
export function createProcfsHandle(value: string) {
  const contents = Buffer.from(value);
  let position = 0;
  return {
    async read(buffer: Buffer, offset: number, length: number) {
      const bytesRead = contents.copy(buffer, offset, position, position + length);
      position += bytesRead;
      return { bytesRead };
    },
    async close() {},
  };
}

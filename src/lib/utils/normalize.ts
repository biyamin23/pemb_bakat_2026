/** Normalises a No Gaji for comparison: removes all whitespace and uppercases letters. */
export function normalizeNoGaji(input: string): string {
  return input.replace(/\s+/g, "").toUpperCase();
}

export function isValidQtyInteger(val: unknown): boolean {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 && Number.isInteger(n);
}

export function getQtyErrorMessage(val: unknown): string | null {
  if (!isValidQtyInteger(val)) {
    return `Invalid quantity (${String(val)}) — enter whole digits 0–9 only`;
  }
  return null;
}

export function getMultipleWarningMessage(qty: number, mult: number): string | null {
  if (mult > 1 && qty > 0 && qty % mult !== 0) {
    const suggested = Math.ceil(qty / mult) * mult;
    return `Not a multiple of ${mult} — suggested: ${suggested.toLocaleString()}`;
  }
  return null;
}

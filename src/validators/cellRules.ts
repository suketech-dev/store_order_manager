export function isValidQtyInteger(val: unknown): boolean {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 && Number.isInteger(n);
}

export function getQtyErrorMessage(val: unknown): string | null {
  if (!isValidQtyInteger(val)) {
    return `ค่าที่กรอกไม่ถูกต้อง (${String(val)}) — กรุณากรอกตัวเลขจำนวนเต็ม 0–9 เท่านั้น`;
  }
  return null;
}

export function getMultipleWarningMessage(qty: number, mult: number): string | null {
  if (mult > 1 && qty > 0 && qty % mult !== 0) {
    const suggested = Math.ceil(qty / mult) * mult;
    return `ยอดไม่ลงตัวกับ Multiple (${mult}) — แนะนำปรับเป็น ${suggested.toLocaleString()} หรือกดปุ่มปัดยอด`;
  }
  return null;
}

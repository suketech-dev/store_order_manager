/** True once the last "dd/mm/yyyy" date in the text is in the past. */
export function isPeriodEnded(text: string): boolean {
  const m = text.match(/(\d{2})\/(\d{2})\/(\d{4})\s*$/);
  return !!m && new Date(+m[3], +m[2] - 1, +m[1], 23, 59, 59).getTime() < Date.now();
}

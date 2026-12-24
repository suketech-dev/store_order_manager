const WEEKDAYS_SHORT_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

/**
 * Parses ExportSO date strings ("28/10/2024", "28/10/2567", or "2024-10-28")
 * and returns the uppercase 3-letter English weekday label (MON..SUN).
 */
export function getWeekdayShortEn(dateStr: string | undefined | null): string {
  if (!dateStr) return '';
  const clean = dateStr.trim();
  let day = 0;
  let month = 0;
  let year = 0;

  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/.exec(clean);
  if (dmy) {
    day = parseInt(dmy[1], 10);
    month = parseInt(dmy[2], 10);
    year = parseInt(dmy[3], 10);
  } else {
    const ymd = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(clean);
    if (!ymd) return '';
    year = parseInt(ymd[1], 10);
    month = parseInt(ymd[2], 10);
    day = parseInt(ymd[3], 10);
  }

  if (year < 100) year += 2000;
  if (year > 2400) year -= 543; // Buddhist Era -> Gregorian
  if (month < 1 || month > 12 || day < 1 || day > 31) return '';

  const dt = new Date(year, month - 1, day);
  if (Number.isNaN(dt.getTime())) return '';
  return WEEKDAYS_SHORT_EN[dt.getDay()] ?? '';
}

/** Backwards-compatible alias returning EN 3-letter weekday (MON..SUN). */
export const getThaiWeekdayShort = getWeekdayShortEn;

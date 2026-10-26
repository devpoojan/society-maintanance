/**
 * Date calculations and Asia/Kolkata timezone handling for society billing.
 */

export const KOLKATA_TIMEZONE = 'Asia/Kolkata';

/**
 * Returns number of days in a given calendar month (1-12).
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Returns current date components in Asia/Kolkata timezone.
 */
export function getKolkataDate(inputDate: Date = new Date()): {
  year: number;
  month: number; // 1-12
  day: number;
  isoDate: string; // YYYY-MM-DD
  period: string; // YYYY-MM
} {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: KOLKATA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  // en-CA formats as YYYY-MM-DD
  const parts = formatter.format(inputDate).split('-');
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);

  const monthStr = month.toString().padStart(2, '0');
  const dayStr = day.toString().padStart(2, '0');

  return {
    year,
    month,
    day,
    isoDate: `${year}-${monthStr}-${dayStr}`,
    period: `${year}-${monthStr}`,
  };
}

/**
 * Parses a YYYY-MM billing period string.
 */
export function parseBillingPeriod(period: string): { year: number; month: number } {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(period.trim());
  if (!match) {
    throw new Error(`Invalid billing period format: "${period}". Expected format is YYYY-MM (e.g. 2026-11).`);
  }
  return {
    year: parseInt(match[1], 10),
    month: parseInt(match[2], 10),
  };
}

/**
 * Formats year and month (1-12) into YYYY-MM.
 */
export function formatBillingPeriod(year: number, month: number): string {
  const m = month.toString().padStart(2, '0');
  return `${year}-${m}`;
}

/**
 * Computes billing date and due date for a billing period and society configuration.
 *
 * Rules:
 * - If billingDay exceeds days in the billing month, clamp to the last day of the month.
 * - If dueDay >= billingDay, due date is in the same month (clamped to month's days).
 * - If dueDay < billingDay, due date falls in the following month (clamped to following month's days).
 */
export function calculateBillingDates(
  billingPeriod: string,
  billingDay: number,
  dueDay: number
): {
  billingDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
} {
  const { year, month } = parseBillingPeriod(billingPeriod);

  // 1. Billing Date
  const daysInBillingMonth = getDaysInMonth(year, month);
  const actualBillingDay = Math.min(Math.max(1, billingDay), daysInBillingMonth);
  const billingMonthStr = month.toString().padStart(2, '0');
  const billingDayStr = actualBillingDay.toString().padStart(2, '0');
  const billingDate = `${year}-${billingMonthStr}-${billingDayStr}`;

  // 2. Due Date
  let dueYear = year;
  let dueMonth = month;

  if (dueDay < actualBillingDay) {
    // Due date is in next month
    if (month === 12) {
      dueYear = year + 1;
      dueMonth = 1;
    } else {
      dueMonth = month + 1;
    }
  }

  const daysInDueMonth = getDaysInMonth(dueYear, dueMonth);
  const actualDueDay = Math.min(Math.max(1, dueDay), daysInDueMonth);
  const dueMonthStr = dueMonth.toString().padStart(2, '0');
  const dueDayStr = actualDueDay.toString().padStart(2, '0');
  const dueDate = `${dueYear}-${dueMonthStr}-${dueDayStr}`;

  return {
    billingDate,
    dueDate,
  };
}

/**
 * Calculates the cutoff date after grace period.
 * Cutoff = Due Date + gracePeriodDays.
 */
export function calculatePenaltyCutoffDate(dueDate: string, gracePeriodDays: number): string {
  const [y, m, d] = dueDate.split('-').map((v) => parseInt(v, 10));
  // Create UTC date at noon to avoid timezone shift issues
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  date.setUTCDate(date.getUTCDate() + Math.max(0, gracePeriodDays));

  const year = date.getUTCFullYear();
  const month = (date.getUTCMonth() + 1).toString().padStart(2, '0');
  const day = date.getUTCDate().toString().padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/**
 * Checks if a bill has exceeded its grace period on the given date (default today in Kolkata).
 */
export function isBillOverdue(
  dueDate: string,
  gracePeriodDays: number,
  currentKolkataDate?: string
): boolean {
  const today = currentKolkataDate || getKolkataDate().isoDate;
  const cutoffDate = calculatePenaltyCutoffDate(dueDate, gracePeriodDays);
  return today > cutoffDate;
}

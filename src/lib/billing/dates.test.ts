import { describe, it, expect } from 'vitest';
import {
  getDaysInMonth,
  parseBillingPeriod,
  formatBillingPeriod,
  calculateBillingDates,
  calculatePenaltyCutoffDate,
  isBillOverdue,
  getKolkataDate,
} from './dates';

describe('Billing Dates & Calendar Calculations', () => {
  it('correctly reports days in month including leap years', () => {
    expect(getDaysInMonth(2024, 2)).toBe(29); // Leap year
    expect(getDaysInMonth(2025, 2)).toBe(28); // Non-leap year
    expect(getDaysInMonth(2026, 4)).toBe(30); // April
    expect(getDaysInMonth(2026, 7)).toBe(31); // July
    expect(getDaysInMonth(2026, 12)).toBe(31); // December
  });

  it('parses and formats billing periods', () => {
    const parsed = parseBillingPeriod('2026-11');
    expect(parsed).toEqual({ year: 2026, month: 11 });
    expect(formatBillingPeriod(2026, 11)).toBe('2026-11');
    expect(formatBillingPeriod(2027, 4)).toBe('2027-04');

    expect(() => parseBillingPeriod('invalid')).toThrow(/Invalid billing period/);
    expect(() => parseBillingPeriod('2026-13')).toThrow(/Invalid billing period/);
  });

  it('calculates billing and due dates within the same month', () => {
    // Billing on 1st, Due on 10th
    const dates = calculateBillingDates('2026-05', 1, 10);
    expect(dates.billingDate).toBe('2026-05-01');
    expect(dates.dueDate).toBe('2026-05-10');
  });

  it('calculates due date in the following month when dueDay < billingDay', () => {
    // Billed on 25th, Due on 5th of next month
    const dates = calculateBillingDates('2026-05', 25, 5);
    expect(dates.billingDate).toBe('2026-05-25');
    expect(dates.dueDate).toBe('2026-06-05');
  });

  it('rolls over year when billing in December and due date is next month', () => {
    // Billed on 28th Dec, Due on 10th Jan
    const dates = calculateBillingDates('2026-12', 28, 10);
    expect(dates.billingDate).toBe('2026-12-28');
    expect(dates.dueDate).toBe('2027-01-10');
  });

  it('clamps billing day to last day of shorter month', () => {
    // February 2025 has 28 days; requested billing day 30
    const dates = calculateBillingDates('2025-02', 30, 15);
    expect(dates.billingDate).toBe('2025-02-28');
    // Since dueDay (15) < actualBillingDay (28), due date moves to March 15
    expect(dates.dueDate).toBe('2025-03-15');
  });

  it('calculates penalty cutoff date and checks overdue status', () => {
    const dueDate = '2026-05-10';
    // 5 days grace period: cutoff is 2026-05-15
    const cutoff = calculatePenaltyCutoffDate(dueDate, 5);
    expect(cutoff).toBe('2026-05-15');

    // On or before cutoff date -> not overdue
    expect(isBillOverdue(dueDate, 5, '2026-05-10')).toBe(false);
    expect(isBillOverdue(dueDate, 5, '2026-05-15')).toBe(false);

    // After cutoff date -> overdue
    expect(isBillOverdue(dueDate, 5, '2026-05-16')).toBe(true);
  });

  it('resolves Kolkata current date components', () => {
    const kDate = getKolkataDate(new Date('2026-10-26T12:00:00Z'));
    // UTC 12:00 + 5:30 = 17:30 on same day
    expect(kDate.year).toBe(2026);
    expect(kDate.month).toBe(10);
    expect(kDate.day).toBe(26);
    expect(kDate.isoDate).toBe('2026-10-26');
    expect(kDate.period).toBe('2026-10');
  });
});

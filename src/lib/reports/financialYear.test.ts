import { describe, it, expect } from 'vitest';
import {
  getFinancialYear,
  parseFinancialYear,
  listRecentFinancialYears,
  isPeriodInFinancialYear,
  isDateInFinancialYear,
} from './financialYear';

describe('Financial Year Utilities', () => {
  it('correctly calculates Financial Year for dates across month boundaries', () => {
    // April 1, 2026 -> FY 2026-27
    expect(getFinancialYear(new Date('2026-04-01T10:00:00+05:30'))).toBe('2026-27');
    // October 26, 2026 -> FY 2026-27
    expect(getFinancialYear(new Date('2026-10-26T18:00:00+05:30'))).toBe('2026-27');
    // December 31, 2026 -> FY 2026-27
    expect(getFinancialYear(new Date('2026-12-31T23:59:59+05:30'))).toBe('2026-27');
    // January 1, 2027 -> FY 2026-27
    expect(getFinancialYear(new Date('2027-01-01T00:00:00+05:30'))).toBe('2026-27');
    // March 31, 2027 -> FY 2026-27
    expect(getFinancialYear(new Date('2027-03-31T23:59:59+05:30'))).toBe('2026-27');
    // April 1, 2027 -> FY 2027-28
    expect(getFinancialYear(new Date('2027-04-01T00:00:00+05:30'))).toBe('2027-28');
  });

  it('parses Financial Year into months and dates correctly', () => {
    const fy = parseFinancialYear('2026-27');
    expect(fy.code).toBe('2026-27');
    expect(fy.label).toBe('FY 2026–27');
    expect(fy.startYear).toBe(2026);
    expect(fy.endYear).toBe(2027);
    expect(fy.startDateStr).toBe('2026-04-01');
    expect(fy.endDateStr).toBe('2027-03-31');
    expect(fy.months).toHaveLength(12);
    expect(fy.months[0]).toBe('2026-04');
    expect(fy.months[11]).toBe('2027-03');
  });

  it('throws on invalid FY format', () => {
    expect(() => parseFinancialYear('2026')).toThrow('Invalid Financial Year format');
    expect(() => parseFinancialYear('2026-28')).toThrow('Invalid Financial Year span');
  });

  it('checks period membership correctly', () => {
    expect(isPeriodInFinancialYear('2026-04', '2026-27')).toBe(true);
    expect(isPeriodInFinancialYear('2026-12', '2026-27')).toBe(true);
    expect(isPeriodInFinancialYear('2027-03', '2026-27')).toBe(true);
    expect(isPeriodInFinancialYear('2026-03', '2026-27')).toBe(false); // That is FY 2025-26
    expect(isPeriodInFinancialYear('2027-04', '2026-27')).toBe(false); // That is FY 2027-28
  });

  it('checks date membership correctly', () => {
    expect(isDateInFinancialYear('2026-04-01', '2026-27')).toBe(true);
    expect(isDateInFinancialYear('2027-03-31', '2026-27')).toBe(true);
    expect(isDateInFinancialYear('2026-03-31', '2026-27')).toBe(false);
    expect(isDateInFinancialYear('2027-04-01', '2026-27')).toBe(false);
  });

  it('lists recent financial years including past and future', () => {
    const list = listRecentFinancialYears(new Date('2026-10-26T18:00:00+05:30'), 2, 1);
    expect(list.map((f) => f.code)).toEqual(['2027-28', '2026-27', '2025-26', '2024-25']);
  });
});

/**
 * Indian Financial Year utilities for society financial reporting.
 *
 * Rules:
 * - Financial Year starts on April 1st and ends on March 31st of the following calendar year.
 * - Format: YYYY-YY (e.g. "2026-27").
 * - Timezone: Asia/Kolkata.
 */

import { getKolkataDate } from '@/lib/billing/dates';

export interface FinancialYearInfo {
  code: string; // e.g. "2026-27"
  label: string; // e.g. "FY 2026–27"
  startYear: number; // e.g. 2026
  endYear: number; // e.g. 2027
  startDateStr: string; // "2026-04-01"
  endDateStr: string; // "2027-03-31"
  months: string[]; // ["2026-04", ..., "2027-03"]
}

/**
 * Returns the Financial Year code for a given date in Asia/Kolkata.
 */
export function getFinancialYear(date: Date = new Date()): string {
  const { year, month } = getKolkataDate(date);
  
  if (month >= 4) {
    const endYearShort = (year + 1).toString().slice(-2);
    return `${year}-${endYearShort}`;
  } else {
    const startYear = year - 1;
    const endYearShort = year.toString().slice(-2);
    return `${startYear}-${endYearShort}`;
  }
}

/**
 * Parses a Financial Year string (e.g. "2026-27") into full metadata and monthly periods.
 */
export function parseFinancialYear(fyCode: string): FinancialYearInfo {
  const match = /^(\d{4})-(\d{2})$/.exec(fyCode.trim());
  if (!match) {
    throw new Error(`Invalid Financial Year format: "${fyCode}". Expected format is YYYY-YY (e.g. 2026-27).`);
  }

  const startYear = parseInt(match[1], 10);
  const endYearShort = parseInt(match[2], 10);
  
  // Calculate endYear taking century into account
  const century = Math.floor(startYear / 100) * 100;
  let endYear = century + endYearShort;
  if (endYear <= startYear) {
    endYear += 100;
  }

  if (endYear !== startYear + 1) {
    throw new Error(`Invalid Financial Year span: "${fyCode}". End year must be consecutive to start year.`);
  }

  const months: string[] = [];
  // Months 4 to 12 of startYear
  for (let m = 4; m <= 12; m++) {
    months.push(`${startYear}-${m.toString().padStart(2, '0')}`);
  }
  // Months 1 to 3 of endYear
  for (let m = 1; m <= 3; m++) {
    months.push(`${endYear}-${m.toString().padStart(2, '0')}`);
  }

  return {
    code: `${startYear}-${match[2]}`,
    label: `FY ${startYear}–${match[2]}`,
    startYear,
    endYear,
    startDateStr: `${startYear}-04-01`,
    endDateStr: `${endYear}-03-31`,
    months,
  };
}

/**
 * Lists recent and upcoming Financial Years for selection dropdowns.
 */
export function listRecentFinancialYears(currentDate: Date = new Date(), pastYears: number = 4, futureYears: number = 1): FinancialYearInfo[] {
  const currentFy = getFinancialYear(currentDate);
  const currentStartYear = parseInt(currentFy.split('-')[0], 10);

  const result: FinancialYearInfo[] = [];
  for (let y = currentStartYear + futureYears; y >= currentStartYear - pastYears; y--) {
    const endShort = (y + 1).toString().slice(-2);
    result.push(parseFinancialYear(`${y}-${endShort}`));
  }
  return result;
}

/**
 * Checks if a given YYYY-MM period falls within a Financial Year.
 */
export function isPeriodInFinancialYear(period: string, fyCode: string): boolean {
  const fyInfo = parseFinancialYear(fyCode);
  return fyInfo.months.includes(period);
}

/**
 * Checks if an ISO date string (YYYY-MM-DD) falls within a Financial Year.
 */
export function isDateInFinancialYear(isoDate: string, fyCode: string): boolean {
  const fyInfo = parseFinancialYear(fyCode);
  return isoDate >= fyInfo.startDateStr && isoDate <= fyInfo.endDateStr;
}

/**
 * Excel export generator for financial reports.
 *
 * Implements PRD Section 22.4:
 * - Proper numeric data types for money and counts.
 * - Dates and text preserved.
 * - Society metadata header, filter parameters, and timestamp.
 * - Auto-sized column widths.
 */

import * as XLSX from 'xlsx';
import { ReportResult } from '@/types/reports';

export function generateReportExcelBuffer(
  societyName: string,
  report: ReportResult
): Buffer {
  const wb = XLSX.utils.book_new();

  // 1. Build header rows (Metadata)
  const aoa: any[][] = [
    [societyName.toUpperCase()],
    [report.title],
    [`Financial Year: ${report.financialYear}`],
    [`Generated At: ${report.generatedAt.replace('T', ' ').slice(0, 19)} (Asia/Kolkata)`],
    [], // empty row
    ['SUMMARY KEY METRICS:'],
  ];

  for (const m of report.summaryMetrics) {
    aoa.push([m.label, m.value]);
  }

  aoa.push([]); // empty row
  aoa.push([]); // empty row

  // 2. Table Column Headers
  const headerRow = report.columns.map((c) => c.header);
  aoa.push(headerRow);

  // 3. Table Data Rows
  for (const row of report.rows) {
    const rowValues = report.columns.map((col) => {
      const val = row[col.key];
      if (val === undefined || val === null) return '';

      if (col.type === 'currency') {
        // Return numeric Rupees for Excel math
        return typeof val === 'number' ? val / 100 : val;
      }
      if (col.type === 'number') {
        return typeof val === 'number' ? val : Number(val) || 0;
      }
      return val;
    });
    aoa.push(rowValues);
  }

  // 4. Create Worksheet
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // 5. Calculate Column Widths
  const colWidths = report.columns.map((col, idx) => {
    let maxLen = col.header.length;
    for (const row of report.rows) {
      const val = row[col.key];
      const len = val !== undefined && val !== null ? String(val).length : 0;
      if (len > maxLen) maxLen = len;
    }
    return { wch: Math.min(Math.max(maxLen + 4, 12), 40) };
  });

  // Ensure first column is wide enough for metadata
  if (colWidths[0] && colWidths[0].wch < 30) {
    colWidths[0].wch = 30;
  }

  ws['!cols'] = colWidths;

  // 6. Append to Workbook
  XLSX.utils.book_append_sheet(wb, ws, 'Financial Report');

  // 7. Write to buffer
  const excelBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return excelBuffer;
}

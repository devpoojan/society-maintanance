import { describe, it, expect } from 'vitest';
import { generateFlatImportTemplate, parseFlatImportFile } from './excel';
import * as XLSX from 'xlsx';

describe('Excel Import & Export Utilities', () => {
  it('generates a valid Excel template buffer with proper sheet structure', () => {
    const buffer = generateFlatImportTemplate(['1 BHK', '2 BHK', '3 BHK']);
    expect(buffer.length).toBeGreaterThan(0);

    const wb = XLSX.read(buffer, { type: 'buffer' });
    expect(wb.SheetNames).toContain('Flats & Members');
    const ws = wb.Sheets['Flats & Members'];
    const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });
    expect(rows[0]).toContain('Flat Number');
    expect(rows[0]).toContain('Owner Mobile Number');
  });

  it('correctly parses and validates valid rows', () => {
    const headers = [
      'Block / Wing',
      'Flat Number',
      'Maintenance Category',
      'Owner Full Name',
      'Owner Mobile Number',
      'Owner Email',
      'Opening Pending Dues (₹)',
    ];
    const data = [
      ['A', '101', '2 BHK', 'Ketan Patel', '9876543210', 'ketan@example.com', 1500],
      ['A', '102', '3 BHK', 'Meena Shah', '9825012345', '', 0],
    ];

    const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Flats');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    const result = parseFlatImportFile(buffer, ['2 BHK', '3 BHK'], true);
    expect(result.validCount).toBe(2);
    expect(result.invalidCount).toBe(0);
    expect(result.rows[0].flatNumber).toBe('101');
    expect(result.rows[0].openingDueRupees).toBe(1500);
  });

  it('detects missing fields, invalid mobile, unknown category, and duplicate flats', () => {
    const headers = [
      'Block / Wing',
      'Flat Number',
      'Maintenance Category',
      'Owner Full Name',
      'Owner Mobile Number',
      'Owner Email',
      'Opening Pending Dues (₹)',
    ];
    const data = [
      ['A', '', '2 BHK', 'No Flat Number', '9876543210', '', 0], // Missing flat number
      ['A', '101', 'Penthouse', 'Bad Category', '9876543210', '', 0], // Unknown category
      ['A', '102', '2 BHK', 'Bad Mobile', '1234', '', 0], // Invalid mobile
      ['A', '103', '2 BHK', 'First 103', '9876543210', '', 0],
      ['A', '103', '2 BHK', 'Duplicate 103', '9876543211', '', 0], // Duplicate flat
    ];

    const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Flats');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    const result = parseFlatImportFile(buffer, ['2 BHK'], true);
    expect(result.invalidCount).toBe(4);
    expect(result.rows[0].errors).toContain('Flat number is required');
    expect(result.rows[1].errors.some((e) => e.includes('Penthouse'))).toBe(true);
    expect(result.rows[2].errors.some((e) => e.includes('Invalid mobile'))).toBe(true);
    expect(result.rows[4].errors.some((e) => e.includes('Duplicate flat'))).toBe(true);
  });
});

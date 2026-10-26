import * as XLSX from 'xlsx';
import { ExcelImportRow } from '@/types/society';
import { isValidMobileNumber, normalizeMobileToE164 } from '@/lib/auth/phone';

/**
 * Generates an Excel template workbook with sample rows and guidelines.
 */
export function generateFlatImportTemplate(sampleCategories: string[] = ['1 BHK', '2 BHK', '3 BHK', 'Shop']): Uint8Array {
  const headers = [
    'Block / Wing',
    'Flat Number',
    'Maintenance Category',
    'Owner Full Name',
    'Owner Mobile Number',
    'Owner Email',
    'Opening Pending Dues (₹)',
  ];

  const sampleData = [
    ['A', '101', sampleCategories[0] || '1 BHK', 'Ramesh Patel', '9876543210', 'ramesh@example.com', 0],
    ['A', '102', sampleCategories[1] || '2 BHK', 'Pooja Shah', '9825012345', 'pooja@example.com', 1200],
    ['B', '201', sampleCategories[2] || '3 BHK', 'Suresh Mehta', '9909012345', '', 0],
  ];

  const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);

  // Set column widths
  ws['!cols'] = [
    { wch: 15 },
    { wch: 15 },
    { wch: 22 },
    { wch: 25 },
    { wch: 22 },
    { wch: 25 },
    { wch: 25 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Flats & Members');

  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

/**
 * Parses and validates an uploaded Excel file containing flat and member records.
 */
export function parseFlatImportFile(
  fileBuffer: ArrayBuffer | Uint8Array,
  validCategoryNames: string[],
  wingsEnabled: boolean
): {
  rows: ExcelImportRow[];
  validCount: number;
  invalidCount: number;
} {
  const wb = XLSX.read(fileBuffer, { type: 'array' });
  const firstSheetName = wb.SheetNames[0];

  if (!firstSheetName) {
    throw new Error('The uploaded Excel file does not contain any sheets.');
  }

  const ws = wb.Sheets[firstSheetName];
  const rawData: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });

  if (rawData.length <= 1) {
    return { rows: [], validCount: 0, invalidCount: 0 };
  }

  const normalizedCategories = validCategoryNames.map((c) => c.trim().toLowerCase());
  const seenFlatKeys = new Set<string>();
  const parsedRows: ExcelImportRow[] = [];

  // Row 0 is headers, data begins at Row 1
  for (let i = 1; i < rawData.length; i++) {
    const row = rawData[i];
    if (!row || row.length === 0 || row.every((c: any) => c === undefined || c === null || String(c).trim() === '')) {
      continue; // Skip empty rows
    }

    const blockName = row[0] ? String(row[0]).trim() : undefined;
    const flatNumber = row[1] ? String(row[1]).trim() : '';
    const categoryName = row[2] ? String(row[2]).trim() : '';
    const ownerName = row[3] ? String(row[3]).trim() : '';
    const ownerMobile = row[4] ? String(row[4]).trim() : '';
    const ownerEmail = row[5] ? String(row[5]).trim() : undefined;
    const openingDueRaw = row[6];

    const errors: string[] = [];

    // Validation: Flat Number
    if (!flatNumber) {
      errors.push('Flat number is required');
    }

    // Validation: Block requirement
    if (wingsEnabled && !blockName) {
      errors.push('Block/Wing name is required when wings are enabled');
    }

    // Validation: Duplicate flat in file
    const flatKey = `${(blockName || '').toUpperCase()}_${flatNumber.toUpperCase()}`;
    if (flatNumber) {
      if (seenFlatKeys.has(flatKey)) {
        errors.push(`Duplicate flat "${flatNumber}"${blockName ? ` in Block ${blockName}` : ''} found in file`);
      } else {
        seenFlatKeys.add(flatKey);
      }
    }

    // Validation: Category
    if (!categoryName) {
      errors.push('Maintenance category is required');
    } else if (!normalizedCategories.includes(categoryName.toLowerCase())) {
      errors.push(`Category "${categoryName}" does not match configured categories (${validCategoryNames.join(', ')})`);
    }

    // Validation: Owner Name
    if (!ownerName) {
      errors.push('Owner full name is required');
    }

    // Validation: Mobile
    if (!ownerMobile) {
      errors.push('Owner mobile number is required');
    } else if (!isValidMobileNumber(ownerMobile)) {
      errors.push(`Invalid mobile number format: "${ownerMobile}"`);
    }

    // Validation: Opening Dues
    let openingDueRupees = 0;
    if (openingDueRaw !== undefined && openingDueRaw !== null && String(openingDueRaw).trim() !== '') {
      const parsedDues = Number(openingDueRaw);
      if (isNaN(parsedDues) || parsedDues < 0) {
        errors.push('Opening pending dues must be a non-negative number');
      } else {
        openingDueRupees = parsedDues;
      }
    }

    parsedRows.push({
      rowIndex: i + 1,
      blockName,
      flatNumber,
      categoryName,
      ownerName,
      ownerMobile,
      ownerEmail,
      openingDueRupees,
      isValid: errors.length === 0,
      errors,
    });
  }

  const validCount = parsedRows.filter((r) => r.isValid).length;
  const invalidCount = parsedRows.length - validCount;

  return {
    rows: parsedRows,
    validCount,
    invalidCount,
  };
}

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { runFinancialReconciliation } from './reconciliation';
import { adminDb } from '@/lib/firebase/admin';

describe('Financial Reconciliation Routine', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('reports isReconciled: true when ledger matches summary and bills are accurate', async () => {
    vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => {
      if (collName === 'financial_ledger') {
        return {
          get: vi.fn().mockResolvedValue({
            size: 2,
            docs: [
              { data: () => ({ signedAmountPaise: 175000, entryType: 'OPENING' }) },
              { data: () => ({ signedAmountPaise: 25000, entryType: 'RECEIPT' }) },
            ],
          }),
        } as any;
      }
      if (collName === 'financial_summaries') {
        return {
          doc: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue({
              exists: true,
              data: () => ({
                availableBalancePaise: 200000, // 175000 + 25000 = 200000 paise (exact match)
              }),
            }),
          }),
        } as any;
      }
      if (collName === 'maintenance_bills') {
        return {
          get: vi.fn().mockResolvedValue({
            docs: [
              {
                id: 'bill_1',
                data: () => ({
                  baseAmountPaise: 120000,
                  penaltyAmountPaise: 0,
                  paidAmountPaise: 20000,
                  outstandingAmountPaise: 100000, // 120000 - 20000 = 100000
                }),
              },
            ],
          }),
        } as any;
      }
      if (collName === 'advance_credits') {
        return {
          get: vi.fn().mockResolvedValue({
            docs: [
              {
                id: 'credit_1',
                data: () => ({
                  originalAmountPaise: 50000,
                  remainingAmountPaise: 30000, // non-negative and <= original
                }),
              },
            ],
          }),
        } as any;
      }
      if (collName === 'receipts') {
        return {
          get: vi.fn().mockResolvedValue({
            docs: [
              { data: () => ({ receiptNumber: 'RCT-2026-000001' }) },
              { data: () => ({ receiptNumber: 'RCT-2026-000002' }) },
            ],
          }),
        } as any;
      }
      return {} as any;
    });

    const report = await runFinancialReconciliation();
    expect(report.isReconciled).toBe(true);
    expect(report.discrepancyPaise).toBe(0);
    expect(report.errors).toEqual([]);
    expect(report.checks.ledgerEqualsSummary).toBe(true);
    expect(report.checks.billBalancesAccurate).toBe(true);
  });

  it('detects and reports ledger discrepancy when balances do not reconcile', async () => {
    vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => {
      if (collName === 'financial_ledger') {
        return {
          get: vi.fn().mockResolvedValue({
            size: 1,
            docs: [{ data: () => ({ signedAmountPaise: 100000, entryType: 'OPENING' }) }],
          }),
        } as any;
      }
      if (collName === 'financial_summaries') {
        return {
          doc: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue({
              exists: true,
              data: () => ({
                availableBalancePaise: 150000, // 50000 paise mismatch!
              }),
            }),
          }),
        } as any;
      }
      return {
        get: vi.fn().mockResolvedValue({ docs: [] }),
      } as any;
    });

    const report = await runFinancialReconciliation();
    expect(report.isReconciled).toBe(false);
    expect(report.discrepancyPaise).toBe(-50000);
    expect(report.errors.some((e) => e.includes('Discrepancy detected'))).toBe(true);
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  postLedgerEntryInTransaction,
  postReversalEntryInTransaction,
  generateLedgerEntryId,
} from './ledger';
import { adminDb } from '@/lib/firebase/admin';

describe('Financial Ledger Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('generates unique ledger entry IDs', () => {
    const id1 = generateLedgerEntryId();
    const id2 = generateLedgerEntryId();
    expect(id1).not.toBe(id2);
    expect(id1.startsWith('ledger_')).toBe(true);
  });

  it('rejects negative amount inputs', async () => {
    const mockTx: any = {
      set: vi.fn(),
      get: vi.fn(),
    };

    await expect(
      postLedgerEntryInTransaction(mockTx, {
        transactionGroupId: 'tx_1',
        sourceType: 'MAINTENANCE_PAYMENT',
        sourceId: 'pay_1',
        entryType: 'RECEIPT',
        amountPaise: -500, // Invalid negative amount
        signedAmountPaise: -500,
        effectiveDate: '2026-10-26',
        actorUid: 'admin-1',
      })
    ).rejects.toThrow('non-negative integer');
  });

  it('posts a valid receipt entry and updates summary available balance', async () => {
    let savedEntry: any = null;
    let savedSummary: any = null;

    const mockTx: any = {
      set: vi.fn((ref, data) => {
        if (data.entryId) savedEntry = data;
        if (data.availableBalancePaise !== undefined) savedSummary = data;
      }),
      get: vi.fn().mockResolvedValue({
        exists: true,
        data: () => ({
          availableBalancePaise: 100000, // ₹1,000 opening
          totalCollectedPaise: 0,
          totalExpensesPaise: 0,
          outstandingDuesPaise: 50000,
          advanceBalancePaise: 0,
        }),
      }),
    };

    const entry = await postLedgerEntryInTransaction(mockTx, {
      transactionGroupId: 'tx_pay_123',
      sourceType: 'MAINTENANCE_PAYMENT',
      sourceId: 'pay_123',
      entryType: 'RECEIPT',
      amountPaise: 120000, // ₹1,200 payment
      signedAmountPaise: 120000,
      effectiveDate: '2026-10-26',
      actorUid: 'admin-1',
    });

    expect(entry.amountPaise).toBe(120000);
    expect(entry.signedAmountPaise).toBe(120000);
    expect(savedSummary.availableBalancePaise).toBe(220000); // 100000 + 120000
    expect(savedSummary.totalCollectedPaise).toBe(120000);
  });

  it('posts a compensating reversal entry and restores summary balance', async () => {
    let savedReversal: any = null;
    let savedSummary: any = null;

    const mockTx: any = {
      set: vi.fn((ref, data) => {
        if (data.reversalOf) savedReversal = data;
        if (data.availableBalancePaise !== undefined) savedSummary = data;
      }),
      get: vi.fn().mockImplementation((refOrQuery) => {
        // Check if query or collection reference
        if (refOrQuery?.id === 'orig_123') {
          return Promise.resolve({
            exists: true,
            data: () => ({
              entryId: 'orig_123',
              transactionGroupId: 'tx_123',
              sourceType: 'MAINTENANCE_PAYMENT',
              sourceId: 'pay_123',
              entryType: 'RECEIPT',
              amountPaise: 120000,
              signedAmountPaise: 120000,
            }),
          });
        }
        if (refOrQuery?.id === 'main') {
          return Promise.resolve({
            exists: true,
            data: () => ({
              availableBalancePaise: 220000,
              totalCollectedPaise: 120000,
              totalExpensesPaise: 0,
            }),
          });
        }
        // Default for queries (e.g. existingReversals)
        return Promise.resolve({ empty: true, size: 0, docs: [] });
      }),
    };

    // Spy on get for reversal queries
    vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => {
      if (collName === 'financial_ledger') {
        return {
          doc: vi.fn().mockReturnValue({ id: 'orig_123' }),
          where: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue({ empty: true }),
          }),
        } as any;
      }
      return {
        doc: vi.fn().mockReturnValue({ id: 'main' }),
      } as any;
    });

    const reversal = await postReversalEntryInTransaction(
      mockTx,
      'orig_123',
      'admin-1',
      'Incorrect amount entered'
    );

    expect(reversal.entryType).toBe('REVERSAL');
    expect(reversal.reversalOf).toBe('orig_123');
    expect(reversal.signedAmountPaise).toBe(-120000); // Exact negative compensating value
  });

  it('prevents reversing an entry that is already a reversal', async () => {
    const mockTx: any = {
      set: vi.fn(),
      get: vi.fn().mockResolvedValue({
        exists: true,
        data: () => ({
          entryId: 'rev_123',
          entryType: 'REVERSAL',
        }),
      }),
    };

    await expect(
      postReversalEntryInTransaction(mockTx, 'rev_123', 'admin-1', 'Cannot reverse reversal')
    ).rejects.toThrow('already a reversal');
  });
});

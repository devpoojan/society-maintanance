import { describe, it, expect, vi, beforeEach } from 'vitest';
import { postIncome, reverseIncome } from './income';
import { adminDb } from '@/lib/firebase/admin';

describe('Society Other Income Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('posts other income, registers ledger receipt, and updates financial summary', async () => {
    const store: Record<string, Record<string, any>> = {
      finance_categories: {
        inc_cat_parking: {
          id: 'inc_cat_parking',
          name: 'Parking Fee',
          type: 'INCOME',
        },
      },
      income: {},
      financial_summaries: {
        main: {
          availableBalancePaise: 200000, // ₹2,000 opening
          totalCollectedPaise: 0,
          totalExpensesPaise: 0,
          outstandingDuesPaise: 0,
          advanceBalancePaise: 0,
        },
      },
      financial_ledger: {},
      audit_logs: {},
    };

    vi.spyOn(adminDb, 'runTransaction').mockImplementation(async (fn: any) => {
      const mockTx = {
        get: vi.fn().mockImplementation(async (refOrQuery: any) => {
          if (!refOrQuery?.collName) {
            return { empty: true, size: 0, docs: [] };
          }
          return {
            exists: !!store[refOrQuery.collName]?.[refOrQuery.id],
            data: () => store[refOrQuery.collName]?.[refOrQuery.id],
          };
        }),
        set: vi.fn().mockImplementation((ref: any, data: any) => {
          if (!store[ref.collName]) store[ref.collName] = {};
          store[ref.collName][ref.id] = data;
        }),
        update: vi.fn().mockImplementation((ref: any, data: any) => {
          store[ref.collName][ref.id] = { ...store[ref.collName][ref.id], ...data };
        }),
      };
      return await fn(mockTx);
    });

    vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => {
      return {
        doc: (docId: string) => ({
          collName,
          id: docId,
          get: vi.fn().mockImplementation(async () => ({
            exists: !!store[collName]?.[docId],
            data: () => store[collName]?.[docId],
          })),
        }),
        where: (f: string, op: string, v: any) => ({
          limit: () => ({
            get: vi.fn().mockImplementation(async () => {
              const items = Object.values(store[collName] || {}).filter(
                (item: any) => item[f] === v
              );
              return {
                empty: items.length === 0,
                docs: items.map((d) => ({ id: d.id || d.entryId, data: () => d })),
              };
            }),
          }),
          where: (f2: string, op2: string, v2: any) => ({
            limit: () => ({
              get: vi.fn().mockImplementation(async () => {
                const items = Object.values(store[collName] || {}).filter(
                  (item: any) => item[f] === v && item[f2] === v2
                );
                return {
                  empty: items.length === 0,
                  docs: items.map((d) => ({ id: d.id || d.entryId, data: () => d })),
                };
              }),
            }),
          }),
          get: vi.fn().mockImplementation(async () => {
            const items = Object.values(store[collName] || {}).filter(
              (item: any) => item[f] === v
            );
            return {
              empty: items.length === 0,
              docs: items.map((d) => ({ id: d.id, data: () => d })),
            };
          }),
        }),
      } as any;
    });

    // 1. Post Income: ₹500 (50000 paise)
    const income = await postIncome({
      title: 'Visitor Parking Slot B-2',
      categoryId: 'inc_cat_parking',
      amountPaise: 50000,
      incomeDate: '2026-10-20',
      paymentMode: 'UPI',
      referenceNumber: 'UPI987654321',
      actorUid: 'admin-1',
    });

    expect(income.status).toBe('POSTED');
    expect(income.categoryName).toBe('Parking Fee');
    expect(store.income[income.id]).toBeDefined();

    // Financial summary: available balance increases by ₹500 (from ₹2,000 to ₹2,500)
    expect(store.financial_summaries['main'].availableBalancePaise).toBe(250000);
    expect(store.financial_summaries['main'].totalCollectedPaise).toBe(50000);

    // 2. Reverse Income
    const reversedIncome = await reverseIncome({
      incomeId: income.id,
      reversalReason: 'Duplicate parking receipt recorded',
      actorUid: 'admin-1',
    });

    expect(reversedIncome.status).toBe('REVERSED');
    expect(store.income[income.id].status).toBe('REVERSED');

    // Available balance restored back to ₹2,000
    expect(store.financial_summaries['main'].availableBalancePaise).toBe(200000);
    expect(store.financial_summaries['main'].totalCollectedPaise).toBe(0);

    // 3. Double reversal guard
    await expect(
      reverseIncome({
        incomeId: income.id,
        reversalReason: 'Trying to reverse again',
        actorUid: 'admin-1',
      })
    ).rejects.toThrow(/already been reversed/);
  });
});

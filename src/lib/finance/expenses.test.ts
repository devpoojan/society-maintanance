import { describe, it, expect, vi, beforeEach } from 'vitest';
import { postExpense, reverseExpense } from './expenses';
import { adminDb } from '@/lib/firebase/admin';

describe('Society Expenses Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('posts expense, reduces available balance, increases total expenses, and reverses cleanly', async () => {
    const store: Record<string, Record<string, any>> = {
      finance_categories: {
        exp_cat_security: {
          id: 'exp_cat_security',
          name: 'Security Salary',
          type: 'EXPENSE',
        },
      },
      expenses: {},
      financial_summaries: {
        main: {
          availableBalancePaise: 1000000, // ₹10,000 opening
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

    // 1. Post Expense: ₹3,000 (300000 paise)
    const expense = await postExpense({
      title: 'October Security Guard Salary',
      categoryId: 'exp_cat_security',
      amountPaise: 300000,
      expenseDate: '2026-10-25',
      vendorName: 'SIS Security Agency',
      paymentMode: 'BANK_TRANSFER',
      referenceNumber: 'NEFT99887766',
      actorUid: 'admin-1',
    });

    expect(expense.status).toBe('POSTED');
    expect(expense.categoryName).toBe('Security Salary');
    expect(store.expenses[expense.id]).toBeDefined();

    // Financial summary: available balance drops by ₹3,000 (from ₹10,000 to ₹7,000)
    expect(store.financial_summaries['main'].availableBalancePaise).toBe(700000);
    // Total expenses increases by ₹3,000
    expect(store.financial_summaries['main'].totalExpensesPaise).toBe(300000);

    // 2. Reverse Expense
    const reversedExpense = await reverseExpense({
      expenseId: expense.id,
      reversalReason: 'Wrong agency selected in payout',
      actorUid: 'admin-1',
    });

    expect(reversedExpense.status).toBe('REVERSED');
    expect(store.expenses[expense.id].status).toBe('REVERSED');

    // Available balance restored back to ₹10,000 (1000000 paise)
    expect(store.financial_summaries['main'].availableBalancePaise).toBe(1000000);
    // Total expenses restored back to 0
    expect(store.financial_summaries['main'].totalExpensesPaise).toBe(0);

    // 3. Double reversal guard
    await expect(
      reverseExpense({
        expenseId: expense.id,
        reversalReason: 'Attempting second reversal',
        actorUid: 'admin-1',
      })
    ).rejects.toThrow(/already been reversed/);
  });
});

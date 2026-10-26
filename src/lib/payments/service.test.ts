import { describe, it, expect, vi, beforeEach } from 'vitest';
import { postPayment, applyAdvanceCredit, reversePayment } from './service';
import { adminDb } from '@/lib/firebase/admin';

describe('Payment & Advances Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('posts payment, allocates to bill, creates receipt, and records ledger receipt', async () => {
    const store: Record<string, Record<string, any>> = {
      flats: {
        flat_101: {
          id: 'flat_101',
          flatNumber: '101',
          blockName: 'A',
          ownerName: 'Popatlal Pandey',
          currentOwnerUid: 'uid_popat',
          status: 'ACTIVE',
        },
      },
      maintenance_bills: {
        bill_oct: {
          id: 'bill_oct',
          flatId: 'flat_101',
          billingPeriod: '2026-10',
          baseAmountPaise: 120000, // ₹1,200
          penaltyAmountPaise: 0,
          totalAmountPaise: 120000,
          paidAmountPaise: 0,
          outstandingAmountPaise: 120000,
          dueDate: '2026-10-10',
          status: 'UNPAID',
        },
      },
      financial_summaries: {
        main: {
          availableBalancePaise: 500000, // ₹5,000 opening
          totalCollectedPaise: 0,
          totalExpensesPaise: 0,
          outstandingDuesPaise: 120000,
          advanceBalancePaise: 0,
        },
      },
      counters: {},
      payments: {},
      payment_allocations: {},
      advance_credits: {},
      receipts: {},
      financial_ledger: {},
      idempotency_keys: {},
      audit_logs: {},
    };

    // Transaction mock
    vi.spyOn(adminDb, 'runTransaction').mockImplementation(async (updateFn: any) => {
      const mockTx = {
        get: vi.fn().mockImplementation(async (refOrQuery: any) => {
          if (!refOrQuery?.collName) {
            return { empty: true, size: 0, docs: [] };
          }
          const coll = store[refOrQuery.collName];
          const data = coll?.[refOrQuery.id];
          return {
            exists: !!data,
            data: () => data,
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
      return await updateFn(mockTx);
    });

    vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => {
      return {
        doc: (docId: string) => ({
          collName,
          id: docId,
        }),
        where: (f: string, op: string, v: any) => ({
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

    // 1. Post payment: ₹1,500 total (₹1,200 allocated to bill_oct, ₹300 excess advance)
    const { payment, receipt } = await postPayment({
      flatId: 'flat_101',
      amountPaise: 150000, // ₹1,500
      paymentDate: '2026-10-15',
      paymentMode: 'UPI',
      referenceNumber: 'UPI123456789',
      allocations: [
        {
          targetType: 'MAINTENANCE',
          targetId: 'bill_oct',
          amountPaise: 120000,
        },
      ],
      idempotencyKey: 'idem_test_1',
      actorUid: 'admin-1',
    });

    expect(payment.amountPaise).toBe(150000);
    expect(payment.allocatedPaise).toBe(120000);
    expect(payment.advancePaise).toBe(30000); // ₹300 advance
    expect(receipt.receiptNumber).toBe('REC-2026-00001');

    // 2. Bill must now be PAID
    const updatedBill = store.maintenance_bills['bill_oct'];
    expect(updatedBill.paidAmountPaise).toBe(120000);
    expect(updatedBill.outstandingAmountPaise).toBe(0);
    expect(updatedBill.status).toBe('PAID');

    // 3. Advance credit created
    const advanceCredit = store.advance_credits[`adv_${payment.id}`];
    expect(advanceCredit).toBeDefined();
    expect(advanceCredit.originalAmountPaise).toBe(30000);
    expect(advanceCredit.remainingAmountPaise).toBe(30000);
    expect(advanceCredit.status).toBe('ACTIVE');

    // 4. Financial ledger receipt posted & summary updated
    const summary = store.financial_summaries['main'];
    expect(summary.availableBalancePaise).toBe(650000); // 5000 + 1500 = ₹6,500
    expect(summary.totalCollectedPaise).toBe(150000);

    // 5. Test advance credit application
    // Suppose November bill is generated: ₹1,200 due
    store.maintenance_bills['bill_nov'] = {
      id: 'bill_nov',
      flatId: 'flat_101',
      billingPeriod: '2026-11',
      baseAmountPaise: 120000,
      penaltyAmountPaise: 0,
      totalAmountPaise: 120000,
      paidAmountPaise: 0,
      outstandingAmountPaise: 120000,
      dueDate: '2026-11-10',
      status: 'UNPAID',
    };

    // Apply ₹300 advance credit to November bill
    const updatedCredit = await applyAdvanceCredit({
      creditId: advanceCredit.id,
      allocations: [
        {
          targetType: 'MAINTENANCE',
          targetId: 'bill_nov',
          amountPaise: 30000,
        },
      ],
      actorUid: 'admin-1',
    });

    expect(updatedCredit.remainingAmountPaise).toBe(0);
    expect(updatedCredit.status).toBe('EXHAUSTED');

    // November bill should now be PARTIALLY paid with ₹900 remaining
    const billNov = store.maintenance_bills['bill_nov'];
    expect(billNov.paidAmountPaise).toBe(30000);
    expect(billNov.outstandingAmountPaise).toBe(90000);
    expect(billNov.status).toBe('PARTIAL');

    // Available cash must NOT have changed when applying advance credit!
    expect(store.financial_summaries['main'].availableBalancePaise).toBe(650000);

    // 6. Test reversal guard: reversing payment should fail if advance credit was consumed!
    await expect(
      reversePayment({
        paymentId: payment.id,
        reversalReason: 'Duplicate entry error',
        actorUid: 'admin-1',
      })
    ).rejects.toThrow(/advance credit has already been partially or fully applied/);
  });

  it('rejects allocations exceeding bill outstanding balance', async () => {
    const store: Record<string, Record<string, any>> = {
      flats: {
        flat_101: {
          id: 'flat_101',
          flatNumber: '101',
          status: 'ACTIVE',
        },
      },
      maintenance_bills: {
        bill_1: {
          id: 'bill_1',
          flatId: 'flat_101',
          outstandingAmountPaise: 50000, // ₹500
          status: 'UNPAID',
        },
      },
      idempotency_keys: {},
      counters: {},
    };

    vi.spyOn(adminDb, 'runTransaction').mockImplementation(async (fn: any) => {
      const mockTx = {
        get: vi.fn().mockImplementation(async (ref: any) => ({
          exists: !!store[ref.collName]?.[ref.id],
          data: () => store[ref.collName]?.[ref.id],
        })),
        set: vi.fn(),
        update: vi.fn(),
      };
      return await fn(mockTx);
    });

    vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => {
      return {
        doc: (docId: string) => ({ collName, id: docId }),
      } as any;
    });

    // Try to allocate ₹600 (60000p) when only ₹500 is due
    await expect(
      postPayment({
        flatId: 'flat_101',
        amountPaise: 60000,
        paymentDate: '2026-10-15',
        paymentMode: 'CASH',
        allocations: [{ targetType: 'MAINTENANCE', targetId: 'bill_1', amountPaise: 60000 }],
        idempotencyKey: 'idem_fail_1',
        actorUid: 'admin-1',
      })
    ).rejects.toThrow(/exceeds bill "bill_1" outstanding balance/);
  });

  it('successfully reverses a payment without consumed advances, restoring bill balances', async () => {
    const store: Record<string, Record<string, any>> = {
      flats: {
        flat_101: { id: 'flat_101', flatNumber: '101', status: 'ACTIVE' },
      },
      maintenance_bills: {
        bill_101: {
          id: 'bill_101',
          flatId: 'flat_101',
          baseAmountPaise: 100000,
          penaltyAmountPaise: 0,
          totalAmountPaise: 100000,
          paidAmountPaise: 0,
          outstandingAmountPaise: 100000,
          status: 'UNPAID',
        },
      },
      financial_summaries: {
        main: {
          availableBalancePaise: 500000,
          totalCollectedPaise: 0,
          totalExpensesPaise: 0,
          outstandingDuesPaise: 100000,
          advanceBalancePaise: 0,
        },
      },
      counters: {},
      payments: {},
      payment_allocations: {},
      advance_credits: {},
      receipts: {},
      financial_ledger: {},
      idempotency_keys: {},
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
        doc: (docId: string) => ({ collName, id: docId }),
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

    // 1. Post payment
    const { payment, receipt } = await postPayment({
      flatId: 'flat_101',
      amountPaise: 100000,
      paymentDate: '2026-10-15',
      paymentMode: 'CASH',
      allocations: [{ targetType: 'MAINTENANCE', targetId: 'bill_101', amountPaise: 100000 }],
      idempotencyKey: 'idem_rev_1',
      actorUid: 'admin-1',
    });

    expect(store.maintenance_bills['bill_101'].status).toBe('PAID');
    expect(store.financial_summaries['main'].availableBalancePaise).toBe(600000);

    // 2. Reverse payment
    const reversedPayment = await reversePayment({
      paymentId: payment.id,
      reversalReason: 'Wrong receipt issued',
      actorUid: 'admin-1',
    });

    expect(reversedPayment.status).toBe('REVERSED');
    // Bill must be restored to UNPAID with full outstanding balance
    expect(store.maintenance_bills['bill_101'].status).toBe('UNPAID');
    expect(store.maintenance_bills['bill_101'].outstandingAmountPaise).toBe(100000);
    expect(store.maintenance_bills['bill_101'].paidAmountPaise).toBe(0);

    // Receipt must be cancelled
    expect(store.receipts[`receipt_${receipt.receiptNumber}`].status).toBe('CANCELLED');

    // Available cash balance must be restored back to ₹5,000 (500000 paise)
    expect(store.financial_summaries['main'].availableBalancePaise).toBe(500000);
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateMonthlyBills } from './generator';
import { adminDb } from '@/lib/firebase/admin';

describe('Monthly Bill Generator', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('generates bills deterministically and prevents duplicates on rerun', async () => {
    // In-memory mock store
    const store: Record<string, Record<string, any>> = {
      society_settings: {
        config: {
          societyName: 'Gokuldham Society',
          isSetupCompleted: true,
          billingDay: 1,
          dueDay: 10,
          latePenalty: { enabled: true, type: 'FIXED', value: 100, gracePeriodDays: 5 },
        },
      },
      flats: {
        flat_101: {
          id: 'flat_101',
          flatNumber: '101',
          blockName: 'A',
          categoryId: 'cat_1bhk',
          categoryName: '1 BHK',
          currentOwnerUid: 'owner-1',
          ownerName: 'Jethalal Gada',
          status: 'ACTIVE',
        },
        flat_102: {
          id: 'flat_102',
          flatNumber: '102',
          blockName: 'A',
          categoryId: 'cat_2bhk',
          categoryName: '2 BHK',
          currentOwnerUid: 'owner-2',
          ownerName: 'Taarak Mehta',
          status: 'ACTIVE',
        },
        flat_inactive: {
          id: 'flat_inactive',
          flatNumber: '103',
          blockName: 'A',
          categoryId: 'cat_1bhk',
          categoryName: '1 BHK',
          status: 'INACTIVE', // Inactive flat must be skipped
        },
      },
      maintenance_categories: {
        cat_1bhk: { id: 'cat_1bhk', monthlyAmountPaise: 120000 }, // ₹1,200
        cat_2bhk: { id: 'cat_2bhk', monthlyAmountPaise: 200000 }, // ₹2,000
      },
      maintenance_rates: {},
      maintenance_bills: {},
      billing_jobs: {},
      audit_logs: {},
    };

    const mockBatch = {
      set: vi.fn((ref: any, data: any) => {
        if (!store[ref.collName]) store[ref.collName] = {};
        store[ref.collName][ref.id] = data;
      }),
      commit: vi.fn().mockResolvedValue(true),
    };

    vi.spyOn(adminDb, 'batch').mockReturnValue(mockBatch as any);

    vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => {
      return {
        doc: (docId: string) => ({
          collName,
          id: docId,
          get: vi.fn().mockImplementation(async () => {
            const data = store[collName]?.[docId];
            return {
              exists: !!data,
              data: () => data,
            };
          }),
          set: vi.fn().mockImplementation(async (data) => {
            if (!store[collName]) store[collName] = {};
            store[collName][docId] = data;
          }),
        }),
        where: (field: string, op: string, value: any) => ({
          where: (f2: string, op2: string, v2: any) => ({
            orderBy: () => ({
              limit: () => ({
                get: vi.fn().mockImplementation(async () => {
                  const items = Object.values(store[collName] || {}).filter(
                    (item: any) => item[field] === value && item[f2] <= v2
                  );
                  return {
                    empty: items.length === 0,
                    docs: items.map((item) => ({ data: () => item })),
                  };
                }),
              }),
            }),
          }),
          get: vi.fn().mockImplementation(async () => {
            const items = Object.values(store[collName] || {}).filter(
              (item: any) => item[field] === value
            );
            return {
              empty: items.length === 0,
              docs: items.map((item) => ({ data: () => item })),
            };
          }),
        }),
      } as any;
    });

    // 1. First run: Generates bills for 2 active flats
    const job1 = await generateMonthlyBills({
      billingPeriod: '2026-11',
      triggeredBy: 'admin-1',
    });

    expect(job1.status).toBe('COMPLETED');
    expect(job1.totalFlats).toBe(2);
    expect(job1.generatedCount).toBe(2);
    expect(job1.skippedCount).toBe(0);
    expect(job1.errorCount).toBe(0);

    // Verify generated bill 101
    const bill101 = store.maintenance_bills['BILL_flat_101_2026-11'];
    expect(bill101).toBeDefined();
    expect(bill101.id).toBe('BILL_flat_101_2026-11');
    expect(bill101.flatNumber).toBe('101');
    expect(bill101.baseAmountPaise).toBe(120000);
    expect(bill101.outstandingAmountPaise).toBe(120000);
    expect(bill101.dueDate).toBe('2026-11-10');
    expect(bill101.status).toBe('UNPAID');

    // Verify generated bill 102
    const bill102 = store.maintenance_bills['BILL_flat_102_2026-11'];
    expect(bill102).toBeDefined();
    expect(bill102.baseAmountPaise).toBe(200000);

    // Inactive flat should have no bill
    expect(store.maintenance_bills['BILL_flat_inactive_2026-11']).toBeUndefined();

    // 2. Second run for same period: IDEMPOTENCY / Duplicate prevention
    const job2 = await generateMonthlyBills({
      billingPeriod: '2026-11',
      triggeredBy: 'admin-1',
    });

    expect(job2.status).toBe('COMPLETED');
    expect(job2.totalFlats).toBe(2);
    expect(job2.generatedCount).toBe(0); // 0 new bills generated
    expect(job2.skippedCount).toBe(2); // Both skipped because already existing
    expect(job2.errorCount).toBe(0);
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getEffectiveRateForCategory,
  updateCategoryRate,
  getCategoryRateHistory,
} from './rates';
import { adminDb } from '@/lib/firebase/admin';

describe('Category Rate History & Protection', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects negative rate amounts', async () => {
    await expect(
      updateCategoryRate({
        categoryId: 'cat_1bhk',
        newAmountPaise: -100,
        effectiveFrom: '2026-11-01',
        actorUid: 'admin-1',
      })
    ).rejects.toThrow('cannot be negative');
  });

  it('updates category rate and preserves historical rate query', async () => {
    // In-memory mock store
    const store: Record<string, Record<string, any>> = {
      maintenance_categories: {
        cat_1bhk: {
          id: 'cat_1bhk',
          name: '1 BHK',
          monthlyAmountPaise: 100000, // ₹1,000
          status: 'ACTIVE',
        },
      },
      maintenance_rates: {
        rate_initial: {
          id: 'rate_initial',
          categoryId: 'cat_1bhk',
          amountPaise: 100000,
          effectiveFrom: '2026-04-01',
          createdBy: 'admin-1',
        },
      },
      audit_logs: {},
    };

    const mockBatch = {
      set: vi.fn((ref: any, data: any) => {
        store[ref.collName][ref.id] = data;
      }),
      update: vi.fn((ref: any, data: any) => {
        store[ref.collName][ref.id] = { ...store[ref.collName][ref.id], ...data };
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
                  items.sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));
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

    // 1. Check rate for period 2026-05 (should be ₹1,000)
    const rateMay = await getEffectiveRateForCategory('cat_1bhk', '2026-05');
    expect(rateMay).toBe(100000);

    // 2. Admin increases rate to ₹1,500 effective from 2026-11-01
    const newRate = await updateCategoryRate({
      categoryId: 'cat_1bhk',
      newAmountPaise: 150000,
      effectiveFrom: '2026-11-01',
      actorUid: 'admin-1',
      reason: 'Annual maintenance hike',
    });
    expect(newRate.amountPaise).toBe(150000);

    // 3. Historical rate protection:
    // Period 2026-10 (October) must STILL resolve to ₹1,000!
    const rateOct = await getEffectiveRateForCategory('cat_1bhk', '2026-10');
    expect(rateOct).toBe(100000);

    // 4. Future period 2026-11 (November) must resolve to ₹1,500!
    const rateNov = await getEffectiveRateForCategory('cat_1bhk', '2026-11');
    expect(rateNov).toBe(150000);

    // 5. Rate history should list both rates
    const history = await getCategoryRateHistory('cat_1bhk');
    expect(history.length).toBe(2);
    expect(history[0].amountPaise).toBe(150000);
    expect(history[1].amountPaise).toBe(100000);
  });
});

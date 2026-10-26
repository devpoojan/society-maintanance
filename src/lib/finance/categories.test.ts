import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getCategories, createCategory, initializeDefaultCategories } from './categories';
import { adminDb } from '@/lib/firebase/admin';

describe('Finance Categories Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('initializes default categories and retrieves active list', async () => {
    const store: Record<string, any> = {};

    const mockBatch = {
      set: vi.fn((ref: any, data: any) => {
        store[ref.id] = data;
      }),
      commit: vi.fn().mockResolvedValue(true),
    };

    vi.spyOn(adminDb, 'batch').mockReturnValue(mockBatch as any);

    vi.spyOn(adminDb, 'collection').mockImplementation(() => {
      return {
        doc: (id: string) => ({
          id,
          get: vi.fn().mockImplementation(async () => ({
            exists: !!store[id],
            data: () => store[id],
          })),
        }),
        where: (field: string, op: string, val: any) => ({
          where: (f2: string, op2: string, v2: any) => ({
            get: vi.fn().mockImplementation(async () => {
              const items = Object.values(store).filter(
                (item: any) => item[field] === val && item[f2] === v2
              );
              return {
                empty: items.length === 0,
                docs: items.map((item) => ({ data: () => item })),
              };
            }),
          }),
        }),
      } as any;
    });

    await initializeDefaultCategories();
    expect(mockBatch.commit).toHaveBeenCalled();

    // Check expense categories retrieval
    const expenseCats = await getCategories('EXPENSE');
    expect(expenseCats.length).toBeGreaterThan(0);
    expect(expenseCats.some((c) => c.name === 'Security Salary')).toBe(true);

    // Check income categories retrieval
    const incomeCats = await getCategories('INCOME');
    expect(incomeCats.length).toBeGreaterThan(0);
    expect(incomeCats.some((c) => c.name === 'Parking Fee')).toBe(true);
  });

  it('creates custom finance category', async () => {
    let savedDoc: any = null;

    vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => ({
      doc: () => ({
        set: vi.fn().mockImplementation((data) => {
          if (collName === 'finance_categories') {
            savedDoc = data;
          }
        }),
      }),
    } as any));

    const newCat = await createCategory({
      name: 'Clubhouse Event Fee',
      type: 'INCOME',
      actorUid: 'admin-1',
    });

    expect(newCat.name).toBe('Clubhouse Event Fee');
    expect(newCat.type).toBe('INCOME');
    expect(newCat.isDefault).toBe(false);
    expect(savedDoc.name).toBe('Clubhouse Event Fee');
  });
});

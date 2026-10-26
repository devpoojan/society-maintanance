import { describe, it, expect, vi } from 'vitest';
import { generateReceiptNumberInTransaction } from './receipts';
import { adminDb } from '@/lib/firebase/admin';

describe('Sequential Receipt Number Generator', () => {
  it('generates sequential receipt numbers with 5-digit padding', async () => {
    const store: Record<string, any> = {};

    const mockTx: any = {
      get: vi.fn().mockImplementation(async (ref: any) => {
        const data = store[ref.id];
        return {
          exists: !!data,
          data: () => data,
        };
      }),
      set: vi.fn().mockImplementation((ref: any, data: any) => {
        store[ref.id] = data;
      }),
    };

    vi.spyOn(adminDb, 'collection').mockImplementation(() => ({
      doc: (id: string) => ({ id }),
    } as any));

    const num1 = await generateReceiptNumberInTransaction(mockTx, 2026);
    expect(num1).toBe('REC-2026-00001');

    const num2 = await generateReceiptNumberInTransaction(mockTx, 2026);
    expect(num2).toBe('REC-2026-00002');

    const numYear2 = await generateReceiptNumberInTransaction(mockTx, 2027);
    expect(numYear2).toBe('REC-2027-00001');
  });
});

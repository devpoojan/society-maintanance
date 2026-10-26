import { describe, it, expect, vi } from 'vitest';
import { checkIdempotencyInTransaction, recordIdempotencyInTransaction } from './idempotency';

describe('Idempotency Service', () => {
  it('returns cached result payload when key already exists in transaction', async () => {
    const mockTx: any = {
      get: vi.fn().mockResolvedValue({
        exists: true,
        data: () => ({
          key: 'idem_key_1',
          resultPayload: { paymentId: 'pay_999', status: 'COMMITTED' },
        }),
      }),
    };

    const result = await checkIdempotencyInTransaction(mockTx, 'idem_key_1');
    expect(result).toEqual({ paymentId: 'pay_999', status: 'COMMITTED' });
  });

  it('returns null when key does not exist', async () => {
    const mockTx: any = {
      get: vi.fn().mockResolvedValue({
        exists: false,
      }),
    };

    const result = await checkIdempotencyInTransaction(mockTx, 'new_key');
    expect(result).toBeNull();
  });

  it('records idempotency key inside transaction', () => {
    let savedKeyData: any = null;
    const mockTx: any = {
      set: vi.fn((ref, data) => {
        savedKeyData = data;
      }),
    };

    recordIdempotencyInTransaction(
      mockTx,
      'key_123',
      'PAYMENT_POSTING',
      { paymentId: 'pay_123' },
      'admin-1'
    );

    expect(savedKeyData.key).toBe('key_123');
    expect(savedKeyData.operationType).toBe('PAYMENT_POSTING');
    expect(savedKeyData.resultPayload.paymentId).toBe('pay_123');
    expect(savedKeyData.createdBy).toBe('admin-1');
  });
});

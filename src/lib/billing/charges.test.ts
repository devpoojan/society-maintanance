import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  previewSpecialCharge,
  createSpecialCharge,
  cancelSpecialCharge,
} from './charges';
import { adminDb } from '@/lib/firebase/admin';

describe('Special Charges Module', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const mockFlats = {
    flat_A101: {
      id: 'flat_A101',
      flatNumber: '101',
      blockId: 'block_A',
      blockName: 'A',
      ownerName: 'Ramesh Patel',
      currentOwnerUid: 'uid_1',
      status: 'ACTIVE',
    },
    flat_A102: {
      id: 'flat_A102',
      flatNumber: '102',
      blockId: 'block_A',
      blockName: 'A',
      ownerName: 'Suresh Shah',
      currentOwnerUid: 'uid_2',
      status: 'ACTIVE',
    },
    flat_B201: {
      id: 'flat_B201',
      flatNumber: '201',
      blockId: 'block_B',
      blockName: 'B',
      ownerName: 'Mahesh Joshi',
      currentOwnerUid: 'uid_3',
      status: 'ACTIVE',
    },
    flat_inactive: {
      id: 'flat_inactive',
      flatNumber: '301',
      blockId: 'block_B',
      blockName: 'B',
      ownerName: 'Inactive Flat',
      currentOwnerUid: null,
      status: 'INACTIVE',
    },
  };

  it('correctly previews special charge targets and totals', async () => {
    vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => {
      if (collName === 'flats') {
        return {
          where: () => ({
            get: vi.fn().mockResolvedValue({
              docs: Object.values(mockFlats)
                .filter((f) => f.status === 'ACTIVE')
                .map((f) => ({ data: () => f })),
            }),
          }),
        } as any;
      }
      return {} as any;
    });

    // 1. Preview for ALL flats (3 active flats, ₹500 each = 50000 paise each)
    const previewAll = await previewSpecialCharge({
      amountPaise: 50000,
      targetScope: 'ALL',
    });
    expect(previewAll.totalTargetFlats).toBe(3);
    expect(previewAll.amountPerFlatPaise).toBe(50000);
    expect(previewAll.totalBilledPaise).toBe(150000); // ₹1,500

    // 2. Preview for BLOCK A only (2 flats)
    const previewBlock = await previewSpecialCharge({
      amountPaise: 50000,
      targetScope: 'BLOCK',
      targetIds: ['block_A'],
    });
    expect(previewBlock.totalTargetFlats).toBe(2);
    expect(previewBlock.totalBilledPaise).toBe(100000); // ₹1,000

    // 3. Preview for single specific FLAT
    const previewFlat = await previewSpecialCharge({
      amountPaise: 50000,
      targetScope: 'FLAT',
      targetIds: ['flat_B201'],
    });
    expect(previewFlat.totalTargetFlats).toBe(1);
    expect(previewFlat.totalBilledPaise).toBe(50000);
  });

  it('creates special charge and flat assessments, and allows cancellation if unpaid', async () => {
    const store: Record<string, Record<string, any>> = {
      flats: { ...mockFlats },
      special_charges: {},
      special_charge_assessments: {},
      audit_logs: {},
    };

    const mockBatch = {
      set: vi.fn((ref: any, data: any) => {
        if (!store[ref.collName]) store[ref.collName] = {};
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
          get: vi.fn().mockImplementation(async () => {
            const items = Object.values(store[collName] || {}).filter(
              (item: any) => item[field] === value
            );
            return {
              empty: items.length === 0,
              docs: items.map((item) => ({
                ref: { collName, id: item.id },
                data: () => item,
              })),
            };
          }),
        }),
      } as any;
    });

    // Create special charge for Block A
    const { charge, assessmentsCount } = await createSpecialCharge({
      title: 'Lift Repair Fund',
      description: 'Urgent lift maintenance for Wing A',
      amountPaise: 250000, // ₹2,500
      dueDate: '2026-11-20',
      targetScope: 'BLOCK',
      targetIds: ['block_A'],
      actorUid: 'admin-1',
    });

    expect(charge.title).toBe('Lift Repair Fund');
    expect(assessmentsCount).toBe(2);
    expect(charge.totalBilledPaise).toBe(500000); // ₹5,000

    // Verify assessments in store
    const assessmentA101 = store.special_charge_assessments[`SCA_${charge.id}_flat_A101`];
    expect(assessmentA101).toBeDefined();
    expect(assessmentA101.amountPaise).toBe(250000);
    expect(assessmentA101.status).toBe('UNPAID');

    // Cancel special charge (since unpaid, should succeed)
    await cancelSpecialCharge({
      chargeId: charge.id,
      actorUid: 'admin-1',
      reason: 'Budget covered by general fund',
    });

    expect(store.special_charges[charge.id].status).toBe('CANCELLED');
    expect(store.special_charge_assessments[`SCA_${charge.id}_flat_A101`].status).toBe('CANCELLED');
  });

  it('rejects cancellation if payments have already been collected', async () => {
    const chargeId = 'charge_with_payment';
    const store: Record<string, Record<string, any>> = {
      special_charges: {
        [chargeId]: {
          id: chargeId,
          title: 'Painting Fund',
          status: 'ACTIVE',
        },
      },
      special_charge_assessments: {
        sca_1: {
          id: 'sca_1',
          chargeId,
          paidAmountPaise: 10000, // Payment collected!
        },
      },
    };

    vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => {
      return {
        doc: (docId: string) => ({
          get: vi.fn().mockResolvedValue({
            exists: !!store[collName]?.[docId],
            data: () => store[collName]?.[docId],
          }),
        }),
        where: (f: string, op: string, v: any) => ({
          get: vi.fn().mockResolvedValue({
            docs: Object.values(store[collName] || {})
              .filter((item: any) => item[f] === v)
              .map((d) => ({ data: () => d })),
          }),
        }),
      } as any;
    });

    await expect(
      cancelSpecialCharge({
        chargeId,
        actorUid: 'admin-1',
      })
    ).rejects.toThrow(/payments have already been recorded/);
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { calculatePenaltyAmount, assessLatePenalties } from './penalties';
import { adminDb } from '@/lib/firebase/admin';

describe('Late Penalty Assessment Engine', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('calculatePenaltyAmount', () => {
    it('returns 0 when penalty policy is disabled', () => {
      const amount = calculatePenaltyAmount(100000, {
        enabled: false,
        type: 'FIXED',
        value: 100,
        gracePeriodDays: 5,
      });
      expect(amount).toBe(0);
    });

    it('calculates fixed penalty amount correctly in paise', () => {
      const amount = calculatePenaltyAmount(100000, {
        enabled: true,
        type: 'FIXED',
        value: 150, // ₹150
        gracePeriodDays: 5,
      });
      expect(amount).toBe(15000); // 15000 paise
    });

    it('calculates percentage penalty based on outstanding dues', () => {
      // Outstanding: ₹2,000 (200000 paise), 2% penalty = ₹40 (4000 paise)
      const amount = calculatePenaltyAmount(200000, {
        enabled: true,
        type: 'PERCENTAGE',
        value: 2,
        gracePeriodDays: 5,
      });
      expect(amount).toBe(4000);
    });

    it('rounds percentage penalty to nearest integer paise', () => {
      // Outstanding: ₹1,555.50 (155550 paise), 2.5% penalty = 3888.75 -> 3889 paise
      const amount = calculatePenaltyAmount(155550, {
        enabled: true,
        type: 'PERCENTAGE',
        value: 2.5,
        gracePeriodDays: 5,
      });
      expect(amount).toBe(3889);
    });
  });

  describe('assessLatePenalties', () => {
    it('assesses penalties only after grace period, updates bill, and prevents duplicates', async () => {
      const store: Record<string, Record<string, any>> = {
        society_settings: {
          config: {
            latePenalty: {
              enabled: true,
              type: 'FIXED',
              value: 100, // ₹100
              gracePeriodDays: 5,
            },
          },
        },
        maintenance_bills: {
          bill_overdue: {
            id: 'bill_overdue',
            flatId: 'flat_101',
            billingPeriod: '2026-10',
            baseAmountPaise: 100000,
            penaltyAmountPaise: 0,
            totalAmountPaise: 100000,
            paidAmountPaise: 0,
            outstandingAmountPaise: 100000,
            dueDate: '2026-10-10', // Grace period ends 2026-10-15
            status: 'UNPAID',
          },
          bill_paid: {
            id: 'bill_paid',
            flatId: 'flat_102',
            billingPeriod: '2026-10',
            baseAmountPaise: 100000,
            penaltyAmountPaise: 0,
            totalAmountPaise: 100000,
            paidAmountPaise: 100000,
            outstandingAmountPaise: 0, // Fully paid -> must be skipped
            dueDate: '2026-10-10',
            status: 'PAID',
          },
        },
        penalty_assessments: {},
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

      // Case 1: Assessment run before grace period expires (e.g. 2026-10-12) -> should skip
      const resultEarly = await assessLatePenalties({
        billingPeriod: '2026-10',
        actorUid: 'admin-1',
        forceCurrentDate: '2026-10-12',
      });
      expect(resultEarly.assessedCount).toBe(0);
      expect(resultEarly.skippedCount).toBe(2);

      // Case 2: Assessment run after grace period expires (e.g. 2026-10-16) -> assesses overdue bill
      const resultDue = await assessLatePenalties({
        billingPeriod: '2026-10',
        actorUid: 'admin-1',
        forceCurrentDate: '2026-10-16',
      });
      expect(resultDue.assessedCount).toBe(1);
      expect(resultDue.totalPenaltyPaise).toBe(10000); // ₹100
      expect(resultDue.skippedCount).toBe(1); // bill_paid skipped

      // Verify bill updated
      const updatedBill = store.maintenance_bills['bill_overdue'];
      expect(updatedBill.penaltyAmountPaise).toBe(10000);
      expect(updatedBill.totalAmountPaise).toBe(110000); // 1000 + 100
      expect(updatedBill.outstandingAmountPaise).toBe(110000);
      expect(updatedBill.status).toBe('OVERDUE');

      // Verify penalty record created
      const penaltyRecord = store.penalty_assessments['PENALTY_bill_overdue_2026-10'];
      expect(penaltyRecord).toBeDefined();
      expect(penaltyRecord.amountPaise).toBe(10000);
      expect(penaltyRecord.status).toBe('ACTIVE');

      // Case 3: Re-running assessment for same period -> DUPLICATE PREVENTION
      const resultRerun = await assessLatePenalties({
        billingPeriod: '2026-10',
        actorUid: 'admin-1',
        forceCurrentDate: '2026-10-17',
      });
      expect(resultRerun.assessedCount).toBe(0);
      expect(resultRerun.skippedCount).toBe(2); // Both skipped (one already assessed, one paid)
    });
  });
});

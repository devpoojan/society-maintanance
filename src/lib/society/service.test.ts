import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getSocietyConfig, executeSocietySetup, SetupPayload } from './service';
import { adminDb } from '@/lib/firebase/admin';

describe('Society Setup Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns null when society configuration does not exist', async () => {
    vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => {
      if (collName === 'society_settings') {
        return {
          doc: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue({ exists: false }),
          }),
        } as any;
      }
      return {} as any;
    });

    const config = await getSocietyConfig();
    expect(config).toBeNull();
  });

  it('rejects execution if society setup has already been completed', async () => {
    vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => {
      if (collName === 'society_settings') {
        return {
          doc: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue({
              exists: true,
              data: () => ({ isSetupCompleted: true, societyName: 'Existing Society' }),
            }),
          }),
        } as any;
      }
      return {} as any;
    });

    const mockPayload: SetupPayload = {
      societyInfo: { name: 'New Society' },
      structure: { wingsEnabled: false, blocks: [], categories: [{ name: '1 BHK', monthlyAmountRupees: 1000 }] },
      flats: [],
      financial: { openingDate: '2026-04-01', openingCashRupees: 5000, openingBankRupees: 10000 },
      billing: { billingDay: 1, dueDay: 10, latePenalty: { enabled: false, type: 'FIXED', value: 0, gracePeriodDays: 0 } },
    };

    const result = await executeSocietySetup(mockPayload, 'admin-123');
    expect(result.success).toBe(false);
    expect(result.error).toContain('already been completed');
  });
});

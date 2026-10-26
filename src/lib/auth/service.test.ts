import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getSyntheticEmail, disableAdminAccount } from './service';
import { adminDb } from '@/lib/firebase/admin';

describe('Authentication Service & RBAC Logic', () => {
  it('generates consistent, collision-free synthetic emails for E.164 mobile numbers', () => {
    expect(getSyntheticEmail('+919876543210')).toBe('m_919876543210@auth.society.internal');
    expect(getSyntheticEmail('+14155552671')).toBe('m_14155552671@auth.society.internal');
  });

  describe('disableAdminAccount rules', () => {
    it('prevents an administrator from disabling their own account', async () => {
      const result = await disableAdminAccount('admin-123', 'admin-123');
      expect(result.success).toBe(false);
      expect(result.error).toContain('cannot disable their own account');
    });

    it('prevents disabling the final active administrator', async () => {
      // Mock Firestore get to return target user
      vi.spyOn(adminDb, 'collection').mockImplementation((collName: string) => {
        if (collName === 'users') {
          return {
            doc: vi.fn().mockReturnValue({
              get: vi.fn().mockResolvedValue({
                exists: true,
                data: () => ({
                  uid: 'admin-456',
                  role: 'ADMIN',
                  status: 'ACTIVE',
                }),
              }),
            }),
            where: vi.fn().mockReturnValue({
              where: vi.fn().mockReturnValue({
                get: vi.fn().mockResolvedValue({
                  size: 1, // Only 1 active admin!
                }),
              }),
            }),
          } as any;
        }
        return {} as any;
      });

      const result = await disableAdminAccount('admin-123', 'admin-456');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Cannot disable the final active administrator');
    });
  });
});

import { describe, it, expect } from 'vitest';
import { loginSchema, changePasswordSchema, createUserSchema } from './validation';

describe('Auth Validation Schemas', () => {
  describe('loginSchema', () => {
    it('accepts valid 10-digit mobile and password >= 6 chars', () => {
      const res = loginSchema.safeParse({
        mobile: '9876543210',
        password: 'securepassword',
      });
      expect(res.success).toBe(true);
    });

    it('accepts valid E.164 mobile and password', () => {
      const res = loginSchema.safeParse({
        mobile: '+919876543210',
        password: 'securepassword',
      });
      expect(res.success).toBe(true);
    });

    it('rejects short passwords', () => {
      const res = loginSchema.safeParse({
        mobile: '9876543210',
        password: '123',
      });
      expect(res.success).toBe(false);
    });

    it('rejects invalid mobile numbers', () => {
      const res = loginSchema.safeParse({
        mobile: 'not-a-number',
        password: 'securepassword',
      });
      expect(res.success).toBe(false);
    });
  });

  describe('changePasswordSchema', () => {
    it('accepts matching new passwords', () => {
      const res = changePasswordSchema.safeParse({
        currentPassword: 'oldpassword',
        newPassword: 'newsecurepassword',
        confirmPassword: 'newsecurepassword',
      });
      expect(res.success).toBe(true);
    });

    it('rejects mismatched new passwords', () => {
      const res = changePasswordSchema.safeParse({
        currentPassword: 'oldpassword',
        newPassword: 'newsecurepassword',
        confirmPassword: 'differentpassword',
      });
      expect(res.success).toBe(false);
    });
  });

  describe('createUserSchema', () => {
    it('validates required fields and mobile number', () => {
      const res = createUserSchema.safeParse({
        fullName: 'Ramesh Patel',
        mobile: '9876543210',
        email: 'ramesh@example.com',
        role: 'MEMBER',
        initialPassword: 'password123',
        preferredLanguage: 'gu',
      });
      expect(res.success).toBe(true);
    });
  });
});

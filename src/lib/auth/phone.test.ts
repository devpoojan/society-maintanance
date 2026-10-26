import { describe, it, expect } from 'vitest';
import { normalizeMobileToE164, isValidMobileNumber, formatDisplayMobile } from './phone';

describe('Phone Number Normalization & Validation', () => {
  it('normalizes 10-digit Indian mobile numbers to E.164 with +91', () => {
    expect(normalizeMobileToE164('9876543210')).toBe('+919876543210');
    expect(normalizeMobileToE164('9123456789')).toBe('+919123456789');
  });

  it('handles spaces, dashes, and parentheses in numbers', () => {
    expect(normalizeMobileToE164('98765 43210')).toBe('+919876543210');
    expect(normalizeMobileToE164('+91 98765-43210')).toBe('+919876543210');
    expect(normalizeMobileToE164('(98765) 43210')).toBe('+919876543210');
  });

  it('handles leading 0 trunk prefix for Indian numbers', () => {
    expect(normalizeMobileToE164('09876543210')).toBe('+919876543210');
  });

  it('preserves existing E.164 numbers', () => {
    expect(normalizeMobileToE164('+919876543210')).toBe('+919876543210');
    expect(normalizeMobileToE164('+14155552671')).toBe('+14155552671');
  });

  it('rejects invalid mobile numbers', () => {
    expect(isValidMobileNumber('123')).toBe(false);
    expect(isValidMobileNumber('abcdefghij')).toBe(false);
    expect(isValidMobileNumber('')).toBe(false);
    expect(() => normalizeMobileToE164('abc')).toThrow();
  });

  it('formats E.164 numbers for display', () => {
    expect(formatDisplayMobile('+919876543210')).toBe('+91 98765 43210');
    expect(formatDisplayMobile('+14155552671')).toBe('+14155552671');
  });
});

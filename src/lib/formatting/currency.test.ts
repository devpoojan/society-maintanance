import { describe, it, expect } from 'vitest';
import {
  toPaise,
  toRupees,
  formatCurrency,
  addPaise,
  subtractPaise,
  multiplyPaise,
  calculatePercentagePaise,
} from './currency';

describe('Currency & Paise Utilities', () => {
  it('converts rupees to paise safely without floating point drift', () => {
    expect(toPaise(100)).toBe(10000);
    expect(toPaise(1250.5)).toBe(125050);
    expect(toPaise(1250.55)).toBe(125055);
    expect(toPaise(0.01)).toBe(1);
    expect(toPaise(0)).toBe(0);
  });

  it('converts paise to rupees correctly', () => {
    expect(toRupees(10000)).toBe(100);
    expect(toRupees(125050)).toBe(1250.5);
    expect(toRupees(1)).toBe(0.01);
    expect(toRupees(0)).toBe(0);
  });

  it('formats currency using Indian rupee numbering format', () => {
    expect(formatCurrency(10000000)).toContain('1,00,000.00');
    expect(formatCurrency(125050)).toContain('1,250.50');
    expect(formatCurrency(50000, { includeDecimals: false })).toContain('500');
  });

  it('performs exact addition of paise', () => {
    expect(addPaise(100000, 25000, 5000)).toBe(130000);
    expect(addPaise(0, 0)).toBe(0);
  });

  it('performs exact subtraction of paise', () => {
    expect(subtractPaise(100000, 25000)).toBe(75000);
    expect(subtractPaise(50000, 50000)).toBe(0);
  });

  it('performs exact multiplication of paise', () => {
    expect(multiplyPaise(50000, 3)).toBe(150000);
    expect(multiplyPaise(125050, 0)).toBe(0);
    expect(multiplyPaise(0, 10)).toBe(0);
  });

  it('calculates percentage rate on paise with round-half-up convention', () => {
    // 2% of ₹1,255.00 (125500 paise) = 2510 paise (₹25.10)
    expect(calculatePercentagePaise(125500, 2)).toBe(2510);
    // 2.5% of ₹1,000.00 (100000 paise) = 2500 paise (₹25.00)
    expect(calculatePercentagePaise(100000, 2.5)).toBe(2500);
    // 0%
    expect(calculatePercentagePaise(100000, 0)).toBe(0);
  });
});

import { describe, it, expect } from 'vitest';
import { amountInWordsEn, amountInWordsGu, formatAmountInWords } from './words';

describe('Amount to Words Utility', () => {
  it('converts amounts in paise to English words using Indian numbering', () => {
    expect(amountInWordsEn(100000)).toBe('One Thousand Rupees Only'); // ₹1,000
    expect(amountInWordsEn(125000)).toBe('One Thousand Two Hundred Fifty Rupees Only'); // ₹1,250
    expect(amountInWordsEn(25000000)).toBe('Two Lakh Fifty Thousand Rupees Only'); // ₹2,50,000
    expect(amountInWordsEn(0)).toBe('Zero Rupees Only');
  });

  it('converts amounts to Gujarati text', () => {
    expect(amountInWordsGu(100000)).toContain('રૂપિયા પૂરા');
    expect(amountInWordsGu(0)).toBe('શૂન્ય રૂપિયા પૂરા');
  });

  it('formats amount in words according to locale', () => {
    expect(formatAmountInWords(100000, 'en')).toBe('One Thousand Rupees Only');
    expect(formatAmountInWords(100000, 'gu')).toContain('રૂપિયા પૂરા');
  });
});

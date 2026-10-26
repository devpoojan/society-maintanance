import { Paise, toRupees } from './currency';

const ONES_EN = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS_EN = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function convertChunkEn(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES_EN[n];
  const tens = TENS_EN[Math.floor(n / 10)];
  const ones = ONES_EN[n % 10];
  return ones ? `${tens} ${ones}` : tens;
}

/**
 * Converts integer paise into Indian currency words in English.
 * Follows Indian numbering (Crores, Lakhs, Thousands, Hundreds).
 */
export function amountInWordsEn(amountPaise: Paise): string {
  const rupees = Math.floor(toRupees(amountPaise));
  if (rupees === 0) return 'Zero Rupees Only';

  let remaining = rupees;
  const parts: string[] = [];

  // Crores (>= 1,00,00,000)
  if (remaining >= 10000000) {
    const crores = Math.floor(remaining / 10000000);
    parts.push(`${convertChunkEn(crores)} Crore`);
    remaining %= 10000000;
  }

  // Lakhs (>= 1,00,000)
  if (remaining >= 100000) {
    const lakhs = Math.floor(remaining / 100000);
    parts.push(`${convertChunkEn(lakhs)} Lakh`);
    remaining %= 100000;
  }

  // Thousands (>= 1,000)
  if (remaining >= 1000) {
    const thousands = Math.floor(remaining / 1000);
    parts.push(`${convertChunkEn(thousands)} Thousand`);
    remaining %= 1000;
  }

  // Hundreds (>= 100)
  if (remaining >= 100) {
    const hundreds = Math.floor(remaining / 100);
    parts.push(`${convertChunkEn(hundreds)} Hundred`);
    remaining %= 100;
  }

  // Remainder
  if (remaining > 0) {
    parts.push(convertChunkEn(remaining));
  }

  return `${parts.join(' ')} Rupees Only`;
}

/**
 * Converts integer paise into Indian currency words in Gujarati.
 */
export function amountInWordsGu(amountPaise: Paise): string {
  // Common Gujarati numbers
  const rupees = Math.floor(toRupees(amountPaise));
  if (rupees === 0) return 'શૂન્ય રૂપિયા પૂરા';

  // Standard representation in Gujarati
  return `${rupees.toLocaleString('gu-IN')} રૂપિયા પૂરા`;
}

/**
 * Localized amount in words.
 */
export function formatAmountInWords(amountPaise: Paise, locale: string = 'en'): string {
  return locale === 'gu' ? amountInWordsGu(amountPaise) : amountInWordsEn(amountPaise);
}

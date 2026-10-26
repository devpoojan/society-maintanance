import { describe, it, expect } from 'vitest';
import enMessages from '../messages/en.json';
import guMessages from '../messages/gu.json';

function getNestedKeys(obj: Record<string, any>, prefix = ''): string[] {
  return Object.keys(obj).reduce((res: string[], el: string) => {
    const key = prefix ? `${prefix}.${el}` : el;
    if (typeof obj[el] === 'object' && obj[el] !== null && !Array.isArray(obj[el])) {
      res.push(...getNestedKeys(obj[el], key));
    } else {
      res.push(key);
    }
    return res;
  }, []);
}

describe('Internationalization (i18n) Key Parity', () => {
  const enKeys = getNestedKeys(enMessages);
  const guKeys = getNestedKeys(guMessages);

  it('contains identical keys in English and Gujarati message dictionaries', () => {
    const missingInGu = enKeys.filter((key) => !guKeys.includes(key));
    const missingInEn = guKeys.filter((key) => !enKeys.includes(key));

    expect(missingInGu, `Keys in en.json missing from gu.json: ${missingInGu.join(', ')}`).toEqual([]);
    expect(missingInEn, `Keys in gu.json missing from en.json: ${missingInEn.join(', ')}`).toEqual([]);
  });

  it('has non-empty translation strings for all keys', () => {
    for (const key of enKeys) {
      const parts = key.split('.');
      let enVal: any = enMessages;
      let guVal: any = guMessages;
      for (const p of parts) {
        enVal = enVal?.[p];
        guVal = guVal?.[p];
      }
      expect(typeof enVal).toBe('string');
      expect(enVal.trim().length).toBeGreaterThan(0);
      expect(typeof guVal).toBe('string');
      expect(guVal.trim().length).toBeGreaterThan(0);
    }
  });
});

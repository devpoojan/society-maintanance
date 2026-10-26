/**
 * Phone number normalization and validation utilities for E.164 format.
 * Standardizes mobile numbers across society records and login queries.
 */

export function normalizeMobileToE164(input: string, defaultCountryCode = '+91'): string {
  if (!input) {
    throw new Error('Mobile number cannot be empty');
  }

  // Remove spaces, hyphens, brackets, and periods
  let cleaned = input.trim().replace(/[\s\-\(\)\.]/g, '');

  if (cleaned.startsWith('+')) {
    // Already has international prefix
    cleaned = '+' + cleaned.replace(/\D/g, '');
  } else if (cleaned.startsWith('00')) {
    // 00 prefix for international dialing
    cleaned = '+' + cleaned.substring(2).replace(/\D/g, '');
  } else if (cleaned.startsWith('0') && cleaned.length === 11) {
    // Indian trunk prefix (0XXXXXXXXXX)
    cleaned = defaultCountryCode + cleaned.substring(1).replace(/\D/g, '');
  } else if (cleaned.length === 10) {
    // Standard 10-digit Indian mobile
    cleaned = defaultCountryCode + cleaned.replace(/\D/g, '');
  } else {
    // Fallback attempt
    cleaned = defaultCountryCode + cleaned.replace(/\D/g, '');
  }

  // Validate E.164 format (+ followed by 8 to 15 digits)
  const e164Regex = /^\+[1-9]\d{7,14}$/;
  if (!e164Regex.test(cleaned)) {
    throw new Error(`Invalid mobile number format: "${input}"`);
  }

  return cleaned;
}

/**
 * Validates whether an input string is a valid Indian 10-digit or E.164 mobile number.
 */
export function isValidMobileNumber(input: string): boolean {
  try {
    normalizeMobileToE164(input);
    return true;
  } catch {
    return false;
  }
}

/**
 * Formats an E.164 number into a friendly display format (e.g. +91 98765 43210).
 */
export function formatDisplayMobile(e164: string): string {
  if (!e164) return '';
  if (e164.startsWith('+91') && e164.length === 13) {
    return `+91 ${e164.slice(3, 8)} ${e164.slice(8)}`;
  }
  return e164;
}

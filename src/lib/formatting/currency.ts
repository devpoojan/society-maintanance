/**
 * Money and Currency Utilities
 * All financial amounts must be represented and stored as integer paise.
 * Never use JavaScript floating-point arithmetic for persistent financial records.
 */

export type Paise = number;

/**
 * Converts a rupee float/number to integer paise safely.
 * Example: 1250.50 -> 125050
 */
export function toPaise(rupees: number): Paise {
  if (isNaN(rupees)) return 0;
  return Math.round(rupees * 100);
}

/**
 * Converts integer paise to rupees.
 * Example: 125050 -> 1250.50
 */
export function toRupees(paise: Paise): number {
  if (!paise || isNaN(paise)) return 0;
  return paise / 100;
}

/**
 * Formats integer paise into standard Indian rupee currency string.
 * Example: 12500000 -> ₹1,25,000.00
 */
export function formatCurrency(paise: Paise, options: { includeDecimals?: boolean } = {}): string {
  const { includeDecimals = true } = options;
  const rupees = toRupees(paise);

  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  }).format(rupees);

  return formatted;
}

export const formatPaiseToRupees = formatCurrency;

/**
 * Safe integer addition for paise.
 */
export function addPaise(...amounts: Paise[]): Paise {
  return amounts.reduce((acc, curr) => acc + (curr || 0), 0);
}

/**
 * Safe integer subtraction for paise.
 */
export function subtractPaise(total: Paise, minus: Paise): Paise {
  return (total || 0) - (minus || 0);
}

/**
 * Safe integer multiplication for paise with a count or factor.
 */
export function multiplyPaise(amount: Paise, factor: number): Paise {
  if (!amount || !factor) return 0;
  return Math.round(amount * factor);
}

/**
 * Calculates a percentage rate on an integer paise amount with deterministic rounding.
 * Example: 2% on 125500 paise (₹1,255.00) = 2510 paise (₹25.10)
 */
export function calculatePercentagePaise(basePaise: Paise, ratePercent: number): Paise {
  if (!basePaise || !ratePercent) return 0;
  return Math.round((basePaise * ratePercent) / 100);
}

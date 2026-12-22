const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const ENGLISH_DIGIT_MAP: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

/**
 * Convert any Nepali (Devanagari) digits in a string to ASCII English digits.
 */
export function toEnglishDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  return String(input).replace(/[०-९]/g, (ch) => ENGLISH_DIGIT_MAP[ch] ?? ch);
}

/**
 * Convert ASCII English digits in a string/number to Nepali (Devanagari) digits.
 */
export function toNepaliDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  return String(input).replace(/[0-9]/g, (ch) => NEPALI_DIGITS[Number(ch)] ?? ch);
}

export function formatDigits(
  input: string | number | null | undefined,
  useNepali: boolean
): string {
  return useNepali ? toNepaliDigits(input) : toEnglishDigits(input);
}

/**
 * Normalize numeric input accepting both Nepali and English digits, stripping commas and spaces.
 * Returns null if blank, NaN if non-numeric.
 */
export function parseLocalizedNumber(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : NaN;
  }
  const normalized = toEnglishDigits(raw).replace(/,/g, '').trim();
  if (normalized === '') return null;
  // Reject malformed strings like "12abc" or "1.2.3"
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(normalized)) {
    return NaN;
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? num : NaN;
}

/**
 * Normalize searchable text so Nepali digits and English digits match interchangeably.
 */
export function normalizeSearchText(text: string): string {
  return toEnglishDigits(text).toLowerCase().trim();
}

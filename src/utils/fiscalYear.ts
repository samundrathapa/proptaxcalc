import { toEnglishDigits, toNepaliDigits } from './nepaliNumber';

export const MIN_HISTORICAL_RATE_YEAR = 2050;
export const MIN_FISCAL_YEAR = 2058;
export const MAX_FISCAL_YEAR = 2083;
export const DEFAULT_START_FISCAL_YEAR = 2073;
export const DEFAULT_END_FISCAL_YEAR = 2083;
export const NEW_BUILDING_RATE_START_YEAR = 2073;
export const FALLBACK_SOURCE_YEAR = 2082;
export const FALLBACK_TARGET_YEAR = 2083;

export function getFiscalYearLabel(startYear: number, useNepali = false): string {
  const nextTwo = String((startYear + 1) % 100).padStart(2, '0');
  const label = `${startYear}/${nextTwo}`;
  return useNepali ? toNepaliDigits(label) : label;
}

export function getAllHistoricalRateYears(): number[] {
  const years: number[] = [];
  for (let y = MIN_HISTORICAL_RATE_YEAR; y <= MAX_FISCAL_YEAR; y += 1) {
    years.push(y);
  }
  return years;
}

export function getAllFiscalYears(): number[] {
  const years: number[] = [];
  for (let y = MIN_FISCAL_YEAR; y <= MAX_FISCAL_YEAR; y += 1) {
    years.push(y);
  }
  return years;
}

export function getFiscalYearRange(startYear: number, endYear: number): number[] {
  if (
    !Number.isInteger(startYear) ||
    !Number.isInteger(endYear) ||
    startYear < MIN_FISCAL_YEAR ||
    endYear > MAX_FISCAL_YEAR ||
    endYear < startYear
  ) {
    return [];
  }
  const years: number[] = [];
  for (let y = startYear; y <= endYear; y += 1) {
    years.push(y);
  }
  return years;
}

export function isValidFiscalYearRange(startYear: number, endYear: number): boolean {
  return (
    Number.isInteger(startYear) &&
    Number.isInteger(endYear) &&
    startYear >= MIN_FISCAL_YEAR &&
    endYear <= MAX_FISCAL_YEAR &&
    endYear >= startYear
  );
}

/**
 * Parse a fiscal year key or label like "2082/83", "२०८२/८३", "2082", or "2082-83" to its starting integer year.
 */
export function parseFiscalYearStart(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 2000 && value <= 2200 ? value : null;
  }
  const cleaned = toEnglishDigits(value).trim();
  const match = cleaned.match(/^(\d{4})/);
  if (!match) return null;
  const year = Number(match[1]);
  return Number.isInteger(year) ? year : null;
}

export function formatFiscalYearKey(startYear: number): string {
  const nextTwo = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}/${nextTwo}`;
}

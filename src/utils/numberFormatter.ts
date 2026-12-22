import { toNepaliDigits } from './nepaliNumber';

/**
 * Format number with South Asian grouping (e.g., 1,23,45,678.00) safely.
 */
export function formatIndianNumber(
  value: number,
  decimals = 2,
  useNepali = false
): string {
  const safe = Number.isFinite(value) ? value : 0;
  const fixed = Math.abs(safe).toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');

  let grouped = intPart;
  if (intPart.length > 3) {
    const lastThree = intPart.slice(-3);
    const rest = intPart.slice(0, -3);
    const formattedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    grouped = `${formattedRest},${lastThree}`;
  }

  const sign = safe < 0 ? '-' : '';
  const result = decPart !== undefined ? `${sign}${grouped}.${decPart}` : `${sign}${grouped}`;
  return useNepali ? toNepaliDigits(result) : result;
}

export function formatNPR(
  value: number,
  useNepali = false,
  withSymbol = true
): string {
  const formatted = formatIndianNumber(value, 2, useNepali);
  if (!withSymbol) return formatted;
  return useNepali ? `रु. ${formatted}` : `Rs. ${formatted}`;
}

export function formatAreaRopani(value: number, useNepali = false): string {
  return formatIndianNumber(value, 4, useNepali);
}

export function formatAreaSqft(value: number, useNepali = false): string {
  return formatIndianNumber(value, 2, useNepali);
}

export function formatPercent(rate: number, useNepali = false): string {
  const safe = Number.isFinite(rate) ? rate * 100 : 0;
  const str = Number(safe.toFixed(4)).toString();
  const formatted = useNepali ? toNepaliDigits(str) : str;
  return `${formatted}%`;
}

export function formatInteger(value: number, useNepali = false): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return useNepali ? toNepaliDigits(safe) : String(safe);
}

export function formatDateTime(iso: string, useNepali = false): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    const text = date.toLocaleString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    return useNepali ? toNepaliDigits(text) : text;
  } catch {
    return iso;
  }
}

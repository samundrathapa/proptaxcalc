import type { AreaEntryMethod, ValidationIssue } from '../types/property';
import { parseLocalizedNumber } from './nepaliNumber';

export const SQFT_PER_ROPANI = 5476;
export const AANA_PER_ROPANI = 16;
export const PAISA_PER_AANA = 4;
export const DAAM_PER_PAISA = 4;
export const SQFT_PER_AANA = SQFT_PER_ROPANI / AANA_PER_ROPANI; // 342.25
export const SQFT_PER_PAISA = SQFT_PER_AANA / PAISA_PER_AANA; // 85.5625
export const SQFT_PER_DAAM = SQFT_PER_PAISA / DAAM_PER_PAISA; // 21.390625

export interface AreaInputValues {
  areaMethod: AreaEntryMethod;
  ropani: string;
  aana: string;
  paisa: string;
  daam: string;
  squareFeet: string;
}

export interface AreaConversionResult {
  totalRopani: number;
  totalSqft: number;
  hasAnyInput: boolean;
  isValid: boolean;
  issues: ValidationIssue[];
}

export function rapdToRopani(
  ropani: number,
  aana: number,
  paisa: number,
  daam: number
): number {
  return ropani + aana / 16 + paisa / 64 + daam / 256;
}

export function rapdToSqft(
  ropani: number,
  aana: number,
  paisa: number,
  daam: number,
  sqftPerRopani = SQFT_PER_ROPANI
): number {
  return rapdToRopani(ropani, aana, paisa, daam) * sqftPerRopani;
}

export function sqftToRopani(
  squareFeet: number,
  sqftPerRopani = SQFT_PER_ROPANI
): number {
  return squareFeet / sqftPerRopani;
}

export function convertAndValidateArea(
  input: AreaInputValues,
  entityId: string,
  sqftPerRopani = SQFT_PER_ROPANI
): AreaConversionResult {
  const issues: ValidationIssue[] = [];

  const r = parseLocalizedNumber(input.ropani);
  const a = parseLocalizedNumber(input.aana);
  const p = parseLocalizedNumber(input.paisa);
  const d = parseLocalizedNumber(input.daam);
  const sf = parseLocalizedNumber(input.squareFeet);

  const hasRapdInput =
    input.ropani.trim() !== '' ||
    input.aana.trim() !== '' ||
    input.paisa.trim() !== '' ||
    input.daam.trim() !== '';
  const hasSqftInput = input.squareFeet.trim() !== '';
  const hasAnyInput = hasRapdInput || hasSqftInput;

  const hasPositiveRapd =
    (r !== null && !Number.isNaN(r) && r > 0) ||
    (a !== null && !Number.isNaN(a) && a > 0) ||
    (p !== null && !Number.isNaN(p) && p > 0) ||
    (d !== null && !Number.isNaN(d) && d > 0);
  const hasPositiveSqft = sf !== null && !Number.isNaN(sf) && sf > 0;

  if (hasPositiveRapd && hasPositiveSqft) {
    issues.push({
      id: `${entityId}-area-both`,
      scope: 'land',
      entityId,
      field: 'area',
      severity: 'error',
      messageNe: 'रोपनी–आना–पैसा–दाम र वर्ग फिट दुवैमा एकैपटक मान राख्न पाइँदैन।',
      messageEn: 'Do not enter positive values in both Ropani–Aana–Paisa–Daam and Square Feet simultaneously.',
    });
  }

  // Check invalid numeric format
  const fieldChecks: Array<{ val: number | null; ne: string; en: string; field: string }> = [
    { val: r, ne: 'रोपनी', en: 'Ropani', field: 'ropani' },
    { val: a, ne: 'आना', en: 'Aana', field: 'aana' },
    { val: p, ne: 'पैसा', en: 'Paisa', field: 'paisa' },
    { val: d, ne: 'दाम', en: 'Daam', field: 'daam' },
    { val: sf, ne: 'वर्ग फिट', en: 'Square feet', field: 'squareFeet' },
  ];

  for (const check of fieldChecks) {
    if (check.val !== null && Number.isNaN(check.val)) {
      issues.push({
        id: `${entityId}-${check.field}-nan`,
        scope: 'land',
        entityId,
        field: check.field,
        severity: 'error',
        messageNe: `${check.ne} को मान मान्य संख्या हुनुपर्छ।`,
        messageEn: `${check.en} must be a valid number.`,
      });
    } else if (check.val !== null && check.val < 0) {
      issues.push({
        id: `${entityId}-${check.field}-neg`,
        scope: 'land',
        entityId,
        field: check.field,
        severity: 'error',
        messageNe: `${check.ne} ऋणात्मक हुन सक्दैन।`,
        messageEn: `${check.en} cannot be negative.`,
      });
    }
  }

  if (a !== null && !Number.isNaN(a) && a >= 16) {
    issues.push({
      id: `${entityId}-aana-max`,
      scope: 'land',
      entityId,
      field: 'aana',
      severity: 'error',
      messageNe: 'आना १६ भन्दा कम हुनुपर्छ।',
      messageEn: 'Aana must be less than 16.',
    });
  }
  if (p !== null && !Number.isNaN(p) && p >= 4) {
    issues.push({
      id: `${entityId}-paisa-max`,
      scope: 'land',
      entityId,
      field: 'paisa',
      severity: 'error',
      messageNe: 'पैसा ४ भन्दा कम हुनुपर्छ।',
      messageEn: 'Paisa must be less than 4.',
    });
  }
  if (d !== null && !Number.isNaN(d) && d >= 4) {
    issues.push({
      id: `${entityId}-daam-max`,
      scope: 'land',
      entityId,
      field: 'daam',
      severity: 'error',
      messageNe: 'दाम ४ भन्दा कम हुनुपर्छ।',
      messageEn: 'Daam must be less than 4.',
    });
  }

  let totalRopani = 0;
  let totalSqft = 0;

  if (input.areaMethod === 'rapd') {
    const rv = r !== null && Number.isFinite(r) ? Math.max(0, r) : 0;
    const av = a !== null && Number.isFinite(a) ? Math.max(0, a) : 0;
    const pv = p !== null && Number.isFinite(p) ? Math.max(0, p) : 0;
    const dv = d !== null && Number.isFinite(d) ? Math.max(0, d) : 0;
    totalRopani = rapdToRopani(rv, av, pv, dv);
    totalSqft = totalRopani * sqftPerRopani;
  } else {
    const sfv = sf !== null && Number.isFinite(sf) ? Math.max(0, sf) : 0;
    totalSqft = sfv;
    totalRopani = sqftToRopani(sfv, sqftPerRopani);
  }

  if (totalSqft <= 0 && issues.length === 0) {
    issues.push({
      id: `${entityId}-area-positive`,
      scope: 'land',
      entityId,
      field: 'area',
      severity: 'error',
      messageNe: 'जग्गाको क्षेत्रफल शून्यभन्दा बढी हुनुपर्छ।',
      messageEn: 'Land area must be greater than zero.',
    });
  }

  return {
    totalRopani: Number.isFinite(totalRopani) ? totalRopani : 0,
    totalSqft: Number.isFinite(totalSqft) ? totalSqft : 0,
    hasAnyInput,
    isValid: issues.length === 0 && totalSqft > 0,
    issues,
  };
}

import type {
  LandParcelInput,
  LandParcelYearResult,
  LandRate,
  LandRateUnit,
  MasterData,
  ValidationIssue,
} from '../types/property';
import { convertAndValidateArea, SQFT_PER_ROPANI } from '../utils/areaConversion';
import {
  FALLBACK_SOURCE_YEAR,
  FALLBACK_TARGET_YEAR,
  formatFiscalYearKey,
  parseFiscalYearStart,
} from '../utils/fiscalYear';
import { toNepaliDigits } from '../utils/nepaliNumber';

export function getNormalizedLandRateUnit(unit: string | undefined): LandRateUnit {
  if (!unit) return 'perRopani';
  const lower = unit.toLowerCase();
  if (lower.includes('sqft') || lower.includes('square') || lower.includes('वर्ग')) {
    return 'perSqft';
  }
  return 'perRopani';
}

export function getSqftPerRateUnit(masterData: MasterData): number {
  const unit = getNormalizedLandRateUnit(masterData.landRateUnit);
  if (unit === 'perSqft') return 1;
  return masterData.sqftPerRopani > 0 ? masterData.sqftPerRopani : SQFT_PER_ROPANI;
}

export function getAvailableWards(landRates: LandRate[]): number[] {
  const set = new Set<number>();
  for (const r of landRates) {
    for (const w of r.wards) {
      if (Number.isInteger(w) && w > 0) set.add(w);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function getGroupsForWard(landRates: LandRate[], ward: number | null): string[] {
  if (ward === null) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const r of landRates) {
    if (r.wards.includes(ward) && !seen.has(r.group)) {
      seen.add(r.group);
      result.push(r.group);
    }
  }
  return result;
}

export function getSubgroupsForWardAndGroup(
  landRates: LandRate[],
  ward: number | null,
  group: string
): LandRate[] {
  if (ward === null || !group) return [];
  return landRates.filter((r) => r.wards.includes(ward) && r.group === group);
}

export function findLandRateById(
  landRates: LandRate[],
  id: number | null
): LandRate | undefined {
  if (id === null) return undefined;
  return landRates.find((r) => r.id === id);
}

/**
 * Look up rate for a given fiscal year start integer (e.g. 2082) from LandRate.rates.
 * Supports keys like "2082/83", "२०८२/८३", "2082", or "2082-83" while preserving source keys.
 */
export function getRawRateForFiscalYear(
  rates: Record<string, number | null>,
  fiscalYear: number
): number | null {
  const exactKey = formatFiscalYearKey(fiscalYear);
  const nepaliKey = toNepaliDigits(exactKey);
  const shortKey = String(fiscalYear);
  const nepaliShort = toNepaliDigits(shortKey);

  const directCandidates = [exactKey, nepaliKey, shortKey, nepaliShort];
  for (const key of directCandidates) {
    if (Object.prototype.hasOwnProperty.call(rates, key)) {
      const val = rates[key];
      return typeof val === 'number' && Number.isFinite(val) ? val : null;
    }
  }

  for (const [key, val] of Object.entries(rates)) {
    if (parseFiscalYearStart(key) === fiscalYear) {
      return typeof val === 'number' && Number.isFinite(val) ? val : null;
    }
  }

  return null;
}

export interface HistoricalRateLookup {
  rate: number | null;
  usedFallback2083: boolean;
  sourceFiscalYear: number | null;
  fallbackWarningNe?: string;
  fallbackWarningEn?: string;
}

export function resolveLandRateForYear(
  landRate: LandRate | undefined,
  fiscalYear: number,
  fallback2083Enabled: boolean
): HistoricalRateLookup {
  if (!landRate) {
    return {
      rate: null,
      usedFallback2083: false,
      sourceFiscalYear: null,
    };
  }

  const directRate = getRawRateForFiscalYear(landRate.rates, fiscalYear);
  if (directRate !== null && Number.isFinite(directRate) && directRate > 0) {
    return {
      rate: directRate,
      usedFallback2083: false,
      sourceFiscalYear: fiscalYear,
    };
  }

  // Special FY 2083/84 fallback rule ONLY
  if (fiscalYear === FALLBACK_TARGET_YEAR && fallback2083Enabled) {
    const prevRate = getRawRateForFiscalYear(landRate.rates, FALLBACK_SOURCE_YEAR);
    if (prevRate !== null && Number.isFinite(prevRate) && prevRate > 0) {
      return {
        rate: prevRate,
        usedFallback2083: true,
        sourceFiscalYear: FALLBACK_SOURCE_YEAR,
        fallbackWarningNe: '२०८२/८३ को दर अस्थायी रूपमा प्रयोग गरिएको',
        fallbackWarningEn: 'FY 2082/83 rate temporarily used',
      };
    }
  }

  return {
    rate: null,
    usedFallback2083: false,
    sourceFiscalYear: null,
  };
}

export function calculateLandValue(
  areaSqft: number,
  rate: number,
  sqftPerRateUnit: number
): number {
  if (
    !Number.isFinite(areaSqft) ||
    !Number.isFinite(rate) ||
    !Number.isFinite(sqftPerRateUnit) ||
    areaSqft <= 0 ||
    rate <= 0 ||
    sqftPerRateUnit <= 0
  ) {
    return 0;
  }
  return (areaSqft / sqftPerRateUnit) * rate;
}

export function isLandParcelEmpty(parcel: LandParcelInput): boolean {
  return (
    parcel.plotNumber.trim() === '' &&
    parcel.ward === null &&
    parcel.group.trim() === '' &&
    parcel.subgroupId === null &&
    parcel.ropani.trim() === '' &&
    parcel.aana.trim() === '' &&
    parcel.paisa.trim() === '' &&
    parcel.daam.trim() === '' &&
    parcel.squareFeet.trim() === ''
  );
}

export function evaluateLandParcelForYear(
  parcel: LandParcelInput,
  serial: number,
  fiscalYear: number,
  masterData: MasterData
): LandParcelYearResult {
  const rateUnit = getNormalizedLandRateUnit(masterData.landRateUnit);
  const sqftPerRateUnit = getSqftPerRateUnit(masterData);

  if (isLandParcelEmpty(parcel)) {
    return {
      parcelId: parcel.id,
      serial,
      plotNumber: '',
      ward: null,
      group: '',
      subgroup: '',
      landRateId: null,
      areaRopani: 0,
      areaSqft: 0,
      rate: null,
      rateUnit,
      sqftPerRateUnit,
      valuation: 0,
      usedFallback2083: false,
      isComplete: true,
      isEmpty: true,
      issues: [],
    };
  }

  const issues: ValidationIssue[] = [];
  const labelNe = `कित्ता #${toNepaliDigits(serial)}`;
  const labelEn = `Parcel #${serial}`;

  if (masterData.landRates.length === 0) {
    issues.push({
      id: `${parcel.id}-no-master`,
      scope: 'master',
      entityId: parcel.id,
      severity: 'error',
      messageNe: `${labelNe}: जग्गाको दररेट मास्टर डाटा लोड गरिएको छैन।`,
      messageEn: `${labelEn}: Land rate master data has not been loaded.`,
    });
  }

  if (parcel.ward === null) {
    issues.push({
      id: `${parcel.id}-ward`,
      scope: 'land',
      entityId: parcel.id,
      field: 'ward',
      severity: 'error',
      messageNe: `${labelNe}: वडा नम्बर छान्नुहोस्।`,
      messageEn: `${labelEn}: Please select a ward number.`,
    });
  }

  if (!parcel.group.trim()) {
    issues.push({
      id: `${parcel.id}-group`,
      scope: 'land',
      entityId: parcel.id,
      field: 'group',
      severity: 'error',
      messageNe: `${labelNe}: जग्गाको समूह छान्नुहोस्।`,
      messageEn: `${labelEn}: Please select a land group.`,
    });
  }

  const landRate = findLandRateById(masterData.landRates, parcel.subgroupId);
  if (parcel.subgroupId === null || !landRate) {
    issues.push({
      id: `${parcel.id}-subgroup`,
      scope: 'land',
      entityId: parcel.id,
      field: 'subgroupId',
      severity: 'error',
      messageNe: `${labelNe}: जग्गाको उपसमूह / दर विवरण छान्नुहोस्।`,
      messageEn: `${labelEn}: Please select a land subgroup / rate description.`,
    });
  } else if (parcel.ward !== null && !landRate.wards.includes(parcel.ward)) {
    issues.push({
      id: `${parcel.id}-ward-mismatch`,
      scope: 'land',
      entityId: parcel.id,
      field: 'subgroupId',
      severity: 'error',
      messageNe: `${labelNe}: छानिएको उपसमूह यो वडासँग मेल खाँदैन।`,
      messageEn: `${labelEn}: Selected subgroup does not belong to the chosen ward.`,
    });
  }

  const areaResult = convertAndValidateArea(
    {
      areaMethod: parcel.areaMethod,
      ropani: parcel.ropani,
      aana: parcel.aana,
      paisa: parcel.paisa,
      daam: parcel.daam,
      squareFeet: parcel.squareFeet,
    },
    parcel.id,
    masterData.sqftPerRopani > 0 ? masterData.sqftPerRopani : SQFT_PER_ROPANI
  );

  for (const issue of areaResult.issues) {
    issues.push({
      ...issue,
      messageNe: `${labelNe}: ${issue.messageNe}`,
      messageEn: `${labelEn}: ${issue.messageEn}`,
    });
  }

  const rateLookup = resolveLandRateForYear(
    landRate,
    fiscalYear,
    masterData.fallback2083
  );

  if (landRate && (rateLookup.rate === null || rateLookup.rate <= 0)) {
    const fyLabel = `${fiscalYear}/${String((fiscalYear + 1) % 100).padStart(2, '0')}`;
    issues.push({
      id: `${parcel.id}-rate-${fiscalYear}`,
      scope: 'rate',
      entityId: parcel.id,
      field: 'rate',
      severity: 'error',
      messageNe: `${labelNe}: आ.व. ${toNepaliDigits(fyLabel)} को लागि दररेट उपलब्ध छैन वा शून्य छ।`,
      messageEn: `${labelEn}: Rate for FY ${fyLabel} is missing, null, or invalid.`,
    });
  }

  const hasErrors = issues.some((i) => i.severity === 'error');
  const valuation =
    !hasErrors && rateLookup.rate !== null && areaResult.totalSqft > 0
      ? calculateLandValue(areaResult.totalSqft, rateLookup.rate, sqftPerRateUnit)
      : 0;

  return {
    parcelId: parcel.id,
    serial,
    plotNumber: parcel.plotNumber.trim(),
    ward: parcel.ward,
    group: parcel.group,
    subgroup: landRate?.subgroup ?? '',
    landRateId: landRate?.id ?? null,
    areaRopani: areaResult.totalRopani,
    areaSqft: areaResult.totalSqft,
    rate: rateLookup.rate,
    rateUnit,
    sqftPerRateUnit,
    valuation,
    usedFallback2083: rateLookup.usedFallback2083,
    fallbackWarningNe: rateLookup.fallbackWarningNe,
    fallbackWarningEn: rateLookup.fallbackWarningEn,
    isComplete: !hasErrors,
    isEmpty: false,
    issues,
  };
}

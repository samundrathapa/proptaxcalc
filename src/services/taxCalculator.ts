import { DEFAULT_TAX_CONFIG } from '../data/taxRules';
import type {
  TaxCalculationDetail,
  TaxConfig,
  TaxRegimeConfig,
  TaxSlabBreakdownItem,
} from '../types/property';

export function slab(
  value: number,
  lower: number,
  upper: number | null,
  rate: number
): number {
  if (!Number.isFinite(value) || value <= lower) return 0;
  const capped = upper === null ? value : Math.min(value, upper);
  return Math.max(0, capped - lower) * rate;
}

export function getRegimeForFiscalYear(
  fiscalYear: number,
  config: TaxConfig = DEFAULT_TAX_CONFIG
): TaxRegimeConfig {
  const sorted = [...config.regimes].sort(
    (a, b) => a.startFiscalYear - b.startFiscalYear
  );
  for (const regime of sorted) {
    const afterStart = fiscalYear >= regime.startFiscalYear;
    const beforeEnd =
      regime.endFiscalYear === null || fiscalYear <= regime.endFiscalYear;
    if (afterStart && beforeEnd) {
      return regime;
    }
  }
  return sorted[sorted.length - 1];
}

function evaluateRegimeBreakdown(
  value: number,
  regime: TaxRegimeConfig
): { totalTax: number; slabs: TaxSlabBreakdownItem[] } {
  const safeVal = Number.isFinite(value) ? Math.max(0, value) : 0;
  const slabs: TaxSlabBreakdownItem[] = [];

  if (regime.zeroUpTo !== undefined && safeVal <= regime.zeroUpTo) {
    slabs.push({
      labelNe: regime.baseThresholdNoteNe,
      labelEn: regime.baseThresholdNoteEn,
      taxableAmount: safeVal,
      rate: 0,
      taxAmount: 0,
      isFixed: true,
    });
    return { totalTax: 0, slabs };
  }

  let totalTax = regime.baseFixedTax;
  slabs.push({
    labelNe: regime.baseThresholdNoteNe,
    labelEn: regime.baseThresholdNoteEn,
    taxableAmount: safeVal,
    rate: 0,
    taxAmount: regime.baseFixedTax,
    isFixed: true,
  });

  for (const s of regime.slabs) {
    const taxable =
      s.upper === null
        ? Math.max(0, safeVal - s.lower)
        : Math.max(0, Math.min(safeVal, s.upper) - s.lower);
    const amount = taxable * s.rate;
    totalTax += amount;
    slabs.push({
      labelNe: s.labelNe,
      labelEn: s.labelEn,
      taxableAmount: taxable,
      rate: s.rate,
      taxAmount: amount,
      isFixed: false,
    });
  }

  return {
    totalTax: Number.isFinite(totalTax) ? totalTax : 0,
    slabs,
  };
}

export function calculateOldTax(
  propertyValue: number,
  config: TaxConfig = DEFAULT_TAX_CONFIG
): number {
  const regimeA =
    config.regimes.find((r) => r.id === 'A') ?? DEFAULT_TAX_CONFIG.regimes[0];
  return evaluateRegimeBreakdown(propertyValue, regimeA).totalTax;
}

export function calculateTransitionTax(
  propertyValue: number,
  config: TaxConfig = DEFAULT_TAX_CONFIG
): number {
  const regimeB =
    config.regimes.find((r) => r.id === 'B') ?? DEFAULT_TAX_CONFIG.regimes[1];
  const calculatedTax = evaluateRegimeBreakdown(propertyValue, regimeB).totalTax;
  const oldTax = calculateOldTax(propertyValue, config);
  return Math.max(oldTax, calculatedTax);
}

export function calculateCurrentTax(
  propertyValue: number,
  config: TaxConfig = DEFAULT_TAX_CONFIG
): number {
  const regimeC =
    config.regimes.find((r) => r.id === 'C') ?? DEFAULT_TAX_CONFIG.regimes[2];
  return evaluateRegimeBreakdown(propertyValue, regimeC).totalTax;
}

export function calculateAnnualTax(
  fiscalYear: number,
  propertyValue: number,
  config: TaxConfig = DEFAULT_TAX_CONFIG
): number {
  return calculateTaxDetail(fiscalYear, propertyValue, config).annualTax;
}

export function calculatePenalty(
  fiscalYear: number,
  annualTax: number,
  config: TaxConfig = DEFAULT_TAX_CONFIG
): number {
  const safeTax = Number.isFinite(annualTax) ? Math.max(0, annualTax) : 0;
  return fiscalYear <= config.penalty.applyUpToFiscalYear
    ? safeTax * config.penalty.rate
    : 0;
}

export function calculateTaxDetail(
  fiscalYear: number,
  propertyValue: number,
  config: TaxConfig = DEFAULT_TAX_CONFIG
): TaxCalculationDetail {
  const regime = getRegimeForFiscalYear(fiscalYear, config);
  const { totalTax: calculatedTax, slabs } = evaluateRegimeBreakdown(
    propertyValue,
    regime
  );

  let oldRegimeComparisonTax: number | undefined;
  let usedOldRegimeFloor = false;
  let annualTax = calculatedTax;

  if (regime.minRegimeId) {
    const floorRegime = config.regimes.find((r) => r.id === regime.minRegimeId);
    if (floorRegime) {
      oldRegimeComparisonTax = evaluateRegimeBreakdown(
        propertyValue,
        floorRegime
      ).totalTax;
      if (oldRegimeComparisonTax > calculatedTax) {
        usedOldRegimeFloor = true;
        annualTax = oldRegimeComparisonTax;
      }
    }
  }

  const penaltyRate =
    fiscalYear <= config.penalty.applyUpToFiscalYear ? config.penalty.rate : 0;
  const penalty = calculatePenalty(fiscalYear, annualTax, config);
  const annualPayable = annualTax + penalty;

  return {
    regimeId: regime.id,
    regimeLabelNe: regime.nameNe,
    regimeLabelEn: regime.nameEn,
    propertyValue: Number.isFinite(propertyValue) ? Math.max(0, propertyValue) : 0,
    calculatedTax,
    oldRegimeComparisonTax,
    usedOldRegimeFloor,
    annualTax,
    slabs,
    penaltyRate,
    penalty,
    annualPayable,
  };
}

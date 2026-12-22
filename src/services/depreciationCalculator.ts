export interface DepreciationResult {
  age: number;
  eligibleAge: number;
  annualDepreciation: number;
  cumulativeDepreciation: number;
  netValue: number;
}

/**
 * Pure straight-line depreciation engine matching exact workbook rules:
 * - Depreciation starts after the construction fiscal year (age = 0 => 0 depreciation).
 * - Never exceeds maxYears.
 * - Never exceeds grossValue.
 * - Never resets age when valuation rate or tax start period changes.
 */
export function calculateDepreciation(
  grossValue: number,
  constructionYear: number,
  fiscalYear: number,
  depreciationRate: number,
  maxYears: number
): DepreciationResult {
  if (
    !Number.isFinite(grossValue) ||
    grossValue <= 0 ||
    fiscalYear < constructionYear
  ) {
    return {
      age: 0,
      eligibleAge: 0,
      annualDepreciation: 0,
      cumulativeDepreciation: 0,
      netValue: 0,
    };
  }

  const safeDepRate = Math.max(0, Number.isFinite(depreciationRate) ? depreciationRate : 0);
  const safeMaxYears = Math.max(0, Number.isFinite(maxYears) ? maxYears : 0);

  const age = Math.max(0, fiscalYear - constructionYear);
  const eligibleAge = Math.min(age, safeMaxYears);

  const cumulativeDepreciation = Math.min(
    grossValue,
    eligibleAge * grossValue * safeDepRate
  );

  const annualDepreciation =
    age >= 1 && age <= safeMaxYears
      ? Math.min(
          grossValue * safeDepRate,
          Math.max(0, grossValue * (1 - (age - 1) * safeDepRate))
        )
      : 0;

  const netValue = Math.max(0, grossValue - cumulativeDepreciation);

  return {
    age,
    eligibleAge,
    annualDepreciation: Number.isFinite(annualDepreciation) ? annualDepreciation : 0,
    cumulativeDepreciation: Number.isFinite(cumulativeDepreciation) ? cumulativeDepreciation : 0,
    netValue: Number.isFinite(netValue) ? netValue : 0,
  };
}

import { DEFAULT_TAX_CONFIG } from '../data/taxRules';
import type {
  BuildingInput,
  FullCalculationResult,
  LandParcelInput,
  MasterData,
  TaxConfig,
  TaxpayerInfo,
  ValidationIssue,
  YearlyCalculationRow,
} from '../types/property';
import {
  getFiscalYearLabel,
  getFiscalYearRange,
  isValidFiscalYearRange,
} from '../utils/fiscalYear';
import { evaluateBuildingForYear } from './buildingCalculator';
import { evaluateLandParcelForYear } from './landCalculator';
import { calculateTaxDetail } from './taxCalculator';
import {
  validateMasterDataConfig,
  validateTaxConfig,
  validateTaxpayerAndRange,
} from './validationService';

export function runPropertyCalculation(
  taxpayer: TaxpayerInfo,
  landParcels: LandParcelInput[],
  buildings: BuildingInput[],
  masterData: MasterData,
  taxConfig: TaxConfig = DEFAULT_TAX_CONFIG
): FullCalculationResult {
  const globalIssues: ValidationIssue[] = [
    ...validateTaxpayerAndRange(taxpayer),
    ...validateMasterDataConfig(masterData),
    ...validateTaxConfig(taxConfig),
  ];

  const isValidRange = isValidFiscalYearRange(
    taxpayer.startFiscalYear,
    taxpayer.endFiscalYear
  );
  const years = isValidRange
    ? getFiscalYearRange(taxpayer.startFiscalYear, taxpayer.endFiscalYear)
    : [];

  const yearlyResults: YearlyCalculationRow[] = [];
  const dedupedIssuesMap = new Map<string, ValidationIssue>();
  for (const issue of globalIssues) {
    dedupedIssuesMap.set(issue.id, issue);
  }

  for (let i = 0; i < years.length; i += 1) {
    const fiscalYear = years[i];
    const landResults = landParcels.map((parcel, idx) =>
      evaluateLandParcelForYear(parcel, idx + 1, fiscalYear, masterData)
    );
    const buildingResults = buildings.map((building, idx) =>
      evaluateBuildingForYear(building, idx + 1, fiscalYear, masterData.buildingRates)
    );

    const rowIssues: ValidationIssue[] = [];
    for (const lp of landResults) {
      for (const issue of lp.issues) {
        rowIssues.push(issue);
        if (!dedupedIssuesMap.has(issue.id)) {
          dedupedIssuesMap.set(issue.id, issue);
        }
      }
    }
    for (const b of buildingResults) {
      for (const issue of b.issues) {
        rowIssues.push(issue);
        if (!dedupedIssuesMap.has(issue.id)) {
          dedupedIssuesMap.set(issue.id, issue);
        }
      }
    }

    const landValuation = landResults.reduce((sum, r) => sum + r.valuation, 0);
    const grossBuildingValuation = buildingResults.reduce(
      (sum, r) => sum + r.grossValue,
      0
    );
    const annualDepreciation = buildingResults.reduce(
      (sum, r) => sum + r.annualDepreciation,
      0
    );
    const cumulativeDepreciation = buildingResults.reduce(
      (sum, r) => sum + r.cumulativeDepreciation,
      0
    );
    const netBuildingValuation = buildingResults.reduce(
      (sum, r) => sum + r.netValue,
      0
    );
    const totalPropertyValuation = landValuation + netBuildingValuation;

    const taxDetail = calculateTaxDetail(
      fiscalYear,
      totalPropertyValuation,
      taxConfig
    );

    const hasFallback2083Warning = landResults.some((r) => r.usedFallback2083);
    const hasRowError =
      rowIssues.some((iss) => iss.severity === 'error') ||
      globalIssues.some((iss) => iss.severity === 'error');

    yearlyResults.push({
      serial: i + 1,
      fiscalYear,
      fiscalYearLabel: getFiscalYearLabel(fiscalYear, false),
      landValuation,
      grossBuildingValuation,
      annualDepreciation,
      cumulativeDepreciation,
      netBuildingValuation,
      totalPropertyValuation,
      taxDetail,
      annualTax: taxDetail.annualTax,
      penalty: taxDetail.penalty,
      annualPayable: taxDetail.annualPayable,
      landParcels: landResults,
      buildings: buildingResults,
      hasFallback2083Warning,
      isComplete: !hasRowError,
      issues: rowIssues,
    });
  }

  const finalRow = yearlyResults[yearlyResults.length - 1];
  const finalLandParcels = finalRow
    ? finalRow.landParcels
    : landParcels.map((parcel, idx) =>
        evaluateLandParcelForYear(
          parcel,
          idx + 1,
          taxpayer.endFiscalYear,
          masterData
        )
      );
  const finalBuildings = finalRow
    ? finalRow.buildings
    : buildings.map((building, idx) =>
        evaluateBuildingForYear(
          building,
          idx + 1,
          taxpayer.endFiscalYear,
          masterData.buildingRates
        )
      );

  // If range invalid, still surface parcel/building validation issues
  if (!finalRow) {
    for (const lp of finalLandParcels) {
      for (const issue of lp.issues) {
        if (!dedupedIssuesMap.has(issue.id)) {
          dedupedIssuesMap.set(issue.id, issue);
        }
      }
    }
    for (const b of finalBuildings) {
      for (const issue of b.issues) {
        if (!dedupedIssuesMap.has(issue.id)) {
          dedupedIssuesMap.set(issue.id, issue);
        }
      }
    }
  }

  const allIssues = Array.from(dedupedIssuesMap.values());
  const hasAnyError = allIssues.some((i) => i.severity === 'error');

  const activeLandParcels = finalLandParcels.filter((p) => !p.isEmpty);
  const activeBuildings = finalBuildings.filter((b) => !b.isEmpty);

  const totalTax = yearlyResults.reduce((sum, row) => sum + row.annualTax, 0);
  const totalPenalty = yearlyResults.reduce((sum, row) => sum + row.penalty, 0);
  const grandTotalPayable = totalTax + totalPenalty;

  const isComplete = isValidRange && !hasAnyError;

  return {
    yearlyResults,
    summary: {
      totalLandAreaRopani: activeLandParcels.reduce((sum, p) => sum + p.areaRopani, 0),
      totalLandAreaSqft: activeLandParcels.reduce((sum, p) => sum + p.areaSqft, 0),
      totalBuildingAreaSqft: activeBuildings.reduce((sum, b) => sum + b.areaSqft, 0),
      landParcelCount: activeLandParcels.length,
      buildingCount: activeBuildings.length,
      finalFiscalYear: taxpayer.endFiscalYear,
      finalFiscalYearLabel: getFiscalYearLabel(taxpayer.endFiscalYear, false),
      finalLandValuation: finalRow?.landValuation ?? 0,
      finalGrossBuildingValuation: finalRow?.grossBuildingValuation ?? 0,
      finalCumulativeDepreciation: finalRow?.cumulativeDepreciation ?? 0,
      finalNetBuildingValuation: finalRow?.netBuildingValuation ?? 0,
      finalTotalPropertyValuation: finalRow?.totalPropertyValuation ?? 0,
      totalTax,
      totalPenalty,
      grandTotalPayable,
      hasFallback2083Warning: yearlyResults.some((r) => r.hasFallback2083Warning),
      isComplete,
      missingMasterData: masterData.landRates.length === 0,
    },
    finalLandParcels,
    finalBuildings,
    validationIssues: allIssues,
    isValidRange,
    isComplete,
  };
}

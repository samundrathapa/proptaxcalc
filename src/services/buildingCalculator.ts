import type {
  BuildingInput,
  BuildingRate,
  BuildingYearResult,
  ValidationIssue,
} from '../types/property';
import {
  MAX_FISCAL_YEAR,
  MIN_FISCAL_YEAR,
  NEW_BUILDING_RATE_START_YEAR,
} from '../utils/fiscalYear';
import { parseLocalizedNumber, toNepaliDigits } from '../utils/nepaliNumber';
import { calculateDepreciation } from './depreciationCalculator';

export function isBuildingEmpty(building: BuildingInput): boolean {
  return (
    building.constructionYear === null &&
    building.structureTypeId === null &&
    building.altCategoryId === null &&
    building.builtUpAreaSqft.trim() === ''
  );
}

export function findBuildingRateById(
  buildingRates: BuildingRate[],
  id: number | null
): BuildingRate | undefined {
  if (id === null) return undefined;
  return buildingRates.find((r) => r.id === id);
}

export function evaluateBuildingForYear(
  building: BuildingInput,
  serial: number,
  fiscalYear: number,
  buildingRates: BuildingRate[]
): BuildingYearResult {
  if (isBuildingEmpty(building)) {
    return {
      buildingId: building.id,
      serial,
      constructionYear: null,
      structureTypeName: '',
      appliedCategoryName: '',
      usedAlternativeCategory: false,
      areaSqft: 0,
      oldRate: 0,
      newRate: 0,
      applicableRate: 0,
      depreciationRate: 0,
      maxYears: 0,
      age: 0,
      eligibleAge: 0,
      grossValue: 0,
      annualDepreciation: 0,
      cumulativeDepreciation: 0,
      netValue: 0,
      beforeConstruction: false,
      isComplete: true,
      isEmpty: true,
      issues: [],
    };
  }

  const issues: ValidationIssue[] = [];
  const labelNe = `संरचना #${toNepaliDigits(serial)}`;
  const labelEn = `Structure #${serial}`;

  if (
    building.constructionYear === null ||
    !Number.isInteger(building.constructionYear) ||
    building.constructionYear < 2000 ||
    building.constructionYear > MAX_FISCAL_YEAR
  ) {
    issues.push({
      id: `${building.id}-year`,
      scope: 'building',
      entityId: building.id,
      field: 'constructionYear',
      severity: 'error',
      messageNe: `${labelNe}: मान्य निर्माण आर्थिक वर्ष छान्नुहोस् (${toNepaliDigits(MIN_FISCAL_YEAR)}–${toNepaliDigits(MAX_FISCAL_YEAR)} वा पुरानो)।`,
      messageEn: `${labelEn}: Select a valid construction fiscal year (up to ${MAX_FISCAL_YEAR}).`,
    });
  }

  const primaryRate = findBuildingRateById(buildingRates, building.structureTypeId);
  if (!primaryRate) {
    issues.push({
      id: `${building.id}-type`,
      scope: 'building',
      entityId: building.id,
      field: 'structureTypeId',
      severity: 'error',
      messageNe: `${labelNe}: संरचनाको प्रकार छान्नुहोस्।`,
      messageEn: `${labelEn}: Select a structure type.`,
    });
  }

  const altRate = findBuildingRateById(buildingRates, building.altCategoryId);
  const appliedRate = altRate ?? primaryRate;
  const usedAlternativeCategory = Boolean(altRate && primaryRate && altRate.id !== primaryRate.id);

  const area = parseLocalizedNumber(building.builtUpAreaSqft);
  if (area === null || Number.isNaN(area) || area <= 0) {
    issues.push({
      id: `${building.id}-area`,
      scope: 'building',
      entityId: building.id,
      field: 'builtUpAreaSqft',
      severity: 'error',
      messageNe: `${labelNe}: निर्माण क्षेत्रफल शून्यभन्दा बढी वर्ग फिटमा प्रविष्ट गर्नुहोस्।`,
      messageEn: `${labelEn}: Enter a valid built-up area greater than zero sq.ft.`,
    });
  }

  if (appliedRate) {
    if (
      !Number.isFinite(appliedRate.oldRate) ||
      appliedRate.oldRate < 0 ||
      !Number.isFinite(appliedRate.newRate) ||
      appliedRate.newRate < 0 ||
      !Number.isFinite(appliedRate.depreciationRate) ||
      appliedRate.depreciationRate < 0 ||
      !Number.isFinite(appliedRate.maxYears) ||
      appliedRate.maxYears < 0
    ) {
      issues.push({
        id: `${building.id}-rate-invalid`,
        scope: 'rate',
        entityId: building.id,
        field: 'rate',
        severity: 'error',
        messageNe: `${labelNe}: संरचना दररेट कन्फिगरेसन अमान्य छ।`,
        messageEn: `${labelEn}: Structure rate configuration is invalid.`,
      });
    }
  }

  const hasErrors = issues.some((i) => i.severity === 'error');
  const constructionYear = building.constructionYear ?? fiscalYear;
  const areaSqft = area !== null && Number.isFinite(area) && area > 0 ? area : 0;

  if (hasErrors || !appliedRate) {
    return {
      buildingId: building.id,
      serial,
      constructionYear: building.constructionYear,
      structureTypeName: primaryRate?.name ?? '',
      appliedCategoryName: appliedRate?.name ?? '',
      usedAlternativeCategory,
      areaSqft,
      oldRate: appliedRate?.oldRate ?? 0,
      newRate: appliedRate?.newRate ?? 0,
      applicableRate: 0,
      depreciationRate: appliedRate?.depreciationRate ?? 0,
      maxYears: appliedRate?.maxYears ?? 0,
      age: 0,
      eligibleAge: 0,
      grossValue: 0,
      annualDepreciation: 0,
      cumulativeDepreciation: 0,
      netValue: 0,
      beforeConstruction: false,
      isComplete: false,
      isEmpty: false,
      issues,
    };
  }

  if (fiscalYear < constructionYear) {
    return {
      buildingId: building.id,
      serial,
      constructionYear,
      structureTypeName: primaryRate?.name ?? appliedRate.name,
      appliedCategoryName: appliedRate.name,
      usedAlternativeCategory,
      areaSqft,
      oldRate: appliedRate.oldRate,
      newRate: appliedRate.newRate,
      applicableRate: fiscalYear < NEW_BUILDING_RATE_START_YEAR ? appliedRate.oldRate : appliedRate.newRate,
      depreciationRate: appliedRate.depreciationRate,
      maxYears: appliedRate.maxYears,
      age: 0,
      eligibleAge: 0,
      grossValue: 0,
      annualDepreciation: 0,
      cumulativeDepreciation: 0,
      netValue: 0,
      beforeConstruction: true,
      isComplete: true,
      isEmpty: false,
      issues: [],
    };
  }

  const applicableRate =
    fiscalYear < NEW_BUILDING_RATE_START_YEAR
      ? appliedRate.oldRate
      : appliedRate.newRate;
  const grossValue = areaSqft * applicableRate;

  const dep = calculateDepreciation(
    grossValue,
    constructionYear,
    fiscalYear,
    appliedRate.depreciationRate,
    appliedRate.maxYears
  );

  return {
    buildingId: building.id,
    serial,
    constructionYear,
    structureTypeName: primaryRate?.name ?? appliedRate.name,
    appliedCategoryName: appliedRate.name,
    usedAlternativeCategory,
    areaSqft,
    oldRate: appliedRate.oldRate,
    newRate: appliedRate.newRate,
    applicableRate,
    depreciationRate: appliedRate.depreciationRate,
    maxYears: appliedRate.maxYears,
    age: dep.age,
    eligibleAge: dep.eligibleAge,
    grossValue,
    annualDepreciation: dep.annualDepreciation,
    cumulativeDepreciation: dep.cumulativeDepreciation,
    netValue: dep.netValue,
    beforeConstruction: false,
    isComplete: true,
    isEmpty: false,
    issues: [],
  };
}

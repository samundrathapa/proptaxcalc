export type Language = 'ne' | 'en';
export type ThemeMode = 'light' | 'dark';
export type AreaEntryMethod = 'rapd' | 'sqft';
export type LandRateUnit = 'perRopani' | 'perSqft';

export interface LandRate {
  id: number;
  wards: number[];
  group: string;
  subgroup: string;
  sourceRow: number;
  rates: Record<string, number | null>;
}

export interface BuildingRate {
  id: number;
  name: string;
  oldRate: number;
  newRate: number;
  depreciationRate: number;
  maxYears: number;
}

export interface MasterData {
  landRateUnit: LandRateUnit | string;
  sqftPerRopani: number;
  fallback2083: boolean;
  landRates: LandRate[];
  buildingRates: BuildingRate[];
}

export interface TaxSlab {
  lower: number;
  upper: number | null; // null represents infinity (no upper bound)
  rate: number;
  labelNe: string;
  labelEn: string;
}

export interface TaxRegimeConfig {
  id: 'A' | 'B' | 'C';
  nameNe: string;
  nameEn: string;
  startFiscalYear: number;
  endFiscalYear: number | null; // null means open-ended onward
  zeroUpTo?: number; // Regime A: <= 1,000,000 => 0
  baseFixedTax: number;
  baseThresholdNoteNe: string;
  baseThresholdNoteEn: string;
  minRegimeId?: 'A'; // Regime B: max(oldTax, calculatedTax)
  slabs: TaxSlab[];
}

export interface PenaltyConfig {
  rate: number; // e.g., 0.15 for 15%
  applyUpToFiscalYear: number; // e.g., 2081 means <= 2081/82
  noteNe: string;
  noteEn: string;
}

export interface TaxConfig {
  regimes: TaxRegimeConfig[];
  penalty: PenaltyConfig;
}

export interface TaxpayerInfo {
  ownerName: string;
  taxpayerNumber: string;
  address: string;
  startFiscalYear: number; // e.g., 2073 represents 2073/74
  endFiscalYear: number; // e.g., 2083 represents 2083/84
}

export interface LandParcelInput {
  id: string;
  plotNumber: string;
  ward: number | null;
  group: string;
  subgroupId: number | null; // master LandRate.id
  areaMethod: AreaEntryMethod;
  ropani: string;
  aana: string;
  paisa: string;
  daam: string;
  squareFeet: string;
}

export interface BuildingInput {
  id: string;
  constructionYear: number | null;
  structureTypeId: number | null; // primary BuildingRate.id
  altCategoryId: number | null; // optional alternative BuildingRate.id
  builtUpAreaSqft: string;
}

export interface ValidationIssue {
  id: string;
  scope: 'taxpayer' | 'land' | 'building' | 'master' | 'rate';
  entityId?: string;
  field?: string;
  severity: 'error' | 'warning';
  messageNe: string;
  messageEn: string;
}

export interface LandParcelYearResult {
  parcelId: string;
  serial: number;
  plotNumber: string;
  ward: number | null;
  group: string;
  subgroup: string;
  landRateId: number | null;
  areaRopani: number;
  areaSqft: number;
  rate: number | null;
  rateUnit: LandRateUnit;
  sqftPerRateUnit: number;
  valuation: number;
  usedFallback2083: boolean;
  fallbackWarningNe?: string;
  fallbackWarningEn?: string;
  isComplete: boolean;
  isEmpty: boolean;
  issues: ValidationIssue[];
}

export interface BuildingYearResult {
  buildingId: string;
  serial: number;
  constructionYear: number | null;
  structureTypeName: string;
  appliedCategoryName: string;
  usedAlternativeCategory: boolean;
  areaSqft: number;
  oldRate: number;
  newRate: number;
  applicableRate: number;
  depreciationRate: number;
  maxYears: number;
  age: number;
  eligibleAge: number;
  grossValue: number;
  annualDepreciation: number;
  cumulativeDepreciation: number;
  netValue: number;
  beforeConstruction: boolean;
  isComplete: boolean;
  isEmpty: boolean;
  issues: ValidationIssue[];
}

export interface TaxSlabBreakdownItem {
  labelNe: string;
  labelEn: string;
  taxableAmount: number;
  rate: number;
  taxAmount: number;
  isFixed?: boolean;
}

export interface TaxCalculationDetail {
  regimeId: 'A' | 'B' | 'C';
  regimeLabelNe: string;
  regimeLabelEn: string;
  propertyValue: number;
  calculatedTax: number;
  oldRegimeComparisonTax?: number;
  usedOldRegimeFloor: boolean;
  annualTax: number;
  slabs: TaxSlabBreakdownItem[];
  penaltyRate: number;
  penalty: number;
  annualPayable: number;
}

export interface YearlyCalculationRow {
  serial: number;
  fiscalYear: number;
  fiscalYearLabel: string;
  landValuation: number;
  grossBuildingValuation: number;
  annualDepreciation: number;
  cumulativeDepreciation: number;
  netBuildingValuation: number;
  totalPropertyValuation: number;
  taxDetail: TaxCalculationDetail;
  annualTax: number;
  penalty: number;
  annualPayable: number;
  landParcels: LandParcelYearResult[];
  buildings: BuildingYearResult[];
  hasFallback2083Warning: boolean;
  isComplete: boolean;
  issues: ValidationIssue[];
}

export interface CalculationSummary {
  totalLandAreaRopani: number;
  totalLandAreaSqft: number;
  totalBuildingAreaSqft: number;
  landParcelCount: number;
  buildingCount: number;
  finalFiscalYear: number;
  finalFiscalYearLabel: string;
  finalLandValuation: number;
  finalGrossBuildingValuation: number;
  finalCumulativeDepreciation: number;
  finalNetBuildingValuation: number;
  finalTotalPropertyValuation: number;
  totalTax: number;
  totalPenalty: number;
  grandTotalPayable: number;
  hasFallback2083Warning: boolean;
  isComplete: boolean;
  missingMasterData: boolean;
}

export interface FullCalculationResult {
  yearlyResults: YearlyCalculationRow[];
  summary: CalculationSummary;
  finalLandParcels: LandParcelYearResult[];
  finalBuildings: BuildingYearResult[];
  validationIssues: ValidationIssue[];
  isValidRange: boolean;
  isComplete: boolean;
}

export interface CalculationDraft {
  id?: string;
  taxpayer: TaxpayerInfo;
  landParcels: LandParcelInput[];
  buildings: BuildingInput[];
  updatedAt: string;
}

export interface SavedCalculationRecord {
  id: string;
  savedAt: string;
  updatedAt: string;
  taxpayer: TaxpayerInfo;
  landParcels: LandParcelInput[];
  buildings: BuildingInput[];
  masterDataSnapshot: MasterData;
  taxConfigSnapshot: TaxConfig;
  summarySnapshot: CalculationSummary;
  masterDataVersion: string;
}

export interface AppPreferences {
  language: Language;
  theme: ThemeMode;
  nepaliDigits: boolean;
}

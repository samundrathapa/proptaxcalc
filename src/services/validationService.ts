import type {
  MasterData,
  TaxConfig,
  TaxpayerInfo,
  ValidationIssue,
} from '../types/property';
import {
  isValidFiscalYearRange,
  MAX_FISCAL_YEAR,
  MIN_FISCAL_YEAR,
} from '../utils/fiscalYear';
import { toNepaliDigits } from '../utils/nepaliNumber';

export function validateTaxpayerAndRange(taxpayer: TaxpayerInfo): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (
    !Number.isInteger(taxpayer.startFiscalYear) ||
    taxpayer.startFiscalYear < MIN_FISCAL_YEAR ||
    taxpayer.startFiscalYear > MAX_FISCAL_YEAR
  ) {
    issues.push({
      id: 'taxpayer-start-fy',
      scope: 'taxpayer',
      field: 'startFiscalYear',
      severity: 'error',
      messageNe: `सुरुआती आर्थिक वर्ष ${toNepaliDigits(MIN_FISCAL_YEAR)} र ${toNepaliDigits(MAX_FISCAL_YEAR)} बीच हुनुपर्छ।`,
      messageEn: `Starting fiscal year must be between ${MIN_FISCAL_YEAR} and ${MAX_FISCAL_YEAR}.`,
    });
  }

  if (
    !Number.isInteger(taxpayer.endFiscalYear) ||
    taxpayer.endFiscalYear < MIN_FISCAL_YEAR ||
    taxpayer.endFiscalYear > MAX_FISCAL_YEAR
  ) {
    issues.push({
      id: 'taxpayer-end-fy',
      scope: 'taxpayer',
      field: 'endFiscalYear',
      severity: 'error',
      messageNe: `अन्तिम आर्थिक वर्ष ${toNepaliDigits(MIN_FISCAL_YEAR)} र ${toNepaliDigits(MAX_FISCAL_YEAR)} बीच हुनुपर्छ।`,
      messageEn: `Ending fiscal year must be between ${MIN_FISCAL_YEAR} and ${MAX_FISCAL_YEAR}.`,
    });
  }

  if (
    Number.isInteger(taxpayer.startFiscalYear) &&
    Number.isInteger(taxpayer.endFiscalYear) &&
    !isValidFiscalYearRange(taxpayer.startFiscalYear, taxpayer.endFiscalYear)
  ) {
    issues.push({
      id: 'taxpayer-fy-order',
      scope: 'taxpayer',
      field: 'endFiscalYear',
      severity: 'error',
      messageNe: 'अन्तिम आर्थिक वर्ष सुरुआती आर्थिक वर्षभन्दा अघिल्लो हुन सक्दैन।',
      messageEn: 'Ending fiscal year cannot be earlier than starting fiscal year.',
    });
  }

  return issues;
}

export function validateMasterDataConfig(masterData: MasterData): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!Number.isFinite(masterData.sqftPerRopani) || masterData.sqftPerRopani <= 0) {
    issues.push({
      id: 'master-sqft-per-ropani',
      scope: 'master',
      field: 'sqftPerRopani',
      severity: 'error',
      messageNe: 'प्रति रोपनी वर्ग फिट रूपान्तरण मान शून्यभन्दा बढी हुनुपर्छ।',
      messageEn: 'Square feet per Ropani conversion factor must be greater than zero.',
    });
  }

  if (masterData.landRates.length === 0) {
    issues.push({
      id: 'master-land-empty',
      scope: 'master',
      severity: 'warning',
      messageNe: 'जग्गाको आधिकारिक दररेट मास्टर डाटा लोड गरिएको छैन। दर सेटिङबाट JSON डाटा आयात गर्नुहोस्।',
      messageEn: 'Official land rate master data has not been loaded yet. Import the JSON master data from Rate Settings.',
    });
  }

  if (masterData.buildingRates.length === 0) {
    issues.push({
      id: 'master-building-empty',
      scope: 'master',
      severity: 'error',
      messageNe: 'संरचनाको दररेट मास्टर डाटा खाली छ।',
      messageEn: 'Building valuation master data is empty.',
    });
  }

  return issues;
}

export function validateTaxConfig(config: TaxConfig): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!Number.isFinite(config.penalty.rate) || config.penalty.rate < 0) {
    issues.push({
      id: 'tax-penalty-rate',
      scope: 'rate',
      field: 'penalty.rate',
      severity: 'error',
      messageNe: 'जरिवाना दर ऋणात्मक हुन सक्दैन।',
      messageEn: 'Penalty rate cannot be negative.',
    });
  }
  for (const regime of config.regimes) {
    if (!Number.isFinite(regime.baseFixedTax) || regime.baseFixedTax < 0) {
      issues.push({
        id: `tax-base-${regime.id}`,
        scope: 'rate',
        severity: 'error',
        messageNe: `कर प्रणाली ${regime.id} को स्थिर न्यूनतम कर मान्य छैन।`,
        messageEn: `Tax regime ${regime.id} base fixed tax is invalid.`,
      });
    }
    for (const s of regime.slabs) {
      if (!Number.isFinite(s.rate) || s.rate < 0) {
        issues.push({
          id: `tax-slab-${regime.id}-${s.lower}`,
          scope: 'rate',
          severity: 'error',
          messageNe: `कर प्रणाली ${regime.id} को स्ल्याब दर अमान्य छ।`,
          messageEn: `Tax regime ${regime.id} slab rate is invalid.`,
        });
      }
    }
  }
  return issues;
}

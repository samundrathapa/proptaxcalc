import assert from 'node:assert/strict';
import { DEFAULT_TAX_CONFIG, ORIGINAL_MASTER_DATA } from '../../data/taxRules';
import { evaluateBuildingForYear } from '../buildingCalculator';
import { runPropertyCalculation } from '../calculationEngine';
import {
  calculateLandValue,
  evaluateLandParcelForYear,
  getAvailableWards,
  getGroupsForWard,
  getSubgroupsForWardAndGroup,
  resolveLandRateForYear,
} from '../landCalculator';
import {
  calculateAnnualTax,
  calculateCurrentTax,
  calculateOldTax,
  calculatePenalty,
  calculateTransitionTax,
} from '../taxCalculator';
import {
  convertAndValidateArea,
  rapdToSqft,
  SQFT_PER_ROPANI,
} from '../../utils/areaConversion';
import { parseLocalizedNumber } from '../../utils/nepaliNumber';
import type { MasterData } from '../../types/property';

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

// 1. Land area conversion
test('1 Ropani = 5476 sq.ft', () => {
  assert.equal(rapdToSqft(1, 0, 0, 0), 5476);
});

test('1 Ropani and 8 Aana = 8214 sq.ft', () => {
  assert.equal(rapdToSqft(1, 8, 0, 0), 8214);
});

test('Area validation rejects mutually exclusive positive inputs and out-of-range units', () => {
  const both = convertAndValidateArea(
    {
      areaMethod: 'rapd',
      ropani: '1',
      aana: '0',
      paisa: '0',
      daam: '0',
      squareFeet: '500',
    },
    'p1'
  );
  assert.equal(both.isValid, false);

  const badAana = convertAndValidateArea(
    {
      areaMethod: 'rapd',
      ropani: '0',
      aana: '16',
      paisa: '0',
      daam: '0',
      squareFeet: '',
    },
    'p2'
  );
  assert.equal(badAana.isValid, false);

  const nepaliDigits = convertAndValidateArea(
    {
      areaMethod: 'rapd',
      ropani: '१',
      aana: '८',
      paisa: '०',
      daam: '०',
      squareFeet: '',
    },
    'p3'
  );
  assert.equal(nepaliDigits.isValid, true);
  assert.equal(nepaliDigits.totalSqft, 8214);
});

test('Nepali numeric parser handles Devanagari digits accurately', () => {
  assert.equal(parseLocalizedNumber('२०८३'), 2083);
  assert.equal(parseLocalizedNumber('१,२३,४५०.५०'), 123450.5);
  assert.ok(Number.isNaN(parseLocalizedNumber('12abc')));
});

// 2. Historical land rates, cascading filter, missing rates, and 2083/84 fallback
const testMaster: MasterData = {
  landRateUnit: 'perRopani',
  sqftPerRopani: SQFT_PER_ROPANI,
  fallback2083: true,
  buildingRates: ORIGINAL_MASTER_DATA.buildingRates,
  landRates: [
    {
      id: 1,
      wards: [1, 2],
      group: 'मुख्य बाटो',
      subgroup: 'पिच बाटो',
      sourceRow: 1,
      rates: {
        '2072/73': 1_000_000,
        '2081/82': 2_000_000,
        '2082/83': 2_500_000,
        '2083/84': null,
      },
    },
    {
      id: 2,
      wards: [2, 3],
      group: 'सहायक बाटो',
      subgroup: 'कच्ची बाटो',
      sourceRow: 2,
      rates: {
        '2082/83': null,
        '2083/84': null,
      },
    },
  ],
};

test('Dependent dropdown filtering by ward, group, and subgroup', () => {
  assert.deepEqual(getAvailableWards(testMaster.landRates), [1, 2, 3]);
  assert.deepEqual(getGroupsForWard(testMaster.landRates, 1), ['मुख्य बाटो']);
  assert.deepEqual(getGroupsForWard(testMaster.landRates, 2), [
    'मुख्य बाटो',
    'सहायक बाटो',
  ]);
  assert.equal(
    getSubgroupsForWardAndGroup(testMaster.landRates, 1, 'मुख्य बाटो').length,
    1
  );
  assert.equal(
    getSubgroupsForWardAndGroup(testMaster.landRates, 1, 'सहायक बाटो').length,
    0
  );
});

test('FY 2083/84 fallback applies only to 2083/84 when enabled', () => {
  const rec = testMaster.landRates[0];
  const fallback = resolveLandRateForYear(rec, 2083, true);
  assert.equal(fallback.rate, 2_500_000);
  assert.equal(fallback.usedFallback2083, true);
  assert.equal(fallback.fallbackWarningNe, '२०८२/८३ को दर अस्थायी रूपमा प्रयोग गरिएको');

  const disabled = resolveLandRateForYear(rec, 2083, false);
  assert.equal(disabled.rate, null);
  assert.equal(disabled.usedFallback2083, false);

  const otherYearMissing = resolveLandRateForYear(rec, 2075, true);
  assert.equal(otherYearMissing.rate, null);
  assert.equal(otherYearMissing.usedFallback2083, false);
});

test('Missing land rate marks parcel incomplete instead of substituting zero', () => {
  const parcelRes = evaluateLandParcelForYear(
    {
      id: 'lp1',
      plotNumber: '12',
      ward: 2,
      group: 'सहायक बाटो',
      subgroupId: 2,
      areaMethod: 'rapd',
      ropani: '1',
      aana: '0',
      paisa: '0',
      daam: '0',
      squareFeet: '',
    },
    1,
    2082,
    testMaster
  );
  assert.equal(parcelRes.isComplete, false);
  assert.equal(parcelRes.rate, null);
});

test('Land valuation calculation for both perRopani and perSqft', () => {
  assert.equal(calculateLandValue(5476, 1_000_000, 5476), 1_000_000);
  assert.equal(calculateLandValue(1000, 500, 1), 500_000);
});

// 3. Building valuation and depreciation
test('Pillar system 1000 sqft built 2076/77 evaluated in 2083/84 matches expected values', () => {
  const res = evaluateBuildingForYear(
    {
      id: 'b1',
      constructionYear: 2076,
      structureTypeId: 6, // पिलर सिस्टम (non-commercial)
      altCategoryId: null,
      builtUpAreaSqft: '1000',
    },
    1,
    2083,
    ORIGINAL_MASTER_DATA.buildingRates
  );
  assert.equal(res.isComplete, true);
  assert.equal(res.applicableRate, 1800);
  assert.equal(res.grossValue, 1_800_000);
  assert.equal(res.age, 7);
  assert.equal(res.cumulativeDepreciation, 94_500);
  assert.equal(res.netValue, 1_705_500);
});

test('Building before construction returns 0; construction year depreciation is 0', () => {
  const before = evaluateBuildingForYear(
    {
      id: 'b1',
      constructionYear: 2076,
      structureTypeId: 6,
      altCategoryId: null,
      builtUpAreaSqft: '1000',
    },
    1,
    2075,
    ORIGINAL_MASTER_DATA.buildingRates
  );
  assert.equal(before.beforeConstruction, true);
  assert.equal(before.grossValue, 0);
  assert.equal(before.netValue, 0);

  const sameYear = evaluateBuildingForYear(
    {
      id: 'b1',
      constructionYear: 2076,
      structureTypeId: 6,
      altCategoryId: null,
      builtUpAreaSqft: '1000',
    },
    1,
    2076,
    ORIGINAL_MASTER_DATA.buildingRates
  );
  assert.equal(sameYear.age, 0);
  assert.equal(sameYear.cumulativeDepreciation, 0);
  assert.equal(sameYear.annualDepreciation, 0);
  assert.equal(sameYear.netValue, 1_800_000);
});

test('Historical building rate change applies old rate before 2073 and caps maxYears', () => {
  const oldYr = evaluateBuildingForYear(
    {
      id: 'b1',
      constructionYear: 2070,
      structureTypeId: 6,
      altCategoryId: null,
      builtUpAreaSqft: '1000',
    },
    1,
    2072,
    ORIGINAL_MASTER_DATA.buildingRates
  );
  assert.equal(oldYr.applicableRate, 635);
  assert.equal(oldYr.grossValue, 635_000);
  assert.equal(oldYr.age, 2);

  // Max depreciation capped at 25 years for काँचो इँटा माटोको जोडाइ (id 1)
  const capped = evaluateBuildingForYear(
    {
      id: 'b2',
      constructionYear: 2040,
      structureTypeId: 1,
      altCategoryId: null,
      builtUpAreaSqft: '100',
    },
    1,
    2083,
    ORIGINAL_MASTER_DATA.buildingRates
  );
  assert.equal(capped.eligibleAge, 25);
  assert.equal(capped.annualDepreciation, 0);
  assert.equal(capped.cumulativeDepreciation, 100 * 600 * 0.03 * 25);
});

// 4. Tax Regimes A, B, C & Transition floor
test('Property value Rs. 5,000,000 tax matches Regimes A, B, C', () => {
  assert.equal(calculateOldTax(5_000_000), 1800);
  assert.equal(calculateTransitionTax(5_000_000), 2600);
  assert.equal(calculateCurrentTax(5_000_000), 2100);
  assert.equal(calculateAnnualTax(2072, 5_000_000), 1800);
  assert.equal(calculateAnnualTax(2073, 5_000_000), 2600);
  assert.equal(calculateAnnualTax(2075, 5_000_000), 2100);
});

test('Transitional regime B never drops below Regime A floor', () => {
  const highValue = 50_000_000;
  const oldTax = calculateOldTax(highValue);
  const transTax = calculateTransitionTax(highValue);
  assert.ok(transTax >= oldTax);
});

// 5. Penalty cutoff
test('Penalty is 15% through FY 2081/82 and 0 for 2082/83 onward', () => {
  assert.equal(calculatePenalty(2081, 2100), 315);
  assert.equal(calculatePenalty(2082, 2100), 0);
  assert.equal(calculatePenalty(2083, 2100), 0);
});

// 6. Full orchestration & incomplete handling
test('Partially completed row marks full calculation incomplete; empty row contributes 0', () => {
  const partial = runPropertyCalculation(
    {
      ownerName: 'Test',
      taxpayerNumber: '1',
      address: '',
      startFiscalYear: 2081,
      endFiscalYear: 2083,
    },
    [
      {
        id: 'lp1',
        plotNumber: '10',
        ward: null,
        group: '',
        subgroupId: null,
        areaMethod: 'rapd',
        ropani: '',
        aana: '',
        paisa: '',
        daam: '',
        squareFeet: '',
      },
    ],
    [],
    testMaster,
    DEFAULT_TAX_CONFIG
  );
  assert.equal(partial.isComplete, false);

  const valid = runPropertyCalculation(
    {
      ownerName: 'Test',
      taxpayerNumber: '1',
      address: '',
      startFiscalYear: 2081,
      endFiscalYear: 2083,
    },
    [
      {
        id: 'lp1',
        plotNumber: '',
        ward: 1,
        group: 'मुख्य बाटो',
        subgroupId: 1,
        areaMethod: 'rapd',
        ropani: '1',
        aana: '0',
        paisa: '0',
        daam: '0',
        squareFeet: '',
      },
    ],
    [
      {
        id: 'b1',
        constructionYear: null,
        structureTypeId: null,
        altCategoryId: null,
        builtUpAreaSqft: '',
      },
    ],
    testMaster,
    DEFAULT_TAX_CONFIG
  );
  assert.equal(valid.isComplete, true);
  assert.equal(valid.summary.hasFallback2083Warning, true);
  assert.equal(valid.yearlyResults.length, 3);
  assert.equal(valid.summary.finalLandValuation, 2_500_000);
});

// 7. Actual official Lalitpur master data verification
test('Embedded official master data preserves 108 land records, 10 building records, and 34 fiscal years (2050/51–2083/84)', () => {
  assert.equal(ORIGINAL_MASTER_DATA.landRateUnit, 'ropani');
  assert.equal(ORIGINAL_MASTER_DATA.sqftPerRopani, 5476);
  assert.equal(ORIGINAL_MASTER_DATA.fallback2083, true);
  assert.equal(ORIGINAL_MASTER_DATA.landRates.length, 108);
  assert.equal(ORIGINAL_MASTER_DATA.buildingRates.length, 10);

  for (const rec of ORIGINAL_MASTER_DATA.landRates) {
    const keys = Object.keys(rec.rates);
    assert.equal(keys.length, 34, `Record ${rec.id} should have 34 FY keys`);
    assert.ok('2050/51' in rec.rates, `Record ${rec.id} missing 2050/51`);
    assert.ok('2083/84' in rec.rates, `Record ${rec.id} missing 2083/84`);
    assert.equal(rec.rates['2083/84'], null, `Record ${rec.id} should keep 2083/84 null`);
  }

  // Ward 18 cascading check
  const ward18Groups = getGroupsForWard(ORIGINAL_MASTER_DATA.landRates, 18);
  assert.ok(ward18Groups.includes('बुङ्गमती'));
  assert.ok(ward18Groups.includes('खोकना'));
  assert.ok(ward18Groups.includes('सैबु'));
  const khokanaSubgroups = getSubgroupsForWardAndGroup(
    ORIGINAL_MASTER_DATA.landRates,
    18,
    'खोकना'
  );
  assert.equal(khokanaSubgroups.length, 2);

  // Record 1 (Khokana developed plot): null before 2072/73, 11,000,000 from 2072/73–2082/83, fallback in 2083/84
  const rec1 = ORIGINAL_MASTER_DATA.landRates.find((r) => r.id === 1)!;
  assert.equal(rec1.rates['2071/72'], null);
  assert.equal(resolveLandRateForYear(rec1, 2071, true).rate, null);
  assert.equal(resolveLandRateForYear(rec1, 2072, true).rate, 11_000_000);
  const rec1Fallback = resolveLandRateForYear(rec1, 2083, true);
  assert.equal(rec1Fallback.rate, 11_000_000);
  assert.equal(rec1Fallback.usedFallback2083, true);

  // End-to-end calculation with real Ward 3 record id 16 + Pillar System building
  const realRun = runPropertyCalculation(
    {
      ownerName: 'Real Master Test',
      taxpayerNumber: 'LMP-001',
      address: 'Ward 3',
      startFiscalYear: 2073,
      endFiscalYear: 2083,
    },
    [
      {
        id: 'lp-real',
        plotNumber: '101',
        ward: 3,
        group: 'वडा नं. ३ को चक्रपथ भित्र पर्ने जग्गाहरू-२-२',
        subgroupId: 16,
        areaMethod: 'rapd',
        ropani: '0',
        aana: '8',
        paisa: '0',
        daam: '0',
        squareFeet: '',
      },
    ],
    [
      {
        id: 'b-real',
        constructionYear: 2076,
        structureTypeId: 6,
        altCategoryId: null,
        builtUpAreaSqft: '1000',
      },
    ],
    ORIGINAL_MASTER_DATA,
    DEFAULT_TAX_CONFIG
  );
  assert.equal(realRun.isComplete, true);
  assert.equal(realRun.yearlyResults.length, 11);
  assert.equal(realRun.summary.hasFallback2083Warning, true);
  // 8 aana = 0.5 ropani * 12,100,000 = 6,050,000
  assert.equal(realRun.summary.finalLandValuation, 6_050_000);
  assert.equal(realRun.summary.finalGrossBuildingValuation, 1_800_000);
  assert.equal(realRun.summary.finalCumulativeDepreciation, 94_500);
  assert.equal(realRun.summary.finalNetBuildingValuation, 1_705_500);
  assert.equal(realRun.summary.finalTotalPropertyValuation, 7_755_500);
});

console.log('All calculation tests passed!');

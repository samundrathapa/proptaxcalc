import type { MasterData, TaxConfig } from '../types/property';
import rawMasterData from './property-master-data.json';

export const ORIGINAL_MASTER_DATA: MasterData = Object.freeze(
  JSON.parse(JSON.stringify(rawMasterData)) as MasterData
);

export const DEFAULT_TAX_CONFIG: TaxConfig = {
  regimes: [
    {
      id: 'A',
      nameNe: 'कर प्रणाली A (२०५८/५९–२०७२/७३)',
      nameEn: 'Tax Regime A (2058/59–2072/73)',
      startFiscalYear: 2058,
      endFiscalYear: 2072,
      zeroUpTo: 1_000_000,
      baseFixedTax: 300,
      baseThresholdNoteNe: 'रु. १० लाखसम्म शून्य · १० लाखदेखि २० लाखसम्म स्थिर रु. ३००',
      baseThresholdNoteEn: 'Up to 10 lakh: Rs. 0 · Above 10 to 20 lakh: fixed Rs. 300',
      slabs: [
        {
          lower: 2_000_000,
          upper: 5_000_000,
          rate: 0.0005,
          labelNe: 'अर्को रु. ३० लाख (२०–५० लाख)',
          labelEn: 'Next 30 lakh (20L–50L)',
        },
        {
          lower: 5_000_000,
          upper: 10_000_000,
          rate: 0.0025,
          labelNe: 'अर्को रु. ५० लाख (५० लाख–१ करोड)',
          labelEn: 'Next 50 lakh (50L–1 Cr)',
        },
        {
          lower: 10_000_000,
          upper: 20_000_000,
          rate: 0.005,
          labelNe: 'अर्को रु. १ करोड (१–२ करोड)',
          labelEn: 'Next 1 crore (1 Cr–2 Cr)',
        },
        {
          lower: 20_000_000,
          upper: null,
          rate: 0.015,
          labelNe: 'रु. २ करोडभन्दा माथि',
          labelEn: 'Above 2 crore',
        },
      ],
    },
    {
      id: 'B',
      nameNe: 'कर प्रणाली B (२०७३/७४–२०७४/७५)',
      nameEn: 'Tax Regime B (2073/74–2074/75)',
      startFiscalYear: 2073,
      endFiscalYear: 2074,
      baseFixedTax: 300,
      baseThresholdNoteNe: 'न्यूनतम रु. ३०० (प्रणाली A भन्दा कम नहुने)',
      baseThresholdNoteEn: 'Base fixed Rs. 300 (never lower than Regime A)',
      minRegimeId: 'A',
      slabs: [
        {
          lower: 1_000_000,
          upper: 2_000_000,
          rate: 0.0003,
          labelNe: 'रु. १०–२० लाख',
          labelEn: '10L–20L',
        },
        {
          lower: 2_000_000,
          upper: 3_000_000,
          rate: 0.0004,
          labelNe: 'रु. २०–३० लाख',
          labelEn: '20L–30L',
        },
        {
          lower: 3_000_000,
          upper: 5_000_000,
          rate: 0.0008,
          labelNe: 'रु. ३०–५० लाख',
          labelEn: '30L–50L',
        },
        {
          lower: 5_000_000,
          upper: 10_000_000,
          rate: 0.0015,
          labelNe: 'रु. ५० लाख–१ करोड',
          labelEn: '50L–1 Cr',
        },
        {
          lower: 10_000_000,
          upper: 20_000_000,
          rate: 0.003,
          labelNe: 'रु. १–२ करोड',
          labelEn: '1 Cr–2 Cr',
        },
        {
          lower: 20_000_000,
          upper: null,
          rate: 0.004,
          labelNe: 'रु. २ करोडभन्दा माथि',
          labelEn: 'Above 2 crore',
        },
      ],
    },
    {
      id: 'C',
      nameNe: 'कर प्रणाली C (२०७५/७६ देखि)',
      nameEn: 'Tax Regime C (2075/76 onward)',
      startFiscalYear: 2075,
      endFiscalYear: null,
      baseFixedTax: 500,
      baseThresholdNoteNe: 'पहिलो रु. ३० लाखसम्म स्थिर रु. ५००',
      baseThresholdNoteEn: 'First 30 lakh: fixed Rs. 500',
      slabs: [
        {
          lower: 3_000_000,
          upper: 5_000_000,
          rate: 0.0008,
          labelNe: 'अर्को रु. २० लाख (३०–५० लाख)',
          labelEn: 'Next 20 lakh (30L–50L)',
        },
        {
          lower: 5_000_000,
          upper: 10_000_000,
          rate: 0.0015,
          labelNe: 'अर्को रु. ५० लाख (५० लाख–१ करोड)',
          labelEn: 'Next 50 lakh (50L–1 Cr)',
        },
        {
          lower: 10_000_000,
          upper: 20_000_000,
          rate: 0.003,
          labelNe: 'अर्को रु. १ करोड (१–२ करोड)',
          labelEn: 'Next 1 crore (1 Cr–2 Cr)',
        },
        {
          lower: 20_000_000,
          upper: null,
          rate: 0.0055,
          labelNe: 'रु. २ करोडभन्दा माथि',
          labelEn: 'Above 2 crore',
        },
      ],
    },
  ],
  penalty: {
    rate: 0.15,
    applyUpToFiscalYear: 2081,
    noteNe: 'आ.व. २०८१/८२ सम्म १५% जरिवाना · २०८२/८३ र २०८३/८४ मा जरिवाना नलाग्ने',
    noteEn: '15% penalty through FY 2081/82 · No penalty for 2082/83 and 2083/84',
  },
};

export function cloneMasterData(data: MasterData): MasterData {
  return JSON.parse(JSON.stringify(data)) as MasterData;
}

export function cloneTaxConfig(config: TaxConfig): TaxConfig {
  return JSON.parse(JSON.stringify(config)) as TaxConfig;
}

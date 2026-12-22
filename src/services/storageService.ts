import {
  cloneMasterData,
  cloneTaxConfig,
  DEFAULT_TAX_CONFIG,
  ORIGINAL_MASTER_DATA,
} from '../data/taxRules';
import type {
  AppPreferences,
  CalculationDraft,
  MasterData,
  SavedCalculationRecord,
  TaxConfig,
} from '../types/property';
import {
  DEFAULT_END_FISCAL_YEAR,
  DEFAULT_START_FISCAL_YEAR,
} from '../utils/fiscalYear';

export const STORAGE_KEYS = {
  MASTER_DATA: 'propcalc.masterData.v1',
  CURRENT_DRAFT: 'propcalc.currentDraft.v1',
  SAVED_CALCULATIONS: 'propcalc.savedCalculations.v1',
  PREFERENCES: 'propcalc.preferences.v1',
} as const;

export interface StoredMasterDataBundle {
  version: string;
  updatedAt: string;
  masterData: MasterData;
  taxConfig: TaxConfig;
  taxEditingEnabled: boolean;
}

export interface LocalBackupPayload {
  schemaVersion: '1.0';
  exportedAt: string;
  masterDataBundle: StoredMasterDataBundle;
  currentDraft: CalculationDraft | null;
  savedCalculations: SavedCalculationRecord[];
  preferences: AppPreferences;
}

function safeRead<T>(key: string): T | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: unknown): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function createDefaultDraft(): CalculationDraft {
  return {
    taxpayer: {
      ownerName: '',
      taxpayerNumber: '',
      address: '',
      startFiscalYear: DEFAULT_START_FISCAL_YEAR,
      endFiscalYear: DEFAULT_END_FISCAL_YEAR,
    },
    landParcels: [
      {
        id: 'land-1',
        plotNumber: '',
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
    buildings: [
      {
        id: 'building-1',
        constructionYear: null,
        structureTypeId: null,
        altCategoryId: null,
        builtUpAreaSqft: '',
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function loadDefaultPreferences(): AppPreferences {
  return {
    language: 'ne',
    theme: 'light',
    nepaliDigits: false,
  };
}

export const OFFICIAL_MASTER_DATA_VERSION = 'official-108-v1';

export function loadMasterDataBundle(): StoredMasterDataBundle {
  const stored = safeRead<Partial<StoredMasterDataBundle>>(STORAGE_KEYS.MASTER_DATA);
  const hasStoredLandRates =
    Array.isArray(stored?.masterData?.landRates) &&
    stored.masterData.landRates.length > 0;
  const isUserCustom =
    typeof stored?.version === 'string' && stored.version.startsWith('custom-');

  if (
    stored &&
    stored.masterData &&
    Array.isArray(stored.masterData.buildingRates) &&
    (hasStoredLandRates || isUserCustom)
  ) {
    return {
      version: stored.version ?? OFFICIAL_MASTER_DATA_VERSION,
      updatedAt: stored.updatedAt ?? new Date().toISOString(),
      masterData: {
        landRateUnit: stored.masterData.landRateUnit ?? ORIGINAL_MASTER_DATA.landRateUnit,
        sqftPerRopani:
          Number.isFinite(stored.masterData.sqftPerRopani) &&
          stored.masterData.sqftPerRopani > 0
            ? stored.masterData.sqftPerRopani
            : ORIGINAL_MASTER_DATA.sqftPerRopani,
        fallback2083:
          typeof stored.masterData.fallback2083 === 'boolean'
            ? stored.masterData.fallback2083
            : ORIGINAL_MASTER_DATA.fallback2083,
        landRates: Array.isArray(stored.masterData.landRates)
          ? stored.masterData.landRates
          : [],
        buildingRates:
          stored.masterData.buildingRates.length > 0
            ? stored.masterData.buildingRates
            : cloneMasterData(ORIGINAL_MASTER_DATA).buildingRates,
      },
      taxConfig:
        stored.taxConfig && Array.isArray(stored.taxConfig.regimes)
          ? stored.taxConfig
          : cloneTaxConfig(DEFAULT_TAX_CONFIG),
      taxEditingEnabled: Boolean(stored.taxEditingEnabled),
    };
  }

  const freshBundle: StoredMasterDataBundle = {
    version: OFFICIAL_MASTER_DATA_VERSION,
    updatedAt: new Date().toISOString(),
    masterData: cloneMasterData(ORIGINAL_MASTER_DATA),
    taxConfig: cloneTaxConfig(DEFAULT_TAX_CONFIG),
    taxEditingEnabled: false,
  };
  safeWrite(STORAGE_KEYS.MASTER_DATA, freshBundle);
  return freshBundle;
}

export function saveMasterDataBundle(bundle: StoredMasterDataBundle): boolean {
  return safeWrite(STORAGE_KEYS.MASTER_DATA, bundle);
}

export function loadCurrentDraft(): CalculationDraft {
  const stored = safeRead<CalculationDraft>(STORAGE_KEYS.CURRENT_DRAFT);
  if (
    stored &&
    stored.taxpayer &&
    Array.isArray(stored.landParcels) &&
    Array.isArray(stored.buildings)
  ) {
    return stored;
  }
  return createDefaultDraft();
}

export function saveCurrentDraft(draft: CalculationDraft): boolean {
  return safeWrite(STORAGE_KEYS.CURRENT_DRAFT, draft);
}

export function loadSavedCalculations(): SavedCalculationRecord[] {
  const stored = safeRead<SavedCalculationRecord[]>(STORAGE_KEYS.SAVED_CALCULATIONS);
  return Array.isArray(stored) ? stored : [];
}

export function saveSavedCalculations(records: SavedCalculationRecord[]): boolean {
  return safeWrite(STORAGE_KEYS.SAVED_CALCULATIONS, records);
}

export function loadPreferences(): AppPreferences {
  const stored = safeRead<Partial<AppPreferences>>(STORAGE_KEYS.PREFERENCES);
  const defaults = loadDefaultPreferences();
  return {
    language: stored?.language === 'en' ? 'en' : defaults.language,
    theme: stored?.theme === 'dark' ? 'dark' : defaults.theme,
    nepaliDigits:
      typeof stored?.nepaliDigits === 'boolean'
        ? stored.nepaliDigits
        : defaults.nepaliDigits,
  };
}

export function savePreferences(prefs: AppPreferences): boolean {
  return safeWrite(STORAGE_KEYS.PREFERENCES, prefs);
}

export function buildLocalBackup(
  masterDataBundle: StoredMasterDataBundle,
  currentDraft: CalculationDraft,
  savedCalculations: SavedCalculationRecord[],
  preferences: AppPreferences
): LocalBackupPayload {
  return {
    schemaVersion: '1.0',
    exportedAt: new Date().toISOString(),
    masterDataBundle,
    currentDraft,
    savedCalculations,
    preferences,
  };
}

export function parseAndValidateBackup(rawJson: string): LocalBackupPayload {
  const parsed = JSON.parse(rawJson) as Partial<LocalBackupPayload>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON backup structure.');
  }
  if (!parsed.masterDataBundle?.masterData || !Array.isArray(parsed.savedCalculations)) {
    throw new Error('Backup file is missing required masterDataBundle or savedCalculations.');
  }
  return parsed as LocalBackupPayload;
}

export function parseImportedMasterData(rawJson: string): MasterData {
  const parsed = JSON.parse(rawJson) as Partial<MasterData>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON format.');
  }
  if (!Array.isArray(parsed.landRates)) {
    throw new Error('Master data JSON must contain a "landRates" array.');
  }
  const validLandRates = parsed.landRates.every(
    (item) =>
      item &&
      typeof item === 'object' &&
      typeof item.id === 'number' &&
      Array.isArray(item.wards) &&
      typeof item.group === 'string' &&
      typeof item.subgroup === 'string' &&
      item.rates &&
      typeof item.rates === 'object'
  );
  if (!validLandRates) {
    throw new Error(
      'Each land rate record must include numeric id, wards[], group, subgroup, and rates object.'
    );
  }
  const buildingRates =
    Array.isArray(parsed.buildingRates) && parsed.buildingRates.length > 0
      ? parsed.buildingRates
      : cloneMasterData(ORIGINAL_MASTER_DATA).buildingRates;

  return {
    landRateUnit: parsed.landRateUnit ?? ORIGINAL_MASTER_DATA.landRateUnit,
    sqftPerRopani:
      typeof parsed.sqftPerRopani === 'number' && parsed.sqftPerRopani > 0
        ? parsed.sqftPerRopani
        : ORIGINAL_MASTER_DATA.sqftPerRopani,
    fallback2083:
      typeof parsed.fallback2083 === 'boolean'
        ? parsed.fallback2083
        : ORIGINAL_MASTER_DATA.fallback2083,
    landRates: parsed.landRates.map((r) => ({
      id: r.id,
      wards: r.wards.filter((w) => typeof w === 'number' && Number.isFinite(w)),
      group: r.group,
      subgroup: r.subgroup,
      sourceRow: typeof r.sourceRow === 'number' ? r.sourceRow : 0,
      rates: Object.fromEntries(
        Object.entries(r.rates).map(([k, v]) => [
          k,
          typeof v === 'number' && Number.isFinite(v) ? v : null,
        ])
      ),
    })),
    buildingRates,
  };
}

export function clearAllLocalData(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  Object.values(STORAGE_KEYS).forEach((key) => {
    window.localStorage.removeItem(key);
  });
}

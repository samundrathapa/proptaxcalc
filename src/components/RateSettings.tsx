import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import {
  cloneMasterData,
  cloneTaxConfig,
  DEFAULT_TAX_CONFIG,
  ORIGINAL_MASTER_DATA,
} from '../data/taxRules';
import {
  getAvailableWards,
  getNormalizedLandRateUnit,
  getRawRateForFiscalYear,
} from '../services/landCalculator';
import { parseImportedMasterData } from '../services/storageService';
import type {
  BuildingRate,
  LandRate,
  Language,
  MasterData,
  TaxConfig,
} from '../types/property';
import {
  formatFiscalYearKey,
  getAllHistoricalRateYears,
  getFiscalYearLabel,
} from '../utils/fiscalYear';
import {
  normalizeSearchText,
  parseLocalizedNumber,
} from '../utils/nepaliNumber';
import { formatNPR, formatPercent } from '../utils/numberFormatter';
import { ConfirmDialog } from './ConfirmDialog';
import { Pagination } from './Pagination';

const PAGE_SIZE = 20;

interface RateSettingsProps {
  open: boolean;
  onClose: () => void;
  masterData: MasterData;
  taxConfig: TaxConfig;
  taxEditingEnabled: boolean;
  language: Language;
  nepaliDigits: boolean;
  onUpdateMasterData: (next: MasterData) => void;
  onUpdateTaxConfig: (next: TaxConfig) => void;
  onToggleTaxEditing: (enabled: boolean) => void;
}

type SettingsTab = 'land' | 'building' | 'tax';

export const RateSettings: React.FC<RateSettingsProps> = ({
  open,
  onClose,
  masterData,
  taxConfig,
  taxEditingEnabled,
  language,
  nepaliDigits,
  onUpdateMasterData,
  onUpdateTaxConfig,
  onToggleTaxEditing,
}) => {
  const [tab, setTab] = useState<SettingsTab>('land');
  const [wardFilter, setWardFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFy, setSelectedFy] = useState<number>(2082);
  const [onlyMissing, setOnlyMissing] = useState(false);

  // JSON import state
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  // Add new land rate record state
  const [showAddLand, setShowAddLand] = useState(false);
  const [newWards, setNewWards] = useState('');
  const [newGroup, setNewGroup] = useState('');
  const [newSubgroup, setNewSubgroup] = useState('');
  const [newRateValue, setNewRateValue] = useState('');

  // Add new building structure rate record state
  const [showAddBuilding, setShowAddBuilding] = useState(false);
  const [newBuildingName, setNewBuildingName] = useState('');
  const [newBuildingOldRate, setNewBuildingOldRate] = useState('');
  const [newBuildingNewRate, setNewBuildingNewRate] = useState('');
  const [newBuildingDepPercent, setNewBuildingDepPercent] = useState('');
  const [newBuildingMaxYears, setNewBuildingMaxYears] = useState('');
  const [addBuildingError, setAddBuildingError] = useState<string | null>(null);

  // Pagination state (20 items per page)
  const [landPage, setLandPage] = useState(1);
  const [buildingPage, setBuildingPage] = useState(1);

  const [confirmRestore, setConfirmRestore] = useState(false);

  const fiscalYears = getAllHistoricalRateYears();
  const wards = useMemo(
    () => getAvailableWards(masterData.landRates),
    [masterData.landRates]
  );

  const filteredLandRates = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    const wardNum = wardFilter ? Number(wardFilter) : null;
    return masterData.landRates.filter((r) => {
      if (wardNum !== null && !r.wards.includes(wardNum)) return false;
      if (q) {
        const hay = normalizeSearchText(
          `${r.id} ${r.wards.join(' ')} ${r.group} ${r.subgroup}`
        );
        if (!hay.includes(q)) return false;
      }
      if (onlyMissing) {
        const val = getRawRateForFiscalYear(r.rates, selectedFy);
        return val === null || val <= 0;
      }
      return true;
    });
  }, [masterData.landRates, wardFilter, searchQuery, onlyMissing, selectedFy]);

  const totalLandPages = Math.max(1, Math.ceil(filteredLandRates.length / PAGE_SIZE));
  const safeLandPage = Math.min(Math.max(1, landPage), totalLandPages);
  const paginatedLandRates = useMemo(() => {
    const start = (safeLandPage - 1) * PAGE_SIZE;
    return filteredLandRates.slice(start, start + PAGE_SIZE);
  }, [filteredLandRates, safeLandPage]);

  const totalBuildingPages = Math.max(
    1,
    Math.ceil(masterData.buildingRates.length / PAGE_SIZE)
  );
  const safeBuildingPage = Math.min(Math.max(1, buildingPage), totalBuildingPages);
  const paginatedBuildingRates = useMemo(() => {
    const start = (safeBuildingPage - 1) * PAGE_SIZE;
    return masterData.buildingRates.slice(start, start + PAGE_SIZE);
  }, [masterData.buildingRates, safeBuildingPage]);

  useEffect(() => {
    setLandPage(1);
  }, [wardFilter, searchQuery, onlyMissing, selectedFy]);

  if (!open) return null;

  const handleLandRateEdit = (recordId: number, raw: string) => {
    const fyKey = formatFiscalYearKey(selectedFy);
    const parsed = parseLocalizedNumber(raw);
    const nextVal = parsed === null || Number.isNaN(parsed) ? null : parsed;
    const updatedRates = masterData.landRates.map((rec) => {
      if (rec.id !== recordId) return rec;
      return {
        ...rec,
        rates: {
          ...rec.rates,
          [fyKey]: nextVal,
        },
      };
    });
    onUpdateMasterData({ ...masterData, landRates: updatedRates });
  };

  const handleAddLandRecord = () => {
    const parsedWards = newWards
      .split(/[\s,]+/)
      .map((w) => parseLocalizedNumber(w))
      .filter((n): n is number => n !== null && Number.isInteger(n) && n > 0);
    if (parsedWards.length === 0 || !newGroup.trim() || !newSubgroup.trim()) {
      return;
    }
    const maxId = masterData.landRates.reduce((m, r) => Math.max(m, r.id), 0);
    const fyKey = formatFiscalYearKey(selectedFy);
    const rateNum = parseLocalizedNumber(newRateValue);
    const record: LandRate = {
      id: maxId + 1,
      wards: Array.from(new Set(parsedWards)).sort((a, b) => a - b),
      group: newGroup.trim(),
      subgroup: newSubgroup.trim(),
      sourceRow: 0,
      rates: {
        [fyKey]: rateNum !== null && Number.isFinite(rateNum) && rateNum > 0 ? rateNum : null,
      },
    };
    const nextList = [...masterData.landRates, record];
    onUpdateMasterData({
      ...masterData,
      landRates: nextList,
    });
    setNewWards('');
    setNewGroup('');
    setNewSubgroup('');
    setNewRateValue('');
    setShowAddLand(false);
    setLandPage(Math.max(1, Math.ceil(nextList.length / PAGE_SIZE)));
  };

  const handleImportJson = () => {
    setImportError(null);
    setImportSuccess(null);
    try {
      const parsed = parseImportedMasterData(importText);
      onUpdateMasterData(parsed);
      setImportSuccess(
        language === 'ne'
          ? `${parsed.landRates.length} जग्गा दररेट र ${parsed.buildingRates.length} संरचना दररेट सफलतापूर्वक लोड गरियो।`
          : `Successfully loaded ${parsed.landRates.length} land rate records and ${parsed.buildingRates.length} building rate records.`
      );
      setImportText('');
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Failed to parse JSON master data.'
      );
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setImportText(text);
      setImportError(null);
      setImportSuccess(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleBuildingEdit = (
    id: number,
    field: keyof Omit<BuildingRate, 'id' | 'name'>,
    raw: string
  ) => {
    const parsed = parseLocalizedNumber(raw);
    if (parsed === null || Number.isNaN(parsed) || parsed < 0) return;
    const value = field === 'depreciationRate' ? parsed / 100 : parsed;
    onUpdateMasterData({
      ...masterData,
      buildingRates: masterData.buildingRates.map((b) =>
        b.id === id ? { ...b, [field]: value } : b
      ),
    });
  };

  const handleAddBuildingRecord = () => {
    setAddBuildingError(null);
    const trimmedName = newBuildingName.trim();
    const oldRate = parseLocalizedNumber(newBuildingOldRate);
    const newRate = parseLocalizedNumber(newBuildingNewRate);
    const depPercent = parseLocalizedNumber(newBuildingDepPercent);
    const maxYears = parseLocalizedNumber(newBuildingMaxYears);

    if (!trimmedName) {
      setAddBuildingError(
        language === 'ne'
          ? 'कृपया संरचनाको प्रकारको नाम प्रविष्ट गर्नुहोस्।'
          : 'Please enter a structure type name.'
      );
      return;
    }
    if (oldRate === null || Number.isNaN(oldRate) || oldRate < 0) {
      setAddBuildingError(
        language === 'ne'
          ? 'कृपया मान्य पुरानो दर प्रविष्ट गर्नुहोस् (० वा सोभन्दा बढी)।'
          : 'Please enter a valid old rate (0 or greater).'
      );
      return;
    }
    if (newRate === null || Number.isNaN(newRate) || newRate < 0) {
      setAddBuildingError(
        language === 'ne'
          ? 'कृपया मान्य नयाँ दर प्रविष्ट गर्नुहोस् (० वा सोभन्दा बढी)।'
          : 'Please enter a valid new rate (0 or greater).'
      );
      return;
    }
    if (
      depPercent === null ||
      Number.isNaN(depPercent) ||
      depPercent < 0 ||
      depPercent > 100
    ) {
      setAddBuildingError(
        language === 'ne'
          ? 'कृपया मान्य ह्रास दर (%) प्रविष्ट गर्नुहोस् (० देखि १०० सम्म)।'
          : 'Please enter a valid depreciation rate % (0 to 100).'
      );
      return;
    }
    if (
      maxYears === null ||
      Number.isNaN(maxYears) ||
      !Number.isInteger(maxYears) ||
      maxYears < 0
    ) {
      setAddBuildingError(
        language === 'ne'
          ? 'कृपया मान्य अधिकतम वर्ष प्रविष्ट गर्नुहोस् (पूर्ण संख्या)।'
          : 'Please enter a valid max years value (whole number).'
      );
      return;
    }

    const maxId = masterData.buildingRates.reduce((m, b) => Math.max(m, b.id), 0);
    const newRecord: BuildingRate = {
      id: maxId + 1,
      name: trimmedName,
      oldRate,
      newRate,
      depreciationRate: depPercent / 100,
      maxYears,
    };

    const nextList = [...masterData.buildingRates, newRecord];
    onUpdateMasterData({
      ...masterData,
      buildingRates: nextList,
    });
    setNewBuildingName('');
    setNewBuildingOldRate('');
    setNewBuildingNewRate('');
    setNewBuildingDepPercent('');
    setNewBuildingMaxYears('');
    setAddBuildingError(null);
    setShowAddBuilding(false);
    setBuildingPage(Math.max(1, Math.ceil(nextList.length / PAGE_SIZE)));
  };

  const handleRestoreDefaults = () => {
    onUpdateMasterData(cloneMasterData(ORIGINAL_MASTER_DATA));
    onUpdateTaxConfig(cloneTaxConfig(DEFAULT_TAX_CONFIG));
    onToggleTaxEditing(false);
    setLandPage(1);
    setBuildingPage(1);
    setConfirmRestore(false);
  };

  const currentUnit = getNormalizedLandRateUnit(masterData.landRateUnit);

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-2 sm:p-4 no-print"
        role="dialog"
        aria-modal="true"
        onClick={onClose}
      >
        <div
          className="flex h-[90vh] max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 shrink-0">
            <div>
              <h2 className="text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
                {language === 'ne'
                  ? 'दररेट तथा कर कन्फिगरेसन'
                  : 'Rate & Tax Configuration'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {language === 'ne'
                  ? 'सबै परिवर्तन स्थानीय ब्राउजरमा मात्र सेभ हुन्छन् · मूल कन्फिगरेसन सुरक्षित रहन्छ'
                  : 'All changes persist locally in your browser · Original defaults remain recoverable'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 dark:border-slate-800 px-5 py-2.5 bg-slate-50 dark:bg-slate-950/50 shrink-0">
            <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setTab('land')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === 'land'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {language === 'ne'
                  ? `जग्गा दर (${masterData.landRates.length})`
                  : `Land Rates (${masterData.landRates.length})`}
              </button>
              <button
                type="button"
                onClick={() => setTab('building')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === 'building'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {language === 'ne'
                  ? `संरचना दर (${masterData.buildingRates.length})`
                  : `Building Rates (${masterData.buildingRates.length})`}
              </button>
              <button
                type="button"
                onClick={() => setTab('tax')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === 'tax'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {language === 'ne' ? 'कर र जरिवाना नीति' : 'Tax & Penalty Rules'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setConfirmRestore(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{language === 'ne' ? 'मूल दर पुनर्स्थापना' : 'Restore Defaults'}</span>
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto ledger-scroll p-5 space-y-5">
            {tab === 'land' && (
              <>
                {/* Global land valuation policy */}
                <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      {language === 'ne' ? 'जग्गा दर एकाइ' : 'Land Rate Unit'}
                    </label>
                    <select
                      value={currentUnit}
                      onChange={(e) =>
                        onUpdateMasterData({
                          ...masterData,
                          landRateUnit: e.target.value,
                        })
                      }
                      className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="perRopani">
                        {language === 'ne'
                          ? 'प्रति रोपनी (५,४७६ वर्ग फिट)'
                          : 'Per Ropani (5,476 sq.ft)'}
                      </option>
                      <option value="perSqft">
                        {language === 'ne'
                          ? 'प्रति वर्ग फिट (रूपान्तरण १)'
                          : 'Per Square Foot (Factor 1)'}
                      </option>
                    </select>
                  </div>

                  <div className="flex items-start gap-2.5 pt-1">
                    <input
                      id="fallback-2083-toggle"
                      type="checkbox"
                      checked={masterData.fallback2083}
                      onChange={(e) =>
                        onUpdateMasterData({
                          ...masterData,
                          fallback2083: e.target.checked,
                        })
                      }
                      className="mt-1 h-4 w-4 accent-teal-600"
                    />
                    <label htmlFor="fallback-2083-toggle" className="text-xs leading-relaxed">
                      <span className="font-medium text-slate-900 dark:text-slate-100 block">
                        {language === 'ne'
                          ? 'आ.व. २०८३/८४ अस्थायी दर नियम'
                          : 'FY 2083/84 Temporary Fallback Policy'}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {language === 'ne'
                          ? '२०८३/८४ को दर उपलब्ध नभए २०८२/८३ को दर अस्थायी रूपमा प्रयोग गर्ने।'
                          : 'Use FY 2082/83 rate temporarily when FY 2083/84 rate is missing.'}
                      </span>
                    </label>
                  </div>
                </div>

                {/* Action bar for Import JSON and Add Record */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowImportPanel((p) => !p);
                      setShowAddLand(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f2942] hover:bg-[#163a5c] dark:bg-teal-600 dark:hover:bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>
                      {language === 'ne'
                        ? 'मास्टर JSON आयात / पेस्ट गर्नुहोस्'
                        : 'Import / Paste Master JSON'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddLand((p) => !p);
                      setShowImportPanel(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {language === 'ne' ? 'नयाँ दर रेकर्ड थप्नुहोस्' : 'Add Land Rate Record'}
                    </span>
                  </button>
                </div>

                {/* JSON Import Panel */}
                {(showImportPanel || masterData.landRates.length === 0) && (
                  <div className="rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50/40 dark:bg-teal-950/20 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {language === 'ne'
                            ? 'ललितपुर जग्गा दररेट JSON मास्टर डाटा लोड गर्नुहोस्'
                            : 'Load Lalitpur Land Rate Master Data JSON'}
                        </h3>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          {language === 'ne'
                            ? '१०८ जग्गा दररेट र १० संरचना दररेट भएको JSON यहाँ पेस्ट वा फाइल अपलोड गर्नुहोस्।'
                            : 'Paste or upload the JSON containing landRates (108 records) and buildingRates (10 records).'}
                        </p>
                      </div>
                      <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{language === 'ne' ? 'JSON फाइल छान्नुहोस्' : 'Choose JSON File'}</span>
                        <input
                          type="file"
                          accept=".json,application/json"
                          className="sr-only"
                          onChange={handleImportFile}
                        />
                      </label>
                    </div>
                    <textarea
                      value={importText}
                      onChange={(e) => setImportText(e.target.value)}
                      rows={5}
                      placeholder='{"landRateUnit":"perRopani","sqftPerRopani":5476,"fallback2083":true,"landRates":[...],"buildingRates":[...]}'
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 font-mono text-[11px] text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                    />
                    {importError && (
                      <p className="flex items-center gap-1.5 text-xs text-red-700 dark:text-red-400">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>{importError}</span>
                      </p>
                    )}
                    {importSuccess && (
                      <p className="text-xs font-medium text-teal-800 dark:text-teal-300">
                        {importSuccess}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={handleImportJson}
                      disabled={!importText.trim()}
                      className="rounded-lg bg-teal-600 hover:bg-teal-700 px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
                    >
                      {language === 'ne' ? 'डाटा लागू गर्नुहोस्' : 'Apply Master JSON'}
                    </button>
                  </div>
                )}

                {/* Add Record Form */}
                {showAddLand && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-4 space-y-3">
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {language === 'ne' ? 'नयाँ जग्गा दररेट रेकर्ड' : 'New Land Rate Record'}
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <input
                        type="text"
                        value={newWards}
                        onChange={(e) => setNewWards(e.target.value)}
                        placeholder={language === 'ne' ? 'वडा (उदा. 1, 2, 3)' : 'Wards (e.g. 1, 2, 3)'}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <input
                        type="text"
                        value={newGroup}
                        onChange={(e) => setNewGroup(e.target.value)}
                        placeholder={language === 'ne' ? 'समूह' : 'Group'}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <input
                        type="text"
                        value={newSubgroup}
                        onChange={(e) => setNewSubgroup(e.target.value)}
                        placeholder={language === 'ne' ? 'उपसमूह / विवरण' : 'Subgroup / Description'}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <input
                        type="text"
                        inputMode="decimal"
                        value={newRateValue}
                        onChange={(e) => setNewRateValue(e.target.value)}
                        placeholder={
                          language === 'ne'
                            ? `${getFiscalYearLabel(selectedFy, true)} दर`
                            : `FY ${getFiscalYearLabel(selectedFy, false)} rate`
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddLandRecord}
                      className="rounded-lg bg-[#0f2942] dark:bg-teal-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-[#163a5c] dark:hover:bg-teal-700"
                    >
                      {language === 'ne' ? 'रेकर्ड सेभ गर्नुहोस्' : 'Add Record'}
                    </button>
                  </div>
                )}

                {/* Search & filter controls */}
                {masterData.landRates.length > 0 && (
                  <>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                      <div className="relative sm:col-span-5">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={
                            language === 'ne'
                              ? 'समूह वा उपसमूह खोज्नुहोस्...'
                              : 'Search group or subgroup...'
                          }
                          className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <select
                        value={wardFilter}
                        onChange={(e) => setWardFilter(e.target.value)}
                        className="sm:col-span-2 min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                      >
                        <option value="">{language === 'ne' ? 'सबै वडा' : 'All Wards'}</option>
                        {wards.map((w) => (
                          <option key={w} value={String(w)}>
                            {language === 'ne' ? `वडा ${w}` : `Ward ${w}`}
                          </option>
                        ))}
                      </select>
                      <select
                        value={selectedFy}
                        onChange={(e) => setSelectedFy(Number(e.target.value))}
                        className="sm:col-span-3 min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100"
                      >
                        {fiscalYears.map((fy) => (
                          <option key={fy} value={fy}>
                            {language === 'ne'
                              ? `आ.व. ${getFiscalYearLabel(fy, nepaliDigits)}`
                              : `FY ${getFiscalYearLabel(fy, false)}`}
                          </option>
                        ))}
                      </select>
                      <label className="sm:col-span-2 flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={onlyMissing}
                          onChange={(e) => setOnlyMissing(e.target.checked)}
                          className="accent-teal-600"
                        />
                        <span>{language === 'ne' ? 'खाली मात्र' : 'Missing only'}</span>
                      </label>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-300">
                          <tr>
                            <th className="px-3 py-2 font-medium">ID</th>
                            <th className="px-3 py-2 font-medium">
                              {language === 'ne' ? 'वडा' : 'Wards'}
                            </th>
                            <th className="px-3 py-2 font-medium">
                              {language === 'ne' ? 'समूह / उपसमूह' : 'Group / Subgroup'}
                            </th>
                            <th className="px-3 py-2 text-right font-medium whitespace-nowrap">
                              {getFiscalYearLabel(selectedFy, nepaliDigits)}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {paginatedLandRates.length === 0 ? (
                            <tr>
                              <td
                                colSpan={4}
                                className="px-3 py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                              >
                                {language === 'ne'
                                  ? 'खोजसँग मेल खाने कुनै जग्गा दररेट भेटिएन।'
                                  : 'No land rate records match your filters.'}
                              </td>
                            </tr>
                          ) : (
                            paginatedLandRates.map((rec) => {
                              const val = getRawRateForFiscalYear(rec.rates, selectedFy);
                              const isMissing = val === null || val <= 0;
                              return (
                                <tr key={rec.id} className={isMissing ? 'bg-amber-50/40 dark:bg-amber-950/15' : ''}>
                                  <td className="px-3 py-2 font-mono text-slate-500 dark:text-slate-400">
                                    {rec.id}
                                  </td>
                                  <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                    {rec.wards.join(', ')}
                                  </td>
                                  <td className="px-3 py-2 text-slate-800 dark:text-slate-200">
                                    <div className="font-medium">{rec.group}</div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                      {rec.subgroup}
                                    </div>
                                  </td>
                                  <td className="px-3 py-2 text-right">
                                    <input
                                      type="text"
                                      inputMode="decimal"
                                      value={val !== null ? String(val) : ''}
                                      onChange={(e) => handleLandRateEdit(rec.id, e.target.value)}
                                      placeholder={language === 'ne' ? 'उपलब्ध छैन' : 'null'}
                                      className={`w-32 rounded border px-2 py-1 text-right font-mono text-xs tabular-nums ${
                                        isMissing
                                          ? 'border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                                      }`}
                                    />
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </>
            )}

            {tab === 'building' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {language === 'ne'
                      ? 'थपिएका नयाँ संरचना दररेटहरू मुख्य फारमको संरचना छनोट सूचीमा तुरुन्त देखिनेछन्।'
                      : 'Newly added structure categories immediately appear in the Building & Structure form dropdowns.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddBuilding((p) => !p);
                      setAddBuildingError(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f2942] hover:bg-[#163a5c] dark:bg-teal-600 dark:hover:bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {language === 'ne'
                        ? 'नयाँ संरचना दर थप्नुहोस्'
                        : 'Add Structure Rate'}
                    </span>
                  </button>
                </div>

                {showAddBuilding && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {language === 'ne'
                          ? 'नयाँ संरचना दररेट रेकर्ड'
                          : 'New Structure Rate Record'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddBuilding(false);
                          setAddBuildingError(null);
                        }}
                        className="text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                      >
                        {language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                      <div className="lg:col-span-2">
                        <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          {language === 'ne' ? 'संरचनाको प्रकार / नाम' : 'Structure Name'}
                        </label>
                        <input
                          type="text"
                          value={newBuildingName}
                          onChange={(e) => setNewBuildingName(e.target.value)}
                          placeholder={
                            language === 'ne'
                              ? 'उदा. प्रि–फ्याब भवन'
                              : 'e.g. Prefab Structure'
                          }
                          className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          {language === 'ne' ? 'पुरानो दर' : 'Old Rate'}
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={newBuildingOldRate}
                          onChange={(e) => setNewBuildingOldRate(e.target.value)}
                          placeholder="0"
                          className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          {language === 'ne' ? 'नयाँ दर' : 'New Rate'}
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={newBuildingNewRate}
                          onChange={(e) => setNewBuildingNewRate(e.target.value)}
                          placeholder="0"
                          className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          {language === 'ne' ? 'ह्रास दर (%)' : 'Dep. Rate (%)'}
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={newBuildingDepPercent}
                          onChange={(e) => setNewBuildingDepPercent(e.target.value)}
                          placeholder="e.g. 0.75"
                          className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          {language === 'ne' ? 'अधिकतम वर्ष' : 'Max Years'}
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={newBuildingMaxYears}
                          onChange={(e) => setNewBuildingMaxYears(e.target.value)}
                          placeholder="e.g. 70"
                          className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                    </div>
                    {addBuildingError && (
                      <p className="flex items-center gap-1.5 text-xs text-red-700 dark:text-red-400">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>{addBuildingError}</span>
                      </p>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAddBuildingRecord}
                        className="rounded-lg bg-[#0f2942] dark:bg-teal-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-[#163a5c] dark:hover:bg-teal-700"
                      >
                        {language === 'ne' ? 'संरचना सेभ गर्नुहोस्' : 'Save Structure'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddBuilding(false);
                          setAddBuildingError(null);
                        }}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        {language === 'ne' ? 'रद्द' : 'Cancel'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="px-3 py-2.5 font-medium">
                          {language === 'ne' ? 'संरचनाको प्रकार' : 'Structure Type'}
                        </th>
                        <th className="px-3 py-2.5 text-right font-medium">
                          {language === 'ne' ? 'पुरानो दर (२०५८–७२)' : 'Old Rate'}
                        </th>
                        <th className="px-3 py-2.5 text-right font-medium">
                          {language === 'ne' ? 'नयाँ दर (२०७३–८३)' : 'New Rate'}
                        </th>
                        <th className="px-3 py-2.5 text-right font-medium">
                          {language === 'ne' ? 'ह्रास दर (%)' : 'Dep. (%)'}
                        </th>
                        <th className="px-3 py-2.5 text-right font-medium">
                          {language === 'ne' ? 'अधिकतम वर्ष' : 'Max Years'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {paginatedBuildingRates.map((b) => (
                        <tr key={b.id}>
                          <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                            {b.name}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={String(b.oldRate)}
                              onChange={(e) => handleBuildingEdit(b.id, 'oldRate', e.target.value)}
                              className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={String(b.newRate)}
                              onChange={(e) => handleBuildingEdit(b.id, 'newRate', e.target.value)}
                              className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={String(Number((b.depreciationRate * 100).toFixed(4)))}
                              onChange={(e) =>
                                handleBuildingEdit(b.id, 'depreciationRate', e.target.value)
                              }
                              className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={String(b.maxYears)}
                              onChange={(e) => handleBuildingEdit(b.id, 'maxYears', e.target.value)}
                              className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'tax' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-3.5">
                  <div className="text-xs">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {language === 'ne'
                        ? 'ऐतिहासिक कर दर र जरिवाना सम्पादन अनुमति'
                        : 'Authorized Local Tax Configuration Editing'}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {language === 'ne'
                        ? 'सक्षम गर्दा परिवर्तन गरिएका कर स्ल्याबहरू गणना इन्जिनमा तुरुन्त लागू हुनेछन्।'
                        : 'When enabled, edited tax slabs and penalty rules are directly used by the calculation engine.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleTaxEditing(!taxEditingEnabled)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      taxEditingEnabled
                        ? 'bg-amber-600 text-white hover:bg-amber-700'
                        : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {taxEditingEnabled ? (
                      <>
                        <Unlock className="h-3.5 w-3.5" />
                        <span>{language === 'ne' ? 'सम्पादन चालु' : 'Editing Enabled'}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        <span>{language === 'ne' ? 'सम्पादन खोल्नुहोस्' : 'Enable Editing'}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Penalty policy */}
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {language === 'ne' ? 'जरिवाना नीति' : 'Penalty Policy'}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'ne' ? taxConfig.penalty.noteNe : taxConfig.penalty.noteEn}
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-600 dark:text-slate-400">
                        {language === 'ne' ? 'जरिवाना दर (%)' : 'Penalty Rate (%)'}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        disabled={!taxEditingEnabled}
                        value={String(Number((taxConfig.penalty.rate * 100).toFixed(4)))}
                        onChange={(e) => {
                          const p = parseLocalizedNumber(e.target.value);
                          if (p === null || Number.isNaN(p) || p < 0) return;
                          onUpdateTaxConfig({
                            ...taxConfig,
                            penalty: { ...taxConfig.penalty, rate: p / 100 },
                          });
                        }}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-mono text-xs tabular-nums disabled:bg-slate-100 dark:disabled:bg-slate-800/60"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-600 dark:text-slate-400">
                        {language === 'ne'
                          ? 'अन्तिम लागू आ.व. (जस्तै २०८१ = २०८१/८२ सम्म)'
                          : 'Apply Through FY Start Year (e.g. 2081)'}
                      </label>
                      <input
                        type="number"
                        disabled={!taxEditingEnabled}
                        value={taxConfig.penalty.applyUpToFiscalYear}
                        onChange={(e) => {
                          const y = Number(e.target.value);
                          if (!Number.isInteger(y)) return;
                          onUpdateTaxConfig({
                            ...taxConfig,
                            penalty: {
                              ...taxConfig.penalty,
                              applyUpToFiscalYear: y,
                            },
                          });
                        }}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-mono text-xs tabular-nums disabled:bg-slate-100 dark:disabled:bg-slate-800/60"
                      />
                    </div>
                  </div>
                </div>

                {/* 3 Historical Regimes */}
                {taxConfig.regimes.map((regime) => (
                  <div
                    key={regime.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {language === 'ne' ? regime.nameNe : regime.nameEn}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {language === 'ne'
                            ? regime.baseThresholdNoteNe
                            : regime.baseThresholdNoteEn}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                          {language === 'ne' ? 'स्थिर न्यूनतम:' : 'Base fixed:'}
                        </span>
                        <input
                          type="text"
                          inputMode="decimal"
                          disabled={!taxEditingEnabled}
                          value={String(regime.baseFixedTax)}
                          onChange={(e) => {
                            const val = parseLocalizedNumber(e.target.value);
                            if (val === null || Number.isNaN(val) || val < 0) return;
                            onUpdateTaxConfig({
                              ...taxConfig,
                              regimes: taxConfig.regimes.map((r) =>
                                r.id === regime.id ? { ...r, baseFixedTax: val } : r
                              ),
                            });
                          }}
                          className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-right font-mono text-xs tabular-nums disabled:bg-slate-100 dark:disabled:bg-slate-800/60"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300">
                          <tr>
                            <th className="px-3 py-1.5 font-medium">
                              {language === 'ne' ? 'स्ल्याब विवरण' : 'Slab'}
                            </th>
                            <th className="px-3 py-1.5 text-right font-medium">
                              {language === 'ne' ? 'सीमा (रु.)' : 'Range (NPR)'}
                            </th>
                            <th className="px-3 py-1.5 text-right font-medium">
                              {language === 'ne' ? 'दर (%)' : 'Rate (%)'}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {regime.slabs.map((slab, sIdx) => (
                            <tr key={sIdx}>
                              <td className="px-3 py-1.5 text-slate-800 dark:text-slate-200">
                                {language === 'ne' ? slab.labelNe : slab.labelEn}
                              </td>
                              <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                                {formatNPR(slab.lower, nepaliDigits, false)} –{' '}
                                {slab.upper !== null
                                  ? formatNPR(slab.upper, nepaliDigits, false)
                                  : '∞'}
                              </td>
                              <td className="px-3 py-1.5 text-right">
                                {taxEditingEnabled ? (
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={String(Number((slab.rate * 100).toFixed(4)))}
                                    onChange={(e) => {
                                      const val = parseLocalizedNumber(e.target.value);
                                      if (val === null || Number.isNaN(val) || val < 0) return;
                                      onUpdateTaxConfig({
                                        ...taxConfig,
                                        regimes: taxConfig.regimes.map((r) =>
                                          r.id === regime.id
                                            ? {
                                                ...r,
                                                slabs: r.slabs.map((sl, i) =>
                                                  i === sIdx ? { ...sl, rate: val / 100 } : sl
                                                ),
                                              }
                                            : r
                                        ),
                                      });
                                    }}
                                    className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-right font-mono text-[11px] tabular-nums"
                                  />
                                ) : (
                                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                                    {formatPercent(slab.rate, nepaliDigits)}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sticky footer pagination inside window */}
          {tab === 'land' && masterData.landRates.length > 0 && (
            <Pagination
              currentPage={safeLandPage}
              totalItems={filteredLandRates.length}
              pageSize={PAGE_SIZE}
              language={language}
              nepaliDigits={nepaliDigits}
              onPageChange={setLandPage}
              className="shrink-0"
            />
          )}
          {tab === 'building' && masterData.buildingRates.length > 0 && (
            <Pagination
              currentPage={safeBuildingPage}
              totalItems={masterData.buildingRates.length}
              pageSize={PAGE_SIZE}
              language={language}
              nepaliDigits={nepaliDigits}
              onPageChange={setBuildingPage}
              className="shrink-0"
            />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmRestore}
        title={language === 'ne' ? 'मूल दररेट पुनर्स्थापना?' : 'Restore Default Rates?'}
        description={
          language === 'ne'
            ? 'यसले तपाईंले गरेका सबै दररेट र कर कन्फिगरेसन परिवर्तनहरू हटाएर मूल मान पुनर्स्थापना गर्नेछ।'
            : 'This will revert all local land rate, building rate, and tax rule modifications back to the original bundled defaults.'
        }
        confirmLabel={language === 'ne' ? 'पुनर्स्थापना गर्नुहोस्' : 'Restore'}
        cancelLabel={language === 'ne' ? 'रद्द गर्नुहोस्' : 'Cancel'}
        destructive
        onConfirm={handleRestoreDefaults}
        onCancel={() => setConfirmRestore(false)}
      />
    </>
  );
};

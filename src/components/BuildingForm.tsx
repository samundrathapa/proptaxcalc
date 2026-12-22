import React from 'react';
import { AlertCircle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import type {
  BuildingInput,
  BuildingRate,
  BuildingYearResult,
  Language,
} from '../types/property';
import { getFiscalYearLabel, MAX_FISCAL_YEAR } from '../utils/fiscalYear';
import {
  formatInteger,
  formatNPR,
  formatPercent,
} from '../utils/numberFormatter';
import { SearchableSelect } from './SearchableSelect';

const MAX_BUILDINGS = 5;

interface BuildingFormProps {
  buildings: BuildingInput[];
  finalResults: BuildingYearResult[];
  buildingRates: BuildingRate[];
  language: Language;
  nepaliDigits: boolean;
  onChange: (next: BuildingInput[]) => void;
}

export const BuildingForm: React.FC<BuildingFormProps> = ({
  buildings,
  finalResults,
  buildingRates,
  language,
  nepaliDigits,
  onChange,
}) => {
  const constructionYears: number[] = [];
  for (let y = MAX_FISCAL_YEAR; y >= 2010; y -= 1) {
    constructionYears.push(y);
  }

  const yearOptions = constructionYears.map((y) => ({
    value: String(y),
    label: getFiscalYearLabel(y, nepaliDigits),
    searchText: `${y} ${getFiscalYearLabel(y, false)}`,
  }));

  const structureOptions = buildingRates.map((r) => ({
    value: String(r.id),
    label: r.name,
    sublabel:
      language === 'ne'
        ? `पुरानो: ${formatNPR(r.oldRate, nepaliDigits, false)} · नयाँ: ${formatNPR(r.newRate, nepaliDigits, false)} · ह्रास: ${formatPercent(r.depreciationRate, nepaliDigits)} (${formatInteger(r.maxYears, nepaliDigits)} वर्ष)`
        : `Old: ${r.oldRate} · New: ${r.newRate} · Dep: ${formatPercent(r.depreciationRate, false)} (${r.maxYears} yrs)`,
  }));

  const updateBuilding = (id: string, patch: Partial<BuildingInput>) => {
    onChange(buildings.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const addBuilding = () => {
    if (buildings.length >= MAX_BUILDINGS) return;
    onChange([
      ...buildings,
      {
        id: `building-${Date.now()}-${buildings.length + 1}`,
        constructionYear: null,
        structureTypeId: null,
        altCategoryId: null,
        builtUpAreaSqft: '',
      },
    ]);
  };

  const removeBuilding = (id: string) => {
    if (buildings.length <= 1) {
      onChange([
        {
          id: 'building-1',
          constructionYear: null,
          structureTypeId: null,
          altCategoryId: null,
          builtUpAreaSqft: '',
        },
      ]);
      return;
    }
    onChange(buildings.filter((b) => b.id !== id));
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4">
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
        <div className="min-w-0">
          <h2 className="text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
            {language === 'ne'
              ? '३. घर / संरचनाको विवरण'
              : '3. Building & Structure Details'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {language === 'ne'
              ? `अधिकतम ${formatInteger(MAX_BUILDINGS, nepaliDigits)} वटा संरचना · पुरानो दर: २०५८/५९–२०७२/७३ · नयाँ दर: २०७३/७४–२०८३/८४`
              : `Up to ${MAX_BUILDINGS} structures · Old rate: 2058/59–2072/73 · New rate: 2073/74–2083/84`}
          </p>
        </div>

        <button
          type="button"
          onClick={addBuilding}
          disabled={buildings.length >= MAX_BUILDINGS}
          className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600 bg-teal-50 dark:bg-teal-950/40 px-3 py-1.5 text-xs font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50 disabled:cursor-not-allowed disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{language === 'ne' ? 'संरचना थप्नुहोस्' : 'Add Structure'}</span>
        </button>
      </div>

      {/* Desktop single-line spreadsheet-style table */}
      <div className="hidden xl:block rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto ledger-scroll">
        <div className="min-w-[1140px]">
          {/* Column headers */}
          <div className="grid grid-cols-[36px_104px_minmax(150px,1.45fr)_minmax(130px,1.15fr)_88px_66px_66px_54px_46px_94px_86px_100px_36px] items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <div className="text-center">#</div>
            <div>{language === 'ne' ? 'निर्माण आ.व.' : 'Const. FY'}</div>
            <div>{language === 'ne' ? 'संरचनाको प्रकार' : 'Structure Type'}</div>
            <div>{language === 'ne' ? 'वैकल्पिक दर (ऐच्छिक)' : 'Alt. Category'}</div>
            <div className="text-right">{language === 'ne' ? 'क्षेत्रफल (व.फि.)' : 'Area (Sq.Ft)'}</div>
            <div className="text-right">{language === 'ne' ? 'पुरानो दर' : 'Old Rate'}</div>
            <div className="text-right">{language === 'ne' ? 'नयाँ दर' : 'New Rate'}</div>
            <div className="text-right">{language === 'ne' ? 'ह्रास %' : 'Dep. %'}</div>
            <div className="text-right">{language === 'ne' ? 'वर्ष' : 'Max Yr'}</div>
            <div className="text-right">{language === 'ne' ? 'कुल मूल्य' : 'Gross Val.'}</div>
            <div className="text-right">{language === 'ne' ? 'ह्रासकट्टी' : 'Cum. Dep.'}</div>
            <div className="text-right">{language === 'ne' ? 'खुद मूल्य' : 'Net Val.'}</div>
            <div className="sr-only">{language === 'ne' ? 'हटाउनुहोस्' : 'Action'}</div>
          </div>

          {/* Single-line rows */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {buildings.map((building, idx) => {
              const res = finalResults[idx];
              const isEmpty = res?.isEmpty ?? true;
              const isComplete = res?.isComplete ?? true;

              return (
                <div
                  key={building.id}
                  className={`px-2.5 py-2 transition-colors ${
                    !isEmpty && !isComplete
                      ? 'bg-red-50/35 dark:bg-red-950/15'
                      : 'bg-white dark:bg-slate-900 hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                  }`}
                >
                  <div className="grid grid-cols-[36px_104px_minmax(150px,1.45fr)_minmax(130px,1.15fr)_88px_66px_66px_54px_46px_94px_86px_100px_36px] items-center gap-1.5">
                    {/* Serial + compact status */}
                    <div
                      className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400"
                      title={
                        isEmpty
                          ? language === 'ne'
                            ? 'खाली (गणनामा ०)'
                            : 'Empty (counts as 0)'
                          : isComplete
                          ? res?.beforeConstruction
                            ? language === 'ne'
                              ? 'निर्माणपूर्व (०)'
                              : 'Before construction (0)'
                            : language === 'ne'
                            ? 'मान्य'
                            : 'Valid'
                          : language === 'ne'
                          ? 'अपूर्ण'
                          : 'Incomplete'
                      }
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-200 leading-none">
                        {formatInteger(idx + 1, nepaliDigits)}
                      </span>
                      {!isEmpty &&
                        (isComplete ? (
                          <CheckCircle2 className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                        ) : (
                          <AlertCircle className="h-3 w-3 text-red-600 dark:text-red-400" />
                        ))}
                    </div>

                    {/* Construction FY */}
                    <div>
                      <SearchableSelect
                        options={yearOptions}
                        value={
                          building.constructionYear !== null
                            ? String(building.constructionYear)
                            : ''
                        }
                        onChange={(val) =>
                          updateBuilding(building.id, {
                            constructionYear: val ? Number(val) : null,
                          })
                        }
                        placeholder={language === 'ne' ? 'वर्ष' : 'FY'}
                        searchPlaceholder={language === 'ne' ? 'आ.व. खोज्नुहोस्...' : 'Search FY...'}
                        ariaLabel={language === 'ne' ? 'निर्माण आ.व.' : 'Construction FY'}
                        hasError={!isEmpty && building.constructionYear === null}
                        allowClear
                        compact
                      />
                    </div>

                    {/* Structure Type */}
                    <div>
                      <SearchableSelect
                        options={structureOptions}
                        value={
                          building.structureTypeId !== null
                            ? String(building.structureTypeId)
                            : ''
                        }
                        onChange={(val) =>
                          updateBuilding(building.id, {
                            structureTypeId: val ? Number(val) : null,
                          })
                        }
                        placeholder={language === 'ne' ? 'प्रकार छान्नुहोस्' : 'Select structure'}
                        searchPlaceholder={language === 'ne' ? 'खोज्नुहोस्...' : 'Search...'}
                        ariaLabel={language === 'ne' ? 'संरचनाको प्रकार' : 'Structure Type'}
                        hasError={!isEmpty && building.structureTypeId === null}
                        allowClear
                        compact
                      />
                    </div>

                    {/* Alternative Rate Category */}
                    <div>
                      <SearchableSelect
                        options={structureOptions}
                        value={
                          building.altCategoryId !== null
                            ? String(building.altCategoryId)
                            : ''
                        }
                        onChange={(val) =>
                          updateBuilding(building.id, {
                            altCategoryId: val ? Number(val) : null,
                          })
                        }
                        placeholder={language === 'ne' ? 'मुख्य दर नै' : 'Primary rate'}
                        searchPlaceholder={language === 'ne' ? 'खोज्नुहोस्...' : 'Search...'}
                        ariaLabel={
                          language === 'ne' ? 'वैकल्पिक दर वर्ग' : 'Alternative Rate Category'
                        }
                        allowClear
                        compact
                      />
                    </div>

                    {/* Built-up Area */}
                    <div>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={building.builtUpAreaSqft}
                        onChange={(e) =>
                          updateBuilding(building.id, { builtUpAreaSqft: e.target.value })
                        }
                        placeholder="0.00"
                        aria-label={language === 'ne' ? 'क्षेत्रफल (वर्ग फिट)' : 'Built-up Area (Sq.Ft)'}
                        className={`w-full min-h-[36px] rounded-lg border bg-white dark:bg-slate-900 px-2 py-1.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none ${
                          !isEmpty &&
                          res?.issues.some((i) => i.field === 'builtUpAreaSqft')
                            ? 'border-red-400 dark:border-red-500'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      />
                    </div>

                    {/* Read-only outputs */}
                    <div className="min-h-[36px] flex items-center justify-end rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-1.5 text-right font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-200">
                      {res && res.oldRate > 0 ? formatNPR(res.oldRate, nepaliDigits, false) : '—'}
                    </div>
                    <div className="min-h-[36px] flex items-center justify-end rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-1.5 text-right font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-200">
                      {res && res.newRate > 0 ? formatNPR(res.newRate, nepaliDigits, false) : '—'}
                    </div>
                    <div className="min-h-[36px] flex items-center justify-end rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-1.5 text-right font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-200">
                      {res && res.depreciationRate > 0
                        ? formatPercent(res.depreciationRate, nepaliDigits)
                        : '—'}
                    </div>
                    <div className="min-h-[36px] flex items-center justify-end rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-1.5 text-right font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-200">
                      {res && res.maxYears > 0 ? formatInteger(res.maxYears, nepaliDigits) : '—'}
                    </div>
                    <div className="min-h-[36px] flex items-center justify-end rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-1.5 text-right font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-200">
                      {formatNPR(res?.grossValue ?? 0, nepaliDigits, false)}
                    </div>
                    <div className="min-h-[36px] flex items-center justify-end rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-1.5 text-right font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-200">
                      {formatNPR(res?.cumulativeDepreciation ?? 0, nepaliDigits, false)}
                    </div>
                    <div className="min-h-[36px] flex items-center justify-end rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/30 px-2 text-right font-mono text-xs font-semibold tabular-nums text-teal-900 dark:text-teal-200">
                      {isEmpty
                        ? formatNPR(0, nepaliDigits, false)
                        : isComplete
                        ? formatNPR(res?.netValue ?? 0, nepaliDigits, false)
                        : language === 'ne'
                        ? 'अपूर्ण'
                        : 'Incomplete'}
                    </div>

                    {/* Clear / Remove button */}
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={() => removeBuilding(building.id)}
                        title={
                          buildings.length <= 1
                            ? language === 'ne'
                              ? 'खाली गर्नुहोस्'
                              : 'Clear'
                            : language === 'ne'
                            ? 'हटाउनुहोस्'
                            : 'Remove'
                        }
                        aria-label={
                          buildings.length <= 1
                            ? language === 'ne'
                              ? 'खाली गर्नुहोस्'
                              : 'Clear'
                            : language === 'ne'
                            ? 'हटाउनुहोस्'
                            : 'Remove'
                        }
                        className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Optional alt-rate badge / validation issues */}
                  {(res?.usedAlternativeCategory || (res && res.issues.length > 0)) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 pl-10 text-[11px]">
                      {res?.usedAlternativeCategory && (
                        <span className="text-amber-700 dark:text-amber-400">
                          {language === 'ne'
                            ? 'वैकल्पिक दर लागू गरिएको छ'
                            : 'Alternative rate applied'}
                        </span>
                      )}
                      {res?.issues.map((issue) => (
                        <span
                          key={issue.id}
                          className="inline-flex items-center gap-1 text-red-700 dark:text-red-400"
                        >
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span>{language === 'ne' ? issue.messageNe : issue.messageEn}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tablet & Mobile responsive cards */}
      <div className="xl:hidden space-y-3">
        {buildings.map((building, idx) => {
          const res = finalResults[idx];
          const isEmpty = res?.isEmpty ?? true;
          const isComplete = res?.isComplete ?? true;

          return (
            <div
              key={building.id}
              className={`rounded-lg border p-3.5 transition-colors ${
                !isEmpty && !isComplete
                  ? 'border-red-300 dark:border-red-800 bg-red-50/30 dark:bg-red-950/15'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
              }`}
            >
              {/* Header line */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {language === 'ne'
                      ? `संरचना #${formatInteger(idx + 1, nepaliDigits)}`
                      : `Structure #${idx + 1}`}
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  {isEmpty ? (
                    <span className="text-slate-500 dark:text-slate-400">
                      {language === 'ne' ? 'खाली (गणनामा ०)' : 'Empty (counts as 0)'}
                    </span>
                  ) : isComplete ? (
                    <span className="inline-flex items-center gap-1 font-medium text-teal-700 dark:text-teal-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {res?.beforeConstruction
                          ? language === 'ne'
                            ? 'निर्माणपूर्व (०)'
                            : 'Before construction (0)'
                          : language === 'ne'
                          ? 'मान्य'
                          : 'Valid'}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-red-700 dark:text-red-400">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>{language === 'ne' ? 'अपूर्ण' : 'Incomplete'}</span>
                    </span>
                  )}
                  {res?.usedAlternativeCategory && (
                    <>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="text-amber-700 dark:text-amber-400">
                        {language === 'ne' ? 'वैकल्पिक दर लागू' : 'Alt. rate applied'}
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => removeBuilding(building.id)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>
                    {buildings.length <= 1
                      ? language === 'ne'
                        ? 'खाली गर्नुहोस्'
                        : 'Clear'
                      : language === 'ne'
                      ? 'हटाउनुहोस्'
                      : 'Remove'}
                  </span>
                </button>
              </div>

              {/* Editable inputs */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {language === 'ne' ? 'निर्माण आ.व.' : 'Construction FY'}
                  </label>
                  <SearchableSelect
                    options={yearOptions}
                    value={
                      building.constructionYear !== null
                        ? String(building.constructionYear)
                        : ''
                    }
                    onChange={(val) =>
                      updateBuilding(building.id, {
                        constructionYear: val ? Number(val) : null,
                      })
                    }
                    placeholder={language === 'ne' ? 'वर्ष छान्नुहोस्' : 'Select FY'}
                    searchPlaceholder={language === 'ne' ? 'आ.व. खोज्नुहोस्...' : 'Search FY...'}
                    hasError={!isEmpty && building.constructionYear === null}
                    allowClear
                    compact
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {language === 'ne' ? 'संरचनाको प्रकार' : 'Structure Type'}
                  </label>
                  <SearchableSelect
                    options={structureOptions}
                    value={
                      building.structureTypeId !== null
                        ? String(building.structureTypeId)
                        : ''
                    }
                    onChange={(val) =>
                      updateBuilding(building.id, {
                        structureTypeId: val ? Number(val) : null,
                      })
                    }
                    placeholder={language === 'ne' ? 'प्रकार छान्नुहोस्' : 'Select structure'}
                    searchPlaceholder={language === 'ne' ? 'खोज्नुहोस्...' : 'Search...'}
                    hasError={!isEmpty && building.structureTypeId === null}
                    allowClear
                    compact
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {language === 'ne'
                      ? 'वैकल्पिक दर वर्ग (ऐच्छिक)'
                      : 'Alternative Rate Category (Optional)'}
                  </label>
                  <SearchableSelect
                    options={structureOptions}
                    value={
                      building.altCategoryId !== null
                        ? String(building.altCategoryId)
                        : ''
                    }
                    onChange={(val) =>
                      updateBuilding(building.id, {
                        altCategoryId: val ? Number(val) : null,
                      })
                    }
                    placeholder={
                      language === 'ne' ? 'मुख्य दर नै प्रयोग' : 'Use primary category'
                    }
                    searchPlaceholder={language === 'ne' ? 'खोज्नुहोस्...' : 'Search...'}
                    allowClear
                    compact
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {language === 'ne' ? 'क्षेत्रफल (वर्ग फिट)' : 'Built-up Area (Sq.Ft)'}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={building.builtUpAreaSqft}
                    onChange={(e) =>
                      updateBuilding(building.id, { builtUpAreaSqft: e.target.value })
                    }
                    placeholder="0.00"
                    className={`w-full min-h-[36px] rounded-lg border bg-white dark:bg-slate-900 px-2.5 py-1.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none ${
                      !isEmpty &&
                      res?.issues.some((i) => i.field === 'builtUpAreaSqft')
                        ? 'border-red-400 dark:border-red-500'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  />
                </div>
              </div>

              {/* Auto-populated read-only rates & final year valuation */}
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                <div>
                  <span className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'ne' ? 'पुरानो दर' : 'Old Rate'}
                  </span>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-2 py-1.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                    {res && res.oldRate > 0 ? formatNPR(res.oldRate, nepaliDigits, false) : '—'}
                  </div>
                </div>
                <div>
                  <span className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'ne' ? 'नयाँ दर' : 'New Rate'}
                  </span>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-2 py-1.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                    {res && res.newRate > 0 ? formatNPR(res.newRate, nepaliDigits, false) : '—'}
                  </div>
                </div>
                <div>
                  <span className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'ne' ? 'ह्रास दर' : 'Dep. Rate'}
                  </span>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-2 py-1.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                    {res && res.depreciationRate > 0
                      ? formatPercent(res.depreciationRate, nepaliDigits)
                      : '—'}
                  </div>
                </div>
                <div>
                  <span className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'ne' ? 'अधिकतम अवधि' : 'Max Years'}
                  </span>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-2 py-1.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                    {res && res.maxYears > 0
                      ? `${formatInteger(res.maxYears, nepaliDigits)} ${language === 'ne' ? 'वर्ष' : 'yrs'}`
                      : '—'}
                  </div>
                </div>
                <div>
                  <span className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'ne' ? 'कुल संरचना मूल्य' : 'Gross Value'}
                  </span>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-2 py-1.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                    {formatNPR(res?.grossValue ?? 0, nepaliDigits, false)}
                  </div>
                </div>
                <div>
                  <span className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'ne' ? 'संचित ह्रासकट्टी' : 'Cum. Dep.'}
                  </span>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-2 py-1.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                    {formatNPR(res?.cumulativeDepreciation ?? 0, nepaliDigits, false)}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'ne' ? 'खुद संरचना मूल्य' : 'Net Value'}
                  </span>
                  <div className="rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/30 px-2 py-1.5 text-right font-mono text-xs font-semibold tabular-nums text-teal-900 dark:text-teal-200">
                    {isEmpty
                      ? formatNPR(0, nepaliDigits, false)
                      : isComplete
                      ? formatNPR(res?.netValue ?? 0, nepaliDigits, false)
                      : language === 'ne'
                      ? 'अपूर्ण'
                      : 'Incomplete'}
                  </div>
                </div>
              </div>

              {res && res.issues.length > 0 && (
                <div className="mt-2.5 space-y-1">
                  {res.issues.map((issue) => (
                    <p
                      key={issue.id}
                      className="flex items-start gap-1.5 text-[11px] text-red-700 dark:text-red-400"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{language === 'ne' ? issue.messageNe : issue.messageEn}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
